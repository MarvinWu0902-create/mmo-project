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
from models.tavern import AMBER, DARK, IRON, LEAF, MOSS, PLASTER, ROOT, STONE, TEAL, WOOD, lantern

PLANK = '#a07552'
CREAM, RED, BRASS = P.CREAM, P.RED, P.BRASS
WALLS = ['#ecd9ac', '#dfd3b8', '#e8cfa6', '#cdbda0', '#e9dcc0', '#d9c3a0', '#e3c9b0', '#d5d0b4']
ROOFS = ['#8a4f42', '#4f6f8a', '#7d7350', '#5f5a68', '#2f7f7a', '#9a5f3a', '#6b6f78', '#7a4a52']
W2, W3 = [['flower', None, 'shutter'], ['bay', None], [None, 'square', 'flower'], ['square', None]], [['shutter', 'square', 'flower'], ['diamond', 'round', 'diamond'], ['square', 'shutter', 'square'], ['flower', 'diamond', 'square']]

# 民宅：寬、深、樓層
HOUSES = [(5.2, 5.8, 2), (5.6, 6, 3), (6.0, 6, 2), (6.4, 6, 3), (6.8, 6, 2), (7.2, 6, 2), (5.4, 6, 2), (6.2, 6, 2), (7.0, 6, 3), (5.0, 5.6, 2), (6.6, 6, 2), (5.8, 6, 3)]


def house(i):
    def f(m):
        w, d, n = HOUSES[i]
        K.house(m, w, d, n, ROOFS[i % 8], WALLS[(i * 3) % 8], (['single', 'double'][i % 3 == 1], ['left', 'mid', 'right'][i % 3], ['#7a4a3a', '#4f6a5a', '#3f5f78', '#6b4636'][i % 4]),
                [W2[i % 4], W3[i % 4], W3[(i + 1) % 4]], None)
        if i % 3 == 0:
            with m.at((w * .28, 0, d / 2 + .1)):
                K.ivy(m, 1.5, 4.2, 70)
        if i % 4 == 2:
            with m.at((-w * .2, 0, -d * .2)):
                K.chimney_stone(m, 2.8 + 2.5 * (n - 1) + 2.6, .7)
    return f


def far_house(i):
    """遠看用：外形、屋頂和會亮的窗。"""
    m = Model(i)
    w, d, n = HOUSES[i]
    h = 2.8 + 2.5 * (n - 1)
    block(m, w, d, h, WALLS[(i * 3) % 8], ROOFS[i % 8])
    return m


def block(m, w, d, h, wall, roof):
    m.box((0, h / 2, .2), (w, h, d + .3), wall, bevel=0, jitter=0)
    r, q = d * .52 - .1, d / 2 + .7
    m.add([(-w / 2 - .45, h - .2, -q), (w / 2 + .45, h - .2, -q), (w / 2 + .45, h + r, .2), (-w / 2 - .45, h + r, .2), (-w / 2 - .45, h - .2, q + .4), (w / 2 + .45, h - .2, q + .4)],
          [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2), (1, 0, 4, 5)], roof, jitter=0)
    for f in range(int(h / 2.6)):
        y = 1.5 + f * 2.6
        for s in (-1, 1):
            for z, k in ((d / 2 + .36, 1), (-d / 2 + .04, -1)):
                m.box((s * w * .27, y, z), (.9, 1.0, .02), '#ffd79a', bevel=0, tag='glass', jitter=0)
    for f in range(1, int(h / 2.6) + 1):
        m.box((0, min(f * 2.7, h - .1), .2), (w + .06, .2, d + .38), DARK, bevel=0, jitter=0)


