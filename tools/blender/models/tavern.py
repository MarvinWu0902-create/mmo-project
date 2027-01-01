"""酒館「餘燈」。佔地約 8 × 6 公尺，正門朝 +Z，蓋在橫過地面的巨根上。"""
import math

import numpy as np

from forge.mesh import Model, frame, mix, rot

WOOD, DARK, PLASTER, STONE = '#7d5138', '#4b3130', '#ead7ae', '#9a8b80'
ROOF, TEAL, IRON, AMBER = '#3d7d7b', '#2f8f88', '#4a4650', '#ffb648'
ROOT, LEAF, MOSS = '#8f674c', '#7d9a45', '#8a9a4c'
W, D, H1, H2, OVER, BASE = 7.2, 5.4, 2.75, 2.45, .42, .5


def window(m, c, w, h, yaw=0, shutters=True, flowers=False):
    R, c = rot('y', yaw), np.asarray(c, float)
    at = lambda x, y, z: c + R @ np.array([x, y, z])
    m.box(at(0, 0, .0), (w, h, .05), AMBER, R=R, bevel=0, tag='glow', jitter=0)
    for x in (-w / 2, w / 2):
        m.box(at(x, 0, .05), (.11, h + .18, .16), DARK, R=R)
    m.box(at(0, h / 2 + .05, .06), (w + .34, .13, .2), DARK, R=R)
    m.box(at(0, -h / 2 - .05, .1), (w + .4, .1, .28), WOOD, R=R)
    m.box(at(0, 0, .045), (.045, h, .07), DARK, R=R, bevel=.006)
    for y in (-h / 6, h / 6):
        m.box(at(0, y, .045), (w, .04, .06), DARK, R=R, bevel=.006)
    if shutters:
        for s in (-1, 1):
            Q = R @ rot('y', s * m.r.uniform(8, 24))
            o = at(s * (w / 2 + .27), 0, .1)
            for k in (-1, 0, 1):
                m.box(o + Q @ np.array([k * .135, m.r.uniform(-.012, .012), 0]), (.13, h + .06, .045), TEAL, R=Q, bevel=.01, jitter=.08)
            for y in (-h * .3, h * .3):
                m.box(o + Q @ np.array([0, y, .035]), (.38, .07, .03), mix(TEAL, '#102a30', .35), R=Q, bevel=.007)
    if flowers:
        m.box(at(0, -h / 2 - .2, .24), (w + .2, .2, .24), WOOD, R=R)
        for i in range(15):
            p = at(m.r.uniform(-w / 2, w / 2), -h / 2 - .05 + m.r.uniform(0, .13), .24 + m.r.uniform(-.1, .14))
            m.ball(p, m.r.uniform(.05, .085), m.r.choice([LEAF, LEAF, MOSS, '#e0623a', '#f3d8a0']), n=6, m=4, bevel=0, smooth=True)


def lantern(m, c, s=1.):
    c = np.asarray(c, float)
    m.lathe([(.075 * s, -.14 * s), (.085 * s, -.12 * s)], IRON, c=c, n=6, smooth=False)
    m.lathe([(.058 * s, -.12 * s), (.07 * s, -.02 * s), (.05 * s, .09 * s)], AMBER, c=c, n=6, tag='glow', smooth=False, jitter=0)
    for k in range(6):
        a = k / 6 * math.tau
        u = np.array([math.cos(a), 0, math.sin(a)])
        m.beam(c + u * .074 * s + [0, -.13 * s, 0], c + u * .058 * s + [0, .1 * s, 0], .013 * s, .013 * s, IRON, bevel=0)
    m.lathe([(.1 * s, .08 * s), (.07 * s, .125 * s), (.016 * s, .18 * s), (.016 * s, .22 * s)], IRON, c=c, n=6, smooth=False)


