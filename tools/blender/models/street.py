"""餘燈街角：可走進去的酒館、廣場與周圍街屋。同時輸出碰撞、座位、燈、可互動物與居民路線。"""
import json
import math

import numpy as np

from forge.glb import Glb
from forge.mesh import Model, bake_ao, mix, rot, simplify
from models import kit as K
from models import plants
from models import props as P
from models.tavern import AMBER, DARK, IRON, PLASTER, ROOT, STONE, TEAL, WOOD, lantern

W, D, F1, F2, TOP, OVER = 10., 7.4, .34, 3.54, 6.1, .5
PLANK = '#a07552'
DOOR = (0., 1.2, 0., 2.25)
ZF = D / 2 + OVER


def side(m, yaw, dist):
    """外牆的區域座標：正面朝外。"""
    a = math.radians(yaw)
    return m.at((math.sin(a) * dist, 0, math.cos(a) * dist), yaw)


def inn(m):
    """酒館外殼與結構。"""
    h1 = F2 - .2 - F1
    for yaw, dist, w in ((0, D / 2, W), (180, D / 2, W), (90, W / 2, D), (-90, W / 2, D)):
        with side(m, yaw, dist + .06):
            if yaw:
                K.stone_foot(m, w + .2, h=F1 + .02)
            else:
                with m.at((-2.55, 0, 0)):
                    K.stone_foot(m, 4.9, h=F1 + .02)
                with m.at((3.2, 0, 0)):
                    K.stone_foot(m, 3.7, h=F1 + .02)
    wins = {0: [(-3.5, -2.3), (2.4, 3.7)], 180: [(3.0, 4.1), (-1.9, -.9)], 90: [(-2.9, -2.1)], -90: [(-2.6, -1.7)]}
    for yaw, dist, w in ((0, D / 2, W), (180, D / 2, W), (90, W / 2, D), (-90, W / 2, D)):
        holes = [(a, b, .95, 2.1) for a, b in wins[yaw]]
        if yaw == 0:
            holes.append(DOOR)
        with side(m, yaw, dist):
            with m.at((0, F1, -.1)):
                K.wall_panel(m, w, h1, holes)
                for a, b, c, d in holes[:len(wins[yaw])]:
                    with m.at(((a + b) / 2, (c + d) / 2, 0)):
                        K.window_square(m, b - a - .08, d - c - .08, .2)
                    with m.at(((a + b) / 2, (c + d) / 2, .1)):
                        if yaw in (0,):
                            K.shutters(m, b - a, d - c)
                            with m.at((0, -.66, .05)):
                                K.flower_box(m, b - a + .1)
                    m.spot('pane', ((a + b) / 2, (c + d) / 2, 0), w=round(b - a, 2), h=round(d - c, 2), room='hall')
            xs = {0: (-4.9, -4.05, -1.75, -.12, 1.32, 4.25, 4.9), 180: (-4.9, -2.5, 0, 2.3, 4.9), 90: (-3.6, -1.5, .6, 3.6), -90: (-3.6, -.9, 1.3, 3.6)}[yaw]
            with m.at((0, F1, -.02)):
                K.frame_grid(m, w, h1, xs, (h1 - .1,))
                if yaw:
                    K.frame_grid(m, w, h1, (), (.1,))
            # 碰撞
            edges = [(-w / 2, w / 2)] if yaw else [(-w / 2, DOOR[0]), (DOOR[1], w / 2)]
            for a, b in edges:
                m.solid(((a + b) / 2, 1.9, -.1), (b - a, 3.6, .24))
    with m.at((.6, F1, D / 2)):
        K.arch_stones(m, 1.2, 2.25)
    with m.at((.6, 0, D / 2 + .08)):
        K.steps(m, 1.8, 2)
    for yaw, dist, w in ((0, D / 2, W), (180, D / 2, W), (90, W / 2, D), (-90, W / 2, D)):
        with side(m, yaw, dist - .1):
            m.box((0, F2 - .18, -.02), (w, .32, .26), DARK, bevel=0)
    # 二樓
    h2 = TOP - F2
    with m.at((0, F2 - .12, D / 2)):
        K.jetty(m, W, OVER, 11)
    for yaw, dist, w in ((0, ZF, W + .1), (180, D / 2, W + .1)):
        holes = [(-3.9, -2.9, .85, 1.95), (-.6, .6, .8, 2.0), (2.9, 3.9, .85, 1.95)] if yaw == 0 else [(-3.5, -2.6, .9, 1.9), (1.2, 2.1, .9, 1.9)]
        with side(m, yaw, dist):
            m.beam((-w / 2, F2 - .05, .02), (w / 2, F2 - .05, .02), .26, .24, DARK)
            with m.at((0, F2, -.1)):
                K.wall_panel(m, w, h2, holes)
                for i, (a, b, c, d) in enumerate(holes):
                    with m.at(((a + b) / 2, (c + d) / 2, 0)):
                        K.window_square(m, b - a - .08, d - c - .08, .2)
                    if yaw == 0 and i == 1:
                        with m.at((0, .78, .15)):
                            K.flower_box(m, 1.2)
                    m.spot('pane', ((a + b) / 2, (c + d) / 2, 0), w=round(b - a, 2), h=round(d - c, 2), room='guest' if yaw == 0 and a < 1 else 'up')
            with m.at((0, F2, -.02)):
                K.frame_grid(m, w, h2, (-4.9, -4.15, -2.6, -.85, .85, 2.6, 4.15, 4.9) if yaw == 0 else (-4.9, -2.1, .7, 4.9), (.08, h2 - .15))
                if yaw == 0:
                    for s in (-1, 1):
                        with m.at((s * 1.72, .15, .1)):
                            K.brace(m, 1.5, h2 - .45, s)
            m.solid((0, F2 + 1.3, -.1), (w, 2.6, .24))
    for s in (-1, 1):
        with m.at((s * (W / 2 + .05), F2, OVER / 2), s * 90):
            hole = [(-.5, .5, .9, 1.95)]
            with m.at((0, 0, -.1)):
                K.wall_panel(m, D + OVER - .05, h2, hole)
                with m.at((0, 1.42, 0)):
                    K.window_square(m, .92, .97, .2)
            with m.at((0, 0, -.02)):
                K.frame_grid(m, D + OVER, h2, (-3.8, -1.9, -.7, .7, 1.9, 3.8), (.08, h2 - .15))
            m.solid((0, 1.3, -.1), (D + OVER, 2.6, .24))
            with m.at((0, h2 - .1, -.05)):
                K.gable(m, D + OVER, 3.1)
                with m.at((0, 1.05, .14)):
                    K.window_round(m, .3)
    with m.at((0, TOP - .2, OVER / 2)):
        K.roof_tiles(m, W + 1.3, D + OVER + 1.25, 3.6, 15, 26)
    for x in (-2.4, 2.6):
        with m.at((x, TOP + .75, ZF - 1.35)):
            K.dormer(m, 1.2)
    with m.at((-W / 2 - .42, 0, 1.5)):
        K.chimney_stone(m, 9.3, .8)
        m.solid((0, 2, 0), (.9, 4, .9))
    with m.at((2.9, TOP + 3.3, OVER / 2)):
        K.vane(m)
    with m.at((-1.15, F2 + .35, ZF)):
        K.sign_hang(m, '杯')
    for x in (-.55, 1.75):
        with m.at((x, 2.0, D / 2 + .08)):
            K.wall_lamp(m)
    with m.at((4.5, .2, D / 2 + .12)):
        K.ivy(m, 1.5, 4.6, 150)
    with m.at((W / 2 + .15, 0, -2.9), 90):
        K.gutter(m, 6)


