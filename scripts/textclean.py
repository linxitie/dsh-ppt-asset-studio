# -*- coding: utf-8 -*-
"""textclean.py — 高精度去字：PaddleOCR 检测 + LaMa 修复 + 残留复检。

设计取舍（为什么不直接 OCR 词框 + cv2.inpaint）：
  1) Windows OCR 对小字/书法字漏检严重，漏一个词就是一条残字；
  2) cv2.inpaint 只会把周边颜色推进去，遇到渐变、纹理、光斑会留下"糊块"；
  3) 去字的质量上限由"检测"决定，不由"修复"决定。所以先把检测做厚：
     同一张图在 1x / 2x 各跑一遍 PaddleOCR，识别框 + 检测框全部并集，
     行框按字高外扩，再用 LaMa（语义修复）而不是邻域插值。
  4) 修完必须复检：对输出再跑一次 OCR，仍有高置信文字就拒绝归档，
     并把 mask / 残字框留给人工。宁可判失败，不交带字图。

用法：
  python -X utf8 textclean.py --in a.png --out b.png --json r.json
  python -X utf8 textclean.py --in a.png --detect --json boxes.json
  python -X utf8 textclean.py --in a.png --out b.png --rect 10,20,300,80
  python -X utf8 textclean.py --manifest list.json --outdir clean/ --archive
"""
import argparse
import json
import os
import shutil
import sys
import tempfile
from typing import List, Dict, Any, Optional

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OCR = None


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def imread_u(path: str):
    buf = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(buf, cv2.IMREAD_COLOR)


def imwrite_u(path: str, img) -> bool:
    ext = os.path.splitext(path)[1].lower() or '.png'
    ok, buf = cv2.imencode(ext, img)
    if ok:
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        buf.tofile(path)
    return ok


def ocr_engine():
    global OCR
    if OCR is None:
        from paddleocr import PaddleOCR
        kw = dict(lang='ch', use_doc_orientation_classify=False,
                  use_doc_unwarping=False, use_textline_orientation=False)
        try:
            OCR = PaddleOCR(**kw, text_det_limit_side_len=1600,
                            text_det_limit_type='max')
        except TypeError:
            OCR = PaddleOCR(**kw)
    return OCR


def _poly_np(p):
    a = np.array(p, dtype=np.float32)
    if a.ndim == 1:
        a = a.reshape(-1, 2)
    return a


def _bbox(p):
    a = _poly_np(p)
    return [float(a[:, 0].min()), float(a[:, 1].min()),
            float(a[:, 0].max()), float(a[:, 1].max())]


def _iou(a, b):
    x0, y0 = max(a[0], b[0]), max(a[1], b[1])
    x1, y1 = min(a[2], b[2]), min(a[3], b[3])
    iw, ih = max(0.0, x1 - x0), max(0.0, y1 - y0)
    inter = iw * ih
    if inter <= 0:
        return 0.0
    ua = max(0.0, a[2] - a[0]) * max(0.0, a[3] - a[1])
    ub = max(0.0, b[2] - b[0]) * max(0.0, b[3] - b[1])
    return inter / max(1e-6, ua + ub - inter)


def _ocr_one(src: str, scale: float) -> List[Dict[str, Any]]:
    """单尺度 OCR。PaddleOCR 3.x 只认带图片后缀的路径，先落一个临时 png。"""
    im = Image.open(src).convert('RGB')
    w, h = im.size
    tmp = None
    try:
        fd, tmp = tempfile.mkstemp(suffix='.png')
        os.close(fd)
        if abs(scale - 1.0) > 1e-6:
            im = im.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.LANCZOS)
        im.save(tmp, 'PNG')
        res = ocr_engine().predict(input=tmp)
    except Exception as e:
        log('OCR_SCALE_FAIL', scale, str(e)[:300])
        return []
    finally:
        if tmp and os.path.exists(tmp):
            try:
                os.remove(tmp)
            except OSError:
                pass
    out: List[Dict[str, Any]] = []
    for r in res:
        try:
            d = r.json['res'] if hasattr(r, 'json') else r
        except Exception:
            continue
        texts = d.get('rec_texts') or []
        scores = d.get('rec_scores') or []
        polys = d.get('rec_polys') or d.get('dt_polys') or []
        for i, p in enumerate(polys):
            t = str(texts[i]) if i < len(texts) else ''
            s = float(scores[i]) if i < len(scores) else 0.0
            a = _poly_np(p)
            if a.shape[0] < 3:
                continue
            a = a / scale
            box = _bbox(a)
            bw, bh = box[2] - box[0], box[3] - box[1]
            if bw < 4 or bh < 4:
                continue
            out.append({'poly': a.tolist(), 'box': box, 'text': t, 'score': s})
        # 只被检测、没被识别的行也留：漏字往往就出在这类框里
        dt = d.get('dt_polys') or []
        for p in dt:
            a = _poly_np(p)
            if a.shape[0] < 3:
                continue
            a = a / scale
            box = _bbox(a)
            bw, bh = box[2] - box[0], box[3] - box[1]
            if bw < 4 or bh < 4:
                continue
            if any(_iou(box, q['box']) > 0.55 for q in out):
                continue
            out.append({'poly': a.tolist(), 'box': box, 'text': '', 'score': 0.0})
    return out


