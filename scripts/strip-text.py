# -*- coding: utf-8 -*-
"""Remove every OCR-detected text block from a reference image, keep the plate.

Usage: python -X utf8 strip-text.py --in a.png --out b.png [--mask m.png] [--json o.json]
Calls scripts/ocr-windows.ps1 (Windows.Media.Ocr, zh-Hans) for word boxes, pads each
box by 18% of its height, then cv2.inpaint(TELEA). Never upscales; preserves size.
"""
import argparse, json, os, subprocess, sys
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PS1 = os.path.join(HERE, 'ocr-windows.ps1')

def ocr(path):
    r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', PS1, '-Path', path],
                       capture_output=True, text=True, encoding='utf-8')
    if r.returncode != 0:
        raise RuntimeError('ocr failed: ' + (r.stderr or '')[:400])
    return json.loads(r.stdout)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--in', dest='src', required=True)
    ap.add_argument('--out', dest='out', required=True)
    ap.add_argument('--mask', dest='mask', default='')
    ap.add_argument('--json', dest='js', default='')
    args = ap.parse_args()
    src = os.path.abspath(args.src)
    img = cv2.imdecode(np.fromfile(src, dtype=np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise SystemExit('cannot read ' + src)
    h, w = img.shape[:2]
    data = ocr(src)
    mask = np.zeros((h, w), np.uint8)
    boxes = []
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    for line in data.get('lines', []):
        for wd in line.get('words', []):
            x, y, bw, bh = wd['x'], wd['y'], wd['w'], wd['h']
            pad = max(3, int(round(bh * 0.16)))
            x0, y0 = max(0, int(x) - pad), max(0, int(y) - pad)
            x1, y1 = min(w, int(x + bw) + pad), min(h, int(y + bh) + pad)
            if x1 - x0 < 3 or y1 - y0 < 3:
                continue
            # 只抹笔画，不抹整块底色：用局部中值当"背景"，差异大的像素才是字
            crop = gray[y0:y1, x0:x1]
            k = max(5, (min(crop.shape) // 2) * 2 + 1)
            bg = cv2.medianBlur(crop, min(k, 31))
            diff = cv2.absdiff(crop, bg)
            thr = max(10, int(np.percentile(diff, 72) * 0.55))
            m = (diff > thr).astype(np.uint8) * 255
            # 去掉细碎噪点，保留连续笔画
            m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((2, 2), np.uint8))
            m = cv2.dilate(m, np.ones((3, 3), np.uint8), iterations=1)
            if m.mean() < 1.0:
                m = np.full(crop.shape, 255, np.uint8)
            mask[y0:y1, x0:x1] = np.maximum(mask[y0:y1, x0:x1], m)
            boxes.append([x0, y0, x1, y1, wd.get('t', '')])
    ratio = float((mask > 0).sum()) / float(w * h)
    if ratio > 0.02:
        # 大字号/密集文字：横向再扩一点，避免笔画残边
        mask = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=1)
    clean = cv2.inpaint(img, mask, 3, cv2.INPAINT_TELEA)
    # 轻微中值，压掉 inpaint 的细线噪点，但只在蒙版附近
    blur = cv2.medianBlur(clean, 3)
    clean = np.where(mask[..., None] > 0, blur, clean)
    out = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    cv2.imencode('.png', clean)[1].tofile(out)
    if args.mask:
        mp = os.path.abspath(args.mask)
        os.makedirs(os.path.dirname(mp), exist_ok=True)
        cv2.imencode('.png', mask)[1].tofile(mp)
    if args.js:
        jp = os.path.abspath(args.js)
        os.makedirs(os.path.dirname(jp), exist_ok=True)
        with open(jp, 'w', encoding='utf-8') as f:
            json.dump({'src': src, 'w': w, 'h': h, 'textRatio': round(ratio, 4),
                       'boxes': boxes, 'lines': [l.get('text', '') for l in data.get('lines', [])]}, f, ensure_ascii=False, indent=1)
    print(json.dumps({'ok': True, 'out': out, 'w': w, 'h': h, 'textRatio': round(ratio, 4), 'boxes': len(boxes)}, ensure_ascii=False))

if __name__ == '__main__':
    main()
