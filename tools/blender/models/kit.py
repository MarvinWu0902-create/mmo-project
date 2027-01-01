"""城鎮建築組件。每個函式的原點在立面底部中央，正面朝 +Z；以 m.at() 擺放。"""
import math

import numpy as np

from forge.mesh import frame, mix, rot
from models.tavern import AMBER, DARK, IRON, LEAF, MOSS, PLASTER, ROOF, ROOT, STONE, TEAL, WOOD, lantern
from models.tavern import roof as tile_roof

KIT = {}
GLASS = '#ffd79a'


def part(f):
    KIT[f.__name__] = f
    return f


def quad_wall(m, w, h, holes, color, t=.2, z=0.):
    """有開口的牆：holes 為 (x0, x1, y0, y1)。"""
    xs = sorted({-w / 2, w / 2, *[v for q in holes for v in q[:2]]})
    ys = sorted({0, h, *[v for q in holes for v in q[2:]]})
    # 切細一點，烘焙的陰影才會平順
    fine = lambda v, d: [v[0]] + [a + (b - a) * (k + 1) / n for a, b in zip(v, v[1:]) for n in [max(1, round((b - a) / d))] for k in range(n)]
    xs, ys = fine(xs, .55), fine(ys, .65)
    for i in range(len(xs) - 1):
        run = None
        for j in range(len(ys) - 1):
            cx, cy = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
            solid = not any(a < cx < b and c < cy < d for a, b, c, d in holes)
            if solid:
                run = (ys[j] if run is None else run[0], ys[j + 1])
            if run:
                m.box(((xs[i] + xs[i + 1]) / 2, sum(run) / 2, z), (xs[i + 1] - xs[i], run[1] - run[0], t), color, bevel=0, jitter=0)
                run = None


@part
def wall_panel(m, w, h, holes=(), color=PLASTER):
    quad_wall(m, w, h, holes, color)


@part
def stone_wall(m, w, h, holes=(), color=STONE, t=.32):
    y = 0
    while y < h - .05:
        rh = min(m.r.uniform(.24, .36), h - y)
        x = -w / 2
        while x < w / 2 - .05:
            rw = min(m.r.uniform(.35, .75), w / 2 - x)
            if not any(a - .05 < x + rw / 2 < b + .05 and c - .05 < y + rh / 2 < d + .05 for a, b, c, d in holes):
                m.rock((x + rw / 2, y + rh / 2, 0), (rw * .97, rh * .97, t), mix(color, m.r.choice(['#6f6470', '#b8a488', '#8a8f80']), .28), jitter=.07, bevel=.018)
            x += rw
        y += rh


@part
def stone_foot(m, w, d=.34, h=.34):
    x = -w / 2
    while x < w / 2 - .05:
        rw = min(m.r.uniform(.35, .7), w / 2 - x)
        m.rock((x + rw / 2, h / 2 - .04, 0), (rw * .97, h + .08, d), mix(STONE, m.r.choice(['#6f6470', '#b8a488', '#8a8f80']), .3), jitter=.07)
        x += rw


@part
def post(m, h, w=.2):
    m.beam((0, 0, 0), (m.r.uniform(-.02, .02), h, 0), w, w * .9, WOOD)


@part
def sill_beam(m, w, h=.2):
    m.beam((-w / 2, 0, 0), (w / 2, m.r.uniform(-.015, .015), 0), .2, h, DARK)


@part
def jetty(m, w, out=.45, n=9):
    for x in np.linspace(-w / 2 + .1, w / 2 - .1, n):
        m.beam((x, 0, -.6), (x, 0, out + .14), .14, .17, WOOD)


@part
def brace(m, w, h, flip=1):
    m.beam((-w / 2 * flip, 0, 0), (w / 2 * flip, h, 0), .14, .12, WOOD)


