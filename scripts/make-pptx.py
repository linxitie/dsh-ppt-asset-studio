"""把一页页「背景图 + 文字块」组装成可编辑的 .pptx。

设计约束：幻灯片尺寸取自 spec（EMU），文本按设计稿像素坐标 1:1 映射，
字号按 px*0.5 折算（1920px 宽设计稿 ↔ 13.333in ↔ 960pt），
这样 PowerPoint 里看到的版式与出图一致，且每段文字都能直接改。
"""

import io
import json
import os
import sys
import tempfile

from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from pptx.oxml.xmlchemy import OxmlElement

MARGIN_SAFE = 0

P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"

# 页面切换：六种轮换，避免"每页同一种"造成的机械感。
# 顺序刻意让相邻页不同（fade→push→wipe→cover→split→zoom），
# 章节页落在 push/cover 上，翻页方向感最强。
TRANSITIONS = ["fade", "push", "wipe", "cover", "split", "zoom"]
TRANS_XML = {
    "fade": '<p:fade/>',
    "push": '<p:push dir="u"/>',
    "wipe": '<p:wipe dir="l"/>',
    "cover": '<p:cover dir="l"/>',
    "split": '<p:split orient="horz" dir="out"/>',
    "zoom": '<p:zoom dir="in"/>',
}


def add_transition(slide, kind, spd="med"):
    """给单页加切换效果。p:transition 必须排在 clrMapOvr 之后、extLst 之前。"""
    from pptx.oxml import parse_xml

    if kind == "morph":
        return add_morph_transition(slide)
    sld = slide._element
    for e in sld.findall(qn("p:transition")):
        sld.remove(e)
    frag = ('<p:transition xmlns:p="%s" xmlns:a="%s" spd="%s">%s</p:transition>'
            % (P_NS, A_NS, spd, TRANS_XML.get(kind, '<p:fade/>')))
    node = parse_xml(frag)
    # CT_Slide 的子元素顺序是 cSld → clrMapOvr → transition → timing → extLst。
    # 先加动画再加切换会得到 timing 在前、transition 在后的非法顺序，
    # PowerPoint 不报错但会把切换丢掉（EntryEffect 读出来是 0）。
    timing = sld.find(qn("p:timing"))
    if timing is not None:
        timing.addprevious(node)
    else:
        sld.append(node)


MORPH_XML = (
    '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
    '<mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159">'
    '<p:transition xmlns:p="%s" xmlns:a="%s" spd="med" advClick="1"><p159:morph option="byObject"/></p:transition>'
    '</mc:Choice>'
    '<mc:Fallback><p:transition xmlns:p="%s" xmlns:a="%s" spd="med"><p:fade/></p:transition></mc:Fallback>'
    '</mc:AlternateContent>'
) % (P_NS, A_NS, P_NS, A_NS)


def add_morph_transition(slide):
    """Morph 必须包在 mc:AlternateContent 里，否则旧版 PowerPoint 直接报错。
    Choice 需要 p159；Fallback 用淡入，保证 2016 MSI 也能打开。"""
    from pptx.oxml import parse_xml

    sld = slide._element
    for e in sld.findall(qn("p:transition")):
        sld.remove(e)
    node = parse_xml(MORPH_XML)
    timing = sld.find(qn("p:timing"))
    if timing is not None:
        timing.addprevious(node)
    else:
        sld.append(node)


