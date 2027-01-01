import { canal, land, Rng, SIZE, SQUARE, type City, type Town } from '@hengmu/core';
import * as THREE from 'three';
import { many } from '../look.ts';
import { shape } from './gear.ts';
import { Mason, mix } from './masonry.ts';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const geo = (make: (m: Mason) => void): THREE.BufferGeometry => { const m = new Mason(new Rng(5), true); make(m); return m.geometry('toon')!; };
interface Beast { x: number; z: number; hx: number; hz: number; gx: number; gz: number; yaw: number; t: number; run: number; c: number }

/** 城裡的動物：院子裡的雞、街上的狗、廣場的鴿群、天上的鳥群，還有順水漂的貨船。 */
export class Fauna {
  private readonly hens: Beast[] = []; private readonly dogs: Beast[] = [];
  private readonly doves: { home: THREE.Vector3; p: THREE.Vector3; k: number; a: number; r: number }[] = [];
  private readonly sky: { c: THREE.Vector3; r: number; s: number; n: number; o: number }[] = [];
  private readonly mesh: Record<'hen' | 'henHead' | 'dog' | 'dogHead' | 'leg' | 'tail' | 'dove' | 'wing' | 'far', THREE.InstancedMesh>;
  private readonly barges: { o: THREE.Object3D; z: number; v: number }[] = [];
  private t = 0; private scare = 0;

