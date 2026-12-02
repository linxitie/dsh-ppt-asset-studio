# -*- coding: utf-8 -*-
"""本地合成器：把真实图片处理成可直接进 PPT 的背景/配图。

只做"保下限"的四件事：安全区裁切、文字遮罩、磨砂模糊、调色（双色调/去饱和/暗角）。
参数全走命令行，Node 侧拼参数，失败返回非 0 由调用方回落。

用法示例：
  python composite.py --in a.png --out b.png --w 1920 --h 1080 \
      --scrim bottom --scrim-color 000000 --scrim-strength 0.82 \
      --blur 0 --duotone "" --vignette 0.18 --saturate 1.0 --brightness 1.0
"""
from __future__ import annotations

import argparse
import json
import sys

from PIL import Image, ImageEnhance, ImageFilter, ImageOps


def hex2rgb(s: str):
    s = s.strip().lstrip("#")
    if len(s) == 3:
        s = "".join(c * 2 for c in s)
    return tuple(int(s[i : i + 2], 16) for i in (0, 2, 4))


def cover_crop(im: Image.Image, w: int, h: int) -> Image.Image:
    """等比铺满后居中裁切（安全区策略：先 scale 到覆盖，再按重心裁）。"""
    sw, sh = im.size
    scale = max(w / sw, h / sh)
    nw, nh = max(1, int(sw * scale + 0.5)), max(1, int(sh * scale + 0.5))
    im = im.resize((nw, nh), Image.LANCZOS)
    left = (nw - w) // 2
    top = int((nh - h) * 0.42)  # 略偏上，保留天空/主体
    return im.crop((left, top, left + w, top + h))


def gradient_scrim(w: int, h: int, mode: str, color: str, strength: float) -> Image.Image:
    """生成遮罩层（L 通道做 alpha）。"""
    mask = Image.new("L", (w, h), 0)
    px = mask.load()
    r, g, b = hex2rgb(color)
    layer = Image.new("RGBA", (w, h), (r, g, b, 0))
    out = layer.load()
    for y in range(h):
        for x in range(w):
            if mode == "bottom":
                t = max(0.0, (y / h - 0.35) / 0.65)
            elif mode == "left":
                t = max(0.0, (0.72 - x / w) / 0.72)
            elif mode == "radial":
                cx, cy = w * 0.5, h * 0.46
                d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / (0.62 * (w ** 2 + h ** 2) ** 0.5)
                t = min(1.0, max(0.0, (d - 0.35) / 0.65))
            elif mode == "band":
                t = 1.0 if 0.35 * h <= y <= 0.95 * h else 0.0
            else:
                t = 0.0
            a = int(255 * min(1.0, (t ** 1.5) * strength))
            if a:
                out[x, y] = (r, g, b, a)
    return layer


def vignette(im: Image.Image, strength: float) -> Image.Image:
    if strength <= 0:
        return im
    w, h = im.size
    mask = Image.new("L", (w, h), 0)
    px = mask.load()
    cx, cy = w / 2, h / 2
    maxd = (cx ** 2 + cy ** 2) ** 0.5
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / maxd
            v = int(255 * max(0.0, (d - 0.55) / 0.45) * strength)
            if v:
                px[x, y] = v
                if x + 1 < w:
                    px[x + 1, y] = v
                if y + 1 < h:
                    px[x, y + 1] = v
                if x + 1 < w and y + 1 < h:
                    px[x + 1, y + 1] = v
    dark = Image.new("RGBA", (w, h), (0, 0, 0, 255))
    dark.putalpha(mask)
    return Image.alpha_composite(im.convert("RGBA"), dark)


def duotone(im: Image.Image, a: str, b: str) -> Image.Image:
    if not a or not b:
        return im
    g = ImageOps.grayscale(im)
    lo, hi = hex2rgb(a), hex2rgb(b)
    lut = []
    for ch in range(3):
        for i in range(256):
            t = i / 255
            lut.append(int(lo[ch] + (hi[ch] - lo[ch]) * t))
    out = Image.merge("RGB", [g.point(lut[c * 256 : (c + 1) * 256]) for c in range(3)])
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", required=True)
    ap.add_argument("--out", dest="dst", required=True)
    ap.add_argument("--w", type=int, default=1920)
    ap.add_argument("--h", type=int, default=1080)
    ap.add_argument("--fit", default="cover")
    ap.add_argument("--scrim", default="none")
    ap.add_argument("--scrim-color", default="000000")
    ap.add_argument("--scrim-strength", type=float, default=0.8)
    ap.add_argument("--blur", type=float, default=0)
    ap.add_argument("--duotone", default="")
    ap.add_argument("--vignette", type=float, default=0.0)
    ap.add_argument("--saturate", type=float, default=1.0)
    ap.add_argument("--brightness", type=float, default=1.0)
    ap.add_argument("--contrast", type=float, default=1.0)
    args = ap.parse_args()

    im = Image.open(args.src)
    im = ImageOps.exif_transpose(im).convert("RGB")

    if args.fit == "cover":
        im = cover_crop(im, args.w, args.h)
    else:
        im.thumbnail((args.w, args.h), Image.LANCZOS)
        canvas = Image.new("RGB", (args.w, args.h), (10, 14, 24))
        canvas.paste(im, ((args.w - im.width) // 2, (args.h - im.height) // 2))
        im = canvas

    if args.blur > 0:
        im = im.filter(ImageFilter.GaussianBlur(args.blur))
    if args.duotone:
        parts = [p for p in args.duotone.split(",") if p.strip()]
        if len(parts) == 2:
            im = duotone(im, parts[0], parts[1])
    if args.saturate != 1.0:
        im = ImageEnhance.Color(im).enhance(args.saturate)
    if args.brightness != 1.0:
        im = ImageEnhance.Brightness(im).enhance(args.brightness)
    if args.contrast != 1.0:
        im = ImageEnhance.Contrast(im).enhance(args.contrast)

    im = im.convert("RGBA")
    if args.scrim and args.scrim != "none" and args.scrim_strength > 0:
        im = Image.alpha_composite(im, gradient_scrim(args.w, args.h, args.scrim, args.scrim_color, args.scrim_strength))
    im = vignette(im, args.vignette)

    im.convert("RGB").save(args.dst, "PNG", optimize=True)
    print(json.dumps({"ok": True, "out": args.dst, "w": args.w, "h": args.h}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        sys.exit(1)
