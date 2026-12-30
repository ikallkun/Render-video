#!/usr/bin/env python3
"""
HAIKAL Edition — Status bar Android/Termux asset builder.

Generates the status-bar SVG kit used by the "X" terminal stage
(x_termux_kb.html and every future HAIKAL Edition video).

All geometry is traced from the real phone recording
(`ss an termux /Screen_Recording_20261229_144322.mp4`, 720x1612, rows 0..56)
and scaled x1.5 to the 1080x1920 canvas (status bar = 1080x84, same 90:7 ratio).

Text is converted to pure vector paths (Liberation Sans Bold/Regular via
fontTools), so the SVGs render identically everywhere — no font file needed.
The phone's own font (Roboto/Google Sans) is not installed on the build device;
Liberation Sans was chosen because its letterforms and widths match the
recording within ~1 px at 720 scale.

Usage:  PYTHONPATH=/tmp/opencode/pylib python3 make_statusbar.py
"""
import math
import os

from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__))
FONT_PATHS = {
    'bold': '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
    'regular': '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
}

WHITE = '#ffffff'   # icons/text (recording peaks: 254..255)
DIM = '#4b4b4b'     # battery fill, idle 4G bars, data arrows (recording: ~75)
BG = '#000000'

S = 1.5                  # 720 reference px -> 1080 canvas px
BAR_CENTER_REF = 39.5    # vertical middle of the icon band in the 720 recording
BAR_CENTER_1080 = 42.0   # where the band is centred inside the 84 px status bar
DY = BAR_CENTER_1080 - BAR_CENTER_REF * S   # = -17.25

# Bold label text gets a hairline same-colour stroke: Liberation Sans Bold is
# ~8 % lighter than the phone's bold font at these small sizes.
TEXT_STROKE = 0.22
CLOCK_WEIGHT = 'regular'
CLOCK_STROKE = 0.55

_FONTS = {}
for _w, _p in FONT_PATHS.items():
    _f = TTFont(_p)
    _FONTS[_w] = {
        'gs': _f.getGlyphSet(), 'cmap': _f.getBestCmap(),
        'upem': _f['head'].unitsPerEm, 'cap': _f['OS/2'].sCapHeight / _f['head'].unitsPerEm,
    }


def n(v):
    s = f'{v:.2f}'.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def fsize(cap_px, weight='bold'):
    """Font size that gives a cap height of cap_px."""
    return cap_px / _FONTS[weight]['cap']


def text_group(text, size, x, baseline, target_w=None, anchor='start', fill=WHITE,
               weight='bold', stroke=None):
    """Return (svg_group, bbox) with all glyphs as pure vector paths.

    x/baseline set the anchor (left/middle/right) of the ink box on the baseline.
    target_w horizontally scales the whole string to an exact ink width.
    """
    F = _FONTS[weight]
    if stroke is None:
        stroke = TEXT_STROKE if weight == 'bold' else 0.0
    sc = size / F['upem']
    pen = SVGPathPen(F['gs'], ntos=lambda v: f'{v:.2f}')
    bpen = BoundsPen(F['gs'])
    cur = 0.0
    for ch in text:
        g = F['gs'][F['cmap'][ord(ch)]]
        g.draw(TransformPen(pen, (sc, 0, 0, -sc, cur, 0)))
        g.draw(TransformPen(bpen, (sc, 0, 0, -sc, cur, 0)))
        cur += g.width * sc
    xmin, ymin, xmax, ymax = bpen.bounds
    sx = (target_w / (xmax - xmin)) if target_w else 1.0
    if anchor == 'middle':
        dx = x - (xmin + xmax) / 2 * sx
    elif anchor == 'end':
        dx = x - xmax * sx
    else:
        dx = x - xmin * sx
    d = pen.getCommands()
    extra = (f' stroke="{fill}" stroke-width="{n(stroke)}" stroke-linejoin="round"'
             if stroke else '')
    grp = (f'<g fill="{fill}"{extra} transform="translate({n(dx)} {n(baseline)}) scale({sx:.4f} 1)">'
           f'<path d="{d}"/></g>')
    pad = stroke / 2
    bbox = (dx + xmin * sx - pad, dx + xmax * sx + pad,
            baseline + ymin - pad, baseline + ymax + pad)
    return grp, bbox


