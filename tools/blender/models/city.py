"""根前城的組件：民宅、可進入的商店、地標與街道道具。整座城由 packages/core/src/city.ts 排列。

每個組件原點在底部中央，正面朝 +Z。輸出三級精細度，以及碰撞與互動位置。
"""
import json
import math

import numpy as np

from forge.glb import Glb
from forge.mesh import Model, bake_ao, mix, rot, simplify
from models import kit as K
from models import props as P
from models.decor import DECOR
from models.tavern import AMBER, DARK, IRON, LEAF, MOSS, PLASTER, ROOT, STONE, TEAL, WOOD, lantern

PLANK = '#a07552'
CREAM, RED, BRASS = P.CREAM, P.RED, P.BRASS
# ---- 地標 ----
PLAIN = [False]


def tiles(m, w, d, rise, rows, cols, color):
    """瓦片屋頂；中距離版本改用整片斜面加幾道瓦線。"""
    if not PLAIN[0]:
        return K.roof_tiles(m, w, d, rise, rows, cols, color)
    for s in (-1, 1):
        v = [(-w / 2, 0, s * d / 2), (w / 2, 0, s * d / 2), (w / 2, rise, 0), (-w / 2, rise, 0)]
        v += [(x, y - .15, z) for x, y, z in v]
        f = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        m.add(v, f if s > 0 else [q[::-1] for q in f], color, jitter=.02)
        for k in range(1, 7):
            t = k / 7
            m.box((0, rise * t + .03, s * d / 2 * (1 - t)), (w, .04, .07), mix(color, '#1f2a30', .3), bevel=0, jitter=0)


def big_wall(m, w, h, t=.6):
    """高大的石牆：平面上點綴石塊，比逐塊堆砌省得多。"""
    m.box((0, h / 2, 0), (w, h, t), mix(STONE, '#b8a488', .25), bevel=0, jitter=0)
    for _ in range(int(w * h / 3.2)):
        m.rock((m.r.uniform(-w / 2 + .5, w / 2 - .5), m.r.uniform(.2, h - .3), t / 2), (m.r.uniform(.5, .9), .34, .1), mix(STONE, m.r.choice(['#6f6470', '#b8a488', '#8a8f80']), .35), jitter=.05, bevel=0)


def chapel(m):
    """燈堂：全城最高的建築，塔頂的燈從不熄滅。"""
    w, d, h = 9.0, 11.0, 7.0
    for s in (-1, 1):
        with m.at((s * w / 2, 0, 0), s * 90):
            big_wall(m, d, h)
            for z in (-3.2, 0, 3.2):
                with m.at((z, 3.6, .3)):
                    m.box((0, 0, .06), (1.1, 3.0, .06), '#ffd79a', bevel=0, tag='glass', jitter=0)
                    for q in (-.62, .62):
                        m.box((q, 0, .08), (.16, 3.3, .2), STONE)
                    for y in (-.8, 0, .8):
                        m.box((0, y, .1), (1.2, .06, .06), DARK, bevel=0)
            for z in (-4.8, -1.6, 1.6, 4.8):
                with m.at((z, 0, .3)):
                    m.box((0, 1.5, .45), (.75, 3, .9), STONE, bevel=.03)
                    m.box((0, 4, .3), (.65, 2.2, .55), STONE, bevel=.03)
        with m.at((0, h - .1, 0)):
            pass
    for yaw, z in ((0, d / 2), (180, d / 2)):
        with m.at((0, 0, z if yaw == 0 else -z), yaw):
            big_wall(m, w, h)
            with m.at((0, h, 0)):
                K.gable(m, w, 4.6, '#cbbba2')
    with m.at((0, 0, d / 2 + .36)):
        K.arch_stones(m, 2.5, 4.1, .5)
        m.box((0, 3.35, .04), (2.5, .9, .2), DARK, bevel=.02)
        K.door_double(m, 2.3, 3.0, '#6b4636')
        with m.at((0, 0, .2)):
            K.steps(m, 3.6, 2)
        with m.at((0, 5.6, 0)):
            K.window_round(m, .95)
    with m.at((0, h - .2, 0), 90):
        tiles(m, d + 1.0, w + 1.4, 5.0, 10, 15, '#3f6f78')
    for yaw in (0, 90, 180, 270):
        with m.at((0, 0, -d / 2 - 1.2), yaw):
            with m.at((0, 0, 1.9)):
                big_wall(m, 4.2, 13.5)
                with m.at((0, 11.6, .28)):
                    m.box((0, 0, 0), (1.1, 1.9, .05), AMBER, bevel=0, tag='glow', jitter=0)
                    for q in (-.3, .3):
                        m.box((q, 0, .05), (.08, 1.9, .06), DARK, bevel=0)
    with m.at((0, 13.5, -d / 2 - 1.2)):
        m.lathe([(3.0, 0), (2.0, 1.3), (1.0, 3.2), (.05, 6.0)], '#3f6f78', n=8, smooth=False)
        m.ball((0, 6.2, 0), .3, AMBER, n=10, m=7, tag='glow')
    m.solid((0, 4, 0), (w + 1.2, 8, d + .8))
    m.solid((0, 4, -d / 2 - 1.2), (4.3, 8, 4.3))
    m.spot('lamp', (1.9, 2.6, d / 2 + .8), tall=True)


