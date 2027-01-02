import { Arena, type Ally, type GameEvent, type Tactic } from './arena.ts';
import type { Feel, QuirkId } from './daily/types.ts';
import type { Terrain } from './field.ts';
import { PLAIN } from './moves.ts';
import { IDLE, type Input } from './player.ts';
import { gradeAt, stand } from './roam.ts';
import { Rng } from './rng.ts';
import { titanTop } from './titan.ts';
import type { Town } from './town.ts';
import { clamp, turn, type V3 } from './vec.ts';
import { Warden } from './warden.ts';
import { CROWN } from './spire.ts';
import { Wolf } from './wolf.ts';
import { TOWER, beyond, field, landAt, outward, soil, WATER, wild, type Land } from './wild.ts';

/** 把野外的地形接給戰鬥規則。timid 為真時不跳下高處、不走進深水，狼用的是這一種。 */
export function terrain(town: Town, timid = false): Terrain {
  const g = town.ground, height = (x: number, z: number, y = 400): number => Math.max(stand(x, z, y), g.height(x, z, y), titanTop(town.titan, x, z, y));
  return {
    height, grade: (x, z, ux, uz, y) => (Math.abs(y - wild(x, z)) < 0.06 ? gradeAt(x, z, ux, uz) : 0),
    walk(x, z, dx, dz, radius, y = height(x, z), climb = 0.24) {
      const l = Math.hypot(dx, dz);
      const ok = (a: number, b: number): boolean => {
        if (l < 1e-7) return true;
        const h = height(a, b, y), k = 0.6 / l, far = soil(x + (a - x) * k, z + (b - z) * k, y);
        return h - y <= climb + l * 1.2 && far - y < 0.72 && !(timid && (y - h > 1.1 || h < WATER - 0.35));
      };
      let nx = x + dx, nz = z + dz;
      if (!ok(nx, nz)) { if (ok(nx, z)) nz = z; else if (ok(x, nz)) nx = x; else { nx = x; nz = z; } }
      const d = field(nx, y + 0.8, nz);
      if (d < radius) { const n = outward(nx, y + 0.8, nz), q = Math.hypot(n[0], n[2]); if (q > 0.25) { const j = Math.min(0.4, radius - d); nx += (n[0] / q) * j; nz += (n[2] / q) * j; } }
      return g.push(nx, nz, y, 1.5, radius);
    },
  };
}

/** rest 睡或坐著、roam 巡行、watch 發現你、stalk 隔著一段距離跟著你、hunt 撲上來、leave 撤回巢穴。 */
export type Mood = 'rest' | 'roam' | 'watch' | 'stalk' | 'hunt' | 'leave' | 'circle';
export interface Den { id: string; x: number; z: number; r: number; n: number; hp: number; /** 有沒有老狼帶頭。 */ old?: string }
export const DENS: Den[] = [
  { id: 'fern', x: -226, z: -34, r: 34, n: 2, hp: 56 }, { id: 'moss', x: -176, z: 132, r: 30, n: 3, hp: 56 }, { id: 'dusk', x: -250, z: 130, r: 30, n: 2, hp: 64 },
  { id: 'ring', x: -92, z: -236, r: 36, n: 3, hp: 70 }, { id: 'north', x: 228, z: -250, r: 34, n: 3, hp: 70 }, { id: 'ledge', x: 392, z: -168, r: 30, n: 3, hp: 78 },
  { id: 'reed', x: 190, z: 250, r: 32, n: 2, hp: 64 }, { id: 'pith', x: 66, z: -366, r: 34, n: 4, hp: 84, old: '灰鬃' }, { id: 'far', x: 372, z: 168, r: 32, n: 3, hp: 74, old: '斷耳' },
];
export interface Pack { den: Den; land: Land; x: number; z: number; mood: Mood; t: number; goal: [number, number]; wolves: Wolf[]; /** 全滅後，第幾天會再有新的狼群。 */ back: number; /** 多久內不理會玩家。 */ bored: number; lost: number; /** 已經倒下幾隻、老狼是否倒下、第幾天才補得回來。 */ gone: number; slain: boolean; mend: number; /** 倒下了但還沒有人去收的。 */ loot: number; fang: boolean; /** 活著的各剩幾成體力。 */ marks: number[] }
const fresh = { mood: 'rest' as Mood, back: 0, bored: 0, lost: 0, gone: 0, slain: false, mend: 0, loot: 0, fang: false };
export interface ProwlEvent { type: 'notice' | 'howl' | 'hunt' | 'leave' | 'cleared' | 'draw' | 'sheath' | 'wake' | 'bruise'; at: V3; pack?: Pack }