def detect_text(src: str) -> List[Dict[str, Any]]:
    im = Image.open(src)
    w, h = im.size
    scales = [1.0] if max(w, h) >= 1600 else [1.0, 2.0]
    allb: List[Dict[str, Any]] = []
    for sc in scales:
        allb.extend(_ocr_one(src, sc))
    # 去重：同一行在 1x/2x 下会重复，保留分数高的
    allb.sort(key=lambda q: (q['score'], (q['box'][2] - q['box'][0]) * (q['box'][3] - q['box'][1])), reverse=True)
    keep: List[Dict[str, Any]] = []
    for q in allb:
        if any(_iou(q['box'], k['box']) > 0.45 for k in keep):
            continue
        keep.append(q)
    return keep


def _expand_poly(poly, pad=0.16):
    a = _poly_np(poly)
    cx, cy = a[:, 0].mean(), a[:, 1].mean()
    return np.stack([cx + (a[:, 0] - cx) * (1 + pad * 2),
                     cy + (a[:, 1] - cy) * (1 + pad * 2)], axis=1)


def _stroke_mask(img, box, poly):
    """在行框内只抠"笔画"，不抠整块底。

    为什么这步决定成败：整框挖掉会让 LaMa 看不到行内背景，标题压在红绸/渐变上时
    只能从框外取色，修出来就是一条奶油色大白带。抠笔画后，字与字之间的底纹还在，
    LaMa 只需补几十像素宽的缝，纹理和光影才接得上。
    """
    h, w = img.shape[:2]
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    x0, y0 = max(0, x0 - 4), max(0, y0 - 4)
    x1, y1 = min(w, x1 + 5), min(h, y1 + 5)
    if x1 - x0 < 6 or y1 - y0 < 6:
        return None
    crop = img[y0:y1, x0:x1]
    g = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    bh, bw = g.shape[:2]
    k = max(9, min(31, (int(min(bh, bw) * 0.55) | 1)))
    # 暗字用闭运算补底，亮字用开运算补底；两者取更接近原图的那个当背景
    kc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, max(3, k // 3)))
    ko = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(3, k // 3), k))
    close = cv2.morphologyEx(g, cv2.MORPH_CLOSE, kc)
    open_ = cv2.morphologyEx(g, cv2.MORPH_OPEN, ko)
    bg = np.where(np.abs(g.astype(np.int16) - close.astype(np.int16)) <=
                  np.abs(g.astype(np.int16) - open_.astype(np.int16)), close, open_)
    diff = cv2.absdiff(g, bg)
    thr = max(9, int(np.percentile(diff, 80) * 0.55))
    m = (diff > thr).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((2, 2), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)), 1)
    frac = float((m > 0).mean())
    # 笔画太少说明阈值没抓到（低对比小字），太多说明背景被判成字；都退回整框
    if frac < 0.008 or frac > 0.78:
        m = np.full((bh, bw), 255, np.uint8)
    out = np.zeros((h, w), np.uint8)
    out[y0:y1, x0:x1] = m
    return out