@part
def frame_grid(m, w, h, xs, rails=()):
    """木骨架：直柱加橫檔。"""
    for x in xs:
        m.beam((x, 0, .09), (x, h, .09), .18, .12, WOOD)
    for y in rails:
        m.beam((-w / 2, y, .1), (w / 2, y, .1), .15, .12, WOOD)


@part
def window_square(m, w=.95, h=1.05, t=.2):
    """真正的窗洞：外框、窗櫺與玻璃。"""
    m.box((0, 0, 0), (w, h, .018), GLASS, bevel=0, tag='glass', jitter=0)
    for x in (-w / 2, w / 2):
        m.box((x, 0, 0), (.1, h + .16, t + .1), DARK, bevel=.01)
    m.box((0, h / 2 + .04, 0), (w + .3, .12, t + .14), DARK, bevel=.01)
    m.box((0, -h / 2 - .05, .03), (w + .34, .09, t + .24), WOOD, bevel=.01)
    m.box((0, 0, 0), (.045, h, .05), DARK, bevel=.006)
    for y in (-h / 6, h / 6):
        m.box((0, y, 0), (w, .035, .045), DARK, bevel=.005)


@part
def window_round(m, r=.34):
    m.lathe([(.001, -.01), (r, -.01), (r, .01), (.001, .01)], GLASS, R=rot('x', 90), n=14, tag='glass', smooth=False, jitter=0)
    m.lathe([(r, -.13), (r + .1, -.1), (r + .1, .1), (r, .13)], DARK, R=rot('x', 90), n=14, smooth=False, close=(False, False))
    for a in (0, 90):
        m.box((0, 0, 0), (r * 2, .035, .05), DARK, R=rot('z', a), bevel=.005)


@part
def window_diamond(m, w=.9, h=1.1, t=.2):
    m.box((0, 0, 0), (w, h, .016), GLASS, bevel=0, tag='glass', jitter=0)
    for s in (-1, 1):
        m.box((s * w / 2, 0, 0), (.1, h + .16, t + .1), DARK, bevel=.01)
        m.box((0, s * (h / 2 + .03), 0), (w + .26, .1, t + .16), DARK, bevel=.01)
        for k in range(-2, 3):
            L = h * .96 - abs(k) * .2
            m.box((k * w / 5, 0, .012), (.018, L, .02), DARK, R=rot('z', s * 38), bevel=0)


@part
def bay_window(m, w=1.5, h=1.3):
    for yaw, x, z, ww in ((0, 0, .5, w * .62), (-52, w * .44, .27, .58), (52, -w * .44, .27, .58)):
        with m.at((x, 0, z), -yaw):
            window_square(m, ww, h, .1)
    m.box((0, -h / 2 - .16, .24), (w + .1, .14, .72), WOOD)
    m.box((0, h / 2 + .14, .24), (w + .2, .16, .78), ROOF, taper=.8)
    for s in (-1, 1):
        m.beam((s * w * .38, -h / 2 - .62, .02), (s * w * .38, -h / 2 - .2, .45), .1, .1, DARK)


@part
def shutters(m, w=.95, h=1.05, color=TEAL, open_=18):
    for s in (-1, 1):
        R = rot('y', s * m.r.uniform(open_ - 8, open_ + 8))
        o = np.array([s * (w / 2 + .26), 0, .15])
        for k in (-1, 0, 1):
            m.box(o + R @ np.array([k * .135, 0, 0]), (.13, h + .06, .04), color, R=R, bevel=.008, jitter=.08)
        for y in (-h * .3, h * .3):
            m.box(o + R @ np.array([0, y, .03]), (.38, .07, .03), mix(color, '#102a30', .35), R=R, bevel=.006)


@part
def flower_box(m, w=1.1, blooms=('#e0623a', '#f3d8a0', '#d98aa0')):
    m.box((0, -.1, .14), (w, .2, .24), WOOD)
    for i in range(int(w * 16)):
        p = (m.r.uniform(-w / 2, w / 2), m.r.uniform(0, .17), .14 + m.r.uniform(-.1, .13))
        m.ball(p, m.r.uniform(.04, .07), m.r.choice([LEAF, LEAF, MOSS, *blooms]), n=6, m=4)