# ════════════════════════════ icon bodies (1080-scale units) ════════════════════════════
# Every icon SVG uses local coordinates = 1.5 x (720-recording pixels), with an
# origin chosen near the icon's top-left. PLACEMENT below records that origin.

def icon_droide(cx=14.4, cy=15.9, r_mid=10.45, sw=5.55, th0=42.0, th1=64.0,
                cut='M19.45 -0.6 L14.33 8.4 L31 8.4 L31 -0.6 Z',
                wing='M21.0 1.55 H28.15 V8.05 H17.3 Z',
                chev='M10.55 11.75 L16.3 15.85 L10.55 19.95', chev_w=2.6):
    """Droide notification icon: ring + top-right wing (speech-bubble tail) + inner '>'."""
    a0, a1 = math.radians(th0), math.radians(th1)
    sx0, sy0 = cx + r_mid * math.cos(a0), cy - r_mid * math.sin(a0)
    ex1, ey1 = cx + r_mid * math.cos(a1), cy - r_mid * math.sin(a1)
    w, h = 29, 30
    inner = f'''
  <defs>
    <mask id="droide-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="{w}" height="{h}">
      <rect x="0" y="0" width="{w}" height="{h}" fill="#fff"/>
      <path d="{cut}" fill="#000"/>
    </mask>
  </defs>
  <g mask="url(#droide-cut)">
    <path d="M{n(sx0)} {n(sy0)} A{n(r_mid)} {n(r_mid)} 0 1 1 {n(ex1)} {n(ey1)}" fill="none" stroke="{WHITE}" stroke-width="{n(sw)}" stroke-linecap="butt"/>
  </g>
  <path d="{wing}" fill="{WHITE}"/>
  <path d="{chev}" fill="none" stroke="{WHITE}" stroke-width="{n(chev_w)}" stroke-linecap="round" stroke-linejoin="round"/>'''
    return w, h, inner


def icon_screenrec():
    """Screen-recorder notification icon (video camera with lens hole). Archive only."""
    w, h = 27, 20
    inner = f'''
  <path fill-rule="evenodd" fill="{WHITE}" d="M4.4 0.5 H16.35 A3.8 3.8 0 0 1 20.15 4.3 V14.85 A3.8 3.8 0 0 1 16.35 18.65 H4.4 A3.8 3.8 0 0 1 0.6 14.85 V4.3 A3.8 3.8 0 0 1 4.4 0.5 Z M10.25 6.95 A2.75 2.75 0 1 0 10.25 12.45 A2.75 2.75 0 1 0 10.25 6.95 Z"/>
  <path d="M20.4 5.8 L25.65 3.6 Q26.4 3.3 26.4 4.1 V16.3 Q26.4 17.1 25.65 16.8 L20.4 14.65 Z" fill="{WHITE}"/>'''
    return w, h, inner


def icon_termux():
    """Termux notification icon: '>' + underscore. Archive only."""
    w, h = 29, 25
    inner = f'''
  <path d="M2.35 1.15 L10.3 11.85 L2.35 21.3" fill="none" stroke="{WHITE}" stroke-width="3.3" stroke-linecap="butt" stroke-linejoin="round"/>
  <rect x="14.9" y="19.6" width="12.4" height="2.7" rx="0.6" fill="{WHITE}"/>'''
    return w, h, inner


def icon_arrows():
    """Tiny data-activity arrows (up + down), dim grey. Local origin = ref (553.6, 28.2)."""
    w, h = 18, 35
    inner = f'''
  <path d="M3.6 24.4 H6.6 V33.3 H3.6 Z M6.6 20.6 V25.72 H0.55 Z" fill="{DIM}"/>
  <path d="M11.1 20.7 H14.1 V33.3 H11.1 Z M12.6 27.15 H16.5 L12.6 31.7 Z" fill="{DIM}"/>'''
    return w, h, inner


def _bar(cx, top, bottom, col, w=4.8, rx=0.9):
    return (f'<rect x="{n(cx - w / 2)}" y="{n(top)}" width="{w}" height="{n(bottom - top)}" '
            f'rx="{rx}" fill="{col}"/>')


