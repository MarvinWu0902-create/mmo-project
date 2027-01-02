import { height, Rng, type Stuff } from '@hengmu/core';
import * as THREE from 'three';

interface Bit { p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; size: number; kind: 'spark' | 'chip' | 'shard'; spin: number; home?: THREE.Vector3 }
const SPARK: Record<Stuff | 'parry', { color: string; n: number; speed: number; chip?: string }> = {
  fur: { color: '#ffd58a', n: 9, speed: 3.6, chip: '#e0623a' }, shell: { color: '#b9f0df', n: 12, speed: 4.5, chip: '#77a79b' }, wood: { color: '#ffd9a0', n: 5, speed: 3, chip: '#b98557' },
  stone: { color: '#fff0cf', n: 14, speed: 5, chip: '#a99a8c' }, metal: { color: '#fff6d8', n: 24, speed: 7 }, parry: { color: '#fff2c0', n: 34, speed: 8 },
};

/** 火花、碎片、劍光與歸根效果。全部共用固定數量的物件，戰鬥中不再配置記憶體。 */
export class Fx {
  private bits: Bit[] = [];
  /** 腳下的高度：測試場與野外各有一份，碎片才會落在真正的地面上。 */
  ground: (x: number, z: number, y: number) => number = height;
  private readonly glow: THREE.InstancedMesh;
  private readonly chips: THREE.InstancedMesh;
  private readonly rng = new Rng(9);
  private readonly trail: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private past: [THREE.Vector3, THREE.Vector3, number][] = [];
  private readonly rings: { m: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; t: number; life: number; size: number; flat: boolean }[] = [];
  private readonly roots: { m: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>; t: number }[] = [];
  private static readonly N = 620;
  private static readonly SEG = 40;