def mid(w, d, n, wall, roof, seed, h1=2.8, door=None, awn=None):
    """中距離：形狀、木骨架、窗框與門都保留，但零件很少。"""
    m = Model(seed)
    h = h1 + 2.5 * (n - 1)
    out = .4 if n > 1 else 0
    m.box((0, h1 / 2, 0), (w, h1, d), wall, bevel=0, jitter=0)
    if n > 1:
        m.box((0, h1 + (h - h1) / 2, out / 2), (w, h - h1, d + out), wall, bevel=0, jitter=0)
    r, q = d * .52 - .1, d / 2 + .65
    v = [(-w / 2 - .45, h - .22, -q + out / 2), (w / 2 + .45, h - .22, -q + out / 2), (w / 2 + .45, h + r, out / 2), (-w / 2 - .45, h + r, out / 2), (-w / 2 - .45, h - .22, q + out), (w / 2 + .45, h - .22, q + out)]
    v += [(x, y - .14, z) for x, y, z in v]
    m.add(v, [(0, 1, 2, 3), (3, 2, 5, 4), (7, 6, 9, 8), (8, 9, 10, 11), (0, 3, 9, 6), (3, 4, 10, 9), (1, 7, 8, 2), (2, 8, 11, 5), (1, 0, 6, 7), (4, 5, 11, 10)], roof, jitter=.02)
    for k in range(1, 5):
        for s in (-1, 1):
            t = k / 5
            z, y = (q + (out if s > 0 else -out / 2)) * s * (1 - t) + out / 2 * t, h - .2 + (r + .22) * t
            m.box((0, y, z), (w + .8, .03, .05), mix(roof, '#1f2a30', .35), bevel=0, jitter=0)
    for s in (-1, 1):
        m.add([(s * w / 2, h, -d / 2), (s * w / 2, h, d / 2 + out), (s * w / 2, h + r - .1, out / 2)], [(0, 2, 1) if s > 0 else (0, 1, 2)], wall, jitter=0)
    K_, xs = .13, np.linspace(-w / 2 + .1, w / 2 - .1, 4)
    for f in range(n):
        y0, y1 = (0, h1) if f == 0 else (h1 + (f - 1) * 2.5, h1 + f * 2.5)
        z = d / 2 + (out if f else 0) + .02
        for x in xs:
            m.box((x, (y0 + y1) / 2, z), (K_, y1 - y0, .07), WOOD, bevel=0, jitter=0)
        for y in (y0 + .08, y1 - .08):
            m.box((0, y, z), (w + .04, .15, .09), DARK, bevel=0, jitter=0)
        for s in (-1, 1):
            for zz in (-d / 2 + .1, 0, d / 2 - .1):
                m.box((s * (w / 2 + .01), (y0 + y1) / 2, zz), (.06, y1 - y0, K_), WOOD, bevel=0, jitter=0)
            m.box((s * (w / 2 + .01), y1 - .08, out / 2), (.07, .15, d + out), DARK, bevel=0, jitter=0)
            if f:
                pane(m, (s * (w / 2 + .03), y0 + 1.4, -d * .25), .7, .85, 90)
                pane(m, (s * (w / 2 + .03), y0 + 1.4, d * .25), .7, .85, 90)
        for k in range(3):
            x = (xs[k] + xs[k + 1]) / 2
            if f == 0 and door is not None and abs(x - door) < (xs[1] - xs[0]) * .62:
                m.box((door, 1.05, z), (1.15, 2.1, .08), '#6b4636', bevel=0)
                continue
            pane(m, (x, y0 + 1.5, z), min(.95, (xs[1] - xs[0]) * .6), 1.05, 0)
        pane(m, (w * .2, y0 + 1.5, -d / 2 - .02), .9, 1.0, 0)
    m.box((0, .14, 0), (w + .2, .3, d + .2), STONE, bevel=0, jitter=0)
    if awn:
        m.add([(0, 2.72, d / 2 + .05), (2.9, 2.72, d / 2 + .05), (2.9, 2.2, d / 2 + 1.05), (0, 2.2, d / 2 + 1.05)], [(0, 3, 2, 1), (0, 1, 2, 3)], awn)
    return m


def pane(m, c, w, h, yaw):
    with m.at(c, yaw):
        m.box((0, 0, 0), (w, h, .05), '#ffd79a', bevel=0, tag='glass', jitter=0)
        for s in (-1, 1):
            m.box((s * w / 2, 0, 0), (.1, h + .1, .12), DARK, bevel=0, jitter=0)
            m.box((0, s * h / 2, 0), (w + .24, .1, .14), DARK, bevel=0, jitter=0)
        m.box((0, 0, 0), (.05, h, .08), DARK, bevel=0, jitter=0)
        m.box((0, .12, 0), (w, .05, .08), DARK, bevel=0, jitter=0)


