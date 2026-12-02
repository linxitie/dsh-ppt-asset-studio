# -*- coding: utf-8 -*-
"""verify-pptx.py —— 校验"导出的 pptx"和"插件里的预览"是不是同一张版面。

为什么要这一步：pptx 是逐形状重建的（图片、矩形、文字各自成对象），
任何一处换算错了（渐变角度、字号、锚点、圆角），预览都是对的、
打开的 pptx 才是错的——而用户只会打开 pptx。

用法：
  python -X utf8 verify-pptx.py pairs.json out/
pairs.json: {"pages":[{"label":"A-01","preview":"...png","render":"...png"}],"sheet":"...png"}

输出 JSON：{"ok":true,"worst":x,"pages":[{"label","diff","changed"}]}
diff 是 480×270 下采样的平均绝对差（0-255）；changed 是差值 >32 的像素占比。
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw


def load(path, size=(480, 270)):
    im = Image.open(path).convert("RGB")
    return np.asarray(im.resize(size), dtype=np.int16), im


def main():
    if len(sys.argv) < 3:
        print(json.dumps({"ok": False, "reason": "usage: verify-pptx.py pairs.json outdir"}))
        return 2
    pairs = json.load(open(sys.argv[1], encoding="utf-8"))
    outdir = sys.argv[2]
    os.makedirs(outdir, exist_ok=True)
    rows = []
    for p in pairs.get("pages", []):
        label = p.get("label") or os.path.basename(p.get("preview", "?"))
        if not (os.path.exists(p.get("preview", "")) and os.path.exists(p.get("render", ""))):
            rows.append({"label": label, "diff": None, "changed": None, "reason": "missing"})
            continue
        a, _ = load(p["preview"])
        b, _ = load(p["render"])
        d = np.abs(a - b)
        rows.append({
            "label": label,
            "diff": round(float(d.mean()), 2),
            "changed": round(float((d.mean(axis=2) > 32).mean()), 4),
        })
    scored = [r for r in rows if r["diff"] is not None]
    worst = max(scored, key=lambda r: r["diff"])["diff"] if scored else None
    # 对照拼版：上=预览、下=pptx 实渲
    if scored and pairs.get("sheet"):
        cols = min(4, len(scored))
        cw, ch = 480, 270
        rowsn = (len(scored) + cols - 1) // cols
        sheet = Image.new("RGB", (cw * cols, ch * 2 * rowsn + 22 * rowsn), (18, 22, 30))
        dr = ImageDraw.Draw(sheet)
        for i, r in enumerate(scored):
            p = pairs["pages"][i]
            top = (i // cols) * (ch * 2 + 22)
            x = (i % cols) * cw
            dr.text((x + 6, top + 4), "%s  diff=%.1f" % (r["label"], r["diff"]), fill=(200, 220, 240))
            sheet.paste(Image.open(p["preview"]).convert("RGB").resize((cw, ch)), (x, top + 22))
            sheet.paste(Image.open(p["render"]).convert("RGB").resize((cw, ch)), (x, top + 22 + ch))
        sheet.save(pairs["sheet"])
    print(json.dumps({"ok": bool(scored), "worst": worst, "pages": rows}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