def barrel(m, c, r=.3, h=.82, lay=None):
    R = np.eye(3) if lay is None else rot('y', lay) @ rot('z', 90)
    c = np.asarray(c, float)
    for k in range(12):
        a0, a1 = k / 12 * math.tau, (k + .94) / 12 * math.tau
        rings = [[np.array([q * math.cos(a), y, q * math.sin(a)]) @ R.T + c for a, q in ((a0, rr), (a1, rr), (a1, rr * .8), (a0, rr * .8))]
                 for y, rr in ((-h / 2, r * .82), (-h / 4, r * .97), (0, r), (h / 4, r * .97), (h / 2, r * .82))]
        m.loft(rings, WOOD, smooth=False, jitter=.12)
    for y in (-h * .4, h * .4):
        m.lathe([(0.001, y), (r * .78, y)], mix(WOOD, '#2a1a18', .3), c=c, R=R, n=12, smooth=False)
    for y, q in ((-h * .36, .91), (-h * .14, 1.015), (h * .14, 1.015), (h * .36, .91)):
        m.lathe([(r * q, y - .025), (r * q + .014, y - .022), (r * q + .014, y + .022), (r * q, y + .025)], IRON, c=c, R=R, n=12, close=(False, False))


def roof(m, x0, x1, zc, ze, y0, rise, rows, cols, patch=()):
    """弧形屋面與逐片木瓦。回傳屋面位置函式。"""
    def at(u, v, s):
        x = x0 + (x1 - x0) * u
        sag = .2 * (1 - (2 * u - 1) ** 2) * (.35 + .65 * v)
        kick = .22 * abs(2 * u - 1) ** 5 * v
        return np.array([x, y0 + rise * (max(v, 0) ** 1.22 + min(v, 0)) - sag + kick, zc + s * ze * (1 - v)])
    for s in (-1, 1):
        for i in range(rows):
            for j in range(cols + i % 2):
                u = (j + (0 if i % 2 else .5)) / cols
                u = min(max(u, .012), .988)
                v = i / rows
                p, q = at(u, v, s), at(u, min(v + 1.45 / rows, 1), s)
                a = (at(min(u + .01, 1), v, s) - at(max(u - .01, 0), v, s))
                a /= np.linalg.norm(a)
                d = q - p
                n = np.cross(a, d) * (-s)
                n = n / np.linalg.norm(n)
                if n[1] < 0:
                    n = -n
                half = (x1 - x0) / cols * .5 * m.r.uniform(.9, .99)
                lift, th = m.r.uniform(.045, .07), .035
                drop = d / np.linalg.norm(d) * m.r.uniform(-.05, .015)
                o = [p + drop + n * lift, q + n * .008]
                V = [o[0] - a * half, o[0] + a * half, o[1] + a * half * .96, o[1] - a * half * .96]
                V = V + [x + n * th for x in V]
                col = mix(ROOF, '#1f4a58', .34 * (1 - v) + m.r.uniform(-.1, .12))
                if m.r.random() < .07:
                    col = mix(ROOF, '#a7c090', .35)
                if s > 0 and (i, j) in patch:
                    col = mix(WOOD, '#e6c48a', .35)
                m.add(V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], col, jitter=.07)
        # 屋面底板
        grid = [[at(u, v, s) - [0, .05, 0] for v in np.linspace(0, 1, 6)] for u in np.linspace(.01, .99, 7)]
        v = np.array(grid).reshape(-1, 3)
        v = np.concatenate([v, v - [0, .06, 0]])
        f = []
        for i in range(6):
            for j in range(5):
                a = i * 6 + j
                f += [(a, a + 1, a + 7, a + 6), (a + 42, a + 48, a + 49, a + 43)]
        m.add(v, f, DARK)
        for u in (.004, .996):    # 山牆封簷板
            m.tube([at(u, v, s) + [0, .05, 0] for v in np.linspace(-.04, 1, 7)], .1, WOOD, n=4, flat=1, twist=0, hint=(1, 0, 0), smooth=False)
        m.tube([at(u, 0, s) - [0, .06, 0] for u in np.linspace(0, 1, 7)], .07, DARK, n=4, smooth=False)
    for j in range(cols):
        a, b = at(j / cols, 1, 1), at((j + 1) / cols, 1, 1)
        m.beam(a + [0, .09, 0] + (a - b) * .06, b + [0, .09, 0], .24, .1, mix(ROOF, '#1f3f4c', .3), bevel=.03, jitter=.08)
    return at


