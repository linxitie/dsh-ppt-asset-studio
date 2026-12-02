# -*- coding: utf-8 -*-
"""LaMa text removal for reference images. Uses Windows OCR boxes as mask."""
import argparse, json, os, subprocess
import numpy as np
from PIL import Image
from simple_lama_inpainting import SimpleLama

HERE = os.path.dirname(os.path.abspath(__file__))
PS1 = os.path.join(HERE, 'ocr-windows.ps1')

def ocr(path):
    r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', PS1, '-Path', path],
                       capture_output=True, text=True, encoding='utf-8')
    return json.loads(r.stdout) if r.returncode == 0 else {'lines': []}

def ocr_scaled(src, scale=2.0):
    """低对比小字在 1x 下会漏检；放大后再 OCR，把框按比例映射回原图。"""
    from PIL import Image
    im = Image.open(src).convert('RGB')
    w, h = im.size
    tmp = os.path.join(os.path.dirname(os.path.abspath(src)), '_ocr2x.png')
    im.resize((int(w * scale), int(h * scale)), Image.LANCZOS).save(tmp)
    d = ocr(tmp)
    try: os.remove(tmp)
    except OSError: pass
    for line in d.get('lines', []):
        for wd in line.get('words', []):
            for k in ('x', 'y', 'w', 'h'): wd[k] = wd[k] / scale
    return d

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--in', dest='src', required=True)
    ap.add_argument('--out', dest='out', required=True)
    ap.add_argument('--pad', type=int, default=4)
    ap.add_argument('--no-dilate', action='store_true')
    args = ap.parse_args()
    src = os.path.abspath(args.src)
    im = Image.open(src).convert('RGB')
    w, h = im.size
    data = ocr(src)
    d2 = ocr_scaled(src, 2.0)
    data['lines'] = data.get('lines', []) + d2.get('lines', [])
    mask = Image.new('L', (w, h), 0)
    px = np.array(mask)
    n = 0
    for line in data.get('lines', []):
        ws = line.get('words', [])
        if not ws: continue
        # 行级并集：把同一行词间空隙、低对比字一起盖住，避免残留半截笔画
        lx0 = min(int(w0['x']) for w0 in ws); ly0 = min(int(w0['y']) for w0 in ws)
        lx1 = max(int(w0['x'] + w0['w']) for w0 in ws); ly1 = max(int(w0['y'] + w0['h']) for w0 in ws)
        pad = args.pad + max(2, int((ly1 - ly0) * 0.10))
        x0 = max(0, lx0 - pad); y0 = max(0, ly0 - pad)
        x1 = min(w, lx1 + pad); y1 = min(h, ly1 + pad)
        if x1 - x0 < 2 or y1 - y0 < 2: continue
        px[y0:y1, x0:x1] = 255
        n += 1
    mask = Image.fromarray(px)
    model = SimpleLama()
    out = model(im, mask)
    out = out.resize((w, h), Image.LANCZOS)
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    out.save(args.out)
    print(json.dumps({'ok': True, 'out': os.path.abspath(args.out), 'boxes': n, 'w': w, 'h': h}))

if __name__ == '__main__':
    main()
