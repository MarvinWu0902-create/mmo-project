import { HAT_FOUND, OLD_SAY, OLD_TALK, WARDEN_TALK, SPIRE_SAY, SPIRE_TALK, CRAFT_SAY, DEEP_SAY, GOODS, GRAIN_HINT, GRAIN_SAY, HOW, RUMORS, SONG_SAY, type Rumor } from '@hengmu/content';
import { at3, BELLS3, ERA, inOld, MOMENTS, type Warden, DOOR, inSpire, POSTS, SPIRE, TIERS, type Stir, awake, type Circle, CIRCLES, pitchOf, Songs, STYLES, tallOf, type Craft, Crafts, CRAFTS, floorAt, isDeep, OLD_LAMPS, PITH_GATE, SKULL, beyond, breathOf, draft, GATES, GRAINS, hollowOf, MAP_CELL, MAP_N, PER_BREATH, PLACES, reveal, RING, ROOTS, SIZE, stand, TRAILS, WATER, wild, type Grain, type Prowl, type Town, type TownEvent, type V3 } from '@hengmu/core';
import * as THREE from 'three';
import type { Grasp } from '../game/hero.ts';
import { atlas, paper, type Label } from './atlas.ts';
import { shape } from './gear.ts';
import { mix, type V } from './masonry.ts';
import { HAT } from './hollowview.ts';
import { tint } from './wildview.ts';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = v(0, 1, 0);
/** 城外冒險需要用到的東西，由 TownView 提供。 */
export interface Host {
  town: Town; root: THREE.Object3D; input: { yaw: number; pitch: number; touch: boolean }; hands: { r: Grasp; l: Grasp }; camera: THREE.PerspectiveCamera;
  /** 走到有名字的地方：那片地的曲子完整響起一次。 */
  arrive(x: number, z: number): void;
  /** 劍的熟練階數；拔劍鍵的名字。 */
  blade(rank: number): void; key(): string;
  /** weight 為 0 回答動作、1 一般、2 教學、3 急。 */ note(t: string, weight?: 0 | 1 | 2 | 3, key?: string): void; /** 把 {jump} 這類記號換成按鍵的名字。 */ fill(t: string): string; call(t: string): void; page(title: string, text: string[]): void; lens(extra: number): void; mark(deed: string): void;
  hear(n: string, g: number, p: THREE.Vector3, rate?: number): void; tap(p: THREE.Vector3, time: number, run: () => void): void;
  /** 立石的聲音；讓第 i 顆亮起來，-1 為整圈依序唱一次。 */
  chime(voice: string, pitch: number, g: number, p: THREE.Vector3): void; rune(c: Circle, i: number): void;
  toll(i: number): void; warden: Warden; prowl: Prowl; talk(text: string[], at: THREE.Vector3): void;
  bag(): Record<string, number>; keep(): void; night(): number; low: boolean;
}
interface Save { old: { heard: string[]; mended: string[]; truth: boolean }; warden: boolean; packs: Prowl['memory']; spire: string[]; songs: string[]; crafts: Record<string, number>; lit: string[]; gate: boolean; grains: string[]; places: string[]; notes: string[]; seen: string; told: string[]; /** 做過一次就算數的事；新的系統都記在這裡，不必再加欄位。 */ deeds: string[] }
interface Spot { id: string; pos: THREE.Vector3; label: string; range: number; go(): void }
const KEY = 'hengmu-wild';

/** 城外：攀爬與滑翔的手感、體力、地名、根粒、手記與地圖。 */
export class Outing {
  private readonly grains = new Set<string>(); private readonly places = new Set<string>(); private readonly notes: string[] = []; private readonly told = new Set<string>();
  private readonly seen = new Uint8Array(MAP_N * MAP_N);
  private readonly props = new Map<string, THREE.Group>();
  private readonly ring: HTMLElement; private readonly wing: THREE.Group; private open = 0; private bank = 0; private was = 0; private reachT = 0; private fov = 0; private look = 0;
  private sprite: { o: THREE.Group; t: number; at: THREE.Vector3; say: string } | null = null;
  private halo: { g: Grain; o: THREE.Group; t: number } | null = null;
  /** 手上的石頭屬於哪一圈。 */
  private held: string | null = null;
  private readonly step = new Map<string, number>(); private drag = 0;
  /** 根粒頭上的字。 */
  speech: { text: string; at: THREE.Vector3 } | null = null;