def heart(m):
    """根心：從廣場中央長出來的巨根，懸著琥珀。全城的路由此開始。"""
    for k in range(9):
        a = k * math.tau / 9 + .2
        b = a + 1.1
        m.tube([(math.cos(a) * 5.2, -.3, math.sin(a) * 5.2), (math.cos(a) * 3.0, .5, math.sin(a) * 3.0), (math.cos(a) * 1.3, 2.4, math.sin(a) * 1.3), (math.cos(b) * .9, 6, math.sin(b) * .9), (math.cos(b + .7) * 1.0, 10, math.sin(b + .7) * 1.0),
                (math.cos(b + .9) * 2.4, 13.2, math.sin(b + .9) * 2.4), (math.cos(b + 1.1) * 5.0, 15, math.sin(b + 1.1) * 5.0)], [.28, .5, .62, .55, .42, .28, .06], mix(ROOT, '#5b3c36', .22 * (k % 3)), n=9)
        c = np.array([math.cos(b + .95) * 3.2, 13.6, math.sin(b + .95) * 3.2])
        L = 2.2 + (k * 7 % 5) * .7
        m.tube([c, c - [0, L, 0]], .025, DARK, n=5)
        m.ball(c - [0, L + .3, 0], (.24, .38, .24), AMBER, n=10, m=7, tag='glow')
    for k in range(40):
        a, r = k * 2.4, 1.2 + (k % 9) * .42
        m.ball((math.cos(a) * r, .12 + max(0, 2.6 - r) * .5, math.sin(a) * r), (.3, .1, .26), mix(MOSS, LEAF, m.r.random()), n=7, m=4)
    for k in range(20):
        a = k * math.tau / 20
        m.rock((math.cos(a) * 6.1, .22, math.sin(a) * 6.1), (1.9, .46, .55), STONE, R=rot('y', -math.degrees(a) + 90), jitter=.06)
    m.solid((0, 3, 0), (4.4, 6, 4.4))
    for k in range(8):
        a = k * math.tau / 8
        m.solid((math.cos(a) * 6.0, .22, math.sin(a) * 6.0), (4.8, .46, .6), 90 - math.degrees(a))
    for k in (0, 2, 4, 6):
        a = (k + .5) * math.tau / 8
        m.spot('seat', (math.cos(a) * 6.1, .47, math.sin(a) * 6.1), math.degrees(math.atan2(math.cos(a), math.sin(a))), h=.47)
    m.spot('lamp', (0, 9, 3.4), tall=True)
    m.spot('thing', (0, 1.3, 2.5), id='heart', use='tree')


def market_hall(m):
    """市場大棚：十二根柱子撐起的屋頂，四面開放。"""
    w, d = 15, 9
    for x in (-7, -3.5, 0, 3.5, 7):
        for z in (-4, 4):
            m.rock((x, .2, z), (.55, .5, .55), STONE)
            m.beam((x, .4, z), (x, 3.9, z), .3, .3, WOOD)
            m.solid((x, 2, z), (.5, 4, .5))
            for s in (-1, 1):
                m.beam((x, 3.0, z), (x + s * .9, 3.85, z), .14, .14, DARK)
    for z in (-4, 4):
        m.beam((-7.4, 3.95, z), (7.4, 3.95, z), .28, .28, DARK)
    for x in (-7, -3.5, 0, 3.5, 7):
        m.beam((x, 3.95, -4.2), (x, 3.95, 4.2), .24, .24, WOOD)
        m.beam((x, 3.95, 0), (x, 6.3, 0), .2, .2, WOOD)
    with m.at((0, 4.0, 0)):
        tiles(m, w + 1, d + 1.4, 3.0, 12, 30, '#8a4f42')
    for x in (-5.2, 0, 5.2):
        lantern(m, (x, 3.1, 0), 1.3)
        m.spot('lamp', (x, 3.0, 0), tall=True)


def wall_seg(m):
    with m.at((0, 0, 0)):
        m.box((0, 2.9, 0), (10, 5.8, 1.3), mix(STONE, '#6f6470', .15), bevel=0, jitter=.01)
        for z, yaw in ((.66, 0), (-.66, 180)):
            with m.at((0, 0, z), yaw):
                for k in range(34):
                    m.rock((m.r.uniform(-4.6, 4.6), m.r.uniform(.2, 5.5), 0), (m.r.uniform(.5, .95), m.r.uniform(.28, .42), .12), mix(STONE, m.r.choice(['#6f6470', '#b8a488', '#8a8f80']), .3), jitter=.06, bevel=.02)
    for k in range(6):
        m.rock((-4.2 + k * 1.68, 6.2, .45), (.95, .85, .4), STONE)
    m.solid((0, 3, 0), (10.1, 6, 1.4))


def tower(m):
    m.lathe([(3.1, 0), (2.9, .8), (2.7, 8.6), (3.1, 9.0), (3.1, 10.2), (2.8, 10.2)], mix(STONE, '#6f6470', .1), n=14, smooth=False)
    for k in range(46):
        a, y = m.r.uniform(0, math.tau), m.r.uniform(.4, 8.4)
        m.rock((math.cos(a) * 2.78, y, math.sin(a) * 2.78), (.8, .36, .2), mix(STONE, m.r.choice(['#6f6470', '#b8a488']), .35), R=rot('y', 90 - math.degrees(a)), jitter=.06)
    m.lathe([(3.5, 10.0), (2.2, 12.2), (.05, 15.6)], '#4f6f8a', n=14, smooth=False)
    for k in range(4):
        a = k * math.pi / 2 + .78
        m.box((math.cos(a) * 2.75, 6.2, math.sin(a) * 2.75), (.45, 1.1, .1), '#ffd79a', R=rot('y', 90 - math.degrees(a)), bevel=0, tag='glass', jitter=0)
    m.beam((0, 15.4, 0), (0, 17.2, 0), .05, .05, IRON)
    m.sway = lambda q: .35 * max(0, q[0])
    m.add([(0, 17.1, 0), (1.3, 16.8, 0), (0, 16.3, 0), (0, 17.1, .01), (1.3, 16.8, .01), (0, 16.3, .01)], [(0, 2, 1), (3, 4, 5)], RED)
    m.sway = None
    m.solid((0, 3, 0), (5, 6, 5))
    m.solid((0, 3, 0), (5, 6, 5), 45)


def bridge(m):
    """沿 X 方向跨過運河，長 13。"""
    n = 26
    rise = lambda x: .95 * max(0, min(1, (6.5 - abs(x)) / 4))
    for i in range(n):
        x = -6.5 + (i + .5) * .5
        m.rock((x, rise(x) - .2, 0), (.49, .4, 4.9), mix(STONE, m.r.choice(['#c8ad84', '#7c7078', '#b59a7c']), .4), bevel=.02, jitter=.06)
        for s in (-1, 1):
            m.rock((x, rise(x) + .42, s * 2.45), (.5, .84, .34), mix(STONE, m.r.choice(['#6f6470', '#b8a488']), .25), jitter=.06, bevel=.02)
    for s in (-1, 1):
        for k in range(11):
            a = math.pi * (k + .5) / 11
            m.rock((math.cos(a) * 3.3, -1.5 + math.sin(a) * 1.9, s * 2.3), (.9, .5, .5), mix(STONE, '#d8c3a0', .2), R=rot('z', math.degrees(a) - 90), jitter=.06)
        for x in (-6.2, 6.2):
            m.rock((x, .65, s * 2.45), (.6, 1.3, .6), STONE)
            lantern(m, (x, 1.55, s * 2.45), 1.1)
        m.solid((0, 1.1, s * 2.45), (13, 2.2, .4))
    m.spot('lamp', (6.2, 1.6, 2.6), tall=True)
    m.spot('lamp', (-6.2, 1.6, -2.6), tall=True)


