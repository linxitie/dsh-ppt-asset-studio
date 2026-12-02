#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""把去字批次的 before/after 拼成联系表，便于人工验收。
用法: python -X utf8 scripts/clean-contact.py <clean-report.json> <out.png> [cols]
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

def font(size):
    for p in [r'C:\Windows\Fonts\msyh.ttc', r'C:\Windows\Fonts\simhei.ttf', r'C:\Windows\Fonts\arial.ttf']:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()

def main():
    report = json.load(open(sys.argv[1], encoding='utf-8'))
    out = sys.argv[2]
    cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3
    accept = set(x.strip() for x in (sys.argv[4].split(',') if len(sys.argv) > 4 else []) if x.strip())
    cell_w, gap, head = 520, 18, 54
    rows = (len(report['results']) + cols - 1) // cols
    # 每个单元格高度按 16:9 的 before/after 上下排布
    img_h = int(cell_w * 9 / 16)
    cell_h = head + img_h * 2 + 12
    sheet = Image.new('RGB', (cols * cell_w + (cols + 1) * gap, rows * cell_h + (rows + 1) * gap), (18, 24, 34))
    d = ImageDraw.Draw(sheet)
    f_id, f_tag, f_small = font(18), font(13), font(12)
    for i, r in enumerate(report['results']):
        cx, cy = i % cols, i // cols
        x = gap + cx * (cell_w + gap)
        y = gap + cy * (cell_h + gap)
        qa = r.get('qa') or {}
        ok = bool(qa.get('pass'))
        accepted = (str(r.get('id','')) in accept) if accept else ok
        d.text((x, y + 4), str(r.get('id', '')), font=f_id, fill=(235, 241, 248))
        tag = 'ACCEPT' if accepted else ('QA-ONLY' if ok else 'REJECT')
        d.text((x + 210, y + 7), tag, font=f_tag, fill=(80, 220, 160) if accepted else ((255, 200, 110) if ok else (255, 120, 110)))
        src = r.get('source', '')
        after = r.get('out', '')
        for k, (p, lab) in enumerate([(src, 'BEFORE'), (after, 'AFTER')]):
            yy = y + head + k * (img_h + 6)
            try:
                im = Image.open(p).convert('RGB')
                im = ImageOps.contain(im, (cell_w, img_h))
                bx = x + (cell_w - im.width) // 2
                sheet.paste(im, (bx, yy))
                d.text((x + 2, yy + 2), lab, font=f_small, fill=(255, 255, 255))
            except Exception as e:
                d.rectangle([x, yy, x + cell_w, yy + img_h], fill=(60, 20, 20))
                d.text((x + 8, yy + 8), 'missing: ' + os.path.basename(p), font=f_small, fill=(255, 160, 160))
        d.text((x, y + cell_h - 22), f"boxes {r.get('boxes', '-')} | mask {qa.get('maskPct', '-')}% | outDiff {qa.get('outsideMeanDiff', '-')}", font=f_small, fill=(160, 178, 196))
    sheet.save(out, 'PNG')
    print(out, sheet.size)

if __name__ == '__main__':
    main()