  constructor(private readonly h: Host) {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save>; for (const c of CRAFTS) { const n = Number(s.crafts?.[c]); if (Number.isFinite(n) && n > 0) this.crafts.sum[c] = n; } for (const c of CIRCLES) if (s.songs?.includes(c.land)) this.songs.done.add(c.land); for (const t of TIERS) if (s.spire?.includes(t.land)) h.town.spire.woken.add(t.land); h.town.ajar = this.songs.done.size === 6; for (const m of MOMENTS) { if (s.old?.heard?.includes(m.id)) h.town.yesterday.heard.add(m.id); if (s.old?.mended?.includes(m.id)) h.town.yesterday.mended.add(m.id); } h.town.yesterday.truth = s.old?.truth === true; if (s.packs && typeof s.packs === 'object') h.prowl.memory = s.packs; if (s.warden === true) { h.warden.soothe(); h.town.aloft = true; } for (const g of s.deeds ?? []) if (typeof g === 'string') this.deeds.add(g); for (const g of s.lit ?? []) if (OLD_LAMPS.some((q) => q.id === g)) this.lit.add(g); this.gate = s.gate === true; for (const g of s.grains ?? []) if (GRAINS.some((q) => q.id === g)) this.grains.add(g); for (const g of s.places ?? []) if (PLACES.some((q) => q.id === g)) this.places.add(g); for (const g of s.notes ?? []) if (RUMORS.some((q) => q.place === g) && !this.notes.includes(g)) this.notes.push(g); for (const g of s.told ?? []) this.told.add(String(g)); if (typeof s.seen === 'string') for (let i = 0; i < Math.min(s.seen.length * 4, this.seen.length); i++) this.seen[i] = (parseInt(s.seen[i >> 2]!, 16) >> (i & 3)) & 1; } catch { /* 無法讀取時從頭開始 */ }
    this.lungs(); this.h.town.player.soar = this.gate ? 1 : 0; this.fit();
    this.ring = document.createElement('i'); this.ring.id = 'breath'; this.ring.hidden = true; document.getElementById('hud')!.append(this.ring);
    this.wing = shape((m) => {
      for (const s of [-1, 1]) {
        const edge: V[] = [[0.06, 0.16, -0.5], [0.7, 0.3, -0.62], [1.5, 0.28, -0.4], [2.15, 0.06, 0.12], [1.7, 0.1, 0.42], [1.1, 0.16, 0.5], [0.5, 0.15, 0.62], [0.06, 0.1, 0.56]].map(([x, y, z]): V => [x! * s, y!, z!]), hub: V = [0.5 * s, 0.2, 0];
        for (let i = 0; i + 1 < edge.length; i++) { const t: V[] = s > 0 ? [hub, edge[i + 1]!, edge[i]!] : [hub, edge[i]!, edge[i + 1]!], c = mix(i % 2 ? '#8fb04a' : '#a8c05a', '#e8c860', i * 0.05); m.face(t, c, 0.04); m.face([...t].reverse(), mix(c, '#4a5a2a', 0.28), 0.04); }
        for (let i = 1; i < 7; i++) m.tube([[0.1 * s, 0.17, 0], edge[i]!], [0.013, 0.005], '#6a7a3a', 4);
        m.tube([[0.2 * s, 0.14, -0.08], [0.26 * s, -0.12, -0.1]], 0.014, '#6a4a34', 5);
      }
      m.tube([[-0.4, -0.12, -0.1], [0.4, -0.12, -0.1]], 0.016, '#8a5a3a', 6); m.tube([[0, 0.14, -0.66], [0, 0.2, 0], [0, 0.1, 0.66]], [0.01, 0.022, 0.01], '#6a5a34', 5);
    }, 6, true);
    for (const o of this.wing.children) { o.castShadow = false; o.frustumCulled = false; } this.wing.visible = false; h.root.add(this.wing);
  }
  /** 解開的石歌。 */
  readonly songs = new Songs();
  /** 氣息的長度：根粒與石歌都會讓它變長。 */
  breathe(): void { this.lungs(); this.save(); }
  private lungs(): void { this.h.town.player.breath = breathOf(this.grains.size) + this.songs.done.size * 0.08 + this.h.town.spire.woken.size * 0.05 + (this.h.town.yesterday.whole ? 0.15 : 0); }
  /** 敲響一顆立石。 */
  private strike(c: Circle, i: number): void {
    const s = c.stones[i]!, at = v(s.x, s.y + 1.4, s.z), t = this.h.town, got = this.songs.strike(c, i, performance.now() / 1000, t.hour), say = SONG_SAY[c.land]!;
    if (got === 'asleep') { this.h.hear('hit-stone', 0.6, at, 0.7); this.h.note('石頭是涼的。它睡著了。'); return; }
    this.h.chime(STYLES[c.land].lead, pitchOf(c, s.deg), 1.7, at); this.h.rune(c, i);
    if (got === 'late') this.h.note('上一聲已經被風吹散了。得再快一點。');
    if (got === 'wrong') this.h.hear('hit-stone', 0.5, at, 0.6);
    if (got !== 'done') return;
    this.lungs(); this.save(); this.h.mark('song'); this.train('listen', 2); const n = this.songs.done.size;
    setTimeout(() => { this.h.arrive(c.x, c.z); this.h.call(say.name); this.h.note(say.done); }, 900);
    setTimeout(() => { this.h.hear('bell-big', 2, at.clone().add(v(0, 20, 0)), 0.42); if (n === 6) { this.h.town.ajar = true; setTimeout(() => { this.h.hear('winch', 2.4, this.h.camera.position, 0.4); this.h.note(SPIRE_TALK.open); }, 5200); } this.h.note(n === 6 ? '六首歌都醒了。遠處的塔從底到頂都亮著。' : `遠處的塔亮起一圈光。${n} / 6　你的氣息也變長了一些。`); }, 6200);
  }
  /** 塔腹裡剛剛發生的事。 */
  private stir(list: Stir[]): void {
    const s = this.h.town.spire, eye = this.h.camera.position;
    for (const q of list.splice(0)) {
      if (q.type === 'woke') {
        const t = q.tier, at = v(...t.heart), n = s.woken.size, c = CIRCLES.find((k) => k.land === t.land)!; this.lungs(); this.save(); this.h.mark('bud'); this.train('glide', 20);
        c.order.forEach((d, i) => setTimeout(() => this.h.chime(STYLES[c.land].lead, pitchOf(c, d), 1.7, at), 300 + i * 340)); setTimeout(() => { this.h.hear('bell-big', 2, at, 0.5 + n * 0.06); this.h.call(t.name); this.h.note(SPIRE_SAY[t.land]!.woke); }, 300); setTimeout(() => { this.h.hear('winch', 1.4, v(SPIRE.x, eye.y, SPIRE.z), 0.35); this.h.note(s.whole ? SPIRE_TALK.whole : `中央的風又吹高了一層。${n} / 6`); }, 5200);
      } else if (q.type === 'seed') { const k = s.got.filter(Boolean).length; for (let i = 0; i < 3; i++) setTimeout(() => this.h.chime('flute', [0, 4, 7, 12][k - 1]! + i * 5, 1.2, eye), i * 80); }
      else if (q.type === 'scatter') { this.h.hear('flap', 1.4, v(...TIERS[3]!.heart), 1.3); this.h.note(SPIRE_SAY.high!.ask); } else if (q.type === 'lost') { this.h.note(SPIRE_TALK.lost); }
      else if (q.type === 'turn') this.h.hear('hit-stone', 1, v(...POSTS[q.i]!), 0.5); else if (q.type === 'hush') { this.h.chime('glass', q.k * 2 - 7, 0.7, v(...TIERS[5]!.heart)); if (q.k % 2 === 0) this.h.note(SPIRE_TALK.hush[q.k - 1] ?? '……'); }
    }
  }
  /** 塔門與塔腹裡能做的事。 */
  private inner(at: THREE.Vector3, out: Spot[]): void {
    if (inOld(at.x)) {
      const y = this.h.town.yesterday; BELLS3.forEach((p, i) => { const pos = v(p[0], p[1] + 1.7, p[2]); if (pos.distanceTo(at) < 4) out.push({ id: `toll-${i}`, pos, label: OLD_TALK.bell, range: 3.2, go: () => this.h.tap(pos, 0.9, () => this.h.toll(i)) }); });
      if (ERA.now) return; for (const m of MOMENTS) { if (y.mended.has(m.id)) continue; const pos = v(...at3(m.thing[0], m.thing[1], 1.1)), s = OLD_SAY[m.id]!, known = y.heard.has(m.id); if (pos.distanceTo(at) < 4) out.push({ id: `keep-${m.id}`, pos, label: known ? s.label : '看看', range: 3.1, go: () => this.h.tap(pos, known ? 1.6 : 0.9, () => { if (known) this.h.town.echoes.push(...y.mend(m.id)); else this.h.note(s.look); }) }); }
      return;
    }
    const s = this.h.town.spire, g = this.h.warden;
    if (at.y > 400 && !inSpire(at.x) && (g.state === 'kneel' || g.state === 'calm')) { const h = g.limbs().find((l) => l.part === 'head')!.a, pos = v(h[0], Math.min(h[1], at.y + 1.5), h[2]); if (pos.distanceTo(at) < 6) out.push({ id: 'warden', pos, label: g.state === 'kneel' ? '陪他數完' : '和數輪者說話', range: 5, go: () => { if (g.state === 'kneel') this.h.tap(pos, 1.2, () => { g.join(); }); else { const k = (this.step.get('warden') ?? -1) + 1; this.step.set('warden', k); this.h.talk(WARDEN_TALK[k % WARDEN_TALK.length]!, pos); } } }); }
    if (!inSpire(at.x)) { const d = v(DOOR.x, at.y + 1.3, DOOR.z); if (!this.h.town.ajar && Math.hypot(at.x - d.x, at.z - d.z) < 6) out.push({ id: 'towergate', pos: d, label: '把耳朵貼上去', range: 6, go: () => this.h.tap(d, 1.2, () => { const n = this.songs.done.size; this.h.hear('bell-big', 0.9, d, 0.3); this.h.note(SPIRE_TALK.door(n)); }) }); return; }
    for (const t of TIERS) { if (s.woken.has(t.land)) continue; const pos = v(t.heart[0], t.heart[1] + 1.1, t.heart[2]); if (pos.distanceTo(at) > 5) continue; const say = SPIRE_SAY[t.land]!; out.push({ id: `heart-${t.land}`, pos, label: say.label, range: 4.2, go: () => this.h.tap(pos, 1.1, () => { const got = s.touch(t); if (got.length) this.h.town.stirs.push(...got); else if (say.ask && s.left <= 0) { this.h.hear('hit-wood', 0.5, pos, 0.6); this.h.note(say.ask); } }) }); }
    if (!s.woken.has('ruin')) for (const [i, p] of POSTS.entries()) { const pos = v(p[0], p[1] + 1.3, p[2]); if (pos.distanceTo(at) < 3.6) out.push({ id: `post-${i}`, pos, label: '轉動石柱', range: 2.9, go: () => this.h.tap(pos, 0.7, () => { this.h.town.stirs.push(...s.turn(i)); }) }); }
  }
  readonly all = GRAINS;
  get count(): number { return this.grains.size; }
  /** 測試與除錯用。 */
  get state(): { grains: number; places: number; notes: number } { return { grains: this.grains.size, places: this.places.size, notes: this.notes.length }; }
  /** 點亮過的舊燈，以及是否碰過門後的光。 */
  readonly lit = new Set<string>(); gate = false; readonly crafts = new Crafts();
  /** 累積熟練，升階時說出學會了什麼。 */
  train(c: Craft, n: number): void {
    const up = this.crafts.add(c, n); this.fit(); if (!up) return;
    const s = CRAFT_SAY[c]!; this.save(); this.h.hear('ready', 0.9, this.h.camera.position, 0.7); this.h.call(`${s.name}　第${'一二三'[up - 1]}階`); this.h.mark('craft'); setTimeout(() => this.h.note(s.gain[up - 1]!.replace('{聚風}', this.h.input.touch ? '點「聚風」' : `按 ${this.h.key()}`)), 1700);
  }
  private fit(): void { const p = this.h.town.player; p.grip = this.crafts.of('climb'); p.feather = this.crafts.of('glide'); this.h.blade(this.crafts.of('sword')); }
  save(): void { let s = ''; for (let i = 0; i < this.seen.length; i += 4) s += (this.seen[i]! | (this.seen[i + 1]! << 1) | (this.seen[i + 2]! << 2) | (this.seen[i + 3]! << 3)).toString(16); try { localStorage.setItem(KEY, JSON.stringify({ old: { heard: [...this.h.town.yesterday.heard], mended: [...this.h.town.yesterday.mended], truth: this.h.town.yesterday.truth }, warden: this.h.warden.state === 'calm', packs: this.h.prowl.memory, spire: [...this.h.town.spire.woken], songs: [...this.songs.done], crafts: this.crafts.sum, lit: [...this.lit], gate: this.gate, grains: [...this.grains], places: [...this.places], notes: this.notes, told: [...this.told], deeds: [...this.deeds], seen: s } satisfies Save)); } catch { /* 無法儲存時只保留到離開 */ } }
  private how(k: string, weight: 2 | 3 = 2): void { if (this.told.has(k)) return; this.told.add(k); this.h.note(this.h.fill(HOW[k]![this.h.input.touch ? 1 : 0]), weight, k); this.save(); }
  /** 劍的四步也記在同一本裡，教過就不再教。 */
  readonly deeds = new Set<string>();
  /** 第一次做某件事才回傳 true，並且記進存檔。 */
  once(d: string): boolean { if (this.deeds.has(d)) return false; this.deeds.add(d); this.save(); return true; }
  taught(k: string): boolean { return this.told.has(k); }
  teach(k: string): void { if (this.told.has(k)) return; this.told.add(k); this.save(); }

  // ---- 移動的手感 ----
  react(e: TownEvent, at: THREE.Vector3): void {
    const s = (n: string, g: number, r = 1) => this.h.hear(n, g, at, r);
    switch (e.type) {
      case 'climb': s('step-wood-1', 0.5, 0.8); this.how('climb'); this.h.mark('climb'); break;
      case 'leap': s('swing-1', 0.3, 0.7); s('step-wood-1', 0.5, 1.1); break;
      case 'weary': s('flap', 0.7, 0.4); this.h.mark('glide'); this.teach('high'); this.how('weary', 3); break;
      case 'glide': s('flap', 1, 0.55); this.teach('high'); this.how('glide', 3); this.h.mark('glide'); break;
      case 'fold': s('flap', 0.6, 0.8); break;
      case 'bounce': s('push', 0.9, 1.6); s('lid', 0.5, 0.6); this.h.mark('bounce'); if (!this.told.has('high')) { this.teach('high'); this.how('air', 3); } break;
      case 'puff': s('flap', 1.2, 0.5); s('sweep', 0.9, 0.7); break;
      case 'gust': s('sweep', 0.5, 0.45); this.how('gust'); this.h.mark('gust'); break;
      case 'thud': s('hit-wood', 0.8, 0.7); break;
      case 'splash': s('splash', 0.9); break;
      case 'tired': s('dodge', 0.4, 0.6); if (this.h.town.player.mode === 'climb') this.how('tired', 3); break;
    }
  }
  /** 每一格：視角、雙手、葉翼、體力環。 */
  update(dt: number, at: THREE.Vector3, eye: THREE.Vector3): void {
    const p = this.h.town.player, yaw = this.h.input.yaw, H = this.h.hands, cos = Math.cos(yaw), sin = Math.sin(yaw), side = (x: number, y: number, z: number) => v(eye.x + cos * x - sin * z, eye.y + y, eye.z - sin * x - cos * z);
    // 葉翼
    const flying = p.mode === 'glide'; this.open += ((flying ? 1 : 0) - this.open) * (1 - Math.exp(-(flying ? 9 : 14) * dt));
    const turn = Math.atan2(Math.sin(yaw - this.was), Math.cos(yaw - this.was)) / Math.max(dt, 0.008); this.was = yaw; this.bank += (THREE.MathUtils.clamp(turn * 0.28, -0.5, 0.5) - this.bank) * (1 - Math.exp(-4 * dt));
    this.wing.visible = this.open > 0.03;
    if (this.wing.visible) { const t = performance.now() / 1000, lift = draft(...p.pos); this.wing.position.copy(side(0, 0.52 + Math.sin(t * 2.1) * 0.012, 0.5)); this.wing.rotation.set(-0.1 - p.vel[1] * 0.012, yaw, this.bank + Math.sin(t * 1.3) * 0.015, 'YXZ'); const f = 1 + Math.sin(t * (lift > 0 ? 17 : 9)) * (lift > 0 ? 0.05 : 0.018); this.wing.scale.set(this.open, f, 0.4 + 0.6 * this.open); this.h.camera.rotation.z += this.bank * 0.22 * this.open; }
    if (flying) for (const [s, x] of [['l', -0.27], ['r', 0.27]] as const) { H[s].k = Math.min(1, H[s].k + dt * 7); H[s].pos.copy(side(x * 1.18, 0.4 + x * this.bank * 0.5, 0.64)); H[s].thumb.set(cos * (s === 'l' ? 1 : -1), 0, -sin * (s === 'l' ? 1 : -1)); H[s].curl = 1.1; }
    else if (p.mode === 'climb') {
      // 左右手輪流往上抓
      const n = v(...p.wall), move = Math.hypot(...p.vel); this.reachT += dt * (move > 0.2 ? 1.1 + move * 0.55 : 0);
      const u = UP.clone().addScaledVector(n, -n.y).normalize(), r = v().crossVectors(n, u).negate();
      for (const [s, x, o] of [['l', -1, 0], ['r', 1, 0.5]] as const) { const t = (this.reachT + o) % 1, hi = t < 0.35 ? THREE.MathUtils.smoothstep(t, 0, 0.35) : 1 - (t - 0.35) / 0.65, off = t < 0.35 ? Math.sin((t / 0.35) * Math.PI) * 0.1 : 0; H[s].k = Math.min(1, H[s].k + dt * 7); H[s].pos.copy(eye).addScaledVector(n, -0.66 + off).addScaledVector(r, (x as number) * 0.27).addScaledVector(u, -0.02 + hi * 0.44); H[s].thumb.copy(r).multiplyScalar(-x); H[s].curl = 0.7; if (t < 0.36 && t > 0.33 && move > 0.2 && this.drag <= 0) { this.h.hear('step-wood-1', 0.26, H[s].pos, 1.1 + Math.random() * 0.3); this.drag = 0.2; } }
      this.drag -= dt;
    }
    // 快的時候視野變寬
    const want = flying ? 5 + Math.min(16, Math.hypot(...p.vel) * 0.8) : p.ground && Math.hypot(p.vel[0], p.vel[2]) > 5 ? 3 : 0; this.fov += (want - this.fov) * (1 - Math.exp(-3 * dt)); if (Math.abs(this.fov - this.look) > 0.4) { this.look = this.fov; this.h.lens(this.fov); }
    // 體力環
    const full = p.stamina >= 0.999 && p.mode === 'walk'; this.ring.hidden = full; if (!full) { this.ring.style.setProperty('--v', `${Math.round(p.stamina * 360)}deg`); this.ring.classList.toggle('low', p.tired || p.stamina < 0.22); this.ring.classList.toggle('empty', p.stamina < 0.02); }
    if (this.h.town.riding) { this.h.mark('ride'); this.how('ride'); }
    this.hone(dt, at); this.scout(at); this.show(dt, eye);
  }
  private readonly from = v(); private miles = 0; private hush = 0; private rest = 0;
  /** 練：爬了多少、飛了多遠；蹲著不動就是在聽。 */
  private hone(dt: number, at: THREE.Vector3): void {
    const p = this.h.town.player, d = at.distanceTo(this.from); this.from.copy(at);
    if (d < 3 && p.mode !== 'walk') { this.miles += d; if (this.miles > 4) { this.train(p.mode === 'climb' ? 'climb' : 'glide', this.miles); this.miles = 0; } }
    this.rest = Math.max(0, this.rest - dt); const r = this.crafts.of('listen');
    if (p.crouched > 0.9 && this.h.town.outside && !this.h.town.held && p.mode === 'walk') this.how('listen');
    if (!this.h.town.outside || this.h.town.held || p.mode !== 'walk' || p.crouched < 0.9 || Math.hypot(p.vel[0], p.vel[2]) > 0.25 || this.rest > 0) { this.hush = 0; return; }
    this.hush += dt; if (this.hush < 1.6) return;
    this.hush = 0; this.rest = 9; this.h.hear('note-glass', 0.5, at, 0.5);
    const n = this.answer(at, [26, 45, 90, 130][r]!);
    if (r >= 3) { const q = PLACES.filter((o) => !this.places.has(o.id) && isDeep(o.x) === isDeep(at.x)).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0]; if (q) { const a = Math.atan2(q.x - at.x, q.z - at.z); setTimeout(() => { this.h.hear('note-flute', 1.6, v(at.x + Math.sin(a) * 9, at.y + 2, at.z + Math.cos(a) * 9), 1); this.h.note(n ? '有東西回應了。更遠的地方，風從還沒去過的那一邊吹來。' : `附近很安靜。風從${['南', '東南', '東', '東北', '北', '西北', '西', '西南'][((Math.round((a * 4) / Math.PI) % 8) + 8) % 8]}邊吹來，那裡你還沒去過。`); }, 1500); return; } }
    this.h.note(n ? '有東西回應了。' : '附近很安靜。');
  }
  /** 讓附近還沒找到的根粒回應一聲，並亮起一道光。回傳有幾顆。 */
  private answer(at: THREE.Vector3, far: number): number { let n = 0; for (const g of GRAINS) { const d = Math.hypot(g.at[0] - at.x, g.at[2] - at.z); if (d > far || this.grains.has(g.id)) continue; n++; this.glimmer(g, d); } return n; }
  private frame = 0;
  /** 走到哪裡、看到哪裡。 */
  private scout(at: THREE.Vector3): void {
    if (this.h.town.stirs.length) this.stir(this.h.town.stirs);
    if (++this.frame % 20) return; if (inSpire(at.x)) this.h.mark('spire');
    const out = beyond(at.x, at.z);
    if (out > 2 || at.y > 14) { if (!hollowOf(at.x, at.y + 1, at.z) && reveal(this.seen, at.x, at.y, at.z) && this.frame % 120 === 0) this.save(); if (out > 3) this.how('gate'); }
    if (out > 3 && !this.told.has('high') && this.h.town.player.ground && this.ledge(at)) this.how('high');
    if (out > 0) for (const q of PLACES) if (!this.places.has(q.id) && Math.hypot(q.x - at.x, q.z - at.z) < q.r && at.y >= (q.y ?? -99) && at.y <= (q.top ?? 999)) {
      this.places.add(q.id); this.h.call(q.name); this.h.arrive(q.x, q.z); this.h.mark('place'); this.train('listen', 1);
      const r = RUMORS.find((z) => z.place === q.id)!; if (!this.notes.includes(q.id)) this.notes.push(q.id); setTimeout(() => this.h.note(r.found), 2400); this.save(); break;
    }
  }
  /** 站在高處的邊緣：往外走幾步，底下就深得可以飛。 */
  private ledge(at: THREE.Vector3): boolean { for (let i = 0; i < 8; i++) { const a = i * 0.785; if (at.y - stand(at.x + Math.sin(a) * 7, at.z + Math.cos(a) * 7, at.y) > 9) return true; } return false; }
  placeAt(x: number, z: number, y: number): string | null { return PLACES.find((q) => this.places.has(q.id) && Math.hypot(q.x - x, q.z - z) < q.r && y >= (q.y ?? -99) && y <= (q.top ?? 999))?.name ?? null; }

  // ---- 居民說的路 ----
  /** 這個人想不想提起城外的某個地方。n 為聊過幾次。 */
  rumor(job: string, n: number, seed: number): Rumor | null {
    if (n < 1 || (n + seed) % 2) return null;
    const open = RUMORS.filter((r) => !this.notes.includes(r.place)), mine = open.filter((r) => r.jobs.includes(job)); return mine[(seed + n) % Math.max(1, mine.length)] ?? null;
  }
  write(r: Rumor): void { if (this.notes.includes(r.place)) return; this.notes.push(r.place); this.save(); this.h.hear('page', 0.7, this.h.camera.position); this.h.note('寫進手記了。地圖上不會有記號，要自己找。'); this.h.mark('rumor'); this.train('listen', 1); }

  // ---- 根粒 ----
  private build(g: Grain): THREE.Group {
    const o = new THREE.Group(), put = (at: V3, make: Parameters<typeof shape>[0], n = 2, name = ''): THREE.Group => { const s = shape(make, n); s.position.set(at[0] - g.at[0], at[1] - g.at[1], at[2] - g.at[2]); s.name = name; o.add(s); return s; }, stone = (r: number) => (m: Parameters<Parameters<typeof shape>[0]>[0]) => { m.lathe([[0.001, 0], [r, 0.02], [r * 1.1, r * 0.5], [r * 0.8, r * 0.95], [0.001, r * 1.1]], (i, j) => mix('#c8c0b0', '#9a9088', ((i + j) % 3) * 0.2), 9); m.face([[-r * 0.3, r * 1.08, 0], [0, r * 1.11, r * 0.34], [r * 0.3, r * 1.08, 0], [0, r * 1.11, -r * 0.34]], '#e8a848'); };
    if (g.kind === 'stone') put(g.at, stone(0.24), 3, 'main');
    else if (g.kind === 'petal') put(g.at, (m) => { m.tube([[0, 0, 0], [0.03, 0.3, 0], [0, 0.52, 0.03]], 0.018, '#7a9a4a', 5); m.at(0, 0.54, 0, () => { for (let i = 0; i < 6; i++) { const a = i * 1.047, c = Math.cos(a), s = Math.sin(a), q: V[] = [[c * 0.03, 0, s * 0.03], [c * 0.15 - s * 0.07, 0.06, s * 0.15 + c * 0.07], [c * 0.26, 0.03, s * 0.26], [c * 0.15 + s * 0.07, 0.06, s * 0.15 - c * 0.07]]; m.face(q, '#fdf6ec'); m.face([...q].reverse(), '#fdf6ec'); } m.lathe([[0.001, -0.02], [0.06, 0.02], [0.001, 0.07]], '#ffc860', 7, 1, 1, 'glow'); }); }, 4, 'main');
    else if (g.kind === 'chime') put(g.at, (m) => { m.tube([[-0.5, -0.2, 0], [-0.46, 1.9, 0], [0, 2.15, 0], [0.46, 1.9, 0], [0.5, -0.2, 0]], 0.06, '#7a5a42', 6); for (let i = 0; i < 4; i++) { const x = -0.27 + i * 0.18; m.tube([[x, 2.0, 0], [x, 1.66, 0]], 0.006, '#d8c8a0', 3); m.at(x, 1.66 - (0.3 + i * 0.1), 0, () => m.lathe([[0.03, 0], [0.035, 0.3 + i * 0.1], [0.001, 0.31 + i * 0.1]], ['#d8a84a', '#c98a3c', '#e8c060', '#b9782c'][i]!, 7)); } }, 5, 'main');
    else if (g.kind === 'ring') { const gap = g.more[0]!, base = Math.atan2(gap[2] - g.at[2], gap[0] - g.at[0]); for (let i = 1; i < 8; i++) { const a = base + (i / 8) * 6.2832, x = g.at[0] + Math.cos(a) * 1.7, z = g.at[2] + Math.sin(a) * 1.7; put([x, wild(x, z), z], stone(0.2 + (i % 3) * 0.02), i); } put(g.more[1]!, stone(0.22), 9, 'loose'); }
    else if (g.kind === 'bowl') for (let i = 0; i < 4; i++) { const x = g.at[0] + (i - 1.5) * 0.44, z = g.at[2]; put([x, wild(x, z), z], (m) => { m.lathe([[0.08, 0], [0.17, 0.09], [0.18, 0.1], [0.14, 0.09], [0.001, 0.05]], '#b9a890', 10); if (i !== 2) m.lathe([[0.001, 0.05], [0.09, 0.08], [0.06, 0.14], [0.001, 0.15]], ['#d8a050', '#c8603c', '', '#a8b050'][i]!, 7); }, i, i === 2 ? 'main' : ''); }
    else put([g.at[0], g.at[1] + 0.5, g.at[2]], (m) => { m.lathe([[0.001, -0.09], [0.09, 0], [0.001, 0.1]], '#ffe0a0', 8, 1, 1, 'glow'); for (let i = 0; i < 5; i++) { const a = i * 1.257; m.at(Math.cos(a) * 0.2, Math.sin(i * 2) * 0.1, Math.sin(a) * 0.2, () => m.lathe([[0.001, -0.02], [0.02, 0], [0.001, 0.02]], '#a8e8f0', 5, 1, 1, 'glow')); } }, 7, 'main');
    o.position.set(...g.at); this.h.root.add(o); return o;
  }
  /** 花現在開在哪裡。 */
  private spotOf(g: Grain): V3 { const k = this.step.get(g.id) ?? 0; return k ? g.more[k - 1]! : g.at; }
  private show(dt: number, eye: THREE.Vector3): void {
    const night = this.h.night(), t = performance.now() / 1000;
    for (const g of GRAINS) {
      const d = Math.hypot(g.at[0] - eye.x, g.at[2] - eye.z), near = d < (this.h.low ? 60 : 110) && !this.grains.has(g.id) && (g.kind !== 'glow' || night > 0.5); let o = this.props.get(g.id);
      if (!near) { if (o) { this.h.root.remove(o); this.props.delete(g.id); } continue; }
      if (!o) { o = this.build(g); this.props.set(g.id, o); }
      if (g.kind === 'petal') { const s = this.spotOf(g), m = o.getObjectByName('main')!, to = v(s[0] - g.at[0], s[1] - g.at[1], s[2] - g.at[2]); m.position.lerp(to, 1 - Math.exp(-5 * dt)); m.scale.setScalar(Math.min(1, Math.max(0.1, 1 - m.position.distanceTo(to) * 0.3))); const k = this.step.get(g.id) ?? 0; if (Math.hypot(s[0] - eye.x, s[2] - eye.z) < 2.3 && k < g.more.length && Math.abs(s[1] - eye.y) < 4) { this.step.set(g.id, k + 1); this.h.hear('spark', 0.5, v(...s), 1.1 + k * 0.12); } }
      if (g.kind === 'glow') { const m = o.getObjectByName('main')!; m.position.y = 0.5 + Math.sin(t * 1.4) * 0.12; m.rotation.y = t; }
      if (g.kind === 'ring') o.getObjectByName('loose')!.visible = this.held !== g.id;
    }
    for (let i = this.beams.length - 1; i >= 0; i--) { const b = this.beams[i]!; b.t += dt; const k = Math.sin(Math.min(1, b.t / 3.4) * Math.PI); b.o.scale.set(k, 0.3 + k * 0.7, k); if (b.t > 3.4) { this.h.root.remove(b.o); this.beams.splice(i, 1); } }
    if (this.halo) { const q = this.halo; q.t -= dt; q.o.rotation.y += dt * 0.5; q.o.scale.setScalar(1 + Math.sin(t * 4) * 0.04); const c = q.g.more[0]!; if (v(...c).distanceTo(eye) < 3.6) { this.h.root.remove(q.o); this.halo = null; this.find(q.g, v(...c)); } else if (q.t < 0) { this.h.root.remove(q.o); this.halo = null; this.h.note('光圈散了。木鈴還在原地。'); } }
    const s = this.sprite; this.speech = null;
    if (s) { s.t += dt; const k = Math.min(1, s.t / 0.35), hop = Math.abs(Math.sin(s.t * 5)) * 0.16 * (s.t < 3.4 ? 1 : 0), fly = THREE.MathUtils.smoothstep(s.t, 3.6, 4.5); s.o.position.copy(s.at).lerp(eye.clone().add(v(0, -0.3, 0)), fly); s.o.position.y += 0.05 + hop; s.o.rotation.y = Math.atan2(eye.x - s.o.position.x, eye.z - s.o.position.z) + Math.sin(s.t * 3) * 0.3; s.o.scale.setScalar(k * (1 - fly * 0.85)); if (s.t > 0.3 && s.t < 3.6) this.speech = { text: s.say, at: s.o.position.clone().add(v(0, 0.5, 0)) }; if (s.t > 4.5) { this.h.root.remove(s.o); this.sprite = null; this.h.hear('coin', 0.7, eye, 1.5); } }
  }
  private find(g: Grain, at: THREE.Vector3): void {
    if (this.grains.has(g.id)) return;
    this.grains.add(g.id); const n = this.grains.size; this.lungs(); { const p = this.h.town.player; p.stamina = 1; p.tired = p.worn = false; }
    const o = shape((m) => { m.lathe([[0.001, 0], [0.1, 0.03], [0.13, 0.12], [0.1, 0.22], [0.001, 0.26]], (i) => mix('#e8c890', '#c89858', i * 0.15), 9); m.lathe([[0.15, 0.2], [0.11, 0.27], [0.001, 0.31]], '#8a5a3a', 9); for (const s of [-1, 1]) { m.at(s * 0.045, 0.14, 0.118, () => m.lathe([[0.001, -0.016], [0.014, 0], [0.001, 0.016]], '#3a2230', 6)); m.tube([[s * 0.1, 0.1, 0], [s * 0.17, 0.14, 0.03]], 0.012, '#8a5a3a', 4); m.tube([[s * 0.04, 0.02, 0], [s * 0.05, -0.05, 0.02]], 0.014, '#8a5a3a', 4); } for (const [a, l] of [[0.4, 0.2], [2.6, 0.15]] as const) { const q: V[] = [[0, 0.3, 0], [Math.cos(a) * l * 0.5 - 0.04, 0.38, Math.sin(a) * l * 0.5], [Math.cos(a) * l, 0.38, Math.sin(a) * l], [Math.cos(a) * l * 0.5 + 0.04, 0.36, Math.sin(a) * l * 0.5]]; m.face(q, '#a8c85a'); m.face([...q].reverse(), '#8aa84a'); } }, n);
    o.position.copy(at); this.h.root.add(o); this.sprite = { o, t: 0, at: at.clone(), say: GRAIN_SAY[n % GRAIN_SAY.length]! };
    this.h.hear('say-3', 0.8, at, 1.9); this.h.hear('bell', 0.35, at, 2); this.h.mark('grain'); this.train('listen', 1);
    if (n === 1) this.how('grain'); else this.h.note(n % PER_BREATH === 0 ? `第 ${n} 顆根粒。你的氣息變長了` : `第 ${n} 顆根粒，再 ${PER_BREATH - (n % PER_BREATH)} 顆氣息會變長`);
    this.save();
  }
  /** 眼前能做的事。 */
  spots(at: THREE.Vector3): Spot[] {
    const out: Spot[] = [], hint = GRAIN_HINT;
    if (!this.deeds.has('hat') && Math.hypot(HAT[0] - at.x, HAT[1] - at.z) < 4 && Math.abs(at.y - 13.5) < 3) { const pos = v(HAT[0], at.y + 0.2, HAT[1]); out.push({ id: 'hat', pos, label: '撿起草帽', range: 2.8, go: () => this.h.tap(pos, 0.8, () => { if (!this.once('hat')) return; this.h.hear('page', 0.7, pos, 0.8); this.h.note(HAT_FOUND); }) }); }
    for (const c of CIRCLES) {
      if (Math.hypot(c.x - at.x, c.z - at.z) > 42) continue; const say = SONG_SAY[c.land]!, y = stand(c.x, c.z, 400);
      if (Math.hypot(c.x - at.x, c.z - at.z) < 3.4) { const pos = v(c.x, y + 0.7, c.z); out.push({ id: `song-${c.land}`, pos, label: '把手放上去聽', range: 2.8, go: () => this.h.tap(pos, 1.2, () => { const up = awake(c, this.h.town.hour); this.h.mark('hearken'); this.h.note(up ? say.hear : '石頭是涼的。它睡著了。'); setTimeout(() => this.h.note(`底下刻著一行字：${say.hint}`), 3600); if (up && c.twist !== 'mute') this.h.rune(c, -1); }) }); }
      for (const [i, s] of c.stones.entries()) { const pos = v(s.x, s.y + Math.min(1.5, tallOf(s) * 0.95), s.z); if (pos.distanceTo(at) < 3.6) out.push({ id: `stone-${c.land}-${i}`, pos, label: '敲響它', range: 2.9, go: () => this.h.tap(pos, 0.55, () => this.strike(c, i)) }); }
    }
    this.inner(at, out);
    if (isDeep(at.x) && !inSpire(at.x) && !inOld(at.x)) {
      for (const [i, l] of OLD_LAMPS.entries()) { const y = i === 4 ? SKULL.at[1] - 3.4 : floorAt(l.x, l.z), pos = v(l.x, y + 1.7, l.z); if (pos.distanceTo(at) > 5 || this.lit.has(l.id)) continue; out.push({ id: l.id, pos, label: '點亮舊燈', range: 3.6, go: () => this.h.tap(pos, 1.6, () => { this.lit.add(l.id); this.save(); this.h.hear('lamp-on', 1, pos); this.h.hear('bell-big', 2.2, pos, 0.5 + this.lit.size * 0.1); this.h.mark('lamp5'); const n = this.lit.size; this.h.note(DEEP_SAY.lamps[n - 1]!); if (n === 5) setTimeout(() => { this.h.call('髓門開了'); this.h.hear('winch', 2.4, v(PITH_GATE.x, 14, PITH_GATE.z), 0.45); }, 3600); }) }); }
      const g = v(PITH_GATE.x, 10.4, PITH_GATE.z + 3); if (g.distanceTo(at) < 9) { if (this.lit.size < 5) out.push({ id: 'gate', pos: v(PITH_GATE.x, Math.min(12, at.y + 1.4), PITH_GATE.z + 0.9), label: '摸摸這扇門', range: 6, go: () => this.h.note(this.lit.size ? `門上有五個凹槽，${this.lit.size} 個亮著。` : DEEP_SAY.gate) }); else if (!this.gate) out.push({ id: 'gate', pos: g, label: '伸手碰那道光', range: 7, go: () => this.h.tap(g, 1.8, () => { this.gate = true; this.h.town.player.soar = 1; this.save(); this.h.hear('bell', 1, g, 0.6); this.h.mark('pith'); this.h.page('門的另一邊', DEEP_SAY.beyond); setTimeout(() => this.h.note('葉翼長出了風的紋路。你會飛得更久、更遠。'), 1200); }) }); }
    }
    for (const [id] of this.props) {
      const g = GRAINS.find((q) => q.id === id)!; if (this.grains.has(id)) continue;
      const add = (p: V3, y: number, label: string, go: () => void, range = 2.3) => { if (Math.abs(p[0] - at.x) < 4 && Math.abs(p[2] - at.z) < 4) { const pos = v(p[0], p[1] + y, p[2]); out.push({ id: `${id}-${label}`, pos, label, range, go: () => this.h.tap(pos, 0.9, go) }); } };
      if (g.kind === 'stone') add(g.at, 0.2, hint.stone![0]!, () => { this.h.hear('hit-stone', 0.6, v(...g.at), 0.8); this.find(g, v(...g.at)); });
      else if (g.kind === 'petal') { if ((this.step.get(id) ?? 0) >= g.more.length) add(this.spotOf(g), 0.5, hint.petal![0]!, () => this.find(g, v(...this.spotOf(g)))); }
      else if (g.kind === 'glow') add(g.at, 0.5, hint.glow![0]!, () => this.find(g, v(...g.at)));
      else if (g.kind === 'bowl') add([g.at[0] + 0.22, g.at[1], g.at[2]], 0.1, hint.bowl![0]!, () => { const k = Object.keys(this.h.bag()).find((q) => GOODS.find((z) => z.id === q)?.eat); if (!k) { this.h.note('有一個碗是空的。身上要有吃的才行，麵包坊就有賣。'); return; } const bag = this.h.bag(); if (bag[k]! > 1) bag[k]!--; else delete bag[k]; this.h.keep(); this.h.note(`放下了${GOODS.find((z) => z.id === k)!.name}。`); this.find(g, v(...g.at)); });
      else if (g.kind === 'ring') { if (this.held === id) add(g.more[0]!, 0.1, hint.ring![1]!, () => { this.held = null; this.h.hear('hit-stone', 0.7, v(...g.more[0]!)); this.find(g, v(...g.at)); }, 2.6); else if (!this.held) add(g.more[1]!, 0.15, hint.ring![0]!, () => { this.held = id; this.h.hear('hit-stone', 0.4, v(...g.more[1]!), 1.2); this.h.note('石頭有點暖。附近應該有一圈石頭少了它。'); }); }
      else if (!this.halo) add(g.at, 1.4, hint.chime![0]!, () => { for (let i = 0; i < 4; i++) setTimeout(() => this.h.hear('bell', 0.5, v(...g.at), 1.4 + i * 0.22), i * 170); const o = shape((m) => { const n = 28; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 0.7) / n) * 6.2832; for (const z of [-0.06, 0.06]) { const q: V[] = [[Math.cos(a) * 2.85, Math.sin(a) * 2.85, z], [Math.cos(a) * 3.15, Math.sin(a) * 3.15, z], [Math.cos(b) * 3.15, Math.sin(b) * 3.15, z], [Math.cos(b) * 2.85, Math.sin(b) * 2.85, z]]; m.face(q, '#ffd070', 0, 'glow'); m.face([...q].reverse(), '#ffd070', 0, 'glow'); } } }, 3, false); o.position.set(...g.more[0]!); this.h.root.add(o); this.halo = { g, o, t: 42 }; this.h.note('鈴聲在空中聚成一圈光。乘著氣流滑過去。'); });
    }
    return out;
  }
  /** 根潮經過時，附近還沒找到的根粒會回應一聲，並亮一下。 */
  tide(at: THREE.Vector3): void {
    this.how('tide'); this.train('listen', this.answer(at, this.crafts.of('listen') >= 2 ? 170 : 95) ? 1 : 0);
  }
  private glimmer(g: Grain, d: number): void {
    const p = v(...g.at); setTimeout(() => { this.h.hear('spark', 1.2, p, 1.4); const o = shape((m) => { for (const s of [-1, 1]) { const q: V[] = [[-0.16, 0, 0], [0.16, 0, 0], [0.04, 15, 0], [-0.04, 15, 0]]; m.face(s > 0 ? q : [...q].reverse(), '#ffd070', 0, 'glow'); const u: V[] = [[0, 0, -0.16], [0, 0, 0.16], [0, 15, 0.04], [0, 15, -0.04]]; m.face(s > 0 ? u : [...u].reverse(), '#ffd070', 0, 'glow'); } }, 3, false); o.position.copy(p); this.h.root.add(o); this.beams.push({ o, t: 0 }); }, d * 16);
  }
  private readonly beams: { o: THREE.Group; t: number }[] = [];
  get carrying(): boolean { return this.held !== null; }

  // ---- 手記與地圖 ----
  journal(): string[] {
    const lines = this.notes.map((id) => { const r = RUMORS.find((q) => q.place === id)!, p = PLACES.find((q) => q.id === id)!; return this.places.has(id) ? `【${p.name}】${r.found}` : `・${r.note}`; });
    return [`根粒 ${this.grains.size}　走到過 ${this.places.size} 個有名字的地方`, ...(lines.length ? lines : ['還是空白的。多跟城裡的人聊幾次，他們會講起城外。'])];
  }
  /** 只畫出走過與看過的地方；其餘留著空白的紙。 */
  chart(now: THREE.Vector3, yaw: number, text: number): HTMLElement {
    const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = W; return [c, c.getContext('2d')!] as const; }, W = MAP_N * MAP_CELL, x0 = RING.x - W / 2, z0 = RING.z - W / 2, [c, x] = sheet(), [d, y] = sheet(), [m, k] = sheet();
    const X = (a: number) => a - x0, Z = (b: number) => b - z0, q = 5, col = new THREE.Color(), cell = (i: number, j: number) => i >= 0 && j >= 0 && i < MAP_N && j < MAP_N && this.seen[j * MAP_N + i] === 1, by = (a: number, b: number) => { const i = Math.floor((a - x0) / MAP_CELL), j = Math.floor((b - z0) / MAP_CELL); return [i, j] as const; };
    paper(x, W); x.strokeStyle = '#8d6a3c'; x.globalAlpha = 0.45; x.lineWidth = 3; x.setLineDash([4, 12]); x.beginPath(); x.arc(X(RING.x), Z(RING.z), RING.r - 22, 0, 7); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
    // 看過的地方，邊緣像墨水暈開
    for (let i = 0; i < W; i += q) for (let j = 0; j < W; j += q) {
      const a = x0 + i + q / 2, b = z0 + j + q / 2, [u, w] = by(a, b); let near = false; for (let n = -1; n < 2 && !near; n++) for (let o = -1; o < 2 && !near; o++) near = cell(u + n, w + o); if (!near || beyond(a, b) === 0) continue;
      const h = wild(a, b), e = wild(a + 4, b + 4); tint(a, b, h, Math.abs(h - e) / 5, col); if (h < WATER) col.set('#6fa9a6'); const g = THREE.MathUtils.clamp(1 + (h - e) * 0.06, 0.66, 1.3); col.multiplyScalar(g).lerp(new THREE.Color('#f2e5c0'), 0.24); y.fillStyle = `#${col.getHexString()}`; y.fillRect(i, j, q + 1, q + 1);
    }
    const known = (a: number, b: number) => cell(...by(a, b)); y.lineCap = y.lineJoin = 'round';
    for (const t of TRAILS) for (let i = 0; i + 1 < t.length; i++) { const [a, b] = t[i]!, [e, f] = t[i + 1]!; if (!known((a + e) / 2, (b + f) / 2)) continue; y.strokeStyle = '#c9a468'; y.lineWidth = 4; y.setLineDash([9, 8]); y.beginPath(); y.moveTo(X(a), Z(b)); y.lineTo(X(e), Z(f)); y.stroke(); }
    y.setLineDash([]);
    for (const r of ROOTS) for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i]!, b = r.pts[i + 1]!; if (!known(a[0], a[2])) continue; y.strokeStyle = '#7a5240'; y.lineWidth = r.r0 * 2; y.beginPath(); y.moveTo(X(a[0]), Z(a[2])); y.lineTo(X(b[0]), Z(b[2])); y.stroke(); }
    { const s = document.createElement('canvas'); s.width = s.height = MAP_N; const p = s.getContext('2d')!; p.fillStyle = '#000'; for (let i = 0; i < MAP_N; i++) for (let j = 0; j < MAP_N; j++) if (cell(i, j)) p.fillRect(i, j, 1, 1); k.imageSmoothingEnabled = true; k.imageSmoothingQuality = 'high'; k.drawImage(s, 0, 0, W, W); }
    y.globalCompositeOperation = 'destination-in'; y.drawImage(m, 0, 0); x.drawImage(d, 0, 0);
    x.fillStyle = '#d9c394'; x.strokeStyle = '#5a4438'; x.lineWidth = 5; x.beginPath(); x.rect(X(SIZE.x0), Z(SIZE.z0), SIZE.x1 - SIZE.x0, SIZE.z1 - SIZE.z0); x.fill(); x.stroke();
    for (const g of GATES) { x.fillStyle = '#f2e5c0'; x.beginPath(); x.arc(X(g.x), Z(g.z), 7, 0, 7); x.fill(); }
    const labels: Label[] = [{ text: '根前城', x: (SIZE.x0 + SIZE.x1) / 2, z: (SIZE.z0 + SIZE.z1) / 2, size: 15, rank: 1 }, ...GATES.map((g): Label => ({ text: g.name, x: g.x + g.out[0] * 16, z: g.z + g.out[1] * 16, size: 12.5, rank: 0 })), ...PLACES.filter((p) => this.places.has(p.id) && !isDeep(p.x)).map((p): Label => ({ text: p.name, x: p.x, z: p.z, size: 12.5, rank: 2, dot: '#c9572c' }))];
    // 空白的地方寫上字，才知道是紙，不是沒畫出來
    for (const [a, b] of [[310, 110], [330, -210], [70, 300], [-190, 200], [-170, -130], [110, -370], [400, -40], [-70, 110], [230, 290], [-60, -290]] as const) { const [i, j] = by(a, b); let blank = true; for (let n = -3; n < 4 && blank; n++) for (let o = -2; o < 3 && blank; o++) blank = !cell(i + n, j + o); if (blank) labels.push({ text: '還沒走過', x: a, z: b, size: 12, rank: 4, color: '#a08358' }); }
    return atlas({ base: c, x0, z0, w: W, labels, me: { x: now.x, z: now.z, yaw }, text });
  }
}
