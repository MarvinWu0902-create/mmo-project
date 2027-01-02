import { type Citizen, type City, type daily, GATES, ROSTER, type Resident, type Town, trips, type V3, yardOf } from '@hengmu/core';
import * as THREE from 'three';
import { blade, emblem, MARKS } from './crew.ts';
import { shape } from './gear.ts';
import { mix, type Mason, type V } from './masonry.ts';
import type { Reach } from './nookview.ts';
import type { Moment, Part } from './parts.ts';
import type { Counter } from './purse.ts';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), DAY = 'hengmu-town-gate';
export interface Move { r?: THREE.Vector3; l?: THREE.Vector3; curl?: number; lcurl?: number }
export interface Usher {
  town: Town; city: City; root: THREE.Object3D; port: Counter; who: ReadonlyMap<string, Citizen>; /** 板子上現在貼著的。 */ pinned(): daily.Ref[]; torn(): { id: string; at: number }[]; name(id: string): string;
  note(t: string, weight?: 0 | 1 | 2 | 3): void; page(title: string, text: string[]): void; bubble(id: string, text: string): void; voice(r: Resident, g?: number): void; wave(id: string): void; hear(n: string, g: number, p: THREE.Vector3, rate?: number): void; once(k: string): boolean; train(n: number): void;
  /** 動手：time 秒內雙手照 move 走；item 跟著手。 */ motion(m: { time: number; item?: THREE.Object3D; move(t: number): Move; cues: { at: number; run(): void }[]; done?: () => void }): void; front(x: number, y: number, z: number): THREE.Vector3; aim(): THREE.Quaternion; tap(at: THREE.Vector3, run: () => void): void; speak(id: string, mood: number, text: string[], done?: () => void): boolean; mates(): string[]; low: boolean;
}
const COLS = [-0.52, -0.18, 0.16, 0.5], ROWS = [1.64, 1.37, 1.1], PAPER = ['#f4ead0', '#eadab0', '#f8f0de', '#e6cfa2', '#efe2cc'];
const sky = (o: number): string => (o < 5 ? '凝' : o < 9.5 ? '初流' : o < 16 ? '滿流' : o < 19.8 ? '緩流' : '凝');

