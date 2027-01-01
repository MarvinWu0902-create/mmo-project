"""生活道具。原點在底部中央，正面朝 +Z；以 m.at() 擺放。"""
import math

import numpy as np

from forge.mesh import mix, rot
from models.tavern import AMBER, DARK, IRON, LEAF, MOSS, STONE, TEAL, WOOD
from models.tavern import barrel as _barrel

PROPS = {}
OAK, BRASS, CLAY, CREAM, RED = '#a8754c', '#c79a50', '#b0603f', '#f0dfb8', '#b9482f'


def prop(f):
    PROPS[f.__name__] = f
    return f


@prop
def barrel(m, r=.3, h=.82):
    _barrel(m, (0, h / 2, 0), r, h)
    m.solid((0, h / 2, 0), (r * 1.7, h, r * 1.7))


@prop
def barrel_lying(m):
    _barrel(m, (0, .32, 0), .3, .82, lay=0)
    for s in (-1, 1):
        m.box((s * .26, .06, 0), (.08, .12, .6), DARK)
    m.lathe([(.022, 0), (.022, .09)], BRASS, c=(.44, .18, 0), R=rot('z', -90), n=7)


@prop
def crate(m, s=.52):
    m.box((0, s / 2, 0), (s, s, s), mix(WOOD, '#d2a56c', .35), bevel=.008)
    for a in (-1, 1):
        for b in (-1, 1):
            m.box((a * s / 2, s / 2, b * s * .44), (.035, s + .02, .08), DARK, bevel=.006)
            m.box((a * s * .44, s / 2, b * s / 2), (.08, s + .02, .035), DARK, bevel=.006)
    m.solid((0, s / 2, 0), (s, s, s))