def interior(m):
    """室內：地板、樓梯、家具與擺設。"""
    for i in range(26):
        x = -W / 2 + .2 + i * (W - .4) / 25
        z = -D / 2 + .12
        while z < D / 2 - .1:
            L = min(m.r.uniform(1.4, 3.0), D / 2 - .1 - z)
            m.box((x, F1 - .025, z + L / 2), ((W - .4) / 25 - .008, .05, L - .01), PLANK, bevel=.004, jitter=.1)
            z += L
    m.box((.6, F1 - .03, D / 2 - .02), (1.2, .07, .36), mix(PLANK, '#5b3a2c', .3), bevel=.01)
    hole = (3.82, 4.95, -2.8, 1.25)
    for i in range(20):
        z = -D / 2 + .2 + i * (D + OVER - .35) / 19
        d = (D + OVER - .35) / 19
        for a, b in ((-4.9, 3.8), (3.8, 4.92)):
            if a > 3 and hole[2] - .1 < z < hole[3]:
                continue
            m.box(((a + b) / 2, F2 - .03, z), (b - a - .01, .06, d - .008), PLANK, bevel=0, jitter=.09)
    for x in np.linspace(-4.3, 3.2, 8):
        m.beam((x, F2 - .16, -D / 2 + .1), (x, F2 - .16, D / 2 - .1), .16, .2, DARK)
    m.beam((-4.9, F2 - .3, .55), (3.8, F2 - .3, .55), .22, .2, WOOD)
    for x in (-.55, 3.72):
        m.beam((x, F1, .55), (x, F2 - .36, .55), .2, .2, WOOD)
        m.solid((x, 1.8, .55), (.22, 3, .22))
    # 牆裙
    for yaw, dist, w, skip in ((0, D / 2 - .2, W - .4, DOOR), (180, D / 2 - .2, W - .4, None), (90, W / 2 - .2, D - .4, None), (-90, W / 2 - .2, D - .4, (-2.6, -.4))):
        with side(m, yaw, dist):
            n = int(w / .22)
            for k in range(n):
                x = -w / 2 + (k + .5) * w / n
                if skip and skip[0] - .12 < x < skip[1] + .12:
                    continue
                m.box((x, F1 + .42, 0), (w / n - .008, .84, .025), WOOD, bevel=0, jitter=.07)
                m.box((x, F1 + .86, -.012), (w / n + .002, .05, .06), DARK, bevel=0)
    # 樓梯
    for k in range(16):
        y, z = F1 + (k + 1) * .2, 1.2 - (k + .5) * .25
        m.box((4.38, y - .025, z), (1.06, .05, .29), PLANK, bevel=.01, jitter=.06)
        m.box((4.38, y - .12, z + .13), (1.04, .2, .025), DARK, bevel=0)
    m.beam((3.84, F1 + .05, 1.25), (3.84, F2 - .05, -2.8), .06, .3, DARK)
    for k in range(0, 16, 2):
        y, z = F1 + (k + 1) * .2, 1.2 - (k + .5) * .25
        m.lathe([(.022, 0), (.034, .3), (.02, .5), (.034, .7), (.022, .92)], WOOD, c=(3.84, y, z), n=6, smooth=False)
    m.beam((3.84, F1 + 1.1, 1.15), (3.84, F2 + .9, -2.75), .07, .08, DARK)
    m.beam((3.84, F1, 1.28), (3.84, F1 + 1.3, 1.28), .12, .12, DARK)
    m.solid((3.82, 1.95, -.95), (.1, 3.2, 3.6))
    m.box((4.38, 1.1, -2.1), (1.0, 1.5, 1.4), DARK, bevel=0)
    m.solid((4.38, 1.1, -1.95), (1.05, 1.5, 1.7))
    with m.at((3.8, F2, -.78), 90):
        K.railing(m, 4.0)
        m.solid((0, .5, 0), (4.0, 1.0, .08))
    with m.at((4.38, F2, 1.28)):
        K.railing(m, 1.1)
        m.solid((0, .5, 0), (1.15, 1.0, .08))
    with m.at((0, F1, 0)):
        # 吧台與廚房
        with m.at((-2.6, 0, -1.0)):
            P.counter(m, 3.8)
            for x, f in ((-1.5, P.jug), (-1.2, P.bottle), (1.55, P.candle)):
                with m.at((x, 1.1, .05)):
                    f(m)
            for x in (.3, .48, .66):
                with m.at((x, 1.1, -.1), m.r.uniform(0, 360)):
                    P.mug(m, False)
            with m.at((-.75, 1.1, .1)):
                P.plate(m, 'bread')
        for x in (-4.0, -3.1, -2.2, -1.3):
            with m.at((x, 0, -.32), 180):
                P.stool(m)
        with m.at((-1.9, .55, -3.42)):
            P.shelf(m, 2.0, 4)
        with m.at((-1.9, 0, -3.38)):
            m.box((0, .28, 0), (2.0, .5, .42), DARK)
            m.solid((0, 1.2, 0), (2.0, 2.4, .5))
        with m.at((-4.25, 0, -3.2)):
            P.stove(m)
            with m.at((-.2, .93, 0)):
                P.cauldron(m)
            m.spot('thing', (-.2, 1.44, 0), id='potlid', model='potlid', use='lift')
            m.spot('steam', (-.2, 1.5, 0))
        with m.at((-4.6, 2.25, -3.5)):
            P.sausages(m)
        for x in (.15, .95):
            with m.at((x, .02, -3.1), 90):
                P.barrel_lying(m)
        m.solid((.55, .4, -3.1), (1.7, .8, .9))
        with m.at((.55, .66, -3.1), 90):
            P.barrel_lying(m)
        # 壁爐
        with m.at((-W / 2 + .34, 0, 1.5), 90):
            P.hearth(m)
            with m.at((-.6, 1.57, .2)):
                P.candle(m)
            with m.at((.55, 1.57, .2)):
                P.jug(m, TEAL)
            m.spot('thing', (0, .5, .75), id='fire', model='', use='stoke')
            with m.at((1.3, 0, .2)):
                P.firewood(m)
        with m.at((-2.6, .005, 1.75)):
            P.rug(m, 2.7, 2.1)
        # 圓桌一：壁爐旁
        with m.at((-2.5, 0, 1.75)):
            P.table_round(m, .58)
            for a in (0, 120, 240):
                with m.at((math.sin(math.radians(a)) * .88, 0, math.cos(math.radians(a)) * .88), a + 180):
                    P.chair(m)
            with m.at((.1, .765, -.1)):
                P.candle(m)
            with m.at((-.22, .765, .18)):
                P.plate(m)
            m.spot('thing', (.28, .765, .2), id='mug', model='mug', use='drink')
            m.spot('thing', (-.3, .775, -.24), id='bread', model='bread', use='eat')
        # 圓桌二：窗邊
        with m.at((2.75, 0, 2.2)):
            P.table_round(m, .5)
            for a in (-90, 180, 90):
                with m.at((math.sin(math.radians(a)) * .8, 0, math.cos(math.radians(a)) * .8), a + 180):
                    P.chair(m)
            with m.at((0, .765, 0)):
                P.candle(m)
            with m.at((-.22, .765, -.12)):
                P.mug(m)
            with m.at((.2, .765, .15)):
                P.plate(m, 'fish')
        # 每晚多擺的一副碗筷
        with m.at((1.75, 0, -1.5), 90):
            P.table_long(m)
            for s in (-1, 1):
                with m.at((0, 0, s * .68)):
                    P.bench(m, 1.5)
            for x, f in ((-.5, 'stew'), (0, 'bread')):
                with m.at((x, .765, .15)):
                    P.plate(m, f)
            with m.at((.5, .765, -.16)):
                m.lathe([(.05, 0), (.09, .05), (.08, .05), (.04, .012)], '#f0dfb8', n=12)
                m.beam((.14, .008, -.09), (.14, .008, .1), .01, .01, '#5b3a2c', bevel=0)
                m.beam((.165, .008, -.09), (.165, .008, .1), .01, .01, '#5b3a2c', bevel=0)
            with m.at((.2, .765, .0)):
                P.candle(m)
            m.spot('thing', (.5, .8, -.16), id='bowl', model='', use='bowl')
        for x, z in ((-2.4, 1.6), (1.2, 1.6), (1.6, -1.9)):
            with m.at((x, 2.15, z)):
                P.chandelier(m)
            m.spot('lamp', (x, 2.2, z), indoor=True)
        with m.at((-4.4, 1.7, 3.42), 180):
            P.cloak_hooks(m)
        with m.at((1.62, 1.65, 3.46), 180):
            P.painting(m, .55, .45)
        with m.at((3.3, 1.75, -3.46)):
            P.painting(m, .9, .6)
        for x in (-2.9, 3.05):
            with m.at((x, 2.2, 3.4), 180):
                P.curtain(m, 1.35)
        with m.at((4.4, 0, 3.1), -20):
            P.barrel(m)
            with m.at((0, .83, 0)):
                P.pot_plant(m, .7, '#d98aa0')
        with m.at((-.2, 0, 3.25), 10):
            P.broom(m)
    # 客房
    with m.at((0, F2, 0)):
        for a, b in ((-3.6, -1.5), (-.5, 4.15)):
            m.box((2.45, 1.25, (a + b) / 2), (.1, 2.5, b - a), PLASTER, bevel=0, jitter=.01)
            m.solid((2.45, 1.25, (a + b) / 2), (.16, 2.5, b - a))
            m.box((2.45, .45, (a + b) / 2), (.14, .9, b - a), WOOD, bevel=0)
        m.box((2.45, 2.3, -1.0), (.1, .42, 1.0), PLASTER, bevel=0)
        for z in (-1.53, -.47):
            m.beam((2.45, 0, z), (2.45, 2.15, z), .16, .09, DARK)
        m.beam((2.45, 2.12, -1.58), (2.45, 2.12, -.42), .09, .16, DARK)
        for x in np.linspace(-4.3, 4.6, 7):
            m.beam((x, 2.5, -3.55), (x, 2.5, 4.05), .14, .16, DARK)
        m.box((0, 2.6, .25), (W - .2, .05, D + OVER - .2), PLASTER, bevel=0, jitter=0)
        with m.at((-4.1, 0, -2.45)):
            P.bed(m)
            m.spot('seat', (.48, .58, .35), 90, h=.58)
        with m.at((-3.15, 0, -3.15)):
            m.box((0, .28, 0), (.42, .56, .42), OAK := '#a8754c')
            m.solid((0, .3, 0), (.42, .6, .42))
            m.spot('thing', (0, .72, 0), id='bedlamp', model='lantern', use='lamp')
        with m.at((-1.0, .004, .2)):
            P.rug(m, 2.6, 1.8, ('#3f6f86', '#f0dfb8', '#b9482f'))
        with m.at((-1.0, 0, .25)):
            P.table_round(m, .5)
            for a in (70, 250):
                with m.at((math.sin(math.radians(a)) * .85, 0, math.cos(math.radians(a)) * .85), a + 180):
                    P.chair(m)
            with m.at((.1, .765, .05)):
                P.pot_plant(m, .55, '#8fa3d8')
            with m.at((-.22, .765, -.1)):
                P.mug(m, False)
        with m.at((-3.4, 0, 3.55), 180):
            P.desk(m)
            with m.at((.42, .765, 0)):
                P.books(m)
            with m.at((-.45, .765, .08)):
                P.inkwell(m)
            with m.at((-.2, .765, -.15)):
                P.candle(m)
            m.spot('thing', (.02, .775, .05), id='journal', model='book', use='read')
            with m.at((0, 0, .62), 180):
                P.chair(m)
        with m.at((0, 0, 3.72)):
            m.box((0, .24, 0), (1.5, .44, .5), WOOD)
            m.box((0, .5, 0), (1.5, .1, .5), '#b9482f', bevel=.04)
            m.solid((0, .25, 0), (1.5, .5, .5))
            m.spot('seat', (-.35, .55, -.05), 180, h=.55)
        with m.at((1.6, 0, 3.2), -115):
            m.beam((-.2, 0, .2), (0, .7, 0), .03, .03, DARK)
            m.beam((.2, 0, .2), (0, .7, 0), .03, .03, DARK)
            m.beam((0, 0, -.22), (0, .7, 0), .03, .03, DARK)
            m.spot('thing', (0, .34, .1), id='lute', model='lute', use='strum')
        with m.at((-.6, 0, -3.3)):
            P.washstand(m)
            m.spot('thing', (0, .86, 0), id='basin', model='', use='wash')
        with m.at((1.25, 0, -3.35)):
            P.shelf(m, 1.3, 4, 'books')
            m.solid((0, 1, 0), (1.3, 2, .3))
        with m.at((-2.6, 0, -1.0), 0):
            m.spot('thing', (0, 0, 0), id='chest', model='chest', use='chest')
            m.solid((0, .25, 0), (.8, .5, .5))
        with m.at((-4.84, 1.55, 1.9), 90):
            P.painting(m, .8, .6)
        for x in (-3.4, 0):
            with m.at((x, 2.05, 3.92), 180):
                P.curtain(m, 1.25, TEAL)
        m.spot('lamp', (-1.2, 2.0, .4), indoor=True, up=True)
        with m.at((-1.2, 1.85, .4)):
            P.chandelier(m, .4)
        with m.at((4.3, 0, 2.6), 15):
            P.crate(m)
        with m.at((4.35, .52, 2.55), -10):
            P.basket(m, 'veg')
        with m.at((3.3, 0, 3.4), 30):
            P.sack(m)
        with m.at((3.1, 1.5, -3.5)):
            P.painting(m, .6, .5)
        with m.at((1.5, .0, .9)):
            P.cushion(m, '#e8b44a')
            m.spot('cat', (0, .1, 0), sleep=True)


