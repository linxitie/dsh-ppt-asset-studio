# -*- coding: utf-8 -*-
"""扫描任意 PPT 文件夹，产出：背景图池 + 模板指纹 Markdown。

只做事实提取，不复制原版式：
- 每个 pptx 的页数、比例、每页平均文字/图片/形状、最大字号、主题字体
- 从 ppt/media 里筛出可当背景的图（>=1200x700、1.2-2.4、非透明、>=120KB）
"""
import argparse, hashlib, io, json, os, re, zipfile
from collections import Counter
from pptx import Presentation
from PIL import Image

def theme_info(z):
    cols, fonts = {}, {}
    try:
        xml = z.read("ppt/theme/theme1.xml").decode("utf-8", "ignore")
    except Exception:
        return cols, fonts
    for m in re.finditer(r'<a:(dk1|lt1|dk2|lt2|accent1|accent2|accent3|accent4|accent5|accent6|hlink|folHlink)>.*?val="([0-9A-Fa-f]{6})"', xml, re.S):
        cols[m.group(1)] = "#" + m.group(2).upper()
    for m in re.finditer(r'<a:(majorFont|minorFont)>.*?<a:latin typeface="([^"]*)"', xml, re.S):
        fonts[m.group(1)] = m.group(2)
    for m in re.finditer(r'<a:(majorFont|minorFont)>.*?<a:ea typeface="([^"]*)"', xml, re.S):
        fonts[m.group(1) + "EA"] = m.group(2)
    return cols, fonts

def walk(shapes):
    for sh in shapes:
        yield sh
        if sh.shape_type == 6:
            try:
                yield from walk(sh.shapes)
            except Exception:
                pass

def slide_facts(slide):
    text = 0; pics = 0; shapes = 0; mx = 0; title = ""
    for sh in walk(slide.shapes):
        shapes += 1
        if sh.shape_type == 13:
            pics += 1
        if getattr(sh, "has_text_frame", False) and sh.has_text_frame:
            for p in sh.text_frame.paragraphs:
                t = "".join(r.text for r in p.runs).strip()
                if t:
                    text += len(t)
                    if not title:
                        title = t.replace("\n", " ")[:48]
                for r in p.runs:
                    try:
                        if r.font.size:
                            mx = max(mx, r.font.size.pt)
                    except Exception:
                        pass
    return {"chars": text, "pics": pics, "shapes": shapes, "max_pt": round(mx, 1), "title": title}