  constructor(private readonly scene: THREE.Scene) {
    this.glow = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ toneMapped: false }), Fx.N);
    this.chips = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshLambertMaterial(), 160);
    for (const m of [this.glow, this.chips]) { m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color()); scene.add(m); }
    const g = new THREE.BufferGeometry();
    const n = Fx.SEG * 2;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
    const idx: number[] = [];
    for (let i = 0; i < Fx.SEG - 1; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setIndex(idx);
    this.trail = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, k: { value: 1 } },
      vertexShader: 'attribute vec2 a; varying vec2 w; void main(){ w = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 w; uniform vec3 c; uniform float k; void main(){ float e = smoothstep(0.0, 1.0, w.x); gl_FragColor = vec4(mix(c, vec3(1.0), pow(e, 6.0) * 0.7), 1.0) * w.y * e * e * k; }',
    }));
    this.trail.frustumCulled = false;
    scene.add(this.trail);
  }

  spark(at: [number, number, number], stuff: Stuff | 'parry', dir: THREE.Vector3, power = 1): void {
    const s = SPARK[stuff], r = this.rng;
    const add = (kind: 'spark' | 'chip', speed: number, size: number, life: number) => this.push({
      p: new THREE.Vector3(...at), v: dir.clone().multiplyScalar(speed * r.range(0.1, 0.9)).add(new THREE.Vector3(r.range(-1, 1), r.range(-0.3, 1.1), r.range(-1, 1)).multiplyScalar(speed * 0.6)),
      t: 0, life: life * r.range(0.6, 1.2), size: size * r.range(0.6, 1.3), kind, spin: r.range(-12, 12), home: new THREE.Vector3().setFromColor(new THREE.Color(kind === 'chip' ? s.chip! : s.color)),
    });
    for (let i = 0; i < s.n * power; i++) add('spark', s.speed, 0.016, 0.28);
    if (s.chip) for (let i = 0; i < 7 * power; i++) add('chip', 2.6, 0.035, 0.6);
  }

  /** 落地揚起的草屑或塵土。 */
  dust(at: [number, number, number], color: string, n: number, power: number): void { const r = this.rng, c = new THREE.Vector3().setFromColor(new THREE.Color(color)); for (let i = 0; i < n; i++) { const a = r.range(0, 6.283), v = power * r.range(0.4, 1); this.push({ p: new THREE.Vector3(at[0] + Math.cos(a) * 0.3, at[1] + 0.05, at[2] + Math.sin(a) * 0.3), v: new THREE.Vector3(Math.cos(a) * v, r.range(0.5, 1.4) * power * 0.7, Math.sin(a) * v), t: 0, life: r.range(0.4, 0.8), size: r.range(0.015, 0.045), kind: 'chip', spin: r.range(-10, 10), home: c }); } }
  ring(at: [number, number, number], color: string, size: number, life: number, flat = false): void {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    m.position.set(...at);
    if (flat) m.rotation.x = -Math.PI / 2;
    this.scene.add(m);
    this.rings.push({ m, t: 0, life, size, flat });
  }

  /** 歸根：化為琥珀碎片，浮起片刻，再被地面細根吸走。 */
  dissolve(points: THREE.Vector3[], center: [number, number, number]): void {
    const amber = ['#ffb640', '#ffd27a', '#ff9a3c', '#fff0c0'].map((c) => new THREE.Vector3().setFromColor(new THREE.Color(c)));
    const r = this.rng, top = center[1] + 1, height = (x: number, z: number): number => this.ground(x, z, top), y = height(center[0], center[2]);
    for (const p of points) {
      const out = p.clone().sub(new THREE.Vector3(center[0], p.y, center[2]));
      this.push({ p: p.clone(), v: out.multiplyScalar(1.1).add(new THREE.Vector3(r.range(-0.4, 0.4), r.range(0.5, 1.9), r.range(-0.4, 0.4))), t: -r.range(0, 0.12), life: r.range(1.0, 1.55), size: r.range(0.018, 0.05), kind: 'shard', spin: r.range(-9, 9), home: r.pick(amber) });
    }
    const line: number[] = [];
    for (let i = 0; i < 14; i++) {
      let a = (i / 14) * Math.PI * 2, x = center[0], z = center[2];
      for (let k = 0; k < 6; k++) {
        const nx = x + Math.cos(a) * 0.24, nz = z + Math.sin(a) * 0.24;
        line.push(x, height(x, z) + 0.03, z, nx, height(nx, nz) + 0.03, nz);
        x = nx; z = nz; a += r.range(-0.5, 0.5);
      }
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
    const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffc45c', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.scene.add(m);
    this.roots.push({ m, t: 0 });
    this.ring([center[0], y + 0.06, center[2]], '#ffb640', 1.7, 0.8, true);
  }

  private push(b: Bit): void { if (this.bits.length < Fx.N) this.bits.push(b); }

  /** 劍身每一格都記錄，連成劍光。 */
  sweep(now: number, blade: [THREE.Vector3, THREE.Vector3] | null, color: string, strength: number): void {
    const keep = 0.15;
    if (blade) {
      const last = this.past[this.past.length - 1];
      // 補上中間點，慢速裝置的弧線也保持圓滑
      if (last && now - last[2] < 0.1) for (let k = 1; k < 4; k++) {
        const t = k / 4, a = last[0].clone().lerp(blade[0], t), b = last[1].clone().lerp(blade[1], t);
        this.past.push([a, b, last[2] + (now - last[2]) * t]);
      }
      this.past.push([...blade, now]);
      this.trail.material.uniforms.c!.value.set(color);
      this.trail.material.uniforms.k!.value = strength;
    }
    this.past = this.past.filter((q) => now - q[2] < keep).slice(-Fx.SEG);
    const p = this.trail.geometry.getAttribute('position') as THREE.BufferAttribute, a = this.trail.geometry.getAttribute('a') as THREE.BufferAttribute;
    this.past.forEach(([b, t, at], i) => {
      const k = 1 - (now - at) / keep;
      p.setXYZ(i * 2, b.x, b.y, b.z); p.setXYZ(i * 2 + 1, t.x, t.y, t.z);
      a.setXY(i * 2, 0, k); a.setXY(i * 2 + 1, 1, k);
    });
    p.needsUpdate = a.needsUpdate = true;
    this.trail.geometry.setDrawRange(0, Math.max(0, this.past.length - 1) * 6);
    this.trail.visible = this.past.length > 1;
  }

  update(dt: number, camera: THREE.Camera): void {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    let g = 0, h = 0;
    this.bits = this.bits.filter((b) => (b.t += dt) < b.life);
    for (const b of this.bits) {
      const u = Math.max(0, b.t) / b.life;
      if (b.t > 0) {
        if (b.kind === 'shard') {
          if (u < 0.5) { b.v.multiplyScalar(Math.exp(-2.4 * dt)); b.p.addScaledVector(b.v, dt); }
          else { b.v.y -= 15 * dt; b.v.x *= Math.exp(-3 * dt); b.v.z *= Math.exp(-3 * dt); b.p.addScaledVector(b.v, dt); const y = this.ground(b.p.x, b.p.z, b.p.y + 0.5); if (b.p.y < y) { b.p.y = y; b.v.set(0, 0, 0); } }
        } else { b.v.y -= (b.kind === 'chip' ? 11 : 7) * dt; b.v.multiplyScalar(Math.exp(-(b.kind === 'chip' ? 1 : 3.5) * dt)); b.p.addScaledVector(b.v, dt); }
      }
      const k = b.size * (b.kind === 'shard' ? Math.min(1, (1 - u) * 3) : 1 - u * u);
      if (b.kind === 'spark') { const L = b.v.length(); q.setFromUnitVectors(up, d.copy(b.v).multiplyScalar(1 / (L || 1))); s.set(k * 0.55, k * (1 + L * 0.9), k * 0.55); } else { q.setFromAxisAngle(d.set(1, 0.6, 0.3).normalize(), b.spin * b.t); s.setScalar(k); }
      m.compose(b.p, q, s);
      c.setRGB(b.home!.x, b.home!.y, b.home!.z);
      if (b.kind === 'chip') { if (h < 160) { this.chips.setMatrixAt(h, m); this.chips.setColorAt(h++, c); } } else { this.glow.setMatrixAt(g, m); this.glow.setColorAt(g++, c); }
    }
    this.glow.count = g; this.chips.count = h;
    for (const x of [this.glow, this.chips]) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]!;
      const u = (r.t += dt) / r.life;
      if (!r.flat) r.m.quaternion.copy(camera.quaternion);
      r.m.scale.setScalar(r.size * (1 - (1 - Math.min(u, 1)) ** 3) + 0.01);
      r.m.material.opacity = Math.max(0, 1 - u) ** 1.5;
      if (u >= 1) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(i, 1); }
    }
    for (let i = this.roots.length - 1; i >= 0; i--) {
      const r = this.roots[i]!;
      const u = (r.t += dt) / 1.9;
      r.m.material.opacity = Math.sin(Math.min(1, u) * Math.PI) ** 1.2;
      if (u >= 1) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.roots.splice(i, 1); }
    }
  }
}