def street(m):
    """街屋、城牆與樹根。"""
    with m.at((-8.6, 0, 19.2), 180):
        K.house(m, 6.6, 6, 2, '#8a4f42', '#ecd9ac', ('single', 'mid', '#7a4a3a'), [['flower', None, 'shutter'], ['shutter', 'square', 'flower']], '麥')
    with m.at((-1.3, 0, 19.4), 180):
        K.house(m, 6.0, 6, 3, '#4f6f8a', '#dfd3b8', ('double', 'left', '#4f6a5a'), [[None, 'bay'], ['diamond', 'round', 'diamond'], ['square', 'shutter', 'square']])
    with m.at((6.1, 0, 19.1), 180):
        K.house(m, 6.8, 6, 2, '#7d7350', '#e8cfa6', ('single', 'right', '#3f5f78'), [['shutter', 'bay', None], ['flower', 'diamond', 'flower']], '線')
    with m.at((14.2, 0, 7.4), -90):
        K.house(m, 6.6, 6, 2, '#5f5a68', '#cdbda0', ('double', 'mid', '#6b4636'), [['square', None, 'square'], ['shutter', 'round', 'shutter']], '砧')
    with m.at((10.9, 0, -2.3)):
        K.house(m, 5.2, 5.4, 2, '#8a4f42', '#e9dcc0', ('single', 'left', '#5f6f58'), [[None, 'flower'], ['shutter', 'square']])
        with m.at((1.2, 0, 2.9)):
            K.ivy(m, 1.8, 4.5, 110)
    with m.at((-13.2, 0, 9), 90):
        K.gate_arch(m)
        m.solid((0, 2, 0), (5.6, 4, 1.2))
    for z, w in ((1.0, 11), (15.6, 8)):
        with m.at((-13.2, 0, z), 90):
            K.town_wall(m, w)
            m.solid((0, 2.5, 0), (w, 5, .9))
    for z in (-3.5, 3.5):
        with m.at((-12.8, 0, z), 90):
            K.buttress(m)
    # 後牆留一個缺口，通往晾衣巷
    for x0, x1 in ((-13.4, 5.5), (8.3, 11.6)):
        with m.at(((x0 + x1) / 2, 0, -5.4)):
            K.stone_wall(m, x1 - x0, 2.7, t=.4)
            m.solid((0, 1.4, 0), (x1 - x0, 2.8, .5))
    with m.at((-10, .1, -5.15)):
        K.ivy(m, 3.0, 2.6, 100)
    # 東側石拱，通往長街
    with m.at((12.6, 0, 13.6), -90):
        K.stone_wall(m, 6.2, 3.3, [(-1.3, 1.3, 0, 2.6)], t=.5)
        K.arch_stones(m, 2.5, 2.6, .55)
        for s in (-1, 1):
            m.solid((s * 2.2, 1.6, 0), (1.8, 3.2, .6))
    with m.at((0, 0, 0)):
        K.root_arch(m, [(-11.6, -.6, 3.0), (-11.2, 2.6, 3.6), (-9.6, 6.2, 5.2), (-5, 9.0, 8.2), (1.5, 9.9, 10.8), (7.4, 8.4, 13.2), (10.4, 5, 15.0), (11.2, 1.6, 15.9), (11.4, -.6, 16.3)], .75, .42)
    m.solid((-11.4, 2, 3.2), (1.9, 4, 1.9))
    m.solid((11.1, 2, 15.7), (1.8, 4, 1.8))
    for a, b, y in (((-4.8, 12.9), (4.6, 15.8), 5.2), ((5.6, 4.6), (10.9, 9.5), 4.6)):
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        with m.at(((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))):
            P.pennants(m, d, int(d * 1.7))
    with m.at((7.0, 3.9, -.6), 0):
        P.laundry(m, 2.9, 4)


