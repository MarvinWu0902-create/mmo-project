/** 有方向的矩形，用來排房屋與家具。 */
export interface Box { x: number; z: number; hw: number; hd: number; c: number; s: number }
const RAD = Math.PI / 180;
export const box = (x: number, z: number, yaw: number, w: number, d: number): Box => ({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(yaw * RAD), s: Math.sin(yaw * RAD) });
export function hits(a: Box, b: Box): boolean {
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const [x, z] of [[a.c, -a.s], [a.s, a.c], [b.c, -b.s], [b.s, b.c]] as const) {
    const r = (o: Box) => o.hw * Math.abs(o.c * x - o.s * z) + o.hd * Math.abs(o.s * x + o.c * z);
    if (Math.abs(dx * x + dz * z) > r(a) + r(b)) return false;
  }
  return true;
}
/** 點到矩形邊緣的距離；負值在裡面。 */
export function gap(b: Box, x: number, z: number): number { const dx = x - b.x, dz = z - b.z, u = Math.abs(b.c * dx - b.s * dz) - b.hw, v = Math.abs(b.s * dx + b.c * dz) - b.hd; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0); }
/** 把組件座標轉成世界座標。 */
export function into(p: { x: number; z: number; yaw: number; s: number }, x: number, z: number): [number, number] {
  const c = Math.cos(p.yaw * RAD), s = Math.sin(p.yaw * RAD);
  return [p.x + (x * c + z * s) * p.s, p.z + (-x * s + z * c) * p.s];
}
