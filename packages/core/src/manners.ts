import type { Citizen } from './citizens.ts';
import type { Home, Room } from './city.ts';
import type { Resident, Town } from './town.ts';
import { clamp, turn } from './vec.ts';

/** 分寸：你對別人做了什麼，別人看在眼裡，會越來越在意，隔天也還記得。 */
export type Fuss = 'bump' | 'tail' | 'close' | 'rain' | 'share' | 'table' | 'eat' | 'intrude' | 'sword' | 'seat' | 'ward';
/** 誰對什麼事開口；level 1 是第一次，3 是太過分了。up 表示人在樓上，只聽得到聲音。 */
export interface Word { who: string; kind: Fuss; level: 1 | 2 | 3; up?: boolean }
interface Mark { n: number; day: number; told?: boolean }
/** 敲一戶人家的門會怎樣：沒有人住、沒有人在、睡了、有人來應門。 */
export interface Answer { state: 'vacant' | 'out' | 'asleep' | 'up'; who: string | null; /** 今天敲第幾次。 */ times: number }
/** 惹人厭的事；其餘是好事或閒事。 */
const SORE: Fuss[] = ['intrude', 'table', 'bump', 'tail', 'close', 'eat'];
/** 這麼久沒離開，就再說一次。 */
const AGAIN: Partial<Record<Fuss, number>> = { table: 7, intrude: 11, tail: 12, close: 14 };
const KEEP = 400;

export class Manners {
  readonly said: Word[] = [];
  private readonly marks = new Map<string, Mark>(); private readonly gifts = new Map<string, Mark>(); private readonly doors = new Map<string, Mark>();
  private readonly cool = new Map<string, number>(); private readonly clock: Partial<Record<Fuss, number>> = {}; private tailing = ''; private near = ''; private fast = 0; private room = ''; private sat: string | null = null;
  constructor(private readonly town: Town, private readonly who: ReadonlyMap<string, Citizen>) {}

  private bump(m: Map<string, Mark>, k: string): number { const d = this.town.day, old = m.get(k), n = (old ? (old.day === d ? old.n : Math.floor(old.n / 2)) : 0) + 1; m.delete(k); m.set(k, { n, day: d }); if (m.size > KEEP) m.delete(m.keys().next().value!); return n; }
  /** 記一筆，讓這個人開口。同一天越多次越不客氣，隔天消一半的氣。 */
  tell(who: string, kind: Fuss, up = false): Word { const level = clamp(this.bump(this.marks, `${who}/${kind}`), 1, 3) as 1 | 2 | 3, w: Word = { who, kind, level, ...(up ? { up } : {}) }; this.said.push(w); return w; }
  level(who: string, kind: Fuss): number { const m = this.marks.get(`${who}/${kind}`); return m && m.day === this.town.day ? m.n : 0; }
  /** 今天把老闆惹到不想做你的生意。 */
  barred(who: string): boolean { return (['table', 'eat', 'intrude', 'bump'] as const).some((k) => this.level(who, k) >= 3); }
  /** 隔天見面時還會提起的事，只提一次。 */
  recall(who: string): Fuss | null { for (const k of SORE) { const m = this.marks.get(`${who}/${k}`); if (m && !m.told && m.day < this.town.day && this.town.day - m.day < 5) { m.told = true; return k; } } return null; }

  /** 送東西：這個人第幾次收到你的禮、同一樣收過幾次。 */
  give(who: string, good: string): { nth: number; same: number } { const plus = (k: string) => { const n = (this.gifts.get(k)?.n ?? 0) + 1; this.gifts.delete(k); this.gifts.set(k, { n, day: this.town.day }); if (this.gifts.size > KEEP) this.gifts.delete(this.gifts.keys().next().value!); return n; }; return { nth: plus(who), same: plus(`${who}/${good}`) }; }
  /** 收過什麼；隔天以後才提，只提一次。 */
  thanked(who: string): string | null { for (const [k, m] of this.gifts) if (k.startsWith(`${who}/`) && !m.told && m.day < this.town.day) { m.told = true; return k.split('/')[1]!; } return null; }

  /** 敲門。大人先應門，睡著的人要敲第二次。 */
  knock(home: Home): Answer {
    const t = this.town, live = [...this.who.values()].filter((c) => c.home === home), times = this.bump(this.doors, home.id), h = t.hour;
    if (!live.length) return { state: 'vacant', who: null, times };
    const inside = live.map((c) => ({ c, r: t.residents.find((r) => r.id === c.id)! })).filter(({ r, c }) => r.away && Math.hypot(r.pos[0] - t.ground.map.nodes[c.home.node]![0], r.pos[2] - t.ground.map.nodes[c.home.node]![1]) < 1.5).sort((a, b) => (a.c.job === 'child' ? 1 : 0) - (b.c.job === 'child' ? 1 : 0));
    const c = inside[0]?.c; if (!c) return { state: 'out', who: null, times };
    return { state: h >= c.bed || h < 5 ? 'asleep' : 'up', who: c.id, times };
  }