def yard(m):
    """地面、廣場與戶外擺設。"""
    m.add([(-13, -.02, -6.2), (13, -.02, -6.2), (13, -.02, 24), (-13, -.02, 24)], [(3, 2, 1, 0)], '#a08463', jitter=0)
    inside = lambda x, z: abs(x) < W / 2 + .1 and abs(z) < D / 2 + .1

    def skip(x, z):
        if inside(x, z) or (-.4 < x < 1.6 and z < 4.45):
            return True
        if z < 4.2 and not 5.6 < x < 8.2:
            return True
        return math.hypot(x - 1.6, z - 10.6) < 1.0 or math.hypot(x + 6.6, z - 10.4) < .9
    K.paving(m, -12.6, 12.4, -4.9, 16.3, skip)
    for x, z, yaw in ((-4.7, 7.7, 140), (5.5, 6.2, -120), (-9.6, 13.4, 60), (8.4, 15.1, 180)):
        with m.at((x, 0, z), yaw):
            K.lamp_post(m)
    with m.at((-6.6, 0, 10.4), 20):
        K.well(m)
        m.spot('thing', (0, 1.3, 0), id='well', model='bucket', use='draw')
    # 從地裡長出來的鐘
    with m.at((1.6, 0, 10.6)):
        for k in range(7):
            a = k * .9
            m.tube([(math.cos(a) * 1.0, -.1, math.sin(a) * 1.0), (math.cos(a) * .55, .16, math.sin(a) * .55), (math.cos(a + .5) * .2, .8, math.sin(a + .5) * .2), (math.cos(a + 1) * .14, 1.9, math.sin(a + 1) * .14)], [.07, .13, .13, .1], mix(ROOT, '#5b3c36', .25 * (k % 2)), n=8)
        m.tube([(0, 1.7, 0), (-.1, 2.5, 0), (.05, 3.05, 0), (.5, 3.3, 0), (.95, 3.1, 0), (1.05, 2.85, 0)], [.2, .18, .16, .13, .1, .07], ROOT, n=9)
        m.spot('thing', (1.05, 2.72, 0), id='bell', model='bell', use='ring')
        m.solid((0, 1.2, 0), (.95, 2.4, .95))
    with m.at((-8.9, 0, 5.1), 25):
        P.notice_board(m)
        m.spot('thing', (0, 1.4, .1), id='notice', model='', use='notice')
    with m.at((5.0, 0, 11.9), -150):
        P.tablet(m)
        m.spot('thing', (0, 1.5, .15), id='tablet', model='', use='touch')
    with m.at((9.3, 0, 11.3), -75):
        P.stall(m)
        m.spot('thing', (-.35, 1.13, .46), id='apple', model='apple', use='apple')
    with m.at((-3.4, 0, 13.9), 74):
        P.cart(m)
    with m.at((-2.9, 0, 4.75)):
        P.bench(m, 1.9)
    with m.at((-4.9, 0, 11.4), -140):
        P.bench(m)
    with m.at((7.3, 0, 14.6), 180):
        P.bench(m)
    for x, z, s in ((-.75, 4.55, 1.), (2.0, 4.5, .9)):
        with m.at((x, 0, z)):
            P.pot_plant(m, s, '#e0623a')
    for x, z in ((3.4, 4.4), (4.05, 4.5)):
        with m.at((x, 0, z)):
            P.barrel(m)
    m.spot('thing', (3.7, .31, 5.35), id='barrel', model='barrel', use='push')
    m.solid((3.7, .41, 5.35), (.5, .82, .5))
    m.spot('thing', (2.0, .55, 4.5), id='flowers', model='', use='smell')
    m.spot('thing', (-10.9, 1.3, 4.1), id='root', model='', use='tree')
    m.spot('thing', (-.1, 1.75, 3.85), id='knock', model='', use='knock')
    m.spot('thing', (1.75, 2.0, 4.05), id='doorlamp', model='', use='doorlamp')
    with m.at((5.0, 0, 4.7), 12):
        P.crate(m)
    with m.at((5.05, .52, 4.65), 40):
        P.crate_fruit(m, '#8fa84a')
    with m.at((-4.5, 0, 4.7), -8):
        K.cellar_hatch(m)
    with m.at((10.3, 0, 8.9), -70):
        P.anvil(m)
    with m.at((10.9, 0, 5.2), -90):
        P.trough(m)
        m.spot('thing', (0, .5, .1), id='trough', model='', use='wash')
    with m.at((11.15, 0, 9.7), -90):
        P.tool_rack(m)
    for p, f, yaw in (((-7.0, 0, 15.5), P.basket, 0), ((-10.3, 0, 15.4), P.sack_open, 0), ((-10.8, 0, 15.1), P.sack, 30), ((3.4, 0, 15.6), P.planter, 180), ((-2.9, 0, 15.9), P.planter, 180),
                      ((-5.1, 0, 15.9), P.ladder, 180), ((6.1, 0, 2.6), P.hay, 90), ((6.0, 0, 1.3), P.firewood, 90), ((7.8, 0, -3.9), P.fish_rack, 90), ((6.1, 0, -3.6), P.bucket, 0), ((6.0, 0, -1.2), P.barrel, 0)):
        with m.at(p, yaw):
            f(m)
    with m.at((-7.2, 0, -3.6), 30):
        P.cart(m)
    with m.at((12.25, .42, 11.9), 90):
        with m.at((0, 0, 0), -90):
            P.wheel(m)
    for p in ((-10.9, 0, 6.4), (-3.7, 0, 16.0), (2.9, 0, 15.9)):
        with m.at(p):
            P.pot_plant(m, 1.1, '#f0b84a')


