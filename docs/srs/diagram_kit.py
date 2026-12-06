"""
Diagram toolkit for the Advanced Software Engineering deliverables.
Renders professional SVG diagrams and rasterises them with PIL.
"""
import math
import os
from PIL import Image, ImageDraw, ImageFont

REG = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
MONO_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'
FONT_DIR = os.path.dirname(REG)

_cache = {}


def font(size, bold=False):
    key = (size, bold)
    if key not in _cache:
        _cache[key] = ImageFont.truetype(BOLD if bold else REG, size)
    return _cache[key]


class Canvas:
    """Draws to a PIL image and mirrors every call into an SVG buffer."""

    def __init__(self, width, height, bg='#FFFFFF'):
        self.width = width
        self.height = height
        self.bg = bg
        self.scale = 1
        self.img = Image.new('RGB', (width, height), bg)
        self.draw = ImageDraw.Draw(self.img)
        self.svg = [
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
            f'viewBox="0 0 {width} {height}" font-family="DejaVu Sans, Arial, sans-serif">',
            f'<rect width="{width}" height="{height}" fill="{bg}"/>',
            '<defs>'
            '<marker id="arrow" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto" markerUnits="strokeWidth">'
            '<path d="M0,0 L10,4 L0,8 z" fill="#334155"/></marker>'
            '<marker id="arrow-blue" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto" markerUnits="strokeWidth">'
            '<path d="M0,0 L10,4 L0,8 z" fill="#1F6FEB"/></marker>'
            '<marker id="arrow-gray" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto" markerUnits="strokeWidth">'
            '<path d="M0,0 L10,4 L0,8 z" fill="#94A3B8"/></marker>'
            '<marker id="diamond" markerWidth="12" markerHeight="12" refX="11" refY="6" orient="auto" markerUnits="strokeWidth">'
            '<path d="M0,6 L6,1 L12,6 L6,11 z" fill="#FFFFFF" stroke="#334155" stroke-width="1.2"/></marker>'
            '<marker id="diamond-fill" markerWidth="12" markerHeight="12" refX="11" refY="6" orient="auto" markerUnits="strokeWidth">'
            '<path d="M0,6 L6,1 L12,6 L6,11 z" fill="#334155"/></marker>'
            '<marker id="open-arrow" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="strokeWidth">'
            '<path d="M1,1 L10,6 L1,11" fill="none" stroke="#334155" stroke-width="1.4"/></marker>'
            '</defs>',
        ]
        self._defs = (
            f'@font-face {{ font-family: "DejaVu Sans"; src: url("{REG}"); }}'
        )

    # ------------------------------------------------------------------ primitives
    def rect(self, x, y, w, h, fill='#FFFFFF', stroke='#334155', width=1.5, radius=0, dash=None, opacity=None):
        stroke = None if stroke == 'none' else stroke
        fill = None if fill == 'none' else fill
        x, y, w, h, radius = int(x), int(y), int(w), int(h), int(radius)
        width = max(1, int(round(width))) if stroke else 0
        kwargs = dict(fill=fill, outline=stroke, width=width)
        if radius:
            self.draw.rounded_rectangle([x, y, x + w, y + h], radius, **kwargs)
        else:
            self.draw.rectangle([x, y, x + w, y + h], **kwargs)
        dash_attr = f' stroke-dasharray="{dash}"' if dash else ''
        op = f' opacity="{opacity}"' if opacity else ''
        self.svg.append(
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill or "none"}" '
            f'stroke="{stroke or "none"}" stroke-width="{width}"{dash_attr}{op}/>'
        )

    def circle(self, cx, cy, r, fill='#FFFFFF', stroke='#334155', width=1.5):
        r = int(r)
        cx, cy = int(cx), int(cy)
        self.draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill, outline=stroke,
                          width=max(1, int(round(width))))
        self.svg.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')

    def line(self, x1, y1, x2, y2, stroke='#334155', width=1.6, dash=None, arrow=False, marker='arrow'):
        x1, y1, x2, y2 = int(x1), int(y1), int(x2), int(y2)
        self.draw.line([x1, y1, x2, y2], fill=stroke, width=max(1, int(round(width))))
        dash_attr = f' stroke-dasharray="{dash}"' if dash else ''
        marker_attr = f' marker-end="url(#{marker})"' if arrow else ''
        self.svg.append(
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" '
            f'stroke-width="{width}"{dash_attr}{marker_attr}/>'
        )

    def polyline(self, points, stroke='#334155', width=1.6, fill='none', dash=None, arrow=False, marker='arrow'):
        points = [(int(p[0]), int(p[1])) for p in points]
        self.draw.line(points, fill=stroke, width=max(1, int(round(width))), joint='curve')
        pts = ' '.join(f'{p[0]},{p[1]}' for p in points)
        dash_attr = f' stroke-dasharray="{dash}"' if dash else ''
        marker_attr = f' marker-end="url(#{marker})"' if arrow else ''
        self.svg.append(
            f'<polyline points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"{dash_attr}{marker_attr}/>'
        )

    def polygon(self, points, fill='#FFFFFF', stroke='#334155', width=1.5):
        points = [(int(p[0]), int(p[1])) for p in points]
        self.draw.polygon(points, fill=fill, outline=stroke, width=max(1, int(round(width))))
        pts = ' '.join(f'{p[0]},{p[1]}' for p in points)
        self.svg.append(f'<polygon points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')

    def text(self, x, y, value, size=15, color='#0F172A', bold=False, anchor='start',
             mono=False, italic=False, max_w=None):
        size = int(round(size))
        fnt = font(size, bold)
        while max_w and self.draw.textlength(value, font=fnt) > max_w and size > 8:
            size -= 1
            fnt = font(size, bold)
        f = font(size, bold)
        width = self.draw.textlength(value, font=f)
        if anchor == 'middle':
            px = x - width / 2
        elif anchor == 'end':
            px = x - width
        else:
            px = x
        self.draw.text((px, y), value, font=f, fill=color)
        family = 'DejaVu Sans Mono' if mono else 'DejaVu Sans'
        style = ' font-style="italic"' if italic else ''
        weight = ' font-weight="bold"' if bold else ''
        self.svg.append(
            f'<text x="{x}" y="{y + size * 0.86}" font-family="{family}" font-size="{size}" '
            f'fill="{color}" text-anchor="{ {"start":"start","middle":"middle","end":"end"}[anchor] }"{weight}{style}>{escape(value)}</text>'
        )

    def multiline(self, x, y, lines, size=14, color='#0F172A', bold=False, anchor='start',
                  leading=1.35, max_w=None, mono=False):
        cy = y
        for line in lines:
            self.text(x, cy, line, size, color, bold, anchor, mono=mono, max_w=max_w)
            cy += size * leading
        return cy

    def wrapped(self, x, y, w, value, size=13, color='#334155', bold=False, leading=1.4, anchor='start', mono=False):
        fnt = font(size, bold)
        words = value.split()
        lines, current = [], ''
        for word in words:
            trial = f'{current} {word}'.strip()
            if self.draw.textlength(trial, font=fnt) <= w or not current:
                current = trial
            else:
                lines.append(current)
                current = word
        if current:
            lines.append(current)
        cy = y
        for line in lines:
            self.text(x, cy, line, size, color, bold, anchor, mono=mono)
            cy += size * leading
        return cy

    def chip(self, x, y, w, h, label, fill='#E8F1FB', stroke='#1F6FEB', color='#1F6FEB', size=11.5, bold=True):
        self.rect(x, y, w, h, fill=fill, stroke=stroke, width=1.1, radius=h / 2)
        self.text(x + w / 2, y + (h - size) / 2 - 1.5, label, size, color, bold, 'middle')

    def save(self, svg_path, png_path, scale=2):
        self.svg.append('</svg>')
        os.makedirs(os.path.dirname(svg_path), exist_ok=True)
        with open(svg_path, 'w', encoding='utf-8') as fh:
            fh.write('\n'.join(self.svg))
        big = self.img.resize((self.width * scale, self.height * scale), Image.LANCZOS)
        big.save(png_path, dpi=(220 * scale, 220 * scale))
        return png_path


