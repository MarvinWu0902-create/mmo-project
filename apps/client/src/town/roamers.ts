import { apart, berths, type Bird, Coveys, type Happen, beyond, biome, foot, fromTitan, GARDEN, land, mouthAt, Rng, WATER, wild, type Camp, type Titan, type Town } from '@hengmu/core';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { air, many } from '../look.ts';
import { shape } from './gear.ts';
import { Mason, mix, type V } from './masonry.ts';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), D = new THREE.Vector3();
const geo = (make: (m: Mason) => void, seed = 5): THREE.BufferGeometry => { const m = new Mason(new Rng(seed), true); make(m); return m.geometry('toon')!; };
type Sound = (n: string, g: number, p: THREE.Vector3, rate: number) => void;

/** 馱山獸的畫面。身體是一塊長滿苔的山，背上有花、樹、一間小屋和一口木鈴。 */
class TitanView {
  private readonly body: THREE.Group; private readonly head: THREE.Group; private readonly legs: THREE.InstancedMesh; private readonly feet: THREE.InstancedMesh; private readonly ink: THREE.InstancedMesh[] = [];
  private readonly down = [false, false, false, false, false, false]; private call = 20; private t = 0;
  /** 腳步帶來的震動，0 到 1。 */
  quake = 0;
  constructor(root: THREE.Object3D, trees: GLTF, low: boolean) {
    const HIDE = ['#857868', '#756a5e', '#93846e'], skin = (k: number) => HIDE[((k % 3) + 3) % 3]!;
    this.body = shape((m) => {
      // 軀幹：沿 z 一圈一圈
      const rows = 18, n = 16, ring = (j: number): V[] => { const t = j / rows, z = -13 + t * 27, r = 5.9 * Math.sqrt(Math.max(0.02, 1 - ((t - 0.5) * 1.92) ** 2)) + 0.5; return Array.from({ length: n }, (_, i): V => { const a = (i / n) * TAU, k = 1 + 0.05 * Math.sin(a * 4 + j); return [Math.cos(a) * r * k, 9.9 + Math.sin(a) * r * 0.95 * k, z]; }); };
      let a = ring(0); for (let j = 0; j < rows; j++) { const b = ring(j + 1); for (let i = 0; i < n; i++) { const e = (i + 1) % n; m.face([a[i]!, b[i]!, b[e]!, a[e]!], mix(skin(i + j), '#5f6a44', Math.sin(((i + 0.5) / n) * TAU) > 0.3 ? 0.55 : 0.08 + 0.2 * m.r.next())); } a = b; }
      // 背上的山：一片緩丘，邊緣是木紋崖
      m.at(0, 12.6, 0, () => { const R = 11, N = 26; const h = (q: number) => Math.sqrt(Math.max(0, 1 - q * q)) * R * 0.36; for (let k = 0; k < 7; k++) { const q0 = k / 7, q1 = (k + 1) / 7; for (let i = 0; i < N; i++) { const t0 = (i / N) * TAU, t1 = ((i + 1) / N) * TAU, f = (q: number, t: number): V => [Math.sin(t) * q * R, h(q) + 0.05 * Math.sin(t * 7 + q * 20), Math.cos(t) * q * R]; m.face(k ? [f(q1, t0), f(q1, t1), f(q0, t1), f(q0, t0)] : [f(q1, t0), f(q1, t1), [0, h(0), 0]], k > 5 ? mix('#8a6450', '#a87c5c', m.r.next()) : mix(mix('#a8904c', '#948a48', m.r.next()), '#c2a06a', k === 0 ? 0.3 : 0)); } } for (let i = 0; i < N; i++) { const t0 = (i / N) * TAU, t1 = ((i + 1) / N) * TAU, f = (r: number, y: number, t: number): V => [Math.sin(t) * r, y, Math.cos(t) * r]; m.face([f(7.4, -3.1, t0), f(7.4, -3.1, t1), f(11, 0, t1), f(11, 0, t0)], mix('#6a4c44', '#8a6450', m.r.next())); } });
      // 垂下來的根鬚與苔
      for (let i = 0; i < 46; i++) { const t = (i / 46) * TAU + m.r.range(-0.05, 0.05), r = m.r.range(9.4, 10.8), x = Math.sin(t) * r, z = Math.cos(t) * r, l = m.r.range(1.4, 4.6), w = m.r.range(0.08, 0.3), c = Math.cos(t), s = Math.sin(t), q: V[] = [[x - c * w, 12.5, z + s * w], [x + c * w, 12.5, z - s * w], [x, 12.5 - l, z]], k = mix('#7f8c42', '#6a5a3c', m.r.next()); m.face(q, k, 0, 'toon', [0, 0, 0.9]); m.face([...q].reverse(), k, 0, 'toon', [0.9, 0, 0]); }
      // 尾巴
      const T: [number, number, number][] = [[10.4, -10, 3.3], [8.2, -13.5, 2.75], [6, -17, 2.2], [4.1, -20.5, 1.7], [2.2, -24, 1.2], [1.25, -27, 0.85], [0.3, -30, 0.5]];
      for (let j = 0; j + 1 < T.length; j++) for (let i = 0; i < 12; i++) { const f = ([y, z, r]: [number, number, number], k: number): V => { const g = (k / 12) * TAU; return [Math.cos(g) * r, y + Math.sin(g) * r, z]; }, top = Math.sin(((i + 0.5) / 12) * TAU) > 0.4; m.face([f(T[j + 1]!, i), f(T[j]!, i), f(T[j]!, i + 1), f(T[j + 1]!, i + 1)], top ? mix('#8a8f4a', '#756a5e', m.r.next() * 0.5) : mix(skin(i + j), '#4f463f', 0.1)); }
      // 小草與小徑旁的花
      for (let i = 0; i < 460; i++) { const g = m.r.range(0, TAU), q = Math.sqrt(m.r.next()) * 0.9, x = Math.sin(g) * q * 11, z = Math.cos(g) * q * 11, y = 12.6 + Math.sqrt(1 - q * q) * 3.96, l = m.r.range(0.14, 0.42), b = m.r.range(0, 6), u = Math.cos(b) * 0.05, v = Math.sin(b) * 0.05, c = i % 9 === 0 ? '#f0b8c4' : mix('#b8a84a', '#8f9c46', m.r.next()), p: V[] = [[x - u, y - 0.05, z - v], [x + u, y - 0.05, z + v], [x + m.r.range(-0.15, 0.15), y + l, z + m.r.range(-0.15, 0.15)]]; m.face(p, c, 0, 'toon', [0, 0, 0.4]); m.face([...p].reverse(), c, 0, 'toon', [0.4, 0, 0]); }
      for (const g of GARDEN) {
        const q = Math.hypot(g.x, g.z) / 11, y = 12.6 + Math.sqrt(1 - q * q) * 3.96;
        m.at(g.x, y, g.z, () => {
          if (g.kind === 'stone') { m.lathe([[0.001, -0.3], [0.7 * g.s, -0.2], [0.8 * g.s, 0.5 * g.s], [0.45 * g.s, 1.0 * g.s], [0.001, 1.1 * g.s]], (i, j) => mix('#a08c7c', '#8a9a5a', ((i * 3 + j) % 4) * 0.15), 8); }
          else if (g.kind === 'hut') { for (const s of [-1, 1]) { const roof: V[] = [[s * 1.5, 0.15, -1.4], [s * 1.5, 0.15, 1.4], [0, 2.3, 1.4], [0, 2.3, -1.4]]; m.face(s > 0 ? [roof[1]!, roof[0]!, roof[3]!, roof[2]!] : roof, '#8f9c4a', 0.06); m.face(s > 0 ? roof : [roof[1]!, roof[0]!, roof[3]!, roof[2]!], '#5a4438'); } m.face([[1.2, 0, -1.2], [-1.2, 0, -1.2], [0, 1.9, -1.2]], '#8a6a4c'); m.face([[-1.2, 0, -1.19], [1.2, 0, -1.19], [0, 1.9, -1.19]], '#6a4f3a'); m.box(0, 0.16, -0.5, 1.5, 0.22, 1.1, '#c8a878', 0.05, 'flrtd'); m.box(0.55, 0.34, 0.4, 0.3, 0.3, 0.3, '#ffc868', 0, 'fblrtd', 'glow'); }
          else if (g.kind === 'bell') { m.tube([[-0.7, -0.2, 0], [-0.62, 2.1, 0], [0, 2.45, 0], [0.62, 2.1, 0], [0.7, -0.2, 0]], 0.09, '#7a5a42', 6); m.at(0, 1.5, 0, () => m.lathe([[0.34, 0], [0.26, 0.3], [0.2, 0.55], [0.001, 0.66]], '#d8a84a', 10)); }
        }, (g.yaw * Math.PI) / 180);
      }
    }, 44, true);
    for (const g of GARDEN) { if (!['blossom', 'birch', 'pine'].includes(g.kind)) continue; const node = trees.scene.getObjectByName(g.kind), q = Math.hypot(g.x, g.z) / 11; node?.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh || (me.material as THREE.Material).name !== 'toon') return; const t = new THREE.Mesh(me.geometry, many.toon); t.position.set(g.x, 12.55 + Math.sqrt(1 - q * q) * 3.96, g.z); t.rotation.y = g.yaw; t.scale.setScalar(g.s); t.castShadow = !low; this.body.add(t); }); }
    this.head = shape((m) => {
      const seg = (z0: number, y0: number, r0: number, z1: number, y1: number, r1: number) => { for (let i = 0; i < 12; i++) { const f = (z: number, y: number, r: number, k: number): V => { const g = (k / 12) * TAU; return [Math.cos(g) * r, y + Math.sin(g) * r * 0.92, z]; }; m.face([f(z0, y0, r0, i), f(z1, y1, r1, i), f(z1, y1, r1, i + 1), f(z0, y0, r0, i + 1)], mix(skin(i + Math.round(z0)), '#6f7a48', Math.sin(((i + 0.5) / 12) * TAU) > 0.5 ? 0.45 : 0.05)); } };
      seg(0, 0, 3.4, 4, -0.9, 2.7); seg(4, -0.9, 2.7, 8, -2, 2.3); seg(8, -2, 2.3, 9.4, -2.2, 2.75); seg(9.4, -2.2, 2.75, 12, -2.9, 2.35); seg(12, -2.9, 2.35, 13.6, -3.3, 1.5); m.face(Array.from({ length: 12 }, (_, k): V => { const g = (k / 12) * TAU; return [Math.cos(g) * 1.5, -3.3 + Math.sin(g) * 1.38, 13.6]; }), '#6a5f55');
      for (const s of [-1, 1]) { for (const [z, y, r] of [[10.4, -1.5, 0.34], [11.5, -1.9, 0.22]] as const) m.at(s * 2.35, y, z, () => m.lathe([[0.001, -r], [r, 0], [0.001, r]], '#ffb840', 8, 1, 1, 'glow')); m.at(s * 2.3, -1.2, 10.2, () => m.lathe([[0.001, -0.1], [0.7, 0.1], [0.001, 0.4]], '#857868', 7)); m.tube([[s * 1.5, 0.2, 9.6], [s * 3.2, 1.9, 9.2], [s * 4.3, 3.6, 10.2], [s * 4.1, 5.1, 11.4]], [0.6, 0.45, 0.28, 0.06], '#a8845c', 7); m.tube([[s * 3.2, 1.9, 9.2], [s * 4.6, 2.4, 8.2], [s * 5.4, 3.7, 7.9]], [0.34, 0.2, 0.04], '#a8845c', 6); }
      m.tube([[-1.4, -4.1, 13], [0, -4.3, 13.9], [1.4, -4.1, 13]], 0.1, '#4a403a', 5);
      for (let i = 0; i < 9; i++) { const x = m.r.range(-1.5, 1.5), z = m.r.range(9.5, 12.5), l = m.r.range(0.8, 2.2), q: V[] = [[x - 0.14, -4.6, z], [x + 0.14, -4.6, z], [x, -4.6 - l, z]]; m.face(q, '#8a9050', 0.1, 'toon', [0, 0, 0.9]); m.face([...q].reverse(), '#8a9050', 0.1, 'toon', [0.9, 0, 0]); }
    }, 45, true);
    this.head.position.set(0, 10.6, 8.6); this.body.add(this.head);
    for (const o of [...this.body.children, ...this.head.children]) if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).castShadow = (o as THREE.Mesh).material === many.toon && !low; o.frustumCulled = false; }
    const leg = geo((m) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) { const f = (y: number, k: number): V => { const g = (k / 10) * TAU, r = [2.3, 2.0, 1.75, 1.85, 1.7][y]!; return [Math.cos(g) * r, y / 4, Math.sin(g) * r]; }; m.face([f(j, i), f(j + 1, i), f(j + 1, i + 1), f(j, i + 1)], mix(skin(i + j), '#5f5a4a', j > 2 ? 0.3 : 0.05)); } }), paw = geo((m) => { m.lathe([[1.9, -1.3], [2.15, -0.9], [1.85, 0.3], [0.9, 1.1], [0.001, 1.2]], (i, j) => mix(skin(i + j), '#5a5044', 0.2), 12); for (let i = -1; i <= 1; i++) m.at(i * 1.05, -0.95, 1.75 - Math.abs(i) * 0.3, () => m.lathe([[0.001, -0.35], [0.5, -0.2], [0.42, 0.25], [0.001, 0.4]], '#c8b08a', 7)); });
    this.legs = new THREE.InstancedMesh(leg, many.toon, 6); this.feet = new THREE.InstancedMesh(paw, many.toon, 6);
    for (const [g, m] of [[leg, this.legs], [paw, this.feet]] as const) { const i = new THREE.InstancedMesh(g, many.line, 6); i.instanceMatrix = m.instanceMatrix; i.frustumCulled = false; this.ink.push(i); m.frustumCulled = false; m.castShadow = !low; m.receiveShadow = true; root.add(m, i); }
    root.add(this.body);
  }
  update(dt: number, t: Titan, eye: THREE.Vector3, sound: Sound, night: number, out: number): void {
    this.t += dt; const far = Math.hypot(t.x - eye.x, t.z - eye.z), on = far < (out > 0.01 ? 620 : 95); for (const o of [this.body, this.legs, this.feet, ...this.ink]) o.visible = on; this.quake = Math.max(0, this.quake - dt * 2.6);
    for (const i of this.ink) i.visible = on && far < 120;
    if (!on) return;
    const sway = Math.sin(t.phase * TAU * 2) * 0.014 * Math.min(1, t.speed); this.body.position.set(t.x, t.y, t.z); this.body.rotation.set(0, t.yaw, sway, 'YXZ');
    this.head.rotation.set(t.rest > 4 ? 0.3 + Math.sin(this.t * 0.5) * 0.08 : Math.sin(t.phase * TAU * 2 + 1) * 0.03 + Math.sin(this.t * 0.23) * 0.04, Math.sin(this.t * 0.17) * 0.16, 0);
    t.legs.forEach((l, k) => {
      const a = new THREE.Vector3(...fromTitan(t, l.a)), b = new THREE.Vector3(...fromTitan(t, l.b)); D.subVectors(a, b); const len = D.length();
      this.legs.setMatrixAt(k, M.compose(b, Q.setFromUnitVectors(UP, D.normalize()), S.set(1, len, 1))); this.feet.setMatrixAt(k, M.compose(b, Q.setFromAxisAngle(UP, t.yaw), S.setScalar(1)));
      const up = foot(t, k).lift > 0.15; if (this.down[k] && !up && t.speed > 0.3) { if (far < 130) sound('hit-wood', 2.4 * Math.exp(-far / 60), b, 0.34); this.quake = Math.max(this.quake, 0.9 * Math.exp(-far / 16)); } this.down[k] = up;
    });
    this.legs.instanceMatrix.needsUpdate = this.feet.instanceMatrix.needsUpdate = true;
    this.call -= dt; if (this.call < 0) { this.call = 70 + ((t.s * 3.7) % 60); if (far < 420) for (const [d, r] of [[0, 0.34], [420, 0.28]] as const) setTimeout(() => sound('growl', 3.2 * Math.exp(-far / 170), P.set(t.x, t.y + 9, t.z).clone(), r * (night > 0.5 ? 0.9 : 1)), d); }
  }
}

