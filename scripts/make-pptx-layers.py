# -*- coding: utf-8 -*-
"""make-pptx-layers.py —— 按图层规格生成"真形状"的 PPTX。

为什么不用现成的 make-pptx.py：那个把整页渲染成一张 PNG 当背景、只把文字放上去，
蒙版、实拍、图标全是烤死的像素。这里的每一层都是 PowerPoint 原生对象：
图片是图片（能换能裁）、矩形是矩形（能调透明度/渐变）、字是文本框（能改字号）。
"""
import json
import sys
import os
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from lxml import etree

PX = 1920.0
FONT_FALLBACK = {"sans": "Microsoft YaHei", "serif": "SimSun", "mono": "Consolas"}


def rgb(h):
    h = str(h).lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    return RGBColor(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def set_alpha(fill_el, opacity):
    """给 srgbClr 加 <a:alpha>（PowerPoint 的"填充透明度"）"""
    if opacity is None or opacity >= 0.999:
        return
    srgb = fill_el.find(qn('a:srgbClr'))
    if srgb is None:
        return
    for old in srgb.findall(qn('a:alpha')):
        srgb.remove(old)
    a = etree.SubElement(srgb, qn('a:alpha'))
    a.set('val', str(int(round(opacity * 100000))))


def east_asian(run, name):
    rPr = run._r.get_or_add_rPr()
    for tag in ('a:ea', 'a:cs'):
        el = rPr.find(qn(tag))
        if el is None:
            el = etree.SubElement(rPr, qn(tag))
        el.set('typeface', name)


def add_rect(slide, s, scale):
    shp = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE if s.get('radius') else MSO_SHAPE.RECTANGLE,
        Emu(int(s['x'] * scale)), Emu(int(s['y'] * scale)),
        Emu(int(s['w'] * scale)), Emu(int(s['h'] * scale)))
    if s.get('radius'):
        try:
            short = min(s['w'], s['h'])
            shp.adjustments[0] = max(0.0, min(0.5, float(s['radius']) / short))
        except Exception:
            pass
    fill = s.get('fill')
    if not fill:
        # 只有描边、不填充（线框、内边框）
        shp.fill.background()
    elif fill.get('kind') == 'gradient':
        stops = fill.get('stops') or [[0, '#06142B'], [1, '#0C3B6B']]
        shp.fill.gradient()
        # 停靠点必须按规格重建，不能"覆盖默认那两个"。
        # python-pptx 的 gradient() 只给 2 个停靠点；蒙版常是 0 / 0.55 / 1 三段
        # （不透明 → 半透 → 全透）。旧写法把第三段丢了，PowerPoint 就沿用第二段的
        # 不透明度铺到右边——导出稿于是整片发闷，跟预览差 20 个灰阶。
        gradFill = shp.fill._xPr.find(qn('a:gradFill'))
        gsLst = gradFill.find(qn('a:gsLst')) if gradFill is not None else None
        if gsLst is not None:
            for old_gs in list(gsLst):
                gsLst.remove(old_gs)
            for spec_stop in stops:
                pos = float(spec_stop[0])
                col = str(spec_stop[1])
                alpha = float(spec_stop[2]) if len(spec_stop) > 2 and spec_stop[2] is not None else 1.0
                gs = etree.SubElement(gsLst, qn('a:gs'))
                gs.set('pos', str(int(round(pos * 100000))))
                srgb = etree.SubElement(gs, qn('a:srgbClr'))
                srgb.set('val', str(col).lstrip('#').upper())
                if alpha < 0.999:
                    a = etree.SubElement(srgb, qn('a:alpha'))
                    a.set('val', str(int(round(alpha * 100000))))
        try:
            shp.fill.gradient_angle = float(fill.get('angle', 90))
        except Exception:
            pass
    else:
        shp.fill.solid()
        shp.fill.fore_color.rgb = rgb(fill.get('color', '#000000'))
    # 透明度：形状整体 opacity 落到填充上。
    # 渐变填充同理——只是要把 opacity 乘进每个停靠点，否则"渐变 + 半透明"在 pptx 里完全不透明。
    if fill and s.get('opacity') is not None and s['opacity'] < 0.999:
        op = float(s['opacity'])
        if fill.get('kind') == 'gradient':
            gradFill = shp.fill._xPr.find(qn('a:gradFill'))
            gsLst = gradFill.find(qn('a:gsLst')) if gradFill is not None else None
            if gsLst is not None:
                for gs in list(gsLst):
                    srgb = gs.find(qn('a:srgbClr'))
                    if srgb is None:
                        continue
                    prev = srgb.find(qn('a:alpha'))
                    base = (int(prev.get('val')) / 100000.0) if prev is not None else 1.0
                    val = max(0.0, min(1.0, base * op))
                    for old_a in srgb.findall(qn('a:alpha')):
                        srgb.remove(old_a)
                    if val < 0.999:
                        a = etree.SubElement(srgb, qn('a:alpha'))
                        a.set('val', str(int(round(val * 100000))))
        else:
            set_alpha(shp.fill._xPr.find(qn('a:solidFill')), s['opacity'])
    if s.get('stroke'):
        shp.line.color.rgb = rgb(s['stroke'])
        shp.line.width = Emu(int((s.get('strokeW') or 1) * scale))
    else:
        shp.line.fill.background()
    shp.shadow.inherit = False
    return shp


