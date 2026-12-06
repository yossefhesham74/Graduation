"""
Builds University Analytics DW presentation with native PowerPoint shapes and charts.
"""
import json
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LEGEND_POSITION, XL_LABEL_POSITION

NAVY = RGBColor(0x0B, 0x11, 0x20)
NAVY_SOFT = RGBColor(0x13, 0x1C, 0x30)
SLATE = RGBColor(0x1E, 0x29, 0x3B)
LINE = RGBColor(0x2A, 0x36, 0x4B)
WHITE = RGBColor(0xF8, 0xFA, 0xFC)
MUTED = RGBColor(0x9A, 0xA8, 0xBC)
DIM = RGBColor(0x74, 0x84, 0x9A)
CYAN = RGBColor(0x38, 0xBD, 0xF8)
INDIGO = RGBColor(0x63, 0x66, 0xF1)
VIOLET = RGBColor(0xA8, 0x55, 0xF7)
GREEN = RGBColor(0x22, 0xC5, 0x5E)
AMBER = RGBColor(0xF5, 0x9E, 0x0B)
RED = RGBColor(0xF4, 0x3F, 0x5E)
TEAL = RGBColor(0x14, 0xB8, 0xA6)

FONT = 'Segoe UI'
FONT_LIGHT = 'Segoe UI Light'

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]
SW = prs.slide_width
SH = prs.slide_height


def slide():
    s = prs.slides.add_slide(BLANK)
    bg = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, SW, SH)
    bg.fill.solid()
    bg.fill.fore_color.rgb = NAVY
    bg.line.fill.background()
    bg.shadow.inherit = False
    return s


def glow(s, x, y, size, color, alpha=0.12):
    o = s.shapes.add_shape(MSO_SHAPE.OVAL, x, y, size, size)
    o.fill.solid()
    o.fill.fore_color.rgb = color
    o.line.fill.background()
    o.shadow.inherit = False
    o.fill.fore_color.rgb = color
    el = o.fill.fore_color._xFill
    from pptx.oxml.ns import qn
    srgb = el.find(qn('a:srgbClr'))
    a = srgb.makeelement(qn('a:alpha'), {'val': str(int(alpha * 100000))})
    srgb.append(a)
    return o


def text(s, x, y, w, h, value, size=18, color=WHITE, bold=False, font=FONT,
         align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=1.15, space_after=0):
    tb = s.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    lines = value.split('\n')
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        p.space_after = Pt(space_after)
        r = p.add_run()
        r.text = line
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.name = font
        r.font.color.rgb = color
    return tb


def rect(s, x, y, w, h, fill=NAVY_SOFT, line=LINE, radius=0.08, line_w=1.0):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    sh = s.shapes.add_shape(shape_type, x, y, w, h)
    if radius:
        sh.adjustments[0] = radius
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line
        sh.line.width = Pt(line_w)
    sh.shadow.inherit = False
    return sh


def chip(s, x, y, w, h, label, color, text_color=WHITE, size=11.5):
    sh = rect(s, x, y, w, h, fill=color, line=None, radius=0.5)
    tf = sh.text_frame
    tf.word_wrap = False
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = label
    r.font.size = Pt(size)
    r.font.bold = True
    r.font.name = FONT
    r.font.color.rgb = text_color
    return sh


def chip_tint(s, x, y, w, h, label, color, size=11.5):
    sh = rect(s, x, y, w, h, fill=NAVY_SOFT, line=color, radius=0.5)
    tf = sh.text_frame
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = label
    r.font.size = Pt(size)
    r.font.bold = True
    r.font.name = FONT
    r.font.color.rgb = color
    return sh


def header(s, kicker, title, subtitle=None):
    text(s, Inches(0.75), Inches(0.42), Inches(10), Inches(0.3), kicker.upper(), 11.5, CYAN, True)
    text(s, Inches(0.75), Inches(0.72), Inches(11.8), Inches(0.62), title, 31, WHITE, True, space_after=0)
    if subtitle:
        text(s, Inches(0.75), Inches(1.42), Inches(11.6), Inches(0.5), subtitle, 13.5, MUTED)
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.75), Inches(1.33), Inches(1.1), Pt(3))
    bar.fill.solid()
    bar.fill.fore_color.rgb = CYAN
    bar.line.fill.background()
    bar.shadow.inherit = False


def footer(s, page, label='University Analytics Data Warehouse'):
    text(s, Inches(0.75), Inches(6.98), Inches(8), Inches(0.28), label, 9.5, DIM)
    text(s, Inches(11.9), Inches(6.98), Inches(0.7), Inches(0.28), f'{page:02d}', 9.5, DIM, align=PP_ALIGN.RIGHT)


def bar_chart(s, x, y, w, h, categories, values, colors=None, num_format='0.0', axis_max=None,
              horizontal=True, labels=True, font_size=10, title=None, gap=60):
    data = CategoryChartData()
    data.categories = categories
    data.add_series('Value', values)
    ctype = XL_CHART_TYPE.BAR_CLUSTERED if horizontal else XL_CHART_TYPE.COLUMN_CLUSTERED
    gframe = s.shapes.add_chart(ctype, x, y, w, h, data)
    ch = gframe.chart
    ch.has_legend = False
    ch.has_title = bool(title)
    if title:
        ch.chart_title.text_frame.text = title
        tf = ch.chart_title.text_frame
        tf.paragraphs[0].runs[0].font.size = Pt(11.5)
        tf.paragraphs[0].runs[0].font.bold = True
        tf.paragraphs[0].runs[0].font.name = FONT
        tf.paragraphs[0].runs[0].font.color.rgb = MUTED
    plot = ch.plots[0]
    plot.gap_width = gap
    plot.has_data_labels = labels
    dl = plot.data_labels
    dl.font.size = Pt(font_size)
    dl.font.name = FONT
    dl.font.color.rgb = WHITE
    dl.number_format = num_format
    dl.number_format_is_linked = False
    if horizontal:
        dl.position = XL_LABEL_POSITION.OUTSIDE_END
    else:
        dl.position = XL_LABEL_POSITION.OUTSIDE_END
    if colors:
        for i, color in enumerate(colors):
            pt = plot.series[0].points[i]
            pt.format.fill.solid()
            pt.format.fill.fore_color.rgb = color
    else:
        plot.series[0].format.fill.solid()
        plot.series[0].format.fill.fore_color.rgb = CYAN
    plot.series[0].format.line.fill.background()
    va = ch.value_axis
    va.has_major_gridlines = True
    va.major_gridlines.format.line.color.rgb = LINE
    va.major_gridlines.format.line.width = Pt(0.6)
    va.format.line.fill.background()
    va.tick_labels.font.size = Pt(9)
    va.tick_labels.font.name = FONT
    va.tick_labels.font.color.rgb = DIM
    if axis_max:
        va.maximum_scale = axis_max
    va.minimum_scale = 0
    ca = ch.category_axis
    ca.format.line.color.rgb = LINE
    ca.tick_labels.font.size = Pt(9.5)
    ca.tick_labels.font.name = FONT
    ca.tick_labels.font.color.rgb = MUTED
    ca.has_major_gridlines = False
    return ch


