import { clamp, type V3 } from './vec.ts';
import { noise, wild, type Shape } from './wild.ts';

/** 昨日街：埋在舊環遺跡底下的一條街。敲一下舊鐘，就回到它還在的最後一天。 */
export const OLD = { x: 3200, z: 0, y: 12 };
export const inOld = (x: number): boolean => x > 2800;
/** 現在是哪一個時間：0 為埋在地下的現在，1 為那一天。 */
export const ERA: { now: 0 | 1 } = { now: 0 };
export interface Room3 { a: [number, number]; b: [number, number]; r: number; h: number; /** 只有在這個時間才通。 */ era?: 0 | 1 }
/** 街道的空間。門廊、廣場、斜街、井邊、信巷、觀天樓；兩段連通的路各自只在一個時間開著。 */
export const ROOMS3: Room3[] = [
  { a: [0, 68], b: [0, 46], r: 3.6, h: 15.5 }, { a: [0, 24], b: [0, 24], r: 20, h: 20 }, { a: [-10, 9], b: [-20, -7], r: 3.3, h: 8, era: 1 },
  { a: [-21, -9], b: [-36, -22], r: 9, h: 15 }, { a: [-36, -22], b: [-31, -38], r: 9, h: 15 }, { a: [-30, -54], b: [-30, -54], r: 18, h: 24 }, { a: [-14, -58], b: [3, -61], r: 3.3, h: 8, era: 0 },
  { a: [8, -62], b: [32, -72], r: 7.5, h: 14 }, { a: [50, -76], b: [50, -76], r: 14, h: 46 },
];
const PLAZA = ROOMS3[1]!.a, SQUARE3 = ROOMS3[5]!.a, TOWER3 = ROOMS3[8]!.a;
const mix = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const span = (q: Room3, u: number, v: number): number => { const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], t = clamp(((u - q.a[0]) * dx + (v - q.a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(u - q.a[0] - dx * t, v - q.a[1] - dz * t); };
export function oldFloor(x: number, z: number): number { const u = x - OLD.x, v = z - OLD.z; return OLD.y + 6.5 * clamp((v - 46) / 15, 0, 1) - 1.3 * (1 - mix(17, 23, Math.hypot(u - SQUARE3[0], v - SQUARE3[1]))); }
/** 到街道邊界的距離，正為裡面。現在是坑坑疤疤的洞壁，那一天是看不見的盡頭。 */
export function oldGap(x: number, y: number, z: number, era: 0 | 1 = ERA.now): number {
  const u = x - OLD.x, v = z - OLD.z, rough = era ? 0 : 0.9 * noise(u / 5 + y / 7, v / 5 - y / 9); let best = -99;
  for (const q of ROOMS3) { if (q.era !== undefined && q.era !== era) continue; const d = span(q, u, v), k = Math.min(q.r - d, OLD.y + q.h * (1 - 0.3 * Math.min(1, d / q.r) ** 2) - y); if (k > best) best = k; }
  return (best + rough) * 0.85;
}

export interface House3 { u: number; v: number; /** 正面朝向。 */ ry: number; w: number; h: number; d: number; /** 剩下多少還站著。 */ left: number; kind: 'bakery' | 'inn' | 'pottery' | 'books' | 'bath' | 'shrine' | 'tailor' | 'guard' | 'home' | 'clock' }
const around = (c: [number, number], deg: number, r: number): [number, number] => [c[0] + Math.sin((deg * Math.PI) / 180) * r, c[1] + Math.cos((deg * Math.PI) / 180) * r];
const beside = (k: number, t: number, s: 1 | -1, off: number): [number, number, number] => { const q = ROOMS3[k]!, dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], l = Math.hypot(dx, dz), u = q.a[0] + dx * t, v = q.a[1] + dz * t; return [u + (s * -dz * off) / l, v + (s * dx * off) / l, Math.atan2(s * dz, s * -dx)]; };
const ring = (c: [number, number], deg: number, r: number, w: number, h: number, left: number, kind: House3['kind'], d = 7): House3 => { const [u, v] = around(c, deg, r); return { u, v, ry: Math.atan2(c[0] - u, c[1] - v), w, h, d, left, kind }; };
const row = (k: number, t: number, s: 1 | -1, off: number, w: number, h: number, left: number, kind: House3['kind'], d = 7): House3 => { const [u, v, ry] = beside(k, t, s, off); return { u, v, ry, w, h, d, left, kind }; };
export const HOUSES3: House3[] = [
  ring(PLAZA, 42, 20.5, 8.6, 9, 0.75, 'inn'), ring(PLAZA, 78, 20.5, 9, 6.4, 1, 'bakery'), ring(PLAZA, 114, 20.5, 7.4, 10.5, 0.5, 'clock'), ring(PLAZA, 150, 20.8, 9, 7.6, 0.85, 'pottery'), ring(PLAZA, 182, 20.8, 6.4, 8.4, 0.35, 'home'), ring(PLAZA, -106, 20.5, 9.4, 7.2, 0.9, 'bath'), ring(PLAZA, -70, 20.5, 6.6, 9.6, 0.6, 'books'), ring(PLAZA, -38, 20.5, 8, 7.4, 1, 'home'),
  row(3, 0.34, 1, 10.4, 7, 8, 0.8, 'tailor'), row(3, 0.9, 1, 10.6, 6.4, 9.4, 0.45, 'home'), row(3, 0.5, -1, 10.4, 7.4, 7, 1, 'pottery'), row(4, 0.5, 1, 10.4, 7, 8.6, 0.7, 'books'), row(4, 0.62, -1, 10.5, 7.2, 6.8, 0.55, 'home'),
  ring(SQUARE3, 42, 18.8, 8.4, 8.4, 0.8, 'inn'), ring(SQUARE3, 74, 19.4, 5.8, 7, 1, 'guard', 6), ring(SQUARE3, 140, 18.8, 9.4, 9.6, 0.4, 'home'), ring(SQUARE3, 180, 18.6, 10, 12, 0.9, 'shrine', 8), ring(SQUARE3, -138, 18.8, 8, 7.4, 1, 'bath'), ring(SQUARE3, -98, 18.8, 8.4, 9, 0.6, 'tailor'), ring(SQUARE3, -56, 18.8, 8, 7.2, 0.9, 'home'),
  row(7, 0.24, 1, 8.8, 6.6, 7.4, 0.9, 'home', 6), row(7, 0.72, 1, 8.8, 6.4, 8.6, 0.55, 'books', 6), row(7, 0.46, -1, 8.8, 7.4, 7, 1, 'home', 6),
];
/** 三口舊鐘。 */
export const BELLS3: V3[] = ([[6.5, 15], [-23.5, -45.5], [44.5, -69]] as const).map(([u, v]) => { const x = OLD.x + u, z = OLD.z + v; return [x, oldFloor(x, z), z]; });
/** 觀天樓沿著牆往上的樓梯；現在只剩底下幾階。 */
export const STAIR3 = { n: 70, rise: 0.4, r: 11.7, from: -590, each: 11, left: 11 };
export const stairAt = (i: number): { u: number; v: number; y: number; a: number } => { const a = STAIR3.from + i * STAIR3.each, [u, v] = around(TOWER3, a, STAIR3.r); return { u, v, y: OLD.y + 0.3 + i * STAIR3.rise, a: (a * Math.PI) / 180 }; };
/** 樓頂的平台，正對著北邊的大窗。 */
export const DECK3 = { u: TOWER3[0], v: TOWER3[1] - 9.6, y: OLD.y + 28.3, hx: 7.4, hz: 3.4 };

/** 停住的片刻：那一天看得到人，現在看得到他們留下的東西。 */
export interface Pause3 { id: string; /** 人站的地方與朝向。 */ who: [number, number, number]; /** 留下的東西。 */ thing: [number, number, number] }
const face = (p: [number, number], to: [number, number]): [number, number, number] => [p[0], p[1], Math.atan2(to[0] - p[0], to[1] - p[1])];
const lane = (k: number, t: number, s: 1 | -1, off: number): [number, number] => { const [u, v] = beside(k, t, s, off); return [u, v]; };
export const MOMENTS: Pause3[] = [
  { id: 'baker', who: face(around(PLAZA, 72, 14.6), around(PLAZA, 88, 15.6)), thing: face(around(PLAZA, 88, 15.6), PLAZA) },
  { id: 'child', who: face(around(PLAZA, -30, 15.6), around(PLAZA, -30, 30)), thing: face(lane(4, 0.2, -1, 5.6), lane(4, 0.2, 1, 5)) },
  { id: 'lamp', who: face(lane(3, 0.68, -1, 4.6), lane(3, 0.74, -1, 5.8)), thing: face(lane(3, 0.76, -1, 5.9), lane(3, 0.7, 1, 5)) },
  { id: 'chess', who: face([-38.5, -49.5], [-36.9, -49.5]), thing: [-36.9, -49.5, 0] },
  { id: 'guard', who: face([-15.4, -54], SQUARE3), thing: face([-15.2, -62], SQUARE3) },
  { id: 'letter', who: face(lane(7, 0.5, 1, 3.6), lane(7, 0.5, 1, 9)), thing: face(lane(7, 0.5, 1, 4.9), lane(7, 0.5, -1, 5)) },
];
export const at3 = (u: number, v: number, up = 0): V3 => { const x = OLD.x + u, z = OLD.z + v; return [x, oldFloor(x, z) + up, z]; };
export const oldShapes = (): Shape[] => {
  const box = (u: number, y: number, v: number, hx: number, hy: number, hz: number, ry: number, kind: Shape['kind'], era?: 0 | 1): Shape => { const c: V3 = [OLD.x + u, y, OLD.z + v], r = Math.hypot(hx, hz); return { a: c, b: c, ra: r, rb: r, kind, box: [hx, hy, hz], ry, ...(era === undefined ? {} : { era }) }; };
  const post = (u: number, v: number, r: number, h: number, era?: 0 | 1): Shape => { const [x, y, z] = at3(u, v); return { a: [x, y - 0.5, z], b: [x, y + h - r, z], ra: r, rb: r, kind: 'post', ...(era === undefined ? {} : { era }) }; };
  return [
    ...HOUSES3.flatMap((q) => ([0, 1] as const).map((era) => { const h = era ? q.h : q.h * q.left, y = oldFloor(OLD.x + q.u, OLD.z + q.v); return box(q.u, y + h / 2 - 0.5, q.v, q.w / 2, h / 2 + 0.5, q.d / 2, q.ry, 'wall', era); })),
    ...BELLS3.map((p) => post(p[0] - OLD.x, p[2] - OLD.z, 0.3, 2.2)),
    // 廣場的噴泉、井邊的樹（現在是從天上刺下來的根）、觀天樓中央的鏡筒
    box(PLAZA[0], OLD.y + 0.35, PLAZA[1], 2.3, 0.4, 2.3, 0.4, 'wall'), post(...PLAZA, 0.7, 3.2), post(SQUARE3[0], SQUARE3[1], 0.75, 7, 1), { a: [OLD.x + SQUARE3[0] + 9, OLD.y + 26, OLD.z + SQUARE3[1] - 8], b: [OLD.x + SQUARE3[0] - 1, OLD.y - 3, OLD.z + SQUARE3[1] + 1], ra: 2.4, rb: 1.3, kind: 'root', era: 0 }, post(...TOWER3, 1.5, 3),
    ...Array.from({ length: STAIR3.n }, (_, i) => { const s = stairAt(i); return i < STAIR3.left ? box(s.u, s.y - 0.25, s.v, 1.5, 0.25, 1.75, s.a, 'wall') : box(s.u, s.y - 0.25, s.v, 1.5, 0.25, 1.75, s.a, 'wall', 1); }),
    box(DECK3.u, DECK3.y - 0.25, DECK3.v, DECK3.hx, 0.25, DECK3.hz, 0, 'wall', 1),
    // 舊的桌子、烤爐與藏人的木桶
    ...(['baker', 'child', 'chess', 'letter'] as const).map((id) => { const m = MOMENTS.find((q) => q.id === id)!, big = id === 'baker'; return post(m.thing[0], m.thing[1], big ? 0.95 : 0.5, big ? 1.9 : 1); }),
  ];
};

/** 地面上只露出一截的屋頂；從閣樓的窗子鑽進去。 */
export const HATCH = { x: -58, z: -304 };
export function burrow(p: V3): V3 | null {
  if (inOld(p[0])) return p[2] - OLD.z > 65.2 ? [HATCH.x - OLD.x, wild(HATCH.x, HATCH.z + 1.6) + 0.05 - p[1], HATCH.z + 1.6 - p[2]] : null;
  return Math.abs(p[0] - HATCH.x) < 1.5 && p[2] < HATCH.z && p[2] > HATCH.z - 1.6 && Math.abs(p[1] - wild(HATCH.x, HATCH.z)) < 2 ? [OLD.x - HATCH.x, oldFloor(OLD.x, OLD.z + 63.6) - p[1], OLD.z + 63.6 - p[2]] : null;
}
export const hatchShapes = (): Shape[] => { const y = wild(HATCH.x, HATCH.z); return [-1, 1].map((s): Shape => ({ a: [HATCH.x + s * 2.9, y + 0.8, HATCH.z - 3], b: [HATCH.x + s * 2.9, y + 0.8, HATCH.z - 3], ra: 3.3, rb: 3.3, box: [1.2, 1.8, 3], ry: 0, kind: 'wall' })).concat({ a: [HATCH.x, y + 3.3, HATCH.z - 3], b: [HATCH.x, y + 3.3, HATCH.z - 3], ra: 5, rb: 5, box: [3, 0.9, 3], ry: 0, kind: 'wall' }); };

export type Echo = { type: 'heard' | 'mended'; id: string } | { type: 'truth' } | { type: 'whole' };
/** 昨日街的進度：聽過誰、替誰做完了什麼、看過窗外沒有。 */
export class Yesterday {
  readonly heard = new Set<string>(); readonly mended = new Set<string>(); truth = false; private near = ''; private t = 0;
  get whole(): boolean { return this.mended.size === MOMENTS.length; }
  /** 敲鐘：換到另一個時間。 */
  ring(): 0 | 1 { ERA.now = ERA.now ? 0 : 1; this.t = 0; return ERA.now; }
  /** 對留下來的東西做點什麼。要先在那一天見過那個人，才知道該做什麼。 */
  mend(id: string): Echo[] { if (ERA.now || !this.heard.has(id) || this.mended.has(id)) return []; this.mended.add(id); return [{ type: 'mended', id }, ...(this.whole ? [{ type: 'whole' } as const] : [])]; }
  step(dt: number, p: V3): Echo[] {
    if (!inOld(p[0])) { ERA.now = 0; return []; } const out: Echo[] = [], u = p[0] - OLD.x, v = p[2] - OLD.z; if (!ERA.now) return out;
    const m = MOMENTS.find((q) => Math.hypot(q.who[0] - u, q.who[1] - v) < 4.2 && p[1] < OLD.y + 4); if ((m?.id ?? '') !== this.near) { this.near = m?.id ?? ''; this.t = 0; } else if (m) { this.t += dt; if (this.t > 0.5 && !this.heard.has(m.id)) { this.heard.add(m.id); out.push({ type: 'heard', id: m.id }); } }
    if (!this.truth && p[1] > DECK3.y - 0.6 && Math.abs(u - DECK3.u) < DECK3.hx && Math.abs(v - DECK3.v) < DECK3.hz + 1) { this.truth = true; out.push({ type: 'truth' }); }
    return out;
  }
}