@part
def arch_stones(m, w=1.3, h=2.2, t=.34):
    r = w / 2 + .08
    for k in range(9):
        a = math.pi * (k + .5) / 9
        m.rock((math.cos(a) * r, h - w / 2 + math.sin(a) * r, 0), (.25, .24, t), mix(STONE, '#d8c3a0', .3), R=rot('z', math.degrees(a) - 90), jitter=.07)
    for s in (-1, 1):
        for k in range(4):
            m.rock((s * r, .2 + k * .4, 0), (.27, .39, t), mix(STONE, '#d8c3a0', .25), jitter=.07)


@part
def door_closed(m, w=1.05, h=2.1, color='#7a4a3a'):
    for k in range(5):
        m.box(((k - 2) * w / 5, h / 2, .02), (w / 5 - .01, h, .07), color, jitter=.1, bevel=.008)
    for y in (.4, h - .45):
        m.box((0, y, .065), (w * .9, .08, .025), IRON, bevel=.006)
    m.ball((w * .36, h * .48, .09), .035, '#c79a50', n=8, m=5)
    for s in (-1, 1):
        m.beam((s * (w / 2 + .07), 0, .03), (s * (w / 2 + .07), h + .08, .03), .14, .2, DARK)
    m.beam((-w / 2 - .16, h + .08, .03), (w / 2 + .16, h + .08, .03), .22, .16, DARK)


@part
def door_double(m, w=1.9, h=2.3, color='#5f6f58'):
    for s in (-1, 1):
        for k in range(4):
            m.box((s * (.03 + (k + .5) * w / 8), h / 2, .02), (w / 8 - .012, h, .07), color, jitter=.1, bevel=.008)
        m.beam((s * .1, .25, .07), (s * w * .46, h - .3, .07), .1, .03, mix(color, '#2a2024', .3), bevel=.006)
        m.ball((s * .12, h * .46, .1), .035, '#c79a50', n=8, m=5)
        m.beam((s * (w / 2 + .09), 0, .03), (s * (w / 2 + .09), h + .1, .03), .17, .22, DARK)
    m.beam((-w / 2 - .2, h + .1, .03), (w / 2 + .2, h + .1, .03), .24, .2, DARK)


@part
def steps(m, w=1.7, n=2, rise=.17, run=.32):
    for k in range(n):
        m.rock((0, rise * (k + .5), (n - k - .5) * run), (w + (n - k) * .14, rise, run + .06), mix(STONE, '#d8c3a0', .2), bevel=.025)


@part
def awning(m, w=2.6, d=1.3, colors=('#c9563c', '#f0dfb8')):
    n = 9
    for k in range(n):
        x0, x1 = -w / 2 + k * w / n, -w / 2 + (k + 1) * w / n
        v = [(x0, 0, 0), (x1, 0, 0), (x1, -.42, d), (x0, -.42, d), (x1, -.62, d + .01), ((x0 + x1) / 2, -.69, d + .01), (x0, -.62, d + .01)]
        v += [(x, y - .025, z) for x, y, z in v]
        m.sway = lambda q, y=m.tf[-1][1][1]: .12 * max(0, y - .3 - q[1])
        m.add(v, [(0, 3, 2, 1), (7, 8, 9, 10), (3, 6, 5, 4, 2), (10, 9, 11, 12, 13)], colors[k % 2])
        m.sway = None
    for s in (-1, 1):
        m.beam((s * w * .47, -.95, .04), (s * w * .47, -.4, d * .9), .05, .05, IRON, bevel=.005)