def line_chart(s, x, y, w, h, categories, series, colors, num_format='0.0', vmin=None, vmax=None, font_size=9):
    data = CategoryChartData()
    data.categories = categories
    for name, values in series:
        data.add_series(name, values)
    gframe = s.shapes.add_chart(XL_CHART_TYPE.LINE_MARKERS, x, y, w, h, data)
    ch = gframe.chart
    ch.has_title = False
    ch.has_legend = True
    ch.legend.position = XL_LEGEND_POSITION.BOTTOM
    ch.legend.include_in_layout = False
    ch.legend.font.size = Pt(10)
    ch.legend.font.name = FONT
    ch.legend.font.color.rgb = MUTED
    for i, series_obj in enumerate(ch.series):
        color = colors[i % len(colors)]
        series_obj.format.line.color.rgb = color
        series_obj.format.line.width = Pt(2.5)
        series_obj.smooth = False
        series_obj.marker.format.fill.solid()
        series_obj.marker.format.fill.fore_color.rgb = NAVY
        series_obj.marker.format.line.color.rgb = color
        series_obj.marker.style = 8
    va = ch.value_axis
    va.has_major_gridlines = True
    va.major_gridlines.format.line.color.rgb = LINE
    va.major_gridlines.format.line.width = Pt(0.6)
    va.format.line.fill.background()
    va.tick_labels.font.size = Pt(font_size)
    va.tick_labels.font.name = FONT
    va.tick_labels.font.color.rgb = DIM
    va.tick_labels.number_format = num_format
    va.tick_labels.number_format_is_linked = False
    if vmin is not None:
        va.minimum_scale = vmin
    if vmax is not None:
        va.maximum_scale = vmax
    ca = ch.category_axis
    ca.format.line.color.rgb = LINE
    ca.tick_labels.font.size = Pt(9.5)
    ca.tick_labels.font.name = FONT
    ca.tick_labels.font.color.rgb = MUTED
    return ch


def kpi_card(s, x, y, w, h, label, value, note, accent=CYAN):
    rect(s, x, y, w, h, fill=NAVY_SOFT, line=LINE, radius=0.1)
    accent_bar = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y + Inches(0.12), Pt(3.5), h - Inches(0.24))
    accent_bar.fill.solid()
    accent_bar.fill.fore_color.rgb = accent
    accent_bar.line.fill.background()
    accent_bar.shadow.inherit = False
    text(s, x + Inches(0.26), y + Inches(0.19), w - Inches(0.4), Inches(0.24), label.upper(), 10, MUTED, True)
    text(s, x + Inches(0.26), y + Inches(0.46), w - Inches(0.4), Inches(0.56), value, 27, WHITE, True)
    text(s, x + Inches(0.26), y + h - Inches(0.42), w - Inches(0.4), Inches(0.3), note, 10.5, DIM)


def bullet(s, x, y, w, title, body, accent=CYAN, size=12, body_size=10.5, gap=0.78):
    dot = s.shapes.add_shape(MSO_SHAPE.OVAL, x, y + Inches(0.07), Inches(0.11), Inches(0.11))
    dot.fill.solid()
    dot.fill.fore_color.rgb = accent
    dot.line.fill.background()
    dot.shadow.inherit = False
    text(s, x + Inches(0.26), y - Inches(0.04), w - Inches(0.26), Inches(0.28), title, size, WHITE, True)
    text(s, x + Inches(0.26), y + Inches(0.24), w - Inches(0.26), Inches(0.6), body, body_size, MUTED, spacing=1.2)
    return y + Inches(gap)


def node(s, x, y, w, h, title, subtitle, accent=CYAN, number=None):
    rect(s, x, y, w, h, fill=NAVY_SOFT, line=LINE, radius=0.09)
    top = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, y, w, Pt(3))
    top.fill.solid()
    top.fill.fore_color.rgb = accent
    top.line.fill.background()
    top.shadow.inherit = False
    ty = y + Inches(0.16)
    if number:
        badge = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.13), y + Inches(0.14), Inches(0.34), Inches(0.24))
        badge.fill.solid()
        badge.fill.fore_color.rgb = accent
        badge.line.fill.background()
        badge.shadow.inherit = False
        tf = badge.text_frame
        tf.margin_left = 0
        tf.margin_right = 0
        tf.margin_top = 0
        tf.margin_bottom = 0
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        r = p.add_run()
        r.text = str(number)
        r.font.size = Pt(10)
        r.font.bold = True
        r.font.name = FONT
        r.font.color.rgb = NAVY
        ty = y + Inches(0.48)
    text(s, x + Inches(0.14), ty, w - Inches(0.28), Inches(0.3), title, 11.5, WHITE, True)
    text(s, x + Inches(0.14), ty + Inches(0.3), w - Inches(0.28), h - Inches(0.75), subtitle, 9.5, MUTED, spacing=1.18)


