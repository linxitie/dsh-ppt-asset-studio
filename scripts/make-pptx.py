"""把一页页「背景图 + 文字块」组装成可编辑的 .pptx。

设计约束：幻灯片尺寸取自 spec（EMU），文本按设计稿像素坐标 1:1 映射，
字号按 px*0.5 折算（1920px 宽设计稿 ↔ 13.333in ↔ 960pt），
这样 PowerPoint 里看到的版式与出图一致，且每段文字都能直接改。
"""

import io
import json
import os
import sys
import tempfile

from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.oxml.xmlchemy import OxmlElement

MARGIN_SAFE = 0

P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"

# 页面切换：六种轮换，避免"每页同一种"造成的机械感。
# 顺序刻意让相邻页不同（fade→push→wipe→cover→split→zoom），
# 章节页落在 push/cover 上，翻页方向感最强。
TRANSITIONS = ["fade", "push", "wipe", "cover", "split", "zoom"]
TRANS_XML = {
    "fade": '<p:fade/>',
    "push": '<p:push dir="u"/>',
    "wipe": '<p:wipe dir="l"/>',
    "cover": '<p:cover dir="l"/>',
    "split": '<p:split orient="horz" dir="out"/>',
    "zoom": '<p:zoom dir="in"/>',
}


def add_transition(slide, kind, spd="med"):
    """给单页加切换效果。p:transition 必须排在 clrMapOvr 之后、extLst 之前。"""
    from pptx.oxml import parse_xml

    sld = slide._element
    for e in sld.findall(qn("p:transition")):
        sld.remove(e)
    frag = ('<p:transition xmlns:p="%s" xmlns:a="%s" spd="%s">%s</p:transition>'
            % (P_NS, A_NS, spd, TRANS_XML.get(kind, '<p:fade/>')))
    node = parse_xml(frag)
    # CT_Slide 的子元素顺序是 cSld → clrMapOvr → transition → timing → extLst。
    # 先加动画再加切换会得到 timing 在前、transition 在后的非法顺序，
    # PowerPoint 不报错但会把切换丢掉（EntryEffect 读出来是 0）。
    timing = sld.find(qn("p:timing"))
    if timing is not None:
        timing.addprevious(node)
    else:
        sld.append(node)


def _effect_xml(sid, kind, dur, delay, nid, first=False):
    """单个入场效果。kind=fade|rise|wipe|zoom。
    全部挂在同一个 par 下用绝对 delay 错峰 —— PowerPoint 打开即自动播，
    不需要点一下出一样东西。"""
    set_vis = ('<p:set><p:cBhvr><p:cTn id="%d" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
               '<p:tgtEl><p:spTgt spid="%d"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'
               '</p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>') % (nid(), sid)
    fade = ('<p:animEffect transition="in" filter="fade"><p:cBhvr>'
            '<p:cTn id="%d" dur="%d"/><p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr></p:animEffect>') % (nid(), dur, sid)
    body = set_vis + fade
    if kind == "rise":
        body += ('<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base">'
                 '<p:cTn id="%d" dur="%d" fill="hold"/><p:tgtEl><p:spTgt spid="%d"/></p:tgtEl>'
                 '<p:attrNameLst><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr>'
                 '<p:tavLst><p:tav tm="0"><p:val><p:strVal val="#ppt_y+0.045"/></p:val></p:tav>'
                 '<p:tav tm="100000"><p:val><p:strVal val="#ppt_y"/></p:val></p:tav></p:tavLst></p:anim>'
                 ) % (nid(), dur, sid)
    elif kind == "wipe":
        body += ('<p:animEffect transition="in" filter="wipe(left)"><p:cBhvr>'
                 '<p:cTn id="%d" dur="%d"/><p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr></p:animEffect>') % (nid(), dur, sid)
    elif kind == "wipeup":
        body += ('<p:animEffect transition="in" filter="wipe(up)"><p:cBhvr>'
                 '<p:cTn id="%d" dur="%d"/><p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr></p:animEffect>') % (nid(), dur, sid)
    elif kind == "bgzoom":
        # 满版照片在背景层里，做不到"图片单独飞入"；改成极缓推近（100→102.5%，3.2s）
        # 配合淡入，观感上是画面在呼吸，而不是一张贴图突然出现。
        body += ('<p:animScale><p:cBhvr><p:cTn id="%d" dur="%d" fill="hold"/>'
                 '<p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr>'
                 '<p:from x="100000" y="100000"/><p:to x="102500" y="102500"/></p:animScale>') % (nid(), dur, sid)
    elif kind == "zoom":
        body += ('<p:animScale><p:cBhvr><p:cTn id="%d" dur="%d" fill="hold"/>'
                 '<p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr>'
                 '<p:from x="96500" y="96500"/><p:to x="100000" y="100000"/></p:animScale>') % (nid(), dur, sid)
    pid = {"fade": 10, "rise": 42, "wipe": 22, "wipeup": 22, "zoom": 23, "bgzoom": 23}.get(kind, 10)
    return ('<p:par><p:cTn id="%d" presetID="%d" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" '
            'nodeType="%s" accel="32000" decel="32000">'
            '<p:stCondLst><p:cond delay="%d"/></p:stCondLst><p:childTnLst>%s</p:childTnLst></p:cTn></p:par>'
            % (nid(), pid, "afterEffect" if first else "withEffect", delay, body))