# ---- 可進入的商店 ----
SW, SD, FY, TOP = 7.4, 6.6, .18, 3.1
SHOPS = {'bakery': ('#9a5f3a', '#ecd9ac', '麥'), 'smithy': ('#5f5a68', '#cdbda0', '砧'), 'herbs': ('#5f7a4a', '#e3dcc0', '草'), 'tailor': ('#7a4a6a', '#ead2b8', '線'), 'books': ('#4f6f8a', '#dfd3b8', '書'), 'home': ('#8a4f42', '#e9dcc0', None)}
SDOOR, SWIN = (-2.6, -1.44, 0, 2.2), (.2, 2.6, .95, 2.1)


def shop_out(kind):
    roof, wall, sign = SHOPS[kind]

    def f(m):
        h = TOP - FY
        for yaw, dist, w, holes in ((0, SD / 2, SW, [SDOOR, SWIN]), (180, SD / 2, SW, []), (90, SW / 2, SD, []), (-90, SW / 2, SD, [])):
            a = math.radians(yaw)
            with m.at((math.sin(a) * dist, 0, math.cos(a) * dist), yaw):
                with m.at((0, FY, -.1)):
                    K.wall_panel(m, w, h, holes, wall)
                    for q in holes:
                        if q is SDOOR:
                            continue
                        with m.at(((q[0] + q[1]) / 2, (q[2] + q[3]) / 2, 0)):
                            K.window_square(m, q[1] - q[0] - .08, q[3] - q[2] - .08, .2)
                xs = (-SW / 2 + .1, -2.72, -1.3, .05, 2.75, SW / 2 - .1) if yaw == 0 else (-w / 2 + .1, 0 if yaw % 180 else -1.4, w / 2 - .1)
                with m.at((0, FY, -.02)):
                    K.frame_grid(m, w, h, xs, (h - .1,))
                if yaw:
                    with m.at((0, 0, .05)):
                        K.stone_foot(m, w + .1, h=FY + .12)
                edges = [(-w / 2, SDOOR[0]), (SDOOR[1], w / 2)] if yaw == 0 else [(-w / 2, w / 2)]
                for p, q in edges:
                    m.solid(((p + q) / 2, 1.5, -.1), (q - p, 3.0, .24))
        with m.at(((SDOOR[0] + SDOOR[1]) / 2, 0, SD / 2 + .04)):
            K.steps(m, 1.5, 1, FY, .4)
            m.box((0, FY + 2.27, .0), (1.45, .14, .3), DARK, bevel=.01)
        # 二樓是實心的
        y, h2, out = TOP, 2.5, .4
        m.box((0, y + h2 / 2, out / 2), (SW - .1, h2, SD + out - .24), wall, bevel=0, jitter=.01)
        m.box((0, y - .06, out / 2), (SW + .05, .16, SD + out), DARK, bevel=0)
        with m.at((0, y, SD / 2)):
            K.jetty(m, SW, out, 9)
        with m.at((0, y, SD / 2 + out - .04)):
            kinds = W3[len(kind) % 4]
            xs = np.linspace(-SW / 2 + .1, SW / 2 - .1, 4)
            K.frame_grid(m, SW, h2, xs, (.08, h2 - .12))
            for j, k in enumerate(kinds):
                with m.at(((xs[j] + xs[j + 1]) / 2, 1.35, .02)):
                    if k == 'round':
                        K.window_round(m)
                    else:
                        K.window_square(m, .9, 1.05, .14)
                        if k == 'shutter':
                            K.shutters(m, .9, 1.05, roof)
                        if k == 'flower':
                            with m.at((0, -.62, .06)):
                                K.flower_box(m, 1.0)
        for s in (-1, 1):
            with m.at((s * (SW / 2 - .02), y, out / 2), s * 90):
                K.frame_grid(m, SD, h2, (-SD / 2 + .1, 0, SD / 2 - .1), (.08, h2 - .12))
            with m.at((s * (SW / 2 - .04), y + h2 - .05, out / 2), s * 90):
                K.gable(m, SD + out, SD * .47, wall)
        with m.at((0, y + h2 - .1, out / 2)):
            K.roof_tiles(m, SW + .9, SD + out + 1.0, SD * .52, 11, 15, roof)
        m.solid((0, y + h2 / 2, out / 2), (SW, h2, SD + out))
        with m.at((1.4, 2.72, SD / 2 + .1)):
            K.awning(m, 2.9, 1.0, {'bakery': ('#d98a45', CREAM), 'smithy': ('#6b6f78', '#a9a4a0'), 'herbs': ('#6f8a4e', CREAM), 'tailor': ('#a05a86', CREAM), 'books': ('#3f6f86', CREAM), 'home': ('#8a4f42', CREAM)}[kind])
        if sign:
            with m.at((-.55, 2.75, SD / 2 + .1)):
                K.sign_hang(m, sign)
        with m.at((-.95, 1.9, SD / 2 + .08)):
            K.wall_lamp(m)
        for x in (-3.3, 3.2):
            with m.at((x, 0, SD / 2 + .45)):
                P.pot_plant(m, .9, '#e0623a' if kind != 'books' else '#8fa3d8')
    return f


