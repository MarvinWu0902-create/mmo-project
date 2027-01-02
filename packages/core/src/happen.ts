import { soilAt } from './roam.ts';
import { Rng } from './rng.ts';
import type { Pack, Prowl } from './prowl.ts';
import type { Doing, Resident, Town } from './town.ts';
import { clamp, turn, type V3 } from './vec.ts';
import { isDeep } from './deep.ts';
import { mouthAt } from './hollow.ts';
import { beyond, field, GATES, outward, trail, WATER, wild } from './wild.ts';

/** 路上會遇到的事。沒有標記、沒有任務清單；走過去就能插手，不管它也會有後續。 */
export type Affair = 'siege' | 'stuck' | 'thief' | 'race' | 'lost' | 'calf' | 'letter';
export const AFFAIRS: Affair[] = ['siege', 'stuck', 'thief', 'race', 'lost', 'calf', 'letter'];
/** wait 等人來、busy 正在進行、choice 等你決定、won 幫到了、kept 你把東西留下、missed 沒趕上。 */
export type Stage = 'wait' | 'busy' | 'choice' | 'won' | 'kept' | 'missed';
export interface Body { x: number; y: number; z: number; yaw: number; v: number; t: number }
export interface Happening {
  kind: Affair; x: number; z: number; yaw: number; who: Resident | null; stage: Stage; t: number; seed: number;
  /** 出力的次數。 */ work: number; /** 要去的地方。 */ goal: [number, number] | null; goalName: string;
  /** 滾甲獸或幼獸。 */ body: Body | null; pack: Pack | null; /** 玩家注意到了。 */ met: boolean;
}
export type Cue = 'call' | 'near' | 'step' | 'won' | 'kept' | 'missed' | 'word' | 'go' | 'caught';
export interface HappenEvent { cue: Cue; h: Happening }

const JOBS: Partial<Record<Affair, string[]>> = { siege: ['carrier', 'gardener', 'mason'], stuck: ['carrier', 'mason'], thief: ['carrier', 'gardener', 'climber'], race: ['climber'], lost: ['child'], calf: ['gardener', 'climber'] };
/** 這些距離內看得到彼此嗎？只看地形。 */
export function clear(a: V3, b: V3): boolean { const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 4); for (let i = 1; i < n; i++) { const k = i / n; if (wild(a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k) > a[1] + (b[1] - a[1]) * k) return false; } return true; }
const flat = (x: number, z: number, r = 2.2): boolean => { const h = wild(x, z); return h > WATER + 0.2 && beyond(x, z) > 9 && !mouthAt(x, z, 4) && field(x, h + r, z) > r * 0.72 && [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => Math.abs(wild(x + a!, z + b!) - h) < 0.9); };
/** 從 a 到 b 走得過去。 */
const level = (ax: number, az: number, bx: number, bz: number): boolean => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2); let y = wild(ax, az); for (let i = 1; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, h = wild(x, z); if (h < WATER - 0.1 || Math.abs(h - y) > 1.7 || field(x, h + 0.9, z) < 0.5 || beyond(x, z) < 4) return false; y = h; } return true; };

export class Happen {
  now: Happening | null = null;
  /** 距離下一件事還有多久。 */
  next = 30;
  said: HappenEvent[] = [];
  /** 對你放下戒心的風鬃，到第幾天為止。 */
  trust = 0;
  private bag: Affair[] = []; private readonly rng: Rng; private count = 0; private miles = 0; private last: [number, number] = [0, 0];
  constructor(private readonly town: Town, private readonly prowl: Prowl, private readonly jobOf: (id: string) => string = () => '', seed = 77) { this.rng = new Rng(seed); }
  private say(cue: Cue): void { if (this.now) this.said.push({ cue, h: this.now }); }
  private draw(): Affair { if (!this.bag.length) { this.bag = [...AFFAIRS]; for (let i = this.bag.length - 1; i > 0; i--) { const j = this.rng.int(0, i); [this.bag[i], this.bag[j]] = [this.bag[j]!, this.bag[i]!]; } } return this.bag.pop()!; }