def parapet(m):
    for k in range(9):
        m.rock((-2.2 + k * .555, .4, 0), (.55, .84, .36), mix(STONE, m.r.choice(['#6f6470', '#b8a488']), .25), jitter=.06, bevel=.025)
    m.solid((0, .6, 0), (5.02, 1.2, .4))


def terrace_wall(m):
    m.box((0, 1.15, -.3), (5, 2.5, .6), mix(STONE, '#6f6470', .15), bevel=0, jitter=.01)
    for k in range(20):
        m.rock((m.r.uniform(-2.2, 2.2), m.r.uniform(.2, 2.2), .02), (m.r.uniform(.5, .9), .34, .14), mix(STONE, m.r.choice(['#6f6470', '#b8a488', '#8a8f80']), .3), jitter=.06, bevel=.02)
    for k in range(9):
        m.rock((-2.2 + k * .555, 2.8, -.2), (.54, .8, .3), STONE, jitter=.06)
    m.solid((0, 1.6, -.3), (5.02, 3.3, .6))


def stairs(m):
    """往 +Z 下降：y 2.4 到 0，長 5.6，寬 6。"""
    for k in range(14):
        y = 2.4 - k * 2.4 / 14
        m.rock((0, y / 2 - .1, -2.8 + (k + .5) * .4), (6, y + .2, .42), mix(STONE, '#d8c3a0', .15 + .1 * (k % 2)), bevel=.02, jitter=.04)
    for s in (-1, 1):
        m.beam((s * 3.1, 2.75, -2.9), (s * 3.1, .55, 2.9), .34, .5, STONE)
        m.solid((s * 3.1, 1.6, 0), (.3, 3.2, 5.8))


def tree(m):
    m.tube([(0, -.2, 0), (.08, 1.3, .05), (-.1, 2.8, .1), (.15, 4.2, 0)], [.42, .3, .24, .14], ROOT, n=9)
    for a, y in ((.5, 2.4), (2.6, 2.9), (4.4, 3.2)):
        m.tube([(0, y, 0), (math.cos(a) * 1.1, y + .9, math.sin(a) * 1.1)], [.16, .06], ROOT, n=7)
    for k in range(5):
        a = k * 1.26
        m.tube([(math.cos(a) * .9, -.1, math.sin(a) * .9), (math.cos(a) * .35, .25, math.sin(a) * .35), (0, .9, 0)], [.06, .15, .2], ROOT, n=6)
    top = m.tf[-1][1][1]
    m.sway = lambda q: .09 * max(0, (q[1] - 2.5) / 3)
    for k in range(20):
        a, r = k * 2.4, .5 + (k % 5) * .36
        clump(m, (math.cos(a) * r, 4.2 + (k * 7 % 10) * .2 - r * .3, math.sin(a) * r), m.r.uniform(.75, 1.15), mix(mix(LEAF, '#4f7a4a', m.r.random()), '#d8a94a', m.r.random() * .5))
    m.sway = None
    m.solid((0, 1.5, 0), (.75, 3, .75))


def clump(m, p, size, c):
    """一團葉子：不規則的內層，外面插著往外翹的葉片，輪廓才不會像氣球。"""
    s = np.broadcast_to(np.asarray(size, float), (3,))
    at = len(m.P)
    m.ball(p, s * (.9 if not PLAIN[0] else 1), mix(c, '#2f3a2a', .16), n=8, m=5, grad=.3)
    for i in range(at, len(m.P)):
        q = np.asarray(m.P[i], float) - np.asarray(m.tf[-1][1])
        k = math.sin(q[0] * 7.3 + q[1] * 3.1) * math.sin(q[2] * 6.1 - q[1] * 4.7)
        m.P[i] = np.asarray(m.P[i], float) + (q - np.asarray(p, float)) * .17 * k
    if PLAIN[0]:
        return
    for k in range(21):
        y = 1 - 2 * (k + .5) / 21
        a, r = k * 2.4 + p[0] * 5, math.sqrt(1 - y * y)
        o = np.array([math.cos(a) * r, y, math.sin(a) * r])
        side = np.cross(o, [0, 1, 0]) + np.array([1e-3, 0, 0])
        side /= np.linalg.norm(side)
        up = np.cross(side, o)
        l = m.r.uniform(.3, .46) * (.6 + .4 * float(s.mean()))
        tilt = m.r.uniform(-.7, .7)
        d = up * math.cos(tilt) * (1 if m.r.random() < .35 else -1) + side * math.sin(tilt)
        w = np.cross(o, d)
        b = np.asarray(p, float) + o * s * .86
        v = [b - d * l * .5, b + w * l * .36 + o * l * .2, b + d * l * .9 + o * l * .62, b - w * l * .36 + o * l * .2]
        m.add(v, [(3, 2, 1, 0)], mix(c, '#fff0b0' if y > 0 else '#2f3a2a', m.r.uniform(.02, .22)), jitter=0, uv=[(0, 0)] * 4)


def crown(m, n, f, sway=.09, low=2.5):
    """樹冠：f(k) 回傳位置、大小與顏色，越高擺得越多。"""
    m.sway = lambda q: sway * max(0, (q[1] - low) / 3)
    for k in range(n):
        p, size, c = f(k)
        clump(m, p, size, c)
    m.sway = None


def roots(m, r=.9, c=ROOT, n=4):
    for k in range(n):
        a = k * math.tau / n + .4
        m.tube([(math.cos(a) * r, -.15, math.sin(a) * r), (math.cos(a) * r * .4, .2, math.sin(a) * r * .4), (0, .8, 0)], [.05, .12, .17], c, n=6)


