#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""把图表 PNG 插进已有的 .pptx 指定页，并回读确认图片数量。

为什么单独一个脚本：python-pptx 的 slide 索引是 0 基、页数是 1 基，插件层容易错一位；
这里统一收口，并输出插入前后的图片数，避免「命令成功但图没进去」。
"""
import argparse
import json
import os
import sys

from pptx import Presentation
from pptx.util import Inches


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pptx", required=True)
    ap.add_argument("--page", type=int, required=True, help="1-based slide number")
    ap.add_argument("--image", required=True)
    ap.add_argument("--left", type=float, default=None, help="inches")
    ap.add_argument("--top", type=float, default=None, help="inches")
    ap.add_argument("--width", type=float, default=None, help="inches")
    ap.add_argument("--height", type=float, default=None, help="inches")
    ap.add_argument("--behind", action="store_true", help="send picture to back")
    args = ap.parse_args()

    if not os.path.exists(args.pptx):
        print(json.dumps({"ok": False, "reason": "pptx-not-found", "path": args.pptx}))
        return 2
    if not os.path.exists(args.image):
        print(json.dumps({"ok": False, "reason": "image-not-found", "path": args.image}))
        return 2

    prs = Presentation(args.pptx)
    total = len(prs.slides)
    if args.page < 1 or args.page > total:
        print(json.dumps({"ok": False, "reason": "page-out-of-range", "page": args.page, "slides": total}))
        return 2
    slide = prs.slides[args.page - 1]
    before = sum(1 for s in slide.shapes if s.shape_type == 13)
    sw, sh = prs.slide_width, prs.slide_height

    # 未给尺寸时：默认放在右侧 46% 区域，保持图片比例，四边留 0.35 英寸。
    if args.width is None and args.height is None:
        width = int(sw * 0.46)
        height = None
    elif args.width is None:
        height = Inches(args.height)
        width = None
    else:
        width = Inches(args.width)
        height = Inches(args.height) if args.height is not None else None

    left = Inches(args.left) if args.left is not None else int(sw * 0.50)
    top = Inches(args.top) if args.top is not None else int(sh * 0.18)

    # 同时给宽高时按「contain」放进矩形：保持原图长宽比并居中，
    # 不能直接把 16:9 画布拉成任意矩形，否则节点与文字会变形。
    if width is not None and height is not None:
        from PIL import Image
        with Image.open(args.image) as im:
            img_ratio = im.width / max(1, im.height)
        box_ratio = width / max(1, height)
        if img_ratio >= box_ratio:
            new_w = width
            new_h = int(width / img_ratio)
        else:
            new_h = height
            new_w = int(height * img_ratio)
        left = left + int((width - new_w) / 2)
        top = top + int((height - new_h) / 2)
        width, height = new_w, new_h

    pic = slide.shapes.add_picture(args.image, left, top, width=width, height=height)
    if args.behind:
        sp = pic._element
        sp.getparent().remove(sp)
        slide.shapes._spTree.insert(2, sp)

    prs.save(args.pptx)
    check = Presentation(args.pptx)
    after = sum(1 for s in check.slides[args.page - 1].shapes if s.shape_type == 13)
    print(json.dumps({
        "ok": after >= before + 1,
        "path": args.pptx,
        "page": args.page,
        "slides": len(check.slides),
        "picturesBefore": before,
        "picturesAfter": after,
        "rect": {"left": round(pic.left / 914400, 3), "top": round(pic.top / 914400, 3),
                 "width": round(pic.width / 914400, 3), "height": round(pic.height / 914400, 3)},
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
