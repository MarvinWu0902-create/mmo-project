import { clamp, type V3 } from './vec.ts';
import { wild, noise, TOWER, type Land, type Shape } from './wild.ts';

/** 塔腹：髓道塔中空的樹心。壁上長著六層樹架，每一層記得一片地；醒一層，中央的風就吹得更高，最後從斷掉的塔頂出去。 */
export const SPIRE = { x: 2300, z: 0, r: 34, floor: 12, top: 246, wind: 9 };
export const inSpire = (x: number): boolean => x > 2000 && x < 2800;
/** 怎麼喚醒一層：碰一下、長在對面、彈上去、追風籽、轉石柱、靜靜待著。 */
export type Trial = 'touch' | 'hang' | 'bounce' | 'seeds' | 'pillars' | 'hush';
export interface Tier { land: Land; trial: Trial; name: string; /** 樹架的方位、中心與頂面高度。 */ a: number; x: number; z: number; y: number; /** 這一層的心結。 */ heart: V3 }
const PLAN: [Land, Trial, string][] = [['meadow', 'touch', '草架'], ['forest', 'hang', '林架'], ['marsh', 'bounce', '水架'], ['high', 'seeds', '風架'], ['ruin', 'pillars', '石架'], ['pith', 'hush', '髓架']];
const SHELF = { r: 13.5, flat: 0.16, out: 23.5 };
const spot = (a: number, r: number, y: number): V3 => [SPIRE.x + Math.cos(a) * r, y, SPIRE.z + Math.sin(a) * r];
export const TIERS: Tier[] = PLAN.map(([land, trial, name], n) => {
  const a = 3.7 + n * 2.4, y = SPIRE.floor + 28 + n * 33, [x, , z] = spot(a, SHELF.out, 0);
  const heart = trial === 'hang' ? spot(a + Math.PI, 27, y - 5) : trial === 'bounce' ? spot(a + 0.2, 29, y + 11.4) : spot(a, 29, y - 0.35);
  return { land, trial, name, a, x, z, y, heart };
});
/** 樹架上的本地座標：u 往右、w 往天井中央，心結在 w = -5.5。 */
export const turnOf = (t: Tier): number => Math.atan2(-Math.cos(t.a), -Math.sin(t.a));
export const onShelf = (t: Tier, u: number, w: number): [number, number] => { const c = Math.cos(turnOf(t)), s = Math.sin(turnOf(t)); return [t.x + c * u + s * w, t.z - s * u + c * w]; };
/** 樹架頂面在這個位置有多高。 */
export const shelfTop = (t: Tier, u: number, w: number): number => t.y - SHELF.r * SHELF.flat + Math.sqrt(Math.max(0, SHELF.r ** 2 - u * u - w * w)) * SHELF.flat;
/** 樹架上會擋路的東西：層、u、w、半徑、高。樹、石柱、斷柱、晶柱。 */
export const STANDS: [number, number, number, number, number][] = [[0, -5.2, -4.2, 0.34, 3], [1, -6, -5, 0.4, 5], [1, 6.2, -5, 0.45, 6], [1, -9, 0.5, 0.3, 4], [1, 8.4, 1.6, 0.34, 4.6], [1, -2.6, -8.2, 0.4, 5.4], [1, 4.6, 5, 0.24, 2.8], [3, -6.2, -3, 0.95, 5.4], [3, 6.6, -2.2, 0.8, 4], [3, -8, 3.4, 0.55, 2.2], [4, -7.4, -5, 0.6, 4.6], [4, 7.2, -5.4, 0.6, 3], [4, -9.4, 0.4, 0.6, 1.5], [4, 9.6, 0.2, 0.56, 5.2], [5, -6, -4, 0.7, 3.4], [5, 5.6, -5, 0.9, 4.6], [5, 8.4, 1, 0.5, 2.2], [5, -8.2, 2.2, 0.6, 2.6]];
/** 層與層之間可以歇腳的小樹架。 */
export const LEDGES: [number, number, number, number][] = TIERS.flatMap((t, n) => { const a0 = n ? TIERS[n - 1]!.a : 2.1, y0 = n ? TIERS[n - 1]!.y : SPIRE.floor; return [1, 2].map((k): [number, number, number, number] => { const a = a0 + ((t.a - a0) * k) / 3, [x, , z] = spot(a, 31.5, 0); return [x, y0 + ((t.y - y0) * k) / 3, z, 4.4]; }); });
/** 水架上會把人彈上去的睡蓮。 */
export const PAD: V3 = spot(TIERS[2]!.a + 0.16, 24.5, TIERS[2]!.y + 0.3);
/** 風架放出來的四顆風籽：沿著天井一路往下。 */
export const SEEDS: V3[] = [0, 1, 2, 3].map((k) => spot(TIERS[3]!.a + 1.1 + k * 1.05, 16.5 - k, TIERS[3]!.y - 2 - k * 4.5)), SEED_TIME = 34;
/** 石架的三根石柱，以及喚醒前的方向。 */
export const POSTS: V3[] = [-1, 0, 1].map((k) => spot(TIERS[4]!.a + k * 0.27, 22 - Math.abs(k) * 1.5, TIERS[4]!.y - 0.1));
const step = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** 樹心的半徑：木理扭著往上長，門的方向凹進去，頂端收成喉口。 */
export function hull(a: number, y: number): number {
  const r = SPIRE.r + 1.3 * Math.sin(a * 6 + y * 0.034) + 0.6 * Math.sin(a * 13 - y * 0.05) + 0.5 * noise(y / 9, Math.cos(a) * 3), d = Math.abs(Math.atan2(Math.cos(a), Math.sin(a)));
  const door = (1 - step(0.13, 0.2, d)) * (1 - step(SPIRE.floor + 7, SPIRE.floor + 10, y));
  return r + (3.6 - (r - SPIRE.r)) * door - 22 * step(SPIRE.top - 36, SPIRE.top - 4, y);
}
export function spireFloor(x: number, z: number): number { const u = x - SPIRE.x, v = z - SPIRE.z, rr = Math.hypot(u, v), flat = 1 - step(2.5, 6, Math.abs(u)) * 1, path = v > 6 ? flat : 0; return SPIRE.floor + (0.7 * noise(x / 9, z / 9) + 1.5 * step(20, 34, rr)) * (1 - path) - 1.6 * (1 - step(4, 8.5, rr)); }
/** 到樹心內壁的距離。 */
export function shaftGap(x: number, y: number, z: number): number { const u = x - SPIRE.x, v = z - SPIRE.z; return (hull(Math.atan2(v, u), y) - Math.hypot(u, v)) * 0.94; }
export const spireShapes = (): Shape[] => {
  const shelf = (x: number, top: number, z: number, r: number, flat: number, bounce = 0): Shape => ({ a: [x, top - r * flat, z], b: [x, top - r * flat, z], ra: r, rb: r, flat, kind: 'shelf', ...(bounce ? { bounce } : {}) });
  return [
    ...TIERS.map((t) => shelf(t.x, t.y, t.z, SHELF.r, SHELF.flat)), ...LEDGES.map(([x, y, z, r]) => shelf(x, y, z, r, 0.2)),
    shelf(...at(TIERS[1]!.heart, 0), 4.6, 0.24), shelf(...at(TIERS[2]!.heart, 0), 3, 0.25), shelf(PAD[0], PAD[1], PAD[2], 2.3, 0.14, 18.6),
    ...POSTS.map((p): Shape => ({ a: [p[0], p[1] - 1, p[2]], b: [p[0], p[1] + 2, p[2]], ra: 0.55, rb: 0.5, kind: 'post' })),
    ...STANDS.map(([n, u, w, r, h]): Shape => { const t = TIERS[n]!, [x, z] = onShelf(t, u, w), y = shelfTop(t, u, w); return { a: [x, y - 0.6, z], b: [x, y + h - r, z], ra: r, rb: r * 0.8, kind: 'post' }; }),
    // 橫在天井裡的兩條老根
    { a: spot(0.9, 36, 66), b: spot(3.3, 36, 86), ra: 2.1, rb: 1.5, kind: 'root' }, { a: spot(5.2, 36, 160), b: spot(2.5, 36, 138), ra: 1.9, rb: 1.3, kind: 'root' },
  ];
};
const at = (p: V3, k: number): [number, number, number] => [p[0], p[1] + k, p[2]];
/** 塔門外側的門檻，以及斷掉的塔頂。 */
export const DOOR = { x: 130, z: -427.7, half: 4.6 }, CROWN = { y: 431, r: 24, hole: 4.6 };
/** 門外的地面比塔底高多少。 */
const sill = (): number => wild(DOOR.x, DOOR.z) - spireFloor(SPIRE.x, SPIRE.z + 32);
/** 塔門與塔頂的喉口：回傳穿過去的移動量。 */
export function threshold(p: V3, up: number, open: boolean): V3 | null {
  if (inSpire(p[0])) {
    if (p[1] > SPIRE.top && up > 0) return [TOWER.x - SPIRE.x, CROWN.y + 3 - SPIRE.top, TOWER.z - SPIRE.z];
    return open && p[2] - SPIRE.z > 33.4 && Math.abs(p[0] - SPIRE.x) < 4.6 && p[1] < SPIRE.floor + 8 ? [DOOR.x - SPIRE.x, sill(), DOOR.z + 1.2 - (SPIRE.z + 33.4)] : null;
  }
  const u = p[0] - TOWER.x, v = p[2] - TOWER.z;
  if (Math.hypot(u, v) < CROWN.hole && p[1] > CROWN.y - 12 && p[1] < CROWN.y + 1.6 && up <= 0.1) return [SPIRE.x - TOWER.x, SPIRE.top - 8 - CROWN.y, SPIRE.z - TOWER.z];
  return open && Math.abs(p[0] - DOOR.x) < DOOR.half && p[2] < DOOR.z - 0.4 && p[2] > DOOR.z - 5 && p[1] < 84 ? [SPIRE.x - DOOR.x, -sill(), SPIRE.z + 32.4 - (DOOR.z - 0.4)] : null;
}
/** 關著的門推不動。 */
export const barred = (p: V3, open: boolean): boolean => !open && Math.abs(p[0] - DOOR.x) < DOOR.half + 2.4 && p[2] < DOOR.z + 0.5 && p[2] > DOOR.z - 4 && p[1] < 84;