/** 出城與歸城、布告欄、鐵匠牆上的劍、操練場，還有第一天早上。 */
export class Rite implements Part {
  private readonly board = v(-8.86, 0, 5.19); private readonly turn = (25 * Math.PI) / 180; private papers: THREE.Group | null = null; private key = ''; private check = 0; private falling: { o: THREE.Group; t: number } | null = null;
  private readonly rack: { o: THREE.Object3D; ref: daily.Ref; home: THREE.Vector3; q: THREE.Quaternion }[] = []; private wall: V3 | null = null; private readonly yard; private readonly posts: { o: THREE.Object3D; k: number }[] = [];
  private readonly lamps: { o: THREE.Object3D; m: THREE.ShaderMaterial; kind: 'gate' | 'inn' | 'crown' }[] = []; private out: boolean; private since = 99; private log: { day: number; gone: number; back: number | null; gate: number; with: string[] }[] = []; private last = 0;
  /** 街聲與配樂現在該多大聲。出城時配樂退到只剩風，歸城時街聲湧上來。 */
  swell = 1; music = 1;
  constructor(private readonly h: Usher) {
    this.yard = yardOf(h.city); this.out = h.town.outside; try { const l = JSON.parse(localStorage.getItem(DAY) ?? '[]') as Rite['log']; if (Array.isArray(l)) this.log = l.slice(-12); } catch { /* 沒有簿子就從頭記 */ }
    this.forge(); this.field(); this.gates(); this.halos();
  }
  // ---- 布告欄 ----
  private at(x: number, y: number, z: number): THREE.Vector3 { const c = Math.cos(this.turn), s = Math.sin(this.turn); return v(this.board.x + x * c + z * s, this.board.y + y, this.board.z - x * s + z * c); }
  private cell(i: number): [number, number, number] { const r = Math.sin(i * 91.7) * 0.5 + 0.5; return [COLS[i % 4]! + (r - 0.5) * 0.09, ROWS[Math.floor(i / 4) % 3]! + (((i * 37) % 10) / 10 - 0.5) * 0.08, ((i * 53) % 17) / 17 - 0.5]; }
  private sheet(m: Mason, i: number, ref: string): void {
    const [x, y, a] = this.cell(i), n = [...ref].reduce((q, c) => (q * 31 + c.charCodeAt(0)) >>> 0, 7), w = 0.27 + (n % 5) * 0.016, h = 0.25 + (n % 7) * 0.014, c = PAPER[n % 5]!, ink = ['#5a3a40', '#3f5560', '#6a4a30'][n % 3]!, old = (n >> 4) % 3;
    m.at(x, y, 0.052 + (i % 3) * 0.006, () => {
      m.face([[-w / 2, -h / 2, 0.004], [w / 2, -h / 2, 0.004], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], old ? c : mix(c, '#a8783c', 0.18)); const curl: V[] = [[w / 2 - 0.06, -h / 2, 0.005], [w / 2 - 0.005, -h / 2 + 0.01, 0.035], [w / 2, -h / 2 + 0.06, 0.005]]; m.face(curl, mix(c, '#8a5a30', 0.35)); m.face([...curl].reverse(), c);
      m.box(-w * 0.08, h * 0.32, 0.006, w * 0.56, 0.022, 0.002, ink, 0, 'f'); for (let k = 0; k < 4; k++) m.box(-w * 0.03 * (k % 2), h * 0.16 - k * 0.036, 0.006, w * (0.72 - ((n >> k) % 4) * 0.09), 0.008, 0.002, mix(ink, c, 0.25), 0, 'f');
      // 每一張的筆跡不同：有的畫了圖、有的蓋了印、有的被劃掉一行
      if (n % 4 === 0) m.at(w * 0.26, -h * 0.3, 0.008, () => m.face(Array.from({ length: 9 }, (_, k): V => [Math.cos(k * 0.698) * 0.026, Math.sin(k * 0.698) * 0.026, 0]), '#b9382a')); else if (n % 4 === 1) { m.strip(-0.07, -h * 0.36, 0.0, -h * 0.2, 0.007, 0.002, ink, 0.006); m.strip(0.0, -h * 0.2, 0.07, -h * 0.36, 0.007, 0.002, ink, 0.006); m.strip(-0.09, -h * 0.36, 0.09, -h * 0.36, 0.007, 0.002, ink, 0.006); } else if (n % 4 === 2) m.strip(-w * 0.36, 0.0, w * 0.34, 0.012, 0.01, 0.002, '#b9382a', 0.007);
      m.at(0, h / 2 - 0.022, 0.012, () => m.lathe([[0.001, -0.013], [0.013, 0], [0.001, 0.013]], ['#b9382a', '#3f7f86', '#c98a2c'][n % 3]!, 6));
    }, 0, 0, a * 0.24);
  }
  private paste(force = false): void {
    const list = this.h.pinned(), key = list.join(); if (key === this.key && !force) return; this.key = key; if (this.papers) { this.h.root.remove(this.papers); this.papers.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); }
    const g = shape((m) => { for (let i = 0; i < 12; i++) if (i < list.length) this.sheet(m, i, list[i]!); else if (i % 3 !== 1) this.scrap(m, i); }, 3, false); g.position.copy(this.at(0, 0, 0)); g.rotation.y = this.turn; for (const o of g.children) o.castShadow = false; this.h.root.add(g); this.papers = g;
  }
  /** 撕掉以後留在圖釘下的一角。 */
  private scrap(m: Mason, i: number): void { const [x, y] = this.cell(i); m.at(x, y + 0.1, 0.052, () => { m.face([[-0.03, -0.01, 0], [0.01, -0.045, 0.004], [0.035, 0.012, 0], [-0.025, 0.02, 0]], PAPER[i % 5]!); m.at(0, 0.005, 0.008, () => m.lathe([[0.001, -0.012], [0.012, 0], [0.001, 0.012]], '#7a5a40', 6)); }); }
  /** 有人當著你的面撕走一張。 */
  private snatch(ids: string[], t: Town, near: boolean): void {
    if (!near) return; const r = t.residents.filter((q) => ROSTER.some((s) => s.body === q.id) && !q.away && !q.cast && Math.hypot(q.pos[0] - this.board.x, q.pos[2] - this.board.z) < 7).sort((a, b) => Math.hypot(a.pos[0] - this.board.x, a.pos[2] - this.board.z) - Math.hypot(b.pos[0] - this.board.x, b.pos[2] - this.board.z))[0], at = this.at(0, 1.4, 0.1);
    this.h.hear('page', 1.2, at, 0.8); const o = shape((m) => m.at(0, -1.4, 0, () => this.sheet(m, 5, ids[0]!)), 2, false); o.position.copy(at); o.rotation.y = this.turn; this.h.root.add(o); this.falling = { o, t: 0 };
    if (r) { r.hail = 200; r.talking = 1.6; r.task = { ...r.task, act: 'hang' }; r.act = 'hang'; this.h.bubble(r.id, ['這張我接了，你看別的。', '不好意思，這家的事我熟。', '別看了，這張我盯了兩天。'][Number(r.id.slice(1)) % 3]!); this.h.voice(r); }
  }
  // ---- 鐵匠牆上的劍 ----
  private forge(): void {
    const room = this.h.city.rooms.find((r) => r.name === '三聲鐵砧'), book = this.h.port.book; if (!room) return; const w = this.h.city.placed.find((p) => p.kind === 'swordwall' && Math.hypot(p.x - room.turn[0], p.z - room.turn[1]) < 6); if (!w) return; const a = (w.yaw * Math.PI) / 180, q = new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), a); this.wall = [w.x, w.y, w.z];
    const own = book.all('gear').filter((g) => g.slot === 'blade' && (g.sold ?? []).some((s) => s === 'smithy' || s === room.id)).sort((x, y) => x.price - y.price), all = [...own, ...book.all('gear').filter((g) => g.slot === 'blade' && g.sold?.length && !own.includes(g)).sort((x, y) => x.price - y.price)].slice(0, 9).sort((x, y) => x.price - y.price);
    all.forEach((g, i) => { const top = i === all.length - 1 && i > 3, col = (i % 4) - 1.5, home = v(top ? 0 : col * 0.36, top ? 2.14 : 1.66 - Math.floor(i / 4) * 0.62, 0.24).applyQuaternion(q).add(v(w.x, w.y, w.z)), o = forged(g.look); o.position.copy(home); const lie = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, top ? Math.PI / 2 : Math.PI))); o.quaternion.copy(lie); this.h.root.add(o); this.rack.push({ o, ref: `gear:${g.id}`, home, q: lie }); });
  }
  /** 拿下來揮三下：重的慢、長的掃得寬、輕的收得快。 */
  private trySwing(k: (typeof this.rack)[number]): void {
    const g = this.h.port.book.get(k.ref as `gear:${string}`)!, f = g.feel, slow = 1 + f.weight * 0.16 + (f.windup ?? 0) * 3, rest = 0.42 + (f.recover ?? 0) * 1.6 + f.weight * 0.05, beat = 0.5 * slow + rest, time = 0.7 + beat * 3, wide = 0.34 + (f.reach ?? 0) * 0.25;
    const pose = (t: number): { p: THREE.Vector3; roll: number; pitch: number } => { const n = Math.min(2, Math.floor((t - 0.6) / beat)), q = t < 0.6 || t > 0.6 + beat * 3 ? -1 : (t - 0.6) - n * beat, s = n % 2 ? -1 : 1, k9 = q < 0 ? 0 : q < 0.3 * slow ? -THREE.MathUtils.smoothstep(q, 0, 0.3 * slow) : q < 0.5 * slow ? -1 + 2 * THREE.MathUtils.smoothstep(q, 0.3 * slow, 0.5 * slow) : 1 - THREE.MathUtils.smoothstep(q, 0.5 * slow, beat); return { p: this.h.front(0.2 - k9 * wide * s * 0.75, -0.24 + Math.abs(k9) * 0.06 - (k9 > 0 ? 0.08 : 0), 0.5), roll: k9 * 1.15 * s, pitch: 0.45 + k9 * 0.5 }; };
    this.h.motion({ time, item: k.o, move: (t) => { const a = pose(t), e = THREE.MathUtils.smoothstep(t, 0.15, 0.55) * (1 - THREE.MathUtils.smoothstep(t, time - 0.35, time - 0.05)); k.o.position.lerpVectors(k.home, a.p.clone().add(v(0, 0.24, 0)), e); k.o.quaternion.slerpQuaternions(k.q, this.h.aim().clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-a.pitch, 0, a.roll))), e); return { r: k.home.clone().lerp(a.p, e), curl: 1 }; },
      cues: [{ at: 0.2, run: () => this.h.hear('hit-metal', 0.5, k.home, 1.7 - f.weight * 0.16) }, ...[0, 1, 2].map((n) => ({ at: 0.6 + beat * n + 0.36 * slow, run: () => this.h.hear('swoop', 0.9, this.h.front(0, 0, 0.6), 1.25 - f.weight * 0.15 - (f.reach ?? 0) * 0.3) })), { at: time - 0.4, run: () => { const has = this.h.port.view().leaf, feel = [f.weight > 1 ? '沉，肩膀先動手才跟得上' : f.weight < 0 ? '輕，還沒想好就揮完了' : '', (f.windup ?? 0) > 0.05 ? '起手要等一下' : (f.windup ?? 0) < -0.01 ? '起手很快' : '', (f.recover ?? 0) < -0.03 ? '收得乾淨' : (f.recover ?? 0) > 0.05 ? '收回來會拖一下' : '', (f.reach ?? 0) > 0.12 ? '搆得到門邊' : (f.reach ?? 0) < -0.12 ? '要貼得很近' : ''].filter(Boolean).join('，') || '跟你慣用的差不多，穩穩的'; this.h.note(`「${g.name}」：${feel}。`); this.h.note(`${g.say}　${g.price} 枚${has < g.price ? `，還差 ${g.price - has}` : ''}。`); } }], done: () => { k.o.position.copy(k.home); k.o.quaternion.copy(k.q); k.o.visible = true; } });
  }
  // ---- 操練場 ----
  private field(): void {
    const y = this.yard, g = shape((m) => {
      const rel = (p: [number, number]): [number, number] => [p[0] - y.x, p[1] - y.z], n = 20; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283; if (i % 7 === 3) continue; m.tube([[Math.sin(a) * y.r * 0.98, 0.03, Math.cos(a) * y.r * 0.98], [Math.sin(b) * y.r * 0.98, 0.035, Math.cos(b) * y.r * 0.98]], 0.035, i % 2 ? '#c8a868' : '#a8865a', 5); }
      m.lathe([[y.r * 0.95, 0.012], [0.001, 0.02]], '#c9a878', 20);
      // 靠牆一架木劍、一個水桶、一排換下來的護手
      m.at(Math.sin(y.yaw + Math.PI) * (y.r - 0.15), 0, Math.cos(y.yaw + Math.PI) * (y.r - 0.15), () => { for (const s of [-0.75, 0.75]) m.tube([[s, 0, 0], [s, 1.15, -0.08]], 0.035, '#5a3f30', 5); for (const h of [0.35, 0.95]) m.box(0, h, 0, 1.6, 0.05, 0.07, '#8a6142', 0.05, 'flrtb'); for (let i = 0; i < 5; i++) m.at(-0.55 + i * 0.27, 0.72, 0.09, () => { m.box(0, 0, 0, 0.05, 0.9, 0.028, ['#c9a070', '#b98a5c'][i % 2]!, 0.06, 'flrtb'); m.box(0, -0.28, 0, 0.17, 0.035, 0.04, '#8a6142', 0, 'flrtb'); }, 0, -0.1); }, y.yaw);
      m.at(Math.sin(y.yaw + 2.1) * (y.r - 0.35), 0, Math.cos(y.yaw + 2.1) * (y.r - 0.35), () => { m.lathe([[0.16, 0], [0.2, 0.32], [0.17, 0.32], [0.001, 0.27]], (i) => (i > 1 ? '#7fb0b0' : '#8a6142'), 11); m.tube([[0.1, 0.28, 0], [0.26, 0.5, 0.05]], 0.012, '#c9a070', 4); }); void rel;
    }, 21, true); g.position.set(y.x, this.h.town.ground.height(y.x, y.z, y.y + 0.5), y.z); g.children[0]!.receiveShadow = true; this.h.root.add(g);
    y.posts.forEach(([x, z], i) => { const o = shape((m) => { m.lathe([[0.13, 0], [0.12, 1.45], [0.1, 1.5], [0.001, 1.52]], (q, j) => (q ? '#c9a070' : j % 2 ? '#8a6142' : '#7a5438'), 9); for (const [h, a] of [[1.2, 0.3], [0.92, -0.6], [0.6, 1.1]] as const) m.at(0, h, 0, () => m.tube([[-0.34, 0.02, 0], [0.34, 0, 0]], 0.026, '#a8794c', 5), a); for (const h of [0.75, 1.05]) for (let k = 0; k < 3; k++) m.lathe([[0.135, h + k * 0.035], [0.145, h + 0.017 + k * 0.035], [0.135, h + 0.034 + k * 0.035]], k % 2 ? '#d8b878' : '#b8945a', 9); m.at(0, 0, 0, () => { for (let k = 0; k < 6; k++) m.strip(-0.06 + k * 0.022, 0.38 + ((k * 7 + i * 3) % 5) * 0.05, -0.03 + k * 0.022, 0.5 + ((k * 7 + i * 3) % 5) * 0.05, 0.011, 0.004, '#4a3028', 0.122); }, y.yaw); }, 40 + i, true); o.position.set(x, this.h.town.ground.height(x, z, y.y + 0.3) - 0.02, z); this.h.root.add(o); this.posts.push({ o, k: 0 }); });
  }
  private drill(i: number): void {
    const o = this.posts[i]!, at = v(o.o.position.x, o.o.position.y + 1.05, o.o.position.z), sw = WOODEN(); this.h.root.add(sw); const beat = 0.78;
    this.h.motion({ time: 0.5 + beat * 3, item: sw, move: (t) => { const n = Math.min(2, Math.floor((t - 0.35) / beat)), q = Math.max(0, t - 0.35 - n * beat), s = [1, -1, 0][Math.max(0, n)]!, k = t < 0.35 ? -t * 1.2 : q < 0.3 ? -0.5 - q * 1.7 : q < 0.44 ? -1 + (q - 0.3) * 13 : Math.max(-0.4, 0.82 - (q - 0.44) * 3.4), p = this.h.front(0.18 - k * 0.3 * s, -0.16 - k * (s ? 0.06 : 0.26), 0.52); sw.position.copy(p).add(v(0, 0.24, 0)); sw.quaternion.copy(this.h.aim()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5 - k * 0.7, 0, k * 1.1 * s))); return { r: p, l: p.clone().add(v(0, -0.07, 0)), curl: 1, lcurl: 1 }; },
      cues: [0, 1, 2].flatMap((n) => [{ at: 0.35 + beat * n + 0.34, run: () => this.h.hear('swoop', 0.6, at, 1.3) }, { at: 0.35 + beat * n + 0.42, run: () => { o.k = 1; this.h.hear('hit-wood', 0.9, at, 0.9 + n * 0.08); } }]), done: () => { this.h.root.remove(sw); this.h.train(2); this.cheer(); } });
  }
  private tries = 0;
  /** 練的時候旁邊有人在看。 */
  private cheer(): void { const y = this.yard, near = this.h.town.residents.filter((r) => !r.away && !r.cast && Math.hypot(r.pos[0] - y.x, r.pos[2] - y.z) < 7), c = near.find((r) => this.h.who.get(r.id)?.calling === '教頭'), say = ['肩膀放下來。對，像放下一桶水。', '不要想怎麼揮，想它要去哪。', '第三下比第一下好。記住第三下。', '腳。你的腳還在上一招。', '樁子不會躲，所以別騙它。'][this.tries++ % 5]!; if (c) { this.h.bubble(c.id, say); this.h.voice(c); } const r = near.find((q) => q !== c && q.act !== 'drill'); if (r && this.tries % 2) { r.act = 'clap'; r.t = 0; this.h.wave(r.id); } }
  // ---- 城門 ----
  private readonly desks: { at: THREE.Vector3; post: THREE.Vector3; gate: number }[] = [];
  private gates(): void {
    GATES.forEach((g, i) => {
      const s = [1, 1, -1, 1][i]!, side: [number, number] = [g.out[1], g.out[0]], find = (): [number, number] => { for (const d of [2.6, 3.4, 4.4, 5.4]) for (const e of [2.3, 1.9, 2.7, 1.5]) for (const t of [s, -s]) { const x = g.x - g.out[0] * d + side[0] * t * e, z = g.z - g.out[1] * d + side[1] * t * e, y = this.h.town.ground.height(x, z, 3), [u, w] = this.h.town.ground.push(x, z, y, 1.4, 0.34); if (Math.hypot(u - x, w - z) < 0.04 && Math.abs(y - this.h.city.map.land!(x, z)) < 0.2) return [x, z]; } return [g.x - g.out[0] * 3, g.z - g.out[1] * 3]; }, [x, z] = find(), y = this.h.town.ground.height(x, z, 3), yaw = Math.atan2(g.x - g.out[0] * 4.5 - x, g.z - g.out[1] * 4.5 - z);
      const o = shape((m) => { m.box(0, 0.86, 0, 0.78, 0.05, 0.5, '#8a6142', 0.05); for (const a of [-0.33, 0.33]) for (const b of [-0.19, 0.19]) m.tube([[a * 1.06, 0, b * 1.1], [a, 0.84, b]], 0.026, '#5a3f30', 5); m.box(0, 0.5, -0.2, 0.66, 0.05, 0.03, '#5a3f30', 0, 'fbtd'); for (const q of [-1, 1]) m.at(q * 0.115, 0.895, 0.02, () => { m.box(0, 0.006, 0, 0.23, 0.03, 0.32, q > 0 ? '#7a3a30' : '#7a3a30', 0, 'flrb'); m.face([[-0.11, 0.024, 0.15], [0.11, 0.024, 0.15], [0.11, 0.024, -0.15], [-0.11, 0.024, -0.15]], '#f6ecd2'); for (let k = 0; k < 7; k++) { m.box(-0.045, 0.026, -0.115 + k * 0.036, 0.1 - (k % 3) * 0.014, 0.002, 0.007, '#4a3038', 0, 't'); if (k < (q > 0 ? 5 : 7)) m.box(0.065, 0.026, -0.115 + k * 0.036, 0.055, 0.002, 0.007, k % 3 ? '#4a3038' : '#b9382a', 0, 't'); } }, 0, 0, q * -0.06); m.tube([[0.3, 0.89, -0.12], [0.33, 1.02, -0.17]], 0.006, '#f0e6d0', 4); m.at(0.3, 0.885, -0.12, () => m.lathe([[0.03, 0], [0.034, 0.03], [0.02, 0.05], [0.001, 0.045]], '#3a2a30', 8)); m.at(-0.31, 0.885, -0.12, () => { m.lathe([[0.05, 0], [0.055, 0.02], [0.035, 0.03]], '#6f737c', 8); m.lathe([[0.03, 0.04], [0.034, 0.1], [0.001, 0.16]], '#ffc060', 7, 1, 1, 'glow'); for (let k = 0; k < 3; k++) m.tube([[Math.sin(k * 2.1) * 0.045, 0.03, Math.cos(k * 2.1) * 0.045], [Math.sin(k * 2.1) * 0.04, 0.17, Math.cos(k * 2.1) * 0.04]], 0.004, '#6f737c', 3); m.lathe([[0.055, 0.165], [0.001, 0.21]], '#6f737c', 8); });
        // 各小隊把自己的牌子掛在桌邊：牌子還在，人就還沒回來
        for (let k = 0; k < 6; k++) m.at(-0.3 + k * 0.12, 0.76, 0.262, () => { m.box(0, 0, 0, 0.08, 0.11, 0.012, MARKS[k]!, 0, 'flrtd'); m.at(0, 0, 0.008, () => emblem(m, k, k === 5 ? '#3a2a30' : '#f6ecd6'), Math.PI); }); }, 60 + i, true); o.position.set(x, y, z); o.rotation.y = yaw; this.h.root.add(o); this.h.city.map.solids.push([x, y + 0.45, z, 0.38, 0.45, 0.25, (yaw * 180) / Math.PI]);
      const px = g.x - g.out[0] * 0.85 + side[0] * -s * 2.75, pz = g.z - g.out[1] * 0.85 + side[1] * -s * 2.75; this.desks.push({ at: v(x, y + 0.95, z), post: v(px, this.h.city.map.land!(px, pz) + 1.35, pz), gate: i });
    });
  }
  /** 登記簿攤開的那一頁：今天誰出去、誰回來，還有你自己的那幾行。 */
  private ledger(gate: number): void {
    const t = this.h.town, lines: string[] = trips().filter((q) => q.gate === gate && q.leave <= t.hour).map((q) => `${ROSTER.filter((s) => s.team === q.team).map((s) => this.h.name(s.body)).join('、')}　出去：${sky(q.leave)}　回來：${t.hour >= q.back ? sky(q.back) : '（空著）'}`), mine = this.log.filter((l) => l.gate === gate).slice(-4).map((l) => `你${l.with.length ? `、${l.with.join('、')}` : ''}　第 ${l.day} 天出去：${sky(l.gone)}　回來：${l.back === null ? '（空著）' : sky(l.back)}`);
    this.h.page(`${GATES[gate]!.name}的登記簿`, [...(lines.length ? lines : ['今天這一頁還是白的。']), ...mine, '（最底下用很淡的墨寫著：門內有人。沒有名字，也沒有時刻。）']);
  }
  private knock(d: (typeof this.desks)[number]): void {
    const at = d.post; this.h.motion({ time: 1.15, move: (t) => ({ r: at.clone().add(this.h.front(0, 0, 0).sub(this.h.front(0, 0, 0.09 - 0.09 * Math.max(Math.exp(-(((t - 0.36) / 0.05) ** 2)), Math.exp(-(((t - 0.64) / 0.05) ** 2)))))), curl: 1 }), cues: [{ at: 0.35, run: () => this.h.hear('hit-wood', 0.8, at, 0.72) }, { at: 0.63, run: () => { this.h.hear('hit-wood', 0.9, at, 0.7); this.h.port.now({ k: 'emote', ref: `place:town.${['meadowgate', 'rootgate', 'watergate', 'forestgate'][d.gate]!}`, pick: 'knock' }); } }], done: () => { this.h.note(this.h.once('gate-knock') ? '出城前敲兩下門框。沒有人說得出為什麼，也沒有人不敲。' : ['門框被敲得凹進去一塊，剛好放得下指節。', '木頭的聲音悶悶的，像有人在裡面應了一聲。', '兩下。走吧。'][Math.floor(this.h.town.time) % 3]!, 0); this.h.mates().forEach((id, i) => setTimeout(() => { const r = this.h.town.residents.find((q) => q.id === id); if (r) this.h.hear('hit-wood', 0.6, v(...r.pos), 0.8); setTimeout(() => { if (r) this.h.hear('hit-wood', 0.6, v(...r.pos), 0.78); }, 260); }, 500 + i * 700)); } });
  }
  private cross(s: Moment): void {
    const t = this.h.town; if (t.outside === this.out) return; this.out = t.outside; if (Math.abs(s.at.x) > 1200 || s.at.y > 30) return; const d = this.desks.map((q) => ({ q, l: Math.hypot(q.at.x - s.at.x, q.at.z - s.at.z) })).sort((a, b) => a.l - b.l)[0]!; if (d.l > 12 || t.time - this.last < 8) return; this.last = t.time; this.since = 0; const g = d.q.gate, guard = t.residents.filter((r) => this.h.who.get(r.id)?.job === 'guard' && !r.away && Math.hypot(r.pos[0] - s.at.x, r.pos[2] - s.at.z) < 16)[0], with9 = this.h.mates().map((id) => this.h.name(id)), say = (a: string, b: string): void => { if (guard) { this.h.bubble(guard.id, a); this.h.voice(guard, 1); this.h.wave(guard.id); } else this.h.note(b); };
    if (this.out) { this.log.push({ day: t.day, gone: t.hour, back: null, gate: g, with: with9 }); const late = t.hour > 18 || t.hour < 5; this.h.hear('page', 0.9, d.q.at, 0.9); setTimeout(() => this.h.hear('step-wood-1', 0.4, d.q.at, 1.7), 400); say(late ? '這個時候出去？我寫下了。回來要讓我劃掉。' : with9.length ? `${with9.length + 1} 個人。回來也要 ${with9.length + 1} 個。` : '一個人？我寫下了，要回來讓我劃掉。', with9.length ? `登記簿上多了 ${with9.length + 1} 個名字，「回來」那一欄空著。` : '登記簿上多了你的名字，「回來」那一欄空著。'); if (this.h.once('gate-first-out')) setTimeout(() => this.h.note('走遠了可以回頭看：餘燈屋頂的高燈，從哪裡都看得見。'), 9000); }
    else { const l = this.log.findLast((q) => q.back === null); if (l) l.back = t.hour; const away = l ? (t.day - l.day) * 24 + t.hour - l.gone : 0; this.h.hear('page', 0.9, d.q.at, 1.1); this.h.hear('bell', 0.35, d.q.at, 1.2); say(away > 20 ? '……你還在啊。那一欄我都不敢看了。' : l?.with.length ? '都在？都在。我劃掉了。' : away > 3 ? '回來了。去餘燈喝點熱的，別先睡。' : '這麼快？好，劃掉。', '守衛在你的名字後面劃了一筆。'); }
    this.log = this.log.slice(-12); try { localStorage.setItem(DAY, JSON.stringify(this.log)); } catch { /* 無法儲存時只保留到離開 */ }
  }
  // ---- 遠遠看得到的燈 ----
  private halos(): void {
    const add = (x: number, y: number, z: number, r: number, kind: 'gate' | 'inn' | 'crown', col: string): void => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(col) }, uR: { value: r } }, vertexShader: 'uniform float uR; varying vec2 p; void main() { p = position.xy; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = uR * max(1.0, -c.z * 0.012); c.xy += position.xy * s; gl_Position = projectionMatrix * c; }', fragmentShader: 'uniform float uK; uniform vec3 uC; varying vec2 p; void main() { float d = length(p); gl_FragColor = vec4(uC, 1.0) * uK * (smoothstep(1.0, 0.0, d) * 0.35 + smoothstep(0.22, 0.0, d)); }' }), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.position.set(x, y, z); o.frustumCulled = false; o.renderOrder = 3; this.h.root.add(o); this.lamps.push({ o, m, kind }); };
    const mast = shape((m) => { m.tube([[0, 8.2, 0], [0.05, 12.6, 0]], [0.07, 0.045], '#5a3f30', 6); m.tube([[0.05, 12.5, 0], [0.34, 12.75, 0], [0.5, 12.6, 0]], 0.03, '#5a3f30', 5); m.at(0.5, 12.2, 0, () => { m.lathe([[0.001, -0.3], [0.2, -0.2], [0.25, 0], [0.2, 0.2], [0.001, 0.3]], '#ffc870', 9, 1, 1, 'glow'); for (const y of [-0.29, 0.29]) m.lathe([[0.001, y - 0.03], [0.12, y - 0.03], [0.12, y + 0.03], [0.001, y + 0.03]], '#4a3a3c', 9); }); }, 9, true); mast.position.set(-2.2, 0, 0); this.h.root.add(mast); add(-1.7, 12.2, 0, 2.6, 'inn', '#ffb050');
    add(130, 436, -462, 26, 'crown', '#ffd9a0');
  }
  /** 塔頂那一圈光：大約半個時辰閃一下，不照任何節拍。 */
  private flash(t: number): number { const a = t % 47, b = t % 71.3, q = (x: number, at: number, w: number): number => Math.max(0, 1 - Math.abs(x - at) / w); return Math.min(1, q(a, 7, 0.9) + q(a, 9.1, 0.5) * 0.6 + q(b, 31, 1.4)); }

  // ---- 每一格 ----
  update(dt: number, s: Moment): void {
    const t = s.town, d = Math.hypot(s.at.x - this.board.x, s.at.z - this.board.z); this.cross(s); this.since += dt; this.morning(dt, s);
    this.check -= dt; if (this.check < 0) { this.check = 0.8; const was = this.key ? this.key.split(',') : []; const now: string[] = this.h.pinned(), took = this.h.torn().filter((q) => was.includes(q.id) && !now.includes(q.id)).map((q) => q.id); if (took.length) this.snatch(took, t, d < 15 && !t.outside); this.paste(); }
    if (this.papers) this.papers.visible = d < 46; if (this.falling) { const f = this.falling; f.t += dt; f.o.position.y -= dt * 0.35; f.o.position.z += dt * 0.5; f.o.rotation.z += dt * 1.4; if (f.t > 1.1) { this.h.root.remove(f.o); this.falling = null; } }
    for (const o of this.rack) o.o.visible = Math.hypot(o.home.x - s.eye.x, o.home.z - s.eye.z) < 16; for (const q of this.posts) { q.k *= Math.exp(-3 * dt); q.o.rotation.z = Math.sin(t.time * 34) * q.k * 0.05; q.o.visible = Math.hypot(q.o.position.x - s.eye.x, q.o.position.z - s.eye.z) < 60; }
    for (const q of this.posts.length ? t.residents : []) if (q.act === 'drill' && ROSTER.some((r) => r.body === q.id)) { const k = ((t.time * 0.9 * 0.62) % 1), was = (((t.time - dt) * 0.9 * 0.62) % 1); if (was < 0.7 && k >= 0.7) { const i = this.yard.stands.findIndex((p) => Math.hypot(p[0] - q.pos[0], p[1] - q.pos[2]) < 0.5), post = this.posts[i]; if (post && post.o.visible) { post.k = 0.7; this.h.hear('hit-wood', 0.42, v(q.pos[0], q.pos[1] + 1, q.pos[2]), 0.82 + i * 0.09); } } }
    const late = Math.max(0.16, s.night); for (const l of this.lamps) { const k = l.kind === 'crown' ? this.flash(t.time) * (0.4 + 0.6 * s.night) * s.open : l.kind === 'inn' ? late * (0.92 + 0.08 * Math.sin(t.time * 5.1)) * (t.outside ? 1 : 0.45) : late; l.m.uniforms.uK!.value = k; l.o.visible = k > 0.01 && Math.abs(s.at.x) < 1200; }
    const into = Math.min(1, this.since / 2.2), fade = this.since > 30 ? 1 : this.since > 18 ? (this.since - 18) / 12 : 0; this.music = this.out ? 1 - into * (1 - fade) : 1; this.swell = this.out ? 1 : 1 + 1.5 * Math.max(0, 1 - this.since / 11) * Math.min(1, this.since / 0.8 + 0.2);
  }
  reach(at: THREE.Vector3): Reach[] {
    const out: Reach[] = [], near = (p: THREE.Vector3, r: number): boolean => Math.hypot(p.x - at.x, p.z - at.z) < r && Math.abs(p.y - at.y) < 2.6;
    if (this.wall && Math.hypot(this.wall[0] - at.x, this.wall[2] - at.z) < 4.2) for (const k of this.rack) out.push({ id: k.ref, pos: k.home.clone(), range: 3.2, label: `試試「${this.h.port.book.get(k.ref as `gear:${string}`)!.name}」`, go: () => this.trySwing(k) });
    this.posts.forEach((q, i) => { const p = q.o.position.clone().add(v(0, 1.05, 0)); if (near(p, 2.9)) out.push({ id: `post${i}`, pos: p, range: 3, label: '對著木樁練一下', go: () => this.drill(i) }); });
    for (const d of this.desks) { if (near(d.at, 3.2)) out.push({ id: `ledger${d.gate}`, pos: d.at, range: 3.2, label: '翻登記簿', go: () => this.h.tap(d.at, () => { this.h.hear('page', 0.9, d.at); this.ledger(d.gate); }) }); if (near(d.post, 2.6)) out.push({ id: `knock${d.gate}`, pos: d.post, range: 2.7, label: '敲兩下門框', go: () => this.knock(d) }); }
    if (this.dawn && near(this.bowl, 2.6)) out.push({ id: 'bowl6', pos: this.bowl, range: 2.9, label: '看那副沒人用的碗筷', go: () => { for (const q of ['碗是乾淨的，筷子擺得很正。', '沒有人坐這個位子，也沒有人把它收走。']) this.h.note(q, 0); } });
    return out;
  }
  // ---- 第一天早上 ----
  private dawn = false; private clock = 0; private readonly told = new Set<string>(); private readonly bowl = v(-2.95, 1.12, 2.2); private guide: Resident | null = null;
  /** 從餘燈樓上的床醒來。回傳站的地方與看的方向。 */
  wake(): { pos: V3; yaw: number; pitch: number } {
    this.dawn = true; this.clock = 0; const o = shape((m) => { m.lathe([[0.03, 0], [0.036, 0.012], [0.07, 0.05], [0.064, 0.052], [0.03, 0.018], [0.001, 0.016]], '#c9d4cc', 12); for (const x of [0.1, 0.115]) m.box(x, 0.006, 0, 0.006, 0.006, 0.2, '#8a5a3c', 0, 'flrtb'); }, 5, true); o.position.copy(this.bowl).add(v(0, -0.006, 0)); this.h.root.add(o);
    // 石碑邊有人在拓字：不必有箭頭，走出門就看得到他蹲在那裡
    const r = this.h.town.residents.find((q) => q.id === 'n55'); if (r) { const y = this.h.town.ground.height(4.1, 10.5, 0.5); r.path = []; r.borrow([4.15, 10.75], 'paint', [5, 11.9]); r.pos[1] = y; this.guide = r; } return { pos: [-2.55, 3.54, -1.75], yaw: -0.36, pitch: 0.2 };
  }
  /** 剛醒來還坐在床沿：眼睛離地多低。 */
  get sink(): number { return this.dawn ? 0.62 * (1 - THREE.MathUtils.smoothstep(this.clock, 1.6, 3.4)) : 0; }
  private tell(k: string, run: () => void): void { if (this.told.has(k)) return; this.told.add(k); run(); }
  private morning(dt: number, s: Moment): void {
    if (!this.dawn) return; const c = (this.clock += dt), t = s.town, up = s.at.y > 2.5, inn = t.room?.id === 'inn', by = (id: string): Resident | undefined => t.residents.find((q) => q.id === id), talk = (id: string, q: string, g = 0.9): void => { const r = by(id); if (r && !r.away) { this.h.bubble(id, q); this.h.voice(r, g); } };
    const sit = t.residents.filter((r) => ROSTER.some((q) => q.body === r.id) && !r.away && t.roomAt(r.pos[0], r.pos[2], r.pos[1])?.id === 'inn' && r.pos[1] < 2);
    if (up && c > 3.2) this.tell('less', () => { if (sit[0]) this.h.voice(sit[0], 0.5); this.h.note('樓下有人說：「又少一個。」說話聲停了一下，才又接下去。', 2); });
    if (up && c > 24) this.tell('book', () => this.h.note('床頭那本舊日誌攤開著，停在某一頁。'));
    if (!up && inn) { this.tell('down', () => { this.clock = 100; }); if (c > 101.2 && sit[0]) this.tell('n1', () => talk(sit[0]!.id, '我昨天數，是十三根。')); if (c > 104.6 && sit[1]) this.tell('n2', () => talk(sit[1]!.id, '你喝多了。一直都是十二。')); if (c > 108 && sit[2]) this.tell('n3', () => talk(sit[2]!.id, '你們數的時候，是面對著它，還是背對著？'));
      const h = by('heling'); if (h && Math.hypot(h.pos[0] - s.at.x, h.pos[2] - s.at.z) < 4.6) this.tell('soup', () => { talk('heling', '醒啦？過來，湯還熱著。', 1); h.hail = 200; }); }
    if (!up && !t.indoors && !t.outside) { this.tell('call', () => { const r = t.residents.filter((q) => ROSTER.some((o) => o.body === q.id) && q !== this.guide && !q.away && !t.roomAt(q.pos[0], q.pos[2], q.pos[1]) && Math.hypot(q.pos[0] - s.at.x, q.pos[2] - s.at.z) < 16).sort((a, b) => Math.hypot(a.pos[0] - s.at.x, a.pos[2] - s.at.z) - Math.hypot(b.pos[0] - s.at.x, b.pos[2] - s.at.z))[0]; if (r) { this.h.wave(r.id); talk(r.id, '欸，新來的！板子今天換過了。', 1.2); } });
      const g = this.guide; if (g && Math.hypot(g.pos[0] - s.at.x, g.pos[2] - s.at.z) < 8) this.tell('rub', () => talk(g.id, '別踩到那些花。我在拓最後一格。', 1)); }
    if (this.guide && (c > 560 || t.hour > 11 || t.hour < 6 || this.done9)) { if (Math.hypot(this.guide.pos[0] - s.at.x, this.guide.pos[2] - s.at.z) > 9 || this.done9) { this.guide.release(t.nearNode); this.guide = null; } }
    if (c > 900 && !this.guide) this.dawn = false;
  }
  private done9 = false;
  /** 第一天早上跟誰說話會有不一樣的話。 */
  says(id: string): { mood: number; text: string[]; done?: () => void } | null {
    if (!this.dawn) return null;
    if (id === 'heling' && !this.told.has('fed')) { this.told.add('fed'); return { mood: 1, text: ['你睡了整整一天一夜。', '抬你進來的人沒留名字，只說你手裡一直抓著一截繩子。', '先喝。問題等胃暖了再問。'], done: () => { this.h.port.tell({ id: 'ever:first-soup', k: 'gain', ref: 'person:heling', item: 'thing:rootyam', n: 1 }); this.h.hear('sip', 1, this.h.front(0, -0.1, 0.3)); this.h.port.now({ k: 'use', ref: 'thing:rootyam' }); this.h.note('湯裡有半顆烤根薯。熱氣從喉嚨一路走到腳底。'); } }; }
    if (this.guide?.id === id) { this.told.add('rub'); return { mood: 0, text: ['三十六個人出發，碑上刻了三十六格。', '你看這裡。最後一格不是空的，是有人夜裡拿刀慢慢刮掉的。', '餘燈裡三個人有三種說法。你去聽聽，再決定要信誰。'], done: () => { this.done9 = true; const l = this.h.port.book.all('legend').find((q) => q.id === 'a.last-slot'); if (l) this.h.port.tell({ id: 'ever:heard-slot', k: 'heard', ref: `legend:${l.id}` }); } }; }
    return null;
  }
}
/** 依款式打出一把劍：長、闊、細、彎、重、短、木、雙齒。握的地方都在 y＝-0.3。 */
function forged(l: daily.Look): THREE.Object3D {
  const c = `#${new THREE.Color().setHSL(l.tint / 360, 0.42, 0.5).getHexString()}`, IRON = '#c4c9d2', wrap = mix(c, '#3a2830', 0.35), inlay = l.trim === 'inlay' ? '#ffb640' : l.trim === 'carve' ? '#7f8698' : l.trim === 'hem' ? c : '';
  const o = shape((m) => {
    const [w, tip] = ({ long: [0.028, 0.66], broad: [0.046, 0.56], thin: [0.017, 0.7], curved: [0.03, 0.6], heavy: [0.058, 0.62], short: [0.027, 0.26], wood: [0.03, 0.56], forked: [0.03, 0.6] } as Record<string, [number, number]>)[l.shape] ?? [0.028, 0.62];
    if (l.shape === 'long' || l.shape === 'wood') { if (l.shape === 'long') blade(m, tip, mix(c, '#a8803c', 0.5)); else { m.box(0, 0.16, 0, w * 2, 0.74, 0.03, '#c9a070', 0.05); m.box(0, -0.205, 0, 0.17, 0.035, 0.045, '#8a6142'); m.box(0, -0.32, 0, 0.03, 0.2, 0.03, '#8a6142'); } }
    else {
      m.box(0, -0.31, 0, 0.028, 0.19, 0.028, wrap, 0, 'flrb'); m.at(0, -0.42, 0, () => m.lathe([[0.001, -0.022], [0.024, 0], [0.001, 0.022]], mix(c, '#c9a24a', 0.5), 7)); m.box(0, -0.205, 0, l.shape === 'heavy' ? 0.2 : 0.14, 0.026, 0.036, mix(c, '#6f737c', 0.5), 0, 'flrtdb');
      const n = 8, X = (t: number): number => (l.shape === 'curved' ? 0.16 * t * t : 0), W = (t: number): number => w * (t > 0.82 ? 1 - ((t - 0.82) / 0.18) * 0.95 : l.shape === 'heavy' ? 0.85 + 0.3 * t : 1), Y = (t: number): number => -0.19 + (tip + 0.19) * t; if (l.shape === 'forked') for (const s of [-1, 1]) { m.box(s * 0.035, 0.28, 0, 0.022, 0.62, 0.014, IRON, 0.03); m.box(s * 0.05, 0.6, 0, 0.03, 0.05, 0.012, IRON); } else for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, q: V[] = [[X(a) - W(a), Y(a), 0.006], [X(a) + W(a), Y(a), 0.006], [X(b) + W(b), Y(b), 0.006], [X(b) - W(b), Y(b), 0.006]]; m.face(q, i % 2 ? IRON : mix(IRON, '#ffffff', 0.12)); m.face(q.map(([x, y]): V => [x, y, -0.006]).reverse(), mix(IRON, '#4a5060', 0.25)); }
    }
    if (inlay && l.shape !== 'forked') for (const s of l.trim === 'inlay' ? [-1, 0, 1] : [0]) m.box(s * w * 0.5, 0.12, 0.009, 0.006, 0.46, 0.003, inlay, 0, 'f', l.trim === 'inlay' ? 'glow' : 'toon');
  }, 7, true); return o;
}
const WOODEN = (): THREE.Object3D => forged({ shape: 'wood', tint: 32, trim: 'plain' });