def things():
    """會動的物件，各自獨立，原點在拿取處或轉軸。"""
    out = {}

    def new(name, seed=4):
        out[name] = Model(seed)
        return out[name]
    m = new('door')
    for k in range(6):
        x = (k + .5) * 1.16 / 6
        m.box((x, 1.08, 0), (1.16 / 6 - .008, 2.16 - abs(k - 2.5) ** 2 * .035, .07), mix(TEAL, '#143f48', .18), jitter=.1, bevel=.008)
    for y in (.4, 1.6):
        for z in (-.045, .045):
            m.box((.5, y, z), (.95, .08, .02), IRON, bevel=.005)
    for z in (-.07, .07):
        m.ball((1.03, 1.0, z), .035, '#c79a50', n=8, m=5)
    m = new('roomdoor')
    for k in range(5):
        m.box(((k + .5) * .94 / 5, 1.04, 0), (.94 / 5 - .008, 2.06, .05), '#8a5f45', jitter=.08, bevel=.006)
    for y in (.35, 1.7):
        for z in (-.035, .035):
            m.box((.47, y, z), (.8, .1, .018), DARK, bevel=.004)
    for z in (-.055, .055):
        m.ball((.84, 1.0, z), .03, '#c79a50', n=8, m=5)
    P.mug(new('mug'))
    m = new('bread')
    m.ball((0, .035, 0), (.1, .045, .055), '#c98a45', n=12, m=7)
    for k in (-1, 0, 1):
        m.beam((k * .045 - .015, .078, -.03), (k * .045 + .015, .078, .03), .008, .008, '#f0d9a0', bevel=0)
    m = new('book')
    m.box((0, .022, 0), (.24, .044, .17), '#7a3f38', bevel=.005)
    m.box((.006, .022, 0), (.235, .034, .16), '#f0e2c0', bevel=0)
    m.box((0, .045, 0), (.09, .003, .09), '#c79a50', bevel=0)
    m = new('lantern')
    lantern(m, (0, 0, 0), 1.0)
    m = new('bell')
    m.lathe([(.001, 0), (.1, -.01), (.16, -.08), (.19, -.26), (.24, -.42), (.3, -.5), (.27, -.5), (.2, -.4)], '#c08a3e', n=18, close=(True, False))
    m.lathe([(.3, -.47), (.312, -.485), (.3, -.5)], '#e0b060', n=18, close=(False, False))
    m.tube([(0, -.1, 0), (0, -.44, 0)], .015, IRON, n=6)
    m.ball((0, -.48, 0), .045, IRON, n=8, m=6)
    m.tube([(0, -.5, 0), (.02, -.8, .02), (0, -1.15, 0)], .012, '#c9b48a', n=5)
    m.ball((0, -1.18, 0), .03, '#b9482f', n=8, m=5)
    m = new('lute')
    m.ball((0, .2, 0), (.17, .21, .08), '#a8643a', n=14, m=9)
    m.lathe([(.001, .0), (.155, .0)], '#dcb078', c=(0, .2, .045), R=rot('x', 90), n=18)
    m.lathe([(.001, .0), (.045, .0)], '#3a2528', c=(0, .24, .05), R=rot('x', 90), n=14)
    m.beam((0, .38, .035), (0, .82, .035), .045, .03, DARK, bevel=.006)
    m.beam((0, .8, .035), (0, .93, -.02), .06, .03, DARK, bevel=.006)
    for k in range(4):
        x = (k - 1.5) * .011
        m.beam((x, .1, .058), (x, .84, .055), .0025, .0025, '#fff0c8', bevel=0)
    m = new('bucket')
    P.bucket(m)
    P.barrel(new('barrel'))
    m = new('apple')
    m.ball((0, .045, 0), (.046, .043, .046), '#d6503a', n=12, m=8)
    m.beam((0, .08, 0), (.008, .11, 0), .006, .006, DARK, bevel=0)
    m = new('chest')
    m.box((0, .2, 0), (.78, .38, .46), '#8a5f45', bevel=.015)
    m.box((0, .385, 0), (.66, .02, .34), '#3a2528', bevel=0)
    for x in (-.3, .3):
        m.box((x, .2, 0), (.06, .4, .48), IRON, bevel=.006)
    m = new('chestlid')
    for k in range(5):
        a = math.pi * (k + .5) / 5
        m.box((0, math.sin(a) * .13, .23 - math.cos(a) * .23), (.78, .05, .17), '#8a5f45', R=rot('x', math.degrees(a) - 90), bevel=.008, jitter=.06)
    for x in (-.3, .3):
        m.box((x, .14, .23), (.06, .05, .46), IRON, bevel=.006)
    m.box((0, .02, .47), (.1, .12, .03), '#c79a50', bevel=.006)
    m = new('badge')
    m.lathe([(.001, -.006), (.05, -.006), (.055, 0), (.05, .006), (.001, .006)], '#c79a50', R=rot('x', 90), n=18)
    for k in range(3):
        m.lathe([(.012 + k * .012, .006), (.015 + k * .012, .008), (.018 + k * .012, .006)], '#8a5f30', R=rot('x', 90), n=18, close=(False, False))
    m.ball((0, 0, .008), (.008, .008, .004), AMBER, n=8, m=5, tag='glow')
    m = new('potlid')
    m.lathe([(.235, 0), (.24, .015), (.16, .05), (.03, .065), (.001, .065)], IRON, n=16)
    m.lathe([(.015, .06), (.03, .085), (.02, .105), (.001, .11)], '#c79a50', n=8)
    m = new('broom')
    P.broom(m)
    m = new('box')
    P.crate(m, .4)
    m = new('cloth')
    m.box((0, 0, 0), (.16, .03, .13), '#f0dfb8', bevel=.012)
    m = new('log')
    m.tube([(-.2, 0, 0), (.2, 0, 0)], .05, '#7d5138', n=8)
    m = new('coin')
    m.lathe([(.001, 0), (.016, 0), (.016, .003), (.001, .003)], '#e0b050', n=12)
    m = new('spear')
    m.beam((0, -1.1, 0), (0, 1.0, 0), .032, .032, '#8a5f45', bevel=.006)
    m.add([(-.05, 1.0, 0), (0, 1.0, .015), (.05, 1.0, 0), (0, 1.0, -.015), (0, 1.32, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], '#c8d0d4')
    # ---- 貓、鳥、飛蟲：各部位分開，由遊戲端擺動 ----
    ORANGE, PALE = '#d98a45', '#f6e2bd'
    m = new('cat-curl')
    ring = [(math.cos(a) * .15, .075, math.sin(a) * .13) for a in np.linspace(.3, 5.2, 12)]
    m.tube(ring, [.05, .075, .088, .092, .092, .09, .085, .08, .07, .055, .05, .035], ORANGE, n=10, flat=.95)
    m.ball((.14, .085, .055), (.06, .052, .056), ORANGE, n=12, m=8)
    for s in (-1, 1):
        m.add([(.14 + s * .045, .12, .05), (.14 + s * .012, .132, .05), (.14 + s * .04, .168, .045), (.14 + s * .03, .12, .03)], [(0, 1, 2), (1, 3, 2), (3, 0, 2), (1, 0, 3)], ORANGE)
        m.beam((.14 + s * .035, .09, .108), (.14 + s * .012, .086, .113), .005, .004, '#3a2528', bevel=0)
    m.ball((.14, .07, .108), (.022, .016, .012), PALE, n=8, m=5)
    m.tube([(.09, .06, -.14), (.17, .05, -.1), (.22, .045, -.01), (.2, .045, .07)], [.03, .028, .026, .02], mix(ORANGE, '#7a4028', .3), n=8)
    m = new('cat-body')
    m.tube([(0, .2, -.17), (0, .215, -.1), (0, .205, 0), (0, .205, .1), (0, .225, .17), (0, .25, .2)], [.045, .068, .066, .068, .058, .04], ORANGE, n=12)
    m.tube([(0, .165, -.08), (0, .155, .05), (0, .18, .15)], [.045, .048, .04], PALE, n=10)
    for k in range(4):
        z = -.12 + k * .07
        m.tube([(-.055, .235, z), (0, .276, z), (.055, .235, z)], .009, '#a85c2c', n=5)
    m = new('cat-head')
    m.ball((0, .03, .03), (.058, .052, .055), ORANGE, n=14, m=9)
    m.ball((0, .012, .078), (.026, .018, .02), PALE, n=9, m=6)
    m.ball((0, .022, .098), (.008, .006, .005), '#a8483a', n=6, m=4)
    for s in (-1, 1):
        m.add([(s * .05, .06, .03), (s * .016, .078, .035), (s * .044, .12, .025), (s * .032, .06, .01)], [(0, 1, 2), (1, 3, 2), (3, 0, 2), (1, 0, 3)] if s < 0 else [(1, 0, 2), (3, 1, 2), (0, 3, 2), (0, 1, 3)], ORANGE)
        m.ball((s * .025, .04, .077), (.0125, .0135, .006), '#8fc46a', n=8, m=5, jitter=0)
        m.ball((s * .025, .04, .083), (.0045, .011, .003), '#1f1820', n=6, m=5, jitter=0)
    m = new('cat-tail')
    m.tube([(0, 0, 0), (0, .03, -.07), (0, .09, -.13), (0, .17, -.15), (0, .23, -.13)], [.022, .021, .02, .019, .014], mix(ORANGE, '#7a4028', .25), n=8)
    m = new('cat-leg')
    m.tube([(0, 0, 0), (0, -.1, -.008), (0, -.18, 0)], [.032, .022, .019], ORANGE, n=8)
    m.ball((0, -.19, .012), (.022, .014, .03), PALE, n=8, m=5)
    m = new('bird-body')
    m.tube([(0, .03, -.1), (0, .05, -.04), (0, .06, .02), (0, .085, .055)], [.008, .036, .042, .028], '#6f8fa0', n=10)
    m.ball((0, .045, .01), (.032, .034, .045), '#f0c890', n=10, m=6)
    m.ball((0, .1, .065), .027, '#6f8fa0', n=10, m=7)
    m.add([(-.007, .1, .088), (.007, .1, .088), (0, .108, .088), (0, .098, .112)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], '#e0a04a')
    for s in (-1, 1):
        m.ball((s * .022, .106, .078), .005, '#1f1820', n=6, m=4, jitter=0)
        m.beam((s * .012, .015, .01), (s * .014, 0, .016), .004, .004, '#c98a45', bevel=0)
    m.add([(-.02, .035, -.08), (.02, .035, -.08), (.03, .03, -.17), (-.03, .03, -.17)], [(0, 1, 2, 3), (3, 2, 1, 0)], '#4f6f80')
    m = new('bird-wing')
    v = [(0, 0, .035), (.09, .005, .03), (.17, 0, -.03), (.08, 0, -.07), (0, 0, -.05)]
    m.add(v + [(x, y - .006, z) for x, y, z in v], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)], '#58788a')
    m = new('moth-wing')
    v = [(0, 0, .01), (.03, 0, .022), (.036, 0, .002), (.022, 0, -.022), (0, 0, -.008)]
    m.add(v + [(x, y - .001, z) for x, y, z in v], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)], '#ffdf9a', tag='glow', jitter=0)
    return out


