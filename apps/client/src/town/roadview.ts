import { Rng, type Happening, type Town } from '@hengmu/core';
import * as THREE from 'three';
import { many } from '../look.ts';
import { shape } from './gear.ts';
import { mix, type V } from './masonry.ts';

const TAU = Math.PI * 2;
/** 路上的事留在地上的東西：陷住的推車、包袱、根鬚、信，以及賽跑的終點。 */
export class RoadView {
  private o: THREE.Group | null = null; private part: Record<string, THREE.Object3D> = {}; private of: Happening | null = null; private t = 0;
  constructor(private readonly root: THREE.Object3D) {}
  private add(name: string, make: Parameters<typeof shape>[0], seed = 3): THREE.Group { const g = shape(make, seed, true); g.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) m.castShadow = m.material === many.toon; }); this.o!.add(g); this.part[name] = g; return g; }
  private bundle(name: string): THREE.Group { return this.add(name, (m) => { m.lathe([[0.001, 0], [0.2, 0.02], [0.25, 0.15], [0.14, 0.28], [0.001, 0.3]], (i, j) => ((i + j) % 2 ? '#c8553c' : '#e8d8b8'), 9); for (const s of [-1, 1]) { const q: V[] = [[0, 0.27, 0], [s * 0.14, 0.42, 0.04], [s * 0.2, 0.31, 0]]; m.face(q, '#c8553c'); m.face([...q].reverse(), '#a8432f'); } }); }
  private build(h: Happening, town: Town): void {
    this.o = new THREE.Group(); this.part = {}; const r = new Rng(h.seed + 5), y = town.ground.height(h.x, h.z, 400); this.o.position.set(h.x, y, h.z);
    if (h.kind === 'stuck') {
      this.add('mud', (m) => { const n = 14; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, f = (q: number, k: number): V => { const R = k * (1.5 + 0.3 * Math.sin(q * 3 + 1)), x = Math.sin(q) * R, z = Math.cos(q) * R; return [x, town.ground.height(h.x + x, h.z + z, 400) - y + 0.03 - (k < 0.6 ? 0.02 : 0), z]; }; m.face([f(a, 1), f(b, 1), f(b, 0.5), f(a, 0.5)], mix('#7a5638', '#8a6644', m.r.next())); m.face([f(a, 0.5), f(b, 0.5), [0, 0, 0]], '#5f422c'); } }, r.int(1, 99));
      const c = this.add('cart', (m) => {
        m.box(0, 0.62, 0, 1.05, 0.08, 1.7, '#a8764a', 0.05); for (const s of [-1, 1]) { m.box(s * 0.5, 0.82, 0, 0.06, 0.34, 1.7, s > 0 ? '#9a6a42' : '#b07f50', 0.05); m.box(0, 0.82, s * 0.82, 1.0, 0.34, 0.06, '#9a6a42', 0.05); m.tube([[s * 0.42, 0.66, 0.8], [s * 0.4, 0.72, 1.7], [s * 0.38, 0.82, 2.1]], 0.035, '#7a5236', 6); }
        for (const s of [-1, 1]) m.at(s * 0.62, 0.45, 0, () => { const n = 14, W = '#6a4630'; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, f = (q: number, R: number, x: number): V => [x, Math.sin(q) * R, Math.cos(q) * R]; for (const x of [-0.04, 0.04]) { const q: V[] = [f(a, 0.46, x), f(b, 0.46, x), f(b, 0.37, x), f(a, 0.37, x)]; m.face(x > 0 ? [...q].reverse() : q, W); } m.face([f(a, 0.46, -0.04), f(a, 0.46, 0.04), f(b, 0.46, 0.04), f(b, 0.46, -0.04)], '#8a6244'); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; m.tube([[0, 0, 0], [0, Math.sin(a) * 0.4, Math.cos(a) * 0.4]], 0.025, '#8a6244', 4); } });
        for (let i = 0; i < 5; i++) m.at(-0.25 + (i % 2) * 0.5, 0.68, -0.55 + Math.floor(i / 2) * 0.5, () => m.lathe([[0.001, 0], [0.2, 0.03], [0.24, 0.2], [0.12, 0.4], [0.14, 0.46], [0.001, 0.44]], ['#d8c090', '#c8a870', '#e0cca0'][i % 3]!, 8), i);
      }, r.int(1, 99)); c.rotation.set(0.1, h.yaw, 0.2, 'YXZ'); c.position.y = -0.22;
    }
    if (h.kind === 'thief') this.bundle('bag');
    if (h.kind === 'siege') this.bundle('bag').position.set(0.7, 0, 0.5);
    if (h.kind === 'calf') this.add('roots', (m) => { for (let i = 0; i < 7; i++) { const a = i * 0.9, s = i % 2 ? 1 : -1; m.tube([[Math.sin(a) * 0.75, -0.1, Math.cos(a) * 0.75], [Math.sin(a + s * 0.6) * 0.5, 0.34 + (i % 3) * 0.1, Math.cos(a + s * 0.6) * 0.5], [Math.sin(a + s * 1.5) * 0.3, 0.5, Math.cos(a + s * 1.5) * 0.3], [Math.sin(a + s * 2.6) * 0.7, -0.06, Math.cos(a + s * 2.6) * 0.7]], [0.06, 0.045, 0.035, 0.02], mix('#7a5638', '#5f6a3c', (i % 3) * 0.3), 5); } });
    if (h.kind === 'letter') this.add('post', (m) => { m.tube([[0, -0.1, 0], [0.03, 0.5, 0], [0, 0.95, 0.02]], [0.04, 0.03, 0.02], '#7a5638', 6); const q: V[] = [[-0.14, 0.52, 0.05], [0.14, 0.5, 0.05], [0.13, 0.72, 0.05], [-0.13, 0.73, 0.05]]; m.face(q, '#fbf0d8', 0, 'toon', [0.5, 0.5, 0.1, 0.1]); m.face([...q].reverse(), '#e8d8b8', 0, 'toon', [0.1, 0.1, 0.5, 0.5]); for (const s of [0.58, 0.63, 0.68]) m.box(0, s, 0.055, 0.18, 0.008, 0.004, '#6a5040', 0, 'f'); m.box(0, 0.74, 0.03, 0.05, 0.05, 0.05, '#d8a84a', 0, 'fblrt'); });
    if (h.kind === 'race' && h.goal) { const [gx, gz] = h.goal, gy = town.ground.height(gx, gz, 400), g = this.add('flag', (m) => { m.tube([[0, -0.1, 0], [0, 3.4, 0]], 0.05, '#7a5638', 6); for (let i = 0; i < 4; i++) { const a = i * 0.34, q: V[] = [[a, 3.3 - i * 0.05, 0], [a + 0.34, 3.25 - i * 0.05, 0], [a + 0.34, 2.65 + i * 0.1, 0], [a, 2.55 + i * 0.1, 0]], c = i % 2 ? '#e8b848' : '#c8553c'; m.face(q, c, 0, 'toon', [i * 0.22, i * 0.22 + 0.22, i * 0.22 + 0.22, i * 0.22]); m.face([...q].reverse(), c, 0, 'toon', [i * 0.22, i * 0.22 + 0.22, i * 0.22 + 0.22, i * 0.22]); } for (const s of [-1, 1]) for (const q of [[[-0.1, 3.4, 0], [0.1, 3.4, 0], [0.02, 26, 0], [-0.02, 26, 0]], [[0, 3.4, -0.1], [0, 3.4, 0.1], [0, 26, 0.02], [0, 26, -0.02]]] as V[][]) m.face(s > 0 ? q : [...q].reverse(), '#ffd070', 0, 'glow'); }); g.position.set(gx - h.x, gy - y, gz - h.z); }
    this.root.add(this.o);
  }
  update(dt: number, town: Town, h: Happening | null, eye: THREE.Vector3): void {
    this.t += dt;
    if (h !== this.of) { if (this.o) { this.root.remove(this.o); this.o = null; } this.of = h; if (h) this.build(h, town); }
    if (!h || !this.o) return;
    const p = this.part;
    if (p.cart) { const k = h.stage === 'won' ? 1 : h.work / 4, c = p.cart; c.position.y += (-0.22 + 0.22 * k - c.position.y) * Math.min(1, dt * 5); c.rotation.z += (0.2 * (1 - k) - c.rotation.z) * Math.min(1, dt * 5); const f = h.stage === 'won' ? 1.3 : h.work * 0.1; c.position.x += (Math.sin(h.yaw) * f - c.position.x) * Math.min(1, dt * 2); c.position.z += (Math.cos(h.yaw) * f - c.position.z) * Math.min(1, dt * 2); }
    if (h.kind === 'thief' && p.bag && h.body) { const b = h.body, held = h.stage === 'choice'; p.bag.visible = h.stage !== 'kept' && h.stage !== 'missed'; if (held) p.bag.position.set(eye.x - this.o.position.x - 0.28, eye.y - 0.75 - this.o.position.y, eye.z - this.o.position.z); else if (h.stage === 'won') { const w = h.who!.pos; p.bag.position.set(w[0] + 0.4 - this.o.position.x, w[1] - this.o.position.y, w[2] + 0.3 - this.o.position.z); } else { p.bag.position.set(b.x - Math.sin(b.yaw) * 0.2 - this.o.position.x, b.y + 0.55 + Math.abs(Math.sin(this.t * 9)) * 0.12 - this.o.position.y, b.z - Math.cos(b.yaw) * 0.2 - this.o.position.z); p.bag.rotation.y = this.t * b.v; } }
    if (p.roots) p.roots.scale.setScalar(Math.max(0.001, 1 - h.work / 3));
    if (p.post) p.post.visible = h.stage === 'wait';
  }
}
