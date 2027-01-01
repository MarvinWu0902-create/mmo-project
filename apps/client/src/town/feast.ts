import { canal, feastOf, Rng, SIZE, SQUARE, STREETS, type City, type Feast, type Town } from '@hengmu/core';
import * as THREE from 'three';
import { many } from '../look.ts';
import { Mason, mix, type V } from './masonry.ts';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const inst = (make: (m: Mason) => void, n: number, tag: 'toon' | 'glow'): THREE.InstancedMesh => { const m = new Mason(new Rng(3), true); make(m); const q = new THREE.InstancedMesh(m.geometry(tag)!, tag === 'toon' ? many.toon : many.glow, n); q.frustumCulled = false; q.count = 0; return q; };
const MAIN = ['長街', '橋頭街', '東市街', '麥香街', '鐵砧街', '布市街', '燈堂坡道'];

/** 節日的佈置：提燈節的燈河、花祭的花瓣、風箏日的天空。 */
export class Festival {
  today: Feast | null = null;
  private readonly root = new THREE.Group();
  private readonly strings: THREE.InstancedMesh[] = [];
  private readonly rising: THREE.InstancedMesh; private readonly floating: THREE.InstancedMesh;
  private readonly flowers: THREE.InstancedMesh[] = []; private readonly carpet: THREE.InstancedMesh[] = []; private readonly petals: THREE.InstancedMesh[] = [];
  private readonly kites: { o: THREE.Group; line: THREE.Line; p: THREE.Vector3 }[] = [];
  private readonly seeds: [number, number, number, number][] = [];
  private t = 0;