def image_stats(im):
    im = im.convert("RGB")
    if im.width > 2200:
        im = im.resize((2200, round(im.height * 2200 / im.width)), Image.LANCZOS)
    small = im.copy(); small.thumbnail((160, 160))
    px = list(small.getdata()); n = len(px)
    white = sum(1 for r, g, b in px if r > 235 and g > 235 and b > 235) / n
    sat = sum(1 for r, g, b in px if max(r, g, b) - min(r, g, b) > 28) / n
    q = small.quantize(colors=5).convert("RGB")
    counts = Counter(q.getdata())
    palette = ["#%02X%02X%02X" % c for c, _ in counts.most_common(5)]
    return im, round(white, 3), round(sat, 3), palette

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--docs", required=True)
    ap.add_argument("--limit", type=int, default=0)
    args = ap.parse_args()
    root, out, docs = args.root, args.out, args.docs
    bg_dir = os.path.join(out, "bg"); os.makedirs(bg_dir, exist_ok=True); os.makedirs(docs, exist_ok=True)
    decks = []; bg_rows = []; seen = set(); total_pages = 0
    files = []
    for dp, _, fn in os.walk(root):
        for f in fn:
            if f.lower().endswith(".pptx") and not f.startswith("~$"):
                files.append(os.path.join(dp, f))
    files.sort()
    if args.limit:
        files = files[: args.limit]
    for p in files:
        rel = os.path.relpath(p, root)
        category = rel.split(os.sep)[0] if os.sep in rel else os.path.splitext(os.path.basename(p))[0]
        try:
            prs = Presentation(p)
        except Exception as e:
            print("SKIP", rel, e); continue
        ratio = round(prs.slide_width / prs.slide_height, 3) if prs.slide_height else 0
        z = zipfile.ZipFile(p)
        cols, fonts = theme_info(z)
        sdata = []; total_pages += len(prs.slides)
        for s in prs.slides:
            sdata.append(slide_facts(s))
        decks.append({"file": rel, "slides": len(prs.slides), "ratio": ratio, "theme_colors": cols,
                      "theme_fonts": fonts, "slide_data": sdata})
        for n in z.namelist():
            if not n.startswith("ppt/media/"): continue
            ext = os.path.splitext(n)[1].lower()
            if ext not in (".jpg", ".jpeg", ".png", ".webp"): continue
            raw = z.read(n)
            if len(raw) < 120000: continue
            sha = hashlib.sha1(raw).hexdigest()[:12]
            if sha in seen: continue
            try:
                im = Image.open(io.BytesIO(raw)); im.load()
            except Exception:
                continue
            if im.width < 1200 or im.height < 700: continue
            ar = im.width / im.height
            if ar < 1.2 or ar > 2.4: continue
            if im.mode in ("RGBA", "LA"):
                a = im.getchannel("A").resize((64, 64))
                if sum(a.getdata()) / (64 * 64) < 235: continue
            im, white, sat, palette = image_stats(im)
            fn2 = "tpl-" + sha + ".jpg"
            im.save(os.path.join(bg_dir, fn2), "JPEG", quality=88, optimize=True)
            seen.add(sha)
            bg_rows.append({"id": "tpl-" + sha, "file": fn2, "path": os.path.join(bg_dir, fn2),
                            "w": im.width, "h": im.height, "ratio": round(im.width / im.height, 3),
                            "bytes": os.path.getsize(os.path.join(bg_dir, fn2)), "sourceDeck": rel,
                            "category": category, "palette": palette, "white": white, "sat": sat})
    bg_rows.sort(key=lambda r: (r["category"], -r["w"] * r["h"]))
    for i, r in enumerate(bg_rows, 1): r["rank"] = i
    json.dump(bg_rows, open(os.path.join(out, "bg-index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(decks, open(os.path.join(out, "decks.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # Markdown 指纹
    lines = ["# 模板库指纹（自动提取）", "", "> 只记录可核验事实：文件、页数、比例、平均文字/图片/形状、最大字号、主题字体。不复制原版式。", ""]
    lines.append("- 来源文件夹：`%s`" % root)
    lines.append("- 套数 %d，总页数 %d，背景图 %d 张。" % (len(decks), total_pages, len(bg_rows)))
    lines.append("")
    cat = None
    for i, d in enumerate(decks, 1):
        c = d["file"].split(os.sep)[0]
        if c != cat:
            cat = c; lines += ["## " + c, ""]
        ss = d["slide_data"]; n = len(ss)
        chars = sum(x["chars"] for x in ss); pics = sum(x["pics"] for x in ss); shapes = sum(x["shapes"] for x in ss)
        mx = max([x["max_pt"] for x in ss], default=0)
        tf = d.get("theme_fonts") or {}
        major = tf.get("majorFontEA") or tf.get("majorFont") or "-"
        minor = tf.get("minorFontEA") or tf.get("minorFont") or "-"
        lines.append("### %02d. %s" % (i, os.path.splitext(os.path.basename(d["file"]))[0]))
        lines.append("- 文件：`%s`" % d["file"])
        lines.append("- 页数 %d，比例 %s；平均每页 文字 %d 字 / 图 %.2f 张 / 形状 %.1f 个；最大字号 %.1fpt。" % (d["slides"], d["ratio"], chars // max(n, 1), pics / max(n, 1), shapes / max(n, 1), mx))
        lines.append("- 主题字体：标题 %s，正文 %s。" % (major, minor))
        lines.append("")
    md = os.path.join(docs, "模板指纹-%s.md" % os.path.basename(os.path.normpath(root)))
    open(md, "w", encoding="utf-8").write("\n".join(lines))
    print(json.dumps({"ok": True, "decks": len(decks), "pages": total_pages, "bg": len(bg_rows),
                      "md": md, "out": out}, ensure_ascii=False))

if __name__ == "__main__":
    main()
