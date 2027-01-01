"""灰芯單手劍。原點在握把中心，劍尖朝 +Y。"""
import math

import numpy as np

from forge.mesh import Model, mix

STEEL, EDGE, CORE = '#8f9aa3', '#e9eef0', '#5d666f'
BRASS, LEATHER, AMBER = '#b98a45', '#5b3a33', '#ffb640'


def build():
    m = Model(3)
    ys = [.088, .11, .2, .34, .48, .6, .7, .765, .806, .828]
    ws = [.019, .0235, .0225, .0205, .0205, .0222, .0215, .0165, .0085, .0008]
    rings, cols = [], []
    for y, w in zip(ys, ws):
        t = .0052 * min(1, (.845 - y) / .2) + .0006
        half = [(w, 0), (w * .66, t * .62), (w * .24, t), (w * .15, t * .55)]
        q = half + [(-x, z) for x, z in half[::-1]]
        q += [(x, -z) for x, z in q[::-1] if z > 0]
        rings.append([(x, y, z) for x, z in q])
        cols.append([EDGE if abs(x) >= w * .99 else (mix(STEEL, EDGE, .25) if abs(x) > w * .5 else (STEEL if abs(x) > w * .2 else CORE)) for x, z in q])
    n = len(rings[0])
    v = np.array(rings).reshape(-1, 3)
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)
         for i in range(len(rings) - 1) for j in range(n)]
    c = np.array([mix(x, x, 0) for r in cols for x in r])
    m.add(v, f + [tuple(range(n))], c, jitter=0)
    # 中央的琥珀線
    for s in (1, -1):
        pts = [(0, y, s * .0031 * min(1, (.845 - y) / .2)) for y in np.linspace(.125, .7, 9)]
        m.tube(pts, [.0006] + [.0019] * 7 + [.0003], AMBER, n=6, flat=.5, tag='glow', jitter=0, hint=(0, 0, 1))
    # 護手：兩條不對稱的根，從中央的樹結長出
    m.ball((0, .078, 0), (.021, .017, .0155), BRASS, n=12, m=7, smooth=True)
    for s, L, curl in ((1, .1, .034), (-1, .085, -.02)):
        p = [(s * x * L, .078 + curl * x**2.2 * 1.1, .002 * math.sin(x * 7)) for x in np.linspace(.08, 1, 9)]
        m.tube(p, np.linspace(.0125, .0042, 9), BRASS, n=8, flat=.8, hint=(0, 0, 1))
        m.ball(p[-1], .0068, mix(BRASS, '#ffffff', .15), n=8, m=5)
        p2 = [(s * x * L * .62, .078 - .016 * math.sin(x * 2.6) + .03 * x**2, .008 * math.sin(x * 3.1)) for x in np.linspace(.1, 1, 7)]
        m.tube(p2, np.linspace(.0075, .002, 7), mix(BRASS, '#3a2418', .3), n=6, hint=(0, 0, 1))
    for s in (1, -1):
        m.ball((0, .078, s * .0145), (.0078, .0098, .0046), AMBER, n=10, m=6, tag='glow', jitter=0)
    # 握把：皮條交纏
    prof = [(.0118, -.068), (.0128, -.05), (.0142, -.01), (.0136, .03), (.0122, .064)]
    m.lathe(prof, mix(LEATHER, '#000000', .35), n=12)
    for turn in (0, math.pi):
        pts = []
        for t in np.linspace(0, 1, 72):
            y = -.064 + .126 * t
            r = np.interp(y, [q[1] for q in prof], [q[0] for q in prof]) + .0004
            a = turn + t * math.pi * 11
            pts.append((r * math.cos(a), y, r * math.sin(a)))
        m.tube(pts, .0037, LEATHER if turn else mix(LEATHER, '#c08a60', .18), n=5, flat=.55, hint=(0, 1, 0))
    for y in (-.068, .063):
        m.lathe([(.0135, y - .004), (.0162, y - .002), (.0162, y + .002), (.0135, y + .004)], BRASS, n=14)
    # 劍首：一顆裂開的種子
    for k in range(5):
        a = k / 5 * 2 * math.pi
        p = [(math.cos(a) * r, y, math.sin(a) * r) for r, y in ((.006, -.071), (.0165, -.082), (.0175, -.095), (.009, -.109), (.001, -.114))]
        m.tube(p, [.005, .0068, .0066, .0048, .001], BRASS, n=6, flat=.8)
    m.ball((0, -.092, 0), (.0118, .0155, .0118), AMBER, n=10, m=7, tag='glow', jitter=0)
    return m


OPTIONS = dict(ao=dict(strength=.45, reach=.05, floor=False), lod=(1, .33, .07), size=(0, .012, .05))