def _path_xml(sid, direction, dur, delay, nid):
    """路径移动：只给装饰线/光扫这类没有信息承载的对象用。
    文字不要走路径 —— 那是最典型的“飞入”罐头感。"""
    attr = "ppt_y" if direction in ("up", "down") else "ppt_x"
    sign = -1 if direction in ("left", "up") else 1
    start = "#%s%s0.18" % (attr, "+" if sign > 0 else "-")
    set_vis = ('<p:set><p:cBhvr><p:cTn id="%d" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
               '<p:tgtEl><p:spTgt spid="%d"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'
               '</p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>') % (nid(), sid)
    anim = ('<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base">'
            '<p:cTn id="%d" dur="%d" fill="hold"/><p:tgtEl><p:spTgt spid="%d"/></p:tgtEl>'
            '<p:attrNameLst><p:attrName>%s</p:attrName></p:attrNameLst></p:cBhvr>'
            '<p:tavLst><p:tav tm="0"><p:val><p:strVal val="%s"/></p:val></p:tav>'
            '<p:tav tm="100000"><p:val><p:strVal val="#%s"/></p:val></p:tav></p:tavLst></p:anim>'
            ) % (nid(), dur, sid, attr, start, attr)
    return ('<p:par><p:cTn id="%d" presetID="0" presetClass="path" presetSubtype="0" fill="hold" grpId="0" '
            'nodeType="%s" accel="32000" decel="32000">'
            '<p:stCondLst><p:cond delay="%d"/></p:stCondLst><p:childTnLst>%s%s</p:childTnLst></p:cTn></p:par>'
            % (nid(), "afterEffect" if delay == 0 else "withEffect", delay, set_vis, anim))


def _effect_xml(sid, kind, dur, delay, nid, first=False, direction="left"):
    """单个入场效果。kind=fade|rise|wipe|wipeup|zoom|bgzoom|path。
    全部挂在同一个 par 下用绝对 delay 错峰 —— PowerPoint 打开即自动播，
    不需要点一下出一样东西。"""
    set_vis = ('<p:set><p:cBhvr><p:cTn id="%d" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
               '<p:tgtEl><p:spTgt spid="%d"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'
               '</p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>') % (nid(), sid)
    fade = ('<p:animEffect transition="in" filter="fade"><p:cBhvr>'
            '<p:cTn id="%d" dur="%d"/><p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr></p:animEffect>') % (nid(), dur, sid)
    body = set_vis + fade
    if kind == "rise":
        body += ('<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base">'
                 '<p:cTn id="%d" dur="%d" fill="hold"/><p:tgtEl><p:spTgt spid="%d"/></p:tgtEl>'
                 '<p:attrNameLst><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr>'
                 '<p:tavLst><p:tav tm="0"><p:val><p:strVal val="#ppt_y+0.045"/></p:val></p:tav>'
                 '<p:tav tm="100000"><p:val><p:strVal val="#ppt_y"/></p:val></p:tav></p:tavLst></p:anim>'
                 ) % (nid(), dur, sid)
    elif kind == "wipe":
        body += ('<p:animEffect transition="in" filter="wipe(left)"><p:cBhvr>'
                 '<p:cTn id="%d" dur="%d"/><p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr></p:animEffect>') % (nid(), dur, sid)
    elif kind == "wipeup":
        body += ('<p:animEffect transition="in" filter="wipe(up)"><p:cBhvr>'
                 '<p:cTn id="%d" dur="%d"/><p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr></p:animEffect>') % (nid(), dur, sid)
    elif kind == "bgzoom":
        # 满版照片在背景层里，做不到"图片单独飞入"；改成极缓推近（100→102.5%，3.2s）
        # 配合淡入，观感上是画面在呼吸，而不是一张贴图突然出现。
        body += ('<p:animScale><p:cBhvr><p:cTn id="%d" dur="%d" fill="hold"/>'
                 '<p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr>'
                 '<p:from x="100000" y="100000"/><p:to x="102500" y="102500"/></p:animScale>') % (nid(), dur, sid)
    elif kind == "zoom":
        body += ('<p:animScale><p:cBhvr><p:cTn id="%d" dur="%d" fill="hold"/>'
                 '<p:tgtEl><p:spTgt spid="%d"/></p:tgtEl></p:cBhvr>'
                 '<p:from x="96500" y="96500"/><p:to x="100000" y="100000"/></p:animScale>') % (nid(), dur, sid)
    if kind == "path":
        return _path_xml(sid, direction, dur, delay, nid)
    pid = {"fade": 10, "rise": 42, "wipe": 22, "wipeup": 22, "zoom": 23, "bgzoom": 23}.get(kind, 10)
    return ('<p:par><p:cTn id="%d" presetID="%d" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" '
            'nodeType="%s" accel="32000" decel="32000">'
            '<p:stCondLst><p:cond delay="%d"/></p:stCondLst><p:childTnLst>%s</p:childTnLst></p:cTn></p:par>'
            % (nid(), pid, "afterEffect" if first else "withEffect", delay, body))