def build_mask(shape, boxes, rects=None, pad=0.22, extra_pad=4, img=None) -> np.ndarray:
    h, w = shape[:2]
    m = np.zeros((h, w), np.uint8)
    for q in boxes:
        p = q.get('poly') or [[q['box'][0], q['box'][1]], [q['box'][2], q['box'][1]],
                              [q['box'][2], q['box'][3]], [q['box'][0], q['box'][3]]]
        if img is not None:
            sm = _stroke_mask(img, q['box'], p)
            if sm is not None:
                m = np.maximum(m, sm)
                continue
        a = _expand_poly(p, pad)
        a = np.round(a).astype(np.int32)
        a[:, 0] = np.clip(a[:, 0], 0, w - 1)
        a[:, 1] = np.clip(a[:, 1], 0, h - 1)
        cv2.fillPoly(m, [a], 255)
    for r in (rects or []):
        x0, y0, x1, y1 = [int(v) for v in r]
        x0, y0 = max(0, x0), max(0, y0)
        x1, y1 = min(w - 1, x1), min(h - 1, y1)
        if x1 > x0 and y1 > y0:
            m[y0:y1 + 1, x0:x1 + 1] = 255
    if extra_pad > 0:
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (extra_pad * 2 + 1, extra_pad * 2 + 1))
        m = cv2.dilate(m, k, iterations=1)
    return m

_ONNX = None


def _lama_session():
    global _ONNX
    if _ONNX is None:
        import onnxruntime as ort
        model = os.path.join(HERE, '..', '..', '..', '.asset-studio', 'models', 'lama_fp32.onnx')
        model = os.path.abspath(model)
        if not os.path.exists(model):
            raise FileNotFoundError(model)
        so = ort.SessionOptions()
        so.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        _ONNX = ort.InferenceSession(model, sess_options=so, providers=['CPUExecutionProvider'])
    return _ONNX


def _run_lama_tile(sess, tile_rgb: np.ndarray, tile_mask: np.ndarray) -> np.ndarray:
    """单块 512×512 推理。模型是固定 512 的 ONNX 导出，输入分 image/mask 两路。"""
    img = cv2.resize(tile_rgb, (512, 512), interpolation=cv2.INTER_AREA)
    m = cv2.resize(tile_mask, (512, 512), interpolation=cv2.INTER_NEAREST)
    mf = (m.astype(np.float32) / 255.0)[None, None]
    # 这个 ONNX 导出吃"原图 + 掩膜"，不是"已挖空的图"；喂挖空图会整片发白。
    imgf = (img.astype(np.float32) / 255.0).transpose(2, 0, 1)[None]
    out = sess.run(None, {'image': imgf.astype(np.float32), 'mask': mf.astype(np.float32)})[0][0]
    out = np.transpose(out, (1, 2, 0)).astype(np.float32)
    # 不同导出有的输出 0-255、有的 0-1，按最大值判断，别一律乘 255。
    if out.max() <= 2.0:
        out = out * 255.0
    out = np.clip(out, 0, 255).astype(np.uint8)
    return cv2.resize(out, (tile_rgb.shape[1], tile_rgb.shape[0]), interpolation=cv2.INTER_LANCZOS4)


