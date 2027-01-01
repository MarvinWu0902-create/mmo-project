"""鬃尾狼：琥珀草原的群居獵手。警戒時，從頸到尾的硬鬃會豎起。"""
import math

import numpy as np

from forge.anim import Skeleton, align, clip, euler
from forge.glb import Glb
from forge.mesh import Model, bake_ao, mix, rot, simplify

FUR, BACK, BELLY, DARK, MANE, AMBER = '#a9744a', '#74473a', '#ecd3a0', '#3d2b33', '#e0623a', '#ffc24a'

SK = Skeleton([
    ('hips', None, (0, .74, -.42)),
    ('tail1', 'hips', (0, .78, -.58)), ('tail2', 'tail1', (0, .74, -.78)), ('tail3', 'tail2', (0, .66, -.98)),
    ('mane_r', 'hips', (0, .84, -.4)),
    ('spine', 'hips', (0, .75, -.12)), ('chest', 'spine', (0, .74, .2)),
    ('mane_m', 'spine', (0, .86, -.05)), ('mane_f', 'chest', (0, .88, .3)),
    ('neck', 'chest', (0, .82, .42)), ('head', 'neck', (0, 1.0, .64)), ('jaw', 'head', (0, .965, .7)),
    ('ear_l', 'head', (.065, 1.09, .64)), ('ear_r', 'head', (-.065, 1.09, .64)),
    *[(n, 'chest' if 'f' == n[0] else 'hips', p) if k == 0 else (n, q, p)
      for s, x in (('l', 1), ('r', -1))
      for k, (n, q, p) in enumerate([
          (f'f1_{s}', '', (.115 * x, .66, .26)), (f'f2_{s}', f'f1_{s}', (.125 * x, .4, .2)), (f'f3_{s}', f'f2_{s}', (.12 * x, .085, .235))])],
    *[(n, 'hips' if k == 0 else q, p)
      for s, x in (('l', 1), ('r', -1))
      for k, (n, q, p) in enumerate([
          (f'b1_{s}', '', (.11 * x, .68, -.42)), (f'b2_{s}', f'b1_{s}', (.13 * x, .42, -.32)),
          (f'b3_{s}', f'b2_{s}', (.125 * x, .245, -.52)), (f'b4_{s}', f'b3_{s}', (.12 * x, .075, -.475))])],
])


def blend(z, stops):
    """沿身體長軸在關節之間過渡。"""
    zs = [q[0] for q in stops]
    i = int(np.clip(np.searchsorted(zs, z) - 1, 0, len(zs) - 2))
    t = float(np.clip((z - zs[i]) / (zs[i + 1] - zs[i]), 0, 1))
    t = t * t * (3 - 2 * t)
    a, b = stops[i][1], stops[i + 1][1]
    return {a: 1.} if a == b else {a: 1 - t, b: t}


def smooth_rows(rows, k):
    """以平滑曲線把截面加密 k 倍。"""
    q = np.array(rows, float)
    out = []
    for i in range(len(q) - 1):
        m0 = (q[i + 1] - q[max(i - 1, 0)]) / 2
        m1 = (q[min(i + 2, len(q) - 1)] - q[i]) / 2
        for t in np.arange(k) / k:
            out.append((2 * t**3 - 3 * t**2 + 1) * q[i] + (t**3 - 2 * t**2 + t) * m0 + (3 * t**2 - 2 * t**3) * q[i + 1] + (t**3 - t**2) * m1)
    return [tuple(x) for x in out] + [tuple(q[-1])]


def body_ring(cy, z, rx, ry, n=16, tilt=0., egg=0.):
    a = np.arange(n) / n * math.tau
    y = np.sin(a)
    x = np.cos(a) * (1 - egg * y)
    p = np.stack([x * rx, y * ry, np.zeros(n)], 1) @ rot('x', tilt).T
    return p + [0, cy, z]


