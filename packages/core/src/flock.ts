import { Rng } from './rng.ts';
import { beyond, landAt, noise, spanned, trail, WATER, wild, type Land } from './wild.ts';

/** 野外成群的動物：獸群怎麼站開，草叢裡的鳥什麼時候飛起來。 */

/** 一群裡每一隻站的位置（相對於群的中心），彼此至少隔 gap。 */
export function berths(n: number, gap: number, r: Rng): [number, number][] {
  const out: [number, number][] = [];
  for (let reach = gap * 0.9; out.length < n; reach += gap * 0.06) { const a = r.range(0, Math.PI * 2), d = reach * Math.sqrt(r.next()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (out.every(([u, v]) => Math.hypot(u - x, v - z) >= gap)) out.push([x, z]); }
  return out;
}
/** 靠得太近的就各讓半步。每一格畫面叫一次。 */
export function apart(list: { x: number; z: number }[], gap: number, dt: number): void {
  const k = Math.min(1, dt * 7);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i]!, b = list[j]!; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= gap) continue;
    if (d < 1e-4) { dx = Math.cos(i * 2.4 + j); dz = Math.sin(i * 2.4 + j); d = 1; }
    const s = ((gap - Math.min(d, gap)) * 0.5 * k) / d; a.x -= dx * s; a.z -= dz * s; b.x += dx * s; b.z += dz * s;
  }
}

/** finch 草雀、quail 地雉、egret 長腳鷺、swift 崖燕、dove 林鳩、daw 環鴉。 */
export type Bird = 'finch' | 'quail' | 'egret' | 'swift' | 'dove' | 'daw';
export interface Covey { key: number; kind: Bird; x: number; z: number; n: number; /** 你走到多近牠們才飛。 */ nerve: number; seed: number }
export const COVEY = 23;
/** 每一種幾隻、多膽小。 */
const KIND: Record<Bird, { n: [number, number]; nerve: [number, number] }> = { finch: { n: [4, 15], nerve: [5, 11] }, quail: { n: [1, 3], nerve: [2, 4.5] }, egret: { n: [1, 2], nerve: [13, 22] }, swift: { n: [3, 9], nerve: [7, 16] }, dove: { n: [2, 5], nerve: [5, 9] }, daw: { n: [1, 6], nerve: [9, 15] } };
const HOME: Partial<Record<Land, [Bird, number][]>> = { meadow: [['finch', 0.62], ['quail', 0.38]], forest: [['dove', 0.72], ['quail', 0.28]], marsh: [['egret', 0.6], ['finch', 0.4]], high: [['swift', 0.8], ['quail', 0.2]], ruin: [['daw', 0.85], ['finch', 0.15]], pith: [['daw', 0.6], ['swift', 0.4]], curl: [['finch', 0.5], ['daw', 0.5]], honey: [['quail', 0.6], ['dove', 0.4]] };
/** 一天裡多熱鬧：清晨最多，正午躲起來，傍晚又多，入夜幾乎都睡了。 */
export const stir = (hour: number): number => (hour < 4.5 || hour > 20.5 ? 0.03 : hour < 9 ? 1 : hour < 15 ? 0.5 : hour < 19 ? 0.85 : 0.3);
/** 這一格草叢此刻有沒有鳥。每隔一段時間牠們會換地方，所以同一條路每次走都不一樣。 */
export function covey(i: number, j: number, day: number, hour: number, rain = 0): Covey | null {
  const shift = Math.floor((hour + ((i * 7 + j * 13) % 5) * 0.5) / 2.6), r = new Rng(Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(day * 12 + shift, 83492791)); r.next();
  const roll = r.next(), x = (i + r.next()) * COVEY, z = (j + r.next()) * COVEY, tuft = 0.5 + 0.5 * noise(x / 15, z / 15);
  if (roll > 0.62 * stir(hour) * (1 - 0.7 * rain) * (0.35 + 1.1 * tuft)) return null;
  const y = wild(x, z); if (beyond(x, z) < 10 || y < WATER + 0.15 || trail(x, z) < 2.4 || spanned(x, z) || Math.abs(wild(x + 1, z) - y) + Math.abs(wild(x, z + 1) - y) > 1) return null;
  const menu = HOME[landAt(x, z)]; if (!menu) return null;
  let q = r.next(), kind = menu[0]![0]; for (const [b, k] of menu) { if (q < k) { kind = b; break; } q -= k; }
  const m = KIND[kind]; return { key: (i + 2048) * 4096 + j + 2048, kind, x, z, n: r.int(...m.n), nerve: r.range(...m.nerve), seed: r.int(1, 1e9) };
}
/** 記得哪些草叢剛被驚過，也讓旁邊的鳥有時跟著飛、有時不理會。 */
export class Coveys {
  private readonly empty = new Map<number, number>(); private readonly later: { at: number; c: Covey }[] = []; private t = 0; private wait = 0;
  /** loud 為 0 蹲著、1 走路、1.6 奔跑。回傳這一刻飛起來的。 */
  step(dt: number, x: number, z: number, loud: number, day: number, hour: number, rain = 0): Covey[] {
    this.t += dt; const out: Covey[] = [], now = day * 24 + hour;
    for (let k = this.later.length - 1; k >= 0; k--) if (this.later[k]!.at <= this.t) out.push(...this.later.splice(k, 1).map((q) => q.c));
    this.wait -= dt; if (loud <= 0 || this.wait > 0) return out; this.wait = 0.12;
    const ci = Math.floor(x / COVEY), cj = Math.floor(z / COVEY), around = (f: (c: Covey, d: number) => void) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const key = (ci + i + 2048) * 4096 + cj + j + 2048; if ((this.empty.get(key) ?? -1) > now) continue; const c = covey(ci + i, cj + j, day, hour, rain); if (c) f(c, Math.hypot(c.x - x, c.z - z)); } };
    const gone = (c: Covey) => { const r = new Rng(c.seed); this.empty.set(c.key, now + r.range(3, 9)); };
    around((c, d) => {
      if (d > c.nerve * loud) return; gone(c); out.push(c);
      around((o, e) => { const r = new Rng(o.seed ^ c.seed); if (o !== c && o.key !== c.key && e < 30 && r.next() < 0.3) { gone(o); this.later.push({ at: this.t + r.range(0.25, 1.6), c: o }); } });
    });
    if (this.empty.size > 400) for (const [k, v] of this.empty) if (v < now) this.empty.delete(k);
    return out;
  }
}