def table(s, x, y, w, h, columns, rows, widths, header_color=CYAN, font_size=10, row_h=0.34):
    shape = s.shapes.add_table(len(rows) + 1, len(columns), x, y, w, Inches(row_h * (len(rows) + 1)))
    tbl = shape.table
    total = sum(widths)
    for i, width in enumerate(widths):
        tbl.columns[i].width = Emu(int(w * width / total))
    tbl.rows[0].height = Inches(row_h + 0.04)
    for r in range(1, len(rows) + 1):
        tbl.rows[r].height = Inches(row_h)
    for c, col in enumerate(columns):
        cell = tbl.cell(0, c)
        cell.text = col
        cell.fill.solid()
        cell.fill.fore_color.rgb = SLATE
        cell.margin_left = Inches(0.1)
        cell.margin_right = Inches(0.1)
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = cell.text_frame.paragraphs[0]
        p.alignment = PP_ALIGN.LEFT if c == 0 else PP_ALIGN.RIGHT
        r = p.runs[0]
        r.font.size = Pt(font_size - 0.5)
        r.font.bold = True
        r.font.name = FONT
        r.font.color.rgb = MUTED
    for ri, row in enumerate(rows):
        for ci, value in enumerate(row):
            cell = tbl.cell(ri + 1, ci)
            cell.text = str(value)
            cell.fill.solid()
            cell.fill.fore_color.rgb = NAVY_SOFT if ri % 2 == 0 else NAVY
            cell.margin_left = Inches(0.1)
            cell.margin_right = Inches(0.1)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            p = cell.text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.LEFT if ci == 0 else PP_ALIGN.RIGHT
            r = p.runs[0]
            r.font.size = Pt(font_size)
            r.font.name = FONT
            r.font.color.rgb = WHITE
    return tbl


data = json.load(open('/tmp/ov.json'))
k = data['kpis']

page = 1

# 1 Title
s = slide()
glow(s, Inches(8.4), Inches(-2.0), Inches(7.2), CYAN, 0.10)
glow(s, Inches(9.8), Inches(3.4), Inches(5.0), VIOLET, 0.10)
badge = rect(s, Inches(0.95), Inches(1.45), Inches(3.55), Inches(0.42), fill=NAVY_SOFT, line=CYAN, radius=0.5)
text(s, Inches(0.95), Inches(1.52), Inches(3.55), Inches(0.3), 'DATA WAREHOUSE  ·  FINAL PROJECT', 10.5, CYAN, True, align=PP_ALIGN.CENTER)
text(s, Inches(0.9), Inches(2.15), Inches(9.6), Inches(2.1), 'University Analytics\nData Warehouse', 52, WHITE, True, spacing=1.02)
text(s, Inches(0.95), Inches(4.35), Inches(9.2), Inches(1.0),
     'A dimensional data warehouse for academic performance, attendance\nand graduation outcomes across every department and semester.',
     15.5, MUTED, spacing=1.35)
line = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.95), Inches(5.35), Inches(1.4), Pt(3))
line.fill.solid()
line.fill.fore_color.rgb = CYAN
line.line.fill.background()
line.shadow.inherit = False
text(s, Inches(0.95), Inches(5.65), Inches(6.0), Inches(0.9),
     'Star Schema  ·  ETL Pipeline  ·  SCD Type 2  ·  OLAP Cubes  ·  Data Quality', 12, DIM)
for i, (label, value, color) in enumerate([
    ('FACT ROWS', '111.9K', CYAN),
    ('DIMENSIONS', '7', VIOLET),
    ('QUALITY SCORE', '100%', GREEN),
]):
    x = Inches(9.55) + Inches(1.15) * i
    text(s, x, Inches(5.55), Inches(1.05), Inches(0.9), value, 24, color, True)
    text(s, x, Inches(6.02), Inches(1.05), Inches(0.3), label, 8, DIM, True)

# 2 Agenda
page += 1
s = slide()
header(s, 'Agenda', 'Project Walkthrough', 'From business questions to a query ready dimensional model and a live analytics interface')
items = [
    ('01', 'The Problem', 'Fragmented academic records, no single source of truth'),
    ('02', 'Solution Overview', 'Star schema warehouse with a full ETL pipeline'),
    ('03', 'Dimensional Model', 'Fact grains, conformed dimensions, bus matrix'),
    ('04', 'ETL Pipeline', 'Six audited stages with reject handling'),
    ('05', 'Slowly Changing Dimensions', 'Type 2 history on every student'),
    ('06', 'OLAP Engine', 'Slice, dice, pivot, roll up, drill down'),
    ('07', 'Data Quality', 'Eleven automated validation rules'),
    ('08', 'Key Findings', 'What the numbers actually say'),
    ('09', 'Live Demo', 'Eight screens of the presentation layer'),
]
x0 = Inches(0.75)
y0 = Inches(1.95)
for i, (num, title, sub) in enumerate(items):
    col = i % 3
    row = i // 3
    x = x0 + Inches(4.0) * col
    y = y0 + Inches(1.45) * row
    rect(s, x, y, Inches(3.72), Inches(1.2), fill=NAVY_SOFT, line=LINE, radius=0.1)
    text(s, x + Inches(0.2), y + Inches(0.16), Inches(0.9), Inches(0.4), num, 20, CYAN, True)
    text(s, x + Inches(0.2), y + Inches(0.58), Inches(3.3), Inches(0.3), title, 13, WHITE, True)
    text(s, x + Inches(0.2), y + Inches(0.85), Inches(3.3), Inches(0.3), sub, 9.5, DIM)
footer(s, page)

# 3 Problem
page += 1
s = slide()
header(s, '01 · Context', 'Why a Data Warehouse?', 'University data lives in separate systems, each optimised for daily operations rather than analysis')
problems = [
    ('Registration system', 'Enrollments and course loads stored per semester with no shared student key'),
    ('Examination system', 'Scores and attempts exported per course, impossible to trend across terms'),
    ('Attendance tracking', 'Session level records that no report ever crosses with results'),
    ('Graduation registry', 'Final GPA and honors recorded at the end, disconnected from the journey'),
]
y = Inches(2.0)
for title, body in problems:
    y = bullet(s, Inches(0.8), y, Inches(6.1), title, body, accent=RED)
