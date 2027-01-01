"""動作工具：關鍵姿勢、平滑補間、手腳定位（兩段骨骼）。"""
import math

import numpy as np

from .mesh import rot


def quat(R):
    """旋轉矩陣轉四元數 xyzw。"""
    w = math.sqrt(max(0, 1 + R[0, 0] + R[1, 1] + R[2, 2])) / 2
    x = math.copysign(math.sqrt(max(0, 1 + R[0, 0] - R[1, 1] - R[2, 2])) / 2, R[2, 1] - R[1, 2])
    y = math.copysign(math.sqrt(max(0, 1 - R[0, 0] + R[1, 1] - R[2, 2])) / 2, R[0, 2] - R[2, 0])
    z = math.copysign(math.sqrt(max(0, 1 - R[0, 0] - R[1, 1] + R[2, 2])) / 2, R[1, 0] - R[0, 1])
    q = np.array([x, y, z, w])
    return q / np.linalg.norm(q)


def euler(e):
    return rot('y', e[1]) @ rot('x', e[0]) @ rot('z', e[2])


def align(a, b):
    """把方向 a 轉到 b 的最小旋轉。"""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), float(a @ b)
    if c < -.9999:
        return rot('x', 180)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


class Skeleton:
    def __init__(self, rows):
        """rows：(名稱, 父關節或 None, 世界座標)。"""
        self.names = [r[0] for r in rows]
        self.index = {n: i for i, n in enumerate(self.names)}
        self.parent = {r[0]: r[1] for r in rows}
        self.pos = {r[0]: np.asarray(r[2], float) for r in rows}

    def solve(self, local, root):
        """由區域旋轉算出全域旋轉與位置。"""
        R, P = {}, {}
        for n in self.names:
            p = self.parent[n]
            L = local.get(n, np.eye(3))
            if p is None:
                R[n], P[n] = L, self.pos[n] + root
            else:
                R[n], P[n] = R[p] @ L, P[p] + R[p] @ (self.pos[n] - self.pos[p])
        return R, P

    def reach(self, local, root, upper, lower, end, target, pole):
        """讓 end 關節到達 target，膝或肘朝 pole 方向。"""
        R, P = self.solve(local, root)
        u0, l0 = self.pos[lower] - self.pos[upper], self.pos[end] - self.pos[lower]
        a, b = np.linalg.norm(u0), np.linalg.norm(l0)
        d = np.asarray(target, float) - P[upper]
        D = min(max(np.linalg.norm(d), abs(a - b) + 1e-3), (a + b) * .9995)
        d /= np.linalg.norm(d)
        x = (a * a - b * b + D * D) / (2 * D)
        h = math.sqrt(max(a * a - x * x, 0))
        q = np.asarray(pole, float) - d * (np.asarray(pole, float) @ d)
        knee = d * x + q / np.linalg.norm(q) * h
        G1, G2 = align(u0, knee), align(l0, d * D - knee)
        local[upper] = R[self.parent[upper]].T @ G1
        local[lower] = G1.T @ G2
        return G2


def clip(sk, name, keys, dur, loop=True, fps=15, post=None):
    """keys：[(時間, {關節: (x, y, z) 角度, '@': 根位移})]。post(t, local, root) 可加上手腳定位。"""
    joints = sorted({k for _, p in keys for k in p})
    ts = np.array([k[0] for k in keys], float)
    val = {j: np.array([p.get(j, (0, 0, 0)) for _, p in keys], float) for j in joints}
    n = max(2, round(dur * fps) + 1)
    times = np.linspace(0, dur, n)
    rots, root = {}, []
    for t in times:
        i = int(np.clip(np.searchsorted(ts, t, 'right') - 1, 0, len(ts) - 2)) if len(ts) > 1 else 0
        pose = {}
        for j in joints:
            v = val[j]
            if len(ts) == 1:
                pose[j] = v[0]
                continue
            t0, t1 = ts[i], ts[i + 1]
            s = (t - t0) / (t1 - t0)

            def tan(k):
                if 0 < k < len(ts) - 1:
                    return (v[k + 1] - v[k - 1]) / (ts[k + 1] - ts[k - 1])
                if loop and len(ts) > 2:
                    return (v[1] - v[-2]) / (ts[1] - ts[0] + ts[-1] - ts[-2])
                return np.zeros(3)
            m0, m1 = tan(i) * (t1 - t0), tan(i + 1) * (t1 - t0)
            pose[j] = ((2 * s**3 - 3 * s**2 + 1) * v[i] + (s**3 - 2 * s**2 + s) * m0
                       + (-2 * s**3 + 3 * s**2) * v[i + 1] + (s**3 - s**2) * m1)
        r = np.array(pose.pop('@', np.zeros(3)))
        local = {j: euler(e) for j, e in pose.items()}
        if post:
            r2 = post(t, local, r)
            r = r if r2 is None else r2
        root.append(r)
        for j in sk.names:
            rots.setdefault(j, []).append(quat(local.get(j, np.eye(3))))
    out = {}
    for j, q in rots.items():
        q = np.array(q)
        for i in range(1, len(q)):
            if q[i] @ q[i - 1] < 0:
                q[i] = -q[i]
        if np.abs(q - [0, 0, 0, 1]).max() > 1e-4:
            out[j] = q
        else:
            out[j] = q[:1].repeat(len(q), 0)
    hip = sk.names[0]
    return dict(name=name, t=times, rot=out, pos={hip: np.array(root) + sk.pos[hip]})