def build():
    m = Model(11)
    y1, y2 = BASE, BASE + H1
    # 石基
    for yaw, half, depth in ((0, W / 2, D / 2), (180, W / 2, D / 2), (90, D / 2, W / 2), (-90, D / 2, W / 2)):
        R = rot('y', yaw)
        for row in range(3):
            x = -half - .05
            while x < half:
                w = m.r.uniform(.3, .62)
                w = min(w, half - x + .1)
                c = R @ np.array([x + w / 2, -.02 + row * .2, depth])
                if not (yaw == 0 and abs(x + w / 2 - .25) < .75 and row > 0):
                    m.rock(c, (w * .96, .21, .36), mix(STONE, m.r.choice(['#6f6470', '#b8a488', '#8a8f80']), .3), R=R @ rot('y', m.r.uniform(-3, 3)), jitter=.08)
                x += w
    m.box((0, y1 - .04, 0), (W - .1, .1, D - .1), DARK)
    # 一樓牆
    m.box((0, (y1 + y2) / 2, 0), (W - .16, H1, D - .16), PLASTER, bevel=0, grad=.05)
    z = D / 2
    for x in (-W / 2, -W / 2 + 2.35, -.52, 1.02, W / 2):
        m.beam((x, y1 - .05, z), (x + m.r.uniform(-.03, .03), y2, z), .23, .2, WOOD)
    for s in (-1, 1):
        for zz in (-D / 2, 0, D / 2):
            m.beam((s * W / 2, y1 - .05, zz), (s * W / 2, y2, zz), .22, .22, WOOD)
        m.beam((s * W / 2, y1 + .06, -D / 2), (s * W / 2, y1 + .06, D / 2), .2, .2, WOOD)
        m.beam((s * W / 2 + s * .02, y1 + .1, -D / 2 + .1), (s * W / 2 + s * .02, y2 - .2, -.15), .17, .1, WOOD)
    for x in (-W / 2, 0, W / 2):
        m.beam((x, y1, -z), (x, y2, -z), .22, .2, WOOD)
    m.beam((-W / 2, y1 + .06, z), (-.5, y1 + .06, z), .2, .2, WOOD)
    m.beam((1.0, y1 + .06, z), (W / 2, y1 + .06, z), .2, .2, WOOD)
    window(m, (-2.32, y1 + 1.5, z), 1.25, 1.1, flowers=True)
    window(m, (2.3, y1 + 1.5, z), 1.35, 1.1, flowers=True)
    window(m, (W / 2, y1 + 1.5, 1.25), .8, 1.0, yaw=90, shutters=False)
    window(m, (-W / 2, y1 + 1.5, 1.25), .8, 1.0, yaw=-90, shutters=False)
    # 背面
    zb = -D / 2 - .02
    for y in (y1 + .06, y2 + .05, y2 + H2 - .45):
        m.beam((-W / 2, y, zb), (W / 2, y, zb), .2, .18, WOOD)
    for x in (-W / 2, -1.9, 1.9, W / 2):
        m.beam((x, y1, zb), (x, y2 + H2 - .3, zb), .2, .18, WOOD)
    for xa, xb in ((-3.5, -2.0), (3.5, 2.0)):
        m.beam((xa, y1 + .2, zb), (xb, y2 - .1, zb), .14, .13, WOOD)
    window(m, (-.95, y1 + 1.5, zb), .8, 1.0, yaw=180)
    window(m, (1.0, y2 + 1.15, zb), .85, 1.0, yaw=180)
    window(m, (-.95, y2 + 1.15, zb), .85, 1.0, yaw=180, shutters=False)
    # 大門：拱形木板、石拱、鐵件
    cx = .25
    for k in range(6):
        x = (k - 2.5) * .19
        top = 1.5 + math.sqrt(max(.62**2 - x**2, 0)) * .95
        m.box((cx + x, y1 + top / 2, z + .1), (.18, top, .1), mix(TEAL, '#143f48', .18), jitter=.1)
    for y in (.45, 1.45):
        m.box((cx - .1, y1 + y, z + .165), (.86, .09, .03), IRON, bevel=.008)
        for k in range(4):
            m.ball((cx - .42 + k * .22, y1 + y, z + .185), .022, IRON, n=6, m=4)
    m.ball((cx + .4, y1 + 1.02, z + .2), .045, '#c79a50', n=8, m=5)
    a = np.linspace(0, math.tau, 13)
    m.tube([(cx + .4 + .07 * math.sin(t), y1 + .95 - .07 * math.cos(t), z + .21) for t in a], .012, '#c79a50', n=5)
    for k in range(9):
        t = math.pi * (k + .5) / 9
        p = (cx + math.cos(t) * .74, y1 + 1.5 + math.sin(t) * .74, z + .08)
        m.rock(p, (.25, .25, .3), mix(STONE, '#d8c3a0', .3), R=rot('z', math.degrees(t) - 90), jitter=.08)
    for s in (-1, 1):
        for k in range(4):
            m.rock((cx + s * .76, y1 + .19 + k * .37, z + .08), (.27, .36, .3), mix(STONE, '#d8c3a0', .25), jitter=.08)
    for k in range(3):
        m.rock((cx, y1 - .1 - k * .17, z + .38 + k * .28), (1.7 + k * .2, .17, .42), mix(STONE, '#d8c3a0', .2), bevel=.03)
    # 二樓出挑
    zf = z + OVER
    m.box((0, y2 + H2 / 2, OVER / 2), (W + .1, H2, D + OVER - .16), PLASTER, bevel=0, grad=.04)
    for x in np.linspace(-W / 2, W / 2, 11):
        m.beam((x, y2 - .02, -D / 2), (x, y2 - .02, zf + .16), .15, .18, WOOD)
    m.beam((-W / 2 - .1, y2 + .12, zf), (W / 2 + .1, y2 + .1, zf), .26, .24, DARK)
    xs = [-W / 2, -2.5, -1.0, 1.0, 2.5, W / 2]
    for x in xs:
        m.beam((x, y2 + .1, zf), (x, y2 + H2 - .3, zf), .2, .18, WOOD)
    m.beam((-W / 2 - .05, y2 + H2 - .42, zf), (W / 2 + .05, y2 + H2 - .42, zf), .2, .18, WOOD)
    for (xa, xb) in ((-3.5, -2.6), (3.5, 2.6)):
        m.beam((xa, y2 + .25, zf + .01), (xb, y2 + H2 - .45, zf + .01), .15, .13, WOOD)
    for xa, xb in ((-2.4, -1.1), (1.1, 2.4)):
        m.beam((xa, y2 + .82, zf + .01), (xb, y2 + .82, zf + .01), .13, .12, WOOD)
    for x in (-1.75, 1.75):
        window(m, (x, y2 + 1.52, zf), .8, .98, shutters=False)
    window(m, (0, y2 + 1.35, zf), 1.1, 1.15, flowers=True, shutters=True)
    for s in (-1, 1):
        X = s * (W / 2 + .05)
        for zz in (-D / 2, 0, zf):
            m.beam((X, y2, zz), (X, y2 + H2 - .25, zz), .2, .2, WOOD)
        m.beam((X, y2 + .1, -D / 2), (X, y2 + .1, zf), .22, .22, DARK)
        m.beam((X, y2 + H2 - .05, -D / 2 + .3), (X, y2 + H2 - .05, zf - .3), .2, .2, WOOD)
        m.beam((X, y2 + .2, -D / 2 + .15), (X, y2 + H2 - .2, -.15), .15, .13, WOOD)
        window(m, (X, y2 + 1.4, 1.5), .75, .95, yaw=s * 90, shutters=False)
        # 山牆
        zc, ztop = OVER / 2, y2 + H2
        tri = [(X - s * .1, ztop - .1, -D / 2), (X - s * .1, ztop - .1, zf), (X - s * .1, ztop + 2.5, zc)]
        m.add([*tri, *[(x - s * .1, y, zz) for x, y, zz in tri]], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], PLASTER)
        m.beam((X, ztop, zc), (X, ztop + 2.35, zc), .18, .16, WOOD)
        for q in (-1, 1):
            m.beam((X, ztop + .15, zc + q * 1.5), (X, ztop + 1.25, zc + q * .1), .14, .13, WOOD)
        m.lathe([(.001, 0), (.26, 0), (.26, .05), (.001, .05)], AMBER, c=(X + s * .0, ztop + .62, zc + .55), R=rot('z', -s * 90), n=10, tag='glow', jitter=0, smooth=False)
    patch = {(4, 5), (4, 6), (5, 5), (5, 6), (6, 6), (9, 17)}
    at = roof(m, -W / 2 - .62, W / 2 + .62, OVER / 2, D / 2 + OVER / 2 + .62, y2 + H2 - .32, 3.15, 14, 23, patch)
    # 老虎窗
    dy, dz = y2 + H2 + .55, 2.1
    m.box((.9, dy + .22, dz - .55), (1.25, 1.15, 1.5), PLASTER, bevel=0)
    for s in (-1, 1):
        m.beam((.9 + s * .62, dy - .35, dz + .2), (.9 + s * .62, dy + .78, dz + .2), .13, .13, WOOD)
        for i in range(5):
            for j in range(5):
                v0, v1 = i / 5, min((i + 1.4) / 5, 1)
                p = np.array([.9 + s * .95 * (1 - v0), dy + .62 + .85 * v0, dz + .42 - j * .42])
                q = np.array([.9 + s * .95 * (1 - v1), dy + .62 + .85 * v1, dz + .42 - j * .42])
                n = np.array([s * .67, .74, 0])
                a = np.array([0, 0, .2])
                V = [p + a + n * .05, p - a + n * .05, q - a, q + a]
                V += [x + n * .035 for x in V]
                m.add(V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mix(ROOF, '#1f4a58', m.r.uniform(0, .35)), jitter=.07)
        m.beam((.9 + s * .97, dy + .58, dz + .6), (.9, dy + 1.46, dz + .6), .13, .1, WOOD)
    m.add([(.27, dy + .75, dz + .2), (1.53, dy + .75, dz + .2), (.9, dy + 1.32, dz + .2), (.27, dy + .75, dz - .6), (1.53, dy + .75, dz - .6), (.9, dy + 1.32, dz - .6)],
          [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], PLASTER)
    window(m, (.9, dy + .25, dz + .2), .72, .72, shutters=False)
    # 煙囪
    for k in range(17):
        y = y1 + .2 + k * .46
        s = 1.05 if k < 8 else .78
        for q in range(2):
            m.rock((-W / 2 - .28 + (.0 if k < 8 else .1), y, -1.35 + (q - .5) * s * .52), (s * .78, .46, s * .54), mix(STONE, m.r.choice(['#6f6470', '#b8a488']), .35), R=rot('y', m.r.uniform(-5, 5)), bevel=.035, jitter=.1)
    top = y1 + .2 + 17 * .46 - .15
    m.rock((-W / 2 - .18, top, -1.35), (.95, .16, 1.0), STONE, bevel=.03)
    for s in (-1, 1):
        m.lathe([(.14, 0), (.17, .1), (.12, .42), (.145, .46)], '#b0603f', c=(-W / 2 - .18, top + .08, -1.35 + s * .22), n=10)
    # 招牌
    sx, sy = -.95, y2 + .75
    m.beam((sx, sy + .3, zf), (sx, sy + .36, zf + 1.35), .1, .1, IRON)
    m.tube([(sx, sy - .25, zf + .08), (sx, sy - .1, zf + .5), (sx, sy + .3, zf + .8)], .03, IRON, n=6)
    for q in (.5, 1.1):
        m.beam((sx, sy + .3, zf + q), (sx, sy + .02, zf + q), .02, .02, IRON, bevel=0)
    m.lathe([(.001, -.05), (.44, -.05), (.47, -.02), (.47, .02), (.44, .05), (.001, .05)], WOOD, c=(sx, sy - .42, zf + .8), R=rot('z', 90), n=18)
    for s in (-1, 1):
        o = np.array([sx + s * .07, sy - .42, zf + .8])
        m.lathe([(.36, -.012), (.4, -.012), (.4, .012), (.36, .012)], '#c79a50', c=o, R=rot('z', 90), n=18, close=(False, False))
        m.box(o + [0, -.2, 0], (.03, .05, .3), '#c79a50', bevel=.006)
        m.ball(o + [0, -.03, 0], (.02, .15, .1), AMBER, n=8, m=6, tag='glow', jitter=0)
        m.box(o + [0, .17, 0], (.03, .05, .22), '#c79a50', bevel=.006)
    lantern(m, (cx - 1.15, y1 + 2.12, z + .42), 1.35)
    m.beam((cx - 1.15, y1 + 2.43, z + .05), (cx - 1.15, y1 + 2.43, z + .46), .05, .05, IRON)
    lantern(m, (cx + 1.15, y1 + 2.12, z + .42), 1.35)
    m.beam((cx + 1.15, y1 + 2.43, z + .05), (cx + 1.15, y1 + 2.43, z + .46), .05, .05, IRON)
    # 巨根：從左後方拱起，越過屋角，再伸向右前方
    path = np.array([(-6.9, -.7, 3.3), (-5.9, .55, 1.9), (-5.35, 2.3, -.1), (-4.95, 4.5, -2.1), (-3.6, 6.9, -3.0), (-1.4, 8.4, -3.15), (1.3, 8.1, -3.3), (3.6, 6.1, -3.7), (4.9, 3.3, -3.7), (5.5, 1.0, -2.5), (6.1, .12, -.6), (6.7, -.6, 1.3)])
    t = np.linspace(0, len(path) - 1, 46)
    fine = np.stack([np.interp(t, range(len(path)), path[:, k]) for k in range(3)], 1)
    for _ in range(5):
        fine[1:-1] = (fine[:-2] + 2 * fine[1:-1] + fine[2:]) / 4
    rad = .5 + .16 * np.sin(t * 1.7) + np.interp(t, [0, 2, 5.5, 9, 11], [.42, .22, -.06, .1, .3])
    m.tube(fine, rad, ROOT, n=14, jitter=0, grad=.05)
    for k in range(5):
        ph, tw = k / 5 * math.tau, m.r.uniform(.12, .2)
        pts = []
        for i, p in enumerate(fine):
            d = fine[min(i + 1, 45)] - fine[max(i - 1, 0)]
            u, v, _ = frame(d)
            a = ph + i * tw
            pts.append(p + (u * math.cos(a) + v * math.sin(a)) * rad[i] * .86)
        m.tube(pts, np.interp(np.arange(46), [0, 23, 45], [.2, .12, .2]), mix(ROOT, '#5b3c36', .3 * (k % 2) + .05), n=7)
    for i in range(4, 42):
        u, v, _ = frame(fine[i + 1] - fine[i - 1])
        for _ in range(3):
            a = m.r.uniform(.1, math.pi - .1)
            up = np.array([math.cos(a) * .7, 1, math.sin(a) * .25 - .1])
            up /= np.linalg.norm(up)
            m.ball(fine[i] + up * rad[i] * 1.0, (m.r.uniform(.14, .3), .08, m.r.uniform(.14, .26)), mix(MOSS, LEAF, m.r.random()), n=7, m=4)
        if i % 5 == 0:
            s = m.r.choice([-1, 1])
            o = fine[i] + np.array([s * .2, .2, .25]) * rad[i]
            b = [o, o + [s * .25, .45, .25], o + [s * .6, .8, .4]]
            m.tube(b, [.09, .055, .02], ROOT, n=6)
            for _ in range(16):
                e = b[2] + np.array([m.r.gauss(0, .24), m.r.gauss(.06, .17), m.r.gauss(0, .24)])
                q = rot('y', m.r.uniform(0, 360)) @ rot('x', m.r.uniform(-60, 60))
                lv = np.array([(0, 0, 0), (.08, .02, .11), (0, .0, .27), (-.08, .02, .11)]) @ q.T + e
                m.add(np.concatenate([lv, lv + [0, .012, 0]]), [(0, 1, 2, 3), (7, 6, 5, 4)], mix(LEAF, '#d8c04e', m.r.uniform(0, .5)), jitter=.1)
    for i in (9, 15, 31, 36):
        u, v, _ = frame(fine[i + 1] - fine[i - 1])
        p = fine[i] + np.array([0, -.1, .97]) * rad[i]
        m.ball(p, (.12, .19, .1), AMBER, n=8, m=6, tag='glow', jitter=0)
    # 生活物件
    for p in ((3.0, .41, z + .75), (3.72, .41, z + .5), (3.35, .41, z + 1.4)):
        barrel(m, p)
    barrel(m, (3.35, 1.1, z + .62), .27, .74, lay=12)
    for k, (x, y, zz, a) in enumerate(((4.55, .3, 1.5, 12), (4.6, .3, .8, -6), (4.55, .88, 1.15, 25))):
        R = rot('y', a)
        m.box((x, y, zz), (.56, .54, .56), mix(WOOD, '#d2a56c', .3), R=R, bevel=.01)
        for s in (-1, 1):
            for q in (-1, 1):
                m.box(np.array([x, y, zz]) + R @ np.array([s * .29, 0, q * .25]), (.04, .58, .09), DARK, R=R, bevel=.008)
                m.box(np.array([x, y, zz]) + R @ np.array([s * .25, 0, q * .29]), (.09, .58, .04), DARK, R=R, bevel=.008)
    bx, bz = -2.35, z + .78
    m.box((bx, .46, bz), (1.75, .08, .42), mix(WOOD, '#d2a56c', .2))
    for s in (-1, 1):
        m.box((bx + s * .68, .21, bz), (.1, .44, .36), DARK)
    m.lathe([(.055, .5), (.06, .62), (.05, .62), (.045, .52)], '#c79a50', c=(bx + .5, 0, bz), n=10)
    m.beam((-1.05, .05, z + .62), (-.98, 1.6, z + .2), .035, .035, '#c79a66', bevel=.008)
    m.lathe([(.14, 0), (.1, .22), (.03, .32)], '#d9b766', c=(-1.06, .02, z + .64), n=9, smooth=False)
    for x, zz, s in ((1.55, z + .6, 1.), (-.85, z + 1.15, .8)):
        m.lathe([(.16 * s, 0), (.24 * s, .2 * s), (.2 * s, .36 * s), (.23 * s, .4 * s)], '#b0603f', c=(x, 0, zz), n=12)
        for _ in range(12):
            m.ball((x + m.r.gauss(0, .11) * s, (.48 + m.r.uniform(0, .28)) * s, zz + m.r.gauss(0, .11) * s), m.r.uniform(.07, .13) * s, mix(LEAF, MOSS, m.r.random()), n=7, m=4)
    # 右牆藤蔓
    for _ in range(190):
        h = m.r.random() ** 1.3
        x = W / 2 - .05 - m.r.random() ** 1.6 * 1.5 * (1 - h * .45)
        y = y1 + h * (H1 + 1.7)
        zz = (z if y < y2 else zf) + .14
        q = rot('z', m.r.uniform(0, 360)) @ rot('x', m.r.uniform(-25, 25))
        lv = np.array([(0, 0, 0), (.1, .03, .01), (.06, .12, .03), (0, .24, .03), (-.06, .12, .03), (-.1, .03, .01)]) * m.r.uniform(.7, 1.15) @ q.T + [x, y, zz + m.r.uniform(0, .08)]
        m.add(np.concatenate([lv, lv - [0, 0, .01]]), [(0, 1, 2, 3, 4, 5), (11, 10, 9, 8, 7, 6)], mix(LEAF, '#3e6b4a', m.r.uniform(0, .7)), jitter=.1)
    # 地面與石板
    a = np.linspace(0, math.tau, 40, endpoint=False)
    edge = np.array([1 + .03 * math.sin(3 * t + 1) + .02 * math.sin(7 * t) for t in a])
    m.loft([np.stack([r * edge * np.cos(a), np.full(40, y), -r * edge * np.sin(a) * .92 + .6], 1) for r, y in ((7.6, -.5), (8.1, -.12), (8.0, -.02), (7.7, 0))], '#a8895f', smooth=False, jitter=0)
    done = []
    for _ in range(2600):
        t, r = m.r.uniform(0, math.tau), 7.2 * math.sqrt(m.r.random())
        x, zz = r * math.cos(t), r * math.sin(t) * .92 + .6
        s = m.r.uniform(.2, .42)
        if zz < z + .2 and abs(x) < W / 2 + .8:
            continue
        if zz < 2.2 and m.r.random() < .75:
            continue
        if any((x - q[0]) ** 2 + (zz - q[1]) ** 2 < ((s + q[2]) * .56) ** 2 for q in done):
            continue
        done.append((x, zz, s))
        m.rock((x, .0, zz), (s, .09, s * m.r.uniform(.75, 1)), mix(STONE, m.r.choice(['#c8ad84', '#7c7078', '#b59a7c']), .45), R=rot('y', m.r.uniform(0, 180)), bevel=.028, jitter=.09)
    for _ in range(170):
        t, r = m.r.uniform(0, math.tau), m.r.uniform(5.3, 7.6)
        x, zz = r * math.cos(t), r * math.sin(t) * .92 + .6
        h = m.r.uniform(.14, .36)
        for k in range(3):
            b = np.array([x + m.r.gauss(0, .06), 0, zz + m.r.gauss(0, .06)])
            tip = b + [m.r.gauss(0, .09), h, m.r.gauss(0, .09)]
            m.add([b + [-.022, 0, 0], b + [.022, 0, 0], tip, b + [0, 0, .016]], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], mix(LEAF, '#c9b04a', m.r.uniform(0, .6)))
    return m


OPTIONS = dict(ao=dict(strength=.6, reach=.9), lod=(1, .3, .06), size=(0, .32, .9))
