import type { V3 } from './vec.ts';
import { away, MARCH, topOf, WATER, wild, type Shape } from './wild.ts';

/** 馱山獸：背上長著一座小花園的巨獸，沿著固定的路繞著城南走，十幾分鐘一圈。可以爬、可以站在牠身上旅行。 */
const ROUTE = MARCH;
const LOOP: [number, number][] = (() => { const out: [number, number][] = [], n = ROUTE.length; for (let i = 0; i < n; i++) { const a = ROUTE[(i + n - 1) % n]!, b = ROUTE[i]!, c = ROUTE[(i + 1) % n]!, d = ROUTE[(i + 2) % n]!; for (let k = 0; k < 24; k++) { const t = k / 24, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); out.push([f(0), f(1)]); } } return out; })();
const MILES: number[] = (() => { const out = [0]; for (let i = 0; i < LOOP.length; i++) { const a = LOOP[i]!, b = LOOP[(i + 1) % LOOP.length]!; out.push(out[i]! + Math.hypot(b[0] - a[0], b[1] - a[1])); } return out; })();
export const LENGTH = MILES[MILES.length - 1]!;
/** 沿路走了 s 公尺時的位置與方向。 */
export function miles(s: number): { x: number; z: number; yaw: number } {
  const q = ((s % LENGTH) + LENGTH) % LENGTH; let lo = 0, hi = LOOP.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (MILES[m]! <= q) lo = m; else hi = m; }
  const at = (i: number): [number, number] => LOOP[((i % LOOP.length) + LOOP.length) % LOOP.length]!, t = (q - MILES[lo]!) / (MILES[lo + 1]! - MILES[lo]! || 1), a = at(lo), b = at(lo + 1), c = at(lo - 3), d = at(lo + 4), e = at(lo + 5), f = at(lo - 2);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(d[0] - c[0] + (e[0] - d[0] - f[0] + c[0]) * t, d[1] - c[1] + (e[1] - d[1] - f[1] + c[1]) * t) };
}
/** 身體各部位，在牠自己的座標裡：+z 是前方，y 從地面算起。 */
const HIPS: [number, number][] = [[5.2, 8.4], [5.8, 0], [5.2, -8.2]];
export const BODY: Shape[] = [
  { a: [0, 9.6, -7.5], b: [0, 10, 7.5], ra: 5.4, rb: 5.8, kind: 'root' },
  { a: [0, 12.6, 0], b: [0, 12.6, 0], ra: 11, rb: 11, flat: 0.36, kind: 'cap' },
  { a: [0, 10.6, 9], b: [0, 8.6, 17], ra: 3.4, rb: 2.2, kind: 'root' }, { a: [0, 8.4, 17.5], b: [0, 7.4, 21.5], ra: 2.6, rb: 1.9, kind: 'root' },
  { a: [0, 10.4, -10], b: [0, 6, -17], ra: 3.3, rb: 2.2, kind: 'root' }, { a: [0, 6, -17], b: [0, 2.2, -24], ra: 2.2, rb: 1.2, kind: 'root' }, { a: [0, 2.2, -24], b: [0, 0.3, -30], ra: 1.2, rb: 0.5, kind: 'root' },
];
export interface Titan { /** 走過的距離。 */ s: number; x: number; y: number; z: number; yaw: number; speed: number; /** 步伐。 */ phase: number; /** 停下來的剩餘時間。 */ rest: number; next: number; legs: Shape[] }
/** 第 k 條腿腳掌的位置：左右三對，三腳著地、三腳移動。 */
export function foot(t: Titan, k: number): { x: number; y: number; z: number; lift: number } {
  const side = k % 2 ? 1 : -1, [hx, hz] = HIPS[k >> 1]!, p = (t.phase + (((k >> 1) + (k % 2)) % 2) * 0.5) % 1, swing = p < 0.42, u = swing ? p / 0.42 : (p - 0.42) / 0.58, st = 3.1 * Math.min(1, t.speed * 1.2);
  return { x: side * (hx + 1.1), z: hz + (swing ? -st + 2 * st * (u * u * (3 - 2 * u)) : st - 2 * st * u), y: 0, lift: swing ? Math.sin(u * Math.PI) * 1.9 * Math.min(1, t.speed * 1.5) : 0 };
}
const floor = (x: number, z: number): number => Math.max(wild(x, z), WATER - 1.1);
export function newTitan(s = 60): Titan { const a = miles(s), t: Titan = { s, x: a.x, y: 0, z: a.z, yaw: a.yaw, speed: 1.15, phase: 0, rest: 0, next: 140, legs: [] }; settle(t, 1); return t; }
/** 身體高度跟著腳下的地，慢慢調整。 */
function settle(t: Titan, k: number): void { const c = Math.cos(t.yaw), s = Math.sin(t.yaw); let h = 0; for (const [x, z] of [[6, 8], [-6, 8], [6, -8], [-6, -8], [0, 0]] as const) h += floor(t.x + x * c + z * s, t.z - x * s + z * c); h /= 5; t.y += (h - t.y) * k; }
export function stepTitan(t: Titan, dt: number, calm: boolean): void {
  // 每隔一陣子停下來休息；有人站在頭前面會等他讓開
  if (t.rest > 0) t.rest -= dt; else if ((t.next -= dt) < 0) { t.rest = 24; t.next = 150 + ((t.s * 7.3) % 90); }
  const want = t.rest > 0 || calm ? 0 : 1.15; t.speed += (want - t.speed) * Math.min(1, dt * 0.5);
  t.s += t.speed * dt; t.phase = (t.phase + (t.speed * dt) / 10.6) % 1;
  const a = miles(t.s); t.x = a.x; t.z = a.z; t.yaw = a.yaw; settle(t, Math.min(1, dt * 0.6));
  t.legs = [0, 1, 2, 3, 4, 5].map((k): Shape => { const f = foot(t, k), side = k % 2 ? 1 : -1, [hx, hz] = HIPS[k >> 1]!, c = Math.cos(t.yaw), s = Math.sin(t.yaw), gy = floor(t.x + f.x * c + f.z * s, t.z - f.x * s + f.z * c) - t.y; return { a: [side * hx, 9.2, hz], b: [f.x, gy + 1.3 + f.lift, f.z], ra: 2.1, rb: 1.75, kind: 'root' }; });
}
/** 世界座標換成牠身上的座標。 */
export const toTitan = (t: Titan, x: number, y: number, z: number): V3 => { const c = Math.cos(t.yaw), s = Math.sin(t.yaw), dx = x - t.x, dz = z - t.z; return [c * dx - s * dz, y - t.y, s * dx + c * dz]; };
export const fromTitan = (t: Titan, p: V3): V3 => { const c = Math.cos(t.yaw), s = Math.sin(t.yaw); return [t.x + p[0] * c + p[2] * s, t.y + p[1], t.z - p[0] * s + p[2] * c]; };
export function titanField(t: Titan, x: number, y: number, z: number): number {
  if (Math.hypot(x - t.x, z - t.z) > 38) return 99;
  const p = toTitan(t, x, y, z); let d = 99; for (const s of BODY) d = Math.min(d, away(s, ...p)); for (const s of t.legs) d = Math.min(d, away(s, ...p)); return d;
}
/** 可以站的背面高度；沒有就回傳 -999。 */
export function titanTop(t: Titan, x: number, z: number, y: number): number {
  if (Math.hypot(x - t.x, z - t.z) > 34) return -999;
  const p = toTitan(t, x, y, z); let h = -999; for (const s of BODY) { const q = topOf(s, p[0], p[2]); if (q !== null && t.y + q <= y + 0.5 && t.y + q > h) h = t.y + q; } return h;
}
/** 背上的花園：樹與石頭的位置，在牠自己的座標裡。 */
export const GARDEN: { kind: 'blossom' | 'birch' | 'pine' | 'stone' | 'bell' | 'hut'; x: number; z: number; s: number; yaw: number }[] = [
  { kind: 'blossom', x: -3.6, z: 2.6, s: 1.15, yaw: 20 }, { kind: 'birch', x: 4.4, z: 4.2, s: 0.8, yaw: 90 }, { kind: 'pine', x: 4.9, z: -3.9, s: 0.75, yaw: 40 }, { kind: 'pine', x: -5, z: -4.6, s: 0.62, yaw: 10 }, { kind: 'stone', x: 1.2, z: -6.2, s: 1, yaw: 30 }, { kind: 'stone', x: -6.4, z: 0.2, s: 0.7, yaw: 70 }, { kind: 'hut', x: 1.6, z: 0.4, s: 1, yaw: 200 }, { kind: 'bell', x: -0.6, z: 7.2, s: 1, yaw: 0 },
];
export const clearOf = (x: number, z: number): number => { let d = 1e9; for (let i = 0; i < LOOP.length; i += 2) d = Math.min(d, Math.hypot(LOOP[i]![0] - x, LOOP[i]![1] - z)); return d; };
