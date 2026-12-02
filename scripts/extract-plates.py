# -*- coding: utf-8 -*-
"""Extract text-free plates from reference images + best-effort full clean.

For each image:
  1) OCR word boxes (Windows.Media.Ocr, zh-Hans).
  2) Slide 16:9 crops over the image; score = text-pixel ratio + edge richness.
  3) Save the two cleanest crops as <id>-a.png / <id>-b.png (upscaled to 1600w only if small).
  4) Save a full best-effort cleaned PNG and a mask for inspection.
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
        return {'lines': []}
    return json.loads(r.stdout)

def text_mask(shape, boxes, pad=2):
    m = np.zeros(shape[:2], np.uint8)
    for x0, y0, x1, y1 in boxes:
        m[max(0, y0-pad):min(shape[0], y1+pad), max(0, x0-pad):min(shape[1], x1+pad)] = 255
    return m

def clean_full(img, boxes):
    m = text_mask(img.shape, boxes)
    m = cv2.dilate(m, np.ones((3, 3), np.uint8), 1)
    out = cv2.inpaint(img, m, 3, cv2.INPAINT_TELEA)
    return out, m

def crop_score(mask, crop):
    x, y, w, h = crop
    sub = mask[y:y+h, x:x+w]
    return float((sub > 0).sum()) / float(w * h)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--manifest', required=True)
    ap.add_argument('--outdir', required=True)
    args = ap.parse_args()
    man = json.load(open(args.manifest, encoding='utf-8'))
    outdir = os.path.abspath(args.outdir)
    os.makedirs(outdir, exist_ok=True)
    plates = []
    for item in man:
        src = item['src']
        img = cv2.imdecode(np.fromfile(src, np.uint8), cv2.IMREAD_COLOR)
        if img is None:
            print('MISS', item['id'], file=sys.stderr)
            continue
        h, w = img.shape[:2]
        data = ocr(src)
        boxes = []
        for line in data.get('lines', []):
            for wd in line.get('words', []):
                boxes.append([int(wd['x']), int(wd['y']), int(wd['x'] + wd['w']), int(wd['y'] + wd['h'])])
        mask = text_mask((h, w), boxes)
        # candidate 16:9 crops at 3 scales, sliding on a coarse grid
        cands = []
        for cw_ratio in (0.62, 0.72, 0.82):
            cw = int(w * cw_ratio)
            ch = int(cw * 9 / 16)
            if ch > h:
                ch = int(h * 0.86); cw = int(ch * 16 / 9)
            for y in range(0, max(1, h - ch + 1), max(24, ch // 6)):
                for x in range(0, max(1, w - cw + 1), max(24, cw // 6)):
                    sc = crop_score(mask, (x, y, cw, ch))
                    # 偏好画面中部、有内容的区域；过暗/过平的区域降权
                    sub = img[y:y+ch, x:x+cw]
                    gray = cv2.cvtColor(sub, cv2.COLOR_BGR2GRAY)
                    contrast = float(gray.std())
                    cands.append((sc, -contrast * 0.02, x, y, cw, ch))
        cands.sort(key=lambda t: t[0])
        picked = []
        for c in cands:
            if all(abs(c[2] - q[2]) + abs(c[3] - q[3]) > max(80, w // 8) for q in picked):
                picked.append(c)
            if len(picked) == 2:
                break
        for idx, (sc, _, x, y, cw, ch) in enumerate(picked):
            crop = img[y:y+ch, x:x+cw]
            if cw < 1600:
                crop = cv2.resize(crop, (1600, int(1600 * ch / cw)), interpolation=cv2.INTER_CUBIC)
            name = item['id'] + '-' + ('a' if idx == 0 else 'b') + '.png'
            dst = os.path.join(outdir, name)
            cv2.imencode('.png', crop)[1].tofile(dst)
            plates.append({'id': item['id'], 'name': item['name'], 'file': dst, 'kind': 'plate',
                           'textRatio': round(sc, 4), 'w': crop.shape[1], 'h': crop.shape[0],
                           'source': src, 'master': item.get('master'), 'category': item.get('category')})
        clean, m = clean_full(img, boxes)
        dst = os.path.join(outdir, item['id'] + '-clean.png')
        cv2.imencode('.png', clean)[1].tofile(dst)
        plates.append({'id': item['id'], 'name': item['name'], 'file': dst, 'kind': 'clean',
                       'textRatio': round(float((m > 0).sum()) / (w * h), 4), 'w': w, 'h': h,
                       'source': src, 'master': item.get('master'), 'category': item.get('category')})
        print('OK', item['id'], 'boxes', len(boxes), 'picked', [round(p[0], 4) for p in picked])
    with open(os.path.join(outdir, 'plates.json'), 'w', encoding='utf-8') as f:
        json.dump(plates, f, ensure_ascii=False, indent=1)
    print(json.dumps({'ok': True, 'plates': len(plates)}, ensure_ascii=False))

if __name__ == '__main__':
    main()
