"""角色產生器：身高、體型、臉型、髮型、服裝皆可調。全部角色共用同一套關節名稱與動作。"""
import math

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from forge.anim import Skeleton, clip
from forge.glb import Glb
from forge.mesh import Model, bake_ao, mix, rot, simplify
from models import faces

INK = '#33222c'
HC = np.array([0, 1.514, .012])          # 頭部中心（以 1.66 公尺為準，頭不隨身高縮放）


def skeleton(b):
    """以標準身形為底，依身高與肩寬移動關節。"""
    k, sh = b['tall'] / 1.66, b['shoulder']
    y = lambda v: 1.36 * k + (v - 1.36) if v > 1.36 else v * k
    arm = np.array([math.cos(math.radians(52)), -math.sin(math.radians(52)), 0])
    rows = [('hips', None, (0, y(.90), 0)), ('spine', 'hips', (0, y(1.0), .004)), ('chest', 'spine', (0, y(1.14), 0)),
            ('neck', 'chest', (0, y(1.345), -.008)), ('head', 'neck', (0, y(1.392), .0)), ('hair', 'head', (0, y(1.527), -.09))]
    for s, x in (('l', 1), ('r', -1)):
        a = np.array([.148 * sh, y(1.308), -.004])
        e = a + arm * .252 * k
        w = e + arm * .222 * k
        m = np.array([x, 1, 1])
        rows += [(f'clav_{s}', 'chest', (.03 * x, y(1.30), 0)), (f'arm1_{s}', f'clav_{s}', a * m), (f'arm2_{s}', f'arm1_{s}', e * m), (f'hand_{s}', f'arm2_{s}', w * m), (f'grip_{s}', f'hand_{s}', (w + arm * .082) * m)]
        rows += [(f'leg1_{s}', 'hips', (.083 * x, y(.86), 0)), (f'leg2_{s}', f'leg1_{s}', (.088 * x, y(.47), .01)), (f'foot_{s}', f'leg2_{s}', (.09 * x, y(.085), -.012))]
    return Skeleton(rows)