const AWAKE = 170, TAU = Math.PI * 2;

/** 野外的狼群，以及拔劍之後的玩家。 */
export class Prowl {
  readonly arena: Arena; readonly packs: Pack[] = [];
  armed = false;
  /** 多久沒有威脅。 */
  calm = 99;
  said: ProwlEvent[] = [];
  /** 拔劍之後多久了。 */
  out = 0;
  private id = 1000; private readonly rng = new Rng(907); private readonly land: Terrain; private readonly timid: Terrain; private idle = 0;

  constructor(private readonly town: Town) {
    this.land = terrain(town); this.timid = terrain(town, true);
    this.arena = new Arena('wild', 31, this.land);
    for (const den of DENS) this.packs.push({ den, land: landAt(den.x, den.z), x: den.x, z: den.z, ...fresh, t: this.rng.range(5, 30), goal: [den.x, den.z], wolves: [], marks: [] });
  }
  /** 野外某處的地面高度。 */
  floor(x: number, z: number, y: number): number { return this.land.height(x, z, y); }
  /** 正在對你動手的狼。 */
  get foes(): number { return this.arena.wolves.filter((w) => w.alive).length + (this.warden.fighting ? 1 : 0); }
  /** 斷冠上的數輪者。 */
  readonly warden = new Warden(new Rng(311));
  private say(type: ProwlEvent['type'], at: V3, pack?: Pack): void { this.said.push({ type, at: [...at], ...(pack ? { pack } : {}) }); }

  /** 一起出城的人。id 由叫的人給，1 以上、不重複；打法就是他資料裡的 style。沒有打鬥時跟在你斜後方；要自己帶路就把回傳的 led 設成 true。 */
  invite(id: number, name: string, style: Tactic, at?: V3): Ally { return this.arena.enlist(id, name, style, at ?? this.town.player.pos, this.timid); }
  part(id: number): void { this.arena.dismiss(id); }
  get mates(): readonly Ally[] { return this.arena.allies; }
  /** 換上一把劍（或身上裝備變了）就叫一次。 */
  wear(feel: Required<Feel>, quirks: readonly QuirkId[] = []): void { this.worn = [feel, quirks]; if (!this.trying) this.arena.player.arm(feel, quirks); }
  private worn: [Required<Feel>, readonly QuirkId[]] | null = null;
  /** 正在店裡試劍。 */
  trying = false;
  /** 試揮：在城裡也拔得出來，揮的是這一把；收劍之後換回自己的。附近沒有敵人才行。 */
  tryOut(feel: Required<Feel>, quirks: readonly QuirkId[] = []): boolean { if (this.foes || this.town.player.mode !== 'walk' || this.arena.player.act === 'dead') return false; this.trying = true; this.arena.player.arm(feel, quirks); if (this.armed) return true; this.grip(); this.arena.player.end(); this.say('draw', this.town.player.pos); return true; }