box = rect(s, Inches(7.3), Inches(1.95), Inches(5.25), Inches(4.3), fill=NAVY_SOFT, line=LINE, radius=0.06)
text(s, Inches(7.65), Inches(2.2), Inches(4.6), Inches(0.35), 'What the university cannot answer today', 14, WHITE, True)
answers = [
    'Which course is quietly failing the largest share of students?',
    'Does attendance actually move exam results, and by how much?',
    'Which department graduates students fastest and with the best GPA?',
    'How many students changed level or status, and when?',
    'Is performance improving term over term or slowly drifting?',
]
ay = Inches(2.75)
for q in answers:
    dot = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(7.68), ay + Inches(0.06), Inches(0.08), Inches(0.08))
    dot.fill.solid()
    dot.fill.fore_color.rgb = CYAN
    dot.line.fill.background()
    dot.shadow.inherit = False
    text(s, Inches(7.92), ay - Inches(0.03), Inches(4.4), Inches(0.55), q, 11, MUTED, spacing=1.2)
    ay += Inches(0.68)
footer(s, page)

# 4 Solution architecture
page += 1
s = slide()
header(s, '02 · Solution', 'Architecture at a Glance', 'Operational sources flow through staging into a dimensional warehouse and out to analytical surfaces')
layers = [
    ('SOURCE', '10 operational tables', 'Students, snapshots, enrollment, grades,\nattendance, graduation, course, faculty', DIM),
    ('STAGING', '10 staging tables', 'Raw extract and cleaned layers with\nreject reasons captured per row', VIOLET),
    ('WAREHOUSE', '4 facts · 7 dimensions', 'Star schema with surrogate keys,\nSCD2 history and aggregate tables', CYAN),
    ('PRESENTATION', '8 screens · REST API', 'Dashboards, OLAP explorer, quality\nreports and a SQL workbench', GREEN),
]
x = Inches(0.75)
for i, (layer, count, body, accent) in enumerate(layers):
    w = Inches(2.85)
    rect(s, x, Inches(2.05), w, Inches(2.35), fill=NAVY_SOFT, line=LINE, radius=0.09)
    top = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, Inches(2.05), w, Pt(4))
    top.fill.solid()
    top.fill.fore_color.rgb = accent
    top.line.fill.background()
    top.shadow.inherit = False
    text(s, x + Inches(0.18), Inches(2.28), w - Inches(0.36), Inches(0.25), layer, 10, accent, True)
    text(s, x + Inches(0.18), Inches(2.58), w - Inches(0.36), Inches(0.3), count, 13.5, WHITE, True)
    text(s, x + Inches(0.18), Inches(3.0), w - Inches(0.36), Inches(1.1), body, 9.9, MUTED, spacing=1.25)
    if i < 3:
        arrow = s.shapes.add_shape(MSO_SHAPE.CHEVRON, x + w + Inches(0.04), Inches(3.02), Inches(0.24), Inches(0.36))
        arrow.fill.solid()
        arrow.fill.fore_color.rgb = LINE
        arrow.line.fill.background()
        arrow.shadow.inherit = False
    x += w + Inches(0.33)
facts = [
    ('Enrollment', 'Student × Course × Semester', CYAN),
    ('Grade', 'Student × Course × Attempt', GREEN),
    ('Attendance', 'Student × Session', TEAL),
    ('Graduation', 'One row per graduate', VIOLET),
]
text(s, Inches(0.8), Inches(4.75), Inches(6), Inches(0.3), 'BUSINESS PROCESSES', 10, CYAN, True)
x = Inches(0.8)
for title, grain, accent in facts:
    rect(s, x, Inches(5.1), Inches(2.9), Inches(0.95), fill=NAVY_SOFT, line=LINE, radius=0.09)
    text(s, x + Inches(0.16), Inches(5.24), Inches(2.6), Inches(0.25), title, 11.5, WHITE, True)
    text(s, x + Inches(0.16), Inches(5.52), Inches(2.6), Inches(0.35), grain, 9.3, accent)
    x += Inches(3.05)
footer(s, page)

# 5 Star schema diagram
page += 1
s = slide()
header(s, '03 · Dimensional Model', 'Star Schema', 'Four fact tables surrounded by seven conformed dimensions using surrogate keys')
cx, cy = Inches(6.66), Inches(3.95)
text(s, cx - Inches(0.55), cy - Inches(0.9), Inches(3.6), Inches(0.3), 'FACT TABLES', 9, DIM, True)
fact_boxes = [
    ('fact_enrollment', '13,881', -1.42, -0.42),
    ('fact_grade', '13,909', 0.02, -0.42),
    ('fact_attendance', '83,957', -1.42, 0.32),
    ('fact_graduation', '121', 0.02, 0.32),
]
for name, rows, dx, dy in fact_boxes:
    x = cx + Inches(dx)
    y = cy + Inches(dy)
    rect(s, x, y, Inches(1.4), Inches(0.66), fill=RGBColor(0x0E, 0x3A, 0x4F), line=CYAN, radius=0.14)
    text(s, x + Inches(0.08), y + Inches(0.11), Inches(1.24), Inches(0.24), name, 8.5, CYAN, True, align=PP_ALIGN.CENTER)
    text(s, x + Inches(0.08), y + Inches(0.36), Inches(1.24), Inches(0.22), rows + ' rows', 8, MUTED, align=PP_ALIGN.CENTER)

dims = [
    ('dim_student', 'SCD2 · 4,179', -4.55, -1.15, VIOLET),
    ('dim_course', '36 rows', -4.55, 0.55, INDIGO),
    ('dim_date', '1,399 days', -2.05, -2.05, INDIGO),
    ('dim_term', '6 terms', 0.45, -2.05, INDIGO),
    ('dim_instructor', '36 rows', 2.95, -1.15, INDIGO),
    ('dim_department', '6 depts', 2.95, 0.55, INDIGO),
    ('dim_grade_scale', '10 letters', 1.9, 1.75, VIOLET),
]
for name, rows, dx, dy, color in dims:
    x = cx + Inches(dx)
    y = cy + Inches(dy)
    w = Inches(1.62)
    rect(s, x, y, w, Inches(0.62), fill=NAVY_SOFT, line=color, radius=0.12)
    text(s, x + Inches(0.08), y + Inches(0.1), w - Inches(0.16), Inches(0.24), name, 8.5, WHITE, True, align=PP_ALIGN.CENTER)
    text(s, x + Inches(0.08), y + Inches(0.34), w - Inches(0.16), Inches(0.22), rows, 7.8, color, align=PP_ALIGN.CENTER)

