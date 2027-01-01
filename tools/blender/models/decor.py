"""室內陳設。靠牆的以背面中央為原點、正面朝 +Z；放在中央的以中心為原點。

每間店怎麼擺由 packages/core/src/furnish.ts 決定，尺寸要和那裡的 FURN 一致。
"""
import math

import numpy as np

from forge.mesh import mix
from models import props as P
from models.tavern import AMBER, DARK, IRON, LEAF, ROOT, STONE, TEAL, WOOD

CREAM, RED, BRASS, OAK, CLAY = P.CREAM, P.RED, P.BRASS, P.OAK, P.CLAY
STEEL, GOLD = '#aeb8bc', '#e8c67a'
CLOTH = [RED, TEAL, GOLD, '#6b5a86', CREAM, '#a05a86', '#8fa84a', '#d98a45', '#4f6f8a']


def at(m, x, y, z, f, *a, yaw=0, **k):
    with m.at((x, y, z), yaw):
        f(m, *a, **k)


def spot(m, name, use, y=.95, z=.3, x=0):
    m.spot('thing', (x, y, z), id=name, use=use)


def disc(m, r, c, y=0, n=14, **k):
    m.lathe([(.001, y), (r, y)], c, n=n, **k)


def rolls(m, w, n):
    for k in range(n):
        x = (k - n / 2 + .5) * w / n
        m.tube([(x, .08 + (k % 2) * .03, -.16), (x, .08 + (k % 2) * .03, .16)], .07, m.r.choice(CLOTH), n=8)


def case(m, w, h, rows, fill, d=.36, color=WOOD, back=True):
    """開放式的櫃子，每一格交給 fill 放東西。"""
    for s in (-1, 1):
        m.box((s * (w / 2 - .025), h / 2, d / 2), (.05, h, d), color, bevel=.006)
    if back:
        m.box((0, h / 2, .015), (w, h, .03), mix(color, DARK, .5), bevel=0)
    for k in range(rows + 1):
        m.box((0, .03 + k * (h - .06) / rows, d / 2), (w - .06, .035, d), color, bevel=.005)
    for k in range(rows):
        with m.at((0, .05 + k * (h - .06) / rows, d / 2)):
            fill(m, w - .14, (h - .06) / rows - .05, k)
    m.solid((0, h / 2, d / 2), (w, h, d))


def f_books(m, w, h, _):
    x = -w / 2
    while x < w / 2 - .06:
        b, q = m.r.uniform(.035, .075), m.r.uniform(.6, .92) * h
        if m.r.random() < .08:
            x += m.r.uniform(.08, .2)
            continue
        m.box((x + b / 2, q / 2, 0), (b - .006, q, m.r.uniform(.17, .24)), m.r.choice([RED, TEAL, '#6b5a86', '#8a6a3c', '#4a5a6c', '#d0b070', '#5a7a4a']), bevel=0, jitter=.08)
        x += b


def f_bottles(m, w, h, _):
    x = -w / 2 + .08
    while x < w / 2 - .04:
        with m.at((x, 0, m.r.uniform(-.05, .06))):
            if m.r.random() < .75:
                P.bottle(m, m.r.choice(['#3f7a5c', '#8a4a34', '#c98f3a', '#5a6f8a', '#a8b890', '#8a5a86']), min(h * .9, m.r.uniform(.2, .32)))
            else:
                P.jug(m, m.r.choice([CLAY, '#d9c49a', TEAL]))
        x += m.r.uniform(.13, .2)


