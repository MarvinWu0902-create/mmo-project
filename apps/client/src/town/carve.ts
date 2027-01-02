import { gap, grain3, mouthAt, spanAt, wild, type Hollow, type Hall } from '@hengmu/core';
import * as THREE from 'three';

/** 洞裡的微光：位置、顏色、照多遠。 */
export interface Ember { at: [number, number, number]; c: string; r: number; k: number }
/** 在這一點，朝這個方向的石頭是什麼顏色。 */
export type Paint = (x: number, y: number, z: number, nx: number, ny: number, nz: number, day: number, out: THREE.Color) => void;
export interface Carved { geo: THREE.BufferGeometry; /** 這一點有多少天光。 */ day(x: number, y: number, z: number): number }
const L = 2;
/** 野外地形最細那一級的格子與起點，和 wildview 的 X0、Z0 一致。 */
const LAND = 1.5, LX = -440, LZ = -580;
/** 規則怎麼算洞，畫面就怎麼長：直接從同一個距離場拉出網格，走得進去的地方一定看得到，看得到的牆一定擋得住。一次做一點，走路時不會卡。 */
export function* carve(w: Hollow, s: number, embers: Ember[], paint: Paint, outside: (x: number, z: number, h: number, slope: number, out: THREE.Color) => void, reach = 8.5): Generator<void, Carved> {
  const pts = w.halls.flatMap((q: Hall) => q.way), far = (i: 0 | 2, k: 1 | -1) => k * Math.max(...pts.map((p) => k * p[i] + p[3] + 2), ...w.mouths.map((m) => k * (i ? m.z : m.x) + m.r + 3.5));
  const x0 = Math.floor(far(0, -1)), z0 = Math.floor(far(2, -1)), nx = Math.ceil((far(0, 1) - x0) / s) + 1, nz = Math.ceil((far(2, 1) - z0) / s) + 1, H = new Float32Array(nx * nz), G = new Float32Array(nx * nz), flag = new Uint8Array(nx * nz);
  // 牆外要多留一格半，粗的格子才夠把牆圍起來
  const pad = 0.7 + 1.5 * s; let lo = 1e9, hi = -1e9;
  for (let k = 0; k < nz; k++) { for (let i = 0; i < nx; i++) {
    const x = x0 + i * s, z = z0 + k * s, q = k * nx + i, span = spanAt(x, z, pad), m = mouthAt(x, z, 1 + 1.5 * s); if (!span && !m) continue;
    const h = (H[q] = wild(x, z)); flag[q] = m ? 2 : 1; if (m) { const e = 0.4; G[q] = 1 / Math.hypot(1, (wild(x + e, z) - wild(x - e, z)) / (2 * e), (wild(x, z + e) - wild(x, z - e)) / (2 * e)); lo = Math.min(lo, h - 2); hi = Math.max(hi, h + 2); }
    if (span) { lo = Math.min(lo, span[0] - 1.5); hi = Math.max(hi, Math.min(span[1], h) + 1.5); }
  } if (k % 4 === 0) yield; }
  const y0 = Math.floor(lo), ny = Math.ceil((hi - y0) / s) + 2, F = new Float32Array(nx * ny * nz).fill(-9), at = (i: number, j: number, k: number) => (k * nx + i) * ny + j;
  for (let k = 0; k < nz; k++) { for (let i = 0; i < nx; i++) {
    const q = k * nx + i; if (!flag[q]) continue; const x = x0 + i * s, z = z0 + k * s, h = H[q]!, span = spanAt(x, z, pad), a = span ? span[0] - 1.3 : 1e9, b = span ? span[1] + 1.3 : -1e9;
    for (let j = 0; j < ny; j++) { const y = y0 + j * s; let d = -9; if (y > a && y < b && y < (flag[q] === 2 ? h + 1 : h)) d = gap(x, y, z); if (flag[q] === 2) d = Math.max(d, (y - h) * G[q]!); F[at(i, j, k)] = d; }
  } if (k % 2 === 0) yield; }

  // 天光：從地表與天井灌進來，沿著空氣往裡走，越遠越暗，轉個彎就更暗
  const mx = Math.ceil(nx / L), my = Math.ceil(ny / L), mz = Math.ceil(nz / L), D = new Float32Array(mx * my * mz), dt = (i: number, j: number, k: number) => (k * mx + i) * my + j;
  for (let k = 0; k < mz; k++) for (let i = 0; i < mx; i++) { let open = flag[Math.min(nz - 1, k * L) * nx + Math.min(nx - 1, i * L)] === 2; for (let j = my - 1; j >= 0 && open; j--) { if (F[at(Math.min(nx - 1, i * L), Math.min(ny - 1, j * L), Math.min(nz - 1, k * L))]! > 0) D[dt(i, j, k)] = 1; else open = false; } }
  const step: [number, number, number, number][] = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) step.push([a, b, c, Math.exp((-Math.hypot(a, b, c) * s * L) / reach)]);
  const half = step.filter(([a, b, c]) => c < 0 || (c === 0 && (a < 0 || (a === 0 && b < 0))));
  for (let n = 0; n < 6; n++) { const back = n % 2; for (let k9 = 0; k9 < mz; k9++) { const k = back ? mz - 1 - k9 : k9; for (let i9 = 0; i9 < mx; i9++) { const i = back ? mx - 1 - i9 : i9; if (!flag[Math.min(nz - 1, k * L) * nx + Math.min(nx - 1, i * L)]) continue; for (let j9 = 0; j9 < my; j9++) { const j = back ? my - 1 - j9 : j9; if (F[at(Math.min(nx - 1, i * L), Math.min(ny - 1, j * L), Math.min(nz - 1, k * L))]! < 0.05) continue; let v = D[dt(i, j, k)]!; for (const [a, b, c, e] of half) { const u = back ? i - a : i + a, t = back ? j - b : j + b, o = back ? k - c : k + c; if (u < 0 || t < 0 || o < 0 || u >= mx || t >= my || o >= mz) continue; const g = D[dt(u, t, o)]! * e; if (g > v) v = g; } D[dt(i, j, k)] = v; } } if (k9 % 8 === 0) yield; } }
  const day = (x: number, y: number, z: number): number => { const fx = (x - x0) / (s * L), fy = (y - y0) / (s * L), fz = (z - z0) / (s * L), i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz); let v = 0, t = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) { const u = i + a, p = j + b, o = k + c; if (u < 0 || p < 0 || o < 0 || u >= mx || p >= my || o >= mz) continue; const g = D[dt(u, p, o)]!; if (g <= 0) continue; const e = Math.abs(1 - a - (fx - i)) * Math.abs(1 - b - (fy - j)) * Math.abs(1 - c - (fz - k)) + 1e-4; v += g * e; t += e; } return t ? v / t : 0; };

  // 每一格穿過表面的地方放一個點，四格共用一條邊就連成一片
  const P: number[] = [], id = new Int32Array(nx * ny * nz).fill(-1), ix: number[] = [];
  for (let k = 0; k + 1 < nz; k++) { for (let i = 0; i + 1 < nx; i++) {
    const q = [k * nx + i, k * nx + i + 1, (k + 1) * nx + i, (k + 1) * nx + i + 1], f = q.map((v) => flag[v]!); if (f.some((v) => !v)) continue;
    // 洞口那一圈的邊上：地表到這裡為止，只留洞壁，兩者才不會互相扯破
    const mixed = f.some((v) => v === 2) && f.some((v) => v === 1), top = mixed ? Math.min(...q.map((v) => H[v]!)) : 1e9;
    for (let j = 0; j + 1 < ny; j++) {
      if (y0 + (j + 1) * s > top) break; let m = 0, n = 0, px = 0, py = 0, pz = 0; const c: number[] = [];
      for (let b = 0; b < 8; b++) { const u = i + (b & 1), t = j + ((b >> 1) & 1), o = k + (b >> 2), v = mixed && f[(b & 1) + (b >> 2) * 2] === 2 && F[at(u, t, o)]! > -8 ? gap(x0 + u * s, y0 + t * s, z0 + o * s) : F[at(u, t, o)]!; c.push(v); if (v > 0) m |= 1 << b; } if (m === 0 || m === 255) continue;
      for (let b = 0; b < 8; b++) for (const e of [1, 2, 4]) { if (b & e) continue; const u = c[b]!, v = c[b | e]!; if (u > 0 === v > 0) continue; const t = u / (u - v); n++; px += (b & 1) + (e === 1 ? t : 0); py += ((b >> 1) & 1) + (e === 2 ? t : 0); pz += (b >> 2) + (e === 4 ? t : 0); }
      id[at(i, j, k)] = P.length / 3; P.push(x0 + (i + px / n) * s, y0 + (j + py / n) * s, z0 + (k + pz / n) * s);
    }
  } if (k % 4 === 0) yield; }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) ix.push(a, c, b, a, d, c); else ix.push(a, b, c, a, c, d); };
  for (let k = 1; k + 1 < nz; k++) { for (let i = 1; i + 1 < nx; i++) { if (!flag[k * nx + i]) continue; for (let j = 1; j + 1 < ny; j++) {
    const o = F[at(i, j, k)]! > 0;
    if (flag[k * nx + i + 1] && o !== F[at(i + 1, j, k)]! > 0) quad(id[at(i, j - 1, k - 1)]!, id[at(i, j, k - 1)]!, id[at(i, j, k)]!, id[at(i, j - 1, k)]!, o);
    if (o !== F[at(i, j + 1, k)]! > 0) quad(id[at(i - 1, j, k - 1)]!, id[at(i - 1, j, k)]!, id[at(i, j, k)]!, id[at(i, j, k - 1)]!, o);
    if (flag[(k + 1) * nx + i] && o !== F[at(i, j, k + 1)]! > 0) quad(id[at(i - 1, j - 1, k)]!, id[at(i, j - 1, k)]!, id[at(i, j, k)]!, id[at(i - 1, j, k)]!, o);
  } } if (k % 8 === 0) yield; }

  const n = P.length / 3, N = new Float32Array(P.length), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t]! * 3, ix[t + 1]! * 3, ix[t + 2]! * 3]; A.set(P[a]!, P[a + 1]!, P[a + 2]!); B.set(P[b]!, P[b + 1]!, P[b + 2]!).sub(A); C.set(P[c]!, P[c + 1]!, P[c + 2]!).sub(A); B.cross(C); for (const v of [a, b, c]) { N[v] = N[v]! + B.x; N[v + 1] = N[v + 1]! + B.y; N[v + 2] = N[v + 2]! + B.z; } }
  yield;
  const col = new Float32Array(n * 3), dy = new Float32Array(n * 2), lit = new Float32Array(n * 3), o = new THREE.Color(), o2 = new THREE.Color();
  const seen = new Map<number, number[]>(), corner = (i: number, j: number): number[] => { const k = i * 4096 + j, had = seen.get(k); if (had) return had; const x = LX + i * LAND, z = LZ + j * LAND, gx = (wild(x + LAND, z) - wild(x - LAND, z)) / (2 * LAND), gz = (wild(x, z + LAND) - wild(x, z - LAND)) / (2 * LAND), l = Math.hypot(gx, 1, gz); outside(x, z, wild(x, z), Math.hypot(gx, gz), o2); const q = [o2.r, o2.g, o2.b, -gx / l, 1 / l, -gz / l]; seen.set(k, q); return q; };
  for (let v = 0; v < n; v++) {
    const a = v * 3, x = P[a]!, y = P[a + 1]!, z = P[a + 2]!, l = Math.hypot(N[a]!, N[a + 1]!, N[a + 2]!) || 1, X = (N[a] = N[a]! / l), Y = (N[a + 1] = N[a + 1]! / l), Z = (N[a + 2] = N[a + 2]! / l);
    const d = day(x + X, y + Y, z + Z), h = wild(x, z), m = mouthAt(x, z, 3.5), e = m ? 1 - THREE.MathUtils.smoothstep(h - y + 0.25 * grain3(x, y, z), 0.5, 1.5) : 0; paint(x, y, z, X, Y, Z, d, o);
    if (e > 0) { // 洞外那一圈的法線與顏色照地形的算法，接縫才看不出來
      const c = [0, 0, 0, 0, 0, 0], fx = (x - LX) / LAND, fz = (z - LZ) / LAND, i = Math.floor(fx), j = Math.floor(fz); for (let g = 0; g < 4; g++) { const u = g & 1, t = g >> 1, k = Math.abs(1 - u - (fx - i)) * Math.abs(1 - t - (fz - j)); corner(i + u, j + t).forEach((q, n) => { c[n] = c[n]! + q * k; }); }
      o.lerp(o2.setRGB(c[0]!, c[1]!, c[2]!), e); N[a] = X * (1 - e) + c[3]! * e; N[a + 1] = Y * (1 - e) + c[4]! * e; N[a + 2] = Z * (1 - e) + c[5]! * e; }
    col.set([o.r, o.g, o.b], a); dy.set([Math.min(1, d), e], v * 2); lit.set(glow(embers, x, y, z, X, Y, Z), a); if (v % 900 === 0) yield;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('hollow', new THREE.BufferAttribute(new Float32Array(n), 1)); geo.setAttribute('day', new THREE.BufferAttribute(dy, 2)); geo.setAttribute('lit', new THREE.BufferAttribute(lit, 3)); geo.setIndex(ix); geo.computeBoundingSphere();
  return { geo, day };
}
const K = new THREE.Color();
/** 微光照到這個面上有多亮。 */
export function glow(list: Ember[], x: number, y: number, z: number, nx: number, ny: number, nz: number): [number, number, number] { let r = 0, g = 0, b = 0; for (const q of list) { const u = q.at[0] - x, v = q.at[1] - y, w = q.at[2] - z, d = Math.hypot(u, v, w); if (d > q.r) continue; const f = q.k * (1 - d / q.r) ** 2 * (0.3 + 0.7 * Math.max(0, (u * nx + v * ny + w * nz) / (d || 1))); K.set(q.c); r += K.r * f; g += K.g * f; b += K.b * f; } return [r, g, b]; }
