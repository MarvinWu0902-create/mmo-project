import { clamp } from './vec.ts';
import { beyond, RING, WATER, wild } from './wild.ts';

/** 樹脂雲：每天從年輪壁的一側飄到另一側，底下拖著雨。走過的地方會留下凝露。 */
export interface Storm { x: number; z: number; /** 0 沒有、1 最濃。 */ power: number; r: number; /** 前進的方向。 */ yaw: number }
export const STORM = { from: 13, to: 19, r: 74 };
const hash = (n: number): number => { const s = Math.sin(n * 78.233 + 4.1) * 43758.5453; return s - Math.floor(s); };
/** 第幾天、幾點的時候，雲在哪裡。純由時間決定，所以每個人看到的都一樣。 */
export function stormAt(day: number, hour: number): Storm {
  const a = hash(day) * Math.PI * 2, off = (hash(day + 50) - 0.5) * 360, u = (hour - STORM.from) / (STORM.to - STORM.from), d = (u - 0.5) * 2 * (RING.r + 60), sin = Math.sin(a), cos = Math.cos(a);
  const bend = Math.sin(u * 5 + day) * 40;
  return { x: RING.x + sin * d + cos * (off + bend), z: RING.z + cos * d - sin * (off + bend), yaw: a, r: STORM.r, power: u < 0 || u > 1 ? 0 : clamp(Math.min(u, 1 - u) * 9, 0, 1) };
}
/** 這個位置淋到多少雨。 */
export const wetAt = (s: Storm, x: number, z: number): number => s.power * clamp((s.r - Math.hypot(x - s.x, z - s.z)) / 22, 0, 1);
/** 今天到目前為止留下的凝露。 */
export function dewAt(day: number, hour: number): { id: string; x: number; y: number; z: number }[] {
  const out: { id: string; x: number; y: number; z: number }[] = [];
  for (let i = 0; i < 46; i++) { const h = STORM.from + 0.4 + (i / 46) * (STORM.to - STORM.from - 0.8); if (h > hour - 0.35) break; const s = stormAt(day, h), a = hash(i + day * 7) * 6.283, r = hash(i * 3 + day) * 46, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, y = wild(x, z); if (beyond(x, z) < 8 || y < WATER + 0.1 || Math.hypot(x - RING.x, z - RING.z) > RING.r - 30 || Math.abs(wild(x + 1, z) - y) > 0.9) continue; out.push({ id: `${day}-${i}`, x, y, z }); }
  return out;
}