def add_pic(slide, s, scale):
    path = s['src']
    if not os.path.exists(path):
        return None
    pic = slide.shapes.add_picture(path, Emu(int(s['x'] * scale)), Emu(int(s['y'] * scale)),
                                   Emu(int(s['w'] * scale)), Emu(int(s['h'] * scale)))
    op = s.get('opacity')
    if op is not None and op < 0.999:
        blip = pic._element.blipFill.blip
        for old in blip.findall(qn('a:alphaModFix')):
            blip.remove(old)
        el = etree.SubElement(blip, qn('a:alphaModFix'))
        el.set('amt', str(int(round(op * 100000))))
    return pic


def add_text(slide, s, scale):
    anchor = s.get('anchor', 'start')
    w = s.get('w') or 1200
    x = s['x']
    if anchor == 'middle':
        x = x - w / 2.0
    elif anchor == 'end':
        x = x - w
    box = slide.shapes.add_textbox(Emu(int(x * scale)), Emu(int(s['y'] * scale)),
                                   Emu(int(w * scale)), Emu(int(s['h'] * scale)))
    tf = box.text_frame
    tf.word_wrap = False
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.TOP
    lines = str(s.get('s') or '').split('\n')
    align = {'middle': PP_ALIGN.CENTER, 'end': PP_ALIGN.RIGHT}.get(anchor, PP_ALIGN.LEFT)
    family = FONT_FALLBACK.get(s.get('family', 'sans'), 'Microsoft YaHei')
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        try:
            p.line_spacing = float(s.get('lh') or 1.32)
        except Exception:
            pass
        run = p.add_run()
        run.text = line
        run.font.size = Pt(float(s['size']) * 0.5)
        run.font.bold = int(s.get('weight') or 400) >= 600
        run.font.color.rgb = rgb(s.get('fill', '#FFFFFF'))
        run.font.name = family
        east_asian(run, family)
        op = s.get('opacity')
        if op is not None and op < 0.999:
            # 文字透明度
            rPr = run._r.get_or_add_rPr()
            fill_el = rPr.find(qn('a:solidFill'))
            if fill_el is not None:
                set_alpha(fill_el, op)
    return box


def build(spec, out_path, script_path=None):
    prs = Presentation()
    prs.slide_width = Emu(12192000)   # 13.333in
    prs.slide_height = Emu(6858000)   # 7.5in
    scale = prs.slide_width / PX
    for page in spec['slides']:
        slide = prs.slides.add_slide(prs.slide_layouts[6])
        bg = page.get('bg') or {}
        if bg.get('kind') == 'gradient':
            add_rect(slide, {'x': 0, 'y': 0, 'w': PX, 'h': 1080,
                             'fill': {'kind': 'gradient', 'stops': bg.get('stops'), 'angle': bg.get('angle', 90)}}, scale)
        else:
            bgr = slide.background
            bgr.fill.solid()
            bgr.fill.fore_color.rgb = rgb(bg.get('fill', '#06142B'))
        for s in page['shapes']:
            if s['kind'] in ('rect', 'line'):
                add_rect(slide, s, scale)
            elif s['kind'] == 'oval':
                shp = slide.shapes.add_shape(MSO_SHAPE.OVAL, Emu(int(s['x'] * scale)), Emu(int(s['y'] * scale)), Emu(int(s['w'] * scale)), Emu(int(s['h'] * scale)))
                if s.get('fill'):
                    shp.fill.solid(); shp.fill.fore_color.rgb = rgb(s['fill']['color'])
                else:
                    shp.fill.background()
                if s.get('stroke'):
                    shp.line.color.rgb = rgb(s['stroke']); shp.line.width = Emu(int((s.get('strokeW') or 1.5) * scale))
                else:
                    shp.line.fill.background()
                shp.shadow.inherit = False
            elif s['kind'] in ('pic',):
                add_pic(slide, s, scale)
            elif s['kind'] == 'text':
                add_text(slide, s, scale)
    prs.save(out_path)
    return out_path


if __name__ == '__main__':
    spec_path, out_path = sys.argv[1], sys.argv[2]
    with open(spec_path, 'r', encoding='utf-8') as f:
        spec = json.load(f)
    build(spec, out_path)
    print(json.dumps({'ok': True, 'path': out_path, 'slides': len(spec['slides'])}, ensure_ascii=False))