  constructor(private readonly root: THREE.Object3D, city: City) {
    const r = new Rng(91), beast = (x: number, z: number): Beast => ({ x, z, hx: x, hz: z, gx: x, gz: z, yaw: r.range(0, 6), t: r.range(0, 6), run: 0, c: r.next() });
    for (const [x, z] of city.hens) for (let i = 0; i < 4; i++) this.hens.push(beast(x + r.range(-0.8, 0.8), z + r.range(-0.8, 0.8)));
    for (const h of city.homes) if (r.next() < 0.05) { const [x, z] = city.map.nodes[h.node]!; this.dogs.push(beast(x, z)); }
    for (let f = 0; f < 3; f++) { const a = f * 2.1 + 0.4, x = SQUARE.x - 3 + Math.cos(a) * 10, z = SQUARE.z - 4 + Math.sin(a) * 9.6; for (let i = 0; i < 13; i++) { const p = new THREE.Vector3(x + r.range(-1.6, 1.6), 0, z + r.range(-1.6, 1.6)); this.doves.push({ home: p, p: p.clone(), k: 0, a: r.range(0, 6.28), r: r.range(4, 9) }); } }
    for (let i = 0; i < 4; i++) this.sky.push({ c: new THREE.Vector3(r.range(20, 190), r.range(34, 58), r.range(-80, 90)), r: r.range(18, 42), s: r.range(0.1, 0.2) * r.pick([-1, 1]), n: r.int(7, 15), o: r.range(0, 6) });
    const inst = (g: THREE.BufferGeometry, n: number, tinted = false) => { const m = new THREE.InstancedMesh(g, many.toon, Math.max(1, n)); m.frustumCulled = false; m.castShadow = true; m.count = 0; if (tinted) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3).fill(1), 3); root.add(m); return m; };
    const birds = this.sky.reduce((a, b) => a + b.n, 0);
    this.mesh = {
      hen: inst(geo((m) => { m.lathe([[0.001, 0.11], [0.085, 0.15], [0.1, 0.22], [0.06, 0.29], [0.001, 0.31]], '#f4ead8', 9, 1, 1.35); for (const a of [-0.3, 0, 0.3]) m.face([[a * 0.1, 0.22, -0.1], [a * 0.3 + 0.03, 0.36, -0.2], [a * 0.3 - 0.03, 0.36, -0.2]], '#c9a47a'); for (const a of [-0.3, 0, 0.3]) m.face([[a * 0.3 - 0.03, 0.36, -0.2], [a * 0.3 + 0.03, 0.36, -0.2], [a * 0.1, 0.22, -0.1]], '#c9a47a'); for (const s of [-1, 1]) m.tube([[s * 0.03, 0.13, 0], [s * 0.03, 0, 0.01], [s * 0.03, 0.005, 0.05]], 0.008, '#e0a040', 4); }), this.hens.length, true),
      henHead: inst(geo((m) => { m.lathe([[0.045, -0.06], [0.034, 0.03], [0.036, 0.06], [0.001, 0.095]], '#f4ead8', 8); m.box(0, 0.1, 0.008, 0.012, 0.04, 0.05, '#d9443a', 0, 'fblrt'); m.at(0, 0.05, 0.035, () => m.lathe([[0.012, 0], [0.001, 0.035]], '#e8a83c', 5), 0, Math.PI / 2); for (const s of [-1, 1]) m.box(s * 0.032, 0.06, 0.016, 0.008, 0.012, 0.012, '#2a1a20', 0, 'fblrt'); }), this.hens.length, true),
      dog: inst(geo((m) => { m.at(0, 0.38, 0.02, () => m.lathe([[0.001, -0.3], [0.1, -0.24], [0.115, 0], [0.125, 0.16], [0.07, 0.27], [0.001, 0.3]], '#e8d4b4', 10), 0, Math.PI / 2); m.at(0, 0.45, 0.22, () => m.lathe([[0.075, -0.04], [0.065, 0.13]], '#e8d4b4', 8), 0, 0.6); }), this.dogs.length, true),
      dogHead: inst(geo((m) => { m.lathe([[0.001, -0.07], [0.075, -0.03], [0.085, 0.04], [0.05, 0.09], [0.001, 0.1]], '#e8d4b4', 9); m.at(0, -0.015, 0.05, () => m.lathe([[0.05, 0], [0.04, 0.09], [0.001, 0.11]], '#f4e6cc', 7), 0, Math.PI / 2); m.box(0, 0.005, 0.155, 0.03, 0.025, 0.02, '#2a1a20', 0, 'fblrt'); for (const s of [-1, 1]) { m.box(s * 0.035, 0.035, 0.07, 0.016, 0.02, 0.016, '#2a1a20', 0, 'fblrt'); m.at(s * 0.055, 0.09, -0.01, () => m.lathe([[0.035, -0.02], [0.001, 0.075]], '#a87850', 5, 1, 0.5), 0, 0, -s * 0.3); } }), this.dogs.length, true),
      leg: inst(geo((m) => m.tube([[0, 0, 0], [0, -0.18, 0.01], [0, -0.32, 0], [0, -0.33, 0.04]], [0.035, 0.026, 0.022, 0.02], '#e8d4b4', 6)), this.dogs.length * 4, true),
      tail: inst(geo((m) => m.tube([[0, 0, 0], [0, 0.1, -0.08], [0, 0.21, -0.07]], [0.026, 0.03, 0.008], '#e8d4b4', 6)), this.dogs.length, true),
      dove: inst(geo((m) => { m.at(0, 0.075, 0, () => m.lathe([[0.001, -0.13], [0.035, -0.06], [0.05, 0.01], [0.03, 0.07], [0.001, 0.09]], '#9aa4b0', 8), 0, Math.PI / 2 - 0.25); m.at(0, 0.125, 0.07, () => m.lathe([[0.001, -0.03], [0.026, 0], [0.001, 0.028]], '#7a8a90', 7)); }), this.doves.length),
      wing: inst(geo((m) => { m.face([[0, 0, 0.05], [0.17, 0, 0.01], [0.15, 0, -0.06], [0, 0, -0.05]], '#b8c0c8'); m.face([[0, 0, -0.05], [0.15, 0, -0.06], [0.17, 0, 0.01], [0, 0, 0.05]], '#8a94a0'); }), this.doves.length * 2),
      far: inst(geo((m) => { m.face([[0, 0, 0.16], [0.5, 0, -0.06], [0, 0, -0.14]], '#4a4650'); m.face([[0, 0, -0.14], [0.5, 0, -0.06], [0, 0, 0.16]], '#4a4650'); }), birds * 2),
    };
    this.mesh.far.castShadow = false;
    const TONE = ['#ffffff', '#e0a070', '#6a5048', '#c9b090', '#3f3a40', '#f0d0a0'].map((c) => new THREE.Color(c)), paint = (list: Beast[], ms: THREE.InstancedMesh[], each = 1) => list.forEach((b, i) => { for (const m of ms) for (let k = 0; k < (m === this.mesh.leg ? 4 : each); k++) m.setColorAt(m === this.mesh.leg ? i * 4 + k : i, TONE[Math.floor(b.c * TONE.length)]!); });
    paint(this.hens, [this.mesh.hen, this.mesh.henHead]); paint(this.dogs, [this.mesh.dog, this.mesh.dogHead, this.mesh.leg, this.mesh.tail]);
    for (let i = 0; i < 5; i++) {
      const o = shape((m) => { const c = m.r.pick(['#8a5a3c', '#6a4a42', '#4f7f7a']); m.lathe([[0.3, -0.05], [0.62, 0.34], [0.58, 0.36], [0.27, 0]], (_, j) => (j % 2 ? c : mix(c, '#201820', 0.12)), 14, 1, 2.9); m.face([[-0.3, 0.06, 0.9], [0.3, 0.06, 0.9], [0.3, 0.06, -0.9], [-0.3, 0.06, -0.9]], '#a88a60'); for (let k = 0; k < 9; k++) m.box(m.r.range(-0.22, 0.22), 0.25, m.r.range(-1, 1), 0.34, 0.34, 0.34, m.r.pick(['#a8703c', '#c9b083', '#8a5a3c', '#7a8f5a']), 0.1, 'fblrt'); m.at(0, 0.3, 1.5, () => { m.tube([[0, 0, 0], [0, 0.55, 0.12]], 0.02, '#4a322c', 5); m.at(0, 0.5, 0.18, () => m.lathe([[0.001, -0.08], [0.07, 0], [0.001, 0.08]], '#ffc060', 8, 1, 1, 'glow')); }); }, 30 + i);
      root.add(o); this.barges.push({ o, z: SIZE.z0 + i * 46, v: (i % 2 ? -1 : 1) * r.range(0.55, 0.9) });
    }
  }

  private walk(b: Beast, dt: number, pace: number, reach: number, eye: THREE.Vector3, fear: number): number {
    b.t -= dt;
    const ex = b.x - eye.x, ez = b.z - eye.z, near = Math.hypot(ex, ez);
    if (near < fear) { b.run = 0.9; b.gx = b.x + (ex / near) * 1.6; b.gz = b.z + (ez / near) * 1.6; }
    b.run = Math.max(0, b.run - dt);
    if (b.t < 0) { const a = (b.c * 97 + this.t * 3.1) % 6.283; b.t = 2 + ((b.c * 31 + this.t) % 5); b.gx = b.hx + Math.cos(a) * reach * b.c; b.gz = b.hz + Math.sin(a) * reach * b.c; }
    const dx = b.gx - b.x, dz = b.gz - b.z, d = Math.hypot(dx, dz), v = d < 0.06 ? 0 : b.run > 0 ? pace * 3.2 : pace;
    if (v) { const a = Math.atan2(dx, dz); b.yaw += Math.atan2(Math.sin(a - b.yaw), Math.cos(a - b.yaw)) * Math.min(1, dt * 7); b.x += Math.sin(b.yaw) * v * dt; b.z += Math.cos(b.yaw) * v * dt; }
    return v;
  }

  update(dt: number, town: Town, eye: THREE.Vector3, sound: (n: string, g: number, p: THREE.Vector3, rate: number) => void): void {
    this.t += dt; this.scare = Math.max(0, this.scare - dt);
    const X = this.mesh, day = town.hour > 5.6 && town.hour < 19.4 && town.rain < 0.5, set = (m: THREE.InstancedMesh, x: number, y: number, z: number, rx: number, ry: number, rz: number, s = 1) => m.setMatrixAt(m.count++, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.setScalar(s)));
    const H = town.ground.map.land ?? land;
    for (const m of Object.values(X)) m.count = 0;
    for (const b of this.hens) {
      if (!day || Math.hypot(b.x - eye.x, b.z - eye.z) > 45) { set(X.hen, 0, -50, 0, 0, 0, 0); set(X.henHead, 0, -50, 0, 0, 0, 0); continue; }
      const v = this.walk(b, dt, 0.35, 1.5, eye, 1.7), y = H(b.x, b.z) + (b.run > 0 ? Math.abs(Math.sin(this.t * 16)) * 0.1 : 0), peck = v ? 0 : Math.max(0, Math.sin(this.t * 5 + b.c * 40)) * (Math.sin(this.t * 0.8 + b.c * 20) > -0.2 ? 1 : 0);
      if (b.run > 0.86) sound('flap', 0.35, P.set(b.x, y, b.z).clone(), 1.4);
      set(X.hen, b.x, y, b.z, peck * 0.4, b.yaw, v ? Math.sin(this.t * 14 + b.c * 9) * 0.12 : 0);
      const f = 0.11 + peck * 0.06 + (v ? Math.sin(this.t * 14) * 0.02 : 0); set(X.henHead, b.x + Math.sin(b.yaw) * f, y + 0.31 - peck * 0.24, b.z + Math.cos(b.yaw) * f, peck * 1.3, b.yaw, 0);
    }
    for (const b of this.dogs) {
      const d = Math.hypot(b.x - eye.x, b.z - eye.z), on = d < 60 && town.rain < 0.5;
      // 狗不怕人，會跟著走一小段
      if (on && d < 4.5 && d > 1.3 && Math.hypot(b.x - b.hx, b.z - b.hz) < 7) { b.gx = eye.x; b.gz = eye.z; b.t = 2; } else if (d <= 1.3) { b.gx = b.x; b.gz = b.z; b.t = 1; }
      const v = on ? this.walk(b, dt, 0.95, 1.6, eye, 0) : 0, y = on ? H(b.x, b.z) : -50, c = Math.cos(b.yaw), s = Math.sin(b.yaw), sit = v ? 0 : 1, at = (x: number, z: number): [number, number] => [b.x + x * c + z * s, b.z - x * s + z * c];
      if (d < 1.3 && !v) b.yaw += Math.atan2(Math.sin(Math.atan2(eye.x - b.x, eye.z - b.z) - b.yaw), Math.cos(Math.atan2(eye.x - b.x, eye.z - b.z) - b.yaw)) * Math.min(1, dt * 4);
      set(X.dog, b.x, y - sit * 0.05, b.z, -sit * 0.35, b.yaw, 0);
      const [hx, hz] = at(0, 0.34 - sit * 0.04); set(X.dogHead, hx, y + 0.6 + sit * 0.06, hz, -0.05 + Math.sin(this.t * 1.3 + b.c * 9) * 0.1, b.yaw + Math.sin(this.t * 0.6 + b.c * 20) * 0.5, 0);
      for (let k = 0; k < 4; k++) { const [lx, lz] = at(k % 2 ? 0.07 : -0.07, k < 2 ? 0.17 : -0.2); set(X.leg, lx, y + 0.33, lz, v ? Math.sin(this.t * 9 + [0, 3.14, 3.14, 0][k]!) * 0.5 : k < 2 ? 0 : -0.9 * sit, b.yaw, 0); }
      const [tx, tz] = at(0, -0.27); set(X.tail, tx, y + 0.42 - sit * 0.16, tz, 0, b.yaw, Math.sin(this.t * (d < 5 ? 15 : 4)) * (d < 5 ? 0.6 : 0.25));
    }
    // 鴿群：有人衝進來，整群一起飛
    const seen = Math.hypot(SQUARE.x - eye.x, SQUARE.z - eye.z) < 70;
    for (const b of this.doves) {
      const near = Math.hypot(b.home.x - eye.x, b.home.z - eye.z);
      if (day && near < 3.1 && b.k === 0) { b.k = 0.001; if (this.scare <= 0) { this.scare = 2; sound('flap', 1.2, b.p.clone(), 0.9); } }
      if (b.k > 0) b.k = near < 7 && b.k > 0.5 ? 0.5 : Math.min(1, b.k + dt / 9);
      if (b.k >= 1) b.k = 0;
      const u = Math.sin(Math.min(1, b.k) * Math.PI), a = b.a + this.t * 0.9, fly = b.k > 0;
      const x = b.home.x + u * (SQUARE.x - 3 + Math.cos(a) * b.r - b.home.x), z = b.home.z + u * (SQUARE.z - 4 + Math.sin(a) * b.r - b.home.z), y = H(b.home.x, b.home.z) + u * (8 + Math.sin(a * 2 + b.r) * 1.2), yaw = fly ? Math.atan2(x - b.p.x, z - b.p.z) : b.a + Math.floor(this.t * 0.2 + b.r) * 2.1;
      b.p.set(x, y, z);
      if (!day || !seen) continue;
      set(X.dove, x, y, z, fly ? -0.1 : Math.max(0, Math.sin(this.t * 6 + b.r * 9)) * 0.6, yaw, 0);
      const f = fly ? Math.sin(this.t * 34 + b.r * 7) * 0.9 : 1.35; for (const s of [0, 1]) set(X.wing, x, y + 0.1, z, 0, yaw + s * Math.PI, fly ? f : -f, fly ? 1 : 0.7);
    }
    if (day) for (const g of this.sky) for (let i = 0; i < g.n; i++) { const a = g.o + this.t * g.s - i * 0.045 * Math.sign(g.s), R = g.r + ((i * 7) % 5) * 0.9, x = g.c.x + Math.cos(a) * R, z = g.c.z + Math.sin(a) * R, y = g.c.y + Math.sin(a * 2 + i) * 1.3, yaw = Math.atan2(-Math.sin(a) * g.s, Math.cos(a) * g.s), f = Math.sin(this.t * 7 + i * 1.7) * 0.55 * (Math.sin(this.t * 0.7 + i) > -0.3 ? 1 : 0.1); for (const s of [0, 1]) set(X.far, x, y, z, 0, yaw + s * Math.PI, f); }
    for (const m of Object.values(X)) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
    for (const b of this.barges) { b.z += b.v * dt; if (b.z > SIZE.z1 - 2) b.z = SIZE.z0 + 2; else if (b.z < SIZE.z0 + 2) b.z = SIZE.z1 - 2; b.o.position.set(canal(b.z) + Math.sign(b.v) * 0.75, -1.24 + Math.sin(this.t * 1.1 + b.z) * 0.025, b.z); b.o.rotation.set(0, Math.atan2(canal(b.z + 1) - canal(b.z - 1), 2) + (b.v < 0 ? Math.PI : 0), Math.sin(this.t * 0.9 + b.z) * 0.03); b.o.visible = Math.hypot(b.o.position.x - eye.x, b.z - eye.z) < 90; }
    void this.root;
  }
}