def poplar(m):
    """白楊：又高又瘦，遠遠就認得出來。"""
    m.tube([(0, -.2, 0), (.05, 2, 0), (0, 5, 0), (.05, 7.6, 0)], [.28, .2, .13, .04], '#8a7a68', n=8)
    roots(m, .6, '#8a7a68')
    crown(m, 17, lambda k: ((math.cos(k * 2.4) * .3, 1.9 + k * .37, math.sin(k * 2.4) * .3), (.72 - abs(k - 6) * .035, .8, .72 - abs(k - 6) * .035), mix('#6f8f3e', '#a8b84a', m.r.random())), .07, 2)
    m.solid((0, 1.5, 0), (.5, 3, .5))


def birch(m):
    """白樺：三根白樹幹，葉子疏。"""
    for a, h, l in ((.3, 5.2, .5), (2.5, 4.6, .6), (4.4, 5.6, .35)):
        x, z = math.cos(a) * .25, math.sin(a) * .25
        m.tube([(x, -.2, z), (x * 2, h * .5, z * 2), (x * 2 + math.cos(a) * l, h, z * 2 + math.sin(a) * l)], [.15, .11, .04], '#ece4d6', n=8)
        for k in range(6):
            y = .5 + k * .62
            m.box((x * (1 + y / h * 2) + math.cos(a + k) * .1, y, z * (1 + y / h * 2) + math.sin(a + k) * .1), (.16, .05, .16), '#4a4248', bevel=0)
    crown(m, 18, lambda k: ((math.cos(k * 2.4) * (.4 + (k % 4) * .36), 3.5 + (k * 7 % 9) * .3, math.sin(k * 2.4) * (.4 + (k % 4) * .36)), m.r.uniform(.4, .66), mix('#a8b84a', '#e8c860', m.r.random())), .12)
    m.solid((0, 1.5, 0), (.8, 3, .8))


def willow(m):
    """垂柳：枝條垂到水邊。"""
    m.tube([(0, -.2, 0), (.15, 1.2, 0), (-.05, 2.5, .1), (.1, 3.5, 0)], [.46, .34, .26, .16], '#6f5a48', n=9)
    roots(m, 1, '#6f5a48')
    crown(m, 9, lambda k: ((math.cos(k * 2.4) * (k % 3) * .55, 4.1 + (k % 4) * .24, math.sin(k * 2.4) * (k % 3) * .55), m.r.uniform(.7, .95), mix('#8fa84a', '#6f8a3e', m.r.random())), .05)
    m.sway = lambda q: .32 * max(0, (4.2 - q[1]) / 3.4)
    for k in range(26):
        a, r = k * 2.4, 1.15 + (k % 4) * .28
        y, e, c = 4.2 - (k % 4) * .1, m.r.uniform(.9, 2.0), mix('#9ab050', '#7a9440', m.r.random())
        x, z = math.cos(a), math.sin(a)
        pts = [(x * r * .8, y, z * r * .8), (x * r * 1.15, y - .7, z * r * 1.15), (x * r * 1.22, e, z * r * 1.22)]
        m.tube(pts, [.17, .15, .03], c, n=5, flat=.5)
    m.sway = None
    m.solid((0, 1.5, 0), (.75, 3, .75))


def blossom(m):
    """花樹：整棵粉白。"""
    m.tube([(0, -.2, 0), (-.15, 1.0, .05), (.12, 2.0, -.05), (0, 2.8, 0)], [.34, .25, .2, .12], '#5a4440', n=8)
    for a in (.4, 2.3, 4.5):
        m.tube([(0, 1.9, 0), (math.cos(a) * .8, 2.8, math.sin(a) * .8), (math.cos(a) * 1.5, 3.2, math.sin(a) * 1.5)], [.13, .08, .03], '#5a4440', n=6)
    roots(m, .7, '#5a4440')
    crown(m, 21, lambda k: ((math.cos(k * 2.4) * (.4 + (k % 5) * .36), 3.1 + (k * 7 % 8) * .17 - (k % 5) * .1, math.sin(k * 2.4) * (.4 + (k % 5) * .36)), m.r.uniform(.5, .82), mix('#f0b8c4', '#fdf0ea', m.r.random())), .11, 2)
    m.solid((0, 1.2, 0), (.6, 2.4, .6))


def pine(m):
    """墨松：一層一層，長在老房子旁邊。"""
    m.tube([(0, -.2, 0), (0, 6.4, 0)], [.3, .06], '#5a4038', n=8)
    roots(m, .8, '#5a4038')
    for k in range(6):
        y, r, c = 1.5 + k * .82, 1.75 - k * .25, mix('#3f6048', '#5f7a4a', k / 7)
        m.sway = lambda q: .05 * max(0, (q[1] - 2) / 3)
        m.lathe([(r, y - .25), (r * .55, y + .25), (.06, y + 1.15)], c, n=9, smooth=False, close=(False, False))
        m.lathe([(.06, y + .1), (r, y - .25)], mix(c, '#20302a', .5), n=9, smooth=False, close=(False, False))
    m.sway = None
    m.solid((0, 1.5, 0), (.55, 3, .55))


def maple(m):
    """紅葉樹：工坊區的煤灰裡最亮的東西。"""
    m.tube([(0, -.2, 0), (.1, 1.2, 0), (-.05, 2.6, .1), (.1, 3.6, 0)], [.36, .27, .2, .1], '#4f3c36', n=8)
    for a, y in ((.9, 2.0), (3.0, 2.3), (5.0, 2.6)):
        m.tube([(0, y, 0), (math.cos(a) * 1.2, y + .8, math.sin(a) * 1.2)], [.13, .05], '#4f3c36', n=6)
    roots(m, .8, '#4f3c36')
    crown(m, 19, lambda k: ((math.cos(k * 2.4) * (.45 + (k % 5) * .38), 3.6 + (k * 7 % 9) * .19 - (k % 5) * .1, math.sin(k * 2.4) * (.45 + (k % 5) * .38)), (m.r.uniform(.6, .9), m.r.uniform(.42, .6), m.r.uniform(.6, .9)), mix('#c9482a', '#e8a03a', m.r.random())), .1)
    m.solid((0, 1.5, 0), (.65, 3, .65))