  step(dt: number): void {
    const t = this.town, p = t.player, h = this.now;
    if (!h) {
      if (!t.outside || isDeep(p.pos[0])) return;
      // 站著看風景不算數；有在走，路上才會有事
      const d = Math.hypot(p.pos[0] - this.last[0], p.pos[2] - this.last[1]); if (d > 1) { this.miles += Math.min(d, 20); this.last = [p.pos[0], p.pos[2]]; }
      if (beyond(p.pos[0], p.pos[2]) < 14 || p.mode === 'glide' || this.prowl.calm < 8) return;
      this.next -= dt; if (this.next > 0 || this.miles < 60) return;
      this.next = 6; if (this.start(this.draw())) { this.miles = 0; }
      return;
    }
    h.t += dt;
    let near = Math.hypot(h.x - p.pos[0], h.z - p.pos[2]);
    if (!h.met && near < 42) { h.met = true; this.say('call'); }
    this.run(h, dt, near); near = Math.hypot(h.x - p.pos[0], h.z - p.pos[2]);
    if ((h.stage === 'won' || h.stage === 'kept' || h.stage === 'missed') && (h.t > 14 || near > 70)) this.close();
    else if (h.stage === 'wait' && h.t > 110 && near > 55) { if (h.met) this.end('missed'); else this.close(); }   // 世界不等人
    else if (near > 190 && h.kind !== 'lost') { if (h.met && h.stage !== 'won') this.end('missed'); else this.close(); }
  }
  /** 直接開始某一件事；回傳有沒有找到地方。 */
  start(kind: Affair, at?: [number, number]): boolean {
    const t = this.town, p = t.player.pos, a0 = this.prowl.sight; if (this.now) this.close();
    for (let i = 0; i < 60; i++) {
      const a = a0 + this.rng.range(-1, 1) * (0.5 + i * 0.045), d = this.rng.range(58, 105), x = at?.[0] ?? p[0] + Math.sin(a) * d, z = at?.[1] ?? p[2] + Math.cos(a) * d;
      if (!flat(x, z) || (!at && i < 40 && (trail(x, z) > (kind === 'stuck' ? 4 : 26) || (d < 90 && clear([p[0], p[1] + 1.6, p[2]], [x, wild(x, z) + 1.2, z]))))) { if (at) return false; continue; }
      if (soilAt(x, wild(x, z), z) === 'water') continue;
      const jobs = JOBS[kind]; let who: Resident | null = null;
      if (jobs) {
        const free = t.residents.filter((r) => jobs.includes(this.jobOf(r.id)) && !r.cast && Math.hypot(r.pos[0] - p[0], r.pos[2] - p[2]) > 60); if (!free.length) return false;
        who = free[this.rng.int(0, free.length - 1)]!;
      }
      const h: Happening = { kind, x, z, yaw: this.rng.range(0, Math.PI * 2), who, stage: 'wait', t: 0, seed: this.count++, work: 0, goal: null, goalName: '', body: null, pack: null, met: false };
      if (kind === 'race') { const g = this.course(x, z); if (!g) continue; h.goal = g; }
      if (kind === 'lost') { const camps = this.havens().sort((m, n) => Math.hypot(m.x - x, m.z - z) - Math.hypot(n.x - x, n.z - z)), c = camps.find((q) => Math.hypot(q.x - x, q.z - z) > 45) ?? camps[0]!; h.goal = [c.x, c.z]; h.goalName = c.name; }
      if (kind === 'thief') h.body = { x: x + 7, y: wild(x + 7, z), z, yaw: 0, v: 0, t: 0 };
      if (kind === 'calf') h.body = { x, y: wild(x, z), z, yaw: h.yaw, v: 0, t: 0 };
      if (kind === 'siege') h.pack = this.prowl.ambush(x, z);
      if (who) { const off = kind === 'stuck' ? 1.9 : kind === 'calf' ? 3.2 : 0, w: [number, number] = [x + Math.sin(h.yaw) * off, z + Math.cos(h.yaw) * off]; who.borrow(w, { siege: 'cover', stuck: 'load', thief: 'argue', race: 'stretch', lost: 'crouch', calf: 'look', letter: 'idle' }[kind] as Doing, [x, z]); }
      this.now = h; return true;
    }
    return false;
  }
  /** 可以安心的地方：營地與城門。 */
  havens(): { x: number; z: number; name: string }[] { return [...(this.town.havens ?? []), ...GATES.map((g) => ({ x: g.x + g.out[0] * 7, z: g.z + g.out[1] * 7, name: g.name }))]; }
  private course(x: number, z: number): [number, number] | null { for (let i = 0; i < 24; i++) { const a = this.rng.range(0, Math.PI * 2), d = this.rng.range(75, 115), u = x + Math.sin(a) * d, w = z + Math.cos(a) * d; if (flat(u, w) && level(x, z, u, w)) return [u, w]; } return null; }

