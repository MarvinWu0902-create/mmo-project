import { BANDS, CROWN, crownTop, TOWER, WARDEN, type Warden } from '@hengmu/core';
import * as THREE from 'three';
import { air, many } from '../look.ts';
import { shape } from './gear.ts';
import { mix, type Mason, type V } from './masonry.ts';

const TAU = Math.PI * 2, hash = (n: number): number => { const s = Math.sin(n * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); }, UP = new THREE.Vector3(0, 1, 0), BARK = '#6f4c42', PALE = '#c89c70', DARK = '#3c2a30', AMBER = '#ffb648';
const shard = (m: Mason, w: number, h: number, c: string): void => { const t: V = [w * 0.3, h, 0]; m.face([[-w, 0, w * 0.7], [w, 0, w * 0.7], t], c); m.face([[w, 0, -w * 0.7], [-w, 0, -w * 0.7], t], mix(c, DARK, 0.3)); m.face([[w, 0, w * 0.7], [w, 0, -w * 0.7], t], mix(c, DARK, 0.15)); m.face([[-w, 0, -w * 0.7], [-w, 0, w * 0.7], t], mix(c, '#fff0d0', 0.12)); };

/** 數輪者的樣子：斷木堆成的身體、一張磨得很光滑的臉、樹根絞成的手，以及他敲出來的年輪與震波。 */
export class WardenView {
  readonly root = new THREE.Group(); private readonly rig = new THREE.Group(); private readonly pivot = new THREE.Group();
  private readonly torso: THREE.Group; private readonly head: THREE.Group; private readonly hands: THREE.Group[]; private readonly bones: THREE.Group[]; private readonly legs: THREE.Group[]; private readonly core: THREE.Object3D; private readonly cracks: THREE.Object3D[] = [];
  private readonly waves: THREE.Group[] = []; private readonly bands: { o: THREE.Mesh; k: { value: number } }[] = []; private readonly spikes: THREE.Group[] = []; private readonly halo: THREE.Mesh;
  private readonly at = { hand: [new THREE.Vector3(-2, 1, 1), new THREE.Vector3(2, 1, 1)], chest: new THREE.Vector3(0, 3.4, 0), head: new THREE.Vector3(0, 4.5, 0.8) }; private t = 0; private burst = 9; private shown: number[] = []; flash = 0; private jolt = 0; private stride = 0;
  constructor(parent: THREE.Object3D, low: boolean) {
    parent.add(this.root); this.root.add(this.rig); this.rig.add(this.pivot); const P = this.pivot, add = (g: THREE.Group): THREE.Group => { for (const o of g.children) { o.castShadow = !low && (o as THREE.Mesh).material === many.toon; o.frustumCulled = false; } P.add(g); return g; };
    // 身體：一截斷掉的樹幹，胸前的斷面看得到年輪，背上全是木茬與苔
    this.torso = add(shape((m) => {
      m.lathe([[0.001, -0.5], [0.75, -0.4], [1.05, 0.2], [1.12, 1], [1.3, 1.9], [1.1, 2.5], [0.5, 2.85], [0.001, 2.9]], (i, j) => mix(mix(BARK, DARK, ((j * 3 + i) % 4) * 0.13), '#7f8c4a', i > 3 && hash(i * 9 + j) > 0.45 ? 0.5 : 0), 11, 1, 0.86);
      for (let i = 0; i < 26; i++) { const a = Math.PI + (hash(i) - 0.5) * 3, y = 0.2 + hash(i + 30) * 2.5, r = 1.02 + 0.16 * Math.sin(y * 2); m.at(Math.sin(a) * r, y, Math.cos(a) * r * 0.86, () => shard(m, 0.13 + hash(i + 5) * 0.14, 0.7 + hash(i + 8) * 1.3, mix('#8a5f4c', PALE, hash(i + 2) * 0.7)), a, 0.9 + hash(i + 60) * 0.5); }
      // 胸前的年輪
      m.at(0, 1.55, 0.98, () => { for (let r = 0; r < 5; r++) m.lathe([[0.84 - r * 0.16, 0.02 + r * 0.012], [0.7 - r * 0.16, 0.03 + r * 0.012]], r % 2 ? '#a87850' : '#d8b080', 16); }, 0, Math.PI / 2 - 0.08);
      for (const s of [-1, 1]) m.at(s * 1.28, 2.25, 0, () => { m.lathe([[0.001, -0.55], [0.5, -0.35], [0.62, 0.05], [0.42, 0.42], [0.001, 0.52]], (i) => mix(BARK, PALE, i * 0.12), 9); for (let i = 0; i < 4; i++) m.at(s * (0.1 + i * 0.1), 0.25, (i - 1.5) * 0.24, () => shard(m, 0.12, 0.6 + hash(i + s) * 0.5, PALE), 0, 0, -s * (0.3 + i * 0.16)); });
      // 走上來的人掛在他身上的木牌
      for (let i = 0; i < 7; i++) { const a = -1.1 + i * 0.36, x = Math.sin(a) * 1.12, z = Math.cos(a) * 1, l = 0.24 + hash(i) * 0.3; m.tube([[x, 0.62, z], [x * 1.03, 0.62 - l, z * 1.03]], 0.014, '#d8c8a0', 3); m.at(x * 1.04, 0.5 - l, z * 1.04, () => m.box(0, 0, 0, 0.17, 0.26, 0.03, mix('#d8bc90', '#9a7a58', hash(i + 9)), 0.05, 'fblrtd'), a); }
    }, 21, true));
    this.core = shape((m) => m.at(0, 1.55, 1.05, () => m.lathe([[0.17, 0], [0.12, 0.05], [0.001, 0.08]], AMBER, 9, 1, 1, 'glow'), 0, Math.PI / 2 - 0.08), 1, false); this.torso.add(this.core);
    for (let k = 0; k < 2; k++) { const g = shape((m) => { for (let i = 0; i < 6; i++) { const a = (i + k * 0.5) * 1.05 + k, r0 = 0.22, r1 = 0.95; let p: V = [Math.cos(a) * r0, 1.55 + Math.sin(a) * r0, 1.08]; for (let j = 1; j < 5; j++) { const r = r0 + ((r1 - r0) * j) / 4, b = a + (hash(i * 5 + j + k) - 0.5) * 0.5, q: V = [Math.cos(b) * r, 1.55 + Math.sin(b) * r, 1.07 - r * r * 0.16]; m.face([[p[0] - 0.02, p[1] - 0.02, p[2]], [q[0] + 0.03, q[1] - 0.01, q[2]], [q[0] - 0.02, q[1] + 0.03, q[2]], [p[0] - 0.02, p[1] + 0.03, p[2]]], AMBER, 0, 'glow'); p = q; } } }, 3, false); g.visible = false; this.torso.add(g); this.cracks.push(g); }
    // 臉：被風磨了三百年，只剩兩道縫
    this.head = add(shape((m) => {
      m.lathe([[0.001, -0.72], [0.3, -0.6], [0.5, -0.2], [0.56, 0.2], [0.44, 0.56], [0.001, 0.7]], (i, j) => (j < 3 || j > 9 ? mix('#e0c49c', '#c8a47c', (i % 2) * 0.35) : mix(BARK, DARK, (j % 2) * 0.2)), 12, 1, 0.92);
      for (const s of [-1, 1]) { m.at(s * 0.19, 0.08, 0.5, () => { m.box(0, 0, 0, 0.1, 0.3, 0.06, DARK, 0, 'flrtd'); m.box(0, -0.02, 0.035, 0.05, 0.2, 0.02, AMBER, 0, 'f', 'glow'); }, s * 0.35, 0, s * 0.18); m.tube([[s * 0.42, 0.3, 0.1], [s * 0.8, 0.72, 0], [s * 0.86, 1.3, -0.2], [s * 1.2, 1.7, -0.3]], [0.13, 0.1, 0.07, 0.015], '#8a6450', 6); m.tube([[s * 0.84, 1.1, -0.14], [s * 0.6, 1.5, 0]], [0.06, 0.012], '#8a6450', 5); }
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; m.at(Math.sin(a) * 0.34, 0.42, Math.cos(a) * 0.3, () => shard(m, 0.1, 0.5 + hash(i + 3) * 0.55, mix('#8a5f4c', PALE, hash(i))), a, 0.25); }
      for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.085, l = 0.3 + hash(i + 11) * 0.5; const q: V[] = [[x - 0.04, -0.5, 0.36 - Math.abs(x) * 0.3], [x + 0.04, -0.5, 0.36 - Math.abs(x) * 0.3], [x, -0.5 - l, 0.34]]; m.face(q, '#8f9a58', 0.06); m.face([...q].reverse(), '#7a8448', 0.06); }
    }, 22, true));
    this.hands = [-1, 1].map((s) => add(shape((m) => { m.lathe([[0.001, -0.42], [0.42, -0.3], [0.56, 0.05], [0.4, 0.4], [0.001, 0.5]], (i, j) => mix(BARK, PALE, 0.15 + ((i + j) % 3) * 0.12), 9); for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4; m.tube([[Math.sin(a) * 0.36, 0, 0.36 * Math.cos(a)], [Math.sin(a) * 0.62, 0.08, 0.66 * Math.cos(a)], [Math.sin(a) * 0.7, -0.3, 0.9 * Math.cos(a)]], [0.17, 0.14, 0.03], mix(BARK, PALE, 0.25), 6); } void s; }, 23, true)));
    const limb = (r: number, seed: number): THREE.Group => add(shape((m) => { for (let k = 0; k < 3; k++) m.tube(Array.from({ length: 7 }, (_, i): V => { const a = i * 0.9 + k * 2.1, q = r * 0.42; return [Math.cos(a) * q, i / 6, Math.sin(a) * q]; }), Array.from({ length: 7 }, (_, i) => r * (0.62 + 0.12 * Math.sin(i * 1.7 + k))), mix(BARK, k === 1 ? '#8f9a58' : PALE, 0.12 + k * 0.1), 6); }, seed, true));
    this.bones = [limb(0.44, 31), limb(0.38, 32), limb(0.44, 33), limb(0.38, 34)];
    this.legs = [-1, 1].map((s) => add(shape((m) => { m.lathe([[0.62, -0.02], [0.66, 0.22], [0.48, 0.6], [0.46, 1.2], [0.56, 1.7], [0.001, 1.9]], (i, j) => mix(BARK, DARK, ((i + j) % 3) * 0.14), 9); for (let i = 0; i < 4; i++) { const a = -0.7 + i * 0.46; m.tube([[Math.sin(a) * 0.5, 0.2, Math.cos(a) * 0.5], [Math.sin(a) * 1, 0.05, Math.cos(a) * 1]], [0.2, 0.06], BARK, 5); } void s; }, 24, true)));
    // 震波：一圈往外跑的木茬
    for (let i = 0; i < 4; i++) { const g = shape((m) => { for (let k = 0; k < 54; k++) { const a = (k / 54) * TAU; m.at(Math.sin(a), 0, Math.cos(a), () => { const h = 0.35 + hash(k) * 0.4, w = 0.05, c = mix('#8a5f4c', PALE, hash(k + 3)); m.face([[-w, 0, 0], [w, 0, 0], [0, h, 0.03]], c); m.face([[w, 0, 0], [-w, 0, 0], [0, h, 0.03]], c); }, a); } for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU, b = ((k + 1) / 40) * TAU, q = 0.96; m.face([[Math.sin(a) * q, 0.05, Math.cos(a) * q], [Math.sin(a), 0.05, Math.cos(a)], [Math.sin(b), 0.05, Math.cos(b)], [Math.sin(b) * q, 0.05, Math.cos(b) * q]], '#ffd890', 0, 'glow'); } }, 3, false); g.visible = false; for (const o of g.children) o.frustumCulled = false; this.root.add(g); this.waves.push(g); }
    // 會亮起來的五圈年輪，以及從裡面刺出來的木茬
    BANDS.forEach(([r0, r1], n) => {
      const N = 64, W = 4, p: number[] = [], uv: number[] = [], ix: number[] = []; for (let j = 0; j <= W; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, r = r0 + 0.12 + ((r1 - r0 - 0.24) * j) / W; p.push(Math.sin(a) * r, crownTop(r) + 0.07, Math.cos(a) * r); uv.push(i / N, j / W); if (i && j) { const b = j * (N + 1) + i; ix.push(b - N - 2, b - 1, b - N - 1, b - N - 1, b - 1, b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const k = { value: 0 };
      const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: k, uTime: air.time }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform float uK, uTime; void main(){ float e = pow(abs(vUv.y - 0.5) * 2.0, 6.0), r = 0.5 + 0.5 * sin(vUv.y * 38.0 + sin(vUv.x * 60.0) * 0.6), p = 0.75 + 0.25 * sin(uTime * (5.0 + uK * 14.0)); gl_FragColor = vec4(mix(mix(vec3(0.5, 0.03, 0.02), vec3(0.95, 0.13, 0.02), uK * 0.7 + r * 0.3), vec3(1.0, 0.72, 0.25), e), (0.5 + 0.3 * uK + 0.12 * r + e * 0.5) * min(1.0, uK * 4.0) * p);\n#include <colorspace_fragment>\n }' })); o.position.set(TOWER.x, 0, TOWER.z); o.frustumCulled = false; o.renderOrder = 2; o.visible = false; this.root.add(o); this.bands.push({ o, k });
      const q = shape((m) => { const c = Math.round(26 + n * 22); for (let i = 0; i < c; i++) { const a = (i / c) * TAU + hash(i + n) * 0.1, r = r0 + 0.4 + hash(i * 3 + n) * (r1 - r0 - 0.8); m.at(Math.sin(a) * r, 0, Math.cos(a) * r, () => shard(m, 0.16 + hash(i) * 0.16, 1.1 + hash(i + 7) * 1.5, mix('#8a5f4c', PALE, hash(i + 5))), a, (hash(i + 2) - 0.5) * 0.6, (hash(i + 4) - 0.5) * 0.6); } }, 7, false); q.position.set(TOWER.x, crownTop((r0 + r1) / 2) - 0.1, TOWER.z); q.visible = false; for (const z of q.children) { z.frustumCulled = false; z.castShadow = false; } this.root.add(q); this.spikes.push(q);
    });
    // 陪他數完以後，塔頂又亮了：從城裡抬頭看得見
    { const p: number[] = [], ix: number[] = [], N = 40; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU; for (const [r, y] of [[24.6, 0], [24.6, 3.4], [25.4, 7], [25.4, 8]] as const) p.push(Math.sin(a) * r, y, Math.cos(a) * r); if (i) { const b = i * 4; for (const o of [0, 2]) ix.push(b - 4 + o, b + o, b - 3 + o, b + o, b + 1 + o, b - 3 + o); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); this.halo = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffcf70', fog: false, side: THREE.DoubleSide })); this.halo.position.set(TOWER.x, CROWN.y + 1, TOWER.z); this.halo.frustumCulled = false; this.halo.visible = false; parent.add(this.halo); }
    this.kindle(); this.root.visible = false;
  }
  /** 砸地與橫掃會落在哪裡：地上先出現一塊影子，變紅就是方向已經鎖定。 */
  private readonly zone = ((): { o: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; p: THREE.BufferAttribute } => {
    const R = 10, S = 44, ix: number[] = [], at: number[] = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const a = (i / S) * TAU, r = (j / R) * 8.4; at.push(Math.sin(a) * r, Math.cos(a) * r); if (i && j) { const b = j * (S + 1) + i; ix.push(b - S - 2, b - 1, b - S - 1, b - S - 1, b - 1, b); } }
    const g = new THREE.BufferGeometry(), p = new THREE.Float32BufferAttribute(new Float32Array((at.length / 2) * 3), 3); g.setAttribute('position', p); g.setAttribute('at', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(ix);
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, lock: { value: 0 }, arm: { value: 1 }, far: { value: 4 }, sweep: { value: 0 } },
      vertexShader: 'attribute vec2 at; varying vec2 q; void main(){ q = at; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 q; uniform float k, lock, arm, far, sweep;
        void main(){ float a; if (sweep > 0.5) { float r = length(q), w = atan(q.x, q.y) * arm, u = (1.5 - w) / 3.0; a = step(0.0, u) * step(u, k) * smoothstep(6.5, 6.2, r) * smoothstep(1.2, 2.6, r) * (0.45 + 0.55 * smoothstep(0.3, 0.55, fract(r * 0.9 + u * 2.0))); }
          else { float d = length(q - vec2(arm * 0.3, far)); a = max(step(d, 1.9 * k) * 0.75, smoothstep(0.14, 0.0, abs(d - 1.9))); }
          if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(0.16, 0.06, 0.09), vec3(1.0, 0.33, 0.1), lock), a * (0.5 + lock * 0.3)); }` }));
    o.frustumCulled = false; o.renderOrder = 2; o.visible = false; this.root.add(o); return { o, p };
  })();
  /** 要出手的那隻手，指節會亮起來。 */
  private embers: THREE.Group[] = [];
  private kindle(): void { this.embers = this.hands.map((h) => { const g = shape((m) => { for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4; m.at(Math.sin(a) * 0.6, 0.14, Math.cos(a) * 0.62, () => m.lathe([[0.001, -0.12], [0.16, 0], [0.001, 0.14]], AMBER, 7, 1, 1, 'glow')); } m.at(0, 0.36, 0, () => m.lathe([[0.3, 0], [0.22, 0.14], [0.001, 0.18]], AMBER, 9, 1, 1, 'glow')); for (const a of [-0.9, 0, 0.9]) m.at(Math.sin(a) * 0.5, -0.06, Math.cos(a) * 0.5, () => m.lathe([[0.001, -0.3], [0.11, 0], [0.001, 0.3]], AMBER, 6, 1, 1, 'glow')); }, 5, false); g.visible = false; for (const o of g.children) o.frustumCulled = false; h.add(g); return g; }); }
  private warn(w: Warden): void {
    const S = w.state === 'slam', W = w.state === 'sweep', tell = S ? WARDEN.slam.tell : WARDEN.sweep.tell, on = (S || W) && w.t < tell + (S ? WARDEN.slam.drop : 0.12), { o, p } = this.zone, u = o.material.uniforms; o.visible = on;
    this.embers.forEach((g, i) => { const k = (S || W) && (i ? 1 : -1) === w.arm ? Math.min(1, w.t / (tell * 0.5)) * (w.t > tell + 0.5 ? 0 : 1) : 0; g.visible = k > 0.02; g.scale.setScalar(Math.max(0.01, k * (1 + 0.15 * Math.sin(this.t * 24)))); }); if (!on) return;
    u.k!.value = Math.min(1, w.t / (tell - 0.2)); u.lock!.value = w.t > tell - 0.2 ? 1 : 0; u.arm!.value = w.arm; u.far!.value = w.reach; u.sweep!.value = W ? 1 : 0;
    const q = o.geometry.getAttribute('at'), c = Math.cos(w.yaw), s = Math.sin(w.yaw); for (let i = 0; i < p.count; i++) { const a = q.getX(i), b = q.getY(i), x = w.pos[0] + a * c + b * s, z = w.pos[2] - a * s + b * c; p.setXYZ(i, x, crownTop(Math.hypot(x - TOWER.x, z - TOWER.z)) + 0.09, z); } p.needsUpdate = true;
  }
  private bone(g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3): void { const d = b.clone().sub(a), l = d.length() || 0.01; g.position.copy(a); g.quaternion.setFromUnitVectors(UP, d.divideScalar(l)); g.scale.set(1, l, 1); }
  spike(): void { this.burst = 0; }
  update(dt: number, w: Warden, eye: THREE.Vector3, outside: boolean): void {
    this.t += dt; const calm = w.state === 'calm'; this.halo.visible = outside && calm && Math.hypot(eye.x - TOWER.x, eye.y - CROWN.y, eye.z - TOWER.z) > 70; this.halo.scale.y = 1 + 0.1 * Math.sin(this.t * 0.8);
    this.root.visible = outside && eye.y > 330 && Math.hypot(eye.x - TOWER.x, eye.z - TOWER.z) < 260; if (!this.root.visible) return;
    const roll = w.state === 'roll', curl = roll ? Math.min(1, w.t / 0.8) : 0, sway = Math.sin(this.t * 1.4) * 0.05, fast = 1 - Math.exp(-dt * (w.attacking || w.state === 'stuck' ? 34 : 9)), slow = 1 - Math.exp(-dt * 11);
    this.rig.position.set(...w.pos); const turnBy = w.yaw - this.rig.rotation.y; this.rig.rotation.y += Math.atan2(Math.sin(turnBy), Math.cos(turnBy)) * (1 - Math.exp(-dt * 14));
    const loc = (p: readonly number[]): THREE.Vector3 => { const x = p[0]! - w.pos[0], z = p[2]! - w.pos[2], c = Math.cos(w.yaw), s = Math.sin(w.yaw); return new THREE.Vector3(x * c - z * s, p[1]! - w.pos[1], x * s + z * c); };
    const L = w.limbs(), body = L.find((l) => l.part === 'body')!, hd = L.find((l) => l.part === 'head'), chest = roll && curl > 0.6 ? new THREE.Vector3(0, 2.5, 0.3) : loc(body.b), head = hd && !(roll && curl > 0.6) ? loc(hd.a) : new THREE.Vector3(0, 1.9, 1.15);
    this.stride += w.speed * dt * (roll ? 0 : 1); const step = roll ? 0 : Math.min(1, w.speed / 2) * (w.state === 'walk' ? 1 : 0), bob = Math.abs(Math.sin(this.stride * 1.3)) * 0.16 * step;
    this.at.chest.lerp(chest.add(new THREE.Vector3(Math.sin(this.stride * 1.3) * 0.12 * step, sway + bob, 0)), slow); this.at.head.lerp(head.add(new THREE.Vector3(Math.sin(this.stride * 1.3) * 0.1 * step, sway * 1.4 + bob, 0)), slow);
    this.flash = Math.max(0, this.flash - dt * 5); this.jolt = this.flash * 0.12 * Math.sin(this.t * 60);
    // 身體從髖往胸口傾
    const hip = new THREE.Vector3(0, 1.35, -0.1), d = this.at.chest.clone().sub(hip); this.torso.position.copy(hip).add(new THREE.Vector3(this.jolt, 0, 0)); this.torso.quaternion.setFromUnitVectors(UP, d.clone().normalize()); this.torso.scale.set(1, Math.max(0.55, d.length() / 2.2), 1);
    this.head.position.copy(this.at.head).add(new THREE.Vector3(this.jolt * 1.4, 0, 0)); const look = new THREE.Vector3(eye.x - w.pos[0], eye.y - w.pos[1], eye.z - w.pos[2]), c = Math.cos(w.yaw), s = Math.sin(w.yaw), lx = look.x * c - look.z * s, lz = look.x * s + look.z * c, track = calm || w.state === 'count' ? (Math.hypot(lx, lz) < 9 && calm ? 1 : 0) : w.state === 'broken' ? 0 : 1, yaw = Math.max(-0.9, Math.min(0.9, Math.atan2(lx, lz))) * track, down = w.state === 'count' || w.state === 'finish' ? 0.75 : w.state === 'broken' || w.state === 'kneel' ? 0.5 : Math.max(-0.2, Math.min(0.6, Math.atan2(this.at.head.y - look.y, Math.hypot(lx, lz)))); this.head.rotation.y += (yaw - this.head.rotation.y) * slow; this.head.rotation.x += (down + Math.sin(this.t * 0.9) * 0.03 - this.head.rotation.x) * slow;
    ([-1, 1] as const).forEach((sd, i) => {
      const want = roll ? new THREE.Vector3(sd * 1, 1.3, 1) : loc(w.hand(sd)); if (step) want.z += Math.sin(this.stride * 1.3 + (i ? 0 : Math.PI)) * 0.5 * step; const h = this.at.hand[i]!.lerp(want, fast), sh = new THREE.Vector3(sd * 1.3, 2.25 * this.torso.scale.y, 0).applyQuaternion(this.torso.quaternion).add(this.torso.position), span = sh.distanceTo(h), bend = Math.max(0.25, 2.1 - span * 0.34), el = sh.clone().lerp(h, 0.5).add(new THREE.Vector3(sd * bend * 0.62, -bend * 0.25 + (h.y > sh.y ? 0.6 : 0), -bend * 0.5));
      this.bone(this.bones[i * 2]!, sh, el); this.bone(this.bones[i * 2 + 1]!, el, h); this.hands[i]!.position.copy(h); const f = h.clone().sub(el).normalize(); this.hands[i]!.rotation.set(Math.max(-1.2, Math.min(1.5, -f.y * 1.3 + 0.1)), Math.atan2(f.x, f.z), 0, 'YXZ');
      const q = this.stride * 1.3 + (i ? Math.PI : 0), g = this.legs[i]!; g.position.set(sd * (0.72 + (w.bow > 0.4 ? 0.3 : 0)), Math.max(0, Math.sin(q)) * 0.4 * step, Math.cos(q) * 0.55 * step - 0.05); g.scale.y = 1 - Math.max(0, w.bow) * 0.35; g.visible = curl < 0.7;
    });
    this.pivot.position.y = roll ? 1.75 * curl : 0; this.pivot.rotation.x = roll ? w.spin : 0; for (const o of P0(this.pivot)) o.position.y -= roll ? 1.75 * curl : 0;
    const hot = w.state === 'broken' ? 1.9 + 0.3 * Math.sin(this.t * 12) : w.state === 'kneel' ? 0.5 : calm ? 1 : 1 + 0.15 * Math.sin(this.t * 2); this.core.scale.set(1, 1, 1); this.core.position.set(0, 1.55 * (1 - hot), 1.05 * (1 - hot)); this.core.scale.setScalar(hot); this.cracks.forEach((g, i) => { g.visible = w.phase > i || w.state === 'broken' || w.state === 'kneel'; });
    this.waves.forEach((g, i) => { const q = w.waves[i]; g.visible = !!q; if (!q) return; const y = crownTop(Math.hypot(q.x - TOWER.x, q.z - TOWER.z)), k = 1 - q.r / WARDEN.wave.max; g.position.set(q.x, y - 0.05 - q.r * 0.01, q.z); g.scale.set(q.r, 0.5 + k, q.r); });
    this.warn(w); this.burst += dt; if (w.lit.length) this.shown = [...w.lit]; const quiet = w.state === 'finish';
    this.bands.forEach((b, i) => { const on = w.lit.includes(i), tell = WARDEN.rings.tell / (0.9 + w.phase * 0.12), to = on ? (quiet ? 0.5 : w.struck ? 0.2 : 0.2 + 0.8 * Math.min(1, w.t / tell)) : 0; b.k.value += (to - b.k.value) * Math.min(1, dt * 10); b.o.visible = b.k.value > 0.01; const g = this.spikes[i]!, u = this.burst / 0.62; g.visible = u < 1 && this.shown.includes(i); if (g.visible) g.scale.set(1, Math.max(0.01, Math.min(1, u * 7) * Math.min(1, (1 - u) * 2.4)), 1); });
  }
}
const P0 = (g: THREE.Group): THREE.Object3D[] => g.children;