@prop
def crate_fruit(m, color='#d6503a'):
    for s in (-1, 1):
        for y in (.06, .18):
            m.box((0, y, s * .2), (.56, .1, .025), OAK, bevel=.005, jitter=.1)
            m.box((s * .27, y, 0), (.025, .1, .4), OAK, bevel=.005, jitter=.1)
    m.box((0, .03, 0), (.54, .03, .4), DARK, bevel=0)
    for i in range(20):
        m.ball(((i % 5 - 2) * .1 + m.r.uniform(-.015, .015), .2 + (i >= 15) * .07 + m.r.uniform(0, .03), (i // 5 % 3 - 1) * .11), .052, mix(color, '#f0b84a', m.r.uniform(0, .35)), n=8, m=5)


@prop
def sack(m, color='#cbb083'):
    m.lathe([(.17, 0), (.25, .08), (.24, .3), (.17, .42), (.06, .48), (.1, .56), (.07, .57)], color, n=12)
    m.lathe([(.068, .465), (.078, .48), (.068, .495)], '#8a5a3a', n=10)


@prop
def sack_open(m):
    m.lathe([(.18, 0), (.25, .08), (.23, .28), (.26, .33), (.22, .33), (.2, .27)], '#cbb083', n=12, close=(True, False))
    m.ball((0, .25, 0), (.2, .07, .2), '#dcb96c', n=10, m=6)


@prop
def basket(m, fill='bread'):
    for k in range(5):
        r = .15 + k * .014
        m.tube([(math.cos(a) * r, .03 + k * .045, math.sin(a) * r) for a in np.linspace(0, math.tau, 15)], .026, mix('#b98a4f', DARK, .1 * (k % 2)), n=5)
    m.lathe([(.001, .03), (.15, .03)], DARK, n=10)
    m.tube([(math.cos(a) * .2, .22 + math.sin(a) * .24, 0) for a in np.linspace(0, math.pi, 9)], .016, '#a87a44', n=6)
    for i in range(5 if fill == 'bread' else 9):
        a = i * 2.4
        p = (math.cos(a) * .08, .22 + .02 * (i % 2), math.sin(a) * .08)
        if fill == 'bread':
            m.ball(p, (.1, .055, .05), mix('#c98a45', '#e8c07a', m.r.uniform(0, .4)), n=9, m=5, R=rot('y', i * 70))
        else:
            m.ball(p, .05, m.r.choice([LEAF, '#d9783c', '#a8483a', '#e8dcb0']), n=7, m=5)


@prop
def broom(m):
    m.beam((0, .28, 0), (0, 1.5, 0), .028, .028, '#c79a66', bevel=.006)
    m.lathe([(.13, 0), (.1, .2), (.035, .32)], '#d9b766', n=9, smooth=False)
    m.lathe([(.045, .27), (.052, .29), (.045, .31)], RED, n=8)


@prop
def bucket(m, water=True):
    m.lathe([(.12, 0), (.15, .26), (.135, .26), (.125, .2)], OAK, n=12, smooth=False, close=(True, False))
    for y, r in ((.06, .135), (.2, .15)):
        m.lathe([(r, y - .012), (r + .007, y), (r, y + .012)], IRON, n=12, close=(False, False))
    if water:
        m.lathe([(.001, .2), (.128, .2)], '#5b9aa0', n=12)
    m.tube([(math.cos(a) * .15, .26 + math.sin(a) * .15, 0) for a in np.linspace(0, math.pi, 8)], .007, IRON, n=5)


@prop
def pot_plant(m, s=1., bloom=None):
    m.lathe([(.14 * s, 0), (.21 * s, .18 * s), (.18 * s, .31 * s), (.2 * s, .35 * s), (.16 * s, .34 * s)], CLAY, n=12)
    for i in range(16):
        c = bloom if bloom and i % 3 == 0 else mix(LEAF, '#3e6b4a', m.r.uniform(0, .6))
        m.ball((m.r.gauss(0, .1) * s, (.42 + m.r.uniform(0, .28)) * s, m.r.gauss(0, .1) * s), m.r.uniform(.055, .11) * s, c, n=7, m=4)


@prop
def bench(m, w=1.7):
    m.box((0, .45, 0), (w, .07, .38), mix(WOOD, '#d2a56c', .25))
    for s in (-1, 1):
        m.box((s * w * .38, .21, 0), (.09, .42, .32), DARK)
    m.solid((0, .25, 0), (w, .5, .36))
    for x in (-w * .26, w * .26):
        m.spot('seat', (x, .48, .02), h=.48)


@prop
def table_round(m, r=.52):
    m.lathe([(r, .71), (r + .02, .725), (r + .02, .75), (r, .765), (.001, .765)], mix(WOOD, '#d2a56c', .15), n=16, smooth=False)
    m.lathe([(.07, .1), (.05, .35), (.09, .7)], DARK, n=8)
    for k in range(3):
        a = k * 2.094 + .5
        m.beam((0, .16, 0), (math.cos(a) * r * .75, .03, math.sin(a) * r * .75), .09, .07, DARK)
    m.solid((0, .4, 0), (r * 1.5, .8, r * 1.5))


@prop
def table_long(m, w=1.7, d=.72):
    for k in range(4):
        m.box((0, .735, (k - 1.5) * d / 4), (w, .055, d / 4 - .008), mix(WOOD, '#d2a56c', .15), bevel=.008, jitter=.08)
    for s in (-1, 1):
        m.beam((s * w * .38, 0, -d * .32), (s * w * .38, .71, d * .1), .09, .08, DARK)
        m.beam((s * w * .38, 0, d * .32), (s * w * .38, .71, -d * .1), .09, .08, DARK)
    m.beam((-w * .38, .3, 0), (w * .38, .3, 0), .07, .07, DARK)
    m.solid((0, .4, 0), (w, .8, d))


@prop
def chair(m, seat=True):
    for x in (-.17, .17):
        for z in (-.17, .17):
            m.beam((x * 1.1, 0, z * 1.1), (x, .44, z), .045, .045, DARK, bevel=.006)
        m.beam((x, .44, -.18), (x * 1.05, .98, -.25), .045, .045, DARK, bevel=.006)
    m.box((0, .455, 0), (.42, .04, .42), OAK, bevel=.01)
    for y in (.68, .84, .96):
        m.box((0, y, -.2 - (y - .44) * .1), (.38, .07, .025), OAK, bevel=.008)
    m.solid((0, .3, -.02), (.4, .6, .4))
    if seat:
        m.spot('seat', (0, .475, .02), h=.475)


@prop
def stool(m, h=.62):
    m.lathe([(.17, h - .05), (.18, h - .03), (.17, h), (.001, h)], OAK, n=12, smooth=False)
    for k in range(3):
        a = k * 2.094
        m.beam((math.cos(a) * .2, 0, math.sin(a) * .2), (math.cos(a) * .1, h - .04, math.sin(a) * .1), .04, .04, DARK, bevel=.006)
    m.lathe([(.15, h * .35), (.16, h * .37), (.15, h * .39)], DARK, n=10, close=(False, False))
    m.solid((0, h / 2, 0), (.3, h, .3))
    m.spot('seat', (0, h, 0), h=h)


@prop
def counter(m, w=3.8):
    m.box((0, 1.06, .04), (w + .14, .08, .66), mix(WOOD, '#d2a56c', .1), bevel=.016)
    m.box((0, .52, 0), (w, 1.0, .5), DARK, bevel=.01)
    n = max(3, int(w / .62))
    for k in range(n):
        x = (k + .5) / n * w - w / 2
        m.box((x, .55, .26), (w / n - .12, .74, .03), WOOD, bevel=.012, jitter=.06)
    m.tube([(-w / 2, .17, .42), (w / 2, .17, .42)], .025, BRASS, n=8)
    for x in np.linspace(-w / 2 + .2, w / 2 - .2, 4):
        m.beam((x, .17, .26), (x, .17, .42), .03, .03, BRASS, bevel=0)
    m.solid((0, .55, .02), (w, 1.1, .6))


@prop
def bottle(m, color='#3f7a5c', h=.28):
    m.lathe([(.036, 0), (.04, .02), (.038, h * .55), (.014, h * .74), (.014, h * .96), (.018, h)], color, n=9)


@prop
def jug(m, color=CLAY):
    m.lathe([(.055, 0), (.085, .07), (.08, .15), (.05, .2), (.058, .24), (.045, .235)], color, n=11)
    m.tube([(.075, .17, 0), (.13, .16, 0), (.12, .08, 0), (.08, .07, 0)], .011, color, n=6)


@prop
def mug(m, foam=True):
    m.lathe([(.042, 0), (.046, .01), (.043, .115), (.037, .115), (.036, .03)], OAK, n=12, smooth=False, close=(True, False))
    for y in (.025, .09):
        m.lathe([(.046, y - .006), (.0485, y), (.046, y + .006)], BRASS, n=12, close=(False, False))
    m.tube([(.043, .095, 0), (.08, .09, 0), (.08, .03, 0), (.045, .025, 0)], .008, OAK, n=6)
    if foam:
        m.ball((0, .105, 0), (.036, .014, .036), '#fff3d8', n=9, m=5)


@prop
def plate(m, food='stew'):
    m.lathe([(.07, 0), (.12, .018), (.115, .022), (.068, .01), (.001, .008)], CREAM, n=14)
    if food == 'bread':
        m.ball((0, .045, 0), (.085, .045, .055), '#c98a45', n=10, m=6)
    elif food == 'fish':
        m.ball((0, .03, 0), (.085, .018, .03), '#8fa6a8', n=9, m=5)
        m.add([(.08, .03, 0), (.125, .03, .035), (.125, .03, -.035), (.08, .038, 0), (.125, .038, .035), (.125, .038, -.035)], [(0, 1, 2), (5, 4, 3)], '#8fa6a8')
        m.ball((-.03, .035, .05), .016, '#e8c94a', n=7, m=4)
    else:
        m.ball((0, .02, 0), (.065, .016, .065), '#9a5a34', n=10, m=5)
        for i in range(6):
            m.ball((math.cos(i * 2.4) * .035, .036, math.sin(i * 2.4) * .035), .013, m.r.choice(['#d9783c', LEAF, '#e8d9a8']), n=6, m=4)


@prop
def candle(m, h=.11, lit=True):
    m.lathe([(.05, 0), (.055, .012), (.02, .018)], BRASS, n=10)
    m.lathe([(.017, .012), (.016, h), (.001, h)], '#f4ead0', n=8)
    if lit:
        m.ball((0, h + .025, 0), (.008, .022, .008), AMBER, n=7, m=5, tag='glow', jitter=0)


@prop
def chandelier(m, r=.5):
    m.tube([(0, .1, 0), (0, .9, 0)], .012, IRON, n=5)
    ring = [(math.cos(a) * r, 0, math.sin(a) * r) for a in np.linspace(0, math.tau, 17)]
    m.tube(ring, .035, DARK, n=6)
    for k in range(6):
        a = k * math.tau / 6
        m.beam((math.cos(a) * r, .02, math.sin(a) * r), (0, .5, 0), .012, .012, IRON, bevel=0)
        with m.at((math.cos(a) * r, .03, math.sin(a) * r)):
            candle(m, .1)


@prop
def hearth(m):
    """壁爐，寬 1.9，朝 +Z。"""
    for s in (-1, 1):
        for k in range(4):
            m.rock((s * .74, .16 + k * .31, .18), (.38, .31, .62), mix(STONE, m.r.choice(['#6f6470', '#b8a488']), .35), jitter=.08)
    m.box((0, .7, -.08), (1.3, 1.4, .1), '#3a2f35', bevel=0)
    m.rock((0, .03, .42), (1.9, .1, .95), mix(STONE, '#d8c3a0', .2))
    m.rock((0, 1.33, .2), (1.95, .26, .66), mix(STONE, '#d8c3a0', .25))
    m.box((0, 1.52, .22), (2.15, .1, .78), DARK, bevel=.02)
    for k in range(4):
        m.rock((0, 1.72 + k * .34, .06), (1.5 - k * .13, .35, .5), mix(STONE, m.r.choice(['#6f6470', '#b8a488']), .35), jitter=.08)
    for a, x in ((18, -.1), (-22, .12), (4, 0)):
        m.tube([(x - .3, .13 + abs(a) * .003, .16 + a * .004), (x + .3, .15, .2 - a * .004)], .055, '#6b4636', n=8)
    m.solid((0, .8, .15), (1.9, 1.6, .75))
    m.spot('fire', (0, .22, .2))


@prop
def firewood(m):
    for i in range(11):
        r = i // 4
        x = (i % 4 - 1.5 + .5 * (r % 2)) * .15
        m.tube([(x, .075 + r * .125, -.22), (x, .075 + r * .125, .22)], .068, mix('#7d5138', '#a8754c', m.r.uniform(0, .6)), n=7)
        m.lathe([(.001, 0), (.055, 0)], '#dcb98a', c=(x, .075 + r * .125, .225), R=rot('x', 90), n=7)


@prop
def cauldron(m):
    m.lathe([(.1, .08), (.25, .16), (.28, .32), (.23, .46), (.26, .5), (.22, .48)], IRON, n=14, close=(True, False))
    m.lathe([(.001, .42), (.22, .42)], '#b5713a', n=14)
    for k in range(3):
        a = k * 2.094
        m.beam((math.cos(a) * .16, 0, math.sin(a) * .16), (math.cos(a) * .13, .14, math.sin(a) * .13), .035, .035, IRON, bevel=0)


@prop
def stove(m):
    for y in range(3):
        for k in range(3):
            m.rock(((k - 1) * .36, .15 + y * .28, 0), (.35, .28, .66), mix(STONE, m.r.choice(['#6f6470', '#b8a488']), .35), jitter=.08)
    m.box((0, .9, 0), (1.16, .07, .74), IRON, bevel=.012)
    m.box((0, .4, .33), (.34, .3, .04), IRON, bevel=.01)
    m.box((0, .36, .352), (.22, .1, .01), AMBER, bevel=0, tag='glow', jitter=0)
    m.solid((0, .45, 0), (1.15, .95, .7))


@prop
def shelf(m, w=1.7, rows=3, stuff='bottles'):
    for s in (-1, 1):
        m.box((s * w / 2, rows * .22 + .06, 0), (.05, rows * .44 + .12, .26), DARK, bevel=.008)
    for k in range(rows + 1):
        m.box((0, .02 + k * .44, 0), (w, .04, .26), WOOD, bevel=.008)
    for k in range(rows):
        x = -w / 2 + .12
        while x < w / 2 - .1:
            with m.at((x, .04 + k * .44, m.r.uniform(-.03, .05)), m.r.uniform(0, 360)):
                q = m.r.random()
                if stuff == 'books':
                    h = m.r.uniform(.2, .3)
                    m.box((0, h / 2, 0), (.19, h, .05), m.r.choice([RED, TEAL, '#6b5a86', '#8a6a3c', '#4a5a6c']), bevel=.005, R=rot('y', 90 - m.tf[-1][2] + m.tf[-2][2]))
                elif q < .55:
                    bottle(m, m.r.choice(['#3f7a5c', '#8a4a34', '#c98f3a', '#5a6f8a', '#a8b890']), m.r.uniform(.22, .33))
                elif q < .8:
                    jug(m, m.r.choice([CLAY, '#d9c49a', TEAL]))
                else:
                    mug(m, False)
            x += .065 if stuff == 'books' else m.r.uniform(.11, .2)


@prop
def rug(m, w=2., d=1.4, colors=(RED, '#e8c67a', TEAL)):
    for k, (s, c) in enumerate(((1, colors[0]), (.86, colors[1]), (.78, colors[0]), (.5, colors[2]), (.42, colors[1]))):
        m.box((0, .006 + k * .0025, 0), (w * s, .012, d * s), c, bevel=0, jitter=0)
    for s in (-1, 1):
        for k in range(14):
            m.box((s * (w / 2 + .03), .006, (k - 6.5) / 14 * d), (.06, .006, .02), colors[1], bevel=0)


@prop
def painting(m, w=.7, h=.5):
    m.box((0, 0, 0), (w, h, .03), BRASS, bevel=.008)
    m.box((0, 0, .018), (w * .84, h * .8, .004), '#f0cf98', bevel=0, jitter=0)
    for k, (c, y) in enumerate((('#c9976a', .02), ('#8f9a5a', -.05), ('#5b6e52', -.11))):
        pts = [(x * w * .42, (y + .05 * math.sin(x * 3 + k * 2)) * h / .5, .022 + k * .002) for x in np.linspace(-1, 1, 7)]
        v = pts + [(x, -h * .4, z) for x, _, z in pts[::-1]]
        m.add(v, [tuple(range(len(v)))[::-1]], c, uv=None, jitter=0)
    m.box((w * .12, h * .1, .021), (.05, h * .42, .002), '#7b6470', bevel=0, jitter=0)


@prop
def cloak_hooks(m):
    m.box((0, 0, 0), (1.0, .09, .03), DARK, bevel=.01)
    for k, c in enumerate(('#6f4a3a', None, TEAL, '#8a7448')):
        x = (k - 1.5) * .24
        m.tube([(x, 0, .02), (x, -.03, .07), (x, .02, .09)], .009, BRASS, n=5)
        if c:
            m.lathe([(.03, -.02), (.09, -.18), (.12, -.55), (.14, -.85), (.11, -.86)], c, c=(x, 0, .09), n=9)


@prop
def bed(m):
    for s in (-1, 1):
        m.box((0, .5 if s < 0 else .36, s * 1.0), (1.15, 1.0 if s < 0 else .6, .08), DARK, bevel=.02)
        m.box((s * .54, .3, 0), (.07, .2, 1.95), WOOD)
    m.box((0, .42, 0), (1.0, .2, 1.88), CREAM, bevel=.05)
    m.box((0, .47, .25), (1.1, .2, 1.4), TEAL, bevel=.06)
    m.box((0, .575, -.4), (1.12, .05, .2), '#e8c67a', bevel=.02)
    m.ball((0, .58, -.72), (.36, .1, .2), '#fff6e0', n=12, m=7)
    m.solid((0, .35, 0), (1.15, .7, 2.0))


@prop
def desk(m):
    m.box((0, .74, 0), (1.2, .05, .6), mix(WOOD, '#d2a56c', .15))
    for s in (-1, 1):
        m.box((s * .45, .37, 0), (.26, .7, .52), WOOD, bevel=.01)
        for y in (.22, .42, .6):
            m.box((s * .45, y, .27), (.21, .16, .02), OAK, bevel=.006)
            m.ball((s * .45, y, .29), .014, BRASS, n=6, m=4)
    m.solid((0, .4, 0), (1.2, .8, .6))


@prop
def books(m):
    y = 0
    for k in range(4):
        h = m.r.uniform(.03, .055)
        m.box((m.r.uniform(-.01, .01), y + h / 2, 0), (.2, h, .15), m.r.choice([RED, TEAL, '#6b5a86', '#8a6a3c']), R=rot('y', m.r.uniform(-18, 18)), bevel=.005)
        y += h


@prop
def inkwell(m):
    m.lathe([(.03, 0), (.032, .035), (.015, .045), (.018, .055)], '#3a4460', n=9)
    m.tube([(0, .04, 0), (.05, .14, .01), (.11, .23, .02)], [.003, .006, .001], CREAM, n=5, flat=.4)


@prop
def washstand(m):
    m.box((0, .7, 0), (.6, .04, .42), OAK)
    for x in (-.25, .25):
        for z in (-.16, .16):
            m.beam((x, 0, z), (x, .68, z), .045, .045, DARK, bevel=.006)
    m.lathe([(.07, .72), (.17, .8), (.175, .82), (.15, .8), (.001, .76)], CREAM, n=14)
    m.lathe([(.001, .785), (.14, .785)], '#8fc3c4', n=14)
    m.box((0, 1.3, -.19), (.44, .58, .03), DARK, bevel=.01)
    m.box((0, 1.3, -.17), (.36, .5, .006), '#cfe3e0', bevel=0)
    m.solid((0, .4, 0), (.6, .8, .42))


@prop
def curtain(m, h=1.3, color=RED):
    for s in (-1, 1):
        rows = []
        for y in (0, -.35, -.75, -h):
            n = 9
            k = 1 + .1 * abs(y + .6)
            top = [(s * (.5 + (i / (n - 1) - .5) * .28 * k), y, .035 * math.sin(i * 2.2)) for i in range(n)]
            rows.append(top + [(a, b, c - .018) for a, b, c in top[::-1]])
        base = m.tf[-1][1][1]
        m.sway = lambda q: .05 * max(0, base - q[1])
        m.loft(rows, color, smooth=True)
        m.sway = None
    m.tube([(-.72, .03, 0), (.72, .03, 0)], .016, BRASS, n=6)


@prop
def laundry(m, w=5., cloths=6):
    pts = [(x, -.35 * (1 - (2 * x / w) ** 2), 0) for x in np.linspace(-w / 2, w / 2, 15)]
    m.tube(pts, .01, '#c9b48a', n=4)
    for k in range(cloths):
        x = -w / 2 + (k + .8) * w / (cloths + .6)
        y = -.35 * (1 - (2 * x / w) ** 2)
        cw, ch = m.r.uniform(.4, .65), m.r.uniform(.5, .9)
        top = m.tf[-1][1][1] + y
        m.sway = lambda q, t=top: .55 * max(0, t - q[1])
        v = [(x + (i / 4 - .5) * cw, y - j / 4 * ch, .012 * math.sin(i * 3 + j)) for j in range(5) for i in range(5)]
        v += [(a, b, c - .012) for a, b, c in v]
        f = [(a, a + 5, a + 6, a + 1) for j in range(4) for i in range(4) for a in [j * 5 + i]]
        m.add(v, f + [tuple(q + 25 for q in t[::-1]) for t in f], m.r.choice([CREAM, '#e0a68a', TEAL, '#e8c67a', '#b8c4b8', RED]), smooth=True)
        m.sway = None
        for s in (-.4, .4):
            m.box((x + s * cw, y + .01, 0), (.02, .06, .025), OAK, bevel=0)


@prop
def cart(m):
    m.box((0, .62, 0), (1.0, .07, 1.8), mix(WOOD, '#d2a56c', .2))
    for s in (-1, 1):
        for y in (.76, .93):
            m.box((s * .5, y, 0), (.04, .13, 1.8), WOOD, bevel=.008, jitter=.08)
        m.beam((s * .36, .6, .9), (s * .3, .5, 2.1), .07, .07, DARK)
        with m.at((s * .6, .45, -.1), 90):
            wheel(m)
    m.box((0, .84, -.88), (1.0, .32, .04), WOOD, bevel=.008)
    for x, z in ((-.25, -.5), (.22, -.45), (-.1, .05)):
        with m.at((x, .66, z), m.r.uniform(0, 90)):
            sack(m)
    m.solid((0, .6, .2), (1.3, 1.2, 2.3))


@prop
def wheel(m, r=.45):
    m.tube([(math.cos(a) * r, math.sin(a) * r, 0) for a in np.linspace(0, math.tau, 21)], .04, DARK, n=6, flat=.8)
    m.lathe([(.07, -.06), (.08, 0), (.07, .06)], DARK, R=rot('x', 90), n=9)
    for k in range(8):
        a = k * math.tau / 8
        m.beam((math.cos(a) * .06, math.sin(a) * .06, 0), (math.cos(a) * r, math.sin(a) * r, 0), .035, .03, OAK, bevel=.005)


@prop
def stall(m, w=2.4):
    for x in (-w / 2, w / 2):
        for z, h in ((-.5, 2.35), (.5, 2.05)):
            m.beam((x, 0, z), (x, h, z), .08, .08, DARK)
    m.box((0, .8, .1), (w, .06, .95), OAK)
    m.box((0, .42, .5), (w, .7, .04), WOOD, bevel=.01)
    from models.kit import awning
    with m.at((0, 2.42, -.55)):
        awning(m, w + .5, 1.45, ('#2f8f88', CREAM))
    for k, (c, f) in enumerate((('#d6503a', 1), ('#e8b44a', 1), ('#8fa84a', 1))):
        with m.at(((k - 1) * .75, .83, .25), m.r.uniform(-6, 6)):
            crate_fruit(m, c)
    for x in (-.7, 0, .72):
        with m.at((x, .83, -.2)):
            basket(m, 'veg' if x else 'bread')
    m.solid((0, .6, .1), (w, 1.2, 1.1))


@prop
def notice_board(m):
    for s in (-1, 1):
        m.beam((s * .72, 0, 0), (s * .72, 2.0, 0), .1, .1, DARK)
    m.box((0, 1.35, 0), (1.5, .95, .05), OAK, bevel=.01)
    for s in (-1, 1):
        v = [(-.95, 1.95, s * .25), (.95, 1.95, s * .25), (.95, 2.2, 0), (-.95, 2.2, 0)]
        v += [(a, b + .035, c) for a, b, c in v]
        m.add(v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], '#3d7d7b')
    for i, (x, y, w, h) in enumerate(((-.48, 1.5, .34, .42), (-.05, 1.42, .38, .5), (.42, 1.55, .32, .3), (.46, 1.13, .3, .3), (-.5, 1.07, .26, .24))):
        m.box((x, y, .035), (w, h, .006), mix(CREAM, '#d9b98a', m.r.uniform(0, .4)), R=rot('z', m.r.uniform(-5, 5)), bevel=0)
        for k in range(int(h / .07) - 1):
            m.box((x, y + h / 2 - .07 - k * .06, .04), (w * m.r.uniform(.5, .75), .012, .002), '#8a7060', bevel=0)
        m.ball((x, y + h / 2 - .025, .042), .014, RED, n=6, m=4)
    m.solid((0, 1, 0), (1.6, 2, .2))


@prop
def anvil(m):
    m.lathe([(.24, 0), (.22, .5)], WOOD, n=10, smooth=False)
    m.box((0, .55, 0), (.34, .1, .2), IRON)
    m.box((0, .63, 0), (.18, .1, .14), IRON)
    m.box((.03, .73, 0), (.44, .11, .18), mix(IRON, '#a8b0b8', .35))
    m.tube([(-.18, .74, 0), (-.32, .75, 0), (-.42, .77, 0)], [.07, .05, .01], mix(IRON, '#a8b0b8', .35), n=8)
    m.solid((0, .4, 0), (.5, .8, .4))


@prop
def trough(m, w=1.5):
    m.box((0, .24, 0), (w, .46, .6), STONE, bevel=.03)
    m.box((0, .47, 0), (w - .2, .02, .42), '#5b9aa0', bevel=0)
    m.solid((0, .25, 0), (w, .5, .6))


@prop
def ladder(m, h=2.8):
    for s in (-1, 1):
        m.beam((s * .2, 0, .5), (s * .18, h, 0), .05, .05, OAK, bevel=.006)
    for k in range(int(h / .32)):
        t = (k + .7) * .32 / h
        m.beam((-.2, h * t, .5 * (1 - t)), (.2, h * t, .5 * (1 - t)), .035, .035, WOOD, bevel=.005)


@prop
def tablet(m):
    """刻著遠征隊名字的石碑。"""
    m.rock((0, .1, 0), (1.5, .22, .7), STONE)
    m.box((0, 1.15, 0), (1.15, 1.95, .24), mix(STONE, '#b8a488', .2), bevel=.06, taper=.9)
    for k in range(12):
        for s in (-1, 1):
            m.box((s * .24, 1.9 - k * .12, .125), (.3 - (k * 7 % 5) * .025, .035, .006), '#5d5460', bevel=0)
    for i in range(14):
        m.ball((m.r.uniform(-.7, .7), .24, .2 + m.r.uniform(-.1, .18)), m.r.uniform(.035, .07), m.r.choice(['#f3d8a0', '#e0623a', LEAF, '#fff3d8']), n=6, m=4)
    m.solid((0, 1, 0), (1.3, 2, .5))


@prop
def tool_rack(m):
    m.box((0, 1.2, 0), (1.3, .7, .05), WOOD, bevel=.01)
    for k in range(4):
        x = (k - 1.5) * .3
        m.beam((x, .95, .05), (x, 1.42, .05), .03, .03, OAK, bevel=.005)
        m.box((x, 1.42, .05), (.16 if k % 2 else .08, .08, .07), IRON, bevel=.008)


@prop
def hay(m):
    m.box((0, .25, 0), (.95, .5, .55), '#d9b55c', bevel=.05, jitter=.08)
    for s in (-.28, .28):
        m.box((s, .25, 0), (.03, .515, .565), '#8a5a3a', bevel=0)
    for _ in range(24):
        p = np.array([m.r.uniform(-.48, .48), .5, m.r.uniform(-.28, .28)])
        m.beam(p, p + [m.r.uniform(-.1, .1), .04, m.r.uniform(-.1, .1)], .008, .008, '#ecd080', bevel=0)


@prop
def planter(m, w=1.2):
    for k in range(5):
        m.rock(((k - 2) * w / 5, .14, 0), (w / 5 - .01, .3, .42), STONE, jitter=.08)
    for i in range(30):
        m.ball((m.r.uniform(-w / 2 + .05, w / 2 - .05), .32 + m.r.uniform(0, .2), m.r.uniform(-.15, .15)), m.r.uniform(.04, .09), m.r.choice([LEAF, MOSS, LEAF, '#f3d8a0', '#d98aa0']), n=6, m=4)
    m.solid((0, .2, 0), (w, .4, .42))


@prop
def cushion(m, color=RED):
    m.ball((0, .06, 0), (.26, .06, .24), color, n=14, m=6)
    m.ball((0, .1, 0), .02, BRASS, n=6, m=4)


@prop
def pennants(m, w=7., n=13):
    pts = [(x, -.5 * (1 - (2 * x / w) ** 2), 0) for x in np.linspace(-w / 2, w / 2, n + 1)]
    m.tube(pts, .009, '#c9b48a', n=4)
    for k in range(n):
        a, b = np.array(pts[k]), np.array(pts[k + 1])
        c = (a + b) / 2
        top = m.tf[-1][1][1] + c[1]
        m.sway = lambda q, t=top: .9 * max(0, t - q[1])
        v = [c + (a - b) * .32, c + (b - a) * .32, c - [0, .34, 0]]
        m.add([*v, *[q - np.array([0, 0, .01]) for q in v]], [(0, 2, 1), (3, 4, 5)], [RED, '#e8c67a', TEAL, CREAM][k % 4])
        m.sway = None


@prop
def fish_rack(m):
    for s in (-1, 1):
        m.beam((s * .6, 0, -.2), (s * .6, 1.5, 0), .05, .05, DARK)
        m.beam((s * .6, 0, .2), (s * .6, 1.5, 0), .05, .05, DARK)
    for y in (1.05, 1.45):
        m.tube([(-.65, y, 0), (.65, y, 0)], .014, OAK, n=5)
        for k in range(6):
            x = (k - 2.5) * .2
            m.ball((x, y - .16, 0), (.03, .13, .016), mix('#8fa6a8', '#c9b48a', m.r.random() * .5), n=8, m=6)


@prop
def sausages(m):
    for k in range(5):
        x = (k - 2) * .13
        m.tube([(x, 0, 0), (x, -.1, .01)], .004, '#c9b48a', n=4)
        m.ball((x, -.2, .01), (.028, .11, .028), mix('#9a4634', '#c9704a', m.r.random()), n=8, m=6)
    for k in range(3):
        m.ball((.45 + k * .1, -.13 - .05 * (k % 2), 0), (.045, .05, .045), '#f0e6cc', n=8, m=6)