def icon_4g_data():
    """4G + activity arrows + 3 lit signal bars (active data SIM). Origin = ref (553.6, 28.2)."""
    w, h = 57, 35
    g4, _ = text_group('4G', fsize(15.675), 1.05, 17.35, target_w=23.25)
    ar = ''.join(icon_arrows()[2].split('\n'))
    bars = ''.join(_bar(cxp, top, 33.6, WHITE) for cxp, top in ((26.1, 25.2), (35.1, 17.55), (44.1, 9.9), (53.1, 1.15)))
    inner = f'''
  {g4}
  {ar}
  {bars}'''
    return w, h, inner


def icon_4g_signal():
    """4G + 4 signal bars (first 2 lit white, last 2 idle grey). Origin = ref (598.6, 28.2)."""
    w, h = 57, 35
    g4, _ = text_group('4G', fsize(15.675), 1.05, 17.35, target_w=23.25)
    spec = ((27.3, 24.9, WHITE), (36.15, 17.4, WHITE), (44.7, 9.9, DIM), (53.25, 1.5, DIM))
    bars = ''.join(_bar(cxp, top, 33.6, col) for cxp, top, col in spec)
    inner = f'''
  {g4}
  {bars}'''
    return w, h, inner


BATTERY_PCT = 87


def icon_battery(pct=BATTERY_PCT):
    """Battery outline + nub + 'pct'% fill + number. Origin = ref (641.4, 28.1)."""
    w, h = 71, 35
    h = max(h, 35)
    # inner track: x 5.7 .. 58.5 (52.8 wide); fill = pct% of it (87 % -> 45.94)
    fill_w = round(52.8 * max(0, min(100, pct)) / 100, 2)
    label = str(pct)
    # reference '87' ink box: 25.2 x 18.1, centre x = 31.85 local
    cap = 18.0 if len(label) == 2 else 15.5
    tw = 25.0 if len(label) == 2 else 27.5
    g, _ = text_group(label, fsize(cap), 31.85, 25.7, target_w=tw, anchor='middle', stroke=0.0)
    inner = f'''
  <rect x="2.5" y="2.8" width="59.6" height="29.6" rx="5.0" fill="none" stroke="{WHITE}" stroke-width="2.9"/>
  <rect x="5.7" y="6.2" width="{n(fill_w)}" height="22.8" rx="2.4" fill="{DIM}"/>
  <rect x="65.4" y="10.2" width="3.6" height="15.2" rx="1.6" fill="{WHITE}"/>
  {g}'''
    return w, h, inner


def icon_data_speed():
    """'0,00' / 'B/S' network speed. Origin = ref (483.5, 25.9)."""
    w, h = 45, 36
    g1, _ = text_group('0,00', fsize(15.9), 2.81, 18.03, target_w=41.25)
    g2, _ = text_group('B/S', fsize(11.9), 23.42, 34.95, target_w=23.85, anchor='middle')
    return w, h, f'\n  {g1}\n  {g2}'


def icon_volte():
    """'Vo' / 'LTE'. Origin = ref (523.9, 28.0)."""
    w, h = 32, 35
    g1, _ = text_group('Vo', fsize(14.55), 1.2, 16.05, target_w=24.0)
    g2, _ = text_group('LTE', fsize(14.25), 3.45, 34.05, target_w=27.75)
    return w, h, f'\n  {g1}\n  {g2}'


def icon_clock(label='14.43'):
    """Clock '14.43' (pure paths). viewBox 88x31, origin = ref (32.4, 0)."""
    cap = 24.5
    g, _ = text_group(label, fsize(cap, CLOCK_WEIGHT), 2.0, 2.0 + cap, target_w=82.2,
                      weight=CLOCK_WEIGHT, stroke=CLOCK_STROKE)
    return 87, 31, f'\n  {g}'


ICONS = {
    'ic_notif_droide': (icon_droide, 'Ikon notifikasi Droide (dipakai di header final)'),
    'ic_notif_screenrecorder': (icon_screenrec, 'Ikon notifikasi perekam layar (arsip; tidak dipakai di header final)'),
    'ic_notif_termux': (icon_termux, 'Ikon notifikasi Termux >_ (arsip; tidak dipakai di header final)'),
    'ic_activity_arrows': (icon_arrows, 'Panah aktivitas data ↑↓ (abu #4b4b4b)'),
    'ic_4g_data': (icon_4g_data, '4G + panah data + 3 bar sinyal (SIM data aktif)'),
    'ic_4g_signal': (icon_4g_signal, '4G + 4 bar sinyal (2 bar putih, 2 bar abu #4b4b4b)'),
    'ic_battery': (icon_battery, 'Baterai outline + isi 87% + angka 87'),
    'ic_data_speed': (icon_data_speed, 'Kecepatan data 0,00 B/S'),
    'ic_volte': (icon_volte, 'VoLTE (Vo / LTE)'),
    'ic_clock_14_43': (icon_clock, 'Jam 14.43 (path murni)'),
}