  draw(): boolean {
    const p = this.town.player, q = this.arena.player;
    if (this.armed || p.mode !== 'walk' || !this.town.outside || q.act === 'dead') return false;
    this.grip(); q.end();
    this.say('draw', p.pos); return true;
  }
  private grip(): void { const p = this.town.player, q = this.arena.player; this.armed = this.town.held = true; this.idle = 0; this.out = 0; q.pos = [...p.pos]; q.vel = [...p.vel]; q.ground = p.ground; q.crouched = p.crouched; }
  sheath(): void {
    if (!this.armed) return;
    const p = this.town.player, q = this.arena.player; this.armed = this.town.held = false; q.end(); q.blocking = false;
    p.pos = [...q.pos]; p.vel = [...q.vel]; p.ground = q.ground; p.crouched = q.crouched; p.mode = 'walk'; p.air = q.ground ? 0 : 0.3;
    if (this.trying) { this.trying = false; q.arm(...(this.worn ?? [PLAIN, []] as const)); }
    this.say('sheath', p.pos);
  }

  /** 每一步：狼群各過各的日子，拔劍時連同戰鬥一起計算。 */
  step(dt: number, input: Input | null): GameEvent[] {
    const t = this.town, a = this.arena, q = a.player; const out: GameEvent[] = [];
    for (const k of this.packs) this.live(k, dt);
    { const p = t.player.pos; a.quarry = this.armed ? this.packs.flatMap((k) => (k.mood !== 'hunt' && Math.hypot(k.x - p[0], k.z - p[2]) < 60 ? k.wolves.filter((w) => w.alive) : [])) : []; }
    { const g = this.warden, p = t.player.pos, near = p[0] < 1200 && p[1] > CROWN.y - 60 && Math.hypot(p[0] - TOWER.x, p[2] - TOWER.z) < 90; a.boss = near || g.fighting ? g : null;
      if (near && g.state === 'count' && t.player.mode === 'walk' && t.player.ground && q.act !== 'dead' && Math.hypot(p[0] - g.pos[0], p[2] - g.pos[2]) < 9.5) { g.wake(); this.say('wake', g.pos); this.draw(); }
      // 沒拔劍的時候他們照樣動：可以空手閃、逃跑、飛走，被打中才會被逼回拔劍
      if (!this.armed && (a.boss || a.wolves.length)) {
        const m = t.player; q.pos = [...m.pos]; q.vel = [...m.vel]; q.ground = m.ground; q.crouched = m.crouched; q.yaw = this.sight - Math.PI; q.blocking = false; out.push(...a.lurk(dt)); if (a.boss) m.pos = [...q.pos];
        if (out.some((e) => e.type === 'hurt')) { if (m.mode !== 'walk') { m.mode = 'walk'; m.ground = false; m.air = 0; q.vel[1] = -2; } m.vel = [...q.vel]; this.grip(); this.say('draw', m.pos); }
      } }
    if (!this.armed && a.allies.length && !a.boss && !a.wolves.length) { const m = t.player; q.pos = [...m.pos]; q.vel = [...m.vel]; q.yaw = this.sight - Math.PI; out.push(...a.amble(dt)); }
    if (this.armed) {
      this.out += dt;
      // 面對崖壁按跳：收劍改成攀爬
      if (input?.jump && q.act === 'none') { const a = q.pos[0] - Math.sin(input.yaw) * 0.6, b = q.pos[2] - Math.cos(input.yaw) * 0.6, y = q.pos[1] + 0.95; if (field(a, y, b) < 0.45 && outward(a, y, b)[1] < 0.66) { this.sheath(); this.calm = this.foes ? 0 : this.calm + dt; return out; } }
      // 騎在馱山獸上時跟著走
      if (t.riding) q.pos = [...t.player.pos];
      out.push(...a.step(dt, input ?? IDLE));
      t.player.pos = [...q.pos]; t.player.vel = [...q.vel]; t.player.ground = q.ground; t.player.crouched = q.crouched;
      const h = this.land.height(q.pos[0], q.pos[2], q.pos[1]);
      if (!q.ground && q.pos[1] - h > 2.4 && q.act !== 'skill') this.sheath();   // 逐風衝過裂縫的途中不算摔下去
      const busy = q.act !== 'none' || q.blocking || q.charging !== null || this.foes > 0;
      this.idle = busy ? 0 : this.idle + dt; if (this.idle > 9 && !this.packs.some((k) => k.mood === 'stalk' || k.mood === 'watch')) this.sheath();
    }
    this.tally(out);
    // 從很高的地方摔下來：會痛，但站得起來
    if (t.player.harm > 0) { const was = q.hp; if (q.act !== 'dead') q.hp = Math.max(Math.min(q.hp, 12), q.hp - t.player.harm); t.player.harm = 0; if (q.hp < was) { this.calm = Math.min(this.calm, 2); this.say('bruise', t.player.pos); } }
    this.calm = this.foes ? 0 : this.calm + dt;
    if (this.calm > 6 && q.hp > 0 && q.hp < 100) q.hp = Math.min(100, q.hp + 5 * dt);
    if (!this.armed) q.stamina = Math.min(100, q.stamina + 20 * dt);
    return out;
  }