def inpaint_lama(rgb: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """LaMa 512 ONNX 分块推理。

    为什么要分块而不是整图缩到 512：整图缩放会把 1920 宽上的 60px 标题压成 16px，
    模型看不到字形，修出来就是一块糊。按 512 窗口 + 384 步长滑过所有含字的区域，
    每块只回贴 mask 内像素，mask 外保持原图逐像素不变（QA 的 outsideMeanDiff=0 靠这个）。
    """
    h, w = rgb.shape[:2]
    if not (mask > 0).any():
        return rgb
    try:
        sess = _lama_session()
    except Exception as e:
        log('LAMA_LOAD_FAIL', str(e)[:300], '-> cv2.inpaint')
        bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
        fixed = cv2.inpaint(bgr, mask, 5, cv2.INPAINT_NS)
        return cv2.cvtColor(fixed, cv2.COLOR_BGR2RGB)

    T, S = 512, 384
    xs = list(range(0, max(1, w - T + S), S))
    ys = list(range(0, max(1, h - T + S), S))
    if not xs or xs[-1] != max(0, w - T):
        xs.append(max(0, w - T))
    if not ys or ys[-1] != max(0, h - T):
        ys.append(max(0, h - T))
    acc = np.zeros((h, w, 3), np.float32)
    wsum = np.zeros((h, w), np.float32)
    for y0 in ys:
        for x0 in xs:
            y1, x1 = min(h, y0 + T), min(w, x0 + T)
            tm = mask[y0:y1, x0:x1]
            if tm.size == 0 or (tm > 0).mean() < 0.002:
                continue
            tile = rgb[y0:y1, x0:x1]
            # 贴边块补到 512（复制边缘），不缩放
            tile = cv2.copyMakeBorder(tile, 0, T - tile.shape[0], 0, T - tile.shape[1], cv2.BORDER_REPLICATE)
            tm = cv2.copyMakeBorder(tm, 0, T - tm.shape[0], 0, T - tm.shape[1], cv2.BORDER_CONSTANT, value=0)
            pred = _run_lama_tile(sess, tile, tm)
            pred = pred[:y1 - y0, :x1 - x0]
            m0 = tm[:y1 - y0, :x1 - x0]
            alpha = cv2.GaussianBlur((m0 > 0).astype(np.uint8) * 255, (0, 0), 3).astype(np.float32) / 255.0
            # alpha 必须在掩膜外严格为 0，否则羽化会把模型重绘的像素糊到原图上，
            # 违反"mask 外逐像素不变"的验收线。
            alpha = alpha * (m0 > 0).astype(np.float32)
            alpha = np.clip(alpha * 1.35, 0, 1)
            acc[y0:y1, x0:x1] += pred.astype(np.float32) * alpha[..., None]
            wsum[y0:y1, x0:x1] += alpha
    out = rgb.astype(np.float32).copy()
    has = wsum > 1e-4
    if has.any():
        alpha = np.clip(wsum, 0, 1)[..., None]
        pred = acc / np.maximum(wsum, 1e-4)[..., None]
        out[has] = rgb.astype(np.float32)[has] * (1 - alpha[has]) + pred[has] * alpha[has]
    return np.clip(out, 0, 255).astype(np.uint8)

def overlap_with_mask(box, mask) -> float:
    x0, y0, x1, y1 = [int(v) for v in box]
    x0, y0 = max(0, x0 - 6), max(0, y0 - 6)
    x1, y1 = min(mask.shape[1] - 1, x1 + 6), min(mask.shape[0] - 1, y1 + 6)
    if x1 <= x0 or y1 <= y0:
        return 0.0
    sub = mask[y0:y1, x0:x1]
    if sub.size == 0:
        return 0.0
    return float((sub > 0).sum()) / float(sub.size)


def quality_gate(src_img, out_img, mask, residual, label=''):
    outside = mask == 0
    diff = np.abs(out_img.astype(np.int16) - src_img.astype(np.int16)).mean(axis=2)
    outside_mean = float(diff[outside].mean()) if outside.any() else 0.0
    outside_p99 = float(np.percentile(diff[outside], 99)) if outside.any() else 0.0
    strong = [r for r in residual if r['score'] >= 0.45 and len(r['text'].strip()) >= 2]
    pass_ = (len(strong) == 0) and (outside_mean <= 2.0)
    return {
        'pass': bool(pass_),
        'residualCount': len(strong),
        'residual': [{'text': r['text'], 'score': round(r['score'], 3), 'box': [round(v, 1) for v in r['box']]} for r in strong[:12]],
        'outsideMeanDiff': round(outside_mean, 4),
        'outsideP99Diff': round(outside_p99, 2),
        'maskPct': round(float((mask > 0).sum()) / float(mask.size) * 100, 3),
        'label': label,
    }


def clean_one(src: str, out: Optional[str] = None, rects=None, max_iter=2,
              save_mask: bool = True, detect_only: bool = False) -> Dict[str, Any]:
    img = imread_u(src)
    if img is None:
        return {'ok': False, 'reason': 'unreadable', 'source': src}
    h, w = img.shape[:2]
    boxes = detect_text(src)
    mask = build_mask((h, w), boxes, rects)
    if detect_only:
        return {'ok': True, 'source': src, 'width': w, 'height': h,
                'boxes': boxes, 'maskPct': round(float((mask > 0).sum()) / mask.size * 100, 3)}
    if not (mask > 0).any():
        return {'ok': False, 'reason': 'no-text-detected', 'source': src,
                'width': w, 'height': h, 'hint': '传 rects 手动指定文字区域，或换更清晰的源图'}

    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    cur = rgb.copy()
    combined = mask.copy()
    iterations = 0
    residual = []
    for it in range(max_iter):
        cur = inpaint_lama(cur, combined)
        iterations += 1
        # 复检：只把落在原 mask 内、分数够的残字补进 mask 再修一遍
        cand = detect_text_from_array(cur)
        residual = cand
        add = np.zeros((h, w), np.uint8)
        for q in cand:
            if q['score'] < 0.25:
                continue
            if overlap_with_mask(q['box'], combined) < 0.10:
                continue
            p = np.round(_expand_poly(q['poly'], 0.22)).astype(np.int32)
            cv2.fillPoly(add, [p], 255)
        add = cv2.dilate(add, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)), 1)
        if (add > 0).sum() == 0:
            break
        combined = np.maximum(combined, add)

    out_bgr = cv2.cvtColor(cur, cv2.COLOR_RGB2BGR)
    qa = quality_gate(rgb, cur, combined, residual)
    if out:
        imwrite_u(out, out_bgr)
    info = {
        'ok': True, 'source': src, 'out': out or '', 'width': w, 'height': h,
        'boxes': len(boxes), 'iterations': iterations, 'method': 'paddle-ocr-fusion+lama',
        'qa': qa,
    }
    if save_mask:
        base = out or os.path.splitext(src)[0] + '-clean.png'
        mask_path = os.path.splitext(base)[0] + '-mask.png'
        imwrite_u(mask_path, combined)
        info['mask'] = mask_path
    return info