@part
def sign_hang(m, icon, color='#c79a50'):
    """垂掛招牌，會隨風擺動。icon：杯、砧、麥、線。"""
    m.beam((0, .1, 0), (0, .14, 1.0), .07, .07, IRON, bevel=.008)
    m.tube([(0, -.25, .03), (0, -.1, .3), (0, .1, .55)], .02, IRON, n=6)
    top = m.tf[-1][1][1] + .1
    m.sway = lambda q: .3 * max(0, top - q[1])
    for z in (.45, .85):
        m.beam((0, .1, z), (0, -.12, z), .016, .016, IRON, bevel=0)
    m.box((0, -.42, .65), (.07, .6, .68), WOOD, bevel=.03)
    for s in (-1, 1):
        o = np.array([s * .045, -.42, .65])
        if icon == '麥':
            for k in range(7):
                m.ball(o + [0, -.15 + k * .055, (.05 if k % 2 else -.05) * (k < 6)], (.015, .04, .03), color, n=6, m=4)
            m.box(o + [0, -.08, 0], (.014, .34, .02), color, bevel=0)
        elif icon == '砧':
            m.box(o + [0, .06, 0], (.016, .1, .34), color, bevel=.004)
            m.box(o + [0, -.04, 0], (.016, .12, .14), color, bevel=.004)
            m.box(o + [0, -.14, 0], (.016, .08, .26), color, bevel=.004)
        elif icon == '草':
            for k in range(5):
                a = (k - 2) * .5
                m.ball(o + [0, -.02 + .1 * math.cos(a), .15 * math.sin(a)], (.014, .1, .04), color, n=6, m=4, R=rot('x', math.degrees(a)))
            m.box(o + [0, -.14, 0], (.014, .2, .02), color, bevel=0)
        elif icon == '書':
            for q in (-1, 1):
                m.box(o + [0, 0, q * .09], (.016, .24, .16), color, bevel=.004, R=rot('x', q * 8))
        elif icon == '線':
            m.lathe([(.001, -.008), (.14, -.008), (.14, .008), (.001, .008)], color, c=o, R=rot('z', 90), n=14, smooth=False)
            m.beam(o + [s * .01, -.2, -.2], o + [s * .01, .2, .2], .014, .02, '#f0e2c0', bevel=0)
        else:
            m.box(o + [0, -.02, 0], (.016, .3, .24), color, bevel=.004)
            m.tube([o + [0, .08, .12], o + [0, .06, .21], o + [0, -.08, .21], o + [0, -.1, .12]], .016, color, n=6)
    m.sway = None


@part
def wall_lamp(m):
    m.beam((0, .3, 0), (0, .3, .3), .04, .04, IRON, bevel=0)
    lantern(m, (0, .05, .28), 1.15)
    m.spot('lamp', (0, .05, .28))


@part
def lamp_post(m, h=2.7):
    m.lathe([(.17, 0), (.15, .12), (.07, .2), (.055, h)], IRON, n=8, smooth=False)
    m.tube([(0, h - .05, 0), (0, h + .22, .12), (0, h + .24, .36), (0, h + .16, .44)], .03, IRON, n=6)
    lantern(m, (0, h - .1, .44), 1.5)
    m.spot('lamp', (0, h - .1, .44), tall=True)
    m.solid((0, 1.2, 0), (.26, 2.4, .26))


@part
def balcony(m, w=2.0, d=.8):
    m.box((0, -.06, d / 2), (w, .1, d), WOOD)
    for s in (-1, 1):
        m.beam((s * w * .4, -.7, 0), (s * w * .4, -.1, d * .8), .1, .1, DARK)
    with m.at((0, 0, d - .05)):
        railing(m, w)
    for s in (-1, 1):
        with m.at((s * (w / 2 - .05), 0, d / 2), 90):
            railing(m, d)