  /** 記下誰倒了、誰被打到：倒下的狼不會因為你走開一趟就回來。 */
  private tally(events: readonly GameEvent[]): void {
    for (const e of events) {
      if (e.type !== 'hit' && e.type !== 'kill') continue;
      const k = this.packs.find((q) => q.wolves.some((w) => w.id === e.id)); if (!k) continue;
      if (e.type === 'kill') { const w = k.wolves.find((q) => q.id === e.id)!; k.gone++; k.loot++; k.mend = this.town.day + 2; if (w.name === k.den.old) k.slain = k.fang = true; }
      // 砍了還沒動手的狼，就是你先開始的
      if (k.mood !== 'hunt' && k.mood !== 'leave' && k.wolves.some((w) => w.alive)) this.hunt(k, [k.x, e.at![1], k.z]);
    }
  }
  /** 存檔用：每一群剩下多少。 */
  get memory(): Record<string, [number, boolean, number, number]> { return Object.fromEntries(this.packs.filter((k) => k.gone || k.back).map((k) => [k.den.id, [k.gone, k.slain, k.mend, k.back]])); }
  set memory(m: Record<string, [number, boolean, number, number]>) { for (const k of this.packs) { const q = m[k.den.id]; if (!Array.isArray(q)) continue; const [gone, slain, mend, back] = q; if (![gone, mend, back].every(Number.isFinite) || gone < 0 || gone > k.den.n) continue; k.gone = gone; k.slain = slain === true; k.mend = mend; k.back = back; } }

  private spawn(k: Pack): void {
    if (k.gone && this.town.day >= k.mend) { k.gone = 0; k.slain = false; k.marks = []; }
    const n = k.den.n - k.gone;
    for (let i = 0; i < n; i++) {
      let x = k.x, z = k.z; for (let j = 0; j < 12; j++) { const a = this.rng.range(0, TAU), d = this.rng.range(1.5, 7), u = k.x + Math.cos(a) * d, v = k.z + Math.sin(a) * d; if (this.open(u, v)) { x = u; z = v; break; } }
      const old = i === 0 && !k.slain && k.den.old, w = new Wolf(this.id++, x, z, old ? k.den.hp * 2.2 : Math.round(k.den.hp * this.rng.range(0.9, 1.12)), this.rng, this.timid);
      w.size = old ? 1.28 : this.rng.range(0.92, 1.06); if (old) w.name = k.den.old!; w.yaw = this.rng.range(0, TAU); w.to(this.rng.next() < 0.5 ? 'lie' : 'idle'); if (this.town.day < k.mend) w.hp = Math.max(1, Math.round(w.max * (k.marks[i] ?? 1))); k.wolves.push(w);
    }
  }
  /** 這裡站得了狼嗎？ */
  private open(x: number, z: number): boolean { const h = wild(x, z); return beyond(x, z) > 12 && h > WATER + 0.1 && field(x, h + 0.8, z) > 0.7 && Math.abs(wild(x + 1, z) - h) < 0.55 && Math.abs(wild(x, z + 1) - h) < 0.55; }
  private point(k: Pack, r: number): [number, number] { for (let j = 0; j < 10; j++) { const a = this.rng.range(0, TAU), d = this.rng.range(r * 0.3, r), x = k.den.x + Math.cos(a) * d, z = k.den.z + Math.sin(a) * d; if (this.open(x, z)) return [x, z]; } return [k.den.x, k.den.z]; }
  private turnTo(k: Pack, m: Mood, t: number): void { k.mood = m; k.t = t; k.lost = 0; }

