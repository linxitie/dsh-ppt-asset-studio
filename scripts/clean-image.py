# -*- coding: utf-8 -*-
"""clean-image.py —— 素材净化：把图上的大字/水印/角标抹掉，让它可以当背景层。

为什么不用"整块高斯模糊"：糊过之后那片区域没有纹理，一眼就看得出补过。
这里按区域性质分两条路——
  clone  ：区域纹理复杂（监控墙、城市夜景、机房）→ 从邻近取一块同尺寸的补丁，
           软边羽化 + LAB 均值和方差对齐，视觉上延续纹理；
  inpaint：区域平坦（纯色渐变、暗场天空）→ cv2.inpaint(TELEA)，小面积几乎无痕。
判据是区域内的梯度能量：std(Laplacian) < 12 视为平坦。

用法：
  python -X utf8 clean-image.py in.png out.png --rect 100,80,900,260 --rect ...
  python -X utf8 clean-image.py in.png out.png --detect            # 只报告候选框
  python -X utf8 clean-image.py in.png out.png --mask m.png        # 外部蒙版（白=抹）
输出 JSON：{"ok":true,"rects":[...],"modes":[...],"out":"...","report":"..."}
"""
import argparse
import json
import os
import sys

import cv2
import numpy as np


def imread_u(path):
    """cv2.imread 在 Windows 上用 ANSI 解码路径，中文目录一律打不开；
    走 np.fromfile + imdecode 才稳。"""
    buf = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(buf, cv2.IMREAD_COLOR)


def imwrite_u(path, img):
    ext = os.path.splitext(path)[1] or ".png"
    ok, buf = cv2.imencode(ext, img)
    if ok:
        buf.tofile(path)
    return ok


def _components(mask, min_area, max_area, h, w, min_solid, max_solid, ratio_min=0.6):
    n, _, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    total = float(h * w)
    out = []
    for i in range(1, n):
        x, y, bw, bh, area = stats[i]
        if area < total * min_area or area > total * max_area:
            continue
        if bh < h * 0.02 or bw < w * 0.03:
            continue
        if bw / float(bh) < ratio_min:
            continue
        solid = area / float(bw * bh)
        if solid < min_solid or solid > max_solid:
            continue
        out.append([int(x), int(y), int(bw), int(bh)])
    return out


