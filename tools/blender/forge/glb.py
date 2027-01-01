"""GLB 輸出。骨架的初始旋轉皆為零，動作資料容易閱讀，也方便換裝共用。"""
import json
import struct

import numpy as np


class Glb:
    def __init__(self):
        self.bin = bytearray()
        self.j = dict(asset=dict(version='2.0', generator='hengmu forge'), scene=0, scenes=[dict(nodes=[])],
                      nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[],
                      extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
        self.mats = {}
        self.joints = None

    def acc(self, arr, ctype, kind, norm=False, target=None, bounds=False):
        arr = np.ascontiguousarray(arr)
        while len(self.bin) % 4:
            self.bin.append(0)
        view = dict(buffer=0, byteOffset=len(self.bin), byteLength=arr.nbytes)
        if target:
            view['target'] = target
            if target == 34962:
                view['byteStride'] = arr.nbytes // len(arr)
        self.bin += arr.tobytes()
        self.j['bufferViews'].append(view)
        a = dict(bufferView=len(self.j['bufferViews']) - 1, componentType=ctype, count=len(arr), type=kind)
        if norm:
            a['normalized'] = True
        if bounds:
            f = arr.reshape(len(arr), -1)
            a['min'], a['max'] = f.min(0).tolist(), f.max(0).tolist()
        self.j['accessors'].append(a)
        return len(self.j['accessors']) - 1

    def material(self, tag):
        if tag not in self.mats:
            self.mats[tag] = len(self.j['materials'])
            self.j['materials'].append(dict(name=tag, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1)))
        return self.mats[tag]

    def skeleton(self, sk):
        base = len(self.j['nodes'])
        for n in sk.names:
            p = sk.parent[n]
            t = sk.pos[n] - (sk.pos[p] if p else 0)
            self.j['nodes'].append(dict(name=n, translation=[round(float(x), 5) for x in t]))
        for n in sk.names:
            if sk.parent[n]:
                self.j['nodes'][base + sk.index[sk.parent[n]]].setdefault('children', []).append(base + sk.index[n])
            else:
                self.j['scenes'][0]['nodes'].append(base + sk.index[n])
        ibm = np.tile(np.eye(4, dtype='f4'), (len(sk.names), 1, 1))
        for i, n in enumerate(sk.names):
            ibm[i, 3, :3] = -sk.pos[n]
        self.j['skins'] = [dict(joints=list(range(base, base + len(sk.names))), inverseBindMatrices=self.acc(ibm.reshape(-1, 16), 5126, 'MAT4'))]
        self.joints = (base, sk)

    def mesh(self, name, a, skinned=False):
        prims = []
        for tag in dict.fromkeys(a['M']):
            t = a['T'][a['M'] == tag]
            used, inv = np.unique(t, return_inverse=True)
            n = len(used)
            pad = np.zeros((n, 1))
            at = dict(
                POSITION=self.acc(a['P'][used].astype('f4'), 5126, 'VEC3', target=34962, bounds=True),
                NORMAL=self.acc(np.round(np.hstack([a['N'][used], pad]) * 127).astype('i1'), 5120, 'VEC3', True, 34962),
                COLOR_0=self.acc(np.round(np.hstack([a['C'][used], 1 - a['A'][used][:, None]]) * 65535).astype('u2'), 5123, 'VEC4', True, 34962))
            if tag in ('eyes', 'mouth'):
                at['TEXCOORD_0'] = self.acc(a['UV'][used].astype('f4'), 5126, 'VEC2', target=34962)
            if skinned:
                sk = self.joints[1]
                J, W = np.zeros((n, 4), 'u1'), np.zeros((n, 4), 'f4')
                for i, u in enumerate(used):
                    w = a['W'][u]
                    w = {w: 1.} if isinstance(w, str) else w
                    top = sorted(w.items(), key=lambda q: -q[1])[:4]
                    for k, (jn, x) in enumerate(top):
                        J[i, k], W[i, k] = sk.index[jn], x
                W8 = np.round(W / W.sum(1, keepdims=True) * 255).astype('i4')
                W8[:, 0] += 255 - W8.sum(1)
                at['JOINTS_0'] = self.acc(J, 5121, 'VEC4', target=34962)
                at['WEIGHTS_0'] = self.acc(W8.astype('u1'), 5121, 'VEC4', True, 34962)
            small = n < 65536
            prims.append(dict(attributes=at, material=self.material(tag),
                              indices=self.acc(inv.reshape(-1).astype('u2' if small else 'u4'), 5123 if small else 5125, 'SCALAR', target=34963)))
        self.j['meshes'].append(dict(name=name, primitives=prims))
        node = dict(name=name, mesh=len(self.j['meshes']) - 1)
        if skinned:
            node['skin'] = 0
        self.j['nodes'].append(node)
        self.j['scenes'][0]['nodes'].append(len(self.j['nodes']) - 1)

    def animation(self, clip):
        base, sk = self.joints
        time = self.acc(clip['t'].astype('f4'), 5126, 'SCALAR', bounds=True)
        ch, sp = [], []
        for path, tracks, kind in (('rotation', clip['rot'], 'VEC4'), ('translation', clip['pos'], 'VEC3')):
            for n, arr in tracks.items():
                sp.append(dict(input=time, output=self.acc(arr.astype('f4'), 5126, kind), interpolation='LINEAR'))
                ch.append(dict(sampler=len(sp) - 1, target=dict(node=base + sk.index[n], path=path)))
        self.j.setdefault('animations', []).append(dict(name=clip['name'], channels=ch, samplers=sp))

    def save(self, path):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.j['buffers'] = [dict(byteLength=len(self.bin))]
        js = json.dumps(self.j, separators=(',', ':'), ensure_ascii=False).encode()
        js += b' ' * (-len(js) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(self.bin)))
            f.write(struct.pack('<I4s', len(js), b'JSON') + js)
            f.write(struct.pack('<I4s', len(self.bin), b'BIN\0') + self.bin)