def build():
    m = Model(7)
    # 身體：(中心高, z, 半寬, 半高, 傾斜)
    secs = [(.785, -.655, .03, .04, 0), (.77, -.62, .095, .11, 0), (.745, -.5, .148, .165, 0), (.735, -.34, .148, .155, 0), (.74, -.16, .13, .138, 0),
            (.71, .02, .158, .18, 0), (.68, .17, .182, .225, 0), (.69, .31, .184, .228, 10), (.765, .42, .158, .205, 30), (.865, .505, .128, .165, 42), (.95, .575, .108, .125, 40), (1.0, .64, .085, .09, 20)]
    secs = smooth_rows(secs, 2)
    stops = [(-.55, 'hips'), (-.3, 'hips'), (-.1, 'spine'), (.02, 'spine'), (.22, 'chest'), (.36, 'chest'), (.52, 'neck'), (.6, 'neck'), (.68, 'head')]
    n = 16
    rings = [body_ring(c, z, rx, ry, n, t, .12) for c, z, rx, ry, t in secs]
    cols = []
    for i in range(len(secs)):
        for j in range(n):
            y = math.sin(j / n * math.tau)
            cols.append(mix(FUR, BACK, min(1, max(0, (y - .25) * 1.5))) if y > -.35 else mix(FUR, BELLY, min(1, (-y - .35) * 2.6)))
    v = np.concatenate(rings)
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(secs) - 1) for j in range(n)]
    f += [tuple(range(n))[::-1], tuple(range((len(secs) - 1) * n, len(secs) * n))]
    m.add(v, f, np.array(cols), smooth=True, w=[blend(s[1], stops) for s in secs for _ in range(n)], jitter=0)
    # 頭：額、吻、下顎
    head = [(1.01, .57, .08, .09), (1.028, .625, .11, .108), (1.03, .69, .115, .106), (1.012, .745, .094, .087), (.992, .795, .066, .064), (.98, .86, .054, .05), (.974, .912, .046, .042), (.972, .94, .026, .026)]
    rr = [body_ring(c, z, rx, ry, 14, 0, .1) for c, z, rx, ry in head]
    hc = np.array([mix(FUR, BACK, max(0, min(1, (math.sin(j / 14 * math.tau) - .2) * 1.3))) if math.sin(j / 14 * math.tau) > -.15 else mix(BELLY, FUR, .15)
                   for _ in head for j in range(14)])
    v = np.concatenate(rr)
    m.add(v, [(i * 14 + j, i * 14 + (j + 1) % 14, (i + 1) * 14 + (j + 1) % 14, (i + 1) * 14 + j) for i in range(7) for j in range(14)] + [tuple(range(98, 112))], hc, smooth=True, w='head', jitter=0)
    m.loft([body_ring(c, z, rx, ry, 10) for c, z, rx, ry in ((.945, .69, .06, .034), (.934, .76, .054, .03), (.93, .84, .041, .021), (.933, .9, .031, .015))], BELLY, w='jaw')
    m.ball((0, .996, .936), (.026, .02, .019), DARK, n=10, m=6, w='head', jitter=0)
    for s in (1, -1):
        m.tube([(s * .034, .966, .917), (s * .05, .95, .85), (s * .064, .955, .79)], [.003, .0042, .002], DARK, n=5, w='head', jitter=0)
        # 臉側蓬毛
        for k, (a, L) in enumerate(((-52, .15), (-25, .17), (4, .15))):
            d = rot('z', s * a) @ np.array([s * .78, 0, 0]) + [0, 0, -.62]
            o = np.array([s * .082, .985 + k * .022, .665])
            m.tube([o, o + d * L * .5, o + d * L], [.036, .028, .002], BELLY if k < 2 else FUR, n=5, flat=.5, w='head')
        # 眼：琥珀色，上緣深色
        R = rot('y', s * 48) @ rot('z', s * 14)
        m.ball((s * .076, 1.04, .751), (.0225, .0175, .01), DARK, n=10, m=6, R=R, w='head', jitter=0)
        m.ball((s * .0785, 1.0395, .7555), (.016, .0132, .008), AMBER, n=10, m=6, R=R, w='head', tag='glow', jitter=0)
        m.ball((s * .0825, 1.0395, .762), (.005, .0098, .004), DARK, n=8, m=5, R=R, w='head', jitter=0)
        m.tube([(s * .045, 1.05, .792), (s * .075, 1.07, .765), (s * .104, 1.068, .715)], [.004, .0105, .003], BACK, n=6, w='head', jitter=0)
        # 耳
        ew = f'ear_{"l" if s > 0 else "r"}'
        b = np.array([s * .066, 1.085, .645])
        R = rot('z', -s * 16) @ rot('x', -10) @ rot('y', s * 25)
        for col, k, dz in ((BACK, 1, 0), ('#d99a78', .66, .0135)):
            q = np.array([(-.046, -.02, 0), (.046, -.02, 0), (.03, .07, 0), (0, .155, -.01), (-.032, .066, 0)]) * [k, k, 1]
            q = np.concatenate([q + [0, .012 * (1 - k) * 3, dz], q * [.9, .96, 1] + [0, .012 * (1 - k) * 3, dz - .024 * k]]) @ R.T + b
            m.add(q, [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)], col, bevel=.004, w=ew)
    # 頸與胸的蓬毛：一層層貼著身體往後下方長
    for row, (yc, zc, rx, ry, tilt, L, bone) in enumerate([
            (.70, .33, .172, .215, 12, .15, {'chest': 1.}), (.755, .41, .158, .2, 28, .16, {'chest': .8, 'neck': .2}), (.82, .47, .14, .178, 38, .16, {'chest': .5, 'neck': .5}),
            (.885, .525, .122, .15, 42, .15, {'chest': .2, 'neck': .8}), (.945, .57, .106, .122, 40, .13, {'neck': 1.})]):
        T = rot('x', tilt)
        for j in range(15):
            a = math.radians(-218 + j * 256 / 14 + (9 if row % 2 else 0))
            c, q = math.cos(a), math.sin(a)
            nrm = T @ np.array([c, q, 0])
            o = T @ np.array([c * rx, q * ry, 0]) * .9 + [0, yc, zc]
            down = T @ np.array([0, 0, -1.]) * .75 + np.array([0, -.55, 0]) + nrm * .3
            down /= np.linalg.norm(down)
            le = L * m.r.uniform(.85, 1.2)
            col = mix(BELLY, FUR, min(1, max(0, (q + .55) * 1.1)))
            m.tube([o, o + down * le * .45 + nrm * .018, o + down * le], [.042, .036, .002], np.array([mix(col, BACK, .22), rgbv(col), mix(col, '#fff0cc', .25)]), n=5, flat=.5, w=bone, hint=nrm)
    for s_ in (1, -1):    # 肘後與大腿後的毛
        for bone, pts in ((f'f1_{"l" if s_ > 0 else "r"}', ((.118, .5, .15), (.122, .44, .15))), (f'b1_{"l" if s_ > 0 else "r"}', ((.125, .6, -.53), (.13, .53, -.5), (.13, .47, -.45)))):
            for x_, y_, z_ in pts:
                o = np.array([s_ * x_, y_, z_ + .03])
                m.tube([o, o + [0, -.03, -.05], o + [0, -.08, -.1]], [.032, .025, .001], mix(FUR, BACK, .2), n=5, flat=.5, w=bone, hint=(1, 0, 0))
    # 腿
    for s, x in (('l', 1), ('r', -1)):
        p = {k: SK.pos[f'{k}_{s}'] for k in ('f1', 'f2', 'f3', 'b1', 'b2', 'b3', 'b4')}

        def limb(names, pts, rads, color, flat=1.):
            """names：每個路徑點的權重。"""
            m.tube(pts, rads, color, n=10, flat=flat, w=names, hint=(0, 0, 1), smooth=True)
        J = lambda a, b=None, t=.5: {a: 1.} if b is None else {a: 1 - t, b: t}
        n_ = lambda k: f'{k}_{s}'
        limb([J('chest', n_('f1'), .5), J(n_('f1')), J(n_('f1')), J(n_('f1'), n_('f2')), J(n_('f2')), J(n_('f2')), J(n_('f2'), n_('f3'))],
             [p['f1'] + [0, .07, 0], p['f1'] + [x * .012, -.02, .0], (p['f1'] + p['f2']) / 2, p['f2'], (p['f2'] * .6 + p['f3'] * .4), (p['f2'] * .2 + p['f3'] * .8), p['f3']],
             [.07, .1, .082, .056, .045, .037, .039], FUR)
        limb([J('hips', n_('b1'), .5), J(n_('b1')), J(n_('b1')), J(n_('b1'), n_('b2')), J(n_('b2')), J(n_('b2'), n_('b3')), J(n_('b3')), J(n_('b3'), n_('b4'))],
             [p['b1'] + [0, .07, 0], p['b1'] + [x * .016, -.03, .0], (p['b1'] + p['b2']) / 2 + [0, 0, .01], p['b2'] + [0, 0, .005], (p['b2'] + p['b3']) / 2, p['b3'], (p['b3'] + p['b4']) / 2, p['b4']],
             [.085, .125, .112, .072, .05, .035, .032, .037], FUR)
        for foot, src in (('f3', p['f3']), ('b4', p['b4'])):
            w = n_(foot)
            m.loft([body_ring(y, 0, 1, 1, 4) * 0 for y in ()] or [np.stack([np.cos(t) * rx + src[0], np.full(12, y), -np.sin(t) * rz + src[2] + dz], 1)
                    for t in [np.arange(12) / 12 * math.tau] for y, rx, rz, dz in ((.002, .044, .062, .026), (.022, .052, .07, .028), (.052, .046, .058, .02), (.088, .035, .037, .0))], mix(FUR, DARK, .55), w=w)
            for k in (-1, 0, 1):
                m.ball((src[0] + k * .028, .026, src[2] + .082 - abs(k) * .012), (.0175, .022, .028), mix(FUR, DARK, .6), n=8, m=5, w=w)
                c = np.array([src[0] + k * .028, .018, src[2] + .104 - abs(k) * .012])
                m.tube([c, c + [0, .002, .014], c + [0, -.012, .026]], [.0075, .006, .0008], DARK, n=5, w=w)
    # 尾
    pts = [(0, .775, -.6), (0, .77, -.7), (0, .735, -.82), (0, .68, -.96), (0, .63, -1.08), (0, .605, -1.18)]
    m.tube(pts, [.05, .078, .102, .096, .062, .004], FUR, n=10, w=[{'hips': .5, 'tail1': .5}, 'tail1' and {'tail1': 1.}, {'tail1': .5, 'tail2': .5}, {'tail2': .5, 'tail3': .5}, {'tail3': 1.}, {'tail3': 1.}])

    # 鬃：三排硬毛，由頸至尾，掛在可豎起的關節上
    line = [(1.095, .57), (1.02, .45), (.945, .33), (.9, .17), (.885, 0), (.872, -.16), (.882, -.34), (.885, -.5), (.84, -.64), (.81, -.78), (.755, -.93), (.69, -1.06)]
    L = [.25, .3, .3, .26, .21, .19, .19, .2, .24, .28, .28, .24]
    for i in range(44):
        u = i / 43 * 11
        y, z, ln = (float(np.interp(u, range(12), q)) for q in ([q[0] for q in line], [q[1] for q in line], L))
        near = [('neck', .56), ('mane_f', .3), ('mane_m', -.02), ('mane_r', -.38), ('tail1', -.66), ('tail2', -.84), ('tail3', -1.0)]
        ws = {k: max(0, 1 - abs(z - q) / .26) ** 1.5 for k, q in near}
        bone = {k: x for k, x in ws.items() if x > .02} or {'tail3': 1.}
        _ = 'neck' if z > .46 else 'mane_f' if z > .12 else 'mane_m' if z > -.22 else 'mane_r' if z > -.56 else 'tail1' if z > -.74 else 'tail2' if z > -.9 else 'tail3'
        for side in ((0,) if i % 2 else (-1, 1)):
            o = np.array([side * .036, y - .02 - abs(side) * .012, z])
            le = ln * m.r.uniform(.84, 1.14) * (.86 if side else 1)
            d = np.array([side * .25 + m.r.uniform(-.08, .08), .52, -.95])
            d /= np.linalg.norm(d)
            tip = mix(MANE, AMBER, .45)
            pts = [o, o + d * le * .38 + [0, .022, 0], o + d * le * .74 + [0, .02, 0], o + d * le]
            m.tube(pts, [.03, .034, .021, .001], np.array([mix(BACK, DARK, .3), mix(BACK, MANE, .55), rgbv(MANE), tip]), n=5, flat=.55, w=bone, hint=(1, 0, 0))
    return m