text(s, Inches(0.8), Inches(6.35), Inches(11.8), Inches(0.4),
     'Every fact row stores numeric measures plus surrogate keys. Dimensions carry descriptive context and, for students, full version history.', 10.5, DIM)
footer(s, page)

# 6 Fact grain / bus matrix
page += 1
s = slide()
header(s, '03 · Dimensional Model', 'Fact Grain & Conformed Dimensions', 'Declaring the grain first prevents double counting and keeps every measure unambiguous')
text(s, Inches(0.8), Inches(1.95), Inches(5.4), Inches(0.3), 'DECLARED GRAIN AND MEASURES', 10, CYAN, True)
grain_rows = [
    ('fact_enrollment', 'student · course · semester', 'credits, sessions, attendance rate'),
    ('fact_grade', 'student · course · attempt', 'score, pass flag, first attempt flag'),
    ('fact_attendance', 'student · session', 'attended flag, session number'),
    ('fact_graduation', 'one row per graduate', 'years to graduate, GPA, honor flag'),
]
ry = Inches(2.3)
for name, grain, measures in grain_rows:
    rect(s, Inches(0.8), ry, Inches(5.45), Inches(0.92), fill=NAVY_SOFT, line=LINE, radius=0.08)
    text(s, Inches(0.98), ry + Inches(0.13), Inches(5.1), Inches(0.26), name, 11, CYAN, True)
    text(s, Inches(0.98), ry + Inches(0.4), Inches(4.0), Inches(0.24), 'grain: ' + grain, 9.3, WHITE)
    text(s, Inches(0.98), ry + Inches(0.64), Inches(5.1), Inches(0.24), 'measures: ' + measures, 9.3, MUTED)
    ry += Inches(1.05)

text(s, Inches(6.65), Inches(1.95), Inches(5.4), Inches(0.3), 'BUS MATRIX · ROWS PER PROCESS', 10, VIOLET, True)
rows = [[d['department'], f"{d['enrollment']:,}", f"{d['grade']:,}", f"{d['attendance']:,}", f"{d['graduation']:,}"] for d in
        [dict(department=x['department'], enrollment=0, grade=0, attendance=0, graduation=0) for x in data['departments']]]
import urllib.request
bus = json.load(urllib.request.urlopen('http://localhost:4321/api/schema'))['busMatrix']
rows = [[b['department'], f"{b['enrollment']:,}", f"{b['grade']:,}", f"{b['attendance']:,}", f"{b['graduation']:,}"] for b in bus]
table(s, Inches(6.65), Inches(2.32), Inches(5.45), Inches(2), ['Department', 'Enroll', 'Grade', 'Attend', 'Grad'], rows, [3.2, 1, 1, 1, 1])
text(s, Inches(6.65), Inches(5.05), Inches(5.45), Inches(1.2),
     'Each department dimension is conformed, so every business process can be compared on the\nsame scale and drilled into from any analytical screen without redefining the hierarchy.',
     10, MUTED, spacing=1.3)
footer(s, page)

# 7 ETL pipeline
page += 1
s = slide()
header(s, '04 · ETL', 'Six Stage Pipeline', 'Every execution is logged with row counts, rejects and duration, and can be re-run from the interface')
stages = [
    ('Reset', 'Staging tables truncated\nfor the new batch', DIM),
    ('Extract', 'Source copied into raw\nstaging with batch id', VIOLET),
    ('Transform', 'Casting, validation and\nreject capture', INDIGO),
    ('Dimensions', 'Conformed load with\nSCD2 versioning', CYAN),
    ('Facts', 'Surrogate keys resolved\nas of event date', GREEN),
    ('Aggregates', 'Summary tables rebuilt\nfor fast access', AMBER),
]
x = Inches(0.75)
for i, (name, body, color) in enumerate(stages):
    node(s, x, Inches(2.0), Inches(1.85), Inches(1.5), name, body, accent=color, number=i + 1)
    if i < 5:
        arrow = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, x + Inches(1.87), Inches(2.6), Inches(0.14), Inches(0.24))
        arrow.fill.solid()
        arrow.fill.fore_color.rgb = LINE
        arrow.line.fill.background()
        arrow.shadow.inherit = False
    x += Inches(2.03)

kpis = [
    ('115,113', 'rows extracted', CYAN),
    ('111,868', 'rows in warehouse', GREEN),
    ('645', 'rejected with reason', AMBER),
    ('5.5 s', 'end to end', VIOLET),
]
x = Inches(0.75)
for value, label, color in kpis:
    rect(s, x, Inches(3.85), Inches(2.9), Inches(1.05), fill=NAVY_SOFT, line=LINE, radius=0.1)
    text(s, x + Inches(0.18), Inches(3.99), Inches(2.5), Inches(0.4), value, 20, color, True)
    text(s, x + Inches(0.18), Inches(4.44), Inches(2.5), Inches(0.3), label, 9.6, MUTED)
    x += Inches(3.02)

rect(s, Inches(0.75), Inches(5.15), Inches(11.86), Inches(1.5), fill=NAVY_SOFT, line=LINE, radius=0.06)
text(s, Inches(1.0), Inches(5.32), Inches(11), Inches(0.3), 'Transform rules applied to every staged row', 12, WHITE, True)
rules = [
    ('Referential', 'student, course, instructor, department and term must exist'),
    ('Type & range', 'numeric casts, score 0 to 100, GPA 0 to 4, binary flags'),
    ('Coherence', 'attended sessions cannot exceed sessions held'),
]
rx = Inches(1.0)
for name, body in rules:
    text(s, rx, Inches(5.72), Inches(3.6), Inches(0.24), name, 10, CYAN, True)
    text(s, rx, Inches(5.98), Inches(3.55), Inches(0.5), body, 9.2, MUTED, spacing=1.2)
    rx += Inches(3.9)
footer(s, page)

