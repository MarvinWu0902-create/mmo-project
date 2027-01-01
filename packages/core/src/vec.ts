export type V3 = [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const smooth = (v: number): number => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
/** 兩個角度的最短差，介於 -π 到 π。 */
export const turn = (from: number, to: number): number => {
  const d = (to - from) % (Math.PI * 2);
  return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d;
};

/** 視線座標（x 右、y 上、-z 前）轉成世界方向。 */
export function view(v: V3, yaw: number, pitch: number): V3 {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const y = v[1] * cp - v[2] * sp, z = v[1] * sp + v[2] * cp;
  return [v[0] * cy + z * sy, y, -v[0] * sy + z * cy];
}

/** 兩線段的最短距離，以及第一段上最接近的點。 */
export function segments(p1: V3, q1: V3, p2: V3, q2: V3): { d: number; at: V3 } {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2);
  const n = a * e - b * b;
  let s = n > 1e-9 ? clamp((b * f - c * e) / n, 0, 1) : 0;
  let t = e > 1e-9 ? (b * s + f) / e : 0;
  if (t < 0 || t > 1) { t = clamp(t, 0, 1); s = a > 1e-9 ? clamp((b * t - c) / a, 0, 1) : 0; }
  const at = add(p1, mul(d1, s));
  return { d: len(sub(at, add(p2, mul(d2, t)))), at };
}