class Person:
    def __init__(self, spec):
        self.s = spec
        self.b = dict(tall=1.66, shoulder=1., bulk=1., waist=1., chest=1., hip=1., face=(1., 1.), skin='#f2c39c')
        self.b.update(spec['body'])
        self.sk = skeleton(self.b)
        self.m = Model(spec.get('seed', 5))
        k = self.b['tall'] / 1.66
        self.Y = lambda v: 1.36 * k + (v - 1.36) if v > 1.36 else v * k
        self.skin = self.b['skin']
        b = self.b
        u = b['bulk']
        # 軀幹截面：(高, 半寬, 前半深, 後半深)
        self.sec = [(.80, .150 * b['hip'] * u, .098 * u, .118 * u), (.88, .158 * b['hip'] * u, .102 * u, .124 * u), (.96, .140 * b['hip'] * u, .096 * u, .104 * u), (1.045, .114 * b['waist'] * u, .086 * u, .082 * u),
                    (1.12, .121 * u, .094 * u * (1 + b['chest']) / 2, .086 * u), (1.195, .137 * u, .117 * u * b['chest'], .095 * u), (1.26, .146 * u * b['shoulder'] ** .6, .106 * u * (1 + b['chest']) / 2, .096 * u), (1.305, .136 * b['shoulder'], .08, .086), (1.33, .102, .062, .07), (1.345, .064, .05, .058)]

    def torso(self, y, off=0.):
        q = np.array(self.sec)
        return [float(np.interp(y, q[:, 0], q[:, i])) + off for i in (1, 2, 3)]

    def ring(self, y, off=0., n=24, a0=0, a1=360, flare=1.):
        rx, rf, rb = (v * flare for v in self.torso(y, off))
        a = np.radians(np.arange(n) / n * 360 if a1 - a0 == 360 else np.linspace(a0, a1, n))
        c, s = np.cos(a), np.sin(a)
        e = .9
        return np.stack([np.sign(c) * abs(c) ** e * rx, np.full(n, self.Y(y)), np.where(s > 0, rf, rb) * np.sign(s) * abs(s) ** e], 1)[::1]

    def tw(self, y):
        """軀幹權重。"""
        stops = [(.84, 'hips'), (.97, 'spine'), (1.13, 'chest'), (1.32, 'chest'), (1.37, 'neck')]
        zs = [q[0] for q in stops]
        i = int(np.clip(np.searchsorted(zs, y) - 1, 0, 3))
        t = float(np.clip((y - zs[i]) / (zs[i + 1] - zs[i]), 0, 1))
        a, b = stops[i][1], stops[i + 1][1]
        return {a: 1.} if a == b else {a: 1 - t, b: t}

    def wrap(self, ys, off, color, close=(True, True), **k):
        offs = np.broadcast_to(off, (len(ys),))
        self.m.loft([self.ring(y, o)[::-1] for y, o in zip(ys, offs)], color, close=close, w=[self.tw(y) for y in ys], **k)

    def panel(self, ys, a0, a1, off, color, n=12, thick=.008, flare=None, w=None):
        """貼著身體的布片，a0–a1 為角度（90 為正前方），可逐列不同。"""
        rows, ws = [], []
        for i, y in enumerate(ys):
            g = lambda v: v[i] if np.ndim(v) else v
            fl = 1 if flare is None else flare[i]
            o = self.ring(max(y, .80), g(off), n, g(a0), g(a1) + 1e-3, fl)
            q = self.ring(max(y, .80), g(off) - thick, n, g(a0), g(a1) + 1e-3, fl)
            o[:, 1] = q[:, 1] = self.Y(y)
            rows.append(np.concatenate([o, q[::-1]])[::-1])
            ws.append(self.tw(y) if w is None else w(y))
        self.m.loft(rows, color, w=ws)

    # ---- 身體 ----
    def head(self):
        fx, jaw = self.b['face']
        n, mm = 44, 30
        y0 = self.Y(HC[1])
        rings = []
        for i in range(mm + 1):
            ph = math.radians(-88 + 176 * i / mm)
            th = np.arange(n) / n * math.tau
            dx, dy, dz = np.sin(th) * math.cos(ph), np.full(n, math.sin(ph)), np.cos(th) * math.cos(ph)
            v = max(0, -math.sin(ph))
            x = .0805 * fx * dx * (1 - .36 * jaw * v ** 1.6) * (1 + .05 * math.exp(-((math.sin(ph) + .25) / .25) ** 2))
            z = np.where(dz > 0, .089 * np.abs(dz) ** .86 * (1 - .05 * v), -.097 * np.abs(dz) * (1 - .5 * v ** 1.3)) + .016 * v ** 2
            y = .119 * dy
            z = z + np.where(dz > 0, .0125 * np.exp(-(x / .0085) ** 2 - ((y + .03) / .0125) ** 2) + .005 * np.exp(-(x / .007) ** 2 - ((y + .008) / .02) ** 2), 0)
            z = z - np.where(dz > 0, .004 * np.exp(-((np.abs(x) - .034) / .02) ** 2 - ((y + .002) / .018) ** 2), 0)
            rings.append(np.stack([x, y + y0, z + HC[2]], 1))
        c = []
        for q in rings:
            for p in q:
                warm = math.exp(-((abs(p[0]) - .05) / .02) ** 2 - ((p[1] - y0 + .036) / .022) ** 2) * (p[2] > .02)
                c.append(mix(self.skin, '#e88a70', .3 * warm))
        self.m.loft(rings, self.skin, w='head', jitter=0)
        self.m.C[-len(c):] = [np.asarray(x) for x in c] if len(c) == n * (mm + 1) else self.m.C[-len(c):]
        V = np.concatenate(rings)
        F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(mm) for j in range(n)]
        tree = BVHTree.FromPolygons([tuple(v) for v in V], F)
        for tag, cx, cy, w, h, nx, ny, cells in (('eyes', 0, -.014, .157, .1012, 24, 12, 2), ('mouth', 0, -.0705, .078, .0503, 12, 7, 2)):
            v, uv = [], []
            for j in range(ny + 1):
                for i in range(nx + 1):
                    x, y = cx + (i / nx - .5) * w * fx, cy + (.5 - j / ny) * h
                    hit = tree.ray_cast(Vector((x, y0 + y, .5)), Vector((0, 0, -1)))
                    z = hit[0].z if hit[0] else 0
                    nn = abs(hit[1].z) if hit[0] else 1
                    v.append((x, y0 + y, z + .0012 / max(nn, .35)))
                    uv.append((i / nx / cells, j / ny / 5))
            f = [(a + 1, a, a + nx + 1, a + nx + 2) for j in range(ny) for i in range(nx) for a in [j * (nx + 1) + i]]
            self.m.add(v, f, '#ffffff', uv=uv, tag=tag, w='head', jitter=0)
        for s in (1, -1):
            R = rot('y', s * 18) @ rot('z', -s * 10)
            self.m.ball((s * .083 * fx, y0 - .018, -.002), (.0115, .03, .019), self.skin, n=10, m=7, R=R, w='head')
            self.m.ball((s * .0905 * fx, y0 - .017, .003), (.005, .018, .0105), mix(self.skin, '#c96f5c', .45), n=8, m=6, R=R, w='head', jitter=0)
        self.m.loft([np.stack([np.cos(a) * r, np.full(16, self.Y(y)), -np.sin(a) * r * 1.05 + z], 1) for a in [np.arange(16) / 16 * math.tau]
                     for y, r, z in ((1.28, .085 * self.b['bulk'] ** .6, -.014), (1.325, .054 * self.b['bulk'] ** .6, -.011), (1.365, .0415 * self.b['bulk'] ** .8, -.006), (1.45, .044 * self.b['bulk'] ** .8, .0))],
                    mix(self.skin, '#a8604c', .12), w=[{'chest': 1.}, {'chest': .4, 'neck': .6}, {'neck': .7, 'head': .3}, {'head': 1.}])

    def arm(self, s, stops, color, n=12, fold=0., close=(True, True)):
        """stops：(沿手臂 0–2, 半徑)。0 肩、1 肘、2 腕。"""
        x = 1 if s == 'l' else -1
        A, E, W = (self.sk.pos[f'{k}_{s}'] for k in ('arm1', 'arm2', 'hand'))
        d = (W - A) / np.linalg.norm(W - A)
        u, v = np.array([0, 0, 1.]), np.cross(d, [0, 0, 1.])
        a = np.arange(n) / n * math.tau
        rings, ws = [], []
        for i, (t, r) in enumerate(stops):
            c = A + (E - A) * t if t < 1 else E + (W - E) * (t - 1)
            rr = r * (1 + fold * np.cos(a * 3 + i * 1.9))
            rings.append(c + np.outer(np.cos(a) * rr, u) + np.outer(np.sin(a) * rr, v))
            sh, el, wr = np.clip([.5 - t / .36, (t - .84) / .32, (t - 1.9) / .14], 0, 1)
            w = {f'clav_{s}': sh, f'arm1_{s}': (1 - sh) * (1 - el), f'arm2_{s}': el * (1 - wr), f'hand_{s}': wr}
            ws.append({k: q for k, q in w.items() if q > 0})
        self.m.loft(rings if x < 0 else [q[::-1] for q in rings], color, w=ws, close=close)

    def hands(self, glove=None):
        col = glove or self.skin
        for s, x in (('l', 1), ('r', -1)):
            W, G = self.sk.pos[f'hand_{s}'], self.sk.pos[f'grip_{s}']
            d = (G - W) / np.linalg.norm(G - W)
            side = np.array([0, 0, 1.])
            up = np.cross(side, d) * x          # 手背方向
            q = self.b['bulk'] ** .7
            self.m.tube([W - d * .012, W + d * .02, W + d * .055, W + d * .084], np.array([.021, .032, .037, .032]) * q, col, n=10, flat=.5, hint=side, w=[f'hand_{s}'] * 0 or f'hand_{s}')
            for i, (z, L) in enumerate(((.0255, .066), (.0088, .074), (-.0082, .07), (-.0245, .055))):
                o = W + d * .078 + side * z * q
                bend = -up * .012
                self.m.tube([o, o + d * L * .5 + bend * .3, o + d * L * .86 + bend * 1.1, o + d * L + bend * 1.6], np.array([.0098, .0092, .008, .003]) * q, col, n=6,
                            w=[{f'hand_{s}': .6, f'grip_{s}': .4}, {f'grip_{s}': 1.}, {f'grip_{s}': 1.}, {f'grip_{s}': 1.}], hint=side)
            o = W + d * .022 + side * .026 * q
            self.m.tube([o, o + d * .026 + side * .024, o + d * .054 + side * .03, o + d * .066 + side * .028], np.array([.0125, .0112, .0092, .003]) * q, col, n=6, w=f'hand_{s}', hint=up)

    def leg(self, s, stops, color, n=14, close=(True, True), fold=0.):
        """stops：(0 髖、1 膝、2 踝, 半徑, 前移)。"""
        x = 1 if s == 'l' else -1
        A, K, F = (self.sk.pos[f'{k}_{s}'] for k in ('leg1', 'leg2', 'foot'))
        a = np.arange(n) / n * math.tau
        rings, ws = [], []
        for i, (t, r, z) in enumerate(stops):
            c = A + (K - A) * t if t < 1 else K + (F - K) * (t - 1)
            rr = r * (1 + fold * np.cos(a * 3 + i * 2.1))
            rings.append(np.stack([c[0] + np.cos(a) * rr, np.full(n, c[1]), c[2] + z - np.sin(a) * rr * 1.06], 1))
            hp, kn, an = np.clip([.45 - t / .3, (t - .82) / .36, (t - 1.88) / .14], 0, 1)
            w = {'hips': hp, f'leg1_{s}': (1 - hp) * (1 - kn), f'leg2_{s}': kn * (1 - an), f'foot_{s}': an}
            ws.append({k: q for k, q in w.items() if q > 0})
        self.m.loft(rings[::-1], color, w=ws[::-1], close=close)

    # ---- 衣物 ----
    def shirt(self, color, sleeve='long', fit=1.):
        self.wrap([.9, .96, 1.045, 1.12, 1.195, 1.26, 1.305, 1.33, 1.345], .007, color)
        u = self.b['bulk'] * fit
        for s in 'lr':
            if sleeve == 'rolled':
                self.arm(s, [(-.34, .022 * u), (-.14, .044 * u), (.06, .058 * u), (.3, .06 * u), (.7, .057 * u), (.98, .056 * u), (1.1, .05 * u)], color, fold=.035)
                self.arm(s, [(1.0, .054 * u), (1.03, .062 * u), (1.16, .061 * u), (1.2, .05 * u)], mix(color, '#ffffff', .22))
                self.arm(s, [(1.05, .044 * u), (1.3, .043 * u), (1.7, .034 * u), (2.03, .025 * u)], self.skin)
            elif sleeve == 'puff':
                self.arm(s, [(-.3, .025 * u), (-.1, .052 * u), (.08, .072 * u), (.28, .08 * u), (.5, .076 * u), (.62, .05 * u)], color, fold=.06)
                self.arm(s, [(.55, .046 * u), (1, .042 * u), (1.3, .043 * u), (1.7, .034 * u), (2.03, .025 * u)], self.skin)
            else:
                wide = 1.5 if sleeve == 'wide' else 1.
                self.arm(s, [(-.34, .022 * u), (-.14, .044 * u), (.06, .058 * u), (.4, .057 * u), (1, .053 * u * (1 + wide) / 2), (1.5, .05 * u * wide), (1.84, .046 * u * wide), (1.97, .043 * u * wide)], color, fold=.03)
                self.arm(s, [(1.8, .036 * u * wide), (1.84, .051 * u * wide), (1.98, .049 * u * wide), (2.0, .036 * u)], mix(color, INK, .3))
                self.arm(s, [(1.7, .03 * u), (2.04, .025 * u)], self.skin)

    def skirt(self, hem, color, trim, flare=1.55, pleats=9, under=None):
        ys = np.concatenate([[1.05, .98], np.linspace(.9, hem, 7)])

        def sheet(off, fl, col, ys):
            rows, ws = [], []
            n = 54
            a = np.arange(n) / n * math.tau
            for y in ys:
                g = np.clip((1.02 - y) / (1.02 - hem), 0, 1)
                base = self.ring(max(y, .88), off, n)
                f = 1 + (fl - 1) * g ** .8
                wave = 1 + .055 * g * np.cos(a * pleats + .6 * np.sin(a * 2))
                q = base * np.stack([f * wave, np.ones(n), f * wave], 1)
                q[:, 1] = self.Y(y)
                rows.append(q)
                for p in q:
                    k = .62 * np.clip((.92 - y) / .4, 0, 1)
                    side = np.clip(.5 + p[0] / .16, 0, 1)
                    kn = np.clip((.5 - y) / .3, 0, 1) * .4
                    ws.append({j: v for j, v in {'hips': 1 - k, 'leg1_l': k * side * (1 - kn), 'leg1_r': k * (1 - side) * (1 - kn), 'leg2_l': k * side * kn, 'leg2_r': k * (1 - side) * kn}.items() if v > .001})
            v = np.concatenate(rows[::-1])
            ws = [w for i in range(len(rows))[::-1] for w in ws[i * n:(i + 1) * n]]
            f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rows) - 1) for j in range(n)]
            f = [q[::-1] for q in f] + [tuple(range(n))]
            self.m.add(v, f, col, smooth=True, w=ws)
        sheet(.012, flare, color, ys)
        sheet(.0155, flare, trim, np.array([hem + .05, hem + .045, hem + .004, hem]))
        if under:
            sheet(.004, flare * .96, under, np.concatenate([ys[:-1], [hem - .035]]))

    def pants(self, color, loose=1., tuck=1.5):
        u = self.b['bulk']
        self.wrap([.79, .84, .9, .97, 1.02], .006, color)
        for s in 'lr':
            self.leg(s, [(-.16, .07 * u, 0), (0, .088 * u, -.004), (.3, .083 * u * loose, 0), (.7, .068 * u * loose, 0), (1, .058 * u * loose, 0), (1.3, .061 * u * loose, -.006), (tuck, .058 * u * loose, -.006), (min(tuck + .1, 1.95), .044 * u, 0)], color, fold=.03)

    def legs(self, color):
        for s in 'lr':
            self.leg(s, [(-.1, .07, 0), (.1, .078, 0), (.6, .062, 0), (1, .047, 0), (1.3, .05, -.008), (1.75, .034, -.002), (2.0, .03, 0)], color)

    def boots(self, color, high=1.35, cuff=None, sole='#3b2a2c'):
        u = self.b['bulk'] ** .6
        for s, x in (('l', 1), ('r', -1)):
            self.leg(s, [(high - .03, .055 * u, -.004), (high, .071 * u, -.004), (high + .16, .068 * u, -.005), (1.7, .05 * u, 0), (1.9, .047 * u, .002), (2.0, .05 * u, .004)], color)
            if cuff:
                self.leg(s, [(high - .05, .06 * u, -.004), (high - .04, .078 * u, -.004), (high + .09, .076 * u, -.004), (high + .1, .06 * u, -.004)], cuff)
            F = self.sk.pos[f'foot_{s}']
            a = np.arange(16) / 16 * math.tau

            def oval(y, rx, zf, zb, sq=1.):
                c, q = np.cos(a), np.sin(a)
                toe = np.clip(q, 0, 1)
                return np.stack([F[0] + x * .006 * toe + c * rx * (1 - .12 * toe), np.full(16, y), F[2] + np.where(q > 0, zf, zb) * q], 1)[::-1]
            self.m.loft([oval(.0, .038 * u, .142 * u, .052 * u), oval(.004, .042 * u, .149 * u, .057 * u), oval(.021, .042 * u, .149 * u, .057 * u), oval(.022, .037 * u, .14 * u, .052 * u)], sole, w=f'foot_{s}')
            self.m.loft([oval(.02, .038 * u, .142 * u, .052 * u), oval(.042, .04 * u, .142 * u, .054 * u), oval(.066, .037 * u, .112 * u, .05 * u), oval(.09, .036 * u, .062 * u, .046 * u), oval(.115, .036 * u, .044 * u, .044 * u)], color, w=f'foot_{s}')

    def belt(self, y, color, buckle='#d0a24c', off=.019, h=.022):
        self.wrap([y - h, y - h * .8, y + h * .8, y + h], [off - .01, off, off, off - .01], color)
        z = self.torso(y, off)[1]
        for a, b in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
            p = lambda q: (q[0] * .024, self.Y(y) + q[1] * .02, z + .004)
            self.m.beam(p(a), p(b), .008, .008, buckle, bevel=.002, w=self.tw(y))

    def pouch(self, ang, y, color, size=1.):
        rx, rf, rb = self.torso(y, .05)
        a = math.radians(ang)
        c = np.array([math.cos(a) * rx, self.Y(y), math.sin(a) * (rf if math.sin(a) > 0 else rb)])
        R = rot('y', 90 - ang)
        self.m.box(c, np.array([.085, .09, .05]) * size, color, R=R, bevel=.012, w='hips')
        self.m.box(c + R @ np.array([0, .022, .006]) * size, np.array([.092, .05, .052]) * size, mix(color, INK, .25), R=R, bevel=.01, w='hips')
        self.m.ball(c + R @ np.array([0, .002, .033]) * size, .008 * size, '#d0a24c', n=8, m=5, w='hips')

    def collar(self, color, h=.035):
        a = np.radians(np.linspace(-232, 52, 20))
        rows = []
        for y, r, o in ((1.318, .07, 0), (1.335, .062, 0), (1.335 + h, .068, .004)):
            q = np.stack([np.cos(a) * r, np.full(20, self.Y(y)), np.sin(a) * (r * .95) - .006 - o], 1)
            inn = np.stack([np.cos(a) * (r - .007), np.full(20, self.Y(y)), np.sin(a) * (r * .95 - .007) - .006 - o], 1)
            rows.append(np.concatenate([q, inn[::-1]])[::-1])
        a = None
        self.m.loft(rows, color, w=[{'chest': .7, 'neck': .3}, {'chest': .4, 'neck': .6}, {'neck': 1.}])

    def scarf(self, color):
        for k, (y, r, t) in enumerate(((1.318, .083, .025), (1.346, .07, .022))):
            a = np.radians(np.arange(22) / 22 * 360)
            pts = [(math.cos(q) * r, self.Y(y) + .01 * math.sin(q * 2 + k) + .012 * math.cos(q + 1.6), math.sin(q) * r * .98 - .004) for q in a]
            self.m.tube(pts + pts[:2], t, mix(color, INK, .08 * k), n=8, flat=.8, w={'chest': .5, 'neck': .5})
        o = np.array([.035, self.Y(1.335), .083])
        self.m.tube([o, o + [.018, -.05, .03], o + [.022, -.13, .046], o + [.03, -.21, .034]], [.02, .027, .03, .026], color, n=8, flat=.32, w='chest', hint=(1, 0, 0))

    def vest(self, color, hem=.93, gap=26):
        ys = [hem, .99, 1.045, 1.12, 1.195, 1.26, 1.305]
        g = [gap * .9, gap * .8, gap * .7, gap * .7, gap * .9, gap * 1.15, gap * 1.3]
        self.panel(ys, [90 + q for q in g], [450 - q for q in g], [.02, .017, .016, .016, .016, .015, .013], color, n=34)

    def apron(self, color, hem=.5, bib=True):
        def w(y):
            k = .6 * np.clip((.92 - y) / .4, 0, 1)
            base = self.tw(max(y, .84))
            return {**{j: v * (1 - k) for j, v in base.items()}, 'leg1_l': k / 2, 'leg1_r': k / 2} if k > 0 else base
        ys = [hem, hem + .12, .72, .84, .92, 1.0, 1.045]
        fl = [1.52, 1.45, 1.33, 1.2, 1.1, 1.03, 1.02]
        self.panel(ys, [28, 27, 26, 25, 24, 24, 24], [152, 153, 154, 155, 156, 156, 156], [.05, .048, .042, .036, .032, .027, .024], color, n=16, flare=fl, w=w)
        for a in (68, 112):
            c = [self.ring(.8, .06, 2, a - 15, a + 15, 1.2)]
            self.panel([.71, .715, .8, .81], a - 16, a + 16, [.047, .052, .046, .04], mix(color, INK, .1), n=6, flare=[1.35, 1.35, 1.24, 1.22], w=w)
        self.wrap([1.028, 1.034, 1.062, 1.068], [.018, .027, .027, .018], mix(color, INK, .22))
        if bib:
            self.panel([1.06, 1.12, 1.195, 1.245], [58, 58, 60, 62], [122, 122, 120, 118], .018, color, n=10)
            for s in (1, -1):
                pts = []
                for a, y in ((90 - s * 27, 1.24), (90 - s * 33, 1.3), (90 - s * 60, 1.337), (-90 + s * 58, 1.325), (-90 + s * 44, 1.25), (-90 + s * 20, 1.13), (-90 + s * 6, 1.05)):
                    rx, rf, rb = self.torso(y, .02)
                    q = math.radians(a)
                    pts.append((math.cos(q) * rx, self.Y(y) + (.008 if y > 1.32 else 0), math.sin(q) * (rf if math.sin(q) > 0 else rb)))
                self.m.tube(pts, .0135, mix(color, INK, .14), n=6, flat=.35, w='chest', hint=(1, 0, 0))
        rb = self.torso(1.045, .03)[2]
        o = np.array([0, self.Y(1.045), -rb])
        for s in (1, -1):
            self.m.tube([o, o + [s * .04, .03, -.02], o + [s * .085, .012, -.022], o + [s * .05, -.018, -.016], o], [.008, .018, .02, .016, .008], color, n=6, flat=.4, w='spine')
            self.m.tube([o, o + [s * .02, -.08, -.03], o + [s * .035, -.2, -.035]], [.01, .017, .02], color, n=6, flat=.3, w='hips')
        self.m.ball(o, (.016, .016, .014), mix(color, INK, .2), n=8, m=5, w='spine')

    def cape(self, color, hem=.55, lining=None):
        ys = [hem, hem + .15, .8, .95, 1.1, 1.22, 1.3, 1.335]
        g = np.linspace(0, 1, 8)[::-1]
        a0 = [180 - 12 * q for q in g]
        w = lambda y: {'chest': float(np.clip((y - .5) / .75, 0, 1)) + 1e-4, 'hips': 1 - float(np.clip((y - .5) / .75, 0, 1)) + 1e-4}
        fl = 1 + .55 * g * np.clip((1.3 - hem) / .75, .2, 1)
        self.panel(ys, a0, [540 - q for q in a0], [.06, .055, .05, .045, .04, .036, .03, .018], color, n=30, flare=fl, w=w)
        if lining:
            self.panel(ys, a0, [540 - q for q in a0], [.05, .045, .04, .035, .03, .026, .02, .008], lining, n=30, flare=fl, w=w, thick=.003)
        for s in (1, -1):
            q = self.ring(1.3, .028, 2, 90 - s * 55, 90 - s * 54)[0]
            self.m.ball(q, (.018, .018, .012), '#d0a24c', n=10, m=6, w='chest')

    def pauldron(self, s, color, trim='#d0a24c'):
        x = 1 if s == 'l' else -1
        A = self.sk.pos[f'arm1_{s}']
        for k in range(3):
            c = A + np.array([x * (.006 + k * .024), .012 - k * .034, 0])
            R = rot('z', -x * (18 + k * 20))
            self.m.ball(c, (.078 - k * .005, .05, .08 - k * .005), mix(color, '#ffffff', .1 * (2 - k)), n=14, m=8, R=R, w={f'clav_{s}': .5, f'arm1_{s}': .5})
        self.m.ball(A + [x * .012, .064, .0], (.014, .012, .014), trim, n=8, m=5, w=f'clav_{s}')

    def bracer(self, color):
        u = self.b['bulk']
        for s in 'lr':
            self.arm(s, [(1.28, .045 * u), (1.3, .061 * u), (1.6, .057 * u), (1.92, .05 * u), (1.94, .03 * u)], color)
            for t in (1.38, 1.76):
                self.arm(s, [(t, .05 * u), (t + .01, .065 * u), (t + .06, .064 * u), (t + .07, .05 * u)], mix(color, INK, .4))

    def strap(self, color):
        pts = []
        for a in np.linspace(0, 360, 26):
            q = math.radians(a)
            y = 1.16 + .135 * math.cos(q - math.radians(35))
            rx, rf, rb = self.torso(y, .024)
            pts.append((math.cos(q) * rx, self.Y(y), math.sin(q) * (rf if math.sin(q) > 0 else rb)))
        self.m.tube(pts + pts[1:2], .017, color, n=6, flat=.3, w='chest', hint=(0, 1, 0), close=(False, False))

    def chestplate(self, color, trim='#d0a24c'):
        self.wrap([1.04, 1.06, 1.12, 1.195, 1.26, 1.3, 1.315], [.01, .025, .026, .027, .025, .02, .008], color)
        self.wrap([1.035, 1.04, 1.065, 1.07], [.015, .031, .031, .015], trim)
        for k in range(3):
            self.panel([.93 - k * .05, .935 - k * .05, 1.0 - k * .05, 1.02 - k * .05], -60 + 0 * k, 300, [.03 + k * .006] * 4, mix(color, INK, .08 * k), n=30, flare=[1.06 + k * .03] * 2 + [1.03 + k * .03] * 2, w=lambda y: {'hips': 1.})