@part
def railing(m, w, h=.92):
    n = max(2, int(w / .22))
    for x in np.linspace(-w / 2 + .05, w / 2 - .05, n):
        m.lathe([(.022, 0), (.034, h * .3), (.02, h * .5), (.034, h * .72), (.022, h)], WOOD, c=(x, 0, 0), n=6, smooth=False)
    m.beam((-w / 2, h + .03, 0), (w / 2, h + .03, 0), .09, .07, DARK)
    m.beam((-w / 2, .05, 0), (w / 2, .05, 0), .07, .06, DARK)


@part
def gable(m, d, h, color=PLASTER):
    """山牆，寬 d、高 h，正面朝 +Z。"""
    m.add([(-d / 2, 0, -.08), (d / 2, 0, -.08), (0, h, -.08), (-d / 2, 0, .08), (d / 2, 0, .08), (0, h, .08)], [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], color, jitter=.012)
    m.beam((0, .05, .12), (0, h - .15, .12), .17, .12, WOOD)
    for s in (-1, 1):
        m.beam((s * d * .3, .05, .12), (s * .1, h * .52, .12), .13, .11, WOOD)
        m.beam((s * d / 2, .0, .13), (0, h, .13), .2, .1, DARK)


@part
def chimney_stone(m, h=3.0, s=.85):
    y = 0
    while y < h:
        m.rock((0, y + .2, 0), (s, .41, s * .95), mix(STONE, m.r.choice(['#6f6470', '#b8a488']), .35), bevel=.03, jitter=.09)
        y += .4
    m.rock((0, y + .06, 0), (s * 1.2, .14, s * 1.15), STONE)
    for q in (-1, 1):
        m.lathe([(.13, 0), (.15, .1), (.11, .38), (.13, .42)], '#b0603f', c=(q * s * .24, y + .13, 0), n=9)
    m.spot('smoke', (0, y + .6, 0))


@part
def chimney_pipe(m, h=1.2):
    m.lathe([(.09, 0), (.09, h)], IRON, n=8)
    m.lathe([(.17, h + .05), (.13, h + .16), (.01, h + .26)], IRON, n=8, smooth=False)
    m.spot('smoke', (0, h + .25, 0))


@part
def gutter(m, h=3.2):
    m.tube([(0, h, 0), (0, h - .2, -.05), (0, .3, -.05), (0, .08, .1)], .045, mix(IRON, TEAL, .35), n=7)
    for y in (h * .25, h * .7):
        m.box((0, y, -.07), (.16, .05, .1), IRON, bevel=.006)


@part
def vane(m):
    m.beam((0, 0, 0), (0, .9, 0), .03, .03, IRON, bevel=0)
    m.beam((-.4, .7, 0), (.34, .7, 0), .03, .03, IRON, bevel=0)
    m.add([(.34, .6, 0), (.34, .8, 0), (.52, .7, 0), (.34, .6, .02), (.34, .8, .02), (.52, .7, .02)], [(0, 1, 2), (5, 4, 3)], '#c79a50')
    m.add([(-.4, .7, 0), (-.56, .84, 0), (-.5, .7, 0), (-.56, .56, 0), (-.4, .7, .02), (-.56, .84, .02), (-.5, .7, .02), (-.56, .56, .02)], [(0, 1, 2, 3), (7, 6, 5, 4)], '#c79a50')


@part
def dormer(m, w=1.1):
    m.box((0, .5, -.5), (w, 1.0, 1.2), PLASTER, bevel=0)
    with m.at((0, .55, .12)):
        window_square(m, w * .58, .62, .08)
    for s in (-1, 1):
        for i in range(4):
            for j in range(4):
                v0, v1 = i / 4, min((i + 1.4) / 4, 1)
                n = np.array([s * .67, .74, 0])
                p = np.array([s * (w * .74) * (1 - v0), .9 + .7 * v0, .32 - j * .42])
                q = np.array([s * (w * .74) * (1 - v1), .9 + .7 * v1, .32 - j * .42])
                a = np.array([0, 0, .2])
                V = [p + a + n * .05, p - a + n * .05, q - a, q + a]
                V += [x + n * .035 for x in V]
                m.add(V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mix(ROOF, '#1f4a58', m.r.uniform(0, .35)), jitter=.07)
        m.beam((s * w * .76, .86, .46), (0, 1.62, .46), .12, .09, WOOD)
    with m.at((0, .98, .1)):
        m.add([(-w / 2, 0, 0), (w / 2, 0, 0), (0, .52, 0), (-w / 2, 0, -.5), (w / 2, 0, -.5), (0, .52, -.5)], [(0, 1, 2), (5, 4, 3)], PLASTER)