def add_entrance(slide, entries):
    """entries=[(shape_id, kind, dur_ms, delay_ms, direction)]，按顺序错峰入场。"""
    from pptx.oxml import parse_xml

    sld = slide._element
    for e in sld.findall(qn("p:timing")):
        sld.remove(e)
    cid = [3]

    def nid():
        cid[0] += 1
        return cid[0]

    blocks = "".join(
        _effect_xml(sid, kind, dur, delay, nid, first=(i == 0), direction=direct)
        for i, (sid, kind, dur, delay, direct) in enumerate(entries)
    )
    frag = ('<p:timing xmlns:p="%s" xmlns:a="%s"><p:tnLst><p:par>'
            '<p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
            '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq">'
            '<p:childTnLst><p:par><p:cTn id="3" fill="hold">'
            '<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>%s</p:childTnLst>'
            '</p:cTn></p:par></p:childTnLst></p:cTn>'
            '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
            '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>'
            '</p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>') % (P_NS, A_NS, blocks)
    sld.append(parse_xml(frag))


def to_rgb(hex_color, default=(0, 0, 0)):
    if not hex_color or not hex_color.startswith("#"):
        return RGBColor(*default)
    h = hex_color[1:]
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    try:
        return RGBColor(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    except ValueError:
        return RGBColor(*default)



def _set_alpha(color_obj, alpha):
    """给 srgbClr 加 a:alpha；python-pptx 没有公开透明度 API。"""
    try:
        srgb = color_obj._xFill.find(qn("a:solidFill")).find(qn("a:srgbClr"))
        if srgb is not None:
            srgb.append(srgb.makeelement(qn("a:alpha"), {"val": str(int(alpha * 100000))}))
    except Exception:
        pass


def add_native_chart(slide, spec, emu_per_px):
    """插入原生 c:chart（带内嵌工作簿），不是位图、不是形状拼贴。
    颜色、字体、网格线都按 design 的暗底反白设置，避免默认白底黑字。"""
    from pptx.chart.data import CategoryChartData
    from pptx.enum.chart import XL_CHART_TYPE, XL_LEGEND_POSITION, XL_LABEL_POSITION, XL_MARKER_STYLE

    cd = CategoryChartData()
    cd.categories = spec["categories"]
    for se in spec["series"]:
        cd.add_series(se.get("name", ""), se.get("values", []))
    chart_type = getattr(XL_CHART_TYPE, spec.get("type", "COLUMN_CLUSTERED"))
    gf = slide.shapes.add_chart(
        chart_type,
        Emu(int(spec["x"] * emu_per_px)),
        Emu(int(spec["y"] * emu_per_px)),
        Emu(int(spec["w"] * emu_per_px)),
        Emu(int(spec["h"] * emu_per_px)),
        cd,
    )
    spec["_shape_id"] = gf.shape_id
    ch = gf.chart
    ch.has_title = False
    ch.font.name = spec.get("fontName") or "Microsoft YaHei"
    ch.font.size = Pt(11)
    ch.font.color.rgb = to_rgb(spec.get("fontColor"), (240, 244, 250))
    try:
        ch.format.fill.background()
        ch.format.line.fill.background()
    except Exception:
        pass
    is_pie_like = spec.get("type") in ("DOUGHNUT", "PIE")
    ch.has_legend = bool(spec.get("showLegend")) or is_pie_like
    if ch.has_legend:
        ch.legend.position = XL_LEGEND_POSITION.RIGHT if is_pie_like else XL_LEGEND_POSITION.BOTTOM
        ch.legend.include_in_layout = False
        ch.legend.font.size = Pt(10)
        ch.legend.font.color.rgb = to_rgb(spec.get("fontColor"), (240, 244, 250))

    plot = ch.plots[0]
    try:
        plot.gap_width = 62 if spec.get("layout") in ("bar", "column", "stacked") else 120
        if hasattr(plot, "overlap"):
            plot.overlap = 100 if spec.get("layout") == "stacked" else 0
    except Exception:
        pass

    if spec.get("showValues"):
        try:
            plot.has_data_labels = True
            dl = plot.data_labels
            dl.number_format = spec.get("numberFormat") or "0"
            dl.number_format_is_linked = False
            dl.font.size = Pt(10)
            dl.font.name = spec.get("fontName") or "Microsoft YaHei"
            dl.font.color.rgb = to_rgb(spec.get("fontColor"), (240, 244, 250))
            if spec.get("type") in ("LINE", "AREA"):
                dl.position = XL_LABEL_POSITION.ABOVE
            elif spec.get("type") in ("BAR_CLUSTERED", "COLUMN_CLUSTERED"):
                dl.position = XL_LABEL_POSITION.OUTSIDE_END
            elif spec.get("type") == "DOUGHNUT":
                dl.position = XL_LABEL_POSITION.BEST_FIT
        except Exception:
            pass

    accent = to_rgb(spec.get("accent"), (216, 179, 106))
    muted = to_rgb(spec.get("muted"), (70, 92, 120))
    colors = [to_rgb(c) for c in (spec.get("colors") or [])]
    hl = spec.get("highlight") or {}
    for i, se in enumerate(ch.series):
        color = colors[i] if i < len(colors) else accent
        try:
            if len(ch.series) == 1 and hl.get("index") is not None and spec.get("type") != "DOUGHNUT":
                se.format.fill.solid()
                se.format.fill.fore_color.rgb = muted
                pt = se.points[int(hl["index"])]
                pt.format.fill.solid()
                pt.format.fill.fore_color.rgb = accent
            elif spec.get("type") != "DOUGHNUT":
                se.format.fill.solid()
                se.format.fill.fore_color.rgb = color
            if spec.get("type") in ("LINE", "AREA"):
                se.format.line.color.rgb = color
                se.format.line.width = Pt(2.4)
                if spec.get("type") == "LINE":
                    se.marker.style = XL_MARKER_STYLE.CIRCLE
                    se.marker.size = 6
                    se.marker.format.fill.solid()
                    se.marker.format.fill.fore_color.rgb = color
                    se.marker.format.line.color.rgb = color
        except Exception:
            continue
    if is_pie_like:
        try:
            palette = [to_rgb(c) for c in (spec.get("seriesColors") or spec.get("colors") or [])]
            # 环图/饼图的“系列”只有一个，颜色必须逐个数据点给；
            # 只设 series 颜色的话 PowerPoint 会把整圈画成同一个金色。
            ch.plots[0].vary_by_categories = False
            for se in ch.series:
                for j, pt in enumerate(se.points):
                    pt.format.fill.solid()
                    pt.format.fill.fore_color.rgb = accent if (hl.get("index") is not None and j == int(hl["index"])) else palette[j % max(1, len(palette))]
                    pt.format.line.color.rgb = to_rgb(spec.get("fontColor"), (240, 244, 250))
                    pt.format.line.width = Pt(1.2)
        except Exception:
            pass

    if is_pie_like and spec.get("centerValue"):
        try:
            from pptx.enum.text import PP_ALIGN, MSO_AUTO_SIZE
            # 原生环图右侧带图例，绘图区中心约在 45%（不是 40%），否则中心数字会偏到左半环上。
            bx = int((spec["x"] + spec["w"] * 0.45) * emu_per_px)
            by = int((spec["y"] + spec["h"] * 0.50) * emu_per_px)
            tb = slide.shapes.add_textbox(Emu(bx - int(210 * emu_per_px)), Emu(by - int(55 * emu_per_px)), Emu(int(420 * emu_per_px)), Emu(int(140 * emu_per_px)))
            tf = tb.text_frame
            # 不禁用自动缩放时，文本框会收缩到文字宽度，PP_ALIGN.CENTER 失效，中心数字会偏到环外。
            tf.auto_size = MSO_AUTO_SIZE.NONE
            # wrap="none" 会让 PowerPoint 把文本框收缩成文字宽度，居中随之失效；保持可换行才能锁住 420px 框宽。
            tf.word_wrap = True
            p = tf.paragraphs[0]
            p.alignment = PP_ALIGN.CENTER
            r = p.add_run()
            r.text = str(spec["centerValue"])
            r.font.size = Pt(34)
            r.font.bold = True
            r.font.name = spec.get("fontName") or "Microsoft YaHei"
            r.font.color.rgb = to_rgb(spec.get("accent"), (216, 179, 106))
            p2 = tf.add_paragraph()
            p2.alignment = PP_ALIGN.CENTER
            r2 = p2.add_run()
            r2.text = str(spec.get("centerLabel") or "")
            r2.font.size = Pt(13)
            r2.font.name = spec.get("fontName") or "Microsoft YaHei"
            r2.font.color.rgb = to_rgb(spec.get("fontColor"), (240, 244, 250))
        except Exception:
            pass

    has_axes = spec.get("type") not in ("DOUGHNUT", "PIE")
    for ax in ((ch.value_axis, ch.category_axis) if has_axes else ()):
        try:
            ax.format.line.color.rgb = to_rgb(spec.get("axisColor"), (100, 120, 145))
            ax.format.line.width = Pt(0.75)
            ax.tick_labels.font.size = Pt(10)
            ax.tick_labels.font.name = spec.get("fontName") or "Microsoft YaHei"
            ax.tick_labels.font.color.rgb = to_rgb(spec.get("fontColor"), (200, 210, 225))
        except Exception:
            pass
    if has_axes:
        try:
            ch.value_axis.has_major_gridlines = True
            gl = ch.value_axis.major_gridlines.format.line
            gl.color.rgb = to_rgb(spec.get("gridColor"), (60, 80, 105))
            gl.width = Pt(0.75)
            ch.value_axis.major_gridlines.format.line.fill.solid()
            _set_alpha(ch.value_axis.major_gridlines.format.line.fill.fore_color, 0.75)
        except Exception:
            pass
    try:
        if has_axes:
            ch.category_axis.has_major_gridlines = False
            ch.value_axis.format.line.fill.background()
    except Exception:
        pass
    return gf


def main(spec_path):
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)

    prs = Presentation()
    prs.slide_width = Emu(int(spec["slideW"]))
    prs.slide_height = Emu(int(spec["slideH"]))
    emu_per_px = spec["slideW"] / float(spec["designW"])
    blank = prs.slide_layouts[6]

    for page_no, page in enumerate(spec["pages"]):
        slide = prs.slides.add_slide(blank)
        placed = []
        # 背景统一转 JPEG：PNG 无损渐变 3.5MB/页，pptx 会膨胀到 14MB；q90 视觉无差，体积 1/8
        src = page.get("bgPng") or page.get("background")
        if not src:
            raise SystemExit("page 缺少 bgPng/background")
        try:
            from PIL import Image

            with Image.open(src) as im:
                tmp = os.path.join(tempfile.mkdtemp(prefix="psta-bg-"), "bg.jpg")
                im.convert("RGB").save(tmp, "JPEG", quality=90, subsampling=0, optimize=True)
                src = tmp
        except Exception:
            pass
        pic = slide.shapes.add_picture(
            src, 0, 0, width=Emu(int(spec["slideW"])), height=Emu(int(spec["slideH"]))
        )
        pic.name = "背景（位图，可整页替换）"

        # 参数化三维：每个面是 freeform 多边形（可在 PowerPoint 里拖点/改色），不是图片。
        for sh in page.get("shapes") or []:
            pts = sh.get("pts") or []
            if len(pts) < 3:
                continue
            fb = slide.shapes.build_freeform(pts[0][0], pts[0][1], scale=emu_per_px)
            fb.add_line_segments(pts[1:], close=True)
            sp = fb.convert_to_shape()
            sp.fill.solid()
            sp.fill.fore_color.rgb = RGBColor(*to_rgb(sh.get("fill")))
            try:
                # 注意：qn 已在模块顶部 import。函数内再 import 会把它变成局部名，
                # 后面的 add_text 用到 qn 就 UnboundLocalError。
                srgb = sp.fill._xPr.find(qn("a:solidFill")).find(qn("a:srgbClr"))
                op = float(sh.get("opacity", 1))
                if srgb is not None and op < 0.999:
                    srgb.append(srgb.makeelement(qn("a:alpha"), {"val": str(int(op * 100000))}))
            except Exception:
                pass
            sp.line.fill.background()
            sp.shadow.inherit = False

        # 动效层（GIF）：放在背景位图之后、文字之前。
        # PowerPoint 放映时会自己播动画 GIF；没有混合模式，用 alphaModFix 近似 SVG 里的 screen + 低透明度。
        for ps in page.get("pictures") or []:
            try:
                pic2 = slide.shapes.add_picture(
                    ps["path"],
                    Emu(int(ps["left"] * emu_per_px)),
                    Emu(int(ps["top"] * emu_per_px)),
                    width=Emu(int(ps["width"] * emu_per_px)),
                    height=Emu(int(ps["height"] * emu_per_px)),
                )
                pic2.name = "动效层（GIF，放映时自动播放）" if ps.get("role") == "motion" else "图片"
                ps["_shape_id"] = pic2.shape_id
                alpha = int(ps.get("alpha") or 0)
                if alpha:
                    blip = pic2._element.blipFill.blip
                    fix = OxmlElement("a:alphaModFix")
                    fix.set("amt", str(int(alpha * 1000)))
                    blip.append(fix)
            except Exception:
                continue

        # 原生图表：放在图片之后、文字之前，保证标题/结论永远压在图表上方。
        for cs in page.get("charts") or []:
            try:
                add_native_chart(slide, cs, emu_per_px)
            except Exception as exc:
                raise SystemExit("原生图表插入失败: %s" % exc)

        for blk in page["blocks"]:
            box = slide.shapes.add_textbox(
                Emu(int(blk["left"] * emu_per_px)),
                Emu(int(blk["top"] * emu_per_px)),
                Emu(int(blk["width"] * emu_per_px)),
                Emu(int(blk["height"] * emu_per_px)),
            )
            tf = box.text_frame
            tf.word_wrap = False
            tf.auto_size = None
            tf.vertical_anchor = MSO_ANCHOR.TOP
            tf.margin_left = 0
            tf.margin_right = 0
            tf.margin_top = 0
            tf.margin_bottom = 0
            # 竖排必须写 bodyPr@vert="eaVert"；旋转变换会让文字跟着框转，
            # 汉字方向是错的，且复制到别的机器后无法编辑。
            if blk.get("vertical"):
                body_pr = tf._txBody.bodyPr
                body_pr.set("vert", "eaVert")

            size_pt = max(6.0, blk["size"] * 0.5)
            line_pt = max(size_pt, blk["lineHeight"] * 0.5)
            align = {
                "center": PP_ALIGN.CENTER,
                "right": PP_ALIGN.RIGHT,
            }.get(blk.get("align"), PP_ALIGN.LEFT)

            for idx, line in enumerate(blk["lines"]):
                p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
                p.alignment = align
                p.line_spacing = Pt(line_pt)
                p.space_before = Pt(0)
                p.space_after = Pt(0)
                run = p.add_run()
                run.text = line
                run.font.size = Pt(size_pt)
                run.font.bold = bool(blk.get("bold"))
                font_name = blk.get("font") or "Microsoft YaHei"
                run.font.name = font_name
                # 中文必须同时设 a:ea，否则 PowerPoint 会用主题里的宋体渲染汉字，
                # 看上去像"字体没生效"——这正是标题在 pptx 里变成衬线体的原因
                r_pr = run._r.get_or_add_rPr()
                ea = r_pr.find(qn("a:ea"))
                if ea is None:
                    ea = OxmlElement("a:ea")
                    r_pr.append(ea)
                ea.set("typeface", font_name)
                # latin / ea / cs 三槽位必须显式；只写 a:latin 时中文会回退主题宋体
                cs = r_pr.find(qn("a:cs"))
                if cs is None:
                    cs = OxmlElement("a:cs")
                    r_pr.append(cs)
                cs.set("typeface", font_name)
                track = int(round(float(blk.get("tracking") or 0) * 50))
                if track:
                    r_pr.set("spc", str(track))
                run.font.color.rgb = to_rgb(blk.get("color"))
            placed.append((box, blk))

        # ── 动画 ────────────────────────────────────────────────
        # 背景先淡入（定调），标题横扫（最醒目），其余按"字号大→小"依次上浮/淡入。
        # 文字与图片都从属于同一页的入场序列，避免"文字先到、图后到"的割裂。
        anim = page.get("animation")
        if isinstance(anim, dict):
            # 显式动画：planner 决定"这一页要不要动、动哪几个对象、动多久"。
            # 默认不传 animation 就完全不动 —— 旧版默认每页自动动画是"罐头感"的根源。
            if anim.get("transition"):
                add_transition(slide, anim["transition"])
            effects = [e for e in (anim.get("effects") or []) if isinstance(e, dict)][:3]
            if effects:
                ranked = sorted(placed, key=lambda t: (-t[1]["size"], t[1]["top"], t[1]["left"]))
                # 标题不是“字号最大的那块”：KPI 数字通常更大。标题按阅读顺序取
                # 顶部第一块 >=36px 的文字，否则退回字号最大块。
                heads = [r for r in placed if r[1].get("size", 0) >= 36]
                title_shape = min(heads, key=lambda t: (t[1].get("top", 0), t[1].get("left", 0)))[0] if heads else (ranked[0][0] if ranked else None)
                charts = [c for c in (page.get("charts") or []) if c.get("_shape_id")]
                pics = [p for p in (page.get("pictures") or []) if p.get("_shape_id")]
                entries = []
                for ef in effects:
                    target = ef.get("target") or "title"
                    match = ef.get("match")
                    shp = None
                    if target == "chart" and charts:
                        entries.append((charts[0]["_shape_id"], ef.get("effect", "fade"),
                                        int(ef.get("duration", 400)), int(ef.get("delay", 0)),
                                        ef.get("direction", "left")))
                        continue
                    if target == "picture" and pics:
                        entries.append((pics[0]["_shape_id"], ef.get("effect", "fade"),
                                        int(ef.get("duration", 400)), int(ef.get("delay", 0)),
                                        ef.get("direction", "left")))
                        continue
                    if match:
                        for cand, blk in placed:
                            text = "".join(blk.get("lines") or [])
                            if match in text:
                                shp = cand
                                break
                    elif target == "title" and title_shape is not None:
                        shp = title_shape
                    elif target == "second" and len(ranked) > 1:
                        shp = ranked[1][0]
                    elif target == "body":
                        body = [r for r in ranked if r[1]["size"] < 40] or ranked
                        shp = body[0][0]
                    if shp is not None:
                        entries.append((shp.shape_id, ef.get("effect", "fade"),
                                        int(ef.get("duration", 400)), int(ef.get("delay", 0)),
                                        ef.get("direction", "left")))
                if entries:
                    add_entrance(slide, entries)
        elif page.get("anim") is True:
            # 兼容旧参数：显式 anim:true 才走旧的整页自动入场。
            entries = [(pic.shape_id, "bgzoom" if page_no % 2 else "fade", 3200 if page_no % 2 else 650, 0, "left")]
            texts = sorted(placed, key=lambda t: (-t[1]["size"], t[1]["top"], t[1]["left"]))
            for i, (shp, blk) in enumerate(texts):
                if i == 0:
                    entries.append((shp.shape_id, "wipe" if page_no % 2 == 0 else "wipeup", 560, 140, "left"))
                elif i == 1 and blk["size"] >= 40:
                    entries.append((shp.shape_id, "rise", 520, 300, "left"))
                else:
                    kind = "rise" if blk["size"] >= 28 else "fade"
                    entries.append((shp.shape_id, kind, 460 if kind == "rise" else 380, min(1150, 380 + (i - 2) * 105), "left"))
            for ps in page.get("pictures") or []:
                try:
                    entries.append((ps["_shape_id"], "zoom", 620, 260, "left"))
                except Exception:
                    pass
            kind = TRANSITIONS[page_no % len(TRANSITIONS)]
            if page_no == 0:
                kind = "fade"
            add_transition(slide, kind)
            add_entrance(slide, entries)

    prs.save(spec["out"])

    # 保存后立刻重新打开一次：GATE-04 的「文件可重开」必须来自真实读取，
    # 不能拿「python-pptx 退出码为 0」冒充。只统计，不改文件；
    # 打不开就直接失败，避免把坏包当成功交付。
    check = Presentation(spec["out"])
    slide_count = len(check.slides)
    shape_count = sum(len(s.shapes) for s in check.slides)
    print("VERIFY " + json.dumps({"slides": slide_count, "shapes": shape_count}, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1])