  private live(k: Pack, dt: number): void {
    const t = this.town, p = t.player, far = Math.hypot(k.x - p.pos[0], k.z - p.pos[2]);
    if (far > AWAKE && k.mood !== 'hunt') { if (k.wolves.length) { k.marks = k.wolves.filter((w) => w.alive).sort((a, b) => b.size - a.size).map((w) => w.hp / w.max); k.wolves = []; k.x = k.den.x; k.z = k.den.z; this.turnTo(k, 'rest', 12); } return; }
    if (!k.wolves.length) { if (t.day < k.back || far < 45) return; this.spawn(k); }
    k.bored = Math.max(0, k.bored - dt); k.t -= dt;
    // 退走時被追上擊倒的
    if (k.mood !== 'hunt' && k.wolves.some((w) => !w.alive)) { const w = k.wolves[0]!; k.wolves = k.wolves.filter((q) => q.alive); if (!k.wolves.length) { this.wiped(k, [...w.pos]); return; } }
    const pack = k.wolves, n = pack.length, night = t.hour > 19 || t.hour < 5;
    k.x = pack.reduce((a, w) => a + w.pos[0], 0) / n; k.z = pack.reduce((a, w) => a + w.pos[2], 0) / n;
    const at: V3 = [k.x, this.timid.height(k.x, k.z), k.z];
    const foot = p.mode === 'walk' && !t.riding && t.outside && this.arena.player.act !== 'dead', fast = Math.hypot(p.vel[0], p.vel[2]) > 4.4;
    const near = Math.min(...pack.map((w) => Math.hypot(w.pos[0] - p.pos[0], w.pos[2] - p.pos[2]))), sense = (p.crouched > 0.5 ? 7 : fast ? 25 : 17) * (k.mood === 'rest' ? 0.7 : 1) * (night ? 1.25 : 1) * (t.fog > 0.5 ? 0.7 : 1) * (this.arena.player.quirks.has('quiet') ? 0.85 : this.arena.player.quirks.has('loud') ? 1.15 : 1);
    const big = Math.hypot(t.titan.x - k.x, t.titan.z - k.z) < 30;

    if (k.mood === 'hunt') {
      const left = pack.filter((w) => w.alive);
      if (!left.length) { this.wiped(k, at); return; }
      // 追不到、跟丟了、離巢太遠、或打不過了就撤。收起劍不算數：牠們看的是你這個人
      const gone = this.arena.over || p.mode !== 'walk' || t.riding || !t.outside || Math.abs(p.pos[1] - at[1]) > 3.5 || near > 30 || (!this.armed && p.crouched > 0.5 && near > 8 && left.every((w) => this.blind(w, p.pos)));
      k.lost = gone ? k.lost + dt : Math.max(0, k.lost - dt * 2);
      const weak = left.length === 1 && k.den.n > 1 && left[0]!.scared && !left[0]!.attacking && left[0]!.size < 1.2;
      if (k.lost > 5 || Math.hypot(k.x - k.den.x, k.z - k.den.z) > (this.armed ? 110 : k.den.r + 46) || big || weak) { k.wolves = left; this.arena.wolves = this.arena.wolves.filter((w) => !left.includes(w)); for (const w of left) { w.prey = 0; w.spite = 0; } this.turnTo(k, 'leave', 30); k.bored = 40; this.say('leave', at, k); }
      return;
    }
    if (big && k.mood !== 'leave') { k.bored = 30; this.turnTo(k, 'leave', 12); }
    if (foot && near < sense && k.bored <= 0 && (k.mood === 'rest' || k.mood === 'roam')) { this.turnTo(k, 'watch', this.rng.range(1.6, 2.8)); this.say('notice', at, k); }

    switch (k.mood) {
      case 'rest':
        pack.forEach((w) => { w.t += dt; w.speed = 0; w.hp = Math.min(w.max, w.hp + w.max * 0.006 * dt); if (w.hp > w.max * 0.5) w.scared = false; if (w.state !== 'lie' && w.state !== 'idle' && w.state !== 'howl') w.to('idle'); if (w.state === 'howl' && w.t > 2.6) w.to('idle'); if (w.state === 'idle' && w.t > 9 + (w.id % 5) * 2 && !night) w.to('lie'); });
        if (k.t <= 0) { if (night && this.rng.next() < 0.6) { pack[0]!.to('howl'); this.say('howl', at, k); } k.goal = this.point(k, k.den.r * (night ? 1.5 : 1)); this.turnTo(k, 'roam', 26); }
        break;
      case 'roam': case 'leave': {
        // 先離你遠一點，再繞回窩裡；帶傷的跑不快，追得上
        const home = k.mood === 'leave', flee = home && near < 20, [gx, gz] = flee ? [k.x + ((k.x - p.pos[0]) / (far || 1)) * 16, k.z + ((k.z - p.pos[2]) / (far || 1)) * 16] : home ? [k.den.x, k.den.z] : k.goal; let done = 0;
        pack.forEach((w, i) => { const pace = home ? (w.scared ? 4.7 : 5.6) : 1.25; if ((w.state === 'howl' && w.t < 2.6) || (w.state === 'hurt' && w.t < 0.45)) { w.t += dt; return; } const a = i * 2.3, r = i ? 1.6 + (i % 3) * 1.1 : 0, d = w.stroll(dt, gx + Math.cos(a) * r, gz + Math.sin(a) * r, pace + (i % 2) * 0.12), s = d < 1 ? 'idle' : home ? 'trot' : 'walk'; if (w.state !== s) w.to(s); if (d < 1.2) done++; });
        if ((done >= n && !flee) || k.t <= 0) this.turnTo(k, 'rest', this.rng.range(12, 34));
        break;
      }
      case 'watch': // 再近也會先瞪你一下
        k.lost += dt;
        pack.forEach((w) => { if (w.state !== 'alert') w.to('alert'); w.look(dt, p.pos[0], p.pos[2]); });
        if (!foot || near > sense + 9) this.turnTo(k, 'rest', 8); else if (near < 6 && k.lost > 0.8) this.hunt(k, at); else if (k.t <= 0) { if (n === 1 && k.den.n > 1) { k.bored = 40; this.turnTo(k, 'leave', 20); } else this.turnTo(k, 'stalk', this.rng.range(6, 12)); }
        break;
      case 'circle':
        pack.forEach((w, i) => { const a = this.town.time * 0.42 + (i / n) * TAU, x = k.den.x + Math.sin(a) * 3.6, z = k.den.z + Math.cos(a) * 3.6; if (this.town.time % 7 < 1.6) { if (w.state !== 'alert') w.to('alert'); w.look(dt, k.den.x, k.den.z); } else { w.stroll(dt, x, z, 1.9); if (w.state !== 'walk') w.to('walk'); } });
        k.t = 99; if (foot && near < 13) this.hunt(k, at);
        break;
      case 'stalk': {
        // 跟著走，保持距離，盡量待在你看不到的那一側
        const back = p.still > 1 ? 0 : 0.5, facing = Math.abs(turn(Math.atan2(k.x - p.pos[0], k.z - p.pos[2]), this.sight)) < 0.7;
        pack.forEach((w, i) => { const a = this.sight + Math.PI + (i - (n - 1) / 2) * 0.75 + Math.sin(k.t * 0.5 + i) * 0.3, r = 11.5 + (i % 2) * 1.8 - back, x = p.pos[0] + Math.sin(a) * r, z = p.pos[2] + Math.cos(a) * r, d = Math.hypot(x - w.pos[0], z - w.pos[2]); if (d > 1.6) { w.stroll(dt, x, z, clamp(d * 0.8, 1.2, 5.6)); const s = w.speed > 2.6 ? 'trot' : 'walk'; if (w.state !== s) w.to(s); } else { if (w.state !== 'alert') w.to('alert'); w.look(dt, p.pos[0], p.pos[2]); } });
        if (!foot || near > 34) { k.lost += dt; if (k.lost > 4) { k.bored = 20; this.turnTo(k, 'leave', 30); this.say('leave', at, k); } break; }
        k.lost = 0;
        // 白天、數量不多、而你握著劍正對著牠們：有時牠們會算了
        if (k.t <= 0) { if (this.armed && facing && !night && n <= 2 && this.rng.next() < 0.5) { k.bored = 60; this.turnTo(k, 'leave', 30); this.say('leave', at, k); } else this.hunt(k, at); }
        else if (near < 5) this.hunt(k, at);
        break;
      }
    }
  }
  private wiped(k: Pack, at: V3): void { k.wolves = []; k.back = this.town.day + 2; k.gone = 0; k.slain = false; k.marks = []; this.say('cleared', at, k); this.turnTo(k, 'rest', 20); }
  /** 中間隔著石頭或樹，看不見。 */
  private blind(w: Wolf, p: V3): boolean { for (let i = 1; i < 8; i++) { const u = i / 8; if (field(w.pos[0] + (p[0] - w.pos[0]) * u, w.pos[1] + 1 + (p[1] - w.pos[1]) * u, w.pos[2] + (p[2] - w.pos[2]) * u) < 0) return true; } return false; }
  /** 路上被圍住的人：兩三隻狼繞著他打轉，你靠近就轉向你。 */
  ambush(x: number, z: number): Pack {
    const night = this.town.hour > 19 || this.town.hour < 5, k: Pack = { den: { id: 'road', x, z, r: 8, n: night ? 3 : 2, hp: 48 }, land: landAt(x, z), x, z, ...fresh, mood: 'circle', t: 99, goal: [x, z], wolves: [], marks: [] };
    this.spawn(k); this.packs.push(k); return k;
  }
  /** 放棄獵物離開。 */
  dismiss(k: Pack): void { this.turnTo(k, 'leave', 30); k.bored = 99; k.den = { ...k.den, x: k.x + (k.x - this.town.player.pos[0]) * 2, z: k.z + (k.z - this.town.player.pos[2]) * 2 }; }
  disband(k: Pack): void { const i = this.packs.indexOf(k); if (i < 0) return; this.packs.splice(i, 1); this.arena.wolves = this.arena.wolves.filter((w) => !k.wolves.includes(w) || !w.alive); }
  /** 玩家面向的方向（世界角度，0 為 +z）。 */
  sight = 0;
  private hunt(k: Pack, at: V3): void {
    this.turnTo(k, 'hunt', 0); this.arena.wave = this.town.hour > 19 || this.town.hour < 5 ? 5 : 2;
    for (const w of k.wolves) { if (!w.alive) continue; if (w.state !== 'hurt' && w.state !== 'retreat') w.to('enter'); this.arena.wolves.push(w); }
    this.say('hunt', at, k); this.draw();
  }
}
