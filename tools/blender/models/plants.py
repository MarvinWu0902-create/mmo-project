"""十二種植物。頂點帶有擺動量，由遊戲端依風與腳步彎曲。"""
import math

import numpy as np

from forge.mesh import Model, mix, rot

PLANTS = {}


def plant(f):
    PLANTS[f.__name__] = f
    return f


def blade(m, o, d, L, w, color, bend=.3, tip=None):
    o, d = np.asarray(o, float), np.asarray(d, float)
    s = np.cross(d, [0, 1, 0])
    s = s / (np.linalg.norm(s) or 1)
    p = [o, o + [0, L * .55, 0] + d * L * bend * .35, o + [0, L * (1 - bend * .3), 0] + d * L * bend]
    c = np.array([mix(color, '#2f4a3a', .35), mix(color, '#2f4a3a', .35), rgb(color), rgb(color), mix(color, tip or '#fff0b0', .35)])
    m.add([p[0] - s * w, p[0] + s * w, p[1] + s * w * .8, p[1] - s * w * .8, p[2]], [(0, 1, 2, 3), (3, 2, 4)], c, smooth=True)


def rgb(c):
    return mix(c, c, 0)


def leaf(m, o, yaw, pitch, L, w, color):
    R = rot('y', yaw) @ rot('x', pitch)
    v = np.array([(0, 0, 0), (w, .1 * L, .45 * L), (0, .02 * L, L), (-w, .1 * L, .45 * L)]) @ R.T + np.asarray(o, float)
    m.add(v, [(0, 1, 2), (0, 2, 3)], np.array([mix(color, '#2f4a3a', .4), rgb(color), mix(color, '#fff0b0', .25), rgb(color)]), smooth=True)


@plant
def grass(m):
    for k in range(7):
        a = k * 2.4
        blade(m, (math.cos(a) * .05, 0, math.sin(a) * .05), (math.cos(a), 0, math.sin(a)), m.r.uniform(.22, .4), .013, '#9aa04e', .4)


@plant
def wheatgrass(m):
    for k in range(5):
        a = k * 2.4
        d = np.array([math.cos(a), 0, math.sin(a)])
        L = m.r.uniform(.45, .65)
        blade(m, d * .03, d, L, .008, '#c8b15a', .25)
        m.ball(d * (.03 + L * .25) + [0, L * .93, 0], (.014, .05, .014), '#e0c070', n=6, m=4)


@plant
def fern(m):
    for k in range(7):
        a = k / 7 * 360 + m.r.uniform(-12, 12)
        R = rot('y', a)
        for i in range(6):
            t = (i + 1) / 7
            p = R @ np.array([0, .3 * math.sin(t * 2.2), .42 * t])
            for s in (-1, 1):
                leaf(m, p, a + s * 68, 8, .15 * (1.1 - t), .026, '#6f8f4a')


@plant
def clover(m):
    for k in range(9):
        a, r = k * 2.4, .035 * math.sqrt(k)
        p = np.array([math.cos(a) * r, .07 + m.r.uniform(0, .05), math.sin(a) * r])
        for j in range(3):
            leaf(m, p, j * 120 + k * 30, -6, .05, .022, '#7da052')


@plant
def bellflower(m):
    for k in range(4):
        a = k * 1.7
        d = np.array([math.cos(a), 0, math.sin(a)])
        h = m.r.uniform(.28, .42)
        m.tube([d * .02, d * .05 + [0, h * .6, 0], d * .1 + [0, h, 0], d * .14 + [0, h - .03, 0]], [.006, .005, .004, .003], '#6f8f4a', n=4)
        m.lathe([(.004, .02), (.024, .0), (.028, -.035), (.036, -.05)], '#8fa3d8', c=d * .145 + [0, h - .045, 0], n=7, close=(True, False))
        leaf(m, d * .02, k * 97, -25, .18, .022, '#7d9a45')