# ---- 各區的路燈 ----
def lampcraft(m):
    """鐵管與火焰籠。"""
    m.lathe([(.2, 0), (.2, .25), (.1, .32), (.085, 2.5)], '#5a4a48', n=9, smooth=False)
    for y in (.8, 1.6, 2.3):
        m.lathe([(.12, y), (.13, y + .04), (.12, y + .1)], '#a8603c', n=9, close=(False, False))
    m.lathe([(.06, 2.5), (.2, 2.62), (.2, 2.66), (.1, 2.66)], IRON, n=9)
    m.ball((0, 2.86, 0), (.11, .19, .11), '#ff9a40', n=8, m=6, tag='glow')
    for k in range(6):
        a = k * 1.047
        m.tube([(math.cos(a) * .19, 2.65, math.sin(a) * .19), (math.cos(a) * .24, 2.9, math.sin(a) * .24), (math.cos(a) * .08, 3.16, math.sin(a) * .08)], .014, IRON, n=4)
    m.lathe([(.12, 3.14), (.001, 3.26)], IRON, n=8)
    m.spot('lamp', (0, 2.85, 0), tall=True)
    m.solid((0, 1.2, 0), (.3, 2.4, .3))


def lampriver(m):
    """繫船柱、繩子與船燈。"""
    m.tube([(0, -.2, 0), (.03, 2.9, 0)], [.13, .1], '#8a7460', n=8)
    for k in range(5):
        m.tube([(math.cos(a) * .135, .9 + k * .045, math.sin(a) * .135) for a in np.linspace(0, math.tau, 9)], .025, '#d8c8a0', n=4)
    m.beam((0, 2.75, 0), (0, 2.75, .62), .08, .08, '#8a7460')
    m.tube([(0, 2.35, 0), (0, 2.72, .36)], .03, '#8a7460', n=5)
    m.tube([(0, 2.72, .52), (0, 2.56, .52)], .012, IRON, n=4)
    m.ball((0, 2.36, .52), (.13, .16, .13), '#ffd080', n=10, m=7, tag='glow')
    for y in (2.28, 2.44):
        m.lathe([(.135, y), (.15, y + .012), (.135, y + .025)], '#2f6a70', c=(0, 0, .52), n=10, close=(False, False))
    m.lathe([(.09, 2.5), (.06, 2.57), (.001, 2.58)], '#2f6a70', c=(0, 0, .52), n=9)
    m.spot('lamp', (0, 2.36, .52), tall=True)
    m.solid((0, 1.2, 0), (.28, 2.4, .28))


def lamphill(m):
    """白石柱與圓燈。"""
    m.lathe([(.2, 0), (.2, .14), (.13, .2), (.1, .4), (.085, 2.1), (.15, 2.2), (.17, 2.28)], '#e6dcc8', n=10, smooth=False)
    m.ball((0, 2.5, 0), .2, '#ffe0a0', n=12, m=8, tag='glow')
    m.lathe([(.09, 2.68), (.05, 2.75), (.02, 2.95), (.001, 2.98)], P.BRASS, n=8)
    m.spot('lamp', (0, 2.5, 0), tall=True)
    m.solid((0, 1.2, 0), (.34, 2.4, .34))


def lampfarm(m):
    """竹竿挑著紙燈籠。"""
    m.tube([(0, -.2, 0), (.02, 2.4, 0), (.05, 2.95, .2), (.03, 2.9, .5)], [.055, .045, .03, .02], '#b99a58', n=7)
    for y in (.5, 1.1, 1.7, 2.2):
        m.lathe([(.055, y), (.065, y + .02), (.055, y + .04)], '#8a7040', n=7, close=(False, False))
    m.tube([(.03, 2.9, .5), (.03, 2.72, .5)], .008, DARK, n=4)
    m.lathe([(.06, 2.7), (.17, 2.6), (.2, 2.46), (.17, 2.32), (.06, 2.22)], '#ffc468', c=(.03, 0, .5), n=10, tag='glow')
    for y, q in ((2.7, .07), (2.21, .07)):
        m.lathe([(q, y - .015), (q + .01, y), (q, y + .015)], '#8a4a34', c=(.03, 0, .5), n=9)
    m.spot('lamp', (.03, 2.46, .5), tall=True)
    m.solid((0, 1.2, 0), (.2, 2.4, .2))


def lamproot(m):
    """彎根上長著發光的菇。"""
    m.tube([(.1, -.2, -.1), (-.06, .8, 0), (.05, 1.7, .05), (0, 2.35, .3), (0, 2.3, .62)], [.19, .13, .11, .08, .03], ROOT, n=8)
    roots(m, .55)
    for x, y, z, s in ((0, 2.16, .6, 1.25), (.13, 1.75, .12, .7), (-.15, 1.3, .06, .6), (.02, 2.46, .28, .6)):
        m.lathe([(.035 * s, y - .1 * s), (.03 * s, y)], '#eadcc0', c=(x, 0, z), n=7)
        m.lathe([(.16 * s, y - .02 * s), (.13 * s, y + .06 * s), (.001, y + .12 * s)], '#ffcf70', c=(x, 0, z), n=10, tag='glow')
    m.spot('lamp', (0, 2.1, .6), tall=True)
    m.solid((0, 1.1, 0), (.34, 2.2, .34))


def lamptower(m):
    """一根柱子掛三盞，各家各掛各的。"""
    m.box((0, 1.45, 0), (.14, 3.1, .14), '#5a4440', bevel=.01)
    for k, (y, a, c) in enumerate(((2.85, 0, '#ffb860'), (2.45, 2.3, '#ffd890'), (2.15, 4.2, '#ff9a60'))):
        x, z = math.sin(a) * .42, math.cos(a) * .42
        m.beam((0, y + .22, 0), (x, y + .26, z), .05, .05, '#5a4440')
        m.tube([(x, y + .25, z), (x, y + .12, z)], .01, IRON, n=4)
        m.box((x, y, z), (.17, .23, .17), c, bevel=0, tag='glow', jitter=0)
        m.box((x, y + .13, z), (.23, .04, .23), ['#b94a4a', '#3f7a76', '#6a5a9a'][k], bevel=.006)
        m.box((x, y - .13, z), (.2, .03, .2), '#4a3a38', bevel=0)
    m.spot('lamp', (0, 2.5, .2), tall=True)
    m.solid((0, 1.2, 0), (.24, 2.4, .24))


