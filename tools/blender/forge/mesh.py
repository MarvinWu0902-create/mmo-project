"""建模核心：累積零件、倒角、平滑、陰影烘焙與多層簡化。"""
import contextlib
import math
import random

import bpy  # 必須先於 bmesh 載入
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree


def rgb(c):
    """#rrggbb 轉成線性 RGB。"""
    if not isinstance(c, str):
        return np.asarray(c, float)
    s = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)


def mix(a, b, t):
    return rgb(a) * (1 - t) + rgb(b) * t


def rot(axis, deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array({
        'x': [[1, 0, 0], [0, c, -s], [0, s, c]],
        'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]],
        'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]],
    }[axis], float)


def frame(d, hint=(0, 1, 0)):
    """以方向 d 建立互相垂直的兩軸。"""
    d = np.asarray(d, float)
    d = d / np.linalg.norm(d)
    h = np.asarray(hint, float)
    if abs(d @ h) / np.linalg.norm(h) > .97:
        h = np.array([0, 0, 1.]) if abs(d[2]) < .9 else np.array([1., 0, 0])
    u = np.cross(h, d)
    u /= np.linalg.norm(u)
    return u, np.cross(d, u), d


class Model:
    def __init__(self, seed=1):
        self.r = random.Random(seed)
        self.P, self.N, self.C, self.T, self.UV, self.W, self.M = [], [], [], [], [], [], []
        self.tag = 'toon'
        self.tf = [(np.eye(3), np.zeros(3), 0.)]
        self.sway = None     # 函式 f(世界座標) 回傳 0–1，越大越會隨風擺動
        self.A = []
        self.solids, self.spots = [], []
        self.size = []   # 每個頂點所屬零件的大小，遠景時用來捨去小零件
        self.n = 0

    def add(self, v, f, color, bevel=0., smooth=False, tag=None, w=None, uv=None, jitter=.035, grad=.0):
        """加入一個零件。bevel>0 倒角；smooth 平滑；兩者皆無則為平面著色。

        w：每頂點的 {關節: 權重}，或單一關節名稱。grad：由下往上提亮的幅度。
        """
        tag = tag or self.tag
        v = np.asarray(v, float)
        R0, t0, _ = self.tf[-1]
        v = v @ R0.T + t0
        bm = bmesh.new()
        layer = bm.verts.layers.int.new('i')
        bv = []
        for i, p in enumerate(v):
            b = bm.verts.new(p)
            b[layer] = i
            bv.append(b)
        for face in f:
            try:
                bm.faces.new([bv[i] for i in face])
            except ValueError:
                pass
        if uv is None:
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        flat = set()
        if bevel > 0:
            bm.normal_update()
            edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .45]
            keep = set(bm.faces)
            res = bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1, profile=.5,
                                  affect='EDGES', clamp_overlap=True)
            new = set(res['faces'])
            flat = {x for x in bm.faces if x not in new and x in keep} or (set(bm.faces) - new)
        bm.normal_update()
        bm.verts.ensure_lookup_table()
        base = rgb(color) if np.ndim(rgb(color)) == 1 else None
        per = None if base is not None else rgb(color)
        shade = 1 + self.r.uniform(-jitter, jitter)
        lo, hi = v[:, 1].min(), v[:, 1].max()
        ext = float(np.linalg.norm(v.max(0) - v.min(0)))

        def emit(bvert, normal):
            i = bvert[layer]
            i = i if 0 <= i < len(v) else 0
            c = (base if per is None else per[i]) * shade
            if grad:
                c = c * (1 - grad + 2 * grad * ((bvert.co.y - lo) / max(hi - lo, 1e-6)))
            self.P.append(tuple(bvert.co))
            self.N.append(tuple(normal))
            self.C.append(np.clip(c, 0, 1))
            self.A.append(0. if self.sway is None else float(np.clip(self.sway(np.array(bvert.co)), 0, 1)))
            self.UV.append((0, 0) if uv is None else uv[i])
            self.W.append(w if isinstance(w, (str, dict)) or w is None else w[i])
            self.size.append(ext)
            self.n += 1
            return self.n - 1

        if bevel > 0 or smooth or uv is not None:
            idx = {}
            for b in bm.verts:
                if not b.link_faces:
                    continue
                fs = [x for x in b.link_faces if x in flat] if flat else []
                fs = fs or b.link_faces
                nn = Vector()
                for x in fs:
                    nn += x.normal * max(x.calc_area(), 1e-12)
                idx[b] = emit(b, nn.normalized() if nn.length > 0 else Vector((0, 1, 0)))
            for face in bm.faces:
                vs = [idx[b] for b in face.verts]
                for k in range(1, len(vs) - 1):
                    self.T.append((vs[0], vs[k], vs[k + 1]))
                    self.M.append(tag)
        else:
            for face in bm.faces:
                vs = [emit(b, face.normal) for b in face.verts]
                for k in range(1, len(vs) - 1):
                    self.T.append((vs[0], vs[k], vs[k + 1]))
                    self.M.append(tag)
        bm.free()
        return self

    # ---- 擺放：with m.at(位置, 角度) 之內的一切都跟著移動 ----
    @contextlib.contextmanager
    def at(self, pos, yaw=0.):
        R0, t0, y0 = self.tf[-1]
        self.tf.append((R0 @ rot('y', yaw), R0 @ np.asarray(pos, float) + t0, y0 + yaw))
        try:
            yield self
        finally:
            self.tf.pop()

    def solid(self, c, s, yaw=0.):
        """碰撞方塊：c 中心、s 尺寸。"""
        R0, t0, y0 = self.tf[-1]
        p = R0 @ np.asarray(c, float) + t0
        self.solids.append([round(float(x), 3) for x in (*p, *(np.asarray(s) / 2), (y0 + yaw) % 360)])

    def spot(self, kind, pos, yaw=0., **k):
        """有意義的位置：門、座位、燈、可互動物。"""
        R0, t0, y0 = self.tf[-1]
        p = R0 @ np.asarray(pos, float) + t0
        self.spots.append(dict(kind=kind, pos=[round(float(x), 3) for x in p], yaw=round((y0 + yaw) % 360, 1), **k))

    # ---- 基本形 ----
    def box(self, c, s, color, R=None, bevel=.012, taper=1., wob=0., **k):
        """c 中心、s 尺寸、R 旋轉矩陣、taper 頂面縮放、wob 角點隨機偏移。"""
        x, y, z = np.asarray(s, float) / 2
        v = np.array([[sx * x * (taper if sy > 0 else 1), sy * y, sz * z * (taper if sy > 0 else 1)]
                      for sy in (-1, 1) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        if wob:
            v += np.array([[self.r.uniform(-wob, wob) for _ in range(3)] for _ in range(8)])
        if R is not None:
            v = v @ np.asarray(R).T
        f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        return self.add(v + np.asarray(c, float), f, color, bevel=bevel, **k)

    def beam(self, a, b, wide, d, color, roll=0, bevel=.014, **k):
        """從 a 到 b 的方木。"""
        a, b = np.asarray(a, float), np.asarray(b, float)
        u, t, q = frame(b - a)
        R = np.stack([u, q, t], 1) @ rot('y', roll)
        return self.box((a + b) / 2, (wide, np.linalg.norm(b - a), d), color, R=R, bevel=bevel, **k)

    def loft(self, rings, color, close=(True, True), smooth=True, w=None, **k):
        """串接多個點數相同的環。w 為每環的權重。"""
        n = len(rings[0])
        v = np.concatenate([np.asarray(q, float) for q in rings])
        f = []
        for i in range(len(rings) - 1):
            for j in range(n):
                a, b = i * n + j, i * n + (j + 1) % n
                f.append((a, b, b + n, a + n))
        if close[0]:
            f.append(tuple(range(n))[::-1])
        if close[1]:
            f.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
        if w is not None and not isinstance(w, (str, dict)):
            w = [x for x in w for _ in range(n)]
        col = rgb(color) if np.ndim(rgb(color)) == 1 else np.repeat(rgb(color), n, 0)
        return self.add(v, f, col, smooth=smooth, w=w, **k)

    def tube(self, pts, rad, color, n=8, flat=1., twist=0, hint=(0, 1, 0), **k):
        """沿路徑的管狀物；rad 可為每點半徑，flat 壓扁比例。"""
        pts = np.asarray(pts, float)
        rad = np.broadcast_to(np.asarray(rad, float), (len(pts),))
        rings, u = [], None
        for i, p in enumerate(pts):
            d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
            d = d / (np.linalg.norm(d) or 1)
            if u is None:
                u, t, _ = frame(d, hint)
            else:
                u = u - d * (u @ d)
                u /= np.linalg.norm(u)
                t = np.cross(d, u)
            a = np.arange(n) / n * 2 * math.pi + math.radians(twist * i)
            rings.append(p + rad[i] * (np.outer(np.cos(a), u) + flat * np.outer(np.sin(a), t)))
        return self.loft(rings, color, **k)

    def lathe(self, prof, color, c=(0, 0, 0), n=16, R=None, **k):
        """把 (半徑, 高度) 輪廓繞 Y 軸旋轉。"""
        a = np.arange(n) / n * 2 * math.pi
        rings = [np.stack([r * np.cos(a), np.full(n, y), -r * np.sin(a)], 1) for r, y in prof]
        if R is not None:
            rings = [q @ np.asarray(R).T for q in rings]
        return self.loft([q + np.asarray(c, float) for q in rings], color, **k)

    def ball(self, c, r, color, n=12, m=8, R=None, **k):
        r = np.broadcast_to(np.asarray(r, float), (3,))
        rings = []
        for i in range(m + 1):
            t = math.pi * (i + .02) / (m + .04)
            a = np.arange(n) / n * 2 * math.pi
            q = np.stack([np.sin(t) * np.cos(a) * r[0], np.full(n, -math.cos(t) * r[1]), -np.sin(t) * np.sin(a) * r[2]], 1)
            rings.append((q if R is None else q @ np.asarray(R).T) + np.asarray(c, float))
        return self.loft(rings, color, **k)

    def rock(self, c, s, color, bevel=.02, R=None, **k):
        return self.box(c, s, color, R=R, wob=min(s) * .13, bevel=bevel, **k)

    # ---- 收尾 ----
    def arrays(self):
        bad = ~np.isfinite(np.array(self.P)).all(1)
        if bad.any():
            raise ValueError(f'{bad.sum()} 個頂點座標無效')
        return dict(P=np.array(self.P, 'f4'), N=np.array(self.N, 'f4'), C=np.array(self.C, 'f4'),
                    UV=np.array(self.UV, 'f4'), T=np.array(self.T, 'i4').reshape(-1, 3),
                    A=np.array(self.A, 'f4'), M=np.array(self.M), W=list(self.W), S=np.array(self.size, 'f4'))


def bake_ao(a, strength=.55, reach=.6, rays=20, floor=True, skip=('glow', 'eyes', 'mouth', 'glass')):
    """以光線取樣，把縫隙與接觸處變暗並帶一點冷色。"""
    solid = ~np.isin(a['M'], skip)
    tree = BVHTree.FromPolygons([tuple(map(float, p)) for p in a['P']], [tuple(map(int, t)) for t in a['T'][solid]])
    rnd = random.Random(5)
    dirs = []
    for i in range(rays):
        z = 1 - (i + .5) / rays
        q = i * 2.399963 + rnd.random() * .3
        s = math.sqrt(1 - z * z)
        dirs.append((s * math.cos(q), s * math.sin(q), z))
    tags = np.full(len(a['P']), '', dtype=object)
    tags[a['T'].ravel()] = np.repeat(a['M'], 3)
    cache = {}
    for i, (p, n) in enumerate(zip(a['P'], a['N'])):
        if tags[i] in skip:
            continue
        key = (tuple(np.round(p, 3)), tuple(np.round(n, 1)))
        if key not in cache:
            u, t, d = frame(n)
            o = Vector(p + n * .004)
            hit = 0.
            for x, y, z in dirs:
                q = u * x + t * y + d * z
                r = tree.ray_cast(o, Vector(q), reach)
                if r[0] is not None:
                    hit += 1 - r[3] / reach
                elif floor and q[1] < -.05 and p[1] / -q[1] < reach:
                    hit += .7 * (1 - p[1] / -q[1] / reach)
            cache[key] = hit / rays
        k = min(1, cache[key] * 1.5) * strength * max(.25, min(1, 1.8 / max(a['S'][i], .01)) if a['S'][i] > 1.8 and a['N'][i][1] < .8 else 1)
        a['C'][i] *= np.array([1 - k, 1 - k * .93, 1 - k * .82])
    return a


def simplify(a, target, min_size=0.):
    """減面：先捨去小零件，再用 Blender 收邊，屬性取最近的原頂點。"""
    keep = a['S'][a['T'][:, 0]] >= min_size
    T, M = a['T'][keep], a['M'][keep]
    out = None
    for tag in dict.fromkeys(M):
        t = T[M == tag]
        used, inv = np.unique(t, return_inverse=True)
        me = bpy.data.meshes.new('t')
        me.from_pydata([tuple(map(float, p)) for p in a['P'][used]], [], [tuple(map(int, x)) for x in inv.reshape(-1, 3)])
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new('t', me)
        bpy.context.scene.collection.objects.link(ob)
        ratio = min(1, target / max(len(T), 1))
        if ratio < 1:
            ob.modifiers.new('d', 'DECIMATE').ratio = ratio
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        ev.calc_loop_triangles()
        P = np.array([v.co for v in ev.vertices], 'f4').reshape(-1, 3)
        F = np.array([x.vertices for x in ev.loop_triangles], 'i4').reshape(-1, 3)
        kd = KDTree(len(used))
        for i, j in enumerate(used):
            kd.insert(a['P'][j], i)
        kd.balance()
        # 以面法線挑最接近的原頂點，保住硬邊
        fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
        src = np.zeros(F.shape, 'i4')
        for fi, face in enumerate(F):
            for k, vi in enumerate(face):
                near = kd.find_n(P[vi], 6)
                best = max(near, key=lambda q: float(a['N'][used[q[1]]] @ fn[fi]) - q[2] * 20)
                src[fi, k] = used[best[1]]
        pairs, idx = np.unique(np.stack([F.ravel(), src.ravel()], 1), axis=0, return_inverse=True)
        d = dict(P=P[pairs[:, 0]], T=idx.reshape(-1, 3).astype('i4'), M=np.array([tag] * len(F)))
        for key in ('N', 'C', 'UV', 'S', 'A'):
            d[key] = a[key][pairs[:, 1]]
        d['W'] = [a['W'][j] for j in pairs[:, 1]]
        bpy.data.objects.remove(ob)
        bpy.data.meshes.remove(me)
        out = d if out is None else merge(out, d)
    return out


def merge(a, b):
    o = {k: np.concatenate([a[k], b[k]]) for k in ('P', 'N', 'C', 'UV', 'M', 'S', 'A')}
    o['T'] = np.concatenate([a['T'], b['T'] + len(a['P'])])
    o['W'] = a['W'] + b['W']
    return o