@plant
def poppy(m):
    for k in range(3):
        a = k * 2.2
        d = np.array([math.cos(a), 0, math.sin(a)]) * .06
        h = m.r.uniform(.3, .46)
        m.tube([d * .3, d + [0, h * .6, 0], d * 1.3 + [0, h, 0]], .005, '#6f8f4a', n=4)
        for j in range(5):
            leaf(m, d * 1.3 + [0, h, 0], j * 72, -38, .065, .032, '#e0623a')
        m.ball(d * 1.3 + [0, h + .008, 0], .014, '#3a2a30', n=6, m=4)
        leaf(m, d * .3, k * 120, -30, .16, .02, '#7d9a45')


@plant
def daisy(m):
    for k in range(5):
        a = k * 2.4
        d = np.array([math.cos(a), 0, math.sin(a)]) * (.03 + .03 * k)
        h = m.r.uniform(.14, .24)
        m.tube([d * .5, d + [0, h, 0]], .004, '#6f8f4a', n=4)
        for j in range(7):
            leaf(m, d + [0, h, 0], j * 51, -12, .038, .011, '#fff6e0')
        m.ball(d + [0, h + .005, 0], (.012, .007, .012), '#f0b84a', n=6, m=4)


@plant
def bush(m):
    for k in range(13):
        p = np.array([m.r.gauss(0, .17), .2 + m.r.uniform(0, .34), m.r.gauss(0, .17)])
        m.ball(p, m.r.uniform(.11, .19), mix('#7d9a45', '#4f7a4a', m.r.random()), n=8, m=5)
    for k in range(9):
        a = k * 2.4
        m.ball((math.cos(a) * .27, .3 + .25 * m.r.random(), math.sin(a) * .27), .022, '#e0623a', n=6, m=4)


@plant
def rootfern(m):
    """高大的捲鬚草，只長在樹根旁。"""
    for k in range(5):
        a = k * 1.26
        d = np.array([math.cos(a), 0, math.sin(a)])
        h = m.r.uniform(.6, .95)
        pts = [d * .03, d * .1 + [0, h * .6, 0], d * .2 + [0, h * .95, 0], d * .3 + [0, h * .93, 0], d * .32 + [0, h * .83, 0], d * .26 + [0, h * .8, 0]]
        m.tube(pts, [.014, .012, .01, .008, .006, .003], '#8fa04c', n=5)
        for t in (.3, .5, .7):
            leaf(m, d * .1 * t + [0, h * t, 0], k * 72 + 60 * (1 if t == .5 else -1), -25, .16, .03, '#7d9a45')


@plant
def ambercap(m):
    """琥珀菇，入夜後發光。"""
    for k in range(5):
        a, r = k * 2.4, .035 * k
        p = np.array([math.cos(a) * r, 0, math.sin(a) * r])
        s = m.r.uniform(.6, 1.15)
        m.lathe([(.014 * s, 0), (.011 * s, .07 * s), (.013 * s, .1 * s)], '#f0dfc0', c=p, n=7)
        m.lathe([(.012 * s, .088 * s), (.05 * s, .095 * s), (.042 * s, .125 * s), (.001, .145 * s)], '#ffb648', c=p, n=9, tag='glow', jitter=0)


@plant
def reed(m):
    for k in range(6):
        a = k * 2.4
        d = np.array([math.cos(a), 0, math.sin(a)])
        h = m.r.uniform(.7, 1.1)
        blade(m, d * .05, d, h, .012, '#8a9a58', .18)
        if k % 2:
            m.ball(d * .07 + [0, h * .86, 0], (.02, .075, .02), '#7d5138', n=7, m=5)


@plant
def sapling(m):
    m.tube([(0, 0, 0), (.02, .5, 0), (-.02, 1.0, .02), (.02, 1.5, 0)], [.045, .036, .026, .01], '#8f674c', n=7)
    for k in range(38):
        a, h = k * 2.4, .7 + k / 38 * .95
        r = .42 * (1.2 - (h - .7))
        o = np.array([math.cos(a) * r * .55, h, math.sin(a) * r * .55])
        leaf(m, o, math.degrees(-a) + 90, m.r.uniform(-25, 20), .2, .055, mix('#9aa84a', '#d8b04a', m.r.random() * .7))


def build():
    out = {}
    for i, (n, f) in enumerate(PLANTS.items()):
        m = Model(i + 3)
        m.sway = lambda q: min(1, max(0, q[1]) * 1.1)
        f(m)
        out[n] = m
    return out