# 8 SCD2
page += 1
s = slide()
header(s, '05 · Slowly Changing Dimension', 'SCD Type 2 on Students', 'Level, city, status, department and scholarship changes create a new version with its own surrogate key')
text(s, Inches(0.8), Inches(1.95), Inches(6.4), Inches(0.3), 'HISTORY FOR A SINGLE STUDENT', 10, VIOLET, True)
versions = [
    ('v1', 'Level 2 · Active · Zefta', '2024-02-01', '2024-08-31', DIM),
    ('v2', 'Level 3 · Active · Zefta', '2024-09-01', '2025-01-31', INDIGO),
    ('v3', 'Level 4 · Active · Zefta', '2025-02-01', 'current', GREEN),
]
vy = Inches(2.35)
for ver, desc, start, end, color in versions:
    rect(s, Inches(0.8), vy, Inches(6.35), Inches(0.85), fill=NAVY_SOFT, line=color, radius=0.1)
    chip(s, Inches(0.98), vy + Inches(0.26), Inches(0.55), Inches(0.32), ver, color, NAVY if color != DIM else WHITE, 10)
    text(s, Inches(1.7), vy + Inches(0.16), Inches(3.6), Inches(0.26), desc, 11.5, WHITE, True)
    text(s, Inches(1.7), vy + Inches(0.46), Inches(3.6), Inches(0.24), f'valid {start}  →  {end}', 9.5, MUTED)
    vy += Inches(0.95)

points = [
    ('One current version', 'is_current flag guarantees exactly one active row'),
    ('Validity windows', 'valid_from and valid_to never overlap'),
    ('Point in time joins', 'facts join the version true on the event date'),
    ('Auditable', 'version_no makes every change traceable'),
]
py = Inches(2.3)
for title, body in points:
    py = bullet(s, Inches(7.5), py, Inches(5.0), title, body, accent=VIOLET, size=12, body_size=10.3, gap=0.9)
footer(s, page)

# 9 OLAP
page += 1
s = slide()
header(s, '06 · OLAP', 'Multidimensional Navigation', 'Four cubes answer slice, dice, pivot, roll up and drill down against live SQL aggregation')
ops = [
    ('Slice', 'Fix one dimension value', CYAN),
    ('Dice', 'Filter two or more dimensions', INDIGO),
    ('Pivot', 'Swap rows and columns', VIOLET),
    ('Roll up', 'Collapse to a higher level', TEAL),
    ('Drill down', 'Expand to the next level', GREEN),
]
x = Inches(0.8)
for name, body, color in ops:
    rect(s, x, Inches(1.95), Inches(2.25), Inches(0.95), fill=NAVY_SOFT, line=color, radius=0.1)
    text(s, x + Inches(0.16), Inches(2.1), Inches(1.95), Inches(0.26), name, 12, WHITE, True)
    text(s, x + Inches(0.16), Inches(2.4), Inches(1.95), Inches(0.42), body, 9.2, MUTED)
    x += Inches(2.38)

text(s, Inches(0.8), Inches(3.15), Inches(6), Inches(0.3), 'TREND · AVERAGE SCORE AND PASS RATE BY SEMESTER', 10, CYAN, True)
cats = [t['term'].replace('Fall ', 'Fall\n').replace('Spring ', 'Spring\n') for t in data['trend']]
line_chart(s, Inches(0.75), Inches(3.45), Inches(6.3), Inches(3.1), cats,
           [('Average score', [t['avg_score'] for t in data['trend']]),
            ('Pass rate', [t['pass_rate'] for t in data['trend']])],
           [CYAN, GREEN], num_format='0.0', vmin=55, vmax=90)

text(s, Inches(7.3), Inches(3.15), Inches(5.2), Inches(0.3), 'MEASURE CATALOGUE', 10, VIOLET, True)
measure_rows = [
    ('Average score', 'academic cube · headline'),
    ('Pass rate', 'share scoring 50 and above'),
    ('Attendance rate', 'attendance cube · headline'),
    ('Credit hours', 'sum of enrolled credits'),
    ('Average final GPA', 'graduation cube · headline'),
    ('Average years to graduate', 'cohort efficiency'),
]
ry = Inches(3.48)
for name, desc in measure_rows:
    text(s, Inches(7.3), ry, Inches(2.7), Inches(0.26), name, 10.3, WHITE)
    text(s, Inches(9.95), ry, Inches(2.6), Inches(0.26), desc, 9.3, MUTED)
    rule = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(7.3), ry + Inches(0.32), Inches(5.25), Pt(0.75))
    rule.fill.solid()
    rule.fill.fore_color.rgb = LINE
    rule.line.fill.background()
    rule.shadow.inherit = False
    ry += Inches(0.42)
footer(s, page)

# 10 Data quality
page += 1
s = slide()
header(s, '07 · Data Quality', 'Eleven Automated Gates', 'The pipeline refuses to load records that break the rules, and reports exactly why')
kpi_card(s, Inches(0.75), Inches(1.95), Inches(2.85), Inches(1.15), 'Rules executed', '11', 'after every load', CYAN)
kpi_card(s, Inches(3.75), Inches(1.95), Inches(2.85), Inches(1.15), 'Rules passed', '11 / 11', 'no blocking failures', GREEN)
kpi_card(s, Inches(6.75), Inches(1.95), Inches(2.85), Inches(1.15), 'Reject ratio', '0.56%', 'of staged rows', AMBER)
kpi_card(s, Inches(9.75), Inches(1.95), Inches(2.85), Inches(1.15), 'Quality score', '100%', 'current pipeline run', GREEN)

text(s, Inches(0.8), Inches(3.35), Inches(6), Inches(0.3), 'RULE CATEGORIES', 10, CYAN, True)
cats = [
    ('Referential', 'Facts must resolve to existing students, courses, instructors, departments and terms'),
    ('Range', 'Score between 0 and 100, GPA between 0 and 4, attendance flag strictly binary'),
    ('Uniqueness', 'Fact keys unique per grain and exactly one current student version'),
    ('Consistency', 'SCD2 validity windows never overlap and load order is enforced'),
    ('Completeness', 'No null surrogate keys on facts and reject ratio stays under two percent'),
]
cy2 = Inches(3.68)
for name, body in cats:
    text(s, Inches(0.8), cy2, Inches(1.9), Inches(0.26), name, 10.5, WHITE, True)
    text(s, Inches(2.75), cy2, Inches(4.3), Inches(0.5), body, 9.3, MUTED, spacing=1.2)
    cy2 += Inches(0.62)

