# -*- coding: utf-8 -*-
# pptx-poly.py — 把「多边形 + 文本」直接建成可编辑 pptx：
# 每个多边形都是一个 freeform 形状（可单独选中、改色、拖点），文字是真文本框。
import json, sys
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn

def rgb(h):
    h = (h or '#888888').lstrip('#')
    if len(h) == 3: h = ''.join(c*2 for c in h)
    return RGBColor(int(h[0:2],16), int(h[2:4],16), int(h[4:6],16))

def set_alpha(fill_elm, opacity):
    if opacity >= 0.999: return
    srgb = fill_elm.find(qn('a:srgbClr'))
    if srgb is None: return
    alpha = srgb.makeelement(qn('a:alpha'), {'val': str(int(opacity*100000))})
    srgb.append(alpha)

def main(spec_path):
    with open(spec_path, 'r', encoding='utf-8') as f:
        spec = json.load(f)
    W = spec.get('w', 1920); H = spec.get('h', 1080)
    prs = Presentation()
    prs.slide_width = Emu(12192000)
    prs.slide_height = Emu(int(12192000 * H / W))
    blank = prs.slide_layouts[6]
    sx = 12192000.0 / W
    for page in spec['pages']:
        slide = prs.slides.add_slide(blank)
        bg = page.get('background')
        if bg:
            slide.shapes.add_picture(bg, 0, 0, width=prs.slide_width, height=prs.slide_height)
        for sh in page.get('shapes', []):
            pts = sh['pts']
            if len(pts) < 3: continue
            fb = slide.shapes.build_freeform(pts[0][0], pts[0][1], scale=sx)
            fb.add_line_segments(pts[1:], close=True)
            shape = fb.convert_to_shape()
            shape.fill.solid()
            shape.fill.fore_color.rgb = rgb(sh.get('fill'))
            set_alpha(shape.fill._xPr.find(qn('a:solidFill')), float(sh.get('opacity', 1)))
            shape.line.fill.background()
            shape.shadow.inherit = False
        for t in page.get('texts', []):
            size = float(t.get('size', 24))
            box = slide.shapes.add_textbox(Emu(int(t['x']*sx)), Emu(int(t['y']*sx)), Emu(int(t.get('w', 800)*sx)), Emu(int(t.get('h', size*1.6)*sx)))
            tf = box.text_frame
            tf.word_wrap = False
            tf.margin_left = 0; tf.margin_right = 0; tf.margin_top = 0; tf.margin_bottom = 0
            tf.vertical_anchor = MSO_ANCHOR.TOP
            p = tf.paragraphs[0]
            p.alignment = {'center': PP_ALIGN.CENTER, 'right': PP_ALIGN.RIGHT}.get(t.get('align'), PP_ALIGN.LEFT)
            run = p.add_run()
            run.text = t.get('text', '')
            run.font.size = Pt(size * 0.5)
            run.font.bold = bool(t.get('bold'))
            run.font.name = t.get('font', 'Microsoft YaHei')
            run.font.color.rgb = rgb(t.get('fill', '#FFFFFF'))
    prs.save(spec['out'])
    print(json.dumps({'ok': True, 'out': spec['out'], 'pages': len(spec['pages'])}, ensure_ascii=False))

if __name__ == '__main__':
    main(sys.argv[1])