NODES = dict(bar=(-2.4, -1.72), barEnd=(-.25, -1.75), barOut=(-.1, -.3), hall=(.5, 1.0), t1=(-1.25, 1.05), t2=(1.55, 2.3), doorIn=(.6, 2.9), doorOut=(.6, 5.0), sweep=(-1.5, 5.7), bench=(-2.9, 5.5), plaza=(-.5, 7.9), well=(-5.3, 8.8), turnoff=(-6.9, 5.9),
             notice=(-8.2, 6.5), gate=(-11.4, 9), bell=(2.9, 9.6), stall=(7.7, 10.4), bakery=(-8.4, 15.0), cart=(-3.1, 12.1), middle=(0, 13.6), h3=(5.2, 13.7), gap=(10.9, 13.6), smith=(9.6, 7.4), alley=(6.9, 5.0), alleyEnd=(7.0, -2.6), garden=(-8.5, 2.0), tablet=(4.1, 10.6), fork=(4.6, 8.2))
EDGES = 'bar-barEnd barEnd-barOut barOut-hall hall-t1 hall-t2 hall-doorIn t2-doorIn doorIn-doorOut doorOut-sweep sweep-bench bench-notice sweep-plaza doorOut-plaza plaza-well plaza-bell plaza-fork well-notice well-gate notice-gate notice-turnoff turnoff-garden plaza-cart cart-bakery cart-middle middle-h3 plaza-middle h3-stall h3-gap bell-tablet tablet-stall stall-smith fork-smith fork-alley fork-bell alley-alleyEnd gate-bakery doorOut-fork'