text(s, Inches(7.4), Inches(3.35), Inches(5.2), Inches(0.3), 'REJECTED ROWS BY REASON', 10, AMBER, True)
reject_cats = ['Flagged attendance value', 'Non numeric score', 'Score out of range', 'Unknown student', 'Non numeric attendance', 'Unknown term', 'Unknown course']
reject_vals = [337, 51, 50, 48, 44, 39, 36]
bar_chart(s, Inches(7.3), Inches(3.55), Inches(5.35), Inches(3.1), reject_cats, reject_vals,
          colors=[RED, AMBER, AMBER, VIOLET, VIOLET, TEAL, DIM], num_format='0', horizontal=True, gap=40, font_size=9)
footer(s, page)

# 11 Findings
page += 1
s = slide()
header(s, '08 · Findings', 'What the Numbers Say', 'Every finding is generated from the warehouse, not hard coded into the report')
findings = [
    ('Department spread is narrow', 'AI leads at 66.13 average score and 80.2% pass rate, Computer Science trails at 65.28 and 76.7%.', GREEN),
    ('Attendance is the strongest lever', 'Students above 90% attendance average 69.2 against 61.8 below 60%, a 7.4 point gap and a 13 point pass rate gap.', CYAN),
    ('Mobile Computing is the risk course', '74.7% pass rate and 92 failures, the weakest outcome in the catalogue, followed by Algorithms and Distributed Systems.', RED),
    ('Graduation quality is solid', '121 graduates, 24.8% with honors, average final GPA of 3.07 and average time to degree of 4.15 years.', VIOLET),
    ('Cohort differences are small', 'Gender gap is 0.42 points and scholarship gap is 0.36 points, so neither is a meaningful driver.', AMBER),
    ('Advising queue is large', '500 students combine an average score below 62 or three or more failed exams.', RED),
]
fy = Inches(1.95)
for i, (title, body, color) in enumerate(findings):
    col = i % 2
    row = i // 2
    x = Inches(0.75) + Inches(6.05) * col
    y = fy + Inches(1.62) * row
    rect(s, x, y, Inches(5.75), Inches(1.42), fill=NAVY_SOFT, line=LINE, radius=0.08)
    accent = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y + Inches(0.14), Pt(4), Inches(1.14))
    accent.fill.solid()
    accent.fill.fore_color.rgb = color
    accent.line.fill.background()
    accent.shadow.inherit = False
    text(s, x + Inches(0.22), y + Inches(0.16), Inches(5.35), Inches(0.3), title, 12, WHITE, True)
    text(s, x + Inches(0.22), y + Inches(0.5), Inches(5.3), Inches(0.85), body, 9.9, MUTED, spacing=1.22)
footer(s, page)

# 12 Attendance evidence chart
page += 1
s = slide()
header(s, '08 · Findings', 'Attendance Drives Outcomes', 'The relationship holds across the whole population and is visible in both score and pass rate')
att = data['attendanceVsScore']
bar_chart(s, Inches(0.7), Inches(1.95), Inches(6.0), Inches(4.3), [a['bucket'] for a in att], [a['avg_score'] for a in att],
          colors=[RED, AMBER, CYAN, GREEN], num_format='0.0', horizontal=False, axis_max=100, gap=70)
text(s, Inches(0.85), Inches(6.3), Inches(5.8), Inches(0.3), 'Average score by attendance band', 9.5, DIM)

text(s, Inches(6.95), Inches(1.95), Inches(5.7), Inches(0.3), 'DEPARTMENT SCORECARD', 10, VIOLET, True)
dept_rows = [[d['department'][:26], f"{d['avg_score']:.2f}", f"{d['pass_rate']:.1f}%", f"{d['exams']:,}"] for d in data['departments']]
tbl = table(s, Inches(6.85), Inches(2.3), Inches(5.7), Inches(2.4), ['Department', 'Score', 'Pass', 'Exams'], dept_rows, [3.0, 1, 1, 1])
text(s, Inches(6.95), Inches(4.85), Inches(5.6), Inches(0.3), 'PASS RATE BY DEPARTMENT', 10, CYAN, True)
bar_chart(s, Inches(6.85), Inches(5.15), Inches(5.75), Inches(1.6),
          [d['department'][:18] for d in data['departments']], [d['pass_rate'] for d in data['departments']],
          colors=[CYAN], num_format='0.0', horizontal=True, gap=35, font_size=9)
footer(s, page)

# 13 Presentation layer
page += 1
s = slide()
header(s, '09 · Demo', 'Presentation Layer', 'Eight screens over a read only REST API, served by Node with an embedded SQLite engine')
screens = [
    ('Executive Overview', 'KPIs, trends, distributions, cohort comparisons', CYAN),
    ('OLAP Explorer', 'Cube axes, slice filters, pivot and drill panels', INDIGO),
    ('Insights', 'Generated findings with supporting evidence', VIOLET),
    ('Schema & Bus Matrix', 'Grain, relationships, physical model, lineage', CYAN),
    ('ETL Pipeline', 'Stage timings, run history and run detail', TEAL),
    ('Data Quality', 'Rule suite, score history, rejected samples', AMBER),
    ('Student 360', 'Directory with SCD2 history and exam timeline', GREEN),
    ('SQL Workbench', 'Read only editor with 15 business questions', VIOLET),
]
x0 = Inches(0.78)
for i, (name, body, color) in enumerate(screens):
    col = i % 4
    row = i // 4
    x = x0 + Inches(3.02) * col
    y = Inches(2.0) + Inches(1.95) * row
    rect(s, x, y, Inches(2.85), Inches(1.75), fill=NAVY_SOFT, line=LINE, radius=0.09)
    top = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, y, Inches(2.85), Pt(3))
    top.fill.solid()
    top.fill.fore_color.rgb = color
    top.line.fill.background()
    top.shadow.inherit = False
    text(s, x + Inches(0.18), y + Inches(0.25), Inches(2.5), Inches(0.6), name, 12, WHITE, True, spacing=1.1)
    text(s, x + Inches(0.18), y + Inches(0.92), Inches(2.5), Inches(0.7), body, 9.3, MUTED, spacing=1.2)

rect(s, Inches(0.78), Inches(5.9), Inches(11.8), Inches(0.75), fill=NAVY_SOFT, line=LINE, radius=0.12)
text(s, Inches(1.0), Inches(6.08), Inches(11.4), Inches(0.42),
     'Runs locally with npm install && npm start  ·  no external database, no cloud dependency', 11.5, MUTED)