def rolls(m, n=7):
    for k in range(n):
        c = m.r.choice([RED, TEAL, '#e8c67a', '#6b5a86', CREAM, '#a05a86', '#8fa84a'])
        m.tube([((k - n / 2 + .5) * .17, .08 + (k % 2) * .03, -.16), ((k - n / 2 + .5) * .17, .08 + (k % 2) * .03, .16)], .075, c, n=8)


def mannequin(m, color):
    m.lathe([(.16, 0), (.14, .03), (.03, .06), (.025, .8)], DARK, n=9)
    m.lathe([(.12, .8), (.28, .82), (.17, 1.1), (.15, 1.25), (.19, 1.42), (.12, 1.55), (.04, 1.6), (.04, 1.66)], color, n=14)
    m.lathe([(.29, .8), (.3, .83), (.28, .86)], '#e8c67a', n=14, close=(False, False))
    m.solid((0, .8, 0), (.45, 1.6, .45))


def herbs_hung(m, w=2.4):
    m.tube([(-w / 2, 0, 0), (w / 2, 0, 0)], .018, WOOD, n=5)
    for k in range(int(w / .28)):
        x = -w / 2 + .15 + k * .28
        c = m.r.choice([LEAF, '#8f9a5a', '#a06a7a', '#c8a84a', '#6f7f5a'])
        for _ in range(6):
            m.ball((x + m.r.gauss(0, .035), -.16 - m.r.random() * .18, m.r.gauss(0, .035)), (.04, .07, .04), c, n=6, m=4)