@part
def roof_tiles(m, w, d, rise, rows=10, cols=18, color=None):
    """沿 X 方向的屋脊；w 長、d 深。"""
    import models.tavern as tv
    keep = tv.ROOF
    tv.ROOF = color or keep
    tile_roof(m, -w / 2, w / 2, 0, d / 2, 0, rise, rows, cols)
    tv.ROOF = keep


@part
def town_wall(m, w, h=5.2):
    stone_wall(m, w, h, t=.8)
    for x in np.arange(-w / 2 + .5, w / 2, 1.3):
        m.rock((x, h + .32, 0), (.7, .7, .7), STONE, bevel=.03)


@part
def gate_arch(m, w=3.2, h=3.9):
    for s in (-1, 1):
        with m.at((s * (w / 2 + .55), 0, 0)):
            stone_wall(m, 1.1, h + 1.1, t=1.2)
    r = w / 2 + .05
    for k in range(13):
        a = math.pi * (k + .5) / 13
        m.rock((math.cos(a) * r, h - w / 2 + math.sin(a) * r, 0), (.44, .5, 1.25), mix(STONE, '#d8c3a0', .25), R=rot('z', math.degrees(a) - 90), jitter=.06)
    with m.at((0, h + .35, 0)):
        stone_wall(m, w + .2, 1.0, t=1.1)
    for x in np.linspace(-w / 2 + .15, w / 2 - .15, 8):
        m.beam((x, 0, -.1), (x, h, -.1), .09, .09, IRON, bevel=.008)
    for y in np.arange(.3, h, .55):
        m.beam((-w / 2, y, -.1), (w / 2, y, -.1), .07, .07, IRON, bevel=.008)


@part
def buttress(m, h=2.6):
    m.rock((0, h * .25, .35), (.7, h * .5, .8), STONE)
    m.rock((0, h * .68, .22), (.6, h * .4, .5), mix(STONE, '#b8a488', .3))


@part
def well(m, r=.75):
    for row in range(3):
        for k in range(11):
            a = (k + row * .5) / 11 * math.tau
            m.rock((math.cos(a) * r, .14 + row * .25, math.sin(a) * r), (.25, .25, .44), mix(STONE, m.r.choice(['#6f6470', '#b8a488']), .3), R=rot('y', -math.degrees(a)), jitter=.08)
    m.lathe([(.001, .3), (r - .1, .3)], '#3f7f88', n=14, smooth=False)
    for s in (-1, 1):
        m.beam((s * (r + .02), 0, 0), (s * (r - .04), 2.15, 0), .14, .14, WOOD)
    m.beam((-r - .1, 1.55, 0), (r + .1, 1.55, 0), .1, .1, DARK, roll=45)
    for s in (-1, 1):
        v = [(-r - .3, 2.05, s * .75), (r + .3, 2.05, s * .75), (r + .25, 2.65, 0), (-r - .25, 2.65, 0)]
        v += [(x, y + .05, z) for x, y, z in v]
        m.add(v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], ROOF)
    m.solid((0, .5, 0), (r * 2 + .1, 1, r * 2 + .1))