def f_bread(m, w, h, k):
    for i in range(int(w / .2)):
        x = -w / 2 + .1 + i * .2
        c = mix('#b9743a', '#e8c07a', m.r.random())
        if (k + i // 3) % 3 == 0:
            m.ball((x, .07, 0), (.085, .065, .085), c, n=9, m=6)
        elif (k + i // 3) % 3 == 1:
            m.ball((x, .06, 0), (.06, .05, .15), c, n=9, m=6)
        else:
            m.lathe([(.05, .02), (.085, .03), (.08, .07), (.04, .07)], c, c=(x, 0, .02), n=10, close=(False, False))


def f_jars(m, w, h, _):
    for i in range(int(w / .2)):
        x = -w / 2 + .1 + i * .2
        c = m.r.choice(['#e0a030', '#c9662e', '#b9482f', '#8fa84a', '#e8d8a0'])
        m.lathe([(.06, 0), (.075, .04), (.075, .15), (.05, .18)], c, c=(x, 0, 0), n=10)
        m.lathe([(.06, .18), (.065, .2), (.055, .22), (.001, .22)], CREAM, c=(x, 0, 0), n=9)


def f_pots(m, w, h, _):
    for i in range(int(w / .27)):
        with m.at((-w / 2 + .15 + i * .27, 0, 0)):
            P.pot_plant(m, .42, m.r.choice([None, '#e0623a', '#f0b84a', '#8fa3d8', '#d87aa0']))


def f_cloth(m, w, h, _):
    rolls(m, w, int(w / .17))


def f_drawers(m, w, h, _):
    n = max(3, int(w / .28))
    for i in range(n):
        x = -w / 2 + (i + .5) * w / n
        m.box((x, h / 2, .1), (w / n - .02, h - .02, .16), mix(OAK, '#c98f5a', m.r.random() * .5), bevel=.006)
        m.ball((x, h / 2, .19), .016, BRASS, n=6, m=4)


# ---- 櫃檯 ----
def counter(w, stone=False):
    def f(m):
        if stone:
            for k in range(int(w / .4)):
                for y in (.16, .48, .79):
                    m.rock((-w / 2 + .2 + k * .4, y, 0), (.39, .31, .6), mix(STONE, m.r.choice(['#6f6470', '#c8b090']), .35), jitter=.07)
            m.box((0, 1.0, 0), (w + .08, .08, .72), DARK, bevel=.012)
            m.solid((0, .52, 0), (w, 1.04, .68))
        else:
            n = int(w / .3)
            for k in range(n):
                m.box((-w / 2 + (k + .5) * w / n, .5, .25), (w / n - .012, .92, .05), mix(WOOD, '#c98f5a', .2), bevel=.008, jitter=.1)
            for s in (-1, 1):
                m.box((s * (w / 2 - .03), .5, 0), (.06, .96, .56), WOOD)
            m.box((0, 1.0, 0), (w + .08, .06, .7), mix(WOOD, '#d2a56c', .25), bevel=.012)
            m.solid((0, .52, 0), (w, 1.04, .66))
        spot(m, 'till', 'shop', 1.15, .1, -.1)
        at(m, w * .3, 1.04, 0, P.candle)
    return f


# ---- 麵包 ----
def ovenbig(m):
    for a in np.linspace(0, math.pi, 9):
        for z in (.35, .7, 1.05):
            m.rock((math.cos(a) * .78, .75 + math.sin(a) * .62, z), (.36, .34, .38), mix('#b0603f', m.r.choice(['#d08a5a', '#7a4438']), .4), jitter=.08)
    m.box((0, .4, .7), (1.95, .8, 1.35), mix(STONE, '#b0603f', .35), bevel=.03)
    m.box((0, .98, 1.18), (1.2, .62, .1), '#4a2c28', bevel=.02)
    m.box((0, .95, 1.24), (.68, .4, .02), AMBER, bevel=0, tag='glow', jitter=0)
    m.box((0, 1.32, .5), (.5, 1.4, .5), mix(STONE, '#b0603f', .5), bevel=.02)
    for k in range(3):
        m.tube([(.82 + k * .05, .05, 1.32), (.88 + k * .05, 1.5, 1.24)], .014, OAK, n=5)
        m.box((.89 + k * .05, 1.62, 1.235), (.14, .24, .015), OAK, bevel=.005)
    m.solid((0, .9, .7), (1.95, 1.8, 1.35))


def stovepot(m):
    at(m, 0, 0, .42, P.stove)
    at(m, 0, .93, .42, P.cauldron)
    m.spot('steam', (0, 1.6, .42))


def sacks(m):
    for x, z, a in ((-.3, .32, 10), (.25, .3, 50), (0, .5, 200)):
        at(m, x, 0, z, P.sack if x else P.sack_open, yaw=a)
    at(m, .25, .5, .28, P.sack, yaw=120)


def barrels(m):
    at(m, -.34, 0, .34, P.barrel)
    at(m, .34, 0, .34, P.barrel)
    at(m, .34, .83, .34, P.bucket)


def crates(m):
    at(m, -.27, 0, .3, P.crate, yaw=6)
    at(m, .3, 0, .36, P.crate, yaw=-12)
    at(m, -.2, .53, .3, P.crate, yaw=24)


def breadtable(m):
    P.table_long(m, 1.6)
    for x in (-.55, 0, .55):
        at(m, x, .765, 0, P.plate, 'bread', yaw=x * 60)
    at(m, .25, .765, .18, P.jug)
    spot(m, 'bread', 'eat', .82, 0)


# ---- 打鐵 ----
def forge(m):
    at(m, 0, 0, .42, P.hearth)
    spot(m, 'forge', 'stoke', .55, 1.1)


def anvilset(m):
    P.anvil(m)
    m.tube([(.1, .8, .12), (.34, .84, .2)], .014, OAK, n=5)
    m.box((.08, .81, .11), (.07, .06, .12), IRON, bevel=.006)
    m.box((-.1, .8, 0), (.34, .02, .05), '#ff9a40', bevel=0, tag='glow', jitter=0)
    spot(m, 'anvil', 'hammer', .84, 0)


def toolwall(m):
    with m.at((0, 0, .06)):
        P.tool_rack(m)
    m.box((0, .5, .14), (1.5, .05, .28), WOOD)
    for k in range(5):
        m.box((-.6 + k * .3, .56, .14), (.16, .06, .12), mix(IRON, STEEL, m.r.random()), bevel=.006, jitter=.1)
    m.solid((0, .8, .12), (1.6, 1.6, .25))


def sword(m, h=1.0, c=STEEL):
    m.box((0, h * .62, 0), (.055, h * .76, .012), c, bevel=.004)
    m.box((0, h * .24, 0), (.2, .03, .035), BRASS, bevel=.006)
    m.tube([(0, h * .05, 0), (0, h * .23, 0)], .016, DARK, n=6)
    m.ball((0, h * .03, 0), .026, BRASS, n=7, m=5)


def swordwall(m):
    m.box((0, 1.25, .025), (1.7, 1.5, .05), mix(DARK, '#5a3040', .3), bevel=.01)
    for k in range(6):
        with m.at((-.68 + k * .27, .72 + (k % 2) * .1, .09)):
            sword(m, .85 + (k * 3 % 4) * .09, mix(STEEL, m.r.choice(['#e8c67a', '#6f8a98', '#ffffff']), .3))
    for y in (1.0, 1.55):
        m.box((0, y, .07), (1.6, .05, .06), OAK, bevel=.006)
    m.solid((0, 1.2, .1), (1.7, 1.6, .2))


def shields(m):
    for k, c in enumerate((RED, TEAL, GOLD)):
        x = (k - 1) * .54
        m.lathe([(.001, .07), (.1, .06), (.22, .03), (.25, 0)], c, c=(x, 1.5 - (k % 2) * .2, .05), R=P.rot('x', 90), n=18)
        m.lathe([(.001, .09), (.055, .075), (.06, .055)], BRASS, c=(x, 1.5 - (k % 2) * .2, .05), R=P.rot('x', 90), n=10)
        m.box((x, 1.5 - (k % 2) * .2, .095), (.05, .36, .01), CREAM, bevel=0)


def armor(m):
    with m.at((0, 0, 0)):
        m.lathe([(.18, 0), (.15, .04), (.035, .07), (.03, .85)], DARK, n=9)
        m.lathe([(.16, .86), (.21, .98), (.19, 1.12), (.25, 1.36), (.2, 1.48), (.07, 1.52)], STEEL, n=14)
        m.lathe([(.25, .7), (.2, .88), (.17, .9)], mix(STEEL, '#4a5a6c', .5), n=12, close=(False, False))
        for s in (-1, 1):
            m.ball((s * .27, 1.38, 0), (.12, .1, .13), mix(STEEL, BRASS, .3), n=10, m=7)
        m.lathe([(.1, 1.58), (.125, 1.66), (.12, 1.78), (.06, 1.87), (.001, 1.89)], STEEL, n=12)
        m.box((0, 1.69, .115), (.16, .025, .03), '#2a2030', bevel=0)
        m.tube([(0, 1.88, 0), (0, 2.02, -.05), (0, 1.95, -.2)], [.02, .045, .01], RED, n=6)
    m.solid((0, .9, 0), (.5, 1.8, .5))


def quench(m):
    at(m, 0, 0, .31, P.trough, 1.05)
    spot(m, 'quench', 'wash', .55, .35)


def spears(m):
    P.barrel(m)
    for k in range(5):
        a = k * 1.26
        m.beam((math.cos(a) * .12, .5, math.sin(a) * .12), (math.cos(a) * .22, 1.55, math.sin(a) * .22), .05, .02, STEEL, bevel=.004)


def grindstone(m):
    for s in (-1, 1):
        m.beam((s * .2, 0, -.25), (s * .16, .72, 0), .06, .06, DARK)
        m.beam((s * .2, 0, .25), (s * .16, .72, 0), .06, .06, DARK)
    m.lathe([(.05, -.06), (.34, -.06), (.36, 0), (.34, .06), (.05, .06)], mix(STONE, '#c8b8a0', .4), c=(0, .7, 0), R=P.rot('z', 90), n=20)
    m.tube([(.06, .7, 0), (.34, .7, 0), (.34, .54, 0), (.44, .54, 0)], .018, IRON, n=6)
    m.box((0, .2, .02), (.3, .12, .5), OAK, bevel=.01)
    m.solid((0, .5, 0), (.5, 1.0, .7))


# ---- 草藥 ----
def brewpot(m):
    at(m, 0, 0, .42, P.stove)
    at(m, 0, .93, .42, P.cauldron)
    m.spot('steam', (0, 1.6, .42))
    spot(m, 'brew', 'brew', 1.45, .5)


def herbbed(m):
    at(m, 0, 0, .28, P.planter, 1.6)
    spot(m, 'herbbed', 'smell', .55, .3)


def bigplant(m):
    m.lathe([(.22, 0), (.32, .3), (.27, .48), (.31, .53), (.25, .5)], mix(CLAY, TEAL, m.r.random() * .5), n=14)
    for k in range(11):
        a, h = k * 2.4, .75 + (k * 7 % 5) * .2
        p = np.array([math.cos(a) * .1, .5, math.sin(a) * .1])
        q = np.array([math.cos(a) * .5, h + .25, math.sin(a) * .5])
        m.tube([p, (p + q) / 2 + [0, .2, 0], q], [.022, .016, .006], mix(LEAF, '#3e6b4a', .4), n=5)
        for t in (.45, .65, .85, 1.0):
            c = p + (q - p) * t + [0, .22 * math.sin(t * 3.14), 0]
            m.ball(c, (.13, .02, .07), mix(LEAF, '#9ab84e', m.r.random() * .6), n=7, m=4, R=P.rot('y', -math.degrees(a) + m.r.uniform(-50, 50)))
    m.solid((0, .5, 0), (.5, 1.0, .5))


def stillset(m):
    at(m, 0, 0, .36, P.table_long, 1.4, .62)
    with m.at((-.35, .765, .36)):
        m.lathe([(.07, 0), (.14, .09), (.13, .2), (.04, .3), (.035, .42)], '#8fc8b0', n=12)
        m.tube([(0, .4, 0), (.18, .52, 0), (.42, .36, 0), (.5, .2, 0)], [.03, .022, .016, .012], BRASS, n=7)
    with m.at((.2, .765, .36)):
        m.lathe([(.06, 0), (.1, .06), (.09, .15), (.035, .2)], '#c98ad0', n=11)
    at(m, .5, .765, .42, P.candle)
    at(m, .48, .765, .18, P.books)


# ---- 裁縫 ----
def dummy(c, trim, hat=False):
    def f(m):
        m.lathe([(.16, 0), (.14, .03), (.03, .06), (.025, .8)], DARK, n=9)
        m.lathe([(.14, .55), (.3, .57), (.17, 1.1), (.15, 1.25), (.19, 1.42), (.12, 1.55), (.04, 1.6), (.04, 1.66)], c, n=14)
        m.lathe([(.31, .55), (.32, .59), (.3, .62)], trim, n=14, close=(False, False))
        m.lathe([(.158, 1.17), (.165, 1.2), (.158, 1.23)], trim, n=12, close=(False, False))
        if hat:
            m.lathe([(.24, 1.68), (.12, 1.69), (.11, 1.84), (.001, 1.86)], trim, n=14)
        m.solid((0, .8, 0), (.45, 1.6, .45))
    return f


def clothtable(m):
    P.table_long(m, 1.5)
    at(m, -.3, .77, 0, rolls, .7, 4)
    m.box((.4, .775, 0), (.5, .012, .5), m.r.choice(CLOTH), bevel=0, R=P.rot('y', 12))
    m.box((.45, .79, .05), (.24, .008, .02), STEEL, bevel=0, R=P.rot('y', 40))
    m.box((.45, .79, .05), (.24, .008, .02), STEEL, bevel=0, R=P.rot('y', 62))
    spot(m, 'cloth', 'cloth', .95, 0)


def loom(m):
    for s in (-1, 1):
        for z in (.12, .88):
            m.beam((s * .72, 0, z), (s * .72, 1.75 if z < .5 else 1.0, z), .09, .09, OAK)
        m.beam((s * .72, .95, .12), (s * .72, .95, .88), .07, .07, OAK)
    for y, z in ((1.7, .12), (.95, .88), (.3, .5), (1.25, .12)):
        m.tube([(-.76, y, z), (.76, y, z)], .04, WOOD, n=8)
    n = 26
    for k in range(n):
        x = -.6 + k * 1.2 / (n - 1)
        m.tube([(x, 1.66, .13), (x, .97, .84)], .005, CREAM, n=3)
    for k in range(9):
        m.add([(-.6, .99 + k * .035, .82 - k * .036), (.6, .99 + k * .035, .82 - k * .036), (.6, 1.027 + k * .035, .782 - k * .036), (-.6, 1.027 + k * .035, .782 - k * .036)], [(0, 1, 2, 3), (3, 2, 1, 0)], [RED, GOLD, TEAL][k % 3], jitter=.05)
    m.solid((0, .8, .5), (1.55, 1.7, .9))


def spinner(m):
    m.lathe([(.27, -.02), (.31, -.02), (.31, .02), (.27, .02), (.27, -.02)], OAK, c=(-.15, .72, .35), R=P.rot('x', 90), n=20, close=(False, False))
    for k in range(4):
        a = k * .785
        m.tube([(-.15 + math.cos(a) * .28, .72 + math.sin(a) * .28, .35), (-.15 - math.cos(a) * .28, .72 - math.sin(a) * .28, .35)], .01, DARK, n=5)
    m.beam((-.45, .36, .35), (.45, .48, .35), .1, .05, WOOD)
    for x, z in ((-.35, .15), (-.35, .55), (.35, .35)):
        m.beam((x, .42, .35), (x, 0, z), .04, .04, DARK)
    m.tube([(.38, .48, .35), (.38, 1.0, .35)], .015, DARK, n=5)
    m.ball((.38, 1.02, .35), (.08, .16, .08), CREAM, n=10, m=7)
    m.solid((0, .5, .35), (1.0, 1.0, .5))


def mirror(m):
    m.box((0, 1.0, .18), (.74, 1.8, .05), BRASS, bevel=.02)
    m.box((0, 1.0, .21), (.62, 1.66, .01), '#bcd8dc', bevel=0, jitter=0)
    for s in (-1, 1):
        m.beam((s * .38, 0, .36), (s * .38, 1.2, .16), .05, .05, DARK)
    m.solid((0, 1.0, .2), (.8, 2, .3))


def screen(m):
    for k in range(3):
        with m.at(((k - 1) * .5, 0, .2), 22 if k % 2 else -22):
            m.box((0, .95, 0), (.52, 1.75, .03), DARK, bevel=.006)
            m.box((0, .98, .02), (.43, 1.55, .006), ['#a05a86', GOLD, '#4f6f8a'][k], bevel=0)
            for j in range(4):
                m.ball((m.r.uniform(-.14, .14), .5 + j * .32, .026), (.05, .05, .004), CREAM, n=7, m=4)
    m.solid((0, .9, .2), (1.5, 1.8, .2))


def cloaks(m):
    m.box((0, 1.72, .05), (1.3, .1, .04), DARK, bevel=.01)
    for k in range(5):
        x, c = (k - 2) * .25, m.r.choice(CLOTH)
        m.lathe([(.03, 1.68), (.1, 1.52), (.12, 1.1), (.15, .7), (.12, .68)], c, c=(x, 0, .17), n=10)
        m.lathe([(.152, .7), (.156, .73), (.15, .76)], CREAM, c=(x, 0, .17), n=10, close=(False, False))
    m.solid((0, 1.1, .17), (1.3, 1.2, .25))


# ---- 書 ----
def deskset(m):
    at(m, 0, 0, -.35, P.desk)
    at(m, .4, .765, -.4, P.books)
    at(m, -.42, .765, -.35, P.candle)
    at(m, .05, .765, -.48, P.inkwell)
    m.box((-.05, .772, -.25), (.3, .01, .22), '#f0e6cc', bevel=0)
    at(m, 0, 0, .33, P.chair, yaw=180)
    spot(m, 'tome', 'tome', .85, -.2)


def globe(m):
    """上環與下環的模型：樹幹串起一層層的土地。"""
    m.lathe([(.28, 0), (.2, .05), (.05, .1), (.05, .55), (.12, .6), (.001, .61)], DARK, n=12)
    m.tube([(0, .58, 0), (.02, .95, 0), (-.01, 1.5, .01)], [.07, .05, .06], ROOT, n=8)
    for k, (r, c) in enumerate(((.3, '#d8b25c'), (.26, '#5f7a4a'), (.22, '#8fb4bc'), (.17, '#c97a5a'))):
        m.lathe([(.06, 0), (r, .02), (r + .02, .045), (r - .02, .06), (.06, .05)], c, c=(0, .72 + k * .2, 0), n=18)
    m.lathe([(.33, 0), (.345, 0), (.345, .02), (.33, .02), (.33, 0)], BRASS, c=(0, 1.1, 0), R=P.rot('x', 62), n=26, close=(False, False))
    m.solid((0, .6, 0), (.5, 1.2, .5))


def bookpile(m):
    for x, z, n in ((-.25, .2, 9), (.12, .25, 5), (.33, .2, 12), (-.05, .48, 3)):
        y = 0
        for _ in range(n):
            h = m.r.uniform(.035, .07)
            m.box((x + m.r.gauss(0, .012), y + h / 2, z), (.26, h, .19), m.r.choice([RED, TEAL, '#6b5a86', '#8a6a3c', '#d0b070', '#4a5a6c']), R=P.rot('y', m.r.uniform(-20, 20)), bevel=.004)
            y += h
    m.solid((0, .3, .28), (.85, .6, .45))


def mapwall(m):
    m.box((0, 1.45, .025), (1.5, 1.05, .03), '#e8d4a0', bevel=.004)
    for s in (-1, 1):
        m.tube([(-.78, 1.45 + s * .53, .04), (.78, 1.45 + s * .53, .04)], .028, DARK, n=8)
    for r, c in ((.42, '#b08a58'), (.3, '#8fa85a'), (.19, '#c9a060')):
        m.lathe([(r - .012, 0), (r + .012, 0)], c, c=(.05, 1.45, .045), R=P.rot('x', 90), n=26, close=(False, False))
    m.tube([(-.5, 1.2, .045), (-.2, 1.38, .045), (.1, 1.4, .045), (.3, 1.7, .045)], .009, '#5b9aa0', n=4)
    for p in ((-.2, 1.5), (.28, 1.3), (.05, 1.47)):
        m.ball((p[0], p[1], .05), .022, RED, n=7, m=5)


def readnook(m):
    P.rug(m, 1.4, 1.2, ('#3f6f86', '#f0dfb8', '#b9482f'))
    for x, z, c in ((-.35, -.25, RED), (.35, -.1, TEAL), (-.1, .35, GOLD)):
        m.ball((x, .1, z), (.25, .1, .22), c, n=14, m=7)
    at(m, .48, 0, .42, P.stool, .34)
    at(m, .48, .34, .42, P.candle)
    at(m, -.45, .012, .42, P.books)


# ---- 住家 ----
def bedset(m):
    at(m, 0, 0, 1.06, P.bed)
    m.spot('seat', (.48, .58, 1.3), 90, h=.58)


def wardrobe(m):
    m.box((0, 1.0, .29), (1.16, 1.9, .54), WOOD, bevel=.02)
    m.box((0, 1.98, .29), (1.26, .1, .62), DARK, bevel=.02)
    for s in (-1, 1):
        m.box((s * .28, 1.05, .565), (.5, 1.6, .02), OAK, bevel=.008)
        m.box((s * .28, 1.35, .58), (.34, .7, .012), mix(OAK, TEAL, .4), bevel=.006)
        m.ball((s * .06, 1.05, .595), .022, BRASS, n=7, m=5)
    m.solid((0, 1, .29), (1.16, 2, .56))


def roundset(m):
    P.table_round(m, .5)
    at(m, .05, .765, 0, P.candle)
    at(m, -.2, .765, .15, P.plate)
    at(m, .15, .765, -.25, P.mug)
    at(m, -.82, 0, 0, P.chair, yaw=90)
    at(m, .45, 0, .72, P.chair, yaw=212)


def longset(m):
    P.table_long(m, 1.6)
    for s in (-1, 1):
        at(m, 0, 0, s * .72, P.bench, 1.3, yaw=180 if s > 0 else 0)
        at(m, s * .4, .765, .12, P.plate, 'stew')
    at(m, 0, .765, -.1, P.jug)


def washing(m):
    at(m, 0, 0, .23, P.washstand)
    spot(m, 'basin', 'wash', .9, .3)


def cradle(m):
    m.loft([[(x * .42, .3 + y, z * .25 + .3) for x, y, z in ((-1, .25, -1), (1, .25, -1), (1, .25, 1), (-1, .25, 1))], [(x * .36, .28, z * .18 + .3) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]], OAK)
    m.ball((0, .5, .3), (.3, .08, .18), CREAM, n=10, m=6)
    m.solid((0, .3, .3), (.85, .6, .5))


def face(m, r=.15, c=CREAM):
    m.lathe([(.001, .02), (r, .02), (r + .025, .01), (r + .025, -.02)], BRASS, R=P.rot('x', 90), n=18)
    m.lathe([(.001, .024), (r - .01, .024)], c, R=P.rot('x', 90), n=18)
    for a, l in ((m.r.uniform(0, 6), .8), (m.r.uniform(0, 6), .55)):
        m.beam((0, 0, .03), (math.sin(a) * r * l, math.cos(a) * r * l, .03), .014, .006, DARK, bevel=0)


def tallclock(m):
    m.box((0, .2, .19), (.52, .4, .36), DARK, bevel=.02)
    m.box((0, .95, .17), (.38, 1.15, .28), WOOD, bevel=.012)
    m.box((0, .95, .315), (.2, .85, .01), '#3a2830', bevel=0)
    m.tube([(0, 1.3, .33), (0, .8, .33)], .008, BRASS, n=5)
    m.lathe([(.001, .01), (.065, 0)], BRASS, c=(0, .76, .33), R=P.rot('x', 90), n=12)
    m.box((0, 1.75, .19), (.5, .48, .34), WOOD, bevel=.02)
    at(m, 0, 1.75, .37, face, .16)
    m.add([(-.3, 1.99, .36), (.3, 1.99, .36), (0, 2.2, .36), (-.3, 1.99, .02), (.3, 1.99, .02), (0, 2.2, .02)], [(0, 1, 2), (4, 3, 5), (0, 2, 5, 3), (1, 4, 5, 2)], DARK)
    m.solid((0, 1, .19), (.52, 2, .36))


def clockwall(m):
    for k, (x, y, r) in enumerate(((-.6, 1.7, .14), (-.25, 1.35, .1), (.05, 1.75, .17), (.42, 1.4, .12), (.68, 1.8, .09), (-.6, 1.1, .09), (.1, 1.1, .08))):
        m.box((x, y, .03), (r * 2.5, r * 2.9, .06), [WOOD, DARK, OAK][k % 3], bevel=.01)
        at(m, x, y + r * .15, .085, face, r, m.r.choice([CREAM, '#f0d8a0', '#dfe8e8']))


def clockbench(m):
    at(m, 0, 0, .36, P.table_long, 1.5, .66)
    for k in range(9):
        r = m.r.uniform(.025, .07)
        m.lathe([(.001, 0), (r, 0), (r, .012), (.001, .014)], BRASS, c=(m.r.uniform(-.62, .62), .768, .36 + m.r.uniform(-.2, .22)), n=12)
    at(m, .35, .9, .28, face, .12)
    m.box((.35, .84, .22), (.3, .16, .08), DARK, bevel=.01)
    at(m, -.55, .765, .3, P.candle)


def nets(m):
    at(m, 0, 0, .2, lambda q: None)
    m.tube([(-.8, 1.9, .08), (.8, 1.9, .08)], .03, OAK, n=6)
    for k in range(9):
        x = -.72 + k * .18
        m.tube([(x, 1.9, .09), (x + .1, 1.3, .14), (x * .8, .75, .18)], .009, '#c9b48a', n=3)
        m.tube([(x, 1.9, .09), (x - .1, 1.3, .14), (x * .8 + .08, .75, .18)], .009, '#c9b48a', n=3)
    for k in range(5):
        m.ball((-.6 + k * .3, .78, .2), .05, [RED, CREAM][k % 2], n=9, m=6)
    at(m, .55, 0, .22, P.bucket)
    m.tube([(-.7, 0, .3), (-.62, 2.2, .06)], .014, OAK, n=5)


def shipmodel(m):
    m.box((0, .62, .25), (1.05, .06, .44), DARK, bevel=.01)
    for s in (-1, 1):
        m.box((s * .44, .3, .25), (.07, .6, .38), DARK)
    m.loft([[(x, .86, .25 + z) for x, z in ((-.42, 0), (-.2, .11), (.2, .11), (.44, 0), (.2, -.11), (-.2, -.11))], [(x, .7, .25 + z) for x, z in ((-.3, 0), (-.15, .04), (.15, .04), (.3, 0), (.15, -.04), (-.15, -.04))]], '#8a4a34')
    for x, h in ((-.16, .5), (.12, .62)):
        m.tube([(x, .85, .25), (x, .85 + h, .25)], .01, OAK, n=5)
        for j in range(2):
            y = .95 + j * .26
            m.add([(x - .02, y, .13), (x - .02, y, .37), (x + .07, y + .12, .36), (x + .07, y + .12, .14), (x - .01, y + .23, .16), (x - .01, y + .23, .34)], [(0, 1, 2, 3), (3, 2, 5, 4), (3, 2, 1, 0), (4, 5, 2, 3)], CREAM)
    m.solid((0, .4, .25), (1.05, .9, .44))


def blackboard(m):
    for s in (-1, 1):
        m.beam((s * .7, 0, .34), (s * .6, 1.95, .08), .06, .06, OAK)
    m.box((0, 1.35, .16), (1.5, .95, .05), OAK, bevel=.01)
    m.box((0, 1.35, .19), (1.38, .83, .01), '#3a4a48', bevel=0, jitter=0)
    for r in (.14, .22, .3):
        m.lathe([(r - .006, 0), (r + .006, 0)], CREAM, c=(-.28, 1.35, .198), R=P.rot('x', 90), n=22, close=(False, False))
    for k in range(5):
        m.box((.34, 1.62 - k * .13, .198), (.5 - (k * 7 % 4) * .08, .018, .004), CREAM, bevel=0, jitter=0)
    m.solid((0, 1, .2), (1.5, 2, .3))


def smalldesks(m):
    for x in (-.42, .42):
        m.box((x, .5, -.2), (.62, .04, .42), OAK, bevel=.008)
        for s in (-1, 1):
            m.box((x + s * .26, .25, -.2), (.05, .5, .36), DARK)
        m.box((x, .526, -.2), (.2, .01, .15), CREAM, bevel=0)
        at(m, x, 0, .28, P.stool, .34)
    m.solid((0, .28, -.2), (1.5, .55, .42))


def easel(m):
    for s in (-1, 1):
        m.beam((s * .36, 0, .7), (s * .05, 1.8, .4), .04, .04, OAK)
    m.beam((0, 0, .08), (0, 1.7, .38), .04, .04, OAK)
    m.box((0, 1.15, .56), (.74, .6, .03), CREAM, bevel=.004)
    for c, x, y, r in (('#5b9aa0', -.1, 1.25, .2), ('#e0623a', .12, 1.1, .1), (GOLD, .2, 1.3, .07), (LEAF, -.2, 1.0, .09)):
        m.ball((x, y, .58), (r, r * .7, .004), c, n=10, m=4)
    m.box((0, .84, .6), (.66, .03, .08), DARK)
    m.solid((0, .8, .45), (.7, 1.6, .4))


def lutes(m):
    for k in range(3):
        x = (k - 1) * .45
        m.lathe([(.001, 1.0), (.1, 1.05), (.15, 1.18), (.11, 1.34), (.03, 1.42)], ['#b9783c', '#8a4a34', GOLD][k], c=(x, 0, .1), n=12)
        m.box((x, 1.62, .1), (.04, .45, .025), DARK, bevel=.004)


def birdcage(m):
    m.lathe([(.2, 0), (.03, .04), (.025, .95)], IRON, n=9)
    m.lathe([(.001, .95), (.25, .95), (.25, .99), (.001, .99)], BRASS, n=16)
    for k in range(14):
        a = k * math.tau / 14
        m.tube([(math.cos(a) * .24, .98, math.sin(a) * .24), (math.cos(a) * .24, 1.35, math.sin(a) * .24), (math.cos(a) * .13, 1.55, math.sin(a) * .13), (0, 1.62, 0)], .007, BRASS, n=4)
    m.tube([(-.2, 1.18, 0), (.2, 1.18, 0)], .01, OAK, n=5)
    c = m.r.choice(['#e0b04c', '#5b9ac0', '#d8642e'])
    m.ball((.03, 1.25, 0), (.045, .06, .05), c, n=9, m=6)
    m.ball((.05, 1.325, .01), .035, c, n=8, m=6)
    m.tube([(.0, 1.22, -.02), (-.06, 1.12, -.05)], [.02, .006], mix(c, DARK, .3), n=5)
    m.solid((0, .8, 0), (.45, 1.6, .45))


def dresser(m):
    m.box((0, .45, .24), (1.3, .86, .46), WOOD, bevel=.015)
    for s in (-1, 1):
        for y in (.25, .62):
            m.box((s * .31, y, .48), (.56, .32, .02), OAK, bevel=.008)
            m.ball((s * .31, y, .5), .02, BRASS, n=6, m=4)
    for y in (1.2, 1.55):
        m.box((0, y, .12), (1.24, .03, .2), WOOD)
    for k in range(5):
        for y in (1.215, 1.565):
            m.lathe([(.001, .012), (.1, 0), (.11, .015)], m.r.choice([CREAM, TEAL, '#d8c090']), c=(-.48 + k * .24, y + .11, .07), R=P.rot('x', 78), n=14)
    for s in (-1, 1):
        m.box((s * .63, 1.25, .12), (.04, .75, .22), WOOD)
    at(m, .3, .9, .25, P.jug)
    m.solid((0, .9, .24), (1.3, 1.8, .46))


def catbed(m):
    m.lathe([(.2, .02), (.32, .04), (.34, .12), (.27, .15), (.22, .07), (.001, .06)], '#b98a4f', n=16)
    m.tube([(math.cos(a) * .13, .13, math.sin(a) * .11) for a in np.linspace(.3, 5.2, 12)], [.05, .07, .08, .085, .085, .08, .075, .07, .065, .05, .045, .03], '#5a4a48', n=8)
    m.ball((.12, .15, .05), (.055, .05, .05), '#5a4a48', n=9, m=6)


def paintings(m):
    for x, y, w, h in ((-.45, 1.5, .55, .7), (.15, 1.65, .5, .4), (.5, 1.25, .4, .5)):
        with m.at((x, y, .03)):
            P.painting(m, w, h)


# ---- 從天花板垂下來的：原點在天花板 ----
def line(m, w):
    m.tube([(-w / 2, -.25, 0), (w / 2, -.25, 0)], .018, WOOD, n=5)
    for s in (-1, 1):
        m.tube([(s * w * .42, 0, 0), (s * w * .42, -.25, 0)], .008, IRON, n=4)


def hangherbs(m, w=4.0):
    line(m, w)
    for k in range(int(w / .28)):
        x, c = -w / 2 + .15 + k * .28, m.r.choice([LEAF, '#8f9a5a', '#a06a7a', '#c8a84a', '#6f7f5a'])
        for _ in range(6):
            m.ball((x + m.r.gauss(0, .035), -.41 - m.r.random() * .18, m.r.gauss(0, .035)), (.04, .07, .04), c, n=6, m=4)


def hangpans(m):
    line(m, 1.8)
    for k in range(5):
        x, r, c = -.72 + k * .36, .09 + (k * 3 % 4) * .018, [IRON, '#b9703c'][k % 2]
        m.tube([(x, -.25, 0), (x, -.5, 0)], .01, c, n=5)
        m.lathe([(.001, 0), (r, .01), (r + .02, .06)], c, c=(x, -.5 - r, 0), R=P.rot('x', 90), n=14)


def hangtools(m):
    line(m, 1.8)
    for k in range(6):
        x = -.75 + k * .3
        m.tube([(x, -.25, 0), (x, -.62, 0)], .013, OAK, n=5)
        m.box((x, -.64, 0), (.13 if k % 2 else .06, .06, .05), IRON, bevel=.006)


def hangcloth(m):
    line(m, 2.4)
    for k in range(4):
        x, c, h = -.85 + k * .57, m.r.choice(CLOTH), m.r.uniform(.35, .6)
        m.add([(x - .22, -.25, .01), (x + .22, -.25, .01), (x + .2, -.25 - h, .05), (x - .2, -.25 - h, -.03)], [(3, 2, 1, 0), (0, 1, 2, 3)], c)


def hangpaper(m):
    line(m, 2.6)
    for k in range(9):
        x = -1.1 + k * .275
        m.add([(x - .09, -.26, 0), (x + .09, -.26, 0), (x + .09, -.5, .03), (x - .09, -.5, -.02)], [(3, 2, 1, 0), (0, 1, 2, 3)], mix(CREAM, '#d8b880', m.r.random()))


def hangwheat(m):
    line(m, 2.0)
    for k in range(6):
        x = -.8 + k * .32
        for j in range(7):
            a = j * .9
            m.tube([(x, -.25, 0), (x + math.cos(a) * .05, -.5, math.sin(a) * .05), (x + math.cos(a) * .09, -.66, math.sin(a) * .09)], [.006, .006, .018], '#e0b85c', n=4)


def hangfish(m):
    line(m, 1.8)
    for k in range(6):
        x = -.75 + k * .3
        m.ball((x, -.48, 0), (.035, .17, .02), mix('#8fa6a8', '#c9b48a', m.r.random() * .5), n=8, m=6)
        m.ball((x, -.66, 0), (.05, .04, .008), '#7a9094', n=6, m=4)


def chandelier(m):
    with m.at((0, -.98, 0)):
        P.chandelier(m, .42)
    m.spot('lamp', (0, -.85, 0), indoor=True)


def lanternhang(m):
    m.tube([(0, 0, 0), (0, -.62, 0)], .012, IRON, n=5)
    m.lathe([(.05, -.62), (.14, -.68), (.13, -.7)], IRON, n=8)
    m.lathe([(.1, -.7), (.11, -.8), (.1, -.92)], AMBER, n=8, tag='glow')
    for k in range(4):
        a = k * 1.571 + .4
        m.tube([(math.cos(a) * .12, -.69, math.sin(a) * .12), (math.cos(a) * .115, -.93, math.sin(a) * .115)], .009, IRON, n=4)
    m.lathe([(.12, -.92), (.13, -.95), (.001, -.96)], IRON, n=8)
    m.spot('lamp', (0, -.85, 0), indoor=True)


def candlestand(m):
    m.lathe([(.16, 0), (.05, .05), (.025, .12), (.025, 1.2), (.1, 1.25)], IRON, n=9)
    for x, z in ((0, 0), (-.07, .04), (.06, .05)):
        at(m, x, 1.25, z, P.candle, .14)
    m.spot('lamp', (0, 1.5, 0), indoor=True)
    m.solid((0, .6, 0), (.25, 1.2, .25))


# ---- 街頭場景用 ----
def puppets(m):
    for s in (-1, 1):
        m.box((s * .78, 1.1, 0), (.08, 2.2, .5), DARK, bevel=.01)
    m.box((0, .55, .22), (1.5, 1.1, .05), RED, bevel=.01)
    for k in range(5):
        m.ball((-.56 + k * .28, .55, .25), (.07, .07, .01), GOLD, n=8, m=4)
    m.box((0, 1.5, -.2), (1.5, .85, .03), '#8fc8d0', bevel=0)
    m.box((0, 2.2, 0), (1.75, .16, .62), GOLD, bevel=.02)
    for s in (-1, 1):
        m.add([(s * .74, 2.12, .2), (s * .74, 1.1, .2), (s * .58, 1.1, .22), (s * .36, 2.12, .2)], [(0, 1, 2, 3), (3, 2, 1, 0)], RED)
    for x, c in ((-.25, TEAL), (.25, '#d98a45')):
        m.lathe([(.11, 1.12), (.07, 1.34), (.03, 1.38)], c, c=(x, 0, .02), n=9)
        m.ball((x, 1.45, .02), .075, '#f0cfa8', n=10, m=7)
        m.ball((x, 1.5, 0), (.08, .05, .08), [DARK, RED][x > 0], n=9, m=5)
    m.solid((0, 1.1, 0), (1.65, 2.2, .55))


def candystand(m):
    at(m, 0, 0, 0, P.table_long, 1.3, .6)
    for s in (-1, 1):
        m.tube([(s * .6, .76, -.2), (s * .6, 1.95, -.2)], .022, OAK, n=6)
    for k in range(6):
        x0, x1 = -.75 + k * .25, -.5 + k * .25
        m.add([(x0, 1.9, -.5), (x1, 1.9, -.5), (x1, 1.9, .35), (x0, 1.9, .35)], [(3, 2, 1, 0), (0, 1, 2, 3)], [CREAM, '#d87aa0'][k % 2])
    for k in range(9):
        x = -.5 + k * .125
        m.tube([(x, .77, .1), (x, 1.05, .12)], .006, CREAM, n=4)
        for j in range(3):
            m.ball((x, 1.03 + j * .055, .12), .03, ['#d8402e', '#e0a030', '#8fb84a'][(k + j) % 3], n=8, m=6)


def potwheel(m):
    m.lathe([(.3, 0), (.32, .06), (.06, .1), (.05, .55), (.24, .58), (.25, .62), (.001, .62)], OAK, n=14)
    m.lathe([(.08, .62), (.14, .7), (.12, .82), (.07, .88), (.09, .93)], CLAY, n=14)
    for x, z, s in ((.55, .1, 1), (.62, -.25, .8), (-.58, -.1, .9)):
        m.lathe([(.07 * s, 0), (.12 * s, .1 * s), (.08 * s, .22 * s), (.1 * s, .27 * s)], mix(CLAY, GOLD, m.r.random() * .5), c=(x, 0, z), n=12)
    m.solid((0, .35, 0), (.5, .7, .5))


def measure(m):
    """量身高的木柱，刻痕很多。"""
    m.box((0, 1.1, 0), (.24, 2.2, .1), OAK, bevel=.012)
    for k in range(18):
        m.box((.02, .5 + k * .08, .056), (.16 if k % 5 == 0 else .09, .012, .006), RED if k in (4, 9) else DARK, bevel=0)
    m.solid((0, 1.1, 0), (.25, 2.2, .15))


DECOR = dict(
    counter=counter(3.0), counterstone=counter(2.4, True), countershort=counter(1.9),
    stovepot=stovepot, ovenbig=ovenbig, breadshelf=lambda m: case(m, 1.5, 1.7, 3, f_bread, .42), jarshelf=lambda m: case(m, 1.5, 1.9, 5, f_jars, .34), potshelf=lambda m: case(m, 1.3, 1.5, 3, f_pots, .36, OAK, False),
    sacks=sacks, barrels=barrels, crates=crates, breadtable=breadtable,
    forge=forge, anvilset=anvilset, toolwall=toolwall, swordwall=swordwall, armor=armor, quench=quench, spears=spears, grindstone=grindstone, shields=shields,
    brewpot=brewpot, herbbed=herbbed, bigplant=bigplant, drawers=lambda m: case(m, 1.5, 1.8, 7, f_drawers, .4), bottles=lambda m: case(m, 1.5, 2.1, 5, f_bottles, .34), stillset=stillset,
    clothshelf=lambda m: case(m, 1.6, 2.0, 6, f_cloth, .42), dummy=dummy('#a05a86', GOLD), dummy2=dummy(TEAL, CREAM), dummy3=dummy('#4f6f8a', '#d98a45', True), clothtable=clothtable, loom=loom, spinner=spinner, mirror=mirror, screen=screen, cloaks=cloaks,
    bookcase=lambda m: case(m, 1.5, 2.3, 6, f_books, .33), bookcase2=lambda m: case(m, 1.1, 1.5, 4, f_books, .33, OAK), deskset=deskset, globe=globe, bookpile=bookpile, mapwall=mapwall, readnook=readnook,
    bedset=bedset, wardrobe=wardrobe, roundset=roundset, longset=longset, washing=washing, cradle=cradle, tallclock=tallclock, clockwall=clockwall, clockbench=clockbench, nets=nets, shipmodel=shipmodel, blackboard=blackboard, smalldesks=smalldesks, easel=easel, lutes=lutes, birdcage=birdcage, dresser=dresser, catbed=catbed, paintings=paintings,
    hangherbs=hangherbs, hangpans=hangpans, hangtools=hangtools, hangcloth=hangcloth, hangpaper=hangpaper, hangwheat=hangwheat, hangfish=hangfish, chandelier=chandelier, lanternhang=lanternhang, candlestand=candlestand,
    puppets=puppets, candystand=candystand, potwheel=potwheel, measure=measure,
)
