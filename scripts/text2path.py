# -*- coding: utf-8 -*-
# text2path.py — 把文字转成真实轮廓路径（笔画拆分）。
# 输出的是 SVG path（每个字一组），用于封面/章节页的大字标题：不再依赖目标机器装没装这款字体。
import json, sys, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

FONT_DIR = os.path.join(os.environ.get('WINDIR', r'C:\Windows'), 'Fonts')
FAMILIES = {
  'microsoft yahei': [('msyh.ttc', 0), ('msyhbd.ttc', 0)],
  '微软雅黑': [('msyh.ttc', 0)],
  'simhei': [('simhei.ttf', 0)],
  '黑体': [('simhei.ttf', 0)],
  'simsun': [('simsun.ttc', 0)],
  '宋体': [('simsun.ttc', 0)],
  'kaiti': [('simkai.ttf', 0)],
  '楷体': [('simkai.ttf', 0)],
  'fangsong': [('simfang.ttf', 0)],
  'consolas': [('consola.ttf', 0), ('consolab.ttf', 0)],
  'arial': [('arial.ttf', 0)],
  'georgia': [('georgia.ttf', 0)],
}

def pick_font(name):
    key = (name or 'microsoft yahei').strip().lower()
    for f, idx in FAMILIES.get(key, []):
        p = os.path.join(FONT_DIR, f)
        if os.path.exists(p): return p, idx
    p = os.path.join(FONT_DIR, 'msyh.ttc')
    if os.path.exists(p): return p, 0
    raise SystemExit('找不到可用字体: ' + str(name))

def main(spec_path):
    with open(spec_path, 'r', encoding='utf-8') as f:
        spec = json.load(f)
    text = spec.get('text', '')
    size = float(spec.get('size', 120))
    tracking = float(spec.get('tracking', 0))
    font_path, idx = pick_font(spec.get('font'))
    font = TTFont(font_path, fontNumber=idx)
    upem = font['head'].unitsPerEm
    cmap = font.getBestCmap()
    glyphs = font.getGlyphSet()
    hmtx = font['hmtx']
    s = size / upem
    x = 0.0
    out = []
    order = font.getGlyphOrder()
    for ch in text:
        gname = cmap.get(ord(ch))
        if not gname or gname not in glyphs:
            x += size * 0.5 + tracking
            continue
        pen = SVGPathPen(glyphs)
        tpen = TransformPen(pen, (s, 0, 0, -s, x, 0))
        glyphs[gname].draw(tpen)
        d = pen.getCommands()
        adv = hmtx[gname][0] * s
        out.append({'ch': ch, 'd': d, 'advance': adv})
        x += adv + tracking
    print(json.dumps({'ok': True, 'font': os.path.basename(font_path), 'upem': upem, 'width': x, 'height': size, 'glyphs': out}, ensure_ascii=False))

if __name__ == '__main__':
    main(sys.argv[1])