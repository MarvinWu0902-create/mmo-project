import { clamp, smooth } from './vec.ts';

/** 測試場地形。畫面與規則讀同一個高度函式，腳下永遠對得上。 */
export const RADIUS = 21;
export const STAIR = { x0: -1.7, x1: 1.7, z0: -9.8, rise: 0.17, run: 0.34, n: 8 };
export const DECK = { x0: -4.4, x1: 4.4, z0: -17, z1: STAIR.z0 - STAIR.n * STAIR.run, h: STAIR.n * STAIR.rise };
export const RAMP = { x0: 4.4, x1: 8.6, z0: -16.4, z1: -13 };
/** 擋路的石頭與木樁：x、z、半徑。 */
export const ROCKS: [number, number, number][] = [[-9.5, -3.5, 1.15], [10.2, 2.4, 1.35], [-7.2, 9.6, 1.0], [7.4, 11.2, 0.85], [-13.5, 5.2, 1.5], [13.8, -6.2, 1.4]];

export function height(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const near = Math.max(smooth((Math.abs(x) - 8) / 4), smooth((z + 9) / 3));   // 平台附近保持平整
  const hills = (Math.sin(x * 0.33 + 1.3) * Math.cos(z * 0.29) + Math.sin(x * 0.17 - z * 0.23) * 0.7) * 0.62;
  const ground = (hills + 0.55) * smooth((r - 9) / 7) * near;
  if (z <= DECK.z1 && z >= DECK.z0) {
    if (x >= DECK.x0 && x <= DECK.x1) return DECK.h;
    if (x > RAMP.x0 && x < RAMP.x1 && z >= RAMP.z0 && z <= RAMP.z1) return Math.max(ground, DECK.h * (1 - (x - RAMP.x0) / (RAMP.x1 - RAMP.x0)));
  }
  if (x >= STAIR.x0 && x <= STAIR.x1 && z <= STAIR.z0 && z > DECK.z1) return Math.ceil((STAIR.z0 - z) / STAIR.run + 1e-6) * STAIR.rise;
  return ground;
}

/** 移動一步：擋下石頭、場地邊界、高牆與陡坡。 */
export function walk(x: number, z: number, dx: number, dz: number, radius: number, y = height(x, z), climb = 0.24): [number, number] {
  const ok = (a: number, b: number) => height(a, b) - y <= climb;
  let nx = x + dx, nz = z + dz;
  if (!ok(nx, nz)) {
    if (ok(nx, z)) nz = z;
    else if (ok(x, nz)) nx = x;
    else { nx = x; nz = z; }
  }
  for (const [rx, rz, rr] of ROCKS) {
    const d = Math.hypot(nx - rx, nz - rz), m = rr + radius;
    if (d < m && d > 1e-6) { nx = rx + ((nx - rx) / d) * m; nz = rz + ((nz - rz) / d) * m; }
  }
  const r = Math.hypot(nx, nz), max = RADIUS - radius;
  if (r > max) { nx *= max / r; nz *= max / r; }
  return [clamp(nx, -RADIUS, RADIUS), clamp(nz, -RADIUS, RADIUS)];
}

/** 戰鬥腳下的地形。測試場與野外各有一份，規則完全相同。 */
export interface Terrain { /** 往 (ux,uz) 走時腳下有多斜；沒有就當平地。 */ grade?(x: number, z: number, ux: number, uz: number, y: number): number; height(x: number, z: number, y?: number): number; walk(x: number, z: number, dx: number, dz: number, radius: number, y?: number, climb?: number): [number, number] }
export const FIELD: Terrain = { height: (x, z) => height(x, z), walk };