@part
def cellar_hatch(m):
    for s in (-1, 1):
        for k in range(4):
            m.box((s * (.06 + .14 * k + .06), .2, 0), (.13, .05, 1.2), mix(WOOD, '#d2a56c', .2), R=rot('x', 12), bevel=.008, jitter=.1)
        m.tube([(s * .14, .25, .2), (s * .14, .3, .25), (s * .14, .24, .32)], .012, IRON, n=5)
    m.box((0, .06, 0), (1.3, .2, 1.3), STONE, bevel=.02)
    m.solid((0, .15, 0), (1.3, .3, 1.3))


@part
def root_arch(m, pts, r0=.5, r1=.3):
    """拱過街道的樹根。"""
    t = np.linspace(0, len(pts) - 1, 34)
    pts = np.array(pts, float)
    fine = np.stack([np.interp(t, range(len(pts)), pts[:, k]) for k in range(3)], 1)
    for _ in range(6):
        fine[1:-1] = (fine[:-2] + 2 * fine[1:-1] + fine[2:]) / 4
    rad = np.interp(t, [0, len(pts) / 2, len(pts) - 1], [r0, r1, r0]) * (1 + .1 * np.sin(t * 3))
    m.tube(fine, rad, ROOT, n=12, jitter=0)
    for k in range(4):
        q = []
        for i, p in enumerate(fine):
            u, v, _ = frame(fine[min(i + 1, 33)] - fine[max(i - 1, 0)])
            a = k * 1.57 + i * .16
            q.append(p + (u * math.cos(a) + v * math.sin(a)) * rad[i] * .85)
        m.tube(q, rad * .36, mix(ROOT, '#5b3c36', .3 * (k % 2) + .05), n=6)
    for i in range(3, 31):
        for _ in range(2):
            a = m.r.uniform(-.8, .8)
            m.ball(fine[i] + np.array([a * .4, .95, m.r.uniform(-.3, .3)]) * rad[i], (m.r.uniform(.12, .26), .07, m.r.uniform(.12, .22)), mix(MOSS, LEAF, m.r.random()), n=7, m=4)
        if i % 3 == 0:
            o = fine[i] - [0, rad[i] * .8, 0]
            L = m.r.uniform(.5, 1.5)
            top = m.tf[-1][1][1] + o[1]
            m.sway = lambda q, y=top: .25 * max(0, y - q[1])
            m.tube([o, o + [m.r.uniform(-.06, .06), -L * .5, 0], o + [m.r.uniform(-.1, .1), -L, .03]], [.03, .018, .004], ROOT, n=5)
            m.sway = None


@part
def ivy(m, w, h, n=120, lean=1.4):
    for _ in range(n):
        y = m.r.random() ** lean * h
        x = m.r.uniform(-w / 2, w / 2) * (1 - .4 * y / h)
        q = rot('z', m.r.uniform(0, 360)) @ rot('x', m.r.uniform(-25, 25))
        lv = np.array([(0, 0, 0), (.1, .03, .01), (.06, .12, .03), (0, .24, .03), (-.06, .12, .03), (-.1, .03, .01)]) * m.r.uniform(.7, 1.1) @ q.T + [x, y, m.r.uniform(.02, .1)]
        m.sway = lambda _: .035
        m.add(np.concatenate([lv, lv - [0, 0, .01]]), [(0, 1, 2, 3, 4, 5), (11, 10, 9, 8, 7, 6)], mix(LEAF, '#3e6b4a', m.r.uniform(0, .7)), jitter=.1)
        m.sway = None


@part
def paving(m, x0, x1, z0, z1, skip=lambda x, z: False, size=(.3, .55), tone='#c8ad84'):
    """不規則石板路。"""
    z = z0
    while z < z1:
        d = m.r.uniform(*size) * .8
        x = x0 + m.r.uniform(-.2, 0)
        while x < x1:
            w = m.r.uniform(*size)
            if not skip(x + w / 2, z + d / 2) and m.r.random() > .035:
                m.rock((x + w / 2, m.r.uniform(-.012, .006), z + d / 2), (w * .94, .07, d * .93), mix(STONE, m.r.choice([tone, '#7c7078', '#b59a7c', tone]), .5), R=rot('y', m.r.uniform(-4, 4)), bevel=.018, jitter=.07)
            x += w
        z += d