def windmill(m):
    m.lathe([(3.0, 0), (2.8, .7), (2.0, 7.5), (1.9, 7.8)], '#d8c8a8', n=12, smooth=False)
    m.lathe([(2.3, 7.7), (1.6, 9.2), (.1, 10.8)], '#8a4f42', n=12, smooth=False)
    with m.at((0, 0, 2.78)):
        K.door_closed(m, 1.1, 2.1, '#6b4636')
    for y, r in ((3.6, 2.5), (5.8, 2.24)):
        for a in (40, 140, 270):
            q = math.radians(a)
            m.box((math.cos(q) * r, y, math.sin(q) * r), (.7, .9, .12), '#ffd79a', R=rot('y', 90 - a), bevel=0, tag='glass', jitter=0)
    m.beam((0, 7.7, 1.4), (0, 7.7, 2.9), .3, .3, DARK)
    m.solid((0, 3, 0), (4.6, 6, 4.6))
    m.solid((0, 3, 0), (4.6, 6, 4.6), 45)


def sails(m):
    """原點在轉軸，面向 +Z。"""
    m.ball((0, 0, 0), .28, DARK, n=10, m=7)
    for k in range(4):
        R = rot('z', k * 90)
        m.beam((0, 0, 0), R @ np.array([0, 5.2, 0]), .16, .12, WOOD)
        for y in np.arange(1.2, 5.2, .55):
            m.beam(R @ np.array([.0, y, .02]), R @ np.array([1.15, y, .02]), .05, .04, WOOD, bevel=0)
        v = [R @ np.array(p, float) for p in ((.1, 1.1, .05), (1.15, 1.1, .05), (1.15, 5.1, .05), (.1, 5.1, .05))]
        m.add(v + [q - [0, 0, .02] for q in v], [(0, 1, 2, 3), (7, 6, 5, 4)], CREAM)


def boat(m):
    rows = []
    for z, w, y in ((-2.0, .12, .55), (-1.5, .5, .38), (-.5, .68, .3), (.7, .66, .3), (1.6, .45, .4), (2.1, .1, .62)):
        rows.append([(-w, y + .05, z), (-w * .6, -.05, z), (0, -.14, z), (w * .6, -.05, z), (w, y + .05, z), (w * .88, y, z), (w * .5, .06, z), (0, .0, z), (-w * .5, .06, z), (-w * .88, y, z)])
    m.loft(rows, '#8a5f45', smooth=False)
    for z in (-.7, .7):
        m.box((0, .26, z), (1.15, .05, .26), OAK if False else '#a8754c', bevel=.006)
    with m.at((.1, .05, 1.2), 30):
        P.sack(m)
    m.beam((.8, .45, -.9), (-.5, .2, 1.0), .05, .05, '#c79a66')


def signpost(m):
    m.beam((0, 0, 0), (0, 2.7, 0), .13, .13, DARK)
    for y, yaw, c in ((2.4, 12, TEAL), (2.05, 104, '#b9782f'), (1.7, -80, RED)):
        R = rot('y', yaw)
        m.add([R @ np.array(p, float) + [0, y, 0] for p in ((.05, -.13, .03), (.95, -.13, .03), (1.12, 0, .03), (.95, .13, .03), (.05, .13, .03), (.05, -.13, -.03), (.95, -.13, -.03), (1.12, 0, -.03), (.95, .13, -.03), (.05, .13, -.03))],
              [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)], c)
    m.solid((0, 1.2, 0), (.2, 2.4, .2))


def fountain(m):
    m.lathe([(2.0, 0), (2.1, .1), (2.1, .55), (1.85, .6), (1.8, .3), (.001, .3)], STONE, n=16, smooth=False)
    m.lathe([(.001, .46), (1.82, .46)], '#5b9aa0', n=16)
    m.lathe([(.35, .3), (.25, 1.2), (.9, 1.5), (.85, 1.55), (.2, 1.45), (.15, 2.2), (.3, 2.4), (.001, 2.6)], STONE, n=12, smooth=False)
    m.lathe([(.001, 1.53), (.84, 1.53)], '#7fb8bc', n=12)
    m.solid((0, .4, 0), (3.6, .8, 3.6))
    m.solid((0, .4, 0), (3.6, .8, 3.6), 45)
    m.spot('thing', (0, .6, 1.85), id='fountain', use='wash')


def banner_pole(m):
    m.beam((0, 0, 0), (0, 4.6, 0), .1, .1, DARK)
    m.beam((0, 4.3, 0), (0, 4.3, .9), .06, .06, DARK)
    m.sway = lambda q: .12 * max(0, 4.3 - q[1])
    for k in range(6):
        y = 4.28 - k * .38
        m.add([(0, y, .1), (0, y, .85), (0, y - .38, .85), (0, y - .38, .1), (.012, y, .1), (.012, y, .85), (.012, y - .38, .85), (.012, y - .38, .1)], [(0, 1, 2, 3), (7, 6, 5, 4)], TEAL if k % 5 else '#e8c67a')
    m.sway = None
    m.solid((0, 1.5, 0), (.2, 3, .2))


def hedge(m):
    for k in range(26):
        m.ball((m.r.uniform(-1.2, 1.2), m.r.uniform(.25, .85), m.r.uniform(-.2, .2)), m.r.uniform(.2, .32), mix(LEAF, '#4f7a4a', m.r.random()), n=7, m=5)
    m.solid((0, .5, 0), (2.6, 1, .6))


def garden_wall(m):
    K.stone_wall(m, 3, 1.9, t=.35)
    m.solid((0, 1, 0), (3, 2.2, .4))