def rgbv(c):
    return mix(c, c, 0)


def plant(local, root, s, kind, foot, tip=0.):
    """腳掌定位。前腳兩段，後腳以跗關節為目標，再由掌骨連到腳掌。"""
    foot = np.asarray(foot, float)
    if kind == 'f':
        SK.reach(local, root, f'f1_{s}', f'f2_{s}', f'f3_{s}', foot, (0, 0, -1))
        up, low, end = f'f1_{s}', f'f2_{s}', f'f3_{s}'
        R, _ = SK.solve(local, root)
        local[end] = R[low].T @ rot('x', tip)
    else:
        rest = SK.pos[f'b3_{s}'] - SK.pos[f'b4_{s}']
        hock = foot + rot('x', tip * .8) @ rest
        SK.reach(local, root, f'b1_{s}', f'b2_{s}', f'b3_{s}', hock, (0, 0, 1))
        R, P = SK.solve(local, root)
        G = align(-rest, foot - P[f'b3_{s}'])
        local[f'b3_{s}'] = R[f'b2_{s}'].T @ G
        local[f'b4_{s}'] = G.T @ rot('x', tip)


def feet(offsets):
    """offsets(t) 回傳四腳相對於站姿的 (x, y, z, 掌角)。"""
    def post(t, local, root):
        for s in 'lr':
            for k in 'fb':
                o = offsets(t).get(k + s, (0, 0, 0, 0))
                plant(local, root, s, k, SK.pos[('f3_' if k == 'f' else 'b4_') + s] + o[:3], o[3])
    return post