# ---- 髮型 ----
class Hair:
    """髮束由頭皮出發。座標以頭骨關節為原點，任何角色都能更換。"""

    def __init__(self, color, seed=3):
        self.m, self.col = Model(seed), color
        self.r = self.m.r
        self.m.tag = 'hair'          # 髮色由遊戲端上色，裝飾維持原色

    def at(self, th, ph, k=1.):
        """頭皮上的點。th 0 為正前方、90 為左側；ph 為仰角。"""
        t, p = math.radians(th), math.radians(ph)
        v = max(0, -math.sin(p))
        return np.array([math.sin(t) * math.cos(p) * .083 * k * (1 - .3 * v), math.sin(p) * .121 * k, math.cos(t) * math.cos(p) * (.091 if math.cos(t) > 0 else .1) * k * (1 - .25 * v)]) + [0, 0, HC[2]]

    def lock(self, pts, w, flat=.42, tip=.0015, root=.5, tone=0., sway=0., smooth=3):
        pts = np.array(pts, float)
        t = np.linspace(0, len(pts) - 1, (len(pts) - 1) * smooth + 1)
        q = np.array(pts)
        out = []
        for x in t:
            i = min(int(x), len(q) - 2)
            s = x - i
            p0, p1, p2, p3 = q[max(i - 1, 0)], q[i], q[i + 1], q[min(i + 2, len(q) - 1)]
            out.append(.5 * ((2 * p1) + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s**2 + (-p0 + 3 * p1 - 3 * p2 + p3) * s**3))
        u = t / t[-1]
        rad = w * np.where(u < .35, root + (1 - root) * np.sin(u / .35 * math.pi / 2), np.maximum(tip / w, np.cos((u - .35) / .65 * math.pi / 2) ** .75))
        base = mix(self.col, INK, max(0, tone)) if tone >= 0 else mix(self.col, '#ffe6b8', -tone)
        c = np.array([mix(mix(base, INK, .3), base, min(1, x * 2.4)) if x < .5 else mix(base, '#ffd9a0', .16 * (x - .5) * 2) for x in u])
        mid = out[len(out) // 2]
        o = np.array([mid[0], 0, mid[2] - .01])
        ws = [{'head': 1.} if not sway else {'head': 1 - min(1, sway * x), 'hair': min(1, sway * x) + 1e-4} for x in u]
        self.m.tube(out, rad, c, n=6, flat=flat, hint=np.cross(out[1] - out[0], o) if np.linalg.norm(np.cross(out[1] - out[0], o)) > 1e-6 else (0, 0, 1), w=ws, jitter=.05)

    def cap(self, front=46, side=8, back=-30, k=1.055):
        n, mm = 40, 12
        rows = []
        for i in range(mm + 1):
            row = []
            for j in range(n):
                th = (j / n * 360 + 180) % 360 - 180
                a = abs(th)
                low = np.interp(a, [0, 40, 75, 95, 130, 180], [front, front - 6, side + 6, side - 4, back, back])
                row.append(self.at(th, low + (89 - low) * i / mm, k + .085 * (i / mm) ** 3))
            rows.append(row)
        self.m.loft(rows, mix(self.col, INK, .12), w='head', close=(False, True), jitter=0)

    def fringe(self, ends, top=74, w=.02, out=1.13, part=0.):
        """ends：(起始角, 結束角, 結束仰角)。"""
        for i, (a, b, e) in enumerate(ends):
            self.lock([self.at(a * .45 + part, top, 1.05), self.at(a * .8 + b * .2, 52, out + .02), self.at(a * .35 + b * .65, 28, out), self.at(b, e, out - .05)], w * self.r.uniform(.92, 1.1), tone=.05 * (i % 3) - .04, flat=.36)

    def sides(self, y=-.11, w=.018, th=(68, 82), pull=0.):
        for s in (1, -1):
            for i, a in enumerate(th):
                e = self.at(s * a, -10, 1.12)
                self.lock([self.at(s * a * .6, 72, 1.05), self.at(s * a * .95, 36, 1.13), e, np.array([e[0] * (1 - pull), y * (1 - .12 * i), e[2] * .95])], w * (1 - .12 * i), tone=.04 * i, flat=.4, sway=.25)

    def back(self, y=-.13, n=11, w=.03, spread=1., curl=0., sway=.5, lo=98, flick=.0):
        for layer in range(2):
            for i in range(n - layer):
                a = lo + (360 - 2 * lo) * (i + .5 * layer) / (n - 1)
                e = self.at(a, -8, 1.15 - .05 * layer)
                d = np.array([math.sin(math.radians(a)), 0, math.cos(math.radians(a))])
                yy = y * self.r.uniform(.92, 1.06) + .025 * layer
                mid = e * np.array([.96, 0, .96]) + [0, (yy - e[1]) * .5 + e[1], 0] + d * .01 * spread
                end = np.array([mid[0] * (.86 + .1 * spread), yy, mid[2] * (.9 + .08 * spread)]) + d * flick + [curl * self.r.uniform(-1, 1), 0, 0]
                self.lock([self.at(a, 78, 1.05), self.at(a, 42, 1.14 - .03 * layer), e, mid, end], w * self.r.uniform(.9, 1.08), tone=.1 * layer + self.r.uniform(-.05, .05), flat=.4, sway=sway)

    def braid(self, pts, w=.024, tie='#2f9c95', sway=.9):
        pts = np.array(pts, float)
        n = 9
        for i in range(n):
            u = i / n * (len(pts) - 1)
            j = min(int(u), len(pts) - 2)
            p, d = pts[j] + (pts[j + 1] - pts[j]) * (u - j), pts[j + 1] - pts[j]
            d = d / np.linalg.norm(d)
            side = np.cross(d, [0, 0, 1.])
            side /= np.linalg.norm(side)
            r = w * (1 - .35 * i / n)
            k = min(1, sway * i / n)
            for s in (1, -1):
                q = p + side * s * r * .55
                self.m.tube([q - d * r * .9 + side * s * r * .5, q + side * s * r * .28, q + d * r * 1.1 - side * s * r * .75], [r * .4, r * .8, r * .3], mix(self.col, '#ffe0b0', .06 + .05 * s), n=7, flat=.8, w={'head': 1 - k, 'hair': k + 1e-4})
        e, d = pts[-1], pts[-1] - pts[-2]
        d = d / np.linalg.norm(d)
        W = {'head': 1 - sway + 1e-4, 'hair': sway}
        self.m.tube([e - d * .014, e + d * .004], [w * .52, w * .52], tie, n=8, w=W, tag='toon')
        for k in range(5):
            o = np.array([math.cos(k * 1.26), 0, math.sin(k * 1.26)]) * w * .5
            self.m.tube([e, e + d * .025 + o, e + d * .06 + o * .6], [w * .3, w * .36, .001], self.col, n=5, w=W)

    def bun(self, c, r, turns=9):
        c = np.asarray(c, float)
        self.m.ball(c, r * .9, mix(self.col, INK, .1), w='head')
        for i in range(turns):
            a = i / turns * math.pi
            u, v = np.array([math.cos(a), math.sin(a), 0]), np.array([0, 0, 1.])
            pts = [c + (u * math.cos(q) + v * math.sin(q)) * r for q in np.linspace(.3, 2.9, 6) + (i % 2) * math.pi]
            self.m.tube(pts, [r * .08, r * .24, r * .3, r * .3, r * .22, r * .04], mix(self.col, '#ffe0b0', .05 * (i % 3)), n=6, flat=.7, w='head')

    def leaf(self, c, yaw=0, color='#8fb35a', size=.03):
        R = rot('y', yaw) @ rot('z', 35)
        for k in (-1, 0, 1):
            Q = R @ rot('z', k * 42)
            v = np.array([(0, 0, .004), (.34, .45, .006), (0, 1.15, 0), (-.34, .45, .006)]) * [size, size, 1]
            self.m.add(np.concatenate([v, v - [0, 0, .005]]) @ Q.T + c, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], color, w='head', tag='toon')
        self.m.ball(np.asarray(c, float) + R @ np.array([0, 0, .006]), .007, '#ffb648', n=8, m=5, w='head', tag='toon')