interface Beast { x: number; z: number; y: number; yaw: number; v: number; ox: number; oz: number; c: number; t: number; eat: number }
interface Herd { x: number; z: number; gx: number; gz: number; rest: number; flee: number; list: Beast[]; kind: 0 | 1; home: [number, number] }
/** 各種鳥怎麼飛：翅色與身色、大小、往上與往前多快、散得多開、拍翅多快、轉彎、之後往上還是落回草裡、飛多久、起飛參差多少、聲音。 */
const FLIGHT: Record<Bird, { tint: [string, string][]; size: number; up: number; v: number; fan: number; flap: number; turn: number; rise: number; last: number; ragged: number; loud: number; pitch: number }> = {
  finch: { tint: [['#d8b878', '#b08a54'], ['#c8a468', '#8f7048'], ['#e8d8a8', '#c89a4c']], size: 0.62, up: 3.6, v: 6.5, fan: 1.2, flap: 36, turn: 2.6, rise: 1.3, last: 6.5, ragged: 0.7, loud: 0.8, pitch: 1.35 },
  quail: { tint: [['#8a5f42', '#6f4a38'], ['#a87850', '#7a5240']], size: 1.35, up: 3.2, v: 8.5, fan: 0.5, flap: 27, turn: 0.5, rise: -1.4, last: 4, ragged: 0.9, loud: 1.2, pitch: 0.72 },
  egret: { tint: [['#f4f0e4', '#fffaf0'], ['#c8d0d4', '#e4e8e8']], size: 2.5, up: 2.2, v: 4.2, fan: 0.5, flap: 8, turn: 0.35, rise: 1.5, last: 12, ragged: 1.6, loud: 0.8, pitch: 0.5 },
  swift: { tint: [['#3f3a44', '#2f2a34'], ['#5a4a48', '#3f3438']], size: 0.72, up: 2.4, v: 12, fan: 0.5, flap: 30, turn: 3.4, rise: 0.8, last: 6, ragged: 0.35, loud: 0.6, pitch: 1.6 },
  dove: { tint: [['#9aa4a8', '#7f8a92'], ['#b8b0a4', '#928a84']], size: 1.05, up: 5.4, v: 4.4, fan: 1.6, flap: 24, turn: 0.9, rise: 2.4, last: 5, ragged: 0.5, loud: 1.2, pitch: 0.95 },
  daw: { tint: [['#3a3444', '#2c2834'], ['#4a4458', '#3a3646']], size: 1.45, up: 3.4, v: 5.4, fan: 1.9, flap: 13, turn: 1.3, rise: 1.9, last: 9, ragged: 1.3, loud: 1, pitch: 0.65 },
};
/** 城外會動的東西：馱山獸、營火、獸群、滾甲獸，以及被腳步驚起的鳥。 */
export class Roamers {
  readonly titan: TitanView;
  private readonly herds: Herd[] = []; private readonly rolls: { x: number; z: number; vx: number; vz: number; r: number; a: number; c: number; home: [number, number] }[] = [];
  private readonly mesh: Record<'deerBody' | 'goatBody' | 'leg' | 'ball' | 'crawl' | 'bird' | 'wing' | 'flame' | 'puff', THREE.InstancedMesh>;
  private readonly tents: THREE.Object3D[] = [];
  private readonly burst: { p: THREE.Vector3; v: THREE.Vector3; t: number; s: number; c: [string, string]; flap: number; turn: number; rise: number; out: number }[] = []; private readonly coveys = new Coveys(); private readonly last = new THREE.Vector3(); private t = 0;
  constructor(root: THREE.Object3D, trees: GLTF, private readonly camps: readonly Camp[], private readonly low: boolean) {
    this.titan = new TitanView(root, trees, low);
    const r = new Rng(61), make = (x: number, z: number, n: number, kind: 0 | 1) => this.herds.push({ x, z, gx: x, gz: z, rest: r.range(4, 20), flee: 0, kind, home: [x, z], list: berths(low ? Math.ceil(n * 0.7) : n, kind ? 2.9 : 3.8, r).map(([ox, oz]): Beast => { return { x: x + ox, z: z + oz, y: 0, yaw: r.range(0, TAU), v: 0, ox, oz, c: r.next(), t: r.range(0, 9), eat: 0 }; }) });
    make(300, 60, 9, 0); make(20, -150, 8, 0); make(-60, 150, 8, 0); make(210, -170, 7, 0); make(410, -110, 6, 1); make(430, 90, 6, 1); make(470, -10, 5, 1);
    for (let i = 0; i < 60 && this.rolls.length < (low ? 7 : 14); i++) { const a = r.range(0, TAU), d = r.range(170, 400), x = 100 + Math.cos(a) * d, z = -20 + Math.sin(a) * d; if (beyond(x, z) < 25 || wild(x, z) < WATER + 0.5 || biome(x, z).forest > 0.6) continue; this.rolls.push({ x, z, vx: 0, vz: 0, r: 0, a: r.range(0, TAU), c: r.next(), home: [x, z] }); }
    const inst = (g: THREE.BufferGeometry, n: number, mat: THREE.Material = many.toon, tint = true) => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, n)); m.frustumCulled = false; m.castShadow = mat === many.toon && !low; m.count = 0; if (tint) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3).fill(1), 3); root.add(m); return m; };
    const beasts = this.herds.reduce((a, h) => a + h.list.length, 0), body = (kind: 0 | 1) => geo((m) => {
      const w = '#ffffff', s = kind ? 0.72 : 1, y = kind ? 0.62 : 1.02;
      m.at(0, y, 0, () => m.lathe([[0.001, -0.62 * s], [0.2 * s, -0.5 * s], [0.26 * s, 0], [0.27 * s, 0.3 * s], [0.16 * s, 0.52 * s], [0.001, 0.56 * s]], (i) => mix(w, '#c8b8a8', i * 0.06), 9, 1, 1), 0, Math.PI / 2);
      m.tube([[0, y + 0.08, 0.42 * s], [0, y + 0.4 * s, 0.66 * s], [0, y + 0.72 * s, 0.78 * s]], [0.17 * s, 0.12 * s, 0.1 * s], w, 7); m.tube([[0, y + 0.76 * s, 0.72 * s], [0, y + 0.74 * s, 0.95 * s], [0, y + 0.64 * s, 1.12 * s]], [0.105 * s, 0.09 * s, 0.05 * s], '#f0e4d4', 7);
      for (const q of [-1, 1]) { m.box(q * 0.085 * s, y + 0.79 * s, 0.86 * s, 0.03, 0.035, 0.04, '#2a1a20', 0, 'fblrt'); m.face([[q * 0.07 * s, y + 0.84 * s, 0.72 * s], [q * 0.24 * s, y + 0.94 * s, 0.68 * s], [q * 0.1 * s, y + 0.78 * s, 0.66 * s]], w); m.face([[q * 0.1 * s, y + 0.78 * s, 0.66 * s], [q * 0.24 * s, y + 0.94 * s, 0.68 * s], [q * 0.07 * s, y + 0.84 * s, 0.72 * s]], '#c8b0a0'); if (kind) m.tube([[q * 0.06, y + 0.62, 0.52], [q * 0.17, y + 0.8, 0.4], [q * 0.27, y + 0.66, 0.3], [q * 0.25, y + 0.5, 0.42]], [0.055, 0.045, 0.03, 0.01], '#e8dcc0', 6); }
      // 風鬃：沿著脖子與背，風一吹就動
      if (!kind) for (let i = 0; i < 13; i++) { const u = i / 12, z = 0.74 - u * 1.25, yy = y + (u < 0.35 ? 0.86 - u * 1.55 : 0.3 - (u - 0.35) * 0.08), l = 0.34 - u * 0.14, f: V[] = [[0, yy, z + 0.06], [0, yy, z - 0.07], [0.03, yy + l, z - 0.2]]; m.face(f, '#f0c870', 0.1, 'toon', [0, 0, 0.8]); m.face([...f].reverse(), '#e0b060', 0.1, 'toon', [0.8, 0, 0]); }
      m.tube([[0, y + 0.1, -0.56 * s], [0, y + 0.02, -0.74 * s], [0, y - 0.24 * s, -0.8 * s]], [0.05, 0.04, 0.01], kind ? w : '#f0c870', 5);
    });
    this.mesh = { deerBody: inst(body(0), beasts), goatBody: inst(body(1), beasts), leg: inst(geo((m) => m.tube([[0, 0, 0], [0, -0.45, 0.03], [0, -0.92, 0], [0, -0.98, 0.05]], [0.085, 0.05, 0.035, 0.05], '#e8dccc', 6)), beasts * 4),
      ball: inst(geo((m) => m.lathe([[0.001, -0.34], [0.24, -0.25], [0.35, 0], [0.24, 0.25], [0.001, 0.34]], (i, j) => ((i + j) % 2 ? '#b88a58' : '#8a6040'), 12)), 16), crawl: inst(geo((m) => { m.at(0, 0.2, 0, () => { for (let i = 0; i < 6; i++) { const z = -0.38 + i * 0.13, q = 0.25 * Math.sin(((i + 0.8) / 6.6) * Math.PI); m.lathe([[q * 0.4, -0.1], [q, 0.02], [q * 0.94, 0.1], [0.001, 0.2]].map(([a, b]) => [a!, b!] as [number, number]), i % 2 ? '#b88a58' : '#8a6040', 9, 1, 0.5); void z; } m.lathe([[0.3, -0.12], [0.33, 0], [0.24, 0.16], [0.001, 0.24]], (i, j) => (j % 2 ? '#b88a58' : '#9a6c48'), 10, 1, 1.5); }); m.at(0, 0.14, 0.46, () => m.lathe([[0.1, -0.08], [0.11, 0.02], [0.04, 0.12]], '#d8b890', 7, 1, 1.4)); }), 16),
      bird: inst(geo((m) => m.at(0, 0, 0, () => { m.lathe([[0.001, -0.17], [0.03, -0.1], [0.045, 0], [0.034, 0.08], [0.03, 0.11], [0.001, 0.16]], '#ffffff', 6, 1, 0.9); m.box(0, -0.17, 0, 0.07, 0.11, 0.008, '#e0d8d0', 0, 'fb'); }, 0, Math.PI / 2)), 30), wing: inst(geo((m) => { m.face([[0, 0, 0.07], [0.26, 0.02, 0], [0.2, 0, -0.1], [0, 0, -0.08]], '#ffffff'); m.face([[0, 0, -0.08], [0.2, 0, -0.1], [0.26, 0.02, 0], [0, 0, 0.07]], '#d8d0c8'); }), 60), flame: inst(geo((m) => { void m; m.lathe([[0.001, 0], [0.16, 0.1], [0.13, 0.28], [0.001, 0.62]], (i) => ['#fff0b0', '#ffc050', '#ff8a30'][i]!, 7); }), 40, many.glow), puff: inst(geo((m) => m.lathe([[0.001, -0.5], [0.42, -0.24], [0.5, 0.1], [0.3, 0.42], [0.001, 0.5]], '#ffffff', 7)), 90) };
    this.mesh.puff.castShadow = this.mesh.bird.castShadow = this.mesh.wing.castShadow = false;
    for (const c of camps) {
      const y = wild(c.x, c.z), g = shape((m) => {
        for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; m.at(Math.cos(a) * 0.52, 0.06, Math.sin(a) * 0.52, () => m.lathe([[0.001, -0.12], [0.16, 0], [0.1, 0.13], [0.001, 0.15]], i % 2 ? '#9a8c80' : '#857a72', 6)); }
        for (let i = 0; i < 5; i++) { const a = i * 1.257; m.tube([[Math.cos(a) * 0.36, 0.04, Math.sin(a) * 0.36], [Math.cos(a + 2.9) * 0.08, 0.34, Math.sin(a + 2.9) * 0.08]], 0.055, '#4a3228', 5); }
        const yaw = (c.yaw * Math.PI) / 180; for (const [sx, sz] of c.seats) { const dx = sx - c.x, dz = sz - c.z, h = wild(sx, sz) - y, a = Math.atan2(dx, dz); m.at(dx * 1.04, h + 0.2, dz * 1.04, () => { m.at(0, 0, 0, () => m.lathe([[0.001, -0.62], [0.2, -0.6], [0.21, 0.6], [0.001, 0.62]], (i) => (i === 1 ? '#6f4c36' : '#d8b080'), 9), 0, 0, Math.PI / 2); }, a); }
        // 葉棚：兩根撐起來的大葉子
        const bx = -Math.sin(yaw) * 3.6, bz = -Math.cos(yaw) * 3.6, by = wild(c.x + bx, c.z + bz) - y; m.at(bx, by, bz, () => { for (const s of [-1, 1]) m.tube([[s * 1.5, -0.1, 0.9], [s * 1.35, 1.9, 0.8]], 0.05, '#6a4a34', 5); m.tube([[-1.6, 1.86, 0.8], [1.6, 1.86, 0.8]], 0.045, '#6a4a34', 5); for (let i = 0; i < 6; i++) { const x = -1.5 + i * 0.6, q: V[] = [[x - 0.34, 0.02, -1.1], [x + 0.34, 0.02, -1.1], [x + 0.36, 1.92 + (i % 2) * 0.05, 1.0], [x - 0.36, 1.92 + (i % 2) * 0.05, 1.0]]; m.face(q, mix(['#8fa04a', '#a8a850', '#7f9444'][i % 3]!, '#c8a050', m.r.next() * 0.3), 0.04, 'toon', [0, 0, 0.1, 0.1]); m.face([...q].reverse(), '#6a7038', 0.05, 'toon', [0.1, 0.1, 0, 0]); } m.box(-0.5, 0.1, -0.1, 0.8, 0.16, 1.6, '#c8a070', 0.05, 'fblrt'); m.box(0.7, 0.2, 0.1, 0.5, 0.42, 0.4, '#8a5a3a', 0.05, 'fblrt'); m.at(0.72, 0.42, 0.1, () => m.lathe([[0.14, 0], [0.16, 0.16], [0.001, 0.2]], '#b9603a', 8)); }, yaw);
        m.at(-0.3, 0, 0, () => { m.tube([[0, 0.75, -0.5], [0, 0.8, 0.5]], 0.02, '#5a4438', 4); for (const s of [-0.5, 0.5]) m.tube([[-0.05, 0, s], [0, 0.8, s]], 0.025, '#5a4438', 4); });
      }, 80, true);
      g.position.set(c.x, y, c.z); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = (o as THREE.Mesh).material === many.toon && !low; }); root.add(g); this.tents.push(g);
    }
  }

  update(dt: number, town: Town, eye: THREE.Vector3, sound: Sound, night: number, out: number, road?: Happen): void {
    this.t += dt; this.titan.update(dt, town.titan, eye, sound, night, out); for (const q of this.tents) q.visible = out > 0.01 && Math.hypot(q.position.x - eye.x, q.position.z - eye.z) < (this.low ? 130 : 260);
    const X = this.mesh, c = new THREE.Color(), set = (m: THREE.InstancedMesh, x: number, y: number, z: number, rx: number, ry: number, rz: number, s: number | [number, number, number] = 1, col?: string) => { if (m.count >= m.instanceMatrix.count) return; if (col && m.instanceColor) m.setColorAt(m.count, c.set(col)); m.setMatrixAt(m.count++, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? S.setScalar(s) : S.set(...s))); };
    for (const m of Object.values(X)) m.count = 0;
    const p = town.player, noisy = p.crouched > 0.5 ? 6 : Math.hypot(p.vel[0], p.vel[2]) > 4 || p.mode === 'glide' ? 19 : 12;
    // ---- 營火：晚上火大，白天只剩一縷煙 ----
    let hot = 140; air.fire.value.w = 0;
    if (out > 0.01) for (const q of this.camps) { const d = Math.hypot(q.x - eye.x, q.z - eye.z); if (d > 520) continue; if (d < hot) { hot = d; air.fire.value.set(q.x, q.z, wild(q.x, q.z) + 0.5, (0.12 + night * 1.5) * (1 - town.rain * 0.5)); } const y = wild(q.x, q.z), k = (0.45 + night * 0.75) * (1 - town.rain * 0.5); if (d < 260) for (let i = 0; i < 4; i++) { const f = 1 + 0.25 * Math.sin(this.t * (9 + i * 2.3) + i * 2 + q.x); set(X.flame, q.x + Math.cos(i * 2.1) * 0.12 * (i ? 1 : 0), y + 0.1, q.z + Math.sin(i * 2.1) * 0.12 * (i ? 1 : 0), 0.1 * Math.sin(this.t * 5 + i), i, 0.1 * Math.cos(this.t * 4 + i), [k * (i ? 0.7 : 1.15), k * f * (i ? 0.8 : 1.3), k * (i ? 0.7 : 1.15)]); } const n = this.low ? 6 : 11; for (let i = 0; i < n; i++) { const u = (this.t * 0.045 + i / n) % 1, w = town.wind * 9 * u * u; set(X.puff, q.x + w + Math.sin(i * 3 + this.t * 0.3) * 0.8 * u, y + 1 + u * 19, q.z + w * 0.4 + Math.cos(i * 2.2 + this.t * 0.24) * 0.8 * u, u * 2, i, 0, (0.35 + u * 2.6) * Math.min(1, (1 - u) * 2.2, u * 9), night > 0.5 ? '#5a5a6a' : '#d8cfc4'); } }
    if (out > 0.02) {
      // ---- 獸群：整群一起移動，一起逃 ----
      for (const h of this.herds) {
        const far = Math.hypot(h.x - eye.x, h.z - eye.z); if (far > (this.low ? 190 : 330)) continue;
        h.rest -= dt; h.flee = Math.max(0, h.flee - dt);
        const tame = h.kind === 0 && (road?.trust ?? 0) >= town.day; let scare = 99; for (const b of h.list) scare = Math.min(scare, Math.hypot(b.x - eye.x, b.z - eye.z)); const big = Math.hypot(town.titan.x - h.x, town.titan.z - h.z) < 34;
        if ((scare < (tame ? 0 : noisy) && Math.abs(eye.y - wild(eye.x, eye.z)) < 22) || big) { const sx = big ? town.titan.x : eye.x, sz = big ? town.titan.z : eye.z, l = Math.hypot(h.x - sx, h.z - sz) || 1; if (h.flee <= 0) for (let i = 0; i < 5; i++) setTimeout(() => sound('step-dirt-1', 0.7, P.set(h.x, wild(h.x, h.z), h.z).clone(), 0.7 + Math.random() * 0.3), i * 90); h.flee = 3.2; h.gx = h.x + ((h.x - sx) / l) * 46; h.gz = h.z + ((h.z - sz) / l) * 46; if (this.bad(h.gx, h.gz, h.kind)) { const a = Math.atan2(h.gz - h.z, h.gx - h.x) + (h.list[0]!.c > 0.5 ? 1.5 : -1.5); h.gx = h.x + Math.cos(a) * 40; h.gz = h.z + Math.sin(a) * 40; if (this.bad(h.gx, h.gz, h.kind)) { h.gx = h.home[0]; h.gz = h.home[1]; } } h.rest = 14; }
        else if (h.rest < 0) { h.rest = 16 + h.list[0]!.c * 22; const a = (this.t * 1.7 + h.home[0]) % TAU, x = h.home[0] + Math.cos(a) * 26, z = h.home[1] + Math.sin(a) * 26; if (!this.bad(x, z, h.kind)) { h.gx = x; h.gz = z; } }
        const dx = h.gx - h.x, dz = h.gz - h.z, d = Math.hypot(dx, dz), v = h.flee > 0 ? 9.5 : d > 1 ? 1.1 : 0; if (d > 0.5) { h.x += (dx / d) * Math.min(d, v * dt); h.z += (dz / d) * Math.min(d, v * dt); }
        apart(h.list, h.kind ? 1.7 : 2.2, dt);
        for (const b of h.list) {
          const tx = h.x + b.ox, tz = h.z + b.oz, ex = tx - b.x, ez = tz - b.z, e = Math.hypot(ex, ez), want = h.flee > 0 ? Math.min(11, e * 1.4 + 2) : e > 1.2 ? Math.min(1.5, e * 0.5) : 0; b.v += (want - b.v) * Math.min(1, dt * (h.flee > 0 ? 5 : 2)); b.t += dt * (0.6 + b.v * 1.15);
          if (b.v > 0.15) { const a = Math.atan2(ex, ez); b.yaw += Math.atan2(Math.sin(a - b.yaw), Math.cos(a - b.yaw)) * Math.min(1, dt * 5); b.x += Math.sin(b.yaw) * b.v * dt; b.z += Math.cos(b.yaw) * b.v * dt; }
          const near = Math.hypot(b.x - eye.x, b.z - eye.z), watch = !tame && scare < noisy * 2 && h.flee <= 0 && b.c > 0.4; b.eat += ((b.v < 0.2 && !watch && Math.sin(this.t * 0.25 + b.c * 30) > -0.3 ? 1 : 0) - b.eat) * Math.min(1, dt * 1.6); if (watch && b.v < 0.2) { const a = Math.atan2(eye.x - b.x, eye.z - b.z); b.yaw += Math.atan2(Math.sin(a - b.yaw), Math.cos(a - b.yaw)) * Math.min(1, dt * 1.2); }
          const y = (b.y = Math.max(wild(b.x, b.z), WATER - 0.2)), s = (h.kind ? 0.95 : 1) * (0.82 + b.c * 0.3), run = Math.min(1, b.v / 6), hop = run * Math.abs(Math.sin(b.t * 2.4)) * 0.28, tone = h.kind ? ['#cfc4b8', '#a8988c', '#8a7c74'][Math.floor(b.c * 2.99)]! : ['#c98a54', '#b9744a', '#d8a870', '#8f5a40'][Math.floor(b.c * 3.99)]!, cos = Math.cos(b.yaw), sin = Math.sin(b.yaw);
          set(h.kind ? X.goatBody : X.deerBody, b.x, y + hop, b.z, b.eat * 0.5 + run * Math.sin(b.t * 2.4) * 0.16, b.yaw, 0, s, tone);
          if (near < (this.low ? 60 : 140)) for (let k = 0; k < 4; k++) { const lx = (k % 2 ? 0.14 : -0.14) * s * (h.kind ? 0.8 : 1), lz = (k < 2 ? 0.34 : -0.38) * s * (h.kind ? 0.72 : 1), w = b.v > 0.2 ? Math.sin(b.t * (run > 0.4 ? 4.8 : 4) + (run > 0.4 ? (k < 2 ? 0 : 2.4) : [0, 3.14, 3.14, 0][k]!)) * (0.35 + run * 0.55) : 0; set(X.leg, b.x + lx * cos + lz * sin, y + hop + (h.kind ? 0.6 : 0.97) * s, b.z - lx * sin + lz * cos, w, b.yaw, 0, [s, s * (h.kind ? 0.62 : 1), s], tone); }
        }
      }
      // ---- 路上的小風鬃與偷包袱的滾甲獸 ----
      const r = road?.now, o = r?.body;
      if (r?.kind === 'calf' && o && Math.hypot(o.x - eye.x, o.z - eye.z) < 130) {
        const s = 0.58, run = Math.min(1, o.v / 5), shake = r.work < 3 ? Math.sin(this.t * 19) * 0.03 * (Math.sin(this.t * 1.1) > 0.5 ? 1 : 0) : 0, hop = run * Math.abs(Math.sin(this.t * 8)) * 0.24, down = r.work < 3 ? 0.3 : 0, c9 = Math.cos(o.yaw), s9 = Math.sin(o.yaw);
        set(X.deerBody, o.x + shake, o.y + hop - down, o.z, r.work < 3 ? 0.1 : 0, o.yaw, 0, s, '#dca878'); for (let k = 0; k < 4; k++) { const lx = (k % 2 ? 0.14 : -0.14) * s, lz = (k < 2 ? 0.34 : -0.38) * s; set(X.leg, o.x + lx * c9 + lz * s9 + shake, o.y + hop + 0.97 * s - down, o.z - lx * s9 + lz * c9, run ? Math.sin(this.t * 16 + (k < 2 ? 0 : 2.4)) * 0.8 : (k < 2 ? -0.9 : 0.9), o.yaw, 0, s, '#dca878'); }
      }
      if (r?.kind === 'thief' && o) { const roll = r.stage === 'busy' && o.v > 1.8; if (roll) set(X.ball, o.x, o.y + 0.36, o.z, this.t * o.v * 2.6, o.yaw, 0, 1.15); else if (r.stage !== 'won' && r.stage !== 'kept') set(X.crawl, o.x, o.y, o.z, 0, o.yaw, Math.sin(this.t * 9) * 0.05, 1.15); }
      // ---- 滾甲獸：靠近就縮成一顆球往低處滾 ----
      for (const b of this.rolls) {
        const d = Math.hypot(b.x - eye.x, b.z - eye.z); if (d > 120) { if (Math.hypot(b.x - b.home[0], b.z - b.home[1]) > 40) { [b.x, b.z] = b.home; b.vx = b.vz = 0; } continue; }
        if (d < noisy * 0.55) { if (b.r <= 0) { sound('lid', 0.6, P.set(b.x, eye.y - 1, b.z).clone(), 1.5); b.vx = ((b.x - eye.x) / (d || 1)) * 3.5; b.vz = ((b.z - eye.z) / (d || 1)) * 3.5; } b.r = 5; }
        b.r = Math.max(0, b.r - dt); const h = wild(b.x, b.z), e = 0.5;
        if (b.r > 0) { b.vx -= ((wild(b.x + e, b.z) - h) / e) * 11 * dt; b.vz -= ((wild(b.x, b.z + e) - h) / e) * 11 * dt; const f = Math.exp(-0.7 * dt); b.vx *= f; b.vz *= f; const v = Math.hypot(b.vx, b.vz); if (v > 11) { b.vx *= 11 / v; b.vz *= 11 / v; } if (v > 1.5) b.r = Math.max(b.r, 1.5); b.a += v * dt * 2.9; if (v > 0.1) { const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt; if (beyond(nx, nz) < 3 || wild(nx, nz) < WATER) { b.vx *= -0.4; b.vz *= -0.4; } else { b.x = nx; b.z = nz; } } set(X.ball, b.x, h + 0.34, b.z, b.a, Math.atan2(b.vx, b.vz), 0, 1 + b.c * 0.3); }
        else { const a = b.c * TAU + this.t * 0.06; if (Math.sin(this.t * 0.4 + b.c * 20) > 0) { b.x += Math.sin(a) * 0.3 * dt; b.z += Math.cos(a) * 0.3 * dt; } b.vx = b.vz = 0; set(X.crawl, b.x, h, b.z, 0, a, Math.sin(this.t * 6 + b.c * 9) * 0.04, 1 + b.c * 0.3); }
      }
      // ---- 草叢裡被驚起的鳥：有沒有、是哪一種、幾隻，都由規則決定 ----
      const pace = Math.hypot(p.vel[0], p.vel[2]), loud = p.mode !== 'walk' || pace < 0.5 ? 0 : p.crouched > 0.5 ? 0.4 : pace > 4 ? 1.6 : 1;
      for (const q of this.coveys.step(dt, eye.x, eye.z, loud, town.day, town.hour, town.rain)) {
        const f = FLIGHT[q.kind], r = new Rng(q.seed), y = wild(q.x, q.z), away = Math.atan2(q.x - eye.x, q.z - eye.z) + r.range(-0.9, 0.9), n = this.low ? Math.ceil(q.n * 0.6) : q.n; sound('flap', f.loud * Math.min(1.5, 0.55 + n * 0.08), P.set(q.x, y + 1, q.z).clone(), f.pitch * r.range(0.9, 1.1));
        for (let i = 0; i < n && this.burst.length < 30; i++) { const a = away + r.range(-f.fan, f.fan), v = f.v * r.range(0.8, 1.2), d = r.range(0.2, 0.5 + n * 0.17), e = r.range(0, TAU), x = q.x + Math.sin(e) * d, z = q.z + Math.cos(e) * d; this.burst.push({ p: new THREE.Vector3(x, Math.max(wild(x, z), WATER) + 0.25, z), v: new THREE.Vector3(Math.sin(a) * v, f.up * r.range(0.75, 1.25), Math.cos(a) * v), t: -r.range(0, f.ragged), s: f.size * r.range(0.9, 1.1), c: f.tint[r.int(0, f.tint.length - 1)]!, flap: f.flap * r.range(0.9, 1.1), turn: r.range(-1, 1) * f.turn, rise: f.rise, out: f.last }); }
      }
    }
    this.last.copy(eye);
    for (let i = this.burst.length - 1; i >= 0; i--) {
      const b = this.burst[i]!; b.t += dt; if (b.t > b.out) { this.burst.splice(i, 1); continue; } if (b.t < 0) continue;
      const w = b.turn * Math.sin(b.t * 1.3 + b.s * 20) * dt, c9 = Math.cos(w), s9 = Math.sin(w), vx = b.v.x * c9 + b.v.z * s9; b.v.z = b.v.z * c9 - b.v.x * s9; b.v.x = vx; b.p.addScaledVector(b.v, dt); b.v.y += (b.rise - b.v.y) * dt * 0.7; const low = wild(b.p.x, b.p.z) + 0.5; if (b.p.y < low) { if (b.rise < 0) { this.burst.splice(i, 1); continue; } b.p.y = low; }
      // 拍幾下、滑一段
      const yaw = Math.atan2(b.v.x, b.v.z), glide = Math.sin(b.t * 2.1 + i) > 0.55 && b.t > 1.2, f = glide ? 0.18 : Math.sin(b.t * b.flap + i * 2) * 0.9; for (const s of [0, 1]) set(X.wing, b.p.x, b.p.y, b.p.z, 0, yaw + s * Math.PI, s ? -f : f, b.s, b.c[0]); set(X.bird, b.p.x, b.p.y, b.p.z, -Math.atan2(b.v.y, Math.hypot(b.v.x, b.v.z)) * 0.6, yaw, 0, b.s, b.c[1]);
    }
    for (const m of Object.values(X)) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    void land;
  }
  private bad(x: number, z: number, kind: 0 | 1): boolean { const b = biome(x, z); return beyond(x, z) < 14 || mouthAt(x, z, 2) !== null || wild(x, z) < WATER + 0.3 || b.forest > 0.5 || (kind ? b.high < 0.5 : b.high > 0.3) || Math.hypot(x - 100, z + 40) > 430; }
}