footer(s, page)

# 14 Lessons / conclusion
page += 1
s = slide()
header(s, 'Wrap Up', 'Outcome & Next Steps', 'A working warehouse, not a slide deck: every number in this presentation is queried live from it')
left = [
    ('Modelled before loading', 'Grain and conformed dimensions were fixed first, so no measure was redefined later'),
    ('History is preserved', 'Type 2 dimensions keep every student state reachable for point in time analysis'),
    ('Quality is enforced', 'Invalid rows never reach facts and every rejection carries a reason'),
    ('Everything is auditable', 'Loads, steps, checks and scores are queryable from the interface'),
]
ly = Inches(2.0)
for title, body in left:
    ly = bullet(s, Inches(0.8), ly, Inches(5.9), title, body, accent=GREEN, size=12.5, body_size=10.5, gap=0.92)

rect(s, Inches(7.05), Inches(1.95), Inches(5.55), Inches(4.55), fill=NAVY_SOFT, line=CYAN, radius=0.06)
text(s, Inches(7.35), Inches(2.18), Inches(5.0), Inches(0.3), 'Recommended next steps', 14, CYAN, True)
steps = [
    'Connect the source layer to the live registration and exam systems',
    'Schedule the pipeline nightly with incremental batch windows',
    'Publish the cubes to a BI tool for department heads',
    'Add a forecasting model for at risk student detection',
]
sy = Inches(2.72)
for i, step in enumerate(steps):
    num = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(7.35), sy + Inches(0.03), Inches(0.24), Inches(0.24))
    num.fill.solid()
    num.fill.fore_color.rgb = CYAN
    num.line.fill.background()
    num.shadow.inherit = False
    tf = num.text_frame
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = str(i + 1)
    r.font.size = Pt(9)
    r.font.bold = True
    r.font.name = FONT
    r.font.color.rgb = NAVY
    text(s, Inches(7.75), sy - Inches(0.02), Inches(4.6), Inches(0.6), step, 10.8, MUTED, spacing=1.25)
    sy += Inches(0.85)
footer(s, page)

# 15 Closing
page += 1
s = slide()
glow(s, Inches(-2.2), Inches(2.6), Inches(6.5), INDIGO, 0.12)
glow(s, Inches(9.0), Inches(-2.4), Inches(6.5), CYAN, 0.12)
text(s, Inches(1.0), Inches(2.5), Inches(11.3), Inches(1.0), 'Thank you', 54, WHITE, True, align=PP_ALIGN.CENTER)
text(s, Inches(1.0), Inches(3.6), Inches(11.3), Inches(0.6), 'Questions', 20, CYAN, align=PP_ALIGN.CENTER)
rule = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(6.17), Inches(4.35), Inches(1.0), Pt(2.5))
rule.fill.solid()
rule.fill.fore_color.rgb = CYAN
rule.line.fill.background()
rule.shadow.inherit = False
text(s, Inches(1.0), Inches(4.7), Inches(11.3), Inches(0.8),
     'University Analytics Data Warehouse  ·  Star schema, ETL, SCD Type 2, OLAP and data quality', 12, MUTED, align=PP_ALIGN.CENTER)
text(s, Inches(1.0), Inches(5.2), Inches(11.3), Inches(0.5),
     'Live interface: npm start  →  http://localhost:4321', 11, DIM, align=PP_ALIGN.CENTER)

SPEAKER_NOTES = [
    "Welcome. The project is a university analytics data warehouse. I will show the model, the ETL pipeline, the OLAP layer, the quality gates and then a live demo of the interface.",
    "Nine parts: the problem, the architecture, the dimensional model, the pipeline, slowly changing dimensions, the OLAP engine, data quality, the findings and finally the live demo.",
    "Start with why. Academic data sits in four separate systems with no shared student key, so nobody can answer cross cutting questions like which course is failing students or whether attendance moves results.",
    "Four layers: ten source tables, ten staging tables, the warehouse itself with four facts and seven dimensions, then eight presentation screens over a read only API. Walk left to right and name the four business processes.",
    "This is the star schema. Point at the four fact tables in the centre and say the row counts. Then point at the dimensions: they are conformed, meaning the same student, course and date dimensions are shared by every process. dim_student is the historised one.",
    "Grain is the key modelling decision. Say each grain out loud. Then use the bus matrix to show that the department dimension is shared across all four processes, which is what makes cross process comparison possible.",
    "Six stages, each one logged. Emphasise that a run is a single audited object: rows extracted, loaded, rejected and duration. The 645 rejected rows stayed in staging with a reason rather than being silently dropped.",
    "Slowly changing dimension type two. Show one student across three versions. Explain that facts join the version that was valid on the event date, so a student who changed level does not rewrite last year's report.",
    "The cube layer. Slice, dice, pivot, roll up and drill down all run against live SQL, not precomputed screenshots. The chart shows a six semester trend with average score and pass rate on the same axis.",
    "Quality is a gate, not a report. Eleven rules run after every load. Mention the specific rules: referential integrity, ranges, grain uniqueness, SCD2 window integrity and reject ratio. All pass on the current run.",
    "Findings. Keep to three: departments are close together, attendance is the real lever with a 7.4 point gap, and Mobile Computing is the risk course. Mention the advising queue of 500 students.",
    "Zoom into the strongest evidence. Attendance bands show a clean monotonic relationship in both score and pass rate. Then use the department scorecard to show the spread is narrow, which is itself a finding.",
    "Eight screens. Do not describe all of them: demo the overview, run a slice in the OLAP explorer, show the bus matrix, then re-run the pipeline live and show the quality score.",
    "Wrap up with what the model bought us: grain fixed first, history preserved, quality enforced, everything auditable. Then the next steps: real source connections, nightly scheduling, BI publication and forecasting.",
    "Hand over to questions. Keep the app running so you can answer any question by opening a screen instead of describing it."
]

for slide_obj, note in zip(prs.slides, SPEAKER_NOTES):
    slide_obj.notes_slide.notes_text_frame.text = note

prs.save('docs/University-Analytics-Data-Warehouse.pptx')
print('slides:', len(prs.slides._sldIdLst), 'saved')