SWEPT = [(-58, -66, -2), (-42, -50, 8), (-26, -30, 12), (-8, -12, 15), (10, 8, 14), (24, 30, 9), (40, 50, 6), (56, 66, -4)]
BLUNT = [(a, a * 1.02, 10 - abs(a) * .12) for a in range(-60, 61, 15)]
PARTED = [(s * a, s * b, e) for s in (1, -1) for a, b, e in ((8, 40, 18), (22, 54, 8), (40, 66, -4), (56, 74, -16))]


def hair_styles():
    def side_braid(h):
        h.cap(); h.fringe([(-52, -66, -6), (-36, -50, 6), (-20, -28, 13), (-2, 4, 15), (14, 28, 12), (30, 48, 6), (48, 64, -3)], part=-14); h.sides(-.085, .015)
        h.back(-.095, 11, .027, spread=.2, sway=.1)
        h.braid([(-.02, -.075, -.085), (.045, -.1, -.072), (.092, -.13, .0), (.108, -.185, .068), (.105, -.25, .116), (.097, -.315, .132)], .029)
        h.leaf((.088, .022, .032), 75)

    def bob(h):
        h.cap(); h.fringe(BLUNT, w=.018); h.sides(-.112, .022, (66, 82), -.06); h.back(-.115, 12, .031, spread=1.3, sway=.25, flick=-.014)

    def long(h):
        h.cap(); h.fringe(SWEPT); h.sides(-.2, .019); h.back(-.42, 12, .034, spread=1.1, sway=.9)

    def ponytail(h):
        h.cap(); h.fringe(SWEPT, w=.018); h.sides(-.1, .013, (72,))
        o = np.array([0, .062, -.118])
        for a in range(95, 266, 13):
            h.lock([h.at(a, -28, 1.05), h.at(a, 5, 1.12), h.at(a * .5 + 90, 24, 1.15), o], .024, tip=.014, root=.7, flat=.4)
        h.m.tube([o + [0, -.004, .012], o + [0, .01, -.022]], .026, '#e0623a', n=10, w='head', tag='toon')
        for i in range(11):
            a = i / 11 * math.tau
            d = np.array([math.cos(a) * .032, math.sin(a) * .022, 0])
            h.lock([o, o + [0, .035, -.05] + d * .8, o + [0, -.03, -.1] + d * 1.3, o + [0, -.15, -.098] + d * 1.25, o + [0, -.28 - .03 * math.cos(a * 3), -.065] + d * .6], .025, flat=.6, tone=.06 * (i % 3), sway=.95)

    def twin(h):
        h.cap(); h.fringe(BLUNT, w=.018); h.sides(-.09, .013, (70,)); h.back(-.07, 10, .028, spread=0, sway=0)
        for s in (1, -1):
            h.braid([(s * .065, -.05, -.05), (s * .1, -.085, -.035), (s * .118, -.15, .0), (s * .115, -.23, .03), (s * .108, -.3, .04)], .026, tie='#f0b84a')

    def bun(h):
        h.cap(); h.fringe(PARTED, w=.016); h.sides(-.1, .011, (76,))
        for a in range(90, 271, 12):
            h.lock([h.at(a, -30, 1.05), h.at(a, 8, 1.1), h.at(a * .6 + 72, 48, 1.1), (0, .118, -.062)], .024, tip=.014, root=.7, flat=.35)
        h.bun((0, .142, -.07), .047); h.leaf((.03, .15, -.03), 20, '#e0623a')

    def spiky(h):
        h.cap()
        for i in range(44):
            th, ph = i * 137.5 % 360, 12 + 74 * ((i + .5) / 44) ** .8
            if abs((th + 180) % 360 - 180) < 62 and ph < 48:
                ph += 36
            p = h.at(th, ph, 1.02)
            d = (p - [0, 0, .01]) / np.linalg.norm(p - [0, 0, .01])
            d = d * .7 + np.array([.12, .38, .12])
            h.lock([p, p + d * .032, p + d * .062 + [0, -.002, .004]], .021 * h.r.uniform(.85, 1.15), flat=.6, tone=h.r.uniform(-.1, .1), root=.9)
        h.fringe([(-50, -56, 16), (-30, -34, 20), (-12, -8, 18), (8, 16, 21), (28, 34, 19), (48, 56, 15)], w=.017); h.back(-.07, 9, .024, spread=.4, sway=0)

    def parted(h):
        h.cap(); h.fringe(PARTED, w=.019, top=82); h.back(-.075, 11, .027, spread=.4, sway=0); h.sides(-.045, .015, (80,))

    def curly(h):
        h.cap()
        for i in range(92):
            th, ph = i * 137.5 % 360, -34 + 122 * ((i + .5) / 92) ** .85
            a = abs((th + 180) % 360 - 180)
            if a < 64 and ph < 30 - a * .1:
                continue
            p = h.at(th, ph, 1.13)
            r = h.r.uniform(.017, .024)
            n = p / np.linalg.norm(p)
            u = np.cross(n, [0, 1, .1]); u /= np.linalg.norm(u)
            v = np.cross(n, u)
            pts = [p + (u * math.cos(q) + v * math.sin(q)) * r * (1 - q / 11) + n * .004 * q for q in np.linspace(0, 6.4, 9)]
            h.m.tube(pts, np.linspace(.0125, .006, 9), mix(h.col, '#ffdca0', h.r.uniform(0, .2)), n=6, w='head', jitter=.08)

    def slick(h):
        h.cap(front=38)
        for i in range(15):
            a = -70 + 140 * i / 14
            h.lock([h.at(a, 32 - abs(a) * .28, 1.05), h.at(a * .9, 62, 1.13), h.at(a * .5 + (180 if a > 0 else -180) * .5, 74, 1.13), h.at((180 if a >= 0 else -180) - a * .55, 22, 1.11), h.at((180 if a >= 0 else -180) - a * .6, -28, 1.06)], .0225, flat=.4, root=.75, tone=.06 * (i % 2))

    def shaved(h):
        h.cap(front=38, side=-6, back=-32, k=1.014)
        for i in range(20):
            a = -44 + 88 * (i % 10) / 9
            z = .05 - .075 * (i // 10)
            p = h.at(a, 72 - 16 * (i // 10), 1.03) if i < 10 else h.at(180 - a, 66, 1.03)
            s = -1
            h.lock([p, p + [s * .03, .028, .012], p + [s * .068, .012, .02], h.at(-72 - a * .2, 24 + a * .2, 1.13)], .024, tone=h.r.uniform(-.06, .08), root=.8)

    def messy(h):
        h.cap(); h.fringe([(-54, -60, -4), (-38, -30, 7), (-20, -24, 3), (-4, 8, 9), (12, 4, 4), (26, 36, 8), (42, 40, 1), (56, 66, -6)], w=.019)
        h.sides(-.125, .018); h.back(-.18, 12, .029, spread=1.2, curl=.02, sway=.4, flick=.022)
        for i in range(9):
            p = h.at(i * 40 + 90, 62, 1.06)
            h.lock([p, p * 1.14 + [0, .016, 0], p * 1.22 + [0, -.004, -.02]], .015, tone=-.05, root=.8)
    return {'側辮': side_braid, '短鮑伯': bob, '長直髮': long, '高馬尾': ponytail, '雙辮': twin, '丸子頭': bun, '短刺髮': spiky, '中分短髮': parted, '捲髮': curly, '後梳': slick, '側剃': shaved, '微亂中長': messy}


# ---- 十名角色 ----
def outfits():
    F = dict(chest=1.1, hip=1.04)
    M = dict(tall=1.76, shoulder=1.16, bulk=1.1, waist=1.14, chest=.96, hip=.94, face=(1.04, .8))

    def keeper(p):
        p.legs('#4a3540'); p.boots('#6b3f34', 1.5, cuff='#8a5644')
        p.skirt(.34, '#a8483a', '#e9c466', under='#f0dcb8'); p.shirt('#f4e6c8', 'rolled'); p.vest('#2f7f7a', hem=.96); p.apron('#e8cf9a', .46); p.collar('#f4e6c8')
        p.m.ball((0, p.Y(1.3), .096), (.013, .016, .009), '#ffb648', n=10, m=6, w='chest')
        p.pouch(205, .9, '#6b3f34', .85)

    def climber(p):
        p.pants('#5b5560', tuck=1.24); p.boots('#5d3b32', 1.18, cuff='#8a6a50'); p.shirt('#d9dccf'); p.vest('#3f6f86', hem=.86, gap=20); p.belt(.985, '#5d3b32', off=.03); p.strap('#5d3b32')
        p.bracer('#7a5138'); p.pauldron('l', '#7a5138'); p.cape('#c6673c', .62, '#8f3f34'); p.collar('#d9dccf'); p.pouch(20, .92, '#7a5138')

    def smith(p):
        p.pants('#4c444e', 1.05, 1.32); p.boots('#40302f', 1.25, sole='#2a2024'); p.shirt('#b9583c', 'rolled', 1.08); p.apron('#6b4636', .48); p.belt(1.0, '#40302f', off=.045); p.pouch(165, .9, '#40302f', .9)

    def guard(p):
        p.pants('#3f4a5c', tuck=1.2); p.boots('#4a3b3a', 1.15, cuff='#8d97a0'); p.shirt('#44677a'); p.chestplate('#a9b4b8'); p.pauldron('l', '#a9b4b8'); p.pauldron('r', '#a9b4b8'); p.bracer('#8d97a0'); p.scarf('#2f9c95')

    def herb(p):
        p.legs('#5a4638'); p.boots('#6a4a34', 1.3, cuff='#a58a5c'); p.skirt(.52, '#6f8a4e', '#d8c47c', flare=1.5, pleats=11); p.shirt('#f0e2bc', 'puff'); p.vest('#4f6b45', hem=1.0, gap=34); p.belt(1.02, '#6a4a34', off=.024)
        p.cape('#40614f', .88); p.pouch(20, .93, '#8a6238'); p.pouch(160, .93, '#8a6238', .9); p.strap('#8a6238'); p.collar('#f0e2bc', .02)

    def scholar(p):
        p.legs('#3a3644'); p.boots('#3f3440', 1.4); p.skirt(.16, '#4b4a78', '#d0a24c', flare=1.32, pleats=6); p.shirt('#4b4a78', 'wide'); p.panel([.2, .5, .8, 1.0, 1.12, 1.2, 1.3], [80] * 7, [100] * 7, [.06, .052, .04, .03, .024, .024, .02], '#e6d6b4', n=5, flare=[1.33, 1.25, 1.1, 1.02, 1, 1, 1], w=lambda y: p.tw(max(y, .84)))
        p.belt(1.03, '#8a5a3a', off=.03); p.scarf('#c8913e'); p.pouch(155, .93, '#8a5a3a')

    def fisher(p):
        p.pants('#56717a', 1.2, 1.3); p.boots('#4a4038', 1.34, cuff='#6f6350'); p.shirt('#d8c08a', 'rolled'); p.vest('#7a4f3c', hem=.9, gap=30); p.belt(.97, '#4a4038', off=.03); p.scarf('#c04f3c'); p.pouch(15, .9, '#8a7448', 1.1)

    def lamp(p):
        p.legs('#e8d8c0'); p.boots('#c8a878', 1.6); p.skirt(.1, '#efe4cc', '#ffb648', flare=1.42, pleats=13, under='#d99a4e'); p.shirt('#efe4cc', 'wide'); p.cape('#d9783c', .5, '#f2c46a'); p.belt(1.03, '#d9783c', off=.022); p.collar('#ffcf7a', .045)
        for a in range(-60, 241, 30):
            q = p.ring(1.235, .034, 2, a, a + 1)[0]
            p.m.ball(q, (.013, .017, .01), '#ffb648', n=8, m=5, w='chest', tag='glow')
    def carrier(p):
        p.pants('#7a6548', 1.08, 1.25); p.boots('#54382e', 1.2, cuff='#8a6a50'); p.shirt('#e6d3a8', 'rolled', 1.05); p.vest('#3f7f79', hem=.9, gap=24); p.belt(.98, '#54382e', off=.03); p.strap('#8a6238'); p.scarf('#e0a04a'); p.pouch(160, .92, '#8a6238', 1.1)

    def child(p):
        p.pants('#6f5a78', .95, 1.1); p.boots('#7a4a3a', 1.45); p.shirt('#f0d9a0', 'rolled'); p.vest('#c9563c', hem=.94, gap=22); p.scarf('#2f9c95'); p.pouch(15, .9, '#8a6238', .8)
    return [
        dict(id='heling', name='禾鈴', job='酒館老闆', make=keeper, body=dict(tall=1.66, **F), hair='側辮', color='#8a3f2c', eyes=0),
        dict(id='climber', name='登環者', job='玩家起始服裝', make=climber, body=dict(M, tall=1.74, bulk=1.02, skin='#eebb92'), hair='微亂中長', color='#4a4658', eyes=1),
        dict(id='shiqiu', name='杉丘', job='鐵匠', make=smith, body=dict(M, tall=1.82, bulk=1.24, shoulder=1.24, waist=1.2, face=(1.1, .55), skin='#c98a62'), hair='側剃', color='#2f2630', eyes=3),
        dict(id='azhen', name='阿榛', job='城鎮守衛', make=guard, body=dict(M, skin='#e2a67c'), hair='短刺髮', color='#b9793c', eyes=2),
        dict(id='youan', name='柚安', job='採藥人', make=herb, body=dict(tall=1.58, **F, skin='#d99f74'), hair='捲髮', color='#5c3a2c', eyes=1),
        dict(id='shizhu', name='石朮', job='學者', make=scholar, body=dict(M, tall=1.72, bulk=.96, shoulder=1.04, face=(.98, 1.05), skin='#f4cba8'), hair='中分短髮', color='#8f8a94', eyes=2),
        dict(id='muchuan', name='木川', job='漁夫', make=fisher, body=dict(M, tall=1.7, bulk=1.14, skin='#b87850'), hair='後梳', color='#3a3236', eyes=0),
        dict(id='dengsui', name='燈穗', job='燈禮祭司', make=lamp, body=dict(tall=1.64, **F, skin='#f0c8a4'), hair='長直髮', color='#d9b98a', eyes=3),
        dict(id='zhudan', name='竹擔', job='送貨員', make=carrier, body=dict(M, tall=1.78, bulk=1.16, shoulder=1.2, face=(1.05, .7), skin='#d2946c'), hair='高馬尾', color='#54352b', eyes=2),
        dict(id='yadou', name='芽豆', job='孩子', make=child, body=dict(tall=1.16, shoulder=.84, bulk=.82, waist=1.12, chest=.9, hip=.92, face=(1.04, .55), skin='#f0bd94'), hair='短鮑伯', color='#7a4a2c', eyes=1),
    ]


# ---- 動作 ----
def clips(sk):
    F = {s: sk.pos[f'foot_{s}'] for s in 'lr'}

    def stand(t, local, root):
        for s, x in (('l', 1), ('r', -1)):
            R = sk.reach(local, root, f'leg1_{s}', f'leg2_{s}', f'foot_{s}', F[s] + [x * .012, 0, .02 * x], (x * .12, 0, 1))
            local[f'foot_{s}'] = R.T @ rot('y', x * 9)
    down = lambda a=0, f=14: {'arm1_l': (a, 0, -29), 'arm1_r': (a, 0, 29), 'arm2_l': (-f, 0, 0), 'arm2_r': (-f, 0, 0), 'grip_l': (0, 0, -18), 'grip_r': (0, 0, 18)}
    calm = {**down(2, 16), 'hips': (0, 0, 1.2), '@': (.006, -.008, 0)}
    out = [clip(sk, '待機', [
        (0, {**calm, 'head': (1, -3, 0)}),
        (1.5, {**down(4, 20), 'chest': (-1.6, 0, 0), 'neck': (1, 0, 0), 'head': (0, 5, 2), 'hips': (0, 2, 1.6), '@': (.01, -.004, 0), 'clav_l': (0, 0, 1.6), 'clav_r': (0, 0, -1.6)}),
        (3, {**down(2, 16), 'head': (2, 10, 3), 'hips': (0, 0, -1.2), '@': (-.006, -.009, 0)}),
        (4.5, {**down(4, 20), 'chest': (-1.6, -2, 0), 'neck': (1, 0, 0), 'head': (0, -6, -2), 'hips': (0, -2, -1.6), '@': (-.01, -.004, 0), 'clav_l': (0, 0, 1.6), 'clav_r': (0, 0, -1.6)}),
        (6, {**calm, 'head': (1, -3, 0)})], 6, fps=10, post=stand)]
    up = lambda w: {**down(2, 16), 'clav_r': (0, 0, -9), 'arm1_r': (-24, 0, -18), 'arm2_r': (0, 0, -112 + w), 'hand_r': (0, 0, w * .5), 'grip_r': (0, 0, 0), 'chest': (-2, -5, -2), 'head': (-2, 7, -7), 'hips': (0, 0, -1.5), '@': (-.012, -.004, 0)}
    out.append(clip(sk, '招呼', [(0, calm), (.45, up(0)), (.75, up(24)), (1.05, up(-16)), (1.35, up(24)), (1.65, up(-16)), (1.95, up(8)), (2.5, calm)], 2.5, loop=False, fps=20, post=stand))
    talk = lambda a, b, h: {**calm, 'arm1_l': (-22 - a, 0, -22), 'arm2_l': (-70 - a, 26, 0), 'hand_l': (0, 0, 14 + b), 'grip_l': (0, 0, 4), 'arm1_r': (-16 - b, 0, 24), 'arm2_r': (-62 - b, -24, 0), 'hand_r': (0, 0, -12 - a), 'grip_r': (0, 0, -6), 'head': h, 'chest': (1, h[1] * .3, 0)}
    out.append(clip(sk, '說話', [(0, talk(0, 0, (0, 0, 0))), (.5, talk(16, -6, (4, 6, 3))), (1.1, talk(2, 12, (-2, -5, -3))), (1.7, talk(20, 14, (5, 2, 0))), (2.3, talk(4, 0, (0, -6, 4))), (3, talk(0, 0, (0, 0, 0)))], 3, fps=15, post=stand))
    T = 1.04

    def gait(t, local, root):
        for s, x, ph in (('l', 1, 0), ('r', -1, .5)):
            u = (t / T + ph) % 1
            if u < .6:
                q = u / .6
                z, y, a = .25 - .5 * q, 0, np.interp(q, [0, .14, .62, 1], [-20, 0, 0, 30])
                y = .05 * max(0, (q - .62) / .38) ** 1.4
            else:
                q = (u - .6) / .4
                e = q * q * (3 - 2 * q)
                z, y, a = -.25 + .5 * e, .05 * (1 - q) + .09 * math.sin(q * math.pi), np.interp(q, [0, .45, 1], [30, 12, -20])
            R = sk.reach(local, root, f'leg1_{s}', f'leg2_{s}', f'foot_{s}', F[s] + [-x * .025, y, z], (x * .06, 0, 1))
            local[f'foot_{s}'] = R.T @ rot('x', a)
    step = lambda d, y: {'hips': (2, 6 * d, 2.2 * d), 'spine': (1, -4 * d, -1.5 * d), 'chest': (1, -8 * d, 0), 'head': (-2, 5 * d, 0), 'arm1_l': (22 * d, 0, -27), 'arm1_r': (-22 * d, 0, 27), 'arm2_l': (-20 + 9 * d, 0, 0), 'arm2_r': (-20 - 9 * d, 0, 0), 'grip_l': (0, 0, -22), 'grip_r': (0, 0, 22), '@': (.012 * d, y, 0)}
    out.append(clip(sk, '行走', [(0, step(-1, -.03)), (T / 4, {**step(0, -.002), '@': (.014, -.002, 0)}), (T / 2, step(1, -.03)), (T * .75, {**step(0, -.002), '@': (-.014, -.002, 0)}), (T, step(-1, -.03))], T, fps=24, post=gait))
    return out


def posed(sk, a, c, t):
    """依動作在 t 秒的姿勢移動頂點。"""
    from forge.anim import euler
    i = int(round(t / c['t'][-1] * (len(c['t']) - 1)))

    def mat(q):
        x, y, z, w = q
        return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    hip = sk.names[0]
    R, P = sk.solve({j: mat(q[i]) for j, q in c['rot'].items()}, c['pos'][hip][i] - sk.pos[hip])
    out, nor = np.zeros_like(a['P']), np.zeros_like(a['N'])
    for k, w in enumerate(a['W']):
        w = {w: 1.} if isinstance(w, str) else (w or {hip: 1.})
        s = sum(w.values())
        for j, v in w.items():
            out[k] += v / s * (R[j] @ (a['P'][k] - sk.pos[j]) + P[j])
            nor[k] += v / s * (R[j] @ a['N'][k])
    return {**a, 'P': out, 'N': nor / np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-6), 'W': [None] * len(a['W'])}


def figures(out, tris):
    """遠處的人影：四格走路加一格站立，含頭髮，不需要骨架。"""
    styles = list(hair_styles().items())
    g = Glb()
    for spec in outfits():
        p = Person(spec)
        p.head()
        spec['make'](p)
        p.hands()
        a = simplify(bake_ao(p.m.arrays(), strength=.4, reach=.12, rays=8, floor=False), 560, .07)
        keep = [i for i, t in enumerate(a['T']) if a['M'][i] not in ('eyes', 'mouth')]
        a['T'], a['M'] = a['T'][keep], a['M'][keep]
        name, make = next(q for q in styles if q[0] == spec['hair'])
        h = Hair(spec['color'], 3)
        make(h)
        hb = simplify(h.m.arrays(), 130, .05)
        cs = {c['name']: c for c in clips(p.sk)}
        for k, (n, t) in enumerate((('行走', 0), ('行走', .26), ('行走', .52), ('行走', .78), ('待機', 0))):
            b = posed(p.sk, a, cs[n], t)
            # 頭髮跟著頭部
            hip = p.sk.names[0]
            head = p.sk.pos['head']
            q = {**hb, 'P': hb['P'] + head + [0, HC[1] - 1.392 + (cs[n]['pos'][hip][0][1] - p.sk.pos[hip][1]), 0]}
            base = len(b['P'])
            m = {f: np.concatenate([b[f], q[f]]) for f in ('P', 'N', 'C', 'UV', 'S', 'A')}
            m['T'] = np.concatenate([b['T'], np.asarray(q['T']) + base])
            m['M'] = np.array(['toon'] * len(m['T']))
            m['W'] = [None] * len(m['P'])
            g.mesh(f'{spec["id"]}-{k}', m)
        tris[f'figure-{spec["id"]}'] = [len(a['T']) + len(hb['T'])]
    g.save(out / 'figures.glb')


def export(out):
    faces.export(out)
    tris, info = {}, []
    for spec in outfits():
        p = Person(spec)
        p.head()
        spec['make'](p)
        p.hands()
        a = bake_ao(p.m.arrays(), strength=.4, reach=.12, rays=16, floor=False)
        for i, (n, size) in enumerate(((0, 0), (5000, .02), (1200, .06))):
            if i == 2 and spec['id'] != 'heling':
                break
            b = a if i == 0 else simplify(a, n, size)
            g = Glb()
            g.skeleton(p.sk)
            g.mesh(spec['id'], b, skinned=True)
            for c in clips(p.sk):
                g.animation(c)
            g.save(out / f'person-{spec["id"]}{"" if i == 0 else f"-lod{i}"}.glb')
            tris.setdefault(spec['id'], []).append(len(b['T']))
        info.append({k: spec[k] for k in ('id', 'name', 'job', 'hair', 'color', 'eyes')})
    figures(out, tris)
    # 第一人稱身體：沒有頭，避免擋住視線
    spec = next(q for q in outfits() if q['id'] == 'climber')
    p = Person(spec)
    # 領子與披風貼近眼睛，只在別人眼中才需要
    p.collar = p.cape = lambda *a, **k: None
    spec['make'](p)
    p.hands()
    a = bake_ao(p.m.arrays(), strength=.4, reach=.12, rays=16, floor=False)
    g = Glb()
    g.skeleton(p.sk)
    g.mesh('self', a, skinned=True)
    for c in clips(p.sk):
        if c['name'] in ('待機', '行走'):
            g.animation(c)
    g.save(out / 'self.glb')
    tris['self'] = [len(a['T'])]
    sk = Skeleton([('head', None, (0, 0, 0)), ('hair', 'head', (0, .135, -.09))])
    for i, (name, make) in enumerate(hair_styles().items()):
        h = Hair('#ffffff', i + 1)
        make(h)
        a = bake_ao(h.m.arrays(), strength=.5, reach=.05, rays=12, floor=False)
        a['P'][:, 1] += HC[1] - 1.392      # 改以頭骨關節為原點
        tris[name] = []
        for q, n in enumerate((0, 1700)):
            b = a if q == 0 or len(a['T']) <= n else simplify(a, n, .012)
            g = Glb()
            g.skeleton(sk)
            g.mesh(name, b, skinned=True)
            g.save(out / f'hair-{i}{"-lod1" if q else ""}.glb')
            tris[name].append(len(b['T']))
    import json
    (out / 'people.json').write_text(json.dumps(dict(people=info, hair=list(hair_styles()), eyes=faces.EYES, mouths=faces.MOUTHS), ensure_ascii=False, indent=1) + '\n')
    return tris
