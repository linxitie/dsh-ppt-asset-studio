# -*- coding: utf-8 -*-
"""本地图库索引：把磁盘上的真实图片变成"可按语义查"的资产。

只做三件事：
1. 扫目录、读尺寸/比例；
2. 提 3 个主色 + 亮度/饱和度，供"按配色检索"；
3. 从文件名里的中文标签抽 tag（references 命名是 `<sha8>-<风格>-<细节>.png`）。

用法：python media_index.py --roots <dir1> <dir2> --out index.json
"""
from __future__ import annotations

import argparse
import colorsys
import io
import json
import os
import re
from PIL import Image, ImageStat

EXTS = {".png", ".jpg", ".jpeg", ".webp"}
TAG_SPLIT = re.compile(r"[-_·\s]+")


def dominant_colors(im: Image.Image, k: int = 3):
    small = im.convert("RGB").resize((64, 64), Image.LANCZOS)
    q = small.quantize(colors=k, method=Image.MEDIANCUT)
    palette = q.getpalette() or []
    counts = sorted(q.getcolors() or [], reverse=True)
    out = []
    for count, idx in counts[:k]:
        r, g, b = palette[idx * 3 : idx * 3 + 3]
        out.append({"hex": "#%02X%02X%02X" % (r, g, b), "ratio": round(count / 4096, 3)})
    return out


def stats(im: Image.Image):
    rgb = im.convert("RGB").resize((48, 48), Image.LANCZOS)
    stat = ImageStat.Stat(rgb)
    r, g, b = stat.mean
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return {
        "brightness": round(l, 3),
        "saturation": round(s, 3),
        "hue": round(h * 360, 1),
        "gray": round(ImageStat.Stat(rgb.convert("L")).stddev[0], 1),
    }


def tags_from_name(name: str):
    stem = os.path.splitext(name)[0]
    parts = [p for p in TAG_SPLIT.split(stem) if p]
    return [p for p in parts if not re.fullmatch(r"[0-9a-f]{6,}", p)]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--roots", nargs="+", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    items = []
    seen = set()
    for root in args.roots:
        if not os.path.isdir(root):
            continue
        for dirpath, _dirnames, filenames in os.walk(root):
            for fn in filenames:
                # attachments 里的对象是无扩展名的 sha256 blob，必须嗅探格式再决定收不收
                ext = os.path.splitext(fn)[1].lower()
                if ext and ext not in EXTS:
                    continue
                path = os.path.join(dirpath, fn)
                key = os.path.abspath(path)
                if key in seen:
                    continue
                seen.add(key)
                try:
                    if ext in EXTS:
                        im = Image.open(path)
                    else:
                        with open(path, "rb") as fh:
                            im = Image.open(io.BytesIO(fh.read()))
                    im.load()
                except Exception:  # noqa: BLE001
                    continue
                w, h = im.size
                if w < 600 or h < 400:
                    continue
                items.append(
                    {
                        "id": os.path.splitext(fn)[0][:8],
                        "path": path,
                        "file": fn,
                        "source": "local:" + os.path.basename(root.rstrip("\\/")),
                        "w": w,
                        "h": h,
                        "aspect": round(w / h, 3),
                        "tags": tags_from_name(fn),
                        "colors": dominant_colors(im),
                        **stats(im),
                    }
                )

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump({"generatedAt": __import__("time").strftime("%Y-%m-%dT%H:%M:%S"), "items": items}, fh, ensure_ascii=False, indent=1)
    print(json.dumps({"ok": True, "count": len(items), "out": args.out}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
