import { BONES, DEEP, floorAt, GLOWCAPS, isDeep, noise, OLD_LAMPS, PITH_GATE, roofAt, SHAFT, SKULL, STEMS, WATER, WELLS, wild } from '@hengmu/core';
import * as THREE from 'three';
import { air, ground as soil, many, water } from '../look.ts';
import { shape } from './gear.ts';
import { mix, type Mason, type V } from './masonry.ts';

const TAU = Math.PI * 2, hash = (n: number): number => { const s = Math.sin(n * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); };
const calm = (g: THREE.Object3D): void => g.traverse((o) => { o.castShadow = false; });
/** 風井與根底：井筒、穹頂、巨骨、發光的蕈、湖、五盞舊燈與北邊的門。 */
export class DeepView {
  readonly root = new THREE.Group(); private readonly mouths = new THREE.Group();
  private readonly flames: THREE.Group[] = []; private readonly leaves: THREE.Group[] = []; private readonly light: THREE.Object3D; private readonly moths: THREE.InstancedMesh;
  /** 每盞燈亮起的程度、門打開的程度。 */
  readonly lit = [0, 0, 0, 0, 0]; private open = 0; private t = 0;
  constructor(parent: THREE.Object3D, private readonly low: boolean) {
    parent.add(this.root, this.mouths); const R = this.root;
    R.add(this.floor(), this.roof()); this.lake(); this.wells(); this.solids(); this.growth();
    OLD_LAMPS.forEach((l, i) => {
      const y = i === 4 ? SKULL.at[1] - 3.4 : floorAt(l.x, l.z), post = shape((m) => { m.lathe([[0.62, -0.5], [0.55, 0.12], [0.3, 0.24], [0.14, 0.5], [0.12, 1.25], [0.2, 1.4], [0.46, 1.62], [0.5, 1.76], [0.4, 1.74], [0.001, 1.6]], (q) => mix('#8a7a78', '#6a8a7a', q * 0.07), 9); for (let k = 0; k < 3; k++) { const a = k * 2.094; m.tube([[Math.cos(a) * 0.44, 1.7, Math.sin(a) * 0.44], [Math.cos(a) * 0.5, 2.3, Math.sin(a) * 0.5], [Math.cos(a) * 0.12, 2.75, Math.sin(a) * 0.12]], 0.035, '#a88a5a', 5); } }, 3 + i, true);
      const fire = shape((m) => { m.lathe([[0.001, 1.62], [0.3, 1.8], [0.24, 2.05], [0.001, 2.6]], (q) => ['#fff4c0', '#ffd060', '#ffa838'][q]!, 8, 1, 1, 'glow'); for (const s of [-1, 1]) for (const q of [[[-0.25, 2.6, 0], [0.25, 2.6, 0], [0.05, 60, 0], [-0.05, 60, 0]], [[0, 2.6, -0.25], [0, 2.6, 0.25], [0, 60, 0.05], [0, 60, -0.05]]] as V[][]) m.face(s > 0 ? q : [...q].reverse(), '#e89a40', 0, 'glow'); }, 2, false);
      post.position.set(l.x, y, l.z); fire.position.copy(post.position); calm(fire); R.add(post, fire); this.flames.push(fire);
    });
    this.light = this.gate();
    const wing = shape((m) => { const q: V[] = [[0, 0, 0.02], [0.05, 0.01, 0.055], [0.1, 0.012, 0.03], [0.07, 0.005, -0.005], [0.06, 0, -0.045], [0.02, 0, -0.03]]; m.face(q, '#ffffff', 0, 'glow'); m.face([...q].reverse(), '#ffffff', 0, 'glow'); }, 1, false).children[0] as THREE.Mesh;
    this.moths = new THREE.InstancedMesh(wing.geometry, many.glow, low ? 80 : 200); this.moths.frustumCulled = false; this.moths.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.moths.count * 3).fill(1), 3); R.add(this.moths);
    R.visible = false;
  }
  private sheet(at: (x: number, z: number) => number, tone: (x: number, z: number, h: number, s: number) => string, flip: boolean, s: number, skip: (x: number, z: number) => boolean, mat: THREE.Material): THREE.Mesh {
    const R = DEEP.r + 10, n = Math.ceil((R * 2) / s), W = n + 1, p = new Float32Array(W * W * 3), c = new Float32Array(W * W * 3), nn = new Float32Array(W * W * 3), ix: number[] = [], col = new THREE.Color(), sg = flip ? -1 : 1;
    const X = (i: number) => DEEP.x - R + i * s, Z = (j: number) => DEEP.z - R + j * s;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = X(i), z = Z(j), h = at(x, z), gx = (at(x + 0.5, z) - at(x - 0.5, z)), gz = (at(x, z + 0.5) - at(x, z - 0.5)), l = Math.hypot(gx, 1, gz), k = (j * W + i) * 3; p.set([x, h, z], k); nn.set([(-gx / l) * sg, sg / l, (-gz / l) * sg], k); col.set(tone(x, z, h, Math.hypot(gx, gz))); c.set([col.r, col.g, col.b], k); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X(i + 0.5), z = Z(j + 0.5); if (Math.hypot(x - DEEP.x, z - DEEP.z) > R || skip(x, z)) continue; const a = j * W + i, b = a + 1, d = a + W, e = d + 1; if (flip) ix.push(a, b, d, b, e, d); else ix.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, mat); m.receiveShadow = !flip; m.frustumCulled = false; return m;
  }
  private floor(): THREE.Mesh { return this.sheet(floorAt, (x, z, h, s) => { const q = 0.5 + 0.5 * noise(x / 21, z / 21 + 9), g = 0.5 + 0.5 * noise(x / 6, z / 6); let c = mix(mix('#4f7f78', '#5d6a94', q), '#7f9a68', g * 0.35); if (h < WATER + 1.1) c = mix(c, '#8f86a0', 0.6); if (s > 0.8) c = mix(c, mix('#6a5876', '#86688a', 0.5 + 0.5 * Math.sin(h * 1.4 + noise(x / 9, z / 9) * 3)), Math.min(1, (s - 0.8) * 2)); return c; }, false, this.low ? 3.4 : 2.1, () => false, soil()); }
  private roof(): THREE.Mesh { return this.sheet(roofAt, (x, z, h) => mix(mix('#5a5f8a', '#4a4478', 0.5 + 0.5 * noise(x / 15, z / 15)), '#7a6a90', 0.5 + 0.5 * Math.sin(h * 0.9 + x * 0.05)), true, this.low ? 6 : 4, (x, z) => WELLS.some((q) => Math.hypot(q.u - x, q.w - z) < SHAFT.r + 1.5), many.toon); }
  private lake(): void { const l = DEEP.lake, g = new THREE.CircleGeometry(l.r + 16, 32).rotateX(-Math.PI / 2).translate(l.x, WATER, l.z), n = g.getAttribute('position').count; g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [0.6, 2.1, 2.2][i % 3]!), 3)); const m = new THREE.Mesh(g, water()); this.root.add(m); }

  // ---- 風井 ----
  /** 井筒的一段。s 為離井口多深；兩邊用同一套花紋，穿過去時看不出接縫。 */
  private tube(m: Mason, s0: number, s1: number, flare: boolean): void {
    const n = 18, step = 2, top = (i: number, s: number): V => { const a = (i / n) * TAU, k = SHAFT.r + 0.25 * Math.sin(a * 5 + s * 0.3) + 0.16 * Math.sin(a * 3 - s * 0.7) + (flare && s > s1 - 5 ? (s - s1 + 5) ** 2 * 0.16 : 0) + 0.12; return [Math.cos(a) * k, -s, Math.sin(a) * k]; };
    for (let s = s0; s < s1; s += step) for (let i = 0; i < n; i++) { const q = hash(i * 7 + Math.round(s) * 13), e = Math.min(s1, s + step), dark = Math.min(1, s / 46), c = mix(mix(q > 0.6 ? '#8a6a52' : '#6f5346', '#7f8c42', s < 9 ? (1 - s / 9) * 0.7 * q : 0), '#4a4062', dark * 0.75); m.face([top(i, s), top(i + 1, s), top(i + 1, e), top(i, e)], c); if (q > 0.86 && s > 5) { const a = ((i + 0.5) / n) * TAU, r = SHAFT.r - 0.1, w = 0.1 + q * 0.08; m.face([[Math.cos(a - w * 0.2) * r, -s, Math.sin(a - w * 0.2) * r], [Math.cos(a + w * 0.2) * r, -s, Math.sin(a + w * 0.2) * r], [Math.cos(a + w * 0.1 + 0.05) * r, -e, Math.sin(a + w * 0.1 + 0.05) * r], [Math.cos(a - w * 0.1 + 0.05) * r, -e, Math.sin(a - w * 0.1 + 0.05) * r]], hash(i + s) > 0.4 ? '#ffc060' : '#7fe0d0', 0, 'glow'); } }
    // 纏在井壁上的根
    for (let k = 0; k < 5; k++) { const pts: V[] = []; for (let s = s0; s <= s1 + 0.01; s += 4) { const a = k * 1.3 + s * 0.045 * (k % 2 ? 1 : -1) + 0.3 * Math.sin(s * 0.13 + k); pts.push([Math.cos(a) * (SHAFT.r - 0.15), -s, Math.sin(a) * (SHAFT.r - 0.15)]); } m.tube(pts, 0.34 - k * 0.03, '#6a4f48', 6); }
  }
  private wells(): void {
    // 從井口灑下來的光
    const beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending, uniforms: { uPower: this.sun, uTime: air.time }, vertexShader: 'varying vec2 vUv; varying vec3 vN, vE; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec2 vUv; varying vec3 vN, vE; uniform float uPower, uTime; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vE))), 1.6), s = 0.75 + 0.25 * sin(vUv.x * 44.0 + sin(uTime * 0.2 + vUv.x * 9.0) * 2.0); gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * e * s * smoothstep(0.0, 0.75, vUv.y) * uPower, 1.0);\n#include <colorspace_fragment>\n }' });
    for (const q of WELLS) { const y = floorAt(q.u, q.w) - 1, h = roofAt(q.u + 9, q.w) + 6 - y, c = new THREE.Mesh(new THREE.CylinderGeometry(SHAFT.r * 0.95, SHAFT.r * 2.1, h, 28, 1, true).translate(0, h / 2, 0), beam); c.position.set(q.u, y, q.w); c.renderOrder = 4; this.root.add(c); }
    for (const q of WELLS) {
      const up = shape((m) => {
        this.tube(m, 0, 62, false);
        // 井口一圈被磨圓的石頭、垂進去的草與斷掉的繩欄
        for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU, r = 7.35 + hash(i) * 0.35, s = 0.75 + hash(i + 40) * 0.5; if (i === 4 || i === 5) continue; m.at(Math.cos(a) * r, 0.02, Math.sin(a) * r, () => m.lathe([[0.001, -0.5], [0.8 * s, -0.3], [0.86 * s, 0.15], [0.5 * s, 0.5 * s], [0.001, 0.56 * s]], (j, k) => mix('#b0a090', '#8a9460', ((j * 3 + k + i) % 5) * 0.16), 8), a); }
        for (let i = 0; i < 40; i++) { const a = hash(i + 7) * TAU, r = SHAFT.r + 0.1, l = 0.8 + hash(i + 90) * 2.6, w = 0.016, v: V[] = [[Math.cos(a - w) * (r + 0.5), 0.12, Math.sin(a - w) * (r + 0.5)], [Math.cos(a + w) * (r + 0.5), 0.12, Math.sin(a + w) * (r + 0.5)], [Math.cos(a) * (r - 0.5), -l, Math.sin(a) * (r - 0.5)]], c = mix('#8f9c46', '#c8b050', hash(i)); m.face(v, c, 0, 'toon', [0, 0, 0.8]); m.face([...v].reverse(), c, 0, 'toon', [0.8, 0, 0]); }
        for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r = 9.4, b = a + 0.9; m.tube([[Math.cos(a) * r, -0.3, Math.sin(a) * r], [Math.cos(a) * r, 1.05 + 0.1 * Math.sin(i * 3), Math.sin(a) * r]], 0.07, '#7a5a42', 6); if (i !== 2 && i < 6) { const g = (a + b) / 2; m.tube([[Math.cos(a) * r, 0.95, Math.sin(a) * r], [Math.cos(g) * r * 0.98, 0.62, Math.sin(g) * r * 0.98], [Math.cos(b) * r, 0.95, Math.sin(b) * r]], 0.03, '#c8a868', 4); m.at(Math.cos(g) * r * 0.98, 0.5, Math.sin(g) * r * 0.98, () => { m.face([[-0.05, 0.1, 0], [0.05, 0.1, 0], [0.03, -0.22, 0]], '#c8553c', 0, 'toon', [0, 0, 0.8]); m.face([[0.03, -0.22, 0], [0.05, 0.1, 0], [-0.05, 0.1, 0]], '#c8553c', 0, 'toon', [0.8, 0, 0]); }, g); } }
      }, 7, true);
      up.position.set(q.x, q.y, q.z); calm(up); this.mouths.add(up);
      const y = Math.min(...Array.from({ length: 12 }, (_, i) => roofAt(q.u + Math.cos(i * 0.52) * 8, q.w + Math.sin(i * 0.52) * 8))) - 1.5, top = SHAFT.top + SHAFT.drop, down = shape((m) => { this.tube(m, -4, top - y, true); m.face(Array.from({ length: 18 }, (_, i): V => { const a = (-i / 18) * TAU; return [Math.cos(a) * 7, 3, Math.sin(a) * 7]; }), '#fff2d0', 0, 'glow'); }, 7, false);
      down.position.set(q.u, top, q.w); calm(down); this.root.add(down);
    }
  }

  // ---- 骨、根、蕈 ----
  private solids(): void {
    const g = shape((m) => {
      for (const b of BONES) { const c = mix('#e8dcc8', '#a8b0a0', m.r.next() * 0.5), mid: V = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2, (b.a[2] + b.b[2]) / 2]; m.tube([b.a, mid, b.b], [b.ra, (b.ra + b.rb) / 2 * 0.93, b.rb], c, 9); if (b.ra > 1.3) m.at(b.a[0], b.a[1] + b.ra * 0.8, b.a[2], () => m.lathe([[0.9, -0.6], [0.5, 1.2], [0.001, 2.1]], c, 6)); }
      // 頭骨：眼窩深處有一盞燈
      const [x, y, z] = SKULL.at; m.at(x, y, z, () => {
        const R = SKULL.r, n = 20, rows = 12, f = (j: number, i: number): V => { const v = (j / rows) * Math.PI, u = (i / n) * TAU, long = 1 + 0.85 * Math.max(0, Math.cos(u)) ** 3, r = R * (1 - 0.12 * Math.max(0, -Math.cos(v))); return [Math.sin(u) * Math.sin(v) * r * 0.82, Math.cos(v) * R * 0.72, Math.cos(u) * Math.sin(v) * r * long]; };
        for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * TAU, v = (j + 0.5) / rows, eye = Math.abs(v - 0.42) < 0.1 && (Math.abs(u - 0.75) < 0.3 || Math.abs(u - (TAU - 0.75)) < 0.3), mouth = v > 0.66 && Math.cos(u) > 0.55; if (mouth) continue; const q: V[] = [f(j, i), f(j + 1, i), f(j + 1, i + 1), f(j, i + 1)]; if (eye) { const k = q.map((p): V => [p[0] * 0.78, p[1] * 0.9, p[2] * 0.8]); m.face(k, '#2a2036'); } else m.face(q, mix('#e8dcc8', '#9fae98', 0.35 * hash(i * 3 + j * 17) + (v < 0.3 ? 0.25 : 0))); m.face(q.map((p): V => [p[0] * 0.95, p[1] * 0.95, p[2] * 0.95]).reverse(), '#6a5a70'); }
        for (const s of [-1, 1]) m.tube([[s * R * 0.5, R * 0.45, -R * 0.1], [s * R * 1.1, R * 1.0, R * 0.1], [s * R * 1.5, R * 1.75, R * 0.6], [s * R * 1.3, R * 2.3, R * 1.2]], [1.2, 0.95, 0.6, 0.12], '#d8c8a8', 8);
        for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; m.at(Math.sin(a) * R * 0.66, -R * 0.24, Math.cos(a) * R * 1.36, () => m.lathe([[0.3, 0.2], [0.22, -0.5], [0.001, -1.3]], '#f0e6d0', 6)); }
      }, 0.5 + Math.PI * 0);
      for (const s of STEMS) { const pts: V[] = Array.from({ length: 9 }, (_, i): V => { const t = i / 8; return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t, s.a[2] + (s.b[2] - s.a[2]) * t]; }); m.tube(pts, pts.map((_, i) => (s.ra + (s.rb - s.ra) * (i / 8)) * (i === 0 ? 1.7 : i === 8 ? 1.6 : 1 + 0.05 * Math.sin(i * 3))), mix('#6a5068', '#7a5c58', m.r.next()), 11); for (let k = 0; k < 4; k++) { const a = k * 1.57 + s.a[0]; m.tube(pts.map((p, i): V => { const r = (s.ra + (s.rb - s.ra) * (i / 8)) * 1.03; return [p[0] + Math.cos(a + i * 0.5) * r, p[1], p[2] + Math.sin(a + i * 0.5) * r]; }), 0.22, '#8a6a5a', 5); } for (let j = 0; j < 20; j++) { const t = 0.05 + m.r.next() * 0.85, a = m.r.range(0, TAU), r = (s.ra + (s.rb - s.ra) * t) * 1.02; m.at(s.a[0] + (s.b[0] - s.a[0]) * t + Math.cos(a) * r, s.a[1] + (s.b[1] - s.a[1]) * t, s.a[2] + (s.b[2] - s.a[2]) * t + Math.sin(a) * r, () => m.lathe([[0.001, -0.1], [0.5, 0.02], [0.3, 0.16], [0.001, 0.2]], ['#7fe8d8', '#b89aff', '#ffc870'][j % 3]!, 7, 1, 1, 'glow')); } }
      for (const [x, z, r, t] of GLOWCAPS) { const y = floorAt(x, z), hue = hash(x) > 0.5 ? ['#57c8c0', '#8ff0e0'] : ['#9a7ae0', '#d0b0ff']; m.at(x, y, z, () => { m.lathe([[r * 0.38, -0.9], [r * 0.24, t * 0.4], [r * 0.19, t + r * 0.1]], '#cfc8e0', 10); m.at(0, t, 0, () => { m.lathe(Array.from({ length: 7 }, (_, i): [number, number] => { const a = (i / 6) * Math.PI * 0.5; return [Math.cos(a) * r + 0.001, Math.sin(a) * r * 0.42]; }), (i, j) => mix(hue[0]!, '#4a4a90', ((i + j) % 3) * 0.16), 18); m.lathe([[r * 0.18, -r * 0.05], [r * 0.7, -r * 0.14], [r, 0]], hue[1]!, 18, 1, 1, 'glow'); for (let k = 0; k < 10; k++) { const a = k * 2.4, q = 0.25 + (k % 4) * 0.17; m.at(Math.cos(a) * q * r, Math.sqrt(1 - q * q) * r * 0.42, Math.sin(a) * q * r, () => m.lathe([[r * 0.09, -0.03], [r * 0.075, 0.06], [0.001, 0.09]], hue[1]!, 7, 1, 1, 'glow')); } }); }); }
    }, 91, true);
    for (const o of g.children) { o.frustumCulled = false; o.castShadow = (o as THREE.Mesh).material === many.toon && !this.low; } this.root.add(g);
  }
  /** 成片的小東西：發光的草、晶簇、從穹頂垂下的根。 */
  private growth(): void {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), k = this.low ? 0.45 : 1;
    const spread = (n: number, make: (m: Mason) => void, put: (x: number, z: number, i: number) => { y: number; s: number; c: string } | null) => { const g = shape(make, 4, false), list: { m: THREE.Matrix4; c: string }[] = []; for (let i = 0; i < n * 3 && list.length < n; i++) { const a = hash(i + n) * TAU, r = Math.sqrt(hash(i * 3 + 5 + n)) * (DEEP.r - 12), x = DEEP.x + Math.cos(a) * r, z = DEEP.z + Math.sin(a) * r, q = put(x, z, i); if (q) list.push({ m: M.compose(P.set(x, q.y, z), Q.setFromAxisAngle(A, i * 2.4), S.setScalar(q.s)).clone(), c: q.c }); } for (const o of g.children) { const me = o as THREE.Mesh, inst = new THREE.InstancedMesh(me.geometry, me.material as THREE.Material, list.length); list.forEach((q, i) => { inst.setMatrixAt(i, q.m); inst.setColorAt(i, C.set(q.c)); }); inst.frustumCulled = false; this.root.add(inst); } };
    const dry = (x: number, z: number, lim = 0.9) => { const y = floorAt(x, z); return y > WATER + 0.2 && Math.abs(floorAt(x + 1, z) - y) < lim && Math.abs(floorAt(x, z + 1) - y) < lim ? y : null; };
    spread(1100 * k, (m) => { for (let i = 0; i < 7; i++) { const a = i * 2.4, x = Math.cos(a) * 0.12 * (1 + (i % 3)), z = Math.sin(a) * 0.12 * (1 + (i % 3)), h = 0.35 + (i % 4) * 0.16, q: V[] = [[x - 0.02, 0, z], [x + 0.02, 0, z], [x + Math.cos(a) * 0.16, h, z + Math.sin(a) * 0.16]]; m.face(q, '#ffffff', 0, 'toon', [0, 0, 0.6]); m.face([...q].reverse(), '#ffffff', 0, 'toon', [0.6, 0, 0]); if (i % 2) m.at(x + Math.cos(a) * 0.16, h, z + Math.sin(a) * 0.16, () => m.lathe([[0.001, -0.03], [0.035, 0], [0.001, 0.05]], '#ffffff', 5, 1, 1, 'glow')); } }, (x, z, i) => { const y = dry(x, z); return y === null || noise(x / 14, z / 14) < -0.1 ? null : { y, s: 0.8 + hash(i) * 1.3, c: ['#8fe8d0', '#a8b8ff', '#c8f0a0'][i % 3]! }; });
    spread(90 * k, (m) => { for (let i = 0; i < 6; i++) { const a = i * 1.1, l = 0.7 + (i % 3) * 0.55, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3, t: V = [x + Math.cos(a) * l * 0.45, l * 1.5, z + Math.sin(a) * l * 0.45]; m.tube([[x, -0.2, z], [(x + t[0]) / 2 + 0.02, l * 0.75, (z + t[2]) / 2], t], [0.2, 0.17, 0.01], '#ffffff', 5); m.at(x, 0.1, z, () => m.lathe([[0.001, 0], [0.07, 0.1], [0.001, l * 0.9]], '#ffffff', 4, 1, 1, 'glow')); } }, (x, z, i) => { const y = dry(x, z, 1.6); return y === null ? null : { y, s: 0.8 + hash(i * 7) * 2.2, c: i % 4 ? '#ffb850' : '#c09aff' }; });
    spread(260 * k, (m) => { m.tube([[0, 1, 0], [0.2, -4, 0.1], [0, -9, 0.3], [0.3, -13, 0]], [0.5, 0.32, 0.16, 0.02], '#ffffff', 5); m.at(0.3, -13, 0, () => m.lathe([[0.001, -0.2], [0.14, 0], [0.001, 0.25]], '#ffe0a0', 5, 1, 1, 'glow')); }, (x, z, i) => (WELLS.some((q) => Math.hypot(q.u - x, q.w - z) < 11) ? null : { y: roofAt(x, z), s: 0.5 + hash(i * 5) * 1.5, c: i % 3 ? '#6a6290' : '#806a80' }));
  }
  /** 地面上的天色，決定井口灑下多少光。 */
  readonly sun = { value: 0.3 };
  private readonly slots: THREE.Group[] = [];
  /** 北邊的門：五個凹槽，對應五盞燈。 */
  private gate(): THREE.Object3D {
    const o = new THREE.Group(); o.position.set(PITH_GATE.x, 9, PITH_GATE.z); this.root.add(o);
    const frame = shape((m) => { for (const s of [-1, 1]) { m.box(s * 8.2, 8, 0, 3.4, 18, 4.5, '#7a6880', 0.04, 'flrt'); m.box(s * 8.2, 0.7, 1.2, 4.4, 2.2, 4.6, '#8a7890', 0.04, 'flrt'); m.lathe([[0.001, 0]], '#000000', 3); m.at(s * 8.2, 17.4, 0.6, () => m.lathe([[1.6, 0], [1.9, 0.5], [1.1, 1.8], [0.001, 3.2]], '#9a88a0', 8)); for (let k = 0; k < 6; k++) m.box(s * 8.2, 2.8 + k * 2.3, 2.34, 1.6 - (k % 2) * 0.5, 0.3, 0.12, '#c8a060', 0, 'flrtd'); } m.box(0, 17.6, 0, 20, 3, 4.8, '#84728c', 0.04, 'flrtd'); m.box(0, 20, 0.4, 13, 2, 4, '#7a6880', 0.04, 'flrt'); m.box(0, -0.2, 3.4, 16, 0.6, 5, '#8a7890', 0.03, 'flrt'); m.box(0, 8, -6, 13, 17, 0.4, '#ffd890', 0, 'f', 'glow'); for (const s of [-1, 1]) m.box(s * 6.6, 8, -3, 0.4, 17, 6, '#4a3a50', 0, 'lr'); }, 8, true); o.add(frame);
    for (const s of [-1, 1]) { const d = shape((m) => { m.box(s * 3.25, 8, 0, 6.5, 16.4, 1.3, '#5f5068', 0.05, 'fblrt'); for (let k = 0; k < 5; k++) m.box(s * 3.25, 1.4 + k * 3.4, 0.72, 5.6, 0.34, 0.16, '#a88858', 0, 'flrtd'); m.box(s * 0.35, 8, 0.78, 0.4, 15.6, 0.2, '#b89460', 0, 'flrtd'); for (let k = 0; k < 9; k++) { const a = k * 0.35; m.tube([[s * (1 + k * 0.5), 2 + k * 1.3, 0.8], [s * (1.6 + k * 0.45), 3 + k * 1.3 + Math.sin(a), 0.86], [s * (1.4 + k * 0.5), 4.4 + k * 1.2, 0.8]], 0.07, '#8a7098', 4); } }, 5, true); this.leaves.push(d); o.add(d); }
    OLD_LAMPS.forEach((_, i) => { const a = Math.PI * (0.18 + i * 0.16), x = Math.cos(a) * 4.9, y = 10.5 + Math.sin(a) * 4.6, ring = shape((m) => m.at(0, 0, 0, () => m.lathe([[0.9, -0.2], [0.95, 0.1], [0.66, 0.14], [0.001, 0.02]], '#c8a060', 12), 0, Math.PI / 2), 2, true), eye = shape((m) => m.at(0, 0, 0.12, () => m.lathe([[0.62, 0], [0.5, 0.16], [0.001, 0.24]], '#ffd070', 12, 1, 1, 'glow'), 0, Math.PI / 2), 2, false); for (const q of [ring, eye]) { q.position.set(x, y, 0.85); } this.leaves[x > 0 ? 1 : 0]!.add(ring, eye); this.slots.push(eye); });
    calm(o); return frame;
  }
  /** 立刻換成存檔裡的樣子。 */
  restore(ids: ReadonlySet<string>): void { OLD_LAMPS.forEach((l, i) => { this.lit[i] = ids.has(l.id) ? 1 : 0; }); this.open = this.lit.every((v) => v > 0.5) ? 1 : 0; }
  get glow(): number { return this.lit.reduce((a, b) => a + b, 0) / 5; }

  update(dt: number, eye: THREE.Vector3, ids: ReadonlySet<string>): void {
    this.t += dt; const deep = isDeep(eye.x); this.root.visible = deep && eye.x < 2000; this.mouths.visible = !deep;
    if (!deep) { for (const [i, g] of this.mouths.children.entries()) { const q = WELLS[i]!; g.visible = Math.hypot(q.x - eye.x, q.z - eye.z) < (this.low ? 160 : 300); } return; }
    OLD_LAMPS.forEach((l, i) => { const want = ids.has(l.id) ? 1 : 0; this.lit[i]! += Math.sign(want - this.lit[i]!) * Math.min(Math.abs(want - this.lit[i]!), dt * 0.45); const k = this.lit[i]!, f = this.flames[i]!; f.visible = k > 0.01; f.scale.set((0.9 + 0.1 * Math.sin(this.t * 9 + i * 2)) * k, k, (0.9 + 0.1 * Math.cos(this.t * 8 + i)) * k); this.slots[i]!.visible = k > 0.5; });
    if (this.lit.every((v) => v > 0.98)) this.open = Math.min(1, this.open + dt * 0.14);
    const e = this.open * this.open * (3 - 2 * this.open); this.leaves.forEach((d, i) => { d.position.x = (i ? 1 : -1) * e * 5.7; }); void this.light;
    // 光蛾：繞著亮的東西飛，也會好奇地跟著你
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color(); let k = 0; const n = this.moths.instanceMatrix.count;
    for (let i = 0; i * 2 < n; i++) { const j = i % 12, home = j < 5 && this.lit[j]! > 0.5 ? OLD_LAMPS[j]! : j < 7 ? null : GLOWCAPS[j % GLOWCAPS.length]!, x0 = home === null ? eye.x : 'id' in home ? home.x : home[0], z0 = home === null ? eye.z : 'id' in home ? home.z : home[1], a = this.t * (0.5 + hash(i) * 0.5) * (i % 2 ? 1 : -1) + i, r = (home === null ? 7 : 3) + 4 * hash(i * 3) + Math.sin(this.t * 0.7 + i), x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, y = (home === null ? eye.y + 0.5 : Math.max(wild(x, z), WATER) + 3) + 2 * Math.sin(this.t * 0.6 + i * 1.7) + 1.2, flap = Math.sin(this.t * 22 + i) * 0.9, yaw = -a + (i % 2 ? 0 : Math.PI); C.set(i % 3 ? '#ffe8b0' : '#b0fff0'); for (const s of [0, 1]) { this.moths.setMatrixAt(k, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, yaw + s * Math.PI, s ? -flap : flap, 'YXZ')), S)); this.moths.setColorAt(k++, C); } }
    this.moths.count = k; this.moths.instanceMatrix.needsUpdate = true; this.moths.instanceColor!.needsUpdate = true;
  }
}
