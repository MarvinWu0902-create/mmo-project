import { dewAt, isDeep, Rng, STORM, wild, type Town } from '@hengmu/core';
import * as THREE from 'three';
import { air, many } from '../look.ts';
import { shape } from './gear.ts';
import { mix, type V } from './masonry.ts';

/** 樹脂雲的畫面：翻動的雲、雨幕、雲裡的閃光，以及留在草地上的凝露。 */
export class StormView {
  private readonly cloud = new THREE.Group(); private readonly puffs: { o: THREE.Mesh; a: number; r: number; s: number; y: number }[] = []; private readonly veil: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly dew: THREE.InstancedMesh; private list: ReturnType<typeof dewAt> = []; private key = ''; private t = 0; private next = 3; private bolt = 0; private readonly spark: THREE.Mesh;
  constructor(root: THREE.Object3D, low: boolean) {
    const r = new Rng(8), geo = Array.from({ length: 3 }, (_, k) => (shape((m) => { const q = new Rng(k + 3); m.lathe(Array.from({ length: 8 }, (_, i): [number, number] => { const a = (i / 7) * Math.PI - Math.PI / 2; return [Math.max(0.001, Math.cos(a) * (1 + 0.16 * Math.sin(i * 2.3 + k))), Math.sin(a) * (i < 4 ? 0.42 : 1.05)]; }), (i, j) => mix(i < 3 ? '#3a2a3e' : i < 4 ? '#5f4654' : i < 6 ? '#8a6a72' : '#b8948a', '#4a3a5c', q.next() * 0.35 + (j % 3) * 0.05), 13); }, k + 1, false).children[0] as THREE.Mesh).geometry);
    for (let i = 0; i < (low ? 13 : 24); i++) { const o = new THREE.Mesh(geo[i % 3]!, many.toon), s = r.range(20, 40); o.frustumCulled = false; this.cloud.add(o); this.puffs.push({ o, a: r.range(0, 6.28), r: Math.sqrt(r.next()) * STORM.r * 0.86, s, y: 0 }); const q = this.puffs.at(-1)!, c = 1 - q.r / (STORM.r * 0.86); q.y = r.range(-5, 6) + c * c * r.range(14, 74); q.s *= 1 - c * 0.25; }
    this.veil = new THREE.Mesh(new THREE.CylinderGeometry(STORM.r * 0.74, STORM.r * 0.84, 150, 40, 1, true).translate(0, -72, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: air.time, uK: { value: 0 }, uC: { value: new THREE.Color('#8a6a62') } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform float uTime, uK; uniform vec3 uC; float h(float n){ return fract(sin(n * 91.7) * 43758.5); } void main(){ float c = vUv.x * 150.0, i = floor(c), f = abs(fract(c) - 0.5); float s = smoothstep(0.5, 0.1, f) * smoothstep(0.25, 0.9, fract(vUv.y * (2.0 + h(i) * 2.0) + uTime * (0.9 + h(i + 7.0) * 0.5) + h(i))); float wide = 0.5 + 0.5 * sin(vUv.x * 37.0 + sin(uTime * 0.13) * 2.0); gl_FragColor = vec4(uC, uK * (0.2 + 0.4 * s) * (0.5 + 0.5 * wide) * smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.86, vUv.y));\n#include <colorspace_fragment>\n }' }));
    this.veil.frustumCulled = false; this.veil.renderOrder = 4; this.cloud.add(this.veil);
    this.spark = shape((m) => { let p: V = [0, 0, 0]; for (let i = 0; i < 9; i++) { const q: V = [p[0] + r.range(-5, 5), p[1] - 12, p[2] + r.range(-5, 5)], w = 0.9 - i * 0.07; for (const s of [-1, 1]) for (const [a, b] of [[w, 0], [0, w]] as const) { const f: V[] = [[p[0] - a, p[1], p[2] - b], [p[0] + a, p[1], p[2] + b], [q[0] + a * 0.8, q[1], q[2] + b * 0.8], [q[0] - a * 0.8, q[1], q[2] - b * 0.8]]; m.face(s > 0 ? f : [...f].reverse(), '#ffe0a0', 0, 'glow'); } p = q; } }, 6, false).children[0] as THREE.Mesh; this.spark.frustumCulled = false; this.spark.visible = false; this.cloud.add(this.spark); root.add(this.cloud);
    const drop = shape((m) => { m.lathe([[0.001, 0], [0.13, 0.05], [0.16, 0.15], [0.09, 0.28], [0.001, 0.4]], (i) => mix('#ffe2a0', '#ffb850', i * 0.2), 9, 1, 1, 'glow'); for (const s of [-1, 1]) { const q: V[] = [[-0.035, 0.4, 0], [0.035, 0.4, 0], [0, 3.4, 0]]; m.face(s > 0 ? q : [...q].reverse(), '#e8a860', 0, 'glow'); } }, 2, false).children[0] as THREE.Mesh;
    this.dew = new THREE.InstancedMesh(drop.geometry, many.glow, 46); this.dew.frustumCulled = false; this.dew.count = 0; root.add(this.dew);
  }
  /** 回傳這一格撿到的凝露數量。 */
  update(dt: number, town: Town, eye: THREE.Vector3, gone: Set<string>, sound: (n: string, g: number, p: THREE.Vector3, rate: number) => void): number {
    this.t += dt; const s = town.storm, on = s.power > 0.01 && !isDeep(eye.x), d = Math.hypot(s.x - eye.x, s.z - eye.z); this.cloud.visible = on; this.bolt = Math.max(0, this.bolt - dt * 3.2);
    if (on) {
      const y = Math.max(118, wild(s.x, s.z) + 92); this.cloud.position.set(s.x, y, s.z);
      for (const q of this.puffs) { const a = q.a + this.t * 0.012, k = s.power * q.s * (1 + 0.05 * Math.sin(this.t * 0.4 + q.a * 3)); q.o.position.set(Math.cos(a) * q.r, q.y, Math.sin(a) * q.r); q.o.rotation.y = q.a + this.t * 0.02; q.o.scale.set(k, k * 0.8, k); }
      const u = this.veil.material.uniforms; u.uK!.value = s.power * (d < STORM.r ? THREE.MathUtils.smoothstep(d, STORM.r * 0.45, STORM.r) : 1); this.veil.visible = d > STORM.r * 0.45;
      this.next -= dt; if (this.next < 0) { this.next = 4 + Math.random() * 11; this.bolt = 1; this.spark.position.set((Math.random() - 0.5) * STORM.r, -8, (Math.random() - 0.5) * STORM.r); this.spark.rotation.y = Math.random() * 6; const at = this.cloud.position.clone(), far = d; setTimeout(() => sound('bell-big', 5 * Math.exp(-far / 260), at, 0.2), Math.min(2600, far * 3)); setTimeout(() => sound('growl', 5 * Math.exp(-far / 220), at, 0.3), Math.min(2700, far * 3 + 90)); }
      this.spark.visible = this.bolt > 0.35 && Math.sin(this.bolt * 40) > -0.3;
    }
    // 凝露：只有風暴走過的地方才有，當天撿完就沒了
    const key = `${town.day}-${Math.floor(town.hour * 6)}`; if (key !== this.key) { this.key = key; this.list = dewAt(town.day, town.hour); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(); let n = 0, got = 0;
    for (const q of this.list) { if (gone.has(q.id)) continue; const f = Math.hypot(q.x - eye.x, q.z - eye.z); if (f < 1.5 && Math.abs(q.y + 1.5 - eye.y) < 2) { gone.add(q.id); got++; continue; } if (f > 320) continue; const k = (1 + 0.1 * Math.sin(this.t * 2.4 + q.x)) * (1 + Math.min(1.6, f / 90)); this.dew.setMatrixAt(n++, M.compose(P.set(q.x, q.y + 0.1 + 0.05 * Math.sin(this.t * 1.7 + q.z), q.z), Q.setFromAxisAngle(S.set(0, 1, 0), this.t * 0.6 + q.x), new THREE.Vector3(k, k, k))); }
    this.dew.count = isDeep(eye.x) ? 0 : n; this.dew.visible = this.dew.count > 0; this.dew.instanceMatrix.needsUpdate = true; return got;
  }
}