  private run(h: Happening, dt: number, near: number): void {
    const t = this.town, p = t.player.pos, w = h.who;
    if (h.stage !== 'wait' && h.stage !== 'busy') return;
    switch (h.kind) {
      case 'siege': {
        const k = h.pack!; if (k.mood === 'hunt' && h.stage === 'wait') { h.stage = 'busy'; if (w) w.cast!.act = 'cover'; this.say('near'); }
        if (!k.wolves.some((q) => q.alive) || k.mood === 'leave') { if (w) { w.cast!.act = 'chat'; w.cast!.face = [p[0], p[2]]; } this.end('won'); }
        else if (h.stage === 'wait' && h.met && h.t > 75) { if (w) { const a = Math.atan2(h.x - k.x, h.z - k.z); w.cast = { goal: [h.x + Math.sin(a) * 60, h.z + Math.cos(a) * 60], act: 'walk', face: null, pace: 4.6 }; } this.prowl.dismiss(k); this.end('missed'); }
        break;
      }
      case 'stuck': if (h.work >= 3) { this.end('won'); if (w) { w.cast!.act = 'chat'; w.cast!.face = [p[0], p[2]]; } } break;
      case 'thief': {
        const b = h.body!; if (h.stage === 'wait') { if (near < 22) { h.stage = 'busy'; this.say('go'); } break; }
        const dx = b.x - p[0], dz = b.z - p[2], d = Math.hypot(dx, dz) || 1; b.t += dt;
        // 一直往遠離你的方向滾，累了就慢下來
        const want = d > 30 ? 1.5 : Math.max(2.6, 7.2 - b.t * 0.13), a = Math.atan2(dx, dz) + Math.sin(b.t * 1.3) * 0.7; b.v += (want - b.v) * Math.min(1, dt * 2.5); b.yaw += clamp(turn(b.yaw, a), -3 * dt, 3 * dt); this.roll(b, dt);
        if (w) w.cast!.face = [b.x, b.z];
        if (d < 1.35 && Math.abs(b.y - p[1]) < 1.6) { b.v = 0; h.stage = 'choice'; this.say('caught'); }
        else if (b.t > 70 || d > 75) this.end('missed');
        break;
      }
      case 'race': {
        if (h.stage === 'wait' || !w) break; const [gx, gz] = h.goal!, mine = Math.hypot(p[0] - gx, p[2] - gz), his = Math.hypot(w.pos[0] - gx, w.pos[2] - gz);
        if (mine < 3.4) { w.cast!.pace = 3.2; this.end('won'); } else if (his < 1.6) { w.cast!.act = 'clap'; w.cast!.face = [p[0], p[2]]; this.end('missed'); }
        break;
      }
      case 'lost': {
        if (h.stage === 'wait' || !w) break; const d = Math.hypot(w.pos[0] - p[0], w.pos[2] - p[2]), [gx, gz] = h.goal!; h.x = w.pos[0]; h.z = w.pos[2];
        if (Math.hypot(w.pos[0] - gx, w.pos[2] - gz) < 11 || (Math.hypot(p[0] - gx, p[2] - gz) < 8 && d < 14)) { w.cast = { goal: [gx + 1.6, gz + 1.2], act: 'dance', face: [p[0], p[2]], pace: 3.4 }; this.end('won'); break; }
        const scared = this.prowl.foes > 0; w.cast!.act = scared ? 'cover' : 'idle'; w.cast!.pace = scared ? 0 : d > 7 ? 4.9 : d > 3.4 ? 3.0 : 1.9; w.cast!.goal = d > 2.1 ? [p[0] + ((w.pos[0] - p[0]) / d) * 1.8, p[2] + ((w.pos[2] - p[2]) / d) * 1.8] : [w.pos[0], w.pos[2]]; w.cast!.face = [p[0], p[2]];
        if (d > 46) { h.stage = 'wait'; w.cast!.goal = [w.pos[0], w.pos[2]]; w.cast!.act = 'crouch'; }
        if (Math.floor(h.t / 17) !== Math.floor((h.t - dt) / 17)) this.say('word');
        break;
      }
      case 'calf': if (h.work >= 3) { const b = h.body!; if (h.stage === 'wait') h.stage = 'busy'; b.t += dt; b.v = b.t < 1.2 ? 0 : 5.5; b.yaw += clamp(turn(b.yaw, Math.atan2(b.x - p[0], b.z - p[2])), -4 * dt, 4 * dt); this.roll(b, dt); if (b.t > 3.5) { this.trust = t.day + 1; this.end('won'); } } break;
      case 'letter': break;
    }
  }
  private roll(b: Body, dt: number): void {
    const x = b.x + Math.sin(b.yaw) * b.v * dt, z = b.z + Math.cos(b.yaw) * b.v * dt, h = wild(x, z);
    if (beyond(x, z) < 4 || h < WATER - 0.1 || (h - b.y) / Math.max(0.001, b.v * dt) > 1.1) { b.yaw += 2.4 * dt * 3; return; }
    b.x = x; b.z = z; const d = field(x, h + 0.5, z); if (d < 0.5) { const n = outward(x, h + 0.5, z); b.x += n[0] * (0.5 - d); b.z += n[2] * (0.5 - d); } b.y = Math.max(wild(b.x, b.z), WATER - 0.1);
  }
  /** 出一次力，或答應一件事。 */
  help(): void {
    const h = this.now; if (!h) return; const w = h.who;
    if (h.kind === 'stuck' || h.kind === 'calf') { h.work++; if (h.work < 3) this.say('step'); }
    else if (h.kind === 'race' && h.stage === 'wait' && w) { h.stage = 'busy'; h.t = 0; w.cast = { goal: h.goal!, act: 'clap', face: null, pace: 5.55 }; this.say('go'); }
    else if (h.kind === 'lost' && h.stage === 'wait' && w) { h.stage = 'busy'; this.say('go'); }
    else if (h.kind === 'letter') this.end('won');
  }
  /** 追回的包袱：還給他，或自己留著。 */
  settle(keep: boolean): void { const h = this.now; if (!h || h.stage !== 'choice') return; if (h.who) h.who.cast!.act = keep ? 'argue' : 'chat'; this.end(keep ? 'kept' : 'won'); }
  private end(s: 'won' | 'kept' | 'missed'): void { const h = this.now!; if (h.stage === 'won' || h.stage === 'kept' || h.stage === 'missed') return; h.stage = s; h.t = 0; if (h.kind === 'race') [h.x, h.z] = h.goal!; if (h.body && h.kind === 'calf') { h.x = h.body.x; h.z = h.body.z; } this.say(s); }
  /** 收場，讓人回去過自己的日子。 */
  close(): void { const h = this.now; if (!h) return; h.who?.release(this.town.nearNode); if (h.pack) this.prowl.disband(h.pack); this.now = null; this.next = this.rng.range(45, 95); }
}