def scatter(rng):
    """植物擺放：(種類, x, y, z, 角度, 大小)。"""
    out = []

    def put(kind, x, z, s=1., y=0.):
        out.append([kind, round(x, 2), y, round(z, 2), round(rng.uniform(0, 360)), round(s * rng.uniform(.8, 1.25), 2)])

    def patch(x0, x1, z0, z1, n, kinds, s=1.):
        for _ in range(n):
            put(rng.choice(kinds), rng.uniform(x0, x1), rng.uniform(z0, z1), s)
    patch(-12.4, -5.9, -4.9, 4.0, 210, ['grass', 'grass', 'grass', 'wheatgrass', 'clover', 'daisy', 'poppy', 'bellflower', 'fern'])
    patch(-12.3, -6.4, -4.8, 3.4, 9, ['bush'], 1.1)
    for x, z in ((-11.6, -3.9), (-8.6, -4.2), (-6.6, .2)):
        put('sapling', x, z, 1.5)
    patch(-12.5, -10.2, 1.9, 5.0, 16, ['rootfern', 'fern', 'ambercap'])
    patch(9.8, 12.3, 14.9, 16.4, 12, ['rootfern', 'fern', 'ambercap'])
    for k in range(22):
        a = k / 22 * math.tau
        put(['grass', 'clover', 'ambercap', 'daisy'][k % 4], 1.6 + math.cos(a) * rng.uniform(.75, 1.15), 10.6 + math.sin(a) * rng.uniform(.75, 1.15))
    for x0, x1, z0, z1, n in ((-12.5, 12, 16.05, 16.3, 46), (5.45, 5.7, -4.8, 4.2, 22), (-12.55, -12.3, 5, 15.5, 26), (8.1, 8.35, -4.8, .3, 12), (-5.5, 5.4, 3.95, 4.15, 24)):
        patch(x0, x1, z0, z1, n, ['grass', 'grass', 'clover', 'daisy', 'fern', 'ambercap'], .85)
    patch(5.6, 8.1, -4.9, -4.3, 10, ['reed', 'fern', 'grass'])
    for x, z in ((-7.6, 9.6), (-5.6, 11.3), (-7.4, 11.3)):
        put('reed', x, z, .8)
    out[:] = [p for p in out if not (-.5 < p[1] < 1.7 and p[3] < 4.6)]
    return out