export type Stir = { type: 'woke'; tier: Tier } | { type: 'seed'; i: number } | { type: 'scatter' } | { type: 'lost' } | { type: 'turn'; i: number } | { type: 'hush'; k: number };
/** 塔腹的進度。 */
export class Spire {
  readonly woken = new Set<Land>();
  /** 風籽：正在追的時候為剩下的秒數。 */
  left = 0; readonly got = [false, false, false, false];
  /** 三根石柱的方向，0 代表面向心結。 */
  readonly turns = [1, 2, 1]; /** 靜下來多久。 */ calm = 0;
  /** 中央的風吹到多高。 */
  get lift(): number { const n = TIERS.findIndex((t) => !this.woken.has(t.land)); return n < 0 ? SPIRE.top + 30 : TIERS[n]!.y + 9; }
  get whole(): boolean { return TIERS.every((t) => this.woken.has(t.land)); }
  private rouse(t: Tier): Stir[] { if (this.woken.has(t.land)) return []; this.woken.add(t.land); return [{ type: 'woke', tier: t }]; }
  /** 伸手去碰一層的心結。 */
  touch(t: Tier): Stir[] {
    if (this.woken.has(t.land)) return [];
    if (t.trial === 'touch' || t.trial === 'hang' || t.trial === 'bounce') return this.rouse(t);
    if (t.trial === 'seeds' && this.left <= 0) { this.left = SEED_TIME; this.got.fill(false); return [{ type: 'scatter' }]; }
    return [];
  }
  /** 轉一根石柱：旁邊那根也會跟著轉。 */
  turn(i: number): Stir[] {
    const t = TIERS[4]!; if (this.woken.has(t.land)) return [];
    for (const k of [i, (i + 1) % 3]) this.turns[k] = (this.turns[k]! + 1) % 4;
    return [{ type: 'turn', i }, ...(this.turns.every((v) => v === 0) ? this.rouse(t) : [])];
  }
  step(dt: number, pos: V3, still: number): Stir[] {
    const out: Stir[] = [];
    if (this.left > 0) {
      this.left -= dt;
      SEEDS.forEach((s, i) => { if (!this.got[i] && Math.hypot(s[0] - pos[0], s[1] - pos[1] - 0.9, s[2] - pos[2]) < 3.4) { this.got[i] = true; out.push({ type: 'seed', i }); } });
      if (this.got.every(Boolean)) { this.left = 0; out.push(...this.rouse(TIERS[3]!)); } else if (this.left <= 0) { this.left = 0; out.push({ type: 'lost' }); }
    }
    const t = TIERS[5]!, was = Math.floor(this.calm);
    this.calm = !this.woken.has(t.land) && still > 0.4 && Math.hypot(t.heart[0] - pos[0], t.heart[1] - pos[1], t.heart[2] - pos[2]) < 7.5 ? this.calm + dt : 0;
    if (Math.floor(this.calm) > was && this.calm < 7) out.push({ type: 'hush', k: Math.floor(this.calm) }); if (this.calm > 7) { this.calm = 0; out.push(...this.rouse(t)); }
    return out;
  }
}
/** 塔腹裡這個高度屬於哪一片地的記憶。 */
export const tierAt = (y: number): number => clamp(Math.floor((y - SPIRE.floor - 12) / 33), -1, 5);
/** 中央氣流在這裡的強度。 */
export function gale(x: number, y: number, z: number, lift: number): number { const d = Math.hypot(x - SPIRE.x, z - SPIRE.z), r = SPIRE.wind + 0.5; return d < r && y < lift ? Math.min(1, (r - d) / 2.2) * Math.min(1, (lift - y) / 6) * 1.25 : 0; }