def wrap_svg(w, h, inner, title=''):
    t = f'<title>{title}</title>\n  ' if title else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">\n'
            f'  {t}{inner.lstrip()}\n</svg>\n')


# ════════════════════════════ status bar composition ════════════════════════════

# (icon key, ref origin x, ref origin y) — the SVG local (0,0) in 720-recording coords
PLACEMENT = [
    ('ic_notif_screenrecorder', 106.4, 33.6),
    ('ic_notif_droide', 138.3, 30.0),
    ('ic_notif_termux', 171.1, 32.2),
    ('ic_data_speed', 483.5, 25.9),
    ('ic_volte', 523.9, 28.0),
    ('ic_4g_data', 553.6, 28.2),
    ('ic_4g_signal', 598.6, 28.2),
    ('ic_battery', 641.4, 28.1),
]


# final header: notification icons are laid out from the first slot right after the clock
NOTIF_SLOT_X = 106.4      # ref x where the first notification icon starts (as in the recording)
NOTIF_SLOT_PITCH = 32.0   # ref px between notification slots


def compose_statusbar(notif_icons, centered, clock='14.43', bg=BG, battery_pct=BATTERY_PCT,
                      layout='final'):
    """1080x84 status bar.

    centered=True  shifts the icon band to the middle of the 84 px bar (use for the video header).
    layout='final' places the requested notification icons back-to-back from the first slot after
                   the clock (real phone behaviour: no empty gap where a removed icon used to be).
    layout='recording' keeps every icon at the exact position it has in the recording
                   (used only for statusbar_recording_ref.svg and pixel verification).
    """
    dy = DY if centered else 0.0
    parts = []
    if bg:
        parts.append(f'  <rect x="0" y="0" width="1080" height="84" fill="{bg}"/>')
    sc, _ = text_group(clock, fsize(24.5, CLOCK_WEIGHT), 51.4, 48.6 * S + dy, target_w=82.2,
                       weight=CLOCK_WEIGHT, stroke=CLOCK_STROKE)
    parts.append(f'  <!-- clock {clock} -->\n  {sc}')
    slot = 0
    for key, rx, ry in PLACEMENT:
        if key.startswith('ic_notif_'):
            if key not in notif_icons:
                continue
            if layout == 'final':
                rx = NOTIF_SLOT_X + slot * NOTIF_SLOT_PITCH
            slot += 1
        fn = ICONS[key][0]
        w, h, inner = fn(battery_pct) if key == 'ic_battery' else fn()
        parts.append(f'  <!-- {key} -->\n  <g transform="translate({n(rx * S)} {n(ry * S + dy)})">{inner}\n  </g>')
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 84" width="1080" height="84">\n'
            + '\n'.join(parts) + '\n</svg>\n')


def main():
    os.makedirs(HERE, exist_ok=True)
    for name, (fn, _desc) in ICONS.items():
        w, h, inner = fn()
        with open(os.path.join(HERE, name + '.svg'), 'w', encoding='utf-8') as f:
            f.write(wrap_svg(w, h, inner, name))
    # deliverable: left side after clock = Droide only, band centred in the 84px status bar
    with open(os.path.join(HERE, 'statusbar.svg'), 'w', encoding='utf-8') as f:
        f.write(compose_statusbar({'ic_notif_droide'}, centered=True))
    # archive / verification: all 3 icons exactly where the recording has them (1.5x)
    with open(os.path.join(HERE, 'statusbar_recording_ref.svg'), 'w', encoding='utf-8') as f:
        f.write(compose_statusbar({'ic_notif_screenrecorder', 'ic_notif_droide', 'ic_notif_termux'},
                                  centered=False, layout='recording'))
    print('built:', ', '.join(sorted(n for n in os.listdir(HERE) if n.endswith('.svg'))))


if __name__ == '__main__':
    main()