def crops(m):
    m.box((0, .06, 0), (3, .14, 1.2), '#7a5840', bevel=.03)
    for x in np.arange(-1.3, 1.4, .33):
        for z in (-.32, .32):
            c = m.r.choice([LEAF, '#8fa84a', '#6f8f4a'])
            for _ in range(4):
                m.ball((x + m.r.gauss(0, .05), .2 + m.r.random() * .1, z + m.r.gauss(0, .05)), (.09, .05, .09), c, n=6, m=4)
            if m.r.random() < .4:
                m.ball((x, .16, z), .06, m.r.choice(['#d9783c', '#a8483a', '#e8dcb0']), n=7, m=5)


def arch(m):
    """街口的石拱，跨 5.4。"""
    K.gate_arch.__wrapped__ if False else None
    for s in (-1, 1):
        with m.at((s * 3.3, 0, 0)):
            K.stone_wall(m, 1.2, 5.6, t=1.3)
            m.solid((0, 2.8, 0), (1.2, 5.6, 1.3))
    for k in range(13):
        a = math.pi * (k + .5) / 13
        m.rock((math.cos(a) * 2.75, 3.0 + math.sin(a) * 1.6, 0), (.62, .5, 1.32), mix(STONE, '#d8c3a0', .25), R=rot('z', math.degrees(a) - 90), jitter=.06)
    with m.at((0, 4.9, 0)):
        K.stone_wall(m, 7.9, 1.1, t=1.2)


def washline(m):
    for s in (-1, 1):
        m.beam((s * 2.2, 0, 0), (s * 2.2, 2.15, 0), .08, .08, DARK)
        m.beam((s * 2.2, 2.0, -.35), (s * 2.2, 2.0, .35), .05, .05, DARK)
    for z in (-.3, .3):
        with m.at((0, 2.05, z)):
            P.laundry(m, 4.4, 5)


def scaffold(m):
    for x in (-1.7, 0, 1.7):
        for z in (-.5, .5):
            m.tube([(x, 0, z), (x, 3.9, z)], .045, '#a8754c', n=6)
    for y in (1.9, 3.5):
        for z in (-.25, .02, .28):
            m.box((0, y, z), (3.8, .05, .25), '#b98a5c', bevel=0, jitter=.08)
        for z in (-.5, .5):
            m.tube([(-1.9, y - .05, z), (1.9, y - .05, z)], .035, '#a8754c', n=6)
    m.tube([(-1.7, .1, .5), (0, 1.9, .5)], .03, '#a8754c', n=5)
    m.box((0, 1.5, -.95), (4.0, 3.0, .3), '#cdbb98', bevel=0, jitter=0)
    for k in range(22):
        m.rock((m.r.uniform(-1.8, 1.8), m.r.uniform(.2, 2.3), -.8), (.5, .26, .08), mix(STONE, '#b0603f', m.r.random() * .7), bevel=0)
    m.solid((0, 1.5, -.95), (4, 3, .35))
    with m.at((-1.0, 1.93, 0)):
        P.bucket(m)


def mural(m):
    m.box((0, 1.35, 0), (3.6, 2.7, .28), '#d9cbb0', bevel=.02, jitter=0)
    m.solid((0, 1.3, 0), (3.6, 2.6, .35))
    z = .15
    sky = ['#7fc0c0', '#9fd0c4', '#f0d9a0', '#efb070']
    for k, c in enumerate(sky):
        m.box((0, 2.35 - k * .3, z), (3.3, .3, .01), c, bevel=0, jitter=0)
    for k in range(13):
        h = .35 + (k * 7 % 5) * .16
        x = -1.5 + k * .25
        m.box((x, .55 + h / 2, z + .01), (.22, h, .012), m.r.choice([RED, '#c98a45', TEAL, '#e8c67a', '#6b5a86', '#f0e0c0']), bevel=0, jitter=0)
        m.add([(x - .14, .55 + h, z + .02), (x + .14, .55 + h, z + .02), (x, .75 + h, z + .02)], [(0, 1, 2)], DARK, jitter=0)
    for k in range(4):
        m.tube([(-1.6 + k * .3, 2.55, z + .02), (-.6 + k * .5, 2.2 - k * .1, z + .02), (1.5, 2.5 - k * .2, z + .02)], .035, ROOT, n=4)
    m.box((1.25, 1.1, z + .005), (.8, 1.3, .012), '#d9cbb0', bevel=0, jitter=0)


def tent(m):
    top = (0, 2.7, 0)
    n = 8
    for k in range(n):
        a, b = k * math.tau / n, (k + 1) * math.tau / n
        if k in (1, 2):
            continue
        c = ['#6b3f6f', '#d8a84a'][k % 2]
        p, q = (math.cos(a) * 1.25, 0, math.sin(a) * 1.05), (math.cos(b) * 1.25, 0, math.sin(b) * 1.05)
        m.add([p, q, top, (p[0] * .96, .01, p[2] * .96), (q[0] * .96, .01, q[2] * .96), (0, 2.66, 0)], [(0, 2, 1), (3, 4, 5)], c)
    m.ball((0, 2.75, 0), .09, AMBER, n=8, m=6, tag='glow')
    m.spot('lamp', (0, 1.8, .6), tall=True)
    m.solid((0, 1, -.5), (1.8, 2, .9))


def caps(m):
    for k in range(6):
        a, r = k * 2.4, .16 * k
        h = .5 + (k * 5 % 4) * .28
        p = np.array([math.cos(a) * r, 0, math.sin(a) * r])
        m.lathe([(.09, 0), (.06, h * .6), (.07, h)], '#eadcc0', c=p, n=9)
        m.lathe([(.07, h - .04), (.34 + .05 * (k % 3), h - .06), (.26, h + .12), (.001, h + .2)], m.r.choice(['#b9583f', '#d8a04a', '#7a5a86']), c=p, n=12)
        for j in range(5):
            b = j * 1.26 + k
            m.ball(p + [math.cos(b) * .2, h + .08, math.sin(b) * .2], .035, AMBER if k % 2 else CREAM, n=6, m=4, tag='glow' if k % 2 else 'toon')


def sheep(m):
    for k in range(18):
        m.ball((m.r.gauss(0, .1), .56 + m.r.gauss(0, .07), m.r.uniform(-.34, .32)), m.r.uniform(.14, .19), mix(CREAM, '#fff6e4', m.r.random()), n=8, m=6)
    m.ball((0, .68, .48), (.09, .11, .15), '#4a3a3c', n=10, m=7)
    for s in (-1, 1):
        m.ball((s * .11, .72, .43), (.06, .025, .03), '#4a3a3c', n=7, m=4)
        m.ball((s * .05, .72, .6), .014, CREAM, n=6, m=4)
        for z in (-.22, .22):
            m.tube([(s * .11, .45, z), (s * .11, 0, z)], .03, '#4a3a3c', n=6)
    m.solid((0, .4, 0), (.5, .8, .9))


