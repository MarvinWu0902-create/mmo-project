import type { Rng } from './rng.ts';
import { CROWN } from './spire.ts';
import { clamp, turn, type V3 } from './vec.ts';
import { TOWER } from './wild.ts';

/** 數輪者：坐在斷冠上數年輪的巨木人。每次有人上來，他就忘了數到哪裡。 */
export type WardenState = 'count' | 'rise' | 'walk' | 'slam' | 'stuck' | 'sweep' | 'rings' | 'roll' | 'broken' | 'hurt' | 'kneel' | 'finish' | 'calm';
/** 每一招的預告、動作與收招；預告都比狼長，因為他的手也長。 */
export const WARDEN = {
  hp: 1320, rise: 3.4,
  slam: { tell: 1.02, drop: 0.16, stuck: 1.35, damage: 21, r: 1.9 },
  sweep: { tell: 1, time: 0.42, rest: 0.95, damage: 16, reach: 5.6, high: 1.25 },
  rings: { tell: 2.1, burst: 0.5, rest: 0.6, damage: 18 },
  roll: { tell: 1.45, speed: 11.5, damage: 19, dizzy: 2.9 },
  wave: { speed: 8.6, max: 15, wide: 0.6, damage: 9 }, broken: 2.7,
};
/** 五圈年輪，會輪流亮起來。 */
export const BANDS: [number, number][] = [[4.6, 8.4], [8.4, 12.2], [12.2, 16], [16, 19.8], [19.8, 24]];
/** 斷冠的地面高度；r 為離中心多遠。 */
export const crownTop = (r: number): number => CROWN.y - 2.4 + Math.sqrt(Math.max(0, CROWN.r ** 2 - r * r)) * 0.1;
const TAU = Math.PI * 2, NEAR = 8.2, FAR = 18.5;
export interface Limb { a: V3; b: V3; r: number; part: 'body' | 'head' | 'hand' | 'leg' }
export interface Mark { pos: V3; /** 是否貼在地上。 */ ground: boolean; crouched: number; alive: boolean }
/** 這一步打到人的地方：從哪裡來、多痛、可不可以彈反。 */
export interface Blow { kind: 'slam' | 'sweep' | 'wave' | 'burst' | 'roll'; damage: number; from: V3; parry: boolean; /** 擋得住多少：1 為完全照格擋計算。 */ solid: boolean }
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t, ease = (t: number): number => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };

export class Warden {
  readonly id = 7001; readonly name = '數輪者';
  state: WardenState = 'count'; t = 0; hp = WARDEN.hp; readonly max = WARDEN.hp;
  pos: V3; yaw = 0; speed = 0;
  /** 出手的是哪一隻手：-1 左、1 右；這一招伸多遠。 */
  arm: 1 | -1 = 1; reach = 4.4;
  /** 在地上擴散的震波。 */
  waves: { x: number; z: number; r: number; hit: boolean }[] = [];
  /** 正在發亮、即將刺出木茬的年輪。 */
  lit: number[] = [];
  /** 已經數到第幾圈（給畫面與台詞用）。 */
  tally = 0; struck = false; spin = 0;
  private wait = 1.2; private last: WardenState = 'walk'; private ringAt = 7; private rollAt = 4; private again = 0; private dir = 1; private from = 0; private arc = 0; private away = 0;
  /** 連續被打中的份量，累積到一定程度會退一步。 */
  private ache = 0;
  constructor(private readonly rng: Rng) { this.pos = [TOWER.x + 2.5, 0, TOWER.z - 15]; this.settle(); this.yaw = Math.atan2(TOWER.x - this.pos[0], TOWER.z - this.pos[2]); }
  /** 第幾段：體力越少，手腳越快、招式越多。 */
  get phase(): 0 | 1 | 2 { return this.hp > this.max * 0.68 ? 0 : this.hp > this.max * 0.34 ? 1 : 2; }
  get fighting(): boolean { return !['count', 'kneel', 'finish', 'calm'].includes(this.state); }
  get forward(): [number, number] { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }
  get attacking(): boolean { return this.state === 'slam' || this.state === 'sweep' || this.state === 'rings' || this.state === 'roll'; }
  private settle(): void { this.pos[1] = crownTop(Math.hypot(this.pos[0] - TOWER.x, this.pos[2] - TOWER.z)); }
  private to(s: WardenState): void { this.state = s; this.t = 0; this.struck = false; if (s !== 'roll') this.speed = 0; }
  /** 身體有多低：0 站直，1 整個伏在地上，頭就在眼前。 */
  get bow(): number { const t = this.t; switch (this.state) { case 'count': return 0.62; case 'rise': return 0.62 * (1 - ease(t / 2.4)); case 'broken': return ease(t / 0.45) * (1 - ease((t - WARDEN.broken + 0.5) / 0.5)); case 'slam': return t < WARDEN.slam.tell ? -0.18 * ease(t / 0.7) : lerp(-0.18, 0.5, ease((t - WARDEN.slam.tell) / WARDEN.slam.drop)); case 'stuck': return 0.5 * (1 - ease((t - WARDEN.slam.stuck + 0.5) / 0.5)); case 'roll': return ease(t / 0.8); case 'kneel': case 'finish': return 0.9 * ease(t / 1.2 + (this.state === 'finish' ? 1 : 0)); case 'calm': return 0.55; case 'hurt': return 0.3 * Math.sin(Math.min(1, t / 0.7) * Math.PI); default: return 0; } }
  /** 手在哪裡。s 為 -1 左、1 右。 */
  hand(s: 1 | -1): V3 {
    const t = this.t, mine = s === this.arm, rest: V3 = [s * 2.35, 1.15 + 0.12 * Math.sin(t * 1.3 + s), 1.1]; let p = rest;
    if (this.state === 'slam' && mine) { const up: V3 = [s * 1.9, 4.9, 0.5], down: V3 = [s * 0.3, 0.4, this.reach], k = ease(t / (WARDEN.slam.tell * 0.72)), d = clamp((t - WARDEN.slam.tell) / WARDEN.slam.drop, 0, 1) ** 2; p = [0, 1, 2].map((i) => lerp(lerp(rest[i]!, up[i]!, k), down[i]!, d)) as V3; }
    else if (this.state === 'stuck' && mine) { const k = ease((t - WARDEN.slam.stuck + 0.45) / 0.45), down: V3 = [s * 0.3, 0.4, this.reach]; p = down.map((v, i) => lerp(v, rest[i]!, k)) as V3; }
    else if (this.state === 'sweep' && mine) { const w = WARDEN.sweep, k = ease(t / (w.tell * 0.8)), u = clamp((t - w.tell) / w.time, 0, 1), back = ease((t - w.tell - w.time - 0.25) / 0.6), a = s * lerp(1.5, -1.5, ease(u)), r = w.reach * (0.82 + 0.18 * Math.sin(u * Math.PI)), low = ease(u / 0.3), cock: V3 = [s * 2.9, 3.5, 0.9], swing = [Math.sin(a) * r, w.high, Math.cos(a) * r].map((v, i) => lerp(cock[i]!, v, low)) as V3; p = rest.map((v, i) => lerp(lerp(v, swing[i]!, k), v, back)) as V3; }
    else if (this.state === 'rings') { const k = ease(t / 0.9), d = ease((t - WARDEN.rings.tell + 0.15) / 0.15); p = [s * lerp(2.35, 1.6, k), lerp(lerp(1.15, 5.6, k), 0.5, d), lerp(1.1, 2, k)]; }
    else if (this.state === 'roll') p = [s * 1.1, 1.4, 1.1];
    else if (this.state === 'broken') p = [s * 1.9, 0.35, 2.4]; else if (this.state === 'kneel' || this.state === 'finish') p = [s * 1.5, 0.35, 2.7]; else if (this.state === 'count' || this.state === 'calm') p = s > 0 ? [1.2, 0.5 + 0.2 * Math.max(0, Math.sin(t * 0.9)), 3] : [-1.7, 0.6, 1.6];
    const [fx, fz] = this.forward; return [this.pos[0] + fx * p[2] + fz * p[0], this.pos[1] + p[1], this.pos[2] + fz * p[2] - fx * p[0]];
  }
  /** 打得到的部位。 */
  limbs(): Limb[] {
    const [fx, fz] = this.forward, b = Math.max(0, this.bow), at = (f: number, h: number, x = 0): V3 => [this.pos[0] + fx * f + fz * x, this.pos[1] + h, this.pos[2] + fz * f - fx * x];
    if (this.state === 'roll' && this.t > WARDEN.roll.tell * 0.7) return [{ a: at(0, 1.7), b: at(0, 1.7), r: 1.75, part: 'body' }];
    const chest = at(lerp(0.1, 1.5, b), lerp(3.5, 1.75, b)), head = at(lerp(0.75, 2.75, b), lerp(4.6, 1.45, b));
    return [{ a: at(-0.1, 1.5), b: chest, r: 1.12, part: 'body' }, { a: head, b: head, r: 0.62, part: 'head' }, ...([-1, 1] as const).flatMap((s): Limb[] => [{ a: at(0, 0.1, s * 0.85), b: at(0, 1.4, s * 0.6), r: 0.42, part: 'leg' }, { a: this.hand(s), b: this.hand(s), r: 0.62, part: 'hand' }])];
  }
  /** 醒來迎戰。 */
  wake(): void { if (this.state === 'count') this.to('rise'); }
  /** 已經不打了：直接坐在那裡。 */
  soothe(): void { this.hp = this.max; this.pos = [TOWER.x - 13.2, 0, TOWER.z + 9.5]; this.settle(); this.yaw = Math.atan2(TOWER.x - this.pos[0] + 6, TOWER.z - this.pos[2] + 14); this.to('calm'); }
  /** 有人陪他數完。 */
  join(): boolean { if (this.state !== 'kneel') return false; this.to('finish'); this.tally = 0; return true; }
  shock(): void { if (!this.fighting) return; this.to('broken'); this.waves = []; this.lit = []; this.ache = 0; }
  hurt(n: number, hard: boolean): 'hit' | 'dead' {
    if (!this.fighting) return 'hit'; const was = this.phase; this.hp = Math.max(0, this.hp - n);
    if (this.hp <= 0) { this.to('kneel'); this.waves = []; this.lit = []; return 'dead'; }
    if (hard || this.state === 'stuck') this.ache += n; if (this.phase !== was) { this.to('hurt'); this.ringAt = 0; this.ache = 0; } else if (this.ache > 170 && this.state === 'stuck') { this.ache = 0; this.to('hurt'); }
    return 'hit';
  }
  /** 一步。回傳動靜的名稱；打到人的部分放進 blows。 */
  step(dt: number, foe: Mark, blows: Blow[]): string[] {
    const out: string[] = []; this.t += dt; const dx = foe.pos[0] - this.pos[0], dz = foe.pos[2] - this.pos[2], dist = Math.hypot(dx, dz) || 1e-6, aim = Math.atan2(dx, dz), quick = 1 + this.phase * 0.14;
    const face = (rate: number): void => { this.yaw += clamp(turn(this.yaw, aim), -rate * dt, rate * dt); }, fr = Math.hypot(foe.pos[0] - TOWER.x, foe.pos[2] - TOWER.z), low = foe.ground || foe.pos[1] - crownTop(fr) < 0.34;
    if (this.fighting) { this.ringAt -= dt; this.rollAt -= dt; }
    // 對手不見了：再等一會兒就坐回去，從頭數
    if (this.fighting && this.state !== 'rise') { this.away = !foe.alive || fr > 27 || Math.abs(foe.pos[1] - CROWN.y) > 16 ? this.away + dt : 0; if (this.away > 7) { this.away = 0; this.hp = this.max; this.waves = []; this.lit = []; this.to('count'); this.tally = 0; return ['forget']; } }
    switch (this.state) {
      case 'count': if (Math.floor(this.t / 2.1) > Math.floor((this.t - dt) / 2.1)) { this.tally++; out.push('tap'); } break;
      case 'calm': break;
      case 'rise': face(1.2); if (this.t > WARDEN.rise) { this.to('walk'); this.wait = 0.6; } break;
      case 'hurt': if (this.t > 0.7) { this.to('walk'); this.wait = 0.25; } break;
      case 'walk': {
        face(1.9 * quick); this.wait -= dt * quick; const r = Math.hypot(this.pos[0] - TOWER.x, this.pos[2] - TOWER.z), a = Math.atan2(this.pos[0] - TOWER.x, this.pos[2] - TOWER.z), b = Math.atan2(foe.pos[0] - TOWER.x, foe.pos[2] - TOWER.z), want = clamp(fr, NEAR, FAR), da = turn(a, b), v = dist > 4.6 ? 2.5 * quick * (dist > 11 ? 1.5 : 1) : dist < 3 ? -1.2 : 0;
        // 沿著年輪走，不會踩進中央的洞
        const go = Math.abs(da) * r > 1 ? Math.sign(da) : 0, na = a + (go * v * dt) / Math.max(r, NEAR), nr = clamp(r + clamp(want - r, -1, 1) * Math.abs(v) * 0.6 * dt, NEAR, FAR); this.pos = [TOWER.x + Math.sin(na) * nr, 0, TOWER.z + Math.cos(na) * nr]; this.settle();
        const was = this.speed; this.speed += (Math.abs(v) - this.speed) * Math.min(1, dt * 4); void was; if (this.speed > 1 && Math.floor(this.t / 0.72) > Math.floor((this.t - dt) / 0.72)) out.push('step');
        if (this.wait <= 0 && foe.alive) this.choose(dist, fr, aim, out); break;
      }
      case 'slam': {
        const w = WARDEN.slam, tell = w.tell; if (this.t < tell - 0.2) { face(2.6 * quick); this.reach = clamp(dist, 2.7, 6.2); }
        if (!this.struck && this.t >= tell + w.drop) { this.struck = true; const h = this.hand(this.arm); if (Math.hypot(h[0] - foe.pos[0], h[2] - foe.pos[2]) < w.r && foe.pos[1] - this.pos[1] < 2.2) blows.push({ kind: 'slam', damage: w.damage, from: h, parry: true, solid: true }); if (this.state === 'slam') { this.waves.push({ x: h[0], z: h[2], r: 0.1, hit: blows.some((b) => b.kind === 'slam') }); out.push('slam'); this.to('stuck'); } } break;
      }
      case 'stuck': if (this.t > WARDEN.slam.stuck / quick + (this.again > 0 ? -0.55 : 0)) { if (this.again > 0) { this.again--; this.arm = this.arm > 0 ? -1 : 1; this.to('slam'); this.t = 0.3; out.push('warn'); } else { this.to('walk'); this.wait = this.rng.range(0.5, 1.1); } } break;
      case 'sweep': {
        const w = WARDEN.sweep; if (this.t < w.tell - 0.15) face(2.2 * quick); const on = this.t >= w.tell && this.t < w.tell + w.time; if (on && this.t - dt < w.tell) out.push('whoosh');
        if (on && !this.struck && foe.pos[1] - this.pos[1] < 3.4) { const h = this.hand(this.arm), u = h[0] - this.pos[0], q = h[2] - this.pos[2], k = clamp((dx * u + dz * q) / (u * u + q * q || 1), 0.15, 1.08), d = Math.hypot(dx - u * k, dz - q * k); if (d < 0.85 && dist > 1) { this.struck = true; const y = this.pos[1] + w.high; if (foe.pos[1] > y + 0.2) out.push('over'); else if (foe.crouched > 0.5) out.push('under'); else blows.push({ kind: 'sweep', damage: w.damage, from: h, parry: true, solid: true }); } }
        if (this.t > w.tell + w.time + w.rest / quick) { this.to('walk'); this.wait = this.rng.range(0.4, 1); } break;
      }
      case 'rings': {
        const w = WARDEN.rings, tell = w.tell / (0.9 + this.phase * 0.12); face(0.8);
        if (!this.struck && this.t >= tell) { this.struck = true; out.push('burst'); const b = BANDS.findIndex(([p, q]) => fr >= p && fr < q); if (this.lit.includes(b) && foe.pos[1] - crownTop(fr) < 1.3) blows.push({ kind: 'burst', damage: w.damage, from: [foe.pos[0], crownTop(fr), foe.pos[2]], parry: false, solid: false }); }
        if (this.t > tell + w.burst) { this.lit = []; if (this.again > 0) { this.again--; this.to('rings'); this.t = 0.45; this.pick(fr); out.push('count'); } else if (this.t > tell + w.burst + w.rest) { this.to('walk'); this.wait = 0.4; this.ringAt = 13 - this.phase * 2; } } break;
      }
      case 'roll': {
        const w = WARDEN.roll; if (this.t < w.tell) { face(2.4); this.spin = 0; const r = clamp(fr, NEAR, FAR), a = Math.atan2(this.pos[0] - TOWER.x, this.pos[2] - TOWER.z), q = Math.hypot(this.pos[0] - TOWER.x, this.pos[2] - TOWER.z), nr = q + clamp(r - q, -3.2 * dt, 3.2 * dt); if (this.t < w.tell - 0.95) this.pos = [TOWER.x + Math.sin(a) * nr, 0, TOWER.z + Math.cos(a) * nr]; this.settle(); this.from = a; this.dir = Math.sign(turn(a, Math.atan2(foe.pos[0] - TOWER.x, foe.pos[2] - TOWER.z))) || 1; this.arc = 0; break; }
        if (this.t - dt < w.tell) out.push('roll'); const r = Math.hypot(this.pos[0] - TOWER.x, this.pos[2] - TOWER.z), v = w.speed * (1 + this.phase * 0.08) * Math.min(1, (this.t - w.tell) / 0.35 + 0.2); this.arc += (v * dt) / r; this.spin += (v * dt) / 1.75; const a = this.from + this.dir * this.arc; this.pos = [TOWER.x + Math.sin(a) * r, 0, TOWER.z + Math.cos(a) * r]; this.settle(); this.yaw = a + (this.dir * Math.PI) / 2; this.speed = v;
        if (!this.struck && Math.hypot(foe.pos[0] - this.pos[0], foe.pos[2] - this.pos[2]) < 2.7 && foe.pos[1] - this.pos[1] < 3) { this.struck = true; blows.push({ kind: 'roll', damage: w.damage, from: [this.pos[0], this.pos[1] + 1.6, this.pos[2]], parry: false, solid: true }); }
        if (this.arc > TAU * 0.86) { this.rollAt = 12; this.to('broken'); out.push('dizzy'); } break;
      }
      case 'broken': if (this.t > WARDEN.broken) { this.to('walk'); this.wait = 0.5; } break;
      case 'kneel': break;
      case 'finish': { const n = Math.floor(this.t / 1.25); if (n > this.tally && n <= 5) { this.tally = n; this.lit = [n - 1]; out.push('number'); } if (this.t > 8.6) { this.lit = []; this.soothe(); out.push('peace'); } break; }
    }
    for (const w of this.waves) { w.r += WARDEN.wave.speed * dt; const d = Math.hypot(foe.pos[0] - w.x, foe.pos[2] - w.z); if (!w.hit && Math.abs(d - w.r) < WARDEN.wave.wide) { if (low) { w.hit = true; blows.push({ kind: 'wave', damage: WARDEN.wave.damage, from: [w.x, this.pos[1] + 0.3, w.z], parry: false, solid: true }); } } }
    this.waves = this.waves.filter((w) => w.r < WARDEN.wave.max);
    return out;
  }
  private pick(fr: number): void { const here = Math.max(0, BANDS.findIndex(([p, q]) => fr >= p && fr < q)), others = BANDS.map((_, i) => i).filter((i) => i !== here), safe = others.filter((i) => Math.abs(i - here) === 1), keep = safe[this.rng.int(0, safe.length - 1)]!; this.lit = [here, ...others.filter((i) => i !== keep && this.rng.next() < 0.45 + this.phase * 0.2)]; }
  private choose(dist: number, fr: number, aim: number, out: string[]): void {
    if (Math.abs(turn(this.yaw, aim)) > 1.1 && dist < 7) return;
    const go = (s: WardenState, word = 'warn'): void => { this.last = s; this.to(s); this.arm = this.rng.next() < 0.5 ? -1 : 1; this.again = 0; out.push(word); };
    if (this.phase >= 1 && this.ringAt <= 0) { go('rings', 'count'); this.again = this.phase; this.pick(fr); return; }
    if (this.phase >= 1 && this.rollAt <= 0 && (dist > 6 || this.rng.next() < 0.35)) { go('roll', 'curl'); return; }
    if (dist < 5.6 && (this.last !== 'sweep' || this.rng.next() < 0.3)) { go('sweep'); return; }
    if (dist < 7.4) { go('slam'); this.again = this.phase === 2 ? 1 : this.phase === 1 && this.rng.next() < 0.45 ? 1 : 0; return; }
    this.wait = 0.2;
  }
}
