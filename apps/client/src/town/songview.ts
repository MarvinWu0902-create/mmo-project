import { awake, CIRCLES, isDeep, pitchOf, STYLES, tallOf, TOWER, type Circle, type Land, type Songs, type Town, wild } from '@hengmu/core';
import * as THREE from 'three';
import { shape } from './gear.ts';
import { mix, type V } from './masonry.ts';

const TAU = Math.PI * 2;
/** 每片地的石頭：石色、苔色、刻紋發光的顏色。 */
const SKIN: Record<Land, [string, string, string]> = { meadow: ['#b8a078', '#a8a048', '#ffc860'], forest: ['#7a8068', '#5f8040', '#b0f080'], marsh: ['#8a9498', '#5f8a78', '#80e8e0'], high: ['#c08a68', '#b0804a', '#ffb070'], ruin: ['#a89c94', '#8a8060', '#e0b0ff'], pith: ['#6f6078', '#584868', '#a0b8ff'], curl: ['#c8b09c', '#98786a', '#ffe0c0'], honey: ['#d07a1c', '#98500f', '#ffc040'], deep: ['#888888', '#666666', '#ffffff'] };
interface Ring { c: Circle; o: THREE.Group; runes: { o: THREE.Mesh; k: number; y: number }[]; heart: THREE.Mesh; beat: number; beam: THREE.Mesh; lift: number; queue: { i: number; at: number }[]; call: number }
/** 石歌的立石、刻紋的光，以及遠處塔上一圈一圈亮起的環。 */
export class SongView {
  private readonly rings: Ring[] = []; private readonly bands: { o: THREE.Mesh; land: Land; k: number }[] = []; private t = 0;
  constructor(root: THREE.Object3D) {
    // 塔環與光柱不被霧吃掉，隔著整片初環也看得見
    const far = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    CIRCLES.forEach((c, n) => {
      const [stone, moss, lit] = SKIN[c.land], o = new THREE.Group(), base = c.stones.reduce((a, s) => a + s.y, 0) / c.stones.length, by = Math.min(...c.stones.map((s) => s.y), base); o.position.set(c.x, 0, c.z);
      const body = shape((m) => {
        c.stones.forEach((s, i) => m.at(s.x - c.x, s.y, s.z - c.z, () => {
          // 每片地的石頭長得不一樣：圓肩、樹樁、水磨、風蝕、方柱、尖齒
          const h = tallOf(s), w = 0.5 - s.deg * 0.02, form = [[1, 1.06, 0.95, 0.62], [1.1, 0.86, 0.9, 1.0], [0.8, 1.1, 1.05, 0.5], [1.15, 0.7, 1.05, 0.75], [1, 1, 1, 1], [1.2, 0.9, 0.6, 0.2]][n]!, sides = [9, 11, 12, 8, 4, 5][n]!;
          m.lathe([[w * form[0]! * 1.06, -0.5], [w * form[0]!, h * 0.12], [w * form[1]!, h * 0.45], [w * form[2]!, h * 0.78], [w * form[3]! * 0.9, h * 0.97], [0.001, h * 1.01]], (j, k) => mix(mix(stone, moss, j < 1 ? 0.7 : j === 4 ? 0.55 : ((k + i) % 4) * 0.06), '#3a2a34', j === 1 && k % 3 === 0 ? 0.14 : 0), sides, 1, 0.62);
          for (let k = 0; k < 4; k++) { const a = k * 1.9 + i; m.at(Math.cos(a) * w * 1.15, -0.06, Math.sin(a) * w * 0.9, () => m.lathe([[0.001, 0], [0.14, 0.02], [0.1, 0.12], [0.001, 0.15]], moss, 6)); }
          for (let k = 0; k < s.mark; k++) m.box((k - (s.mark - 1) / 2) * 0.1, h * 0.38, w * 0.62, 0.045, 0.24, 0.05, '#4a3a40', 0, 'flrtd');
        }, s.yaw));
        // 中間的聽石：被手摸得發亮的凹面
        m.at(0, by - 0.1 + (base - by) * 0.2, 0, () => { m.lathe([[0.62, -0.4], [0.58, 0.3], [0.44, 0.62], [0.4, 0.68], [0.26, 0.62], [0.001, 0.56]], (j, k) => mix(j > 2 ? mix(stone, '#fff0d0', 0.35) : stone, moss, j < 1 ? 0.6 : (k % 3) * 0.08), 11); // 一圈一圈往外的踏石，把人帶到中間
          for (let i = 0; i < 16; i++) { const a = i * 0.72 + n, q = 1.05 + i * 0.17, u = Math.cos(a) * q, w = Math.sin(a) * q, y = wild(c.x + u, c.z + w) - (by - 0.1 + (base - by) * 0.2); m.at(u, y - 0.05, w, () => m.lathe([[0.2 + (i % 3) * 0.05, 0], [0.19 + (i % 3) * 0.05, 0.08], [0.001, 0.11]], mix(stone, moss, (i % 4) * 0.18), 6), a); }
          // 高地上石頭隔得遠，立一根風旗讓人認得出中間在哪
          if (c.twist === 'wind') { m.tube([[0.5, -0.3, 0.3], [0.56, 2.6, 0.34], [0.5, 5.2, 0.3]], 0.07, '#7a5238', 6); for (let k = 0; k < 5; k++) { const y = 5 - k * 0.52, l = 1.5 - k * 0.16, f: V[] = [[0.5, y, 0.3], [0.5, y - 0.34, 0.3], [0.5 + l, y - 0.3 - k * 0.05, 0.3 + l * 0.35]], t = ['#d8583c', '#f0c860', '#4f9aa0', '#e8e0d0', '#9a5a88'][k]!; m.face(f, t); m.face([...f].reverse(), t); } } }, 0);
      }, 20 + n, true); o.add(body);
      const one = (make: Parameters<typeof shape>[0]): THREE.Mesh => { const q = shape(make, 3, false).children[0] as THREE.Mesh; o.add(q); return q; };
      const runes = c.stones.map((s) => { const h = tallOf(s), w = (0.5 - s.deg * 0.02) * 0.66, q = one((m) => { const r = 0.14; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, b = ((i + 1) / 10) * TAU; m.face([[Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(b) * r, Math.sin(b) * r, 0], [Math.cos(b) * (r - 0.04), Math.sin(b) * (r - 0.04), 0], [Math.cos(a) * (r - 0.04), Math.sin(a) * (r - 0.04), 0]], lit, 0, 'glow'); } for (let k = 0; k <= s.deg; k++) m.box(0, -0.2 - k * 0.09, 0, 0.2 - k * 0.015, 0.035, 0.01, lit, 0, 'f', 'glow'); m.box(0, 0, 0, 0.06, 0.06, 0.01, lit, 0, 'f', 'glow'); }); q.position.set(s.x - c.x + Math.sin(s.yaw) * (w + 0.06), s.y + h * 0.68, s.z - c.z + Math.cos(s.yaw) * (w + 0.06)); q.rotation.y = s.yaw; return { o: q, k: 0, y: s.y + h * 0.68 }; });
      const heart = one((m) => m.lathe([[0.27, 0], [0.18, 0.03], [0.001, 0.05]], lit, 11, 1, 1, 'glow')); heart.position.y = by + 0.5;
      const beam = one((m) => { for (const s of [-1, 1]) for (const q of [[[-0.5, 0, 0], [0.5, 0, 0], [0.12, 150, 0], [-0.12, 150, 0]], [[0, 0, -0.5], [0, 0, 0.5], [0, 150, 0.12], [0, 150, -0.12]]] as V[][]) m.face(s > 0 ? q : [...q].reverse(), lit, 0, 'glow'); }); beam.material = far; beam.position.y = by; beam.visible = false; beam.frustumCulled = false;
      root.add(o); this.rings.push({ c, o, runes, heart, beat: 0, beam, lift: 0, queue: [], call: 4 + n });
      // 塔上的環
      const H = TOWER.top - 40, y = 120 + n * 48, r = (TOWER.r - 5 * ((y - 40) / H)) * 1.14, band = shape((m) => { const k = 30; for (let i = 0; i < k; i++) { const a = (i / k) * TAU, b = ((i + 1) / k) * TAU, j = (i % 5) * 1.4; for (const [d, t] of [[0, 2.6], [5 + j, 0.9]] as const) m.face([[Math.cos(b) * r, d, Math.sin(b) * r], [Math.cos(a) * r, d, Math.sin(a) * r], [Math.cos(a) * r, d + t, Math.sin(a) * r], [Math.cos(b) * r, d + t, Math.sin(b) * r]], lit, 0, 'glow'); } }, 2, false).children[0] as THREE.Mesh;
      band.material = far; band.position.set(TOWER.x, y, TOWER.z); band.visible = false; band.frustumCulled = false; root.add(band); this.bands.push({ o: band, land: c.land, k: 0 });
    });
  }
  /** 讓一顆石頭亮一下。 */
  flash(c: Circle, i: number, k = 1): void { this.rings.find((r) => r.c === c)!.runes[i]!.k = k; }
  pulse(c: Circle): void { this.rings.find((r) => r.c === c)!.beat = 1; }
  /** 中間的石頭唱一次：依序讓石頭亮起。 */
  sing(c: Circle, order: readonly number[], gap: number): void { const r = this.rings.find((q) => q.c === c)!; r.queue = order.map((d, k) => ({ i: c.stones.findIndex((s) => s.deg === d), at: this.t + 0.5 + k * gap })); }
  update(dt: number, town: Town, songs: Songs, eye: THREE.Vector3, hear: (voice: string, pitch: number, g: number, p: THREE.Vector3) => void): void {
    this.t += dt; const deep = isDeep(eye.x);
    for (const r of this.rings) {
      const d = Math.hypot(r.c.x - eye.x, r.c.z - eye.z), done = songs.done.has(r.c.land), up = awake(r.c, town.hour), run = songs.run.get(r.c.land) ?? 0; r.o.visible = !deep && d < (done ? 700 : 260);
      if (!r.o.visible) continue;
      r.o.children[0]!.visible = d < 260;
      while (r.queue[0] && r.queue[0].at < this.t) { const q = r.queue.shift()!, s = r.c.stones[q.i]!; r.runes[q.i]!.k = 1; hear(STYLES[r.c.land].lead, pitchOf(r.c, s.deg), 1.5, new THREE.Vector3(s.x, s.y + 1.5, s.z)); }
      // 還沒解開的圈，走近時會自己哼第一個音
      if (!done && up && d < 55 && d > 9) { r.call -= dt; if (r.call < 0) { r.call = 9; r.beat = 1; if (r.c.twist !== 'mute') hear(STYLES[r.c.land].lead, pitchOf(r.c, r.c.order[0]!), 1.1, new THREE.Vector3(r.c.x, r.heart.position.y + 0.5, r.c.z)); } }
      r.beat = Math.max(0, r.beat - dt * 0.5); r.heart.visible = d < 120 && (up || done); r.heart.scale.setScalar(0.7 + r.beat * 0.7 + (done ? 0.3 : 0));
      r.runes.forEach((q, i) => { const hot = done ? 0.75 + 0.15 * Math.sin(this.t * 1.4 + i) : run > 0 && r.c.order.slice(0, run).includes(r.c.stones[i]!.deg) ? 0.7 : up ? 0.34 : 0; q.k = Math.max(hot, q.k - dt * 0.9); q.o.visible = d < 120 && q.k > 0.02; q.o.scale.setScalar(0.55 + q.k * 0.9); });
      r.lift += ((done ? 1 : 0) - r.lift) * Math.min(1, dt * 0.6); r.beam.visible = r.lift > 0.02; r.beam.scale.set(r.lift * (0.8 + 0.2 * Math.sin(this.t * 0.8)), r.lift, r.lift * (0.8 + 0.2 * Math.sin(this.t * 0.8)));
    }
    for (const b of this.bands) { b.k += ((songs.done.has(b.land) ? 1 : 0) - b.k) * Math.min(1, dt * 0.35); b.o.visible = !deep && b.k > 0.01; b.o.scale.set(1, b.k * (0.92 + 0.08 * Math.sin(this.t * 0.9 + b.o.position.y)), 1); }
  }
}