def catcurl(m):
    c = m.r.choice(['#5a4a48', '#d98a45', '#b8a890'])
    m.tube([(math.cos(a) * .15, .075, math.sin(a) * .13) for a in np.linspace(.3, 5.2, 12)], [.05, .075, .088, .092, .092, .09, .085, .08, .07, .055, .05, .035], c, n=9, flat=.95)
    m.ball((.14, .085, .055), (.06, .052, .056), c, n=10, m=7)


STREET = dict(washline=washline, scaffold=scaffold, mural=mural, tent=tent, caps=caps, sheep=sheep, catcurl=catcurl, longtable=lambda m: (P.table_long(m, 2.0), [P.PROPS['plate'](m) if False else None for _ in ()]),
              barrel=P.barrel, crate=P.crate, fruit=lambda m: P.crate_fruit(m, '#d6503a'), greens=lambda m: P.crate_fruit(m, '#8fa84a'), sack=P.sack, sackopen=P.sack_open, bench=P.bench, stall=P.stall, cart=P.cart, well=K.well, lamp=K.lamp_post, planter=P.planter,
              pot=lambda m: P.pot_plant(m, 1, '#e0623a'), pot2=lambda m: P.pot_plant(m, 1.3, '#f0b84a'), notice=P.notice_board, laundry=lambda m: P.laundry(m, 5, 6), pennants=lambda m: P.pennants(m, 6.4, 11), hay=P.hay, firewood=P.firewood, trough=P.trough, ladder=P.ladder,
              table=P.table_round, stool=lambda m: P.stool(m, .46), bucket=P.bucket, basket=P.basket, broom=P.broom, fishrack=P.fish_rack, wheel=lambda m: P.wheel(m), hatch=K.cellar_hatch,
              signpost=signpost, banner=banner_pole, hedge=hedge, crops=crops, gardenwall=garden_wall, parapet=parapet, boat=boat, lampcraft=lampcraft, lampriver=lampriver, lamphill=lamphill, lampfarm=lampfarm, lamproot=lamproot, lamptower=lamptower)
TREES = dict(tree=tree, poplar=poplar, birch=birch, willow=willow, blossom=blossom, pine=pine, maple=maple)
MARKS = dict(chapel=chapel, heart=heart, hall=market_hall, wallseg=wall_seg, tower=tower, bridge=bridge, terrace=terrace_wall, stairs=stairs, windmill=windmill, sails=sails, fountain=fountain, arch=arch)
SMALL = {'sack', 'sackopen', 'pot', 'bucket', 'basket', 'broom', 'stool', 'fruit', 'greens'}


def low_mark(name):
    m = Model(3)
    if name == 'wallseg':
        m.box((0, 2.9, 0), (10, 5.8, 1.3), mix(STONE, '#6f6470', .15), bevel=0, jitter=0)
        for k in range(6):
            m.box((-4.2 + k * 1.68, 6.2, .45), (.95, .85, .4), STONE, bevel=0, jitter=0)
        return m
    return None


# 骨架細長，減太多面會塌掉
FINE = {'stall', 'cart', 'candystand', 'puppets', 'tent', 'scaffold', 'washline', 'loom', 'fishrack', 'lampcraft', 'lampriver', 'lamphill', 'lampfarm', 'lamproot', 'lamptower'}


def export(out):
    meta, tris = {}, {}
    # 房屋由遊戲依每棟的設計即時蓋出，這裡只做地標、街道道具與家具
    files = {'decor': DECOR, 'marks': MARKS, 'goods': STREET, 'trees': TREES}
    budget = {'decor': (3600, 420), 'marks': (11000, 1800), 'goods': (2600, 260), 'trees': (3800, 420)}
    for group, parts in files.items():
        gs = [Glb(), Glb(), Glb()]
        for i, (name, f) in enumerate(parts.items()):
            m = Model(40 + i)
            f(m)
            meta[name] = dict(solids=m.solids, spots=m.spots)
            a = m.arrays()
            full = len(a['T'])
            if full > 30000:
                a = simplify(a, 26000, .03)
            a = bake_ao(a, strength=.5, reach=.9 if group in ('marks', 'trees') else .3, rays=10, floor=True)
            hi, lo = budget[group]
            lo = 700 if name in FINE else lo
            b = simplify(a, hi, .05) if len(a['T']) > hi else a
            c = simplify(a, lo, .16 if group == 'marks' else .05 if group == 'decor' else .035 if name in FINE else .3 if group == 'trees' else .08) if len(a['T']) > lo else a
            if group == 'trees':
                PLAIN[0] = True
                q = Model(40 + i)
                f(q)
                PLAIN[0] = False
                q = bake_ao(q.arrays(), strength=.5, reach=.9, rays=10, floor=True)
                c = simplify(q, lo, .3) if len(q['T']) > lo else q
            if name in ('hall', 'chapel'):
                PLAIN[0] = True
                q = Model(40 + i)
                f(q)
                PLAIN[0] = False
                q = q.arrays()
                c = bake_ao(simplify(q, 2600, .3) if len(q['T']) > 3200 else q, strength=.45, reach=.9, rays=8)
            gs[0].mesh(name, b)
            gs[1].mesh(name, c)
            far = low_mark(name) if group == 'marks' else None
            d = far.arrays() if far else simplify(a, 420, .5) if group == 'marks' and len(a['T']) > 420 else None
            if name in ('hall', 'chapel'):
                d = c
            if d is not None:
                gs[2].mesh(name, d)
            tris[name] = [full, len(b['T']), len(c['T']), len(d['T']) if d is not None else 0]
        for i, g in enumerate(gs[:3 if group == 'marks' else 2]):
            g.save(out / f'city-{group}{"" if i == 0 else f"-lod{i}"}.glb')
    (out / 'city.json').write_text(json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + '\n')
    return tris