def detect(img, min_area=0.0006, max_area=0.12):
    """找"像叠加文字"的连通块。

    两条通道，因为设计稿上的标题只有两类：
      light —— 白/近白的大字压在蓝底上（"智慧公安""数据、算法、算力"）。
               阈值落在低饱和高亮上，比边缘检测稳得多：网络线的边缘太碎，一闭运算全糊成一片。
      edge  —— 深色字压浅底（文档截图、浅色 HUD）。用形态学梯度 + Otsu。
    两条都要求"块内不是实心"：实心白块是面板，不是字。
    """
    h, w = img.shape[:2]
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    V, S = hsv[:, :, 2], hsv[:, :, 1]
    light = ((V > 190) & (S < 50)).astype(np.uint8) * 255
    light = cv2.morphologyEx(light, cv2.MORPH_CLOSE,
                             cv2.getStructuringElement(cv2.MORPH_RECT, (max(9, w // 50), max(5, h // 90))),
                             iterations=2)
    boxes = _components(light, min_area, max_area, h, w, 0.25, 0.86, ratio_min=1.2)

    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    g = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(g)
    grad = cv2.morphologyEx(g, cv2.MORPH_GRADIENT, cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3)))
    _, bw = cv2.threshold(grad, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    bw = cv2.morphologyEx(bw, cv2.MORPH_CLOSE,
                          cv2.getStructuringElement(cv2.MORPH_RECT, (max(9, w // 110), 5)), iterations=2)
    boxes += _components(bw, min_area, max_area, h, w, 0.12, 0.94, ratio_min=0.8)
    return merge(boxes, gap=int(h * 0.035))


def merge(boxes, gap=24):
    """把同一行的字块并成一条——逐字擦会留下一排补丁。"""
    if not boxes:
        return []
    boxes = sorted(boxes, key=lambda b: (b[1], b[0]))
    out = []
    for b in boxes:
        hit = None
        for o in out:
            if not (b[0] > o[0] + o[2] + gap or o[0] > b[0] + b[2] + gap) and \
               not (b[1] > o[1] + o[3] + gap or o[1] > b[1] + b[3] + gap):
                hit = o
                break
        if hit is None:
            out.append(list(b))
        else:
            x2 = max(hit[0] + hit[2], b[0] + b[2])
            y2 = max(hit[1] + hit[3], b[1] + b[3])
            hit[0] = min(hit[0], b[0]); hit[1] = min(hit[1], b[1])
            hit[2] = x2 - hit[0]; hit[3] = y2 - hit[1]
    return out


def flatness(img, r):
    """量的是**框外的环**，不是框内。

    框内有字，字本身的边缘会把 Laplacian 抬得很高，于是"天空 + 一行大字"被误判成
    "复杂纹理"，走 clone 反而更糟。判断背景性质就该看紧贴框外的那一圈。
    """
    x, y, w, h = r
    H, W = img.shape[:2]
    pad = max(6, int(min(w, h) * 0.18))
    x0, y0 = max(0, x - pad), max(0, y - pad)
    x1, y1 = min(W, x + w + pad), min(H, y + h + pad)
    outer = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
    mask = np.full(outer.shape, 255, np.uint8)
    ix0, iy0 = x - x0, y - y0
    mask[iy0:iy0 + h, ix0:ix0 + w] = 0
    ring = outer[mask > 0]
    if ring.size < 32:
        return 0.0
    lap = cv2.Laplacian(outer, cv2.CV_32F)
    return float(lap[mask > 0].std())


def match_color(patch, ref):
    """把补丁的 LAB 均值/方差对齐到参考区，避免补丁比周围亮一档。"""
    p = cv2.cvtColor(patch, cv2.COLOR_BGR2LAB).astype(np.float32)
    r = cv2.cvtColor(ref, cv2.COLOR_BGR2LAB).astype(np.float32)
    for c in range(3):
        pm, ps = p[:, :, c].mean(), p[:, :, c].std() + 1e-6
        rm, rs = r[:, :, c].mean(), r[:, :, c].std()
        p[:, :, c] = (p[:, :, c] - pm) / ps * rs + rm
    return cv2.cvtColor(np.clip(p, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def laplace_fill(img, r):
    """用边界扩散把区域"长"出来——这是渐变/暗场背景的正解。

    为什么不是 inpaint：Telea 会从边界往里"拉"像素，大区域拉出来的是一块发灰的塑料。
    Laplace 解的是"内部 = 边界的调和插值"，只要背景是缓慢变化的（天空、暗场、
    渐变蒙版），解出来的就是一条无缝的过渡，连亮度的走向都对。
    在 1/16 尺寸上迭代，够快也不糊。
    """
    x, y, w, h = r
    H, W = img.shape[:2]
    pad = max(10, int(min(w, h) * 0.25))
    x0, y0 = max(0, x - pad), max(0, y - pad)
    x1, y1 = min(W, x + w + pad), min(H, y + h + pad)
    crop = img[y0:y1, x0:x1].astype(np.float32)
    mask = np.zeros(crop.shape[:2], np.uint8)
    mask[y - y0:y - y0 + h, x - x0:x - x0 + w] = 255

    k = max(2, int(round(min(w, h) / 22.0)))
    sw, sh = max(16, crop.shape[1] // k), max(16, crop.shape[0] // k)
    small = cv2.resize(crop, (sw, sh), interpolation=cv2.INTER_AREA)
    smask = cv2.resize(mask, (sw, sh), interpolation=cv2.INTER_NEAREST)
    cur = small.copy()
    fixed = small.copy()
    for _ in range(160):
        blur = cv2.GaussianBlur(cur, (0, 0), 2.2)
        cur = np.where(smask[:, :, None] > 0, blur, fixed)
    filled = cv2.resize(cur, (crop.shape[1], crop.shape[0]), interpolation=cv2.INTER_CUBIC)

    soft = cv2.GaussianBlur(mask, (0, 0), sigmaX=max(2.0, min(w, h) * 0.04))
    a = (soft.astype(np.float32) / 255.0)[:, :, None]
    out = crop * (1 - a) + filled * a
    # 颗粒按"环的高频能量"给，不按颜色标准差。
    # 平滑渐变上颜色标准差可以很大（从深夜蓝渐变到浅蓝），但高频几乎为零——
    # 这时补颗粒就是在干净天空上撒一把噪点，反而把补丁标出来了。
    ring_lap = cv2.Laplacian(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY), cv2.CV_32F)
    lap_energy = float(ring_lap[mask == 0].std()) if ring_lap[mask == 0].size > 64 else 2.0
    sigma = min(1.6, lap_energy * 0.12)
    if sigma > 0.08:
        out += np.random.normal(0, sigma, crop.shape).astype(np.float32) * a
    img[y0:y1, x0:x1] = np.clip(out, 0, 255).astype(np.uint8)
    return img


def clone_fill(img, r):
    """从最近的同尺寸邻域取补丁，用 Poisson 融合贴回去。

    两步都不能省：
      1) 蒙版必须**盖满整个目标框并外扩**——早先内缩 6%，字的笔画留下白边，
         补完像没擦干净的粉笔字（这是这一版返工的原因）。
      2) 用 cv2.seamlessClone（Poisson）而不是 alpha 羽化——羽化只对齐亮度、
         不对齐梯度，纹理一错位就出"克隆章"。Poisson 只保边界连续，内部是真纹理。
    """
    x, y, w, h = r
    H, W = img.shape[:2]
    cands = []
    if y + h + h <= H:
        cands.append((x, y + h))
    if y - h >= 0:
        cands.append((x, y - h))
    if x + w + w <= W:
        cands.append((x + w, y))
    if x - w >= 0:
        cands.append((x - w, y))
    if not cands:
        # 没有可借的同尺寸邻域（比如标题横跨整幅）——老实走 inpaint，不要静默原样返回
        return inpaint_fill(img, r)
    sx, sy = cands[0]
    patch = img[sy:sy + h, sx:sx + w].copy()
    if patch.shape[:2] != (h, w):
        return img
    mask = np.full((h, w), 255, np.uint8)
    er = max(1, int(min(w, h) * 0.02))
    mask = cv2.erode(mask, np.ones((er * 2 + 1, er * 2 + 1), np.uint8))
    try:
        out = cv2.seamlessClone(patch, img, mask, (x + w // 2, y + h // 2), cv2.NORMAL_CLONE)
        # 目标框外扩 2px 再回贴一次，吃掉 Poisson 在边界留下的 1px 缝
        img[max(0, y - 2):y + h + 2, max(0, x - 2):x + w + 2] = out[max(0, y - 2):y + h + 2, max(0, x - 2):x + w + 2]
    except cv2.error:
        return inpaint_fill(img, r)
    return img


def inpaint_fill(img, r, pad=8):
    """多尺度 inpaint + 回填颗粒。

    单尺度 Telea 抹 700×350 的区域会得到一块"塑料片"：亮度对了，纹理没了。
    做法：把整幅缩到 1/k（区域只剩几十像素）再 inpaint，放大回来做低频底，
    然后按框外环的噪声强度补回颗粒——远看是背景，近看不反光。
    """
    x, y, w, h = r
    H, W = img.shape[:2]
    x0, y0 = max(0, x - pad), max(0, y - pad)
    x1, y1 = min(W, x + w + pad), min(H, y + h + pad)
    mask = np.zeros((y1 - y0, x1 - x0), np.uint8)
    mask[y - y0:y - y0 + h, x - x0:x - x0 + w] = 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), iterations=2)
    crop = img[y0:y1, x0:x1]

    k = int(max(1, min(8, round(min(w, h) / 26.0))))
    if k > 1:
        small = cv2.resize(crop, (max(8, crop.shape[1] // k), max(8, crop.shape[0] // k)), interpolation=cv2.INTER_AREA)
        msmall = cv2.resize(mask, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST)
        filled = cv2.inpaint(small, msmall, 3, cv2.INPAINT_TELEA)
        filled = cv2.resize(filled, (crop.shape[1], crop.shape[0]), interpolation=cv2.INTER_CUBIC)
    else:
        filled = cv2.inpaint(crop, mask, 4, cv2.INPAINT_TELEA)

    soft = cv2.GaussianBlur(mask, (0, 0), sigmaX=max(2.0, min(w, h) * 0.03))
    a = (soft.astype(np.float32) / 255.0)[:, :, None]
    out = crop.astype(np.float32) * (1 - a) + filled.astype(np.float32) * a

    ring = crop[mask == 0]
    if ring.size > 64:
        sigma = float(np.mean(ring.std(axis=0))) * 0.55
        noise = np.random.normal(0, max(1.0, sigma), crop.shape).astype(np.float32)
        out += noise * a * 0.8
    img[y0:y1, x0:x1] = np.clip(out, 0, 255).astype(np.uint8)
    return img


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--rect", action="append", default=[])
    ap.add_argument("--mask", default="")
    ap.add_argument("--detect", action="store_true")
    ap.add_argument("--mode", default="auto", choices=["auto", "laplace", "clone", "inpaint"])
    args = ap.parse_args()

    img = imread_u(args.src)
    if img is None:
        print(json.dumps({"ok": False, "reason": "read-failed", "src": args.src}, ensure_ascii=False))
        return 1
    H, W = img.shape[:2]
    rects = []
    for s in args.rect:
        parts = [int(float(v)) for v in s.replace(" ", "").split(",")]
        if len(parts) == 4:
            rects.append(parts)
    if args.detect or not rects:
        rects += [r for r in detect(img) if r not in rects]

    if args.mask:
        m = cv2.imdecode(np.fromfile(args.mask, dtype=np.uint8), cv2.IMREAD_GRAYSCALE) if os.path.exists(args.mask) else None
        if m is not None and m.shape[:2] == (H, W):
            mask = (m > 127).astype(np.uint8) * 255
            img = cv2.inpaint(img, mask, 5, cv2.INPAINT_TELEA)

    modes = []
    skipped = []
    total = float(H * W)
    if not args.detect:
        for r in rects:
            f = flatness(img, r)
            ratio = (r[2] * r[3]) / total
            if args.mode != "auto":
                mode = args.mode
            elif f < 10:
                mode = "laplace"        # 干净的渐变/暗场
            elif ratio <= 0.025:
                mode = "clone"          # 小面积，借邻近纹理
            else:
                mode = "refuse"         # 大面积 + 复杂背景：没有可信的补法
            modes.append({"rect": r, "flatness": round(f, 2), "areaPct": round(ratio * 100, 2), "mode": mode})
            if mode == "refuse":
                skipped.append(r)
            elif mode == "laplace":
                img = laplace_fill(img, r)
            elif mode == "clone":
                img = clone_fill(img, r)
            else:
                img = inpaint_fill(img, r)

    os.makedirs(os.path.dirname(os.path.abspath(args.dst)) or ".", exist_ok=True)
    # 全部被拒绝时不落盘：存一份没改动的"干净版"，只会让人以为擦过了。
    applied = [m for m in modes if m["mode"] != "refuse"]
    written = bool(applied) or bool(args.mask)
    if written:
        imwrite_u(args.dst, img)
    print(json.dumps({"ok": not skipped, "src": args.src, "out": args.dst, "size": [W, H],
                      "rects": rects, "steps": modes, "refused": skipped, "written": written,
                      "hint": ("区域太大且背景有结构，硬填留疤；建议改裁切，或先用 --mode laplace 预览" if skipped else ""),
                      "detectOnly": bool(args.detect)},
                     ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