def shop_in(kind):
    def f(m):
        n = 16
        for i in range(n):
            m.box((-SW / 2 + .2 + (i + .5) * (SW - .4) / n, FY - .03, 0), ((SW - .4) / n - .008, .06, SD - .36), PLANK if kind != 'smithy' else '#8a7c74', bevel=0, jitter=.1)
        m.box((-2.02, FY - .03, SD / 2 - .05), (1.16, .07, .34), DARK, bevel=.01)
        m.box((0, TOP - .17, 0), (SW - .3, .04, SD - .3), PLASTER, bevel=0, jitter=0)
        for x in (-2.4, 0, 2.4):
            m.beam((x, TOP - .26, -SD / 2 + .15), (x, TOP - .26, SD / 2 - .15), .15, .18, DARK)
        m.spot('lamp', (-1.6, 2.1, .6), indoor=True)
        m.spot('lamp', (1.9, 2.1, -.3), indoor=True)
        m.spot('keeper', (1.1, FY, -1.75), 0)
        with m.at((0, FY, 0)):
            with m.at((0, 1.95, .4)):
                P.chandelier(m, .38)
            with m.at((1.1, 0, -1.05)):
                P.counter(m, 3.2)
                m.spot('thing', (-.2, 1.15, .1), id='till', use='shop')
            if kind == 'bakery':
                with m.at((-2.7, 0, -2.6)):
                    P.stove(m)
                    with m.at((0, .93, 0)):
                        P.cauldron(m)
                    m.spot('steam', (0, 1.6, 0))
                for x in (.3, 1.9):
                    with m.at((x, .9, -2.95)):
                        P.shelf(m, 1.4, 2)
                for x, k in ((0, 'bread'), (.6, 'bread'), (2.2, 'veg')):
                    with m.at((x + .2, 1.1, -1.0)):
                        P.basket(m, k)
                with m.at((-2.9, 0, .4), 90):
                    P.table_long(m, 1.5)
                    for x in (-.5, 0, .5):
                        with m.at((x, .765, 0), 20):
                            P.plate(m, 'bread')
                    m.spot('thing', (0, .8, 0), id='bread', use='eat')
                for p in ((3.0, 0, 1.6), (2.95, 0, 2.2)):
                    with m.at(p, 30):
                        P.sack(m)
            elif kind == 'smithy':
                with m.at((-2.3, 0, -2.75)):
                    P.hearth(m)
                    m.spot('thing', (0, .5, .75), id='forge', use='stoke')
                with m.at((-2.6, 0, -.2), 20):
                    P.anvil(m)
                    m.spot('thing', (0, .82, 0), id='anvil', use='hammer')
                with m.at((1.4, .2, -3.05)):
                    P.tool_rack(m)
                with m.at((3.0, 0, 1.3)):
                    P.barrel(m)
                    for k in range(5):
                        a = k * 1.26
                        m.beam((math.cos(a) * .12, .5, math.sin(a) * .12), (math.cos(a) * .22, 1.55, math.sin(a) * .22), .05, .02, '#aeb8bc', bevel=.004)
                with m.at((2.9, 0, 2.3)):
                    P.crate(m)
                with m.at((-3.0, 0, 1.4)):
                    P.trough(m, 1.0)
                    m.spot('thing', (0, .5, .1), id='quench', use='wash')
            elif kind == 'herbs':
                with m.at((1.2, .5, -3.0)):
                    P.shelf(m, 2.4, 4)
                with m.at((-2.6, 0, -2.7)):
                    P.stove(m)
                    with m.at((0, .93, 0)):
                        P.cauldron(m)
                    m.spot('steam', (0, 1.6, 0))
                    m.spot('thing', (0, 1.5, .1), id='brew', use='brew')
                for z in (-.4, 1.2):
                    with m.at((.4, 2.55, z)):
                        herbs_hung(m, 4.4)
                with m.at((-3.05, 0, .6), 90):
                    P.planter(m, 1.6)
                    m.spot('thing', (0, .5, .05), id='herbbed', use='smell')
                with m.at((2.95, 0, 1.9)):
                    P.pot_plant(m, 1.5, '#8fa3d8')
            elif kind == 'tailor':
                for x in (.2, 1.9):
                    for y in (.9, 1.45, 2.0):
                        with m.at((x, y, -2.98)):
                            m.box((0, -.03, 0), (1.5, .04, .34), WOOD, bevel=.006)
                            rolls(m, 8)
                for p, c in (((-2.9, 0, -2.3), '#a05a86'), ((-2.95, 0, -1.2), TEAL), ((2.9, 0, 1.6), RED)):
                    with m.at(p):
                        mannequin(m, c)
                with m.at((-.4, .005, 1.1)):
                    P.rug(m, 2.6, 1.7, ('#a05a86', '#e8c67a', TEAL))
                with m.at((-2.95, 0, .9), 90):
                    P.table_long(m, 1.4)
                    with m.at((0, .77, 0)):
                        rolls(m, 4)
                    m.spot('thing', (0, .95, 0), id='cloth', use='cloth')
                with m.at((2.3, 0, 2.3), -130):
                    P.chair(m)
            elif kind == 'books':
                for x in (-.1, 1.5):
                    with m.at((x, 0, -3.0)):
                        P.shelf(m, 1.5, 5, 'books')
                        m.solid((0, 1.2, 0), (1.5, 2.4, .3))
                for z in (-2.0, -.2):
                    with m.at((-3.35, 0, z), 90):
                        P.shelf(m, 1.6, 5, 'books')
                        m.solid((0, 1.2, 0), (1.6, 2.4, .3))
                with m.at((2.4, 0, 1.6), -90):
                    P.desk(m)
                    with m.at((.35, .765, 0)):
                        P.books(m)
                    with m.at((-.4, .765, .05)):
                        P.candle(m)
                    m.spot('thing', (0, .8, .1), id='tome', use='tome')
                    with m.at((0, 0, .62), 180):
                        P.chair(m)
                with m.at((-.5, .005, 1.1)):
                    P.rug(m, 2.4, 1.6, ('#3f6f86', '#f0dfb8', '#b9482f'))
            else:
                with m.at((-2.9, 0, -2.1)):
                    P.bed(m)
                    m.spot('seat', (.48, .58, .3), 90, h=.58)
                with m.at((2.5, 0, 1.75)):
                    P.table_round(m, .5)
                    with m.at((.05, .765, 0)):
                        P.candle(m)
                    with m.at((-.2, .765, .15)):
                        P.plate(m)
                    with m.at((-.85, 0, 0), 90):
                        P.chair(m)
                with m.at((1.6, .9, -3.0)):
                    P.shelf(m, 1.8, 3)
                with m.at((-3.25, 0, .2)):
                    P.barrel(m)
            with m.at((3.1, 1.6, 0), -90):
                P.painting(m, .8, .55)
    return f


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
        m.ball((math.cos(a) * r, 4.2 + (k * 7 % 10) * .2 - r * .3, math.sin(a) * r), m.r.uniform(.75, 1.15), mix(mix(LEAF, '#4f7a4a', m.r.random()), '#d8a94a', m.r.random() * .5), n=9, m=6)
    m.sway = None
    m.solid((0, 1.5, 0), (.75, 3, .75))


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
              signpost=signpost, banner=banner_pole, hedge=hedge, crops=crops, gardenwall=garden_wall, parapet=parapet, boat=boat, tree=tree)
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