def stride(T, step, lift, phase, duty):
    def f(t):
        out = {}
        for k, ph in phase.items():
            u = (t / T + ph) % 1
            if u < duty:
                out[k] = (0, 0, step * (.5 - u / duty), 0)
            else:
                q = (u - duty) / (1 - duty)
                e = q * q * (3 - 2 * q)
                out[k] = (0, math.sin(q * math.pi) * lift, step * (e - .5), 42 * math.sin(q * math.pi) * (1 - q))
        return out
    return f


def mane(a):
    return {'mane_f': (a, 0, 0), 'mane_m': (a * .9, 0, 0), 'mane_r': (a * .8, 0, 0)}


def clips():
    still = feet(lambda t: {})
    out = [clip(SK, '待機', [
        (0, {'chest': (0, 0, 0), 'tail1': (4, -7, 0), 'tail2': (0, -9, 0), **mane(0)}),
        (1, {'chest': (-1.2, 0, 0), 'neck': (2, 4, 0), 'head': (-1, 6, 2), 'ear_r': (0, 0, 14), 'tail1': (2, 2, 0), '@': (0, -.006, 0), **mane(2)}),
        (2, {'neck': (3, 14, 0), 'head': (0, 13, 3), 'tail1': (4, 8, 0), 'tail2': (0, 10, 0), **mane(0)}),
        (3, {'chest': (-1.2, 0, 0), 'neck': (1, 3, 0), 'head': (-2, -6, -2), 'ear_l': (0, 0, -14), 'tail1': (2, 0, 0), '@': (0, -.006, 0), **mane(2)}),
        (4, {'chest': (0, 0, 0), 'tail1': (4, -7, 0), 'tail2': (0, -9, 0), **mane(0)})], 4, post=still)]
    low = {'hips': (8, 0, 0), 'chest': (4, 0, 0), 'neck': (24, 0, 0), 'head': (-30, 0, 0), 'jaw': (11, 0, 0), 'ear_l': (-38, 0, 0), 'ear_r': (-38, 0, 0), 'tail1': (22, 0, 0), 'tail2': (14, 0, 0), '@': (0, -.1, -.03)}
    wide = lambda t: {'fl': (.05, 0, .06, 0), 'fr': (-.05, 0, .02, 0), 'bl': (.03, 0, -.06, 0), 'br': (-.03, 0, .03, 0)}
    a, b = {**low, **mane(50)}, {**low, **mane(56), 'chest': (6, 0, 0), 'head': (-28, 4, 3), 'jaw': (18, 0, 0), 'tail1': (24, 10, 0), '@': (0, -.115, -.035)}
    out.append(clip(SK, '警戒', [(0, a), (.7, b), (1.4, {**a, 'tail1': (22, -10, 0), 'head': (-30, -5, -2)}), (2.1, {**b, 'tail1': (24, 0, 0)}), (2.8, a)], 2.8, post=feet(wide)))
    T = .96
    out.append(clip(SK, '行走', [
        (0, {'hips': (0, 4, 3), 'chest': (0, -5, -3), 'neck': (4, 0, 0), 'head': (-2, 1, 0), 'tail1': (4, -8, 0), 'tail2': (0, -8, 0), '@': (0, -.014, 0)}),
        (T / 4, {'neck': (7, 0, 0), 'head': (-4, 0, 0), 'tail1': (2, 0, 0), '@': (0, .006, 0), **mane(5)}),
        (T / 2, {'hips': (0, -4, -3), 'chest': (0, 5, 3), 'neck': (4, 0, 0), 'head': (-2, -1, 0), 'tail1': (4, 8, 0), 'tail2': (0, 8, 0), '@': (0, -.014, 0)}),
        (T * .75, {'neck': (7, 0, 0), 'head': (-4, 0, 0), 'tail1': (2, 0, 0), '@': (0, .006, 0), **mane(5)}),
        (T, {'hips': (0, 4, 3), 'chest': (0, -5, -3), 'neck': (4, 0, 0), 'head': (-2, 1, 0), 'tail1': (4, -8, 0), 'tail2': (0, -8, 0), '@': (0, -.014, 0)})],
        T, fps=20, post=feet(stride(T, .4, .1, dict(bl=0, fl=.25, br=.5, fr=.75), .64))))

    # 撲擊：預告 0.55 秒，騰空，落地，再退回原位
    def leap(t):
        air = float(np.clip((t - .62) / .42, 0, 1))
        y = math.sin(air * math.pi) * .34
        z = np.interp(t, [0, .25, .6, .7, 1.04, 1.5, 1.7, 2.1, 2.4], [0, -.05, -.1, .05, .72, .74, .6, .08, 0])
        return y, float(z), air

    def jump(t, local, root):
        y, z, air = leap(t)
        root = root + [0, y, z]
        back = np.interp(t, [0, 1.5, 1.7, 1.9, 2.1, 2.4], [0, 0, .06, .02, .06, 0])
        for s, x in (('l', 1), ('r', -1)):
            r = math.sin(air * math.pi)
            plant(local, root, s, 'f', SK.pos[f'f3_{s}'] + [x * .03, y * 1.0 + .16 * r + back * (x > 0), z + .26 * r + (.1 if t < .6 and t > .2 else 0) * 0], -38 * r)
            plant(local, root, s, 'b', SK.pos[f'b4_{s}'] + [x * .02, y * .9 + back * (x < 0), z - .3 * r], 55 * r)
        return root
    w = {**low, **mane(58), '@': (0, -.17, -.07), 'hips': (12, 0, 0), 'jaw': (6, 0, 0)}
    air = {'hips': (-16, 0, 0), 'chest': (-6, 0, 0), 'neck': (-4, 0, 0), 'head': (4, 0, 0), 'jaw': (34, 0, 0), 'ear_l': (-45, 0, 0), 'ear_r': (-45, 0, 0), 'tail1': (-22, 0, 0), 'tail2': (-14, 0, 0), **mane(24)}
    land = {'hips': (11, 0, 0), 'chest': (8, 0, 0), 'neck': (18, 0, 0), 'head': (-12, 0, 0), 'jaw': (2, 0, 0), 'tail1': (34, 0, 0), '@': (0, -.15, 0), **mane(44)}
    rest = {**mane(20)}
    out.append(clip(SK, '撲擊', [(0, rest), (.3, w), (.58, {**w, '@': (0, -.185, -.09)}), (.84, air), (1.08, land), (1.42, {**low, **mane(44)}), (2.0, {**mane(30), 'neck': (10, 0, 0), 'head': (-10, 0, 0)}), (2.4, rest)], 2.4, loop=False, fps=24, post=jump))
    # ---- 戰鬥用的分段動作：位移由規則核心控制，動作只負責姿勢 ----
    T = .5
    run = stride(T, .92, .2, dict(bl=0, br=.14, fl=.5, fr=.64), .36)
    a_, b_ = {'hips': (-9, 0, 0), 'chest': (7, 0, 0), 'neck': (16, 0, 0), 'head': (-16, 0, 0), 'tail1': (-4, 0, 0), '@': (0, -.05, 0), **mane(8)}, {'hips': (11, 0, 0), 'chest': (-9, 0, 0), 'neck': (8, 0, 0), 'head': (-8, 0, 0), 'tail1': (12, 0, 0), '@': (0, .035, 0), **mane(16)}
    out.append(clip(SK, '奔跑', [(0, a_), (T / 2, b_), (T, a_)], T, fps=24, post=feet(run)))

    def side(t):
        o = stride(.8, .34, .08, dict(bl=0, fl=.5, br=.5, fr=0), .6)(t)
        return {k: (v[2] * .8, v[1] - .0, 0, 0) for k, v in o.items()}
    c_ = {**low, **mane(38), '@': (0, -.065, 0), 'neck': (14, 0, 0), 'head': (-18, 0, 0), 'jaw': (5, 0, 0)}
    out.append(clip(SK, '橫移', [(0, c_), (.2, {**c_, '@': (.02, -.05, 0), 'tail1': (22, 12, 0)}), (.4, c_), (.6, {**c_, '@': (.02, -.05, 0), 'tail1': (22, -12, 0)}), (.8, c_)], .8, fps=20, post=feet(side)))
    w2 = {**w, '@': (0, -.2, -.14), 'jaw': (14, 0, 0), **mane(62)}
    out.append(clip(SK, '撲擊預備', [(0, {**c_}), (.2, w), (.48, w2), (.58, {**w2, '@': (0, -.21, -.16)})], .58, loop=False, fps=24, post=feet(wide)))

    def float_(t):
        r = math.sin(min(1, t / .42 + .12) * math.pi * .9)
        return {'fl': (.03, .2 * r, .3 * r + .05, -42 * r), 'fr': (-.03, .15 * r, .34 * r + .05, -42 * r), 'bl': (.02, .05 * r, -.34 * r, 58 * r), 'br': (-.02, .09 * r, -.28 * r, 58 * r)}
    out.append(clip(SK, '騰空', [(0, {**air, '@': (0, -.04, 0)}), (.2, {**air, 'jaw': (40, 0, 0), 'hips': (-8, 0, 0)}), (.42, {**air, 'hips': (6, 0, 0), 'chest': (4, 0, 0)})], .42, loop=False, fps=24, post=feet(float_)))
    out.append(clip(SK, '落地', [(0, {**land, '@': (0, -.2, .04)}), (.25, land), (.75, c_)], .75, loop=False, fps=20, post=feet(wide)))
    bite0 = {**low, **mane(54), 'neck': (-6, 0, 0), 'head': (-20, 0, 0), 'jaw': (34, 0, 0), '@': (0, -.1, -.16), 'hips': (4, 0, 0)}
    bite1 = {**low, **mane(40), 'neck': (30, 0, 0), 'head': (-34, 0, 0), 'jaw': (2, 0, 0), '@': (0, -.06, .2), 'chest': (-4, 0, 0)}
    out.append(clip(SK, '咬擊', [(0, c_), (.22, bite0), (.4, {**bite0, '@': (0, -.11, -.19), 'jaw': (40, 0, 0)}), (.48, bite1), (.66, {**bite1, 'head': (-30, 12, 8)}), (1.02, c_)], 1.02, loop=False, fps=24, post=feet(wide)))
    ouch = {**mane(20), 'chest': (-5, 9, 5), 'neck': (-10, 24, 0), 'head': (-4, 18, 14), 'jaw': (24, 0, 0), 'hips': (3, -8, -4), 'ear_l': (-45, 0, 0), 'ear_r': (-45, 0, 0), 'tail1': (28, 0, 0), '@': (-.04, -.07, -.1)}
    out.append(clip(SK, '受擊', [(0, c_), (.07, ouch), (.2, {**ouch, 'head': (4, 8, 6)}), (.4, c_)], .4, loop=False, fps=30, post=feet(wide)))
    d0 = {**mane(4), 'hips': (-6, 0, 0), 'chest': (16, 0, 6), 'neck': (30, -10, 8), 'head': (16, -8, 16), 'jaw': (22, 0, 0), 'ear_l': (-30, 0, -20), 'ear_r': (-30, 0, 20), 'tail1': (34, 0, 0), 'tail2': (20, 0, 0), '@': (.03, -.2, -.05)}
    d1 = {**d0, 'chest': (16, 0, -6), 'neck': (32, 10, -8), 'head': (18, 8, -16), '@': (-.03, -.21, -.05)}
    out.append(clip(SK, '破綻', [(0, d0), (.45, d1), (.9, d0)], .9, fps=16, post=feet(lambda t: {'fl': (.09, 0, .12, 0), 'fr': (-.09, 0, .08, 0), 'bl': (.05, 0, -.03, 0), 'br': (-.05, 0, .02, 0)})))
    out.append(clip(SK, '倒下', [(0, ouch), (.22, {**d0, '@': (0, -.28, 0)}), (.5, {**d0, 'hips': (0, 0, 26), 'neck': (40, 0, 20), 'head': (10, 0, 20), '@': (.08, -.46, 0)})], .5, loop=False, fps=20, post=feet(wide)))
    # ---- 野外的日常 ----
    up = {'hips': (4, 0, 0), 'chest': (-8, 0, 0), 'neck': (-34, 0, 0), 'head': (-26, 0, 0), 'ear_l': (-30, 0, 0), 'ear_r': (-30, 0, 0), 'tail1': (18, 0, 0), **mane(26)}
    out.append(clip(SK, '長嗥', [(0, {**mane(0)}), (.5, {**up, 'neck': (-10, 0, 0), 'head': (-6, 0, 0)}), (.95, {**up, 'jaw': (20, 0, 0)}), (1.5, {**up, 'jaw': (26, 0, 0), 'neck': (-38, 3, 0)}), (2.1, {**up, 'jaw': (14, 0, 0), 'neck': (-36, -3, 0)}), (2.6, {**mane(0)})], 2.6, loop=False, fps=20, post=still))
    rest_ = {'hips': (3, 0, 0), 'chest': (-3, 0, 0), 'neck': (8, 10, 0), 'head': (4, 8, 6), 'tail1': (30, 24, 0), 'tail2': (10, 30, 0), '@': (0, -.44, 0), **mane(2)}
    tuck = feet(lambda t: {'fl': (.02, 0, .22, 0), 'fr': (-.02, 0, .16, 0), 'bl': (.07, 0, .2, 0), 'br': (-.07, 0, .24, 0)})
    out.append(clip(SK, '伏臥', [(0, rest_), (1.6, {**rest_, '@': (0, -.43, 0), 'neck': (6, 12, 0), 'ear_r': (0, 0, 16)}), (3.2, {**rest_, 'neck': (10, 4, 0), 'head': (6, 4, 4), 'tail2': (10, 20, 0)}), (4.8, rest_)], 4.8, fps=12, post=tuck))
    return out


def export(out):
    a = bake_ao(build().arrays(), strength=.45, reach=.22, floor=False)
    tris = []
    for i, (ratio, size) in enumerate(((1, 0), (.42, .03), (.11, .07))):
        b = a if i == 0 else simplify(a, int(len(a['T']) * ratio), size)
        g = Glb()
        g.skeleton(SK)
        g.mesh('wolf', b, skinned=True)
        for c in clips():
            g.animation(c)
        g.save(out / f'wolf{"" if i == 0 else f"-lod{i}"}.glb')
        tris.append(len(b['T']))
    return tris