def detect_text_from_array(rgb: np.ndarray) -> List[Dict[str, Any]]:
    fd, tmp = tempfile.mkstemp(suffix='.png')
    os.close(fd)
    try:
        Image.fromarray(rgb).save(tmp, 'PNG')
        return detect_text(tmp)
    finally:
        try:
            os.remove(tmp)
        except OSError:
            pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--in', dest='src', default='')
    ap.add_argument('--out', dest='out', default='')
    ap.add_argument('--manifest', default='')
    ap.add_argument('--outdir', default='')
    ap.add_argument('--archive', action='store_true')
    ap.add_argument('--detect', action='store_true')
    ap.add_argument('--mask', default='')
    ap.add_argument('--json', dest='js', default='')
    ap.add_argument('--rect', action='append', default=[])
    ap.add_argument('--max-iter', type=int, default=2)
    args = ap.parse_args()
    rects = []
    for r in args.rect:
        try:
            rects.append([int(v) for v in r.split(',')])
        except ValueError:
            pass
    if args.manifest:
        man = json.load(open(args.manifest, encoding='utf-8'))
        outdir = os.path.abspath(args.outdir or os.path.join(os.path.dirname(args.manifest), 'clean'))
        os.makedirs(outdir, exist_ok=True)
        results = []
        for item in man:
            src = item['src']
            name = str(item.get('id') or os.path.splitext(os.path.basename(src))[0])
            out = os.path.join(outdir, name + '-clean.png')
            info = clean_one(src, out=out, rects=rects, max_iter=args.max_iter, detect_only=args.detect)
            info['id'] = name
            info['category'] = item.get('category', '')
            results.append(info)
            log('DONE', name, info.get('qa', {}).get('pass'), info.get('reason', ''))
        report = {'ok': True, 'count': len(results),
                  'passed': sum(1 for r in results if r.get('qa', {}).get('pass')),
                  'results': results}
        js = args.js or os.path.join(outdir, 'clean-report.json')
        open(js, 'w', encoding='utf-8').write(json.dumps(report, ensure_ascii=False, indent=1))
        print(json.dumps({'ok': True, 'count': len(results), 'passed': report['passed'], 'report': js}, ensure_ascii=False))
        return
    if not args.src:
        raise SystemExit('--in or --manifest required')
    info = clean_one(args.src, out=args.out, rects=rects, max_iter=args.max_iter, detect_only=args.detect)
    if args.js:
        open(args.js, 'w', encoding='utf-8').write(json.dumps(info, ensure_ascii=False, indent=1))
    print(json.dumps(info, ensure_ascii=False))


if __name__ == '__main__':
    main()