def add_entrance(slide, entries):
    """entries=[(shape_id, kind, dur_ms, delay_ms)]，按顺序错峰入场。"""
    from pptx.oxml import parse_xml

    sld = slide._element
    for e in sld.findall(qn("p:timing")):
        sld.remove(e)
    cid = [3]

    def nid():
        cid[0] += 1
        return cid[0]

    blocks = "".join(
        _effect_xml(sid, kind, dur, delay, nid, first=(i == 0))
        for i, (sid, kind, dur, delay) in enumerate(entries)
    )
    frag = ('<p:timing xmlns:p="%s" xmlns:a="%s"><p:tnLst><p:par>'
            '<p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
            '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq">'
            '<p:childTnLst><p:par><p:cTn id="3" fill="hold">'
            '<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>%s</p:childTnLst>'
            '</p:cTn></p:par></p:childTnLst></p:cTn>'
            '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
            '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>'
            '</p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>') % (P_NS, A_NS, blocks)
    sld.append(parse_xml(frag))


def to_rgb(hex_color, default=(0, 0, 0)):
    if not hex_color or not hex_color.startswith("#"):
        return RGBColor(*default)
    h = hex_color[1:]
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    try:
        return RGBColor(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    except ValueError:
        return RGBColor(*default)


def main(spec_path):
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)

    prs = Presentation()
    prs.slide_width = Emu(int(spec["slideW"]))
    prs.slide_height = Emu(int(spec["slideH"]))
    emu_per_px = spec["slideW"] / float(spec["designW"])
    blank = prs.slide_layouts[6]

    for page_no, page in enumerate(spec["pages"]):
        slide = prs.slides.add_slide(blank)
        placed = []
        # 背景统一转 JPEG：PNG 无损渐变 3.5MB/页，pptx 会膨胀到 14MB；q90 视觉无差，体积 1/8
        src = page.get("bgPng") or page.get("background")
        if not src:
            raise SystemExit("page 缺少 bgPng/background")
        try:
            from PIL import Image

            with Image.open(src) as im:
                tmp = os.path.join(tempfile.mkdtemp(prefix="psta-bg-"), "bg.jpg")
                im.convert("RGB").save(tmp, "JPEG", quality=90, subsampling=0, optimize=True)
                src = tmp
        except Exception:
            pass
        pic = slide.shapes.add_picture(
            src, 0, 0, width=Emu(int(spec["slideW"])), height=Emu(int(spec["slideH"]))
        )
        pic.name = "背景（位图，可整页替换）"

        # 参数化三维：每个面是 freeform 多边形（可在 PowerPoint 里拖点/改色），不是图片。
        for sh in page.get("shapes") or []:
            pts = sh.get("pts") or []
            if len(pts) < 3:
                continue
            fb = slide.shapes.build_freeform(pts[0][0], pts[0][1], scale=emu_per_px)
            fb.add_line_segments(pts[1:], close=True)
            sp = fb.convert_to_shape()
            sp.fill.solid()
            sp.fill.fore_color.rgb = RGBColor(*to_rgb(sh.get("fill")))
            try:
                # 注意：qn 已在模块顶部 import。函数内再 import 会把它变成局部名，
                # 后面的 add_text 用到 qn 就 UnboundLocalError。
                srgb = sp.fill._xPr.find(qn("a:solidFill")).find(qn("a:srgbClr"))
                op = float(sh.get("opacity", 1))
                if srgb is not None and op < 0.999:
                    srgb.append(srgb.makeelement(qn("a:alpha"), {"val": str(int(op * 100000))}))
            except Exception:
                pass
            sp.line.fill.background()
            sp.shadow.inherit = False

        # 动效层（GIF）：放在背景位图之后、文字之前。
        # PowerPoint 放映时会自己播动画 GIF；没有混合模式，用 alphaModFix 近似 SVG 里的 screen + 低透明度。
        for ps in page.get("pictures") or []:
            try:
                pic2 = slide.shapes.add_picture(
                    ps["path"],
                    Emu(int(ps["left"] * emu_per_px)),
                    Emu(int(ps["top"] * emu_per_px)),
                    width=Emu(int(ps["width"] * emu_per_px)),
                    height=Emu(int(ps["height"] * emu_per_px)),
                )
                pic2.name = "动效层（GIF，放映时自动播放）" if ps.get("role") == "motion" else "图片"
                ps["_shape_id"] = pic2.shape_id
                alpha = int(ps.get("alpha") or 0)
                if alpha:
                    blip = pic2._element.blipFill.blip
                    fix = OxmlElement("a:alphaModFix")
                    fix.set("amt", str(int(alpha * 1000)))
                    blip.append(fix)
            except Exception:
                continue

        for blk in page["blocks"]:
            box = slide.shapes.add_textbox(
                Emu(int(blk["left"] * emu_per_px)),
                Emu(int(blk["top"] * emu_per_px)),
                Emu(int(blk["width"] * emu_per_px)),
                Emu(int(blk["height"] * emu_per_px)),
            )
            tf = box.text_frame
            tf.word_wrap = False
            tf.auto_size = None
            tf.vertical_anchor = MSO_ANCHOR.TOP
            tf.margin_left = 0
            tf.margin_right = 0
            tf.margin_top = 0
            tf.margin_bottom = 0

            size_pt = max(6.0, blk["size"] * 0.5)
            line_pt = max(size_pt, blk["lineHeight"] * 0.5)
            align = {
                "center": PP_ALIGN.CENTER,
                "right": PP_ALIGN.RIGHT,
            }.get(blk.get("align"), PP_ALIGN.LEFT)

            for idx, line in enumerate(blk["lines"]):
                p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
                p.alignment = align
                p.line_spacing = Pt(line_pt)
                p.space_before = Pt(0)
                p.space_after = Pt(0)
                run = p.add_run()
                run.text = line
                run.font.size = Pt(size_pt)
                run.font.bold = bool(blk.get("bold"))
                font_name = blk.get("font") or "Microsoft YaHei"
                run.font.name = font_name
                # 中文必须同时设 a:ea，否则 PowerPoint 会用主题里的宋体渲染汉字，
                # 看上去像"字体没生效"——这正是标题在 pptx 里变成衬线体的原因
                r_pr = run._r.get_or_add_rPr()
                ea = r_pr.find(qn("a:ea"))
                if ea is None:
                    ea = OxmlElement("a:ea")
                    r_pr.append(ea)
                ea.set("typeface", font_name)
                run.font.color.rgb = to_rgb(blk.get("color"))
            placed.append((box, blk))

        # ── 动画 ────────────────────────────────────────────────
        # 背景先淡入（定调），标题横扫（最醒目），其余按"字号大→小"依次上浮/淡入。
        # 文字与图片都从属于同一页的入场序列，避免"文字先到、图后到"的割裂。
        if page.get("anim", True):
            entries = [(pic.shape_id, "bgzoom" if page_no % 2 else "fade", 3200 if page_no % 2 else 650, 0)]
            texts = sorted(placed, key=lambda t: (-t[1]["size"], t[1]["top"], t[1]["left"]))
            for i, (shp, blk) in enumerate(texts):
                if i == 0:
                    entries.append((shp.shape_id, "wipe" if page_no % 2 == 0 else "wipeup", 560, 140))
                elif i == 1 and blk["size"] >= 40:
                    entries.append((shp.shape_id, "rise", 520, 300))
                else:
                    kind = "rise" if blk["size"] >= 28 else "fade"
                    entries.append((shp.shape_id, kind, 460 if kind == "rise" else 380, min(1150, 380 + (i - 2) * 105)))
            for ps in page.get("pictures") or []:
                try:
                    entries.append((ps["_shape_id"], "zoom", 620, 260))
                except Exception:
                    pass
            kind = TRANSITIONS[page_no % len(TRANSITIONS)]
            if page_no == 0:
                kind = "fade"
            add_transition(slide, kind)
            add_entrance(slide, entries)

    prs.save(spec["out"])

    # 保存后立刻重新打开一次：GATE-04 的「文件可重开」必须来自真实读取，
    # 不能拿「python-pptx 退出码为 0」冒充。只统计，不改文件；
    # 打不开就直接失败，避免把坏包当成功交付。
    check = Presentation(spec["out"])
    slide_count = len(check.slides)
    shape_count = sum(len(s.shapes) for s in check.slides)
    print("VERIFY " + json.dumps({"slides": slide_count, "shapes": shape_count}, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1])