@part
def house(m, w, d, floors, roof_color, wall_color, door, windows, sign=None, overhang=.4, seed=0):
    """由組件組成的街屋，正面朝 +Z。windows：每層的窗型清單。"""
    h1, h2 = 2.8, 2.5
    with m.at((0, 0, d / 2)):
        stone_foot(m, w, h=.3)
    for s in (-1, 1):
        with m.at((s * w / 2, 0, 0), s * 90):
            stone_foot(m, d, h=.3)
    dx = {'left': -w * .27, 'right': w * .27, 'mid': 0}[door[1]]
    z, y = d / 2, .0
    for f in range(floors):
        h = h1 if f == 0 else h2
        out = 0 if f == 0 else overhang
        m.box((0, y + h / 2, out / 2), (w - .1, h, d + out - .24), wall_color, bevel=0, grad=.02, jitter=.01)
        zz = z + out - .04
        with m.at((0, y, zz)):
            kinds = windows[f]
            xs = np.linspace(-w / 2 + .1, w / 2 - .1, len(kinds) + 1)
            frame_grid(m, w, h, xs, (.08, h - .12))
            for i, k in enumerate(kinds):
                c, span = (xs[i] + xs[i + 1]) / 2, xs[i + 1] - xs[i]
                if k is None:
                    with m.at((c, .15, .09)):
                        brace(m, span * .8, h - .4, m.r.choice([-1, 1]))
                    continue
                with m.at((c, 1.5, .02)):
                    if k == 'bay':
                        bay_window(m, min(1.5, span * .85), 1.15)
                    elif k == 'round':
                        window_round(m)
                    elif k == 'diamond':
                        window_diamond(m, min(.9, span * .6), 1.05, .14)
                    else:
                        window_square(m, min(.95, span * .6), 1.05, .14)
                        if k == 'shutter':
                            shutters(m, min(.95, span * .6), 1.05, roof_color)
                        if k == 'flower':
                            with m.at((0, -.62, .06)):
                                flower_box(m, min(1.1, span * .8))
                if k != 'round':
                    m.spot('glow', (c, 1.5, .4))
        for s in (-1, 1):
            with m.at((s * (w / 2 - .02), y, out / 2), s * 90):
                frame_grid(m, d, h, (-d / 2 + .1, 0, d / 2 - .1), (.08, h - .12))
                for q in ((-d * .25, d * .25) if f else ((-d * .25) * s,)):
                    if f or m.r.random() < .8:
                        with m.at((q, 1.4, .05)):
                            (window_square if f or m.r.random() < .6 else window_diamond)(m, .7, .85, .1)
                            if m.r.random() < .3:
                                shutters(m, .7, .85, roof_color)
        y += h
        if f < floors - 1:
            with m.at((0, y, z - (0 if f == 0 else 0))):
                jetty(m, w, overhang, int(w * 1.4))
    with m.at((dx, 0, z + .02)):
        (door_double if door[0] == 'double' else door_closed)(m, **({'color': door[2]} if len(door) > 2 else {}))
    out = overhang if floors > 1 else 0
    rise = d * .52
    for s in (-1, 1):
        with m.at((s * (w / 2 - .04), y - .05, out / 2), s * 90):
            gable(m, d + out, rise * .9, wall_color)
    with m.at((0, y - .1, out / 2)):
        roof_tiles(m, w + .9, d + out + 1.0, rise, max(7, int(d * 1.7)), int(w * 2.1), roof_color)
    if sign:
        with m.at((dx + (1.15 if dx <= 0 else -1.15), 2.55, z + .05)):
            sign_hang(m, sign)
    m.solid((0, y / 2, out / 4), (w, y, d + .1))