def export(out):
    meta, tris = {}, {}
    # 房屋外觀由遊戲依每棟的設計即時蓋出；店鋪外殼只取牆與門窗的位置
    files = {'shops': {k: shop_out(k) for k in SHOPS}, 'rooms': {f'{k}-in': shop_in(k) for k in SHOPS}, 'marks': MARKS, 'goods': STREET}
    budget = {'houses': (6600, 1400), 'shops': (9000, 1700), 'rooms': (99999, 7000), 'marks': (11000, 1800), 'goods': (2600, 260)}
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
            a = bake_ao(a, strength=.5, reach=.9 if group != 'goods' else .3, rays=10, floor=group not in ('rooms',))
            hi, lo = budget[group]
            b = simplify(a, hi, .05) if len(a['T']) > hi else a
            c = simplify(a, lo, .16 if group != 'goods' else .08) if len(a['T']) > lo else a
            if group == 'houses':
                w, d, n = HOUSES[i]
                c = bake_ao(mid(w, d, n, WALLS[(i * 3) % 8], ROOFS[i % 8], i, door=[-w * .27, 0, w * .27][i % 3]).arrays(), strength=.45, reach=.9, rays=10)
            if group == 'shops':
                c = bake_ao(mid(SW, SD, 2, SHOPS[name][1], SHOPS[name][0], i, TOP, (SDOOR[0] + SDOOR[1]) / 2, CREAM).arrays(), strength=.45, reach=.9, rays=10)
            if name in ('hall', 'chapel'):
                PLAIN[0] = True
                q = Model(40 + i)
                f(q)
                PLAIN[0] = False
                q = q.arrays()
                c = bake_ao(simplify(q, 2600, .3) if len(q['T']) > 3200 else q, strength=.45, reach=.9, rays=8)
            gs[0].mesh(name, b)
            gs[1].mesh(name, c)
            far = far_house(i) if group == 'houses' else low_mark(name) if group == 'marks' else None
            if group == 'shops':
                far = Model(i)
                roof, wall, _ = SHOPS[name]
                block(far, SW, SD, 5.6, wall, roof)
            d = far.arrays() if far else simplify(a, 420, .5) if group == 'marks' and len(a['T']) > 420 else None
            if name in ('hall', 'chapel'):
                d = c
            if d is not None:
                gs[2].mesh(name, d)
            tris[name] = [full, len(b['T']), len(c['T']), len(d['T']) if d is not None else 0]
        if group == 'shops':
            continue
        for i, g in enumerate(gs[:3 if group == 'marks' else 2]):
            g.save(out / f'city-{group}{"" if i == 0 else f"-lod{i}"}.glb')
    for k in SHOPS:
        meta[k].update(w=SW, d=SD, door=(SDOOR[0] + SDOOR[1]) / 2, room=[-SW / 2 + .1, SW / 2 - .1, -SD / 2 + .1, SD / 2 - .1, FY, TOP], hinge=[SDOOR[0] + .02, FY, SD / 2 - .1])
    (out / 'city.json').write_text(json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + '\n')
    return tris