def export(out):
    layout = dict(solids=[], spots=[])
    tris = {}
    for name, f, ao, lod in (('inn', inn, dict(strength=.55, reach=.8), (1, .34)), ('inn-in', interior, dict(strength=.62, reach=.7, floor=False), (1, .42)), ('street', street, dict(strength=.55, reach=1.0), (.54, .28)), ('yard', yard, dict(strength=.5, reach=.5, floor=False), (.61, .36))):
        m = Model(21)
        f(m)
        layout['solids'] += [q for q in m.solids]
        layout['spots'] += m.spots
        a = bake_ao(m.arrays(), rays=14, **ao)
        for i, r in enumerate(lod):
            b = a if r == 1 else simplify(a, int(len(a['T']) * r), .09 if i else .02)
            g = Glb()
            g.mesh(name, b)
            g.save(out / f'{name}{"" if i == 0 else "-lod1"}.glb')
            tris.setdefault(name, []).append(len(b['T']))
    for name, parts in (('things', things()), ('plants', plants.build())):
        g = Glb()
        for k, m in parts.items():
            a = m.arrays()
            a = bake_ao(a, strength=.35, reach=.12, rays=10, floor=False) if name == 'things' else a
            g.mesh(k, a)
            tris.setdefault(name, []).append(len(a['T']))
        g.save(out / f'{name}.glb')
    import random
    seats = [s for s in layout['spots'] if s['kind'] == 'seat']
    for i, s in enumerate(seats):
        s['id'] = f'seat{i}'
    layout.update(
        floors=[dict(x0=-4.9, x1=4.9, z0=-3.6, z1=3.75, y=F1, s='wood'), dict(x0=-4.9, x1=3.8, z0=-3.6, z1=4.1, y=F2, s='wood'), dict(x0=3.8, x1=4.95, z0=-3.6, z1=-2.78, y=F2, s='wood'), dict(x0=3.8, x1=4.95, z0=1.24, z1=4.1, y=F2, s='wood')],
        ramps=[dict(x0=3.82, x1=4.95, z0=-2.8, z1=1.2, y0=F2, y1=F1, s='wood'), dict(x0=-.35, x1=1.55, z0=3.75, z1=4.5, y0=F1, y1=0, s='stone')],
        doors=[dict(id='front', model='door', pos=[.02, F1, 3.62], yaw=0, w=1.16, open=-100), dict(id='room', model='roomdoor', pos=[2.45, F2, -.53], yaw=90, w=.94, open=95)],
        nodes={k: list(v) for k, v in NODES.items()}, edges=[e.split('-') for e in EDGES.split()],
        plants=scatter(random.Random(8)), inside=dict(x0=-5, x1=5, z0=-3.7, z1=3.7, top=F2), bounds=dict(x0=-12.5, x1=12.1, z0=-5.0, z1=16.2))
    (out / 'street.json').write_text(json.dumps(layout, ensure_ascii=False, separators=(',', ':')) + '\n')
    return tris