def escape(value):
    return (str(value).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;'))


# ---------------------------------------------------------------- palette
INK = '#0F172A'
MUTED = '#475569'
LIGHT = '#94A3B8'
BORDER = '#CBD5E1'
BLUE = '#1F6FEB'
BLUE_BG = '#E8F1FB'
TEAL = '#0F766E'
TEAL_BG = '#E6F4F1'
VIOLET = '#6D28D9'
VIOLET_BG = '#F1EBFB'
AMBER = '#B45309'
AMBER_BG = '#FEF3E2'
GREEN = '#15803D'
GREEN_BG = '#E8F5EC'
ROSE = '#BE123C'
ROSE_BG = '#FCE8ED'
SLATE_BG = '#F1F5F9'


def arrow_head(c, x1, y1, x2, y2, color='#334155', size=9):
    angle = math.atan2(y2 - y1, x2 - x1)
    left = (x2 - size * math.cos(angle - 0.4), y2 - size * math.sin(angle - 0.4))
    right = (x2 - size * math.cos(angle + 0.4), y2 - size * math.sin(angle + 0.4))
    c.polygon([(x2, y2), left, right], fill=color, stroke=color, width=0.6)


def connector(c, x1, y1, x2, y2, label=None, color='#334155', dash=None, size=11.5, label_offset=(0, -8),
              label_bg='#FFFFFF', mid=None):
    c.line(x1, y1, x2, y2, stroke=color, width=1.5, dash=dash)
    if mid is None:
        mid = ((x1 + x2) / 2, (y1 + y2) / 2)
    arrow_head(c, x1, y1, x2, y2, color)
    if label:
        fnt = font(size)
        tw = c.draw.textlength(label, font=fnt)
        lx = mid[0] - tw / 2 + label_offset[0]
        ly = mid[1] + label_offset[1]
        if label_bg:
            c.rect(lx - 4, ly - 2, tw + 8, size + 6, fill=label_bg, stroke='none')
        c.text(lx, ly, label, size, color)


def title_block(c, title, subtitle=None, x=40, y=26):
    c.rect(0, 0, c.width, 74, fill=SLATE_BG, stroke='none')
    c.rect(0, 74, c.width, 2.5, fill=BLUE, stroke='none')
    c.text(x, y, title, 22, INK, True)
    if subtitle:
        c.text(x, y + 30, subtitle, 12.5, MUTED)


def legend(c, x, y, items, size=11.5, gap=18):
    cx = x
    for label, color, kind in items:
        if kind == 'box':
            c.rect(cx, y, 14, 14, fill=color, stroke=BORDER, width=1)
        elif kind == 'dash':
            c.rect(cx, y, 16, 12, fill='#FFFFFF', stroke=color, width=1.4, dash='3,2')
        elif kind == 'line':
            c.line(cx, y + 7, cx + 18, y + 7, stroke=color, width=1.8)
        else:
            c.circle(cx + 7, y + 7, 7, fill=color, stroke=BORDER, width=1)
        c.text(cx + 22, y, label, size, MUTED)
        cx += 22 + c.draw.textlength(label, font=font(size)) + gap