  constructor(parent: THREE.Object3D, city: City, low: boolean) {
    parent.add(this.root);
    const r = new Rng(77), land = city.map.land!, spots: V[] = [];
    // 沿著大路掛過街，左右交錯、往中間垂
    for (const name of MAIN) { const s = STREETS.find((q) => q.name === name)!; s.line.forEach(([x, z], i) => { const q = s.line[i + 1]; if (!q || i % 2) return; const L = Math.hypot(q[0] - x, q[1] - z) || 1, nx = (q[1] - z) / L, nz = -(q[0] - x) / L, n = 7; for (let k = 0; k <= n; k++) { const u = k / n - 0.5, a = x + nx * u * (s.w + 1.6) + ((q[0] - x) * (k % 2)) / 5, b = z + nz * u * (s.w + 1.6); spots.push([a, land(x, z) + 4.5 - Math.cos(u * Math.PI) * 0.75, b]); } }); }
    for (let k = 0; k < 90; k++) { const a = (k / 90) * 6.283 * 3, R = 9 + Math.floor(k / 30) * 3.6; spots.push([SQUARE.x - 3 + Math.cos(a) * R, 4.6 + Math.sin(k * 1.1) * 0.35, SQUARE.z - 4 + Math.sin(a) * R]); }
    const fill = (list: THREE.InstancedMesh[], size: [number, number]) => spots.forEach((p, i) => { const m = list[i % list.length]!; m.setMatrixAt(m.count++, M.compose(P.set(...p), Q.setFromEuler(E.set(0, i, 0)), S.setScalar(r.range(...size)))); });
    const room = Math.ceil(spots.length / 3) + 1;
    for (const c of ['#ffc060', '#ff8a5a', '#ffe0a0']) this.strings.push(inst((m) => m.lathe([[0.03, -0.17], [0.13, -0.1], [0.155, 0], [0.13, 0.1], [0.03, 0.17]], c, 9, 1, 1, 'glow'), room, 'glow'));
    fill(this.strings, [0.8, 1.3]);
    for (const [c, d] of [['#e07aa0', '#f4ead8'], ['#f0c04a', '#e0623a'], ['#f4ead8', '#9a7ac8']] as const) this.flowers.push(inst((m) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i / 9; m.at(Math.cos(a) * 0.15 * k, Math.sin(i * 1.7) * 0.09, Math.sin(a) * 0.15 * k, () => m.lathe([[0.001, -0.05], [0.07, 0], [0.03, 0.05], [0.001, 0.03]], i % 3 === 2 ? '#7a9a4a' : i % 2 ? c : d, 6)); } }, room, 'toon'));
    fill(this.flowers, [0.9, 1.5]);
    // 地上的花毯：一圈一圈的圖案
    const petal = (c: string) => (m: Mason) => { const p: V[] = [[-0.045, 0, 0.0], [0, 0, 0.06], [0.045, 0, 0.0], [0, 0, -0.06]]; m.face(p, c); m.face([...p].reverse(), mix(c, '#ffffff', 0.25)); };
    const COLOR = ['#e07aa0', '#f6ead8', '#f0c04a', '#e0623a'];
    for (const c of COLOR) { this.carpet.push(inst(petal(c), low ? 500 : 1100, 'toon')); this.petals.push(inst(petal(c), low ? 70 : 170, 'toon')); }
    const beds: [number, number][] = [...Array.from({ length: 8 }, (_, k) => city.map.nodes[`p${k}`]!), [66, 25], [36, 9.5], [50, 12.5], [24, 13.6], [122, 24], [62, 46]];
    for (const [x, z] of beds) for (let i = 0; i < (low ? 120 : 260); i++) { const ring = r.int(1, 7), a = r.range(0, 6.283), R = ring * 0.23 + r.range(-0.07, 0.07) + Math.cos(a * 6) * 0.06 * ring * 0.4, m = this.carpet[(ring + (ring > 4 && Math.cos(a * 6) > 0 ? 1 : 0)) % 4]!; if (m.count >= m.instanceMatrix.count) continue; const u = x + Math.cos(a) * R, v = z + Math.sin(a) * R; m.setMatrixAt(m.count++, M.compose(P.set(u, land(u, v) + 0.03 + r.next() * 0.01, v), Q.setFromEuler(E.set(0, r.range(0, 6), 0)), S.setScalar(r.range(0.9, 1.6)))); }
    this.rising = inst((m) => { m.lathe([[0.2, -0.26], [0.27, -0.05], [0.26, 0.16], [0.14, 0.3], [0.001, 0.32]], (i) => ['#ffe0a0', '#ffc060', '#ff9a50', '#e8783a'][i] ?? '#ffc060', 8, 1, 1, 'glow'); }, low ? 160 : 380, 'glow');
    this.floating = inst((m) => { m.at(0, 0.07, 0, () => m.lathe([[0.001, -0.06], [0.09, 0], [0.001, 0.12]], '#ffd080', 7, 1, 1, 'glow')); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; m.face([[Math.cos(a - 0.4) * 0.1, 0.01, Math.sin(a - 0.4) * 0.1], [Math.cos(a + 0.4) * 0.1, 0.01, Math.sin(a + 0.4) * 0.1], [Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24]].reverse() as V[], '#ff9ab0', 0, 'glow'); } }, low ? 90 : 220, 'glow');
    for (let i = 0; i < 400; i++) this.seeds.push([r.next(), r.next(), r.next(), r.next()]);
    for (let i = 0; i < 20; i++) {
      const c = ['#d8402e', '#2f8a86', '#e8b23c', '#6b4a9a', '#4f7fc0', '#e07aa0'][i % 6]!, d = mix(c, '#fff4dc', 0.75), m = new Mason(new Rng(i + 1), true), k = i % 3;
      const out: V[] = k === 0 ? [[0, -1, 0], [0.7, 0.25, -0.1], [0, 0.8, 0], [-0.7, 0.25, -0.1]] : k === 1 ? [[0, -0.5, 0], [1.1, 0.1, -0.2], [0.5, 0.45, 0], [0, 0.35, 0], [-0.5, 0.45, 0], [-1.1, 0.1, -0.2]] : [[-0.55, -0.6, 0], [0.55, -0.6, 0], [0.55, 0.6, 0], [-0.55, 0.6, 0]];
      out.forEach((p, n) => { const q = out[(n + 1) % out.length]!; m.face([[0, 0, 0.05], p, q], n % 2 ? c : d); m.face([[0, 0, 0.05], q, p], n % 2 ? c : d); });
      for (let n = 0; n < 7; n++) for (const s of [0, 1]) { const y = -0.9 - n * 0.35, a = Math.sin(n * 0.9) * 0.16, b = Math.sin((n + 1) * 0.9) * 0.16, w = 0.09 - n * 0.008, f: V[] = [[a - w, y, 0], [a + w, y, 0], [b + w, y - 0.33, 0], [b - w, y - 0.33, 0]]; m.face(s ? f : f.reverse(), n % 2 ? c : d, 0, 'toon', [0.5, 0.5, 0.8, 0.8]); }
      const o = new THREE.Group(); o.add(new THREE.Mesh(m.geometry('toon')!, many.toon)); o.scale.setScalar(1.5);
      const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(27), 3)), new THREE.LineBasicMaterial({ color: '#f4ead8', transparent: true, opacity: 0.55 })); line.frustumCulled = false;
      o.visible = line.visible = false; this.root.add(o, line); this.kites.push({ o, line, p: new THREE.Vector3() });
    }
    this.root.add(...this.strings, ...this.flowers, ...this.carpet, ...this.petals, this.rising, this.floating);
    this.begin(1);
  }
  begin(day: number): void {
    this.today = feastOf(day); const f = this.today;
    for (const m of this.strings) m.visible = f === '提燈節';
    for (const m of [...this.flowers, ...this.carpet, ...this.petals]) m.visible = f === '花祭';
    this.rising.visible = this.floating.visible = f === '提燈節';
    for (const k of this.kites) k.o.visible = k.line.visible = false;
  }
  update(dt: number, town: Town, eye: THREE.Vector3): void {
    this.t += dt; const f = this.today, t = this.t;
    if (!f) return;
    if (f === '花祭') {
      const on = !town.indoors && town.rain < 0.5, base = town.ground.map.land?.(eye.x, eye.z) ?? 0;
      this.petals.forEach((m, j) => { m.visible = on; if (!on) return; m.count = m.instanceMatrix.count; for (let i = 0; i < m.count; i++) { const [a, b, c, d] = this.seeds[(i + j * 97) % 400]!, w = 26, y = 9 * (1 - ((t * (0.07 + d * 0.05) + c) % 1)), wrap = (v: number, o: number) => o - w / 2 + ((((v - o + w / 2) % w) + w) % w), x = wrap(a * w + t * (0.5 + town.wind * 1.8) + Math.sin(t * 1.3 + i) * 0.5, eye.x), z = wrap(b * w + Math.cos(t * 1.1 + i * 2) * 0.5, eye.z); m.setMatrixAt(i, M.compose(P.set(x, base - 0.4 + y, z), Q.setFromEuler(E.set(t * 2 + i, t * 1.4 + i * 2, t + i)), S.setScalar(0.9 + d * 0.7))); } m.instanceMatrix.needsUpdate = true; });
    } else if (f === '提燈節') {
      const k = THREE.MathUtils.clamp((town.hour - 18.3) / 1.5, 0, 1) * (town.hour > 23.3 ? 0 : 1), dry = 1 - Math.min(1, town.rain * 1.5), n = Math.floor(this.rising.instanceMatrix.count * k * dry);
      this.rising.count = n; this.floating.count = Math.floor(this.floating.instanceMatrix.count * k);
      for (let i = 0; i < n; i++) { const [a, b, c, d] = this.seeds[i % 400]!, u = (t * (0.008 + d * 0.006) + c) % 1, y = 3 + u * 95, x = (i % 3 ? SQUARE.x + (a - 0.5) * 90 : SIZE.x0 + a * 230) + u * 26 * (0.4 + town.wind) + Math.sin(t * 0.3 + i) * 1.2, z = (i % 3 ? SQUARE.z + (b - 0.5) * 80 : SIZE.z0 + b * 230) + Math.cos(t * 0.24 + i) * 1.2; this.rising.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(Math.sin(t * 0.7 + i) * 0.09, i, Math.cos(t * 0.6 + i) * 0.09)), S.setScalar(Math.min(1, u * 14) * Math.min(1, (1 - u) * 5) * (1.1 + d * 0.9)))); }
      for (let i = 0; i < this.floating.count; i++) { const [a, b, , d] = this.seeds[i % 400]!, z = SIZE.z0 + ((b * 230 + t * 0.28 + i * 7) % 230); this.floating.setMatrixAt(i, M.compose(P.set(canal(z) + (a - 0.5) * 5.6, -1.13 + Math.sin(t * 1.2 + i) * 0.02, z), Q.setFromEuler(E.set(0, t * 0.1 + i, 0)), S.setScalar(1.7 + d * 0.9))); }
      this.rising.instanceMatrix.needsUpdate = this.floating.instanceMatrix.needsUpdate = true;
    } else {
      const kids = town.residents.filter((q) => q.act === 'kite');
      this.kites.forEach((k, i) => {
        const r = kids[i]; k.o.visible = k.line.visible = !!r && town.rain < 0.4; if (!r || !k.o.visible) return;
        const h = 11 + (i * 3.7) % 12, d = 7 + ((i * 5.1) % 8), a = 0.7 + Math.sin(t * 0.25 + i) * 0.35 + (i % 5) * 0.16, hand = P.set(r.pos[0], r.pos[1] + 1.25, r.pos[2]), to = new THREE.Vector3(hand.x + Math.cos(a) * d, hand.y + h + Math.sin(t * 0.8 + i * 2) * 1.3, hand.z + Math.sin(a) * d + Math.sin(t * 0.55 + i) * 1.6);
        if (k.p.distanceTo(to) > 20) k.p.copy(to); k.p.lerp(to, 1 - Math.exp(-dt * 2)); k.o.position.copy(k.p); k.o.rotation.set(0.65 + Math.sin(t * 1.1 + i) * 0.12, Math.atan2(hand.x - k.p.x, hand.z - k.p.z), Math.sin(t * 1.3 + i * 1.7) * 0.3, 'YXZ');
        const at = k.line.geometry.getAttribute('position') as THREE.BufferAttribute; for (let n = 0; n < 9; n++) { const u = n / 8; at.setXYZ(n, hand.x + (k.p.x - hand.x) * u, hand.y + (k.p.y - hand.y) * u - Math.sin(u * Math.PI) * 1.1, hand.z + (k.p.z - hand.z) * u); } at.needsUpdate = true;
      });
    }
  }
}
