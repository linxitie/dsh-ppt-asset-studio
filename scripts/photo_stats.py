"""给素材做"可用性体检"：主色、亮度、对比、细节密度、**画面有效区**。

为什么不在 Node 里算：解码 jpeg/webp 需要库；Pillow 已随工作区提供。
为什么需要 contentBox：Cleveland/Met 的挂轴、册页是"画心 + 装裱绫绢"，
直接铺满会把绫绢的团花当主体；先量出低饱和的画心范围，再在那里面裁。

返回字段：
  dominant   主色（决定和 kit 配色是否打架）
  lum/std    亮度与对比（决定标题用深字还是浅字、遮罩多厚）
  busyL/R    左右细节密度（标题放更安静的一侧）
  contentBox [x, y, w, h] 归一化画心范围（检测不到时返回 [0,0,1,1]）
"""
import json
import sys
from PIL import Image, ImageFilter, ImageStat

SAT_CUT = 0.16   # 装裱绫绢/边框通常高饱和，画心是低饱和纸色
MIN_RUN = 0.4    # 画心至少占高度/宽度的 40%，否则判为"检测失败"


def _runs(flags):
    best = (0, 0, 0)
    start = None
    for i, f in enumerate(flags + [False]):
        if f and start is None:
            start = i
        elif not f and start is not None:
            if i - start > best[0]:
                best = (i - start, start, i)
            start = None
    return best  # len, from, to


def stats(path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    small = im.resize((160, 90), Image.LANCZOS)
    q = small.quantize(colors=8, method=Image.MEDIANCUT)
    pal = q.getpalette() or []
    counts = sorted(q.getcolors() or [], reverse=True)
    idx = counts[0][1] if counts else 0
    dominant = pal[idx * 3: idx * 3 + 3] or [0, 0, 0]
    gray = small.convert("L")
    st = ImageStat.Stat(gray)
    edges = gray.filter(ImageFilter.FIND_EDGES)
    busy = ImageStat.Stat(edges).stddev[0]
    left = gray.crop((0, 0, 80, 90)).filter(ImageFilter.FIND_EDGES)
    right = gray.crop((80, 0, 160, 90)).filter(ImageFilter.FIND_EDGES)

    # 画心检测：按行/列统计平均饱和度
    hsv = small.convert("HSV")
    sw, sh = hsv.size
    sat = hsv.split()[1]
    rows = []
    for y in range(sh):
        rows.append(ImageStat.Stat(sat.crop((0, y, sw, y + 1))).mean[0] / 255.0)
    cols = []
    for x in range(sw):
        cols.append(ImageStat.Stat(sat.crop((x, 0, x + 1, sh))).mean[0] / 255.0)
    rows_plain = [s < SAT_CUT for s in rows]
    cols_plain = [s < SAT_CUT for s in cols]
    rh, ry0, ry1 = _runs(rows_plain)
    cw, cx0, cx1 = _runs(cols_plain)
    ok = rh >= sh * MIN_RUN and cw >= sw * MIN_RUN
    box = [cx0 / sw, ry0 / sh, (cx1 - cx0) / sw, (ry1 - ry0) / sh] if ok else [0.0, 0.0, 1.0, 1.0]

    return {
        "w": w, "h": h, "dominant": dominant,
        "lum": round(st.mean[0], 1), "contrast": round(st.stddev[0], 1),
        "busy": round(busy, 1),
        "busyLeft": round(ImageStat.Stat(left).stddev[0], 1),
        "busyRight": round(ImageStat.Stat(right).stddev[0], 1),
        "quietSide": "left" if ImageStat.Stat(left).stddev[0] <= ImageStat.Stat(right).stddev[0] else "right",
        "contentBox": [round(v, 3) for v in box],
        "contentTrimmed": ok,
    }


if __name__ == "__main__":
    out = []
    for p in sys.argv[1:]:
        try:
            out.append({"path": p, **stats(p)})
        except Exception as e:  # noqa: BLE001
            out.append({"path": p, "error": str(e)})
    print(json.dumps(out, ensure_ascii=False))