  /** 在城裡拔劍：附近的守衛先開口，沒有守衛就由路人開口。 */
  sword(): Word | null {
    const p = this.town.player.pos, l = this.town.residents.filter((r) => !r.away && r.act !== 'sleep' && Math.hypot(r.pos[0] - p[0], r.pos[2] - p[2]) < 15 && !this.town.walled(r.pos, p)).sort((a, b) => Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) - Math.hypot(b.pos[0] - p[0], b.pos[2] - p[2])), guard = (r: Resident) => r.id === 'azhen' || this.who.get(r.id)?.job === 'guard', r = l.find(guard) ?? l.find((q) => Math.hypot(q.pos[0] - p[0], q.pos[2] - p[2]) < 7);
    if (!r) return null; this.stop(r, 2.6); return this.tell(r.id, guard(r) ? 'ward' : 'sword');
  }
  /** 在店裡拿東西吃：老闆看到了。 */
  taste(room: Room): Word | null { const r = this.owner(room); return r && !r.away && this.town.roomAt(r.pos[0], r.pos[2], r.pos[1]) === room ? this.tell(r.id, 'eat') : null; }

  private owner(room: Room): Resident | undefined { const c = [...this.who.values()].find((q) => q.keeper === room.id); return this.town.residents.find((r) => r.id === (room.id === 'inn' ? 'heling' : c?.id)); }
  private stop(r: Resident, s: number): void { if (!r.cast && r.act !== 'sleep') r.asked = Math.max(r.asked, s); }
  /** 數到幾秒就開口；一直不停下來，過一陣子會再說。 */
  private after(k: Fuss, dt: number, on: boolean, first: number): boolean { const t = on ? (this.clock[k] ?? 0) + dt : Math.max(0, (this.clock[k] ?? 0) - dt * 3); this.clock[k] = t; if (t < first) return false; this.clock[k] = first - (AGAIN[k] ?? 1e9); return true; }

  step(dt: number): void {
    const t = this.town, p = t.player, [x, y, z] = p.pos, v = Math.hypot(p.vel[0], p.vel[2]); for (const [k, c] of this.cool) { if (c < dt) this.cool.delete(k); else this.cool.set(k, c - dt); }
    if (p.mode !== 'walk' || t.riding || Math.abs(x) > 900) { this.fast = 0; return; }
    const was = this.fast; this.fast = Math.max(v, this.fast - dt * 9);
    const room = t.room, close: { r: Resident; d: number }[] = [];
    for (const r of t.residents) { if (r.away || r.cast || Math.abs(r.pos[0] - x) > 4 || Math.abs(r.pos[2] - z) > 4 || Math.abs(r.pos[1] - y) > 1.2) continue; close.push({ r, d: Math.hypot(r.pos[0] - x, r.pos[2] - z) }); }
    close.sort((a, b) => a.d - b.d); const first = close[0];

    // 跑著撞上人
    if (first && first.d < 0.62 && was > 3.4 && p.seat === null && first.r.act !== 'sleep' && !this.cool.has(first.r.id)) {
      const { r } = first, dx = r.pos[0] - x, dz = r.pos[2] - z, l = Math.hypot(dx, dz) || 1, toward = (p.vel[0] * dx + p.vel[2] * dz) / l;
      if (toward > 0.2 || was > 4) { this.cool.set(r.id, 3.2); this.fast = 0; r.shove((dx / l) * 0.34, (dz / l) * 0.34); this.stop(r, 2.4); if (this.tell(r.id, 'bump').level === 3) this.warden(r); }
    }
    // 一直跟在別人背後
    const ahead = close.find(({ r, d }) => d < 3.4 && r.speed > 0.4 && Math.abs(turn(r.yaw, Math.atan2(x - r.pos[0], z - r.pos[2]))) > 1.7)?.r;
    if (ahead && ahead.id !== this.tailing) { this.tailing = ahead.id; this.clock.tail = 0; }
    if (this.after('tail', dt, !!ahead && v > 0.3, 9) && ahead) { this.stop(ahead, 2.8); if (this.tell(ahead.id, 'tail').level === 3) this.warden(ahead); }
    // 貼著臉站著不說話
    const face = first && first.d < 0.95 && first.r.speed < 0.2 && first.r.asked <= 0 && first.r.act !== 'sleep' && first.r.act !== 'nap' && !first.r.mate && v < 0.3 && p.seat === null ? first.r : null;
    if (face && face.id !== this.near) { this.near = face.id; this.clock.close = 0; }
    if (this.after('close', dt, !!face, 10) && face) { this.stop(face, 2); this.tell(face.id, 'close'); }
    // 雨裡走在一起
    const wet = t.rain > 0.4 && !room ? close.find(({ r, d }) => d < 2.4 && !this.cool.has(`${r.id}/rain`) && r.act !== 'nap' && r.act !== 'doze')?.r : undefined;
    if (this.after('rain', dt, !!wet, 5) && wet) { this.clock.rain = 0; this.cool.set(`${wet.id}/rain`, 400); this.tell(wet.id, wet.brolly ? 'share' : 'rain'); }

    if ((room?.id ?? '') !== this.room) { this.room = room?.id ?? ''; this.clock.table = this.clock.intrude = 0; }
    // 站到桌子上
    const floor = room ? (room.id === 'inn' ? 0.34 : room.y0 + 0.08) : 0, high = !!room && p.ground && p.seat === null && y - floor > 0.32 && y - floor < 1.6 && !(room.id === 'inn' && x > 3.7);
    if (this.after('table', dt, high, 2.4) && room) { const own = this.owner(room), r = own && !own.away && t.roomAt(own.pos[0], own.pos[2], own.pos[1]) === room ? own : close.find((q) => q.r.act !== 'sleep' && q.r.act !== 'nap')?.r; if (r) { this.stop(r, 2.6); this.tell(r.id, 'table'); } }
    // 半夜闖進別人家
    if (room && room.id !== 'inn') {
      const late = t.hour >= 21 || t.hour < 4.6, live = late ? t.residents.filter((r) => { const c = this.who.get(r.id); return c?.home.room === room.id && (r.away || r.act === 'sleep' || r.act === 'look'); }) : [], up = live.length > 0 && !t.residents.some((r) => r.act === 'tend' && this.who.get(r.id)?.keeper === room.id);
      if (this.after('intrude', dt, up, 3.2)) {
        const r = live.sort((a, b) => (this.who.get(a.id)!.job === 'child' ? 1 : 0) - (this.who.get(b.id)!.job === 'child' ? 1 : 0))[0]!, w = this.tell(r.id, 'intrude', r.away);
        // 第二次開口，人就下來了
        if (w.level > 1) { const n = `t${room.id}`, [a, b] = t.ground.map.nodes[n]!; r.wake(n, [a, b], 14); delete w.up; }
      }
    } else this.clock.intrude = 0;
    // 有人的位子
    const seat = p.seat === null ? null : t.seats[p.seat]!.id; if (seat !== this.sat) { this.sat = seat; this.clock.seat = 0; }
    if (seat === 'seat11' && this.after('seat', dt, true, 1.8)) { const h = t.residents.find((r) => r.id === 'heling'); if (h && Math.hypot(h.pos[0] - x, h.pos[2] - z) < 9) { this.stop(h, 2.4); this.tell('heling', 'seat'); } }
  }
  /** 事情鬧大了，附近的守衛會過問。 */
  private warden(r: Resident): void { const g = this.town.residents.find((q) => q !== r && !q.away && !q.cast && (q.id === 'azhen' || this.who.get(q.id)?.job === 'guard') && Math.hypot(q.pos[0] - r.pos[0], q.pos[2] - r.pos[2]) < 22); if (g) { this.stop(g, 3.5); this.tell(g.id, 'ward'); } }

  save(): { marks: [string, Mark][]; gifts: [string, Mark][] } { return { marks: [...this.marks], gifts: [...this.gifts] }; }
  load(raw: unknown): void {
    const s = raw as { marks?: unknown; gifts?: unknown } | null; if (!s || typeof s !== 'object') return;
    for (const [m, l] of [[this.marks, s.marks], [this.gifts, s.gifts]] as const) if (Array.isArray(l)) for (const q of l.slice(-KEEP) as unknown[]) { if (!Array.isArray(q) || typeof q[0] !== 'string') continue; const k = q[1] as Partial<Mark> | null; if (k && Number.isInteger(k.n) && k.n! > 0 && Number.isInteger(k.day)) m.set(q[0], { n: Math.min(99, k.n!), day: k.day!, ...(k.told ? { told: true } : {}) }); }
  }
}
