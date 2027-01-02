import { canal, land, SIZE } from './land.ts';
import { ERA, hatchShapes, oldShapes } from './old.ts';
import { CROWN, spireShapes } from './spire.ts';
import { deepShapes, dig, floorAt, isDeep, roofGap, SHAFT, wellAt, WELLS } from './deep.ts';
import { CARDS, pickTree, weigh, type Land } from './lands.ts';
import { floorIn, gap, hollowAt, hollowNear, hollowShapes, mouthAt, worn, type Hollow } from './hollow.ts';
import { clamp, type V3 } from './vec.ts';

/** 城外的初環：地勢、巨根、蕈傘、氣流。畫面與規則用同一份公式。北是 -z，與地圖一致。 */
export const RING = { x: 100, z: -40, r: 470 };
export const WATER = -1.25;
const mix = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i: number, j: number): number => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** 平滑雜訊，-1 到 1。 */
export function noise(x: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return ((hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b) * 2 - 1;
}

/** 看得見的高處。大小刻意不同：大的給方向，小的擋住後面的東西。 */
export const HILLS: [number, number, number, number, 'cone' | 'mesa'][] = [
  [300, 150, 82, 27, 'cone'], [352, -98, 11, 24, 'mesa'], [371, -84, 13, 33, 'mesa'], [359, -66, 9, 17, 'mesa'], [-70, -290, 66, 25, 'mesa'],
  [130, -462, 165, 66, 'cone'], [252, 262, 27, 42, 'mesa'], [-158, 196, 62, 21, 'cone'], [18, -198, 62, 15, 'cone'], [322, -246, 50, 36, 'mesa'],
  [352, 214, 52, 14, 'cone'], [44, 268, 46, 12, 'cone'], [-78, -165, 48, 13, 'cone'], [250, -165, 55, 12, 'cone'], [-40, 300, 40, 24, 'mesa'], [-205, -205, 44, 31, 'mesa'], [-330, 130, 52, 30, 'cone'], [-190, 20, 30, 16, 'mesa'],
];
export type { Land } from './lands.ts';
/** 會改變地勢的三片地。 */
function trio(x: number, z: number): { forest: number; marsh: number; high: number } {
  const w = 26 * noise(x / 60 + 7, z / 60);
  return { forest: mix(-130, -205, x + w) * mix(-330, -250, z + w), marsh: 1 - mix(95, 165, Math.hypot((x - 105) * 0.85, z - 365) + w), high: mix(372, 392, x + w * 0.7) };
}
export interface Biome { forest: number; marsh: number; high: number; ruin: number; pith: number; curl: number; honey: number }
/** 各地貌在這裡有多強，0 到 1；都是 0 就是草原。 */
export function biome(x: number, z: number): Biome {
  const b = trio(x, z), o = weigh(x, z, 26 * noise(x / 60 + 7, z / 60)), rest = (1 - o.ruin) * (1 - o.pith) * (1 - o.curl) * (1 - o.honey);
  return { forest: b.forest * rest, marsh: b.marsh * rest, high: b.high * rest, ...o };
}
/** 草原有多強：其他七片地剩下來的。 */
export const meadowy = (b: Biome): number => Math.max(0, 1 - Math.max(b.forest, b.marsh, b.high, b.ruin, b.pith, b.curl, b.honey));
export function landAt(x: number, z: number): Land {
  if (isDeep(x)) return 'deep';
  const b = biome(x, z); return b.pith > 0.5 ? 'pith' : b.ruin > 0.5 ? 'ruin' : b.curl > 0.5 ? 'curl' : b.honey > 0.5 ? 'honey' : b.high > 0.5 ? 'high' : b.forest > 0.5 ? 'forest' : b.marsh > 0.5 ? 'marsh' : 'meadow';
}
/** 離城牆多遠；城內為 0。 */
export const beyond = (x: number, z: number): number => Math.hypot(Math.max(SIZE.x0 - 1 - x, 0, x - SIZE.x1 - 1), Math.max(SIZE.z0 - 1 - z, 0, z - SIZE.z1 - 1));

/** 馱山獸走的路，樹與石頭都避開。 */
export const MARCH: [number, number][] = [[178, 146], [120, 143], [50, 143], [-22, 146], [-66, 124], [-88, 84], [-108, 104], [-100, 150], [-66, 190], [-10, 208], [56, 214], [118, 206], [168, 186], [190, 168]];
/** 離牠的路多遠。 */
export const march = (x: number, z: number): number => { if (x < -150 || x > 232 || z < 44 || z > 256) return 99; let d = 1e9; MARCH.forEach((a, i) => { const b = MARCH[(i + 1) % MARCH.length]!, dx = b[0] - a[0], dz = b[1] - a[1], k = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z)); }); return d; };
/** 小路：被走出來的痕跡。 */
export const TRAILS: [number, number][][] = [
  [[217, -3], [238, 2], [262, 22], [284, 23], [294, 37], [291, 60], [292, 104], [300, 148]], [[262, 22], [300, 2], [332, -30], [352, -60]],
  // 上舊環的石階繞著台地東側盤上去，不直接翻崖
  [[72, -108], [70, -128], [52, -150], [47, -170], [38, -192], [23, -205], [-10, -222], [-20, -232], [-24, -241], [-21, -252], [-20, -263], [-22, -274], [-29, -282], [-44, -284], [-62, -282]],
  // 過根橋，避開積水的窪地，再沿著髓道山的東脊盤上去
  [[70, -128], [82, -144], [93.5, -160], [118.5, -166], [123, -169], [130, -188], [150, -220], [184, -246], [212, -268], [223, -290], [213, -312], [202, -328], [199, -344], [197, -358], [188, -369], [178, -371], [169, -377], [167, -387], [170, -397], [163, -407], [152, -415], [140, -421]],
  [[62, 122], [64, 142], [82, 176], [88, 226], [80, 280], [83, 292], [85.5, 300], [84, 308], [88, 317], [92, 330]], [[64, 142], [26, 160], [-30, 176], [-96, 168]],
  [[-13, -33], [-36, -34], [-74, -20], [-120, 6], [-168, 40], [-214, 66], [-262, 72]],
];
/** 小路過水的地方：哪一條小路的第幾段到第幾段，兩座各用當地的材料。 */
export interface Crossing { id: 'root' | 'caps'; name: string; trail: number; from: number; to: number; /** 半寬、中間垂多少、離地多高。 */ half: number; sag: number; up: number }
export const CROSSINGS: Crossing[] = [{ id: 'root', name: '根橋', trail: 3, from: 2, to: 3, half: 1.15, sag: 1.1, up: 0.05 }, { id: 'caps', name: '蕈盤步道', trail: 4, from: 5, to: 8, half: 1.25, sag: 0, up: 0.42 }];
/** 小路每公尺一點：被踩出來的高度，以及這裡的地形要聽它多少。 */
export interface Pace { x: number; z: number; y: number; w: number; trail: number; /** 往前走每公尺升高多少。 */ rise: number; yaw: number }
/** 走得舒服的最陡坡度，約 31 度；比這陡的地方會被切出一條斜路。 */
export const GRADE = 0.6;
const BENCH = 5, lanes = new Map<number, Pace[]>(), bin = (x: number, z: number): number => Math.floor(x / 8) * 4096 + Math.floor(z / 8);
let paces: Pace[] | null = null;
export function footpath(): readonly Pace[] {
  if (paces) return paces;
  const all: Pace[] = (paces = []);
  TRAILS.forEach((t, n) => {
    const skip = CROSSINGS.find((c) => c.trail === n); let run: Pace[] = [];
    const close = () => {
      // 在原本的地形上下各拉一條不超過坡度的線，取中間：切掉的與墊高的差不多
      const raw = run.map((p) => p.y), dry = raw.map((y) => Math.max(y, WATER + 0.45)), lo = [...dry], hi = [...dry], m = raw.length, gap = (i: number) => Math.hypot(run[i]!.x - run[i - 1]!.x, run[i]!.z - run[i - 1]!.z) * GRADE;
      for (let i = 1; i < m; i++) { lo[i] = Math.max(lo[i]!, lo[i - 1]! - gap(i)); hi[i] = Math.min(hi[i]!, hi[i - 1]! + gap(i)); }
      for (let i = m - 1; i > 0; i--) { lo[i - 1] = Math.max(lo[i - 1]!, lo[i]! - gap(i)); hi[i - 1] = Math.min(hi[i - 1]!, hi[i]! + gap(i)); }
      const need = run.map((p, i) => { p.y = (lo[i]! + hi[i]!) / 2; const a = Math.sin(p.yaw), b = Math.cos(p.yaw), side = Math.abs(bare(p.x + b * 2, p.z - a * 2) - bare(p.x - b * 2, p.z + a * 2)) / 4; return Math.max(mix(0.15, 0.8, Math.abs(p.y - raw[i]!)), mix(0.45, 0.8, side)); });
      run.forEach((p, i) => { let w = 0; for (let k = -7; k <= 7; k++) w = Math.max(w, (need[i + k] ?? 0) * (1 - Math.abs(k) / 8)); p.w = w; const u = run[Math.max(0, i - 1)]!, v = run[Math.min(m - 1, i + 1)]!; p.rise = (v.y - u.y) / (Math.hypot(v.x - u.x, v.z - u.z) || 1); });
      all.push(...run); run = [];
    };
    for (let i = 0; i + 1 < t.length; i++) {
      if (skip && i >= skip.from && i < skip.to) { if (run.length) { const [x, z] = t[i]!; run.push({ ...run[run.length - 1]!, x, z, y: bare(x, z) }); close(); } continue; }
      const [ax, az] = t[i]!, [bx, bz] = t[i + 1]!, l = Math.hypot(bx - ax, bz - az), q = Math.ceil(l), yaw = Math.atan2(bx - ax, bz - az);
      for (let k = 0; k < q; k++) { const x = ax + ((bx - ax) * k) / q, z = az + ((bz - az) * k) / q; run.push({ x, z, y: bare(x, z), w: 0, trail: n, rise: 0, yaw }); }
    }
    if (run.length) close();
  });
  for (const p of all) if (p.w > 0.02) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = bin(p.x + i * 8, p.z + j * 8); (lanes.get(k) ?? lanes.set(k, []).get(k)!).push(p); }
  return all;
}
/** 野外的地面高度。 */
export function wild(x: number, z: number): number {
  if (isDeep(x)) return floorAt(x, z);
  let h = bare(x, z); if (!paces) footpath();
  const near = lanes.get(bin(x, z));
  if (near) {
    // 離最近的兩三步加權平均，轉彎處才不會有折痕
    let best = BENCH, sum = 0, y = 0, w = 0; for (const p of near) { const d = Math.hypot(p.x - x, p.z - z); if (d > BENCH + 1) continue; if (d < best) best = d; const k = Math.exp(-d * d * 0.9) + 1e-9; sum += k; y += p.y * k; w += p.w * k; }
    if (best < BENCH) h += (y / sum - h) * (w / sum) * (1 - mix(1.5, BENCH, best));
  }
  return dig(x, z, h);
}
/** 還沒有人走過時的地形。 */
function bare(x: number, z: number): number {
  const d = beyond(x, z), rim = Math.hypot(x - RING.x, z - RING.z), b = trio(x, z);
  let h = 3.4 + 6.4 * noise(x / 95, z / 95) + 2.1 * noise(x / 31 + 9, z / 31) + 0.35 * noise(x / 8, z / 8 + 3);
  h += b.forest * (3 + 5 * noise(x / 42, z / 42 + 5));
  for (const [cx, cz, r, t, k] of HILLS) {
    const u = Math.hypot(x - cx, z - cz); if (u > r * 1.15) continue;
    const q = u / r + (k === 'mesa' ? 0.07 : 0.12) * noise(x / 14 + cx, z / 14);
    h += t * (k === 'mesa' ? 1 - mix(0.66, 1, q) : 1 - mix(0.05, 1, q));
  }
  // 高地：三層陡崖，越往東越高
  if (b.high > 0) { const w = 26 * noise(x / 60 + 7, z / 60), e = x + w * 0.7; h += 21 * b.high + 19 * mix(430, 446, e + 14 * noise(x / 40, z / 40)) + 13 * mix(486, 498, e); }
  if (b.marsh > 0) h += (WATER + 0.35 + 1.1 * noise(x / 17, z / 17) + 0.6 * noise(x / 6, z / 6) - h) * b.marsh;
  // 髓道山頂是平的，塔從這裡長上去
  const pith = Math.hypot(x - 130, z + 462); if (pith < 60) h += (68 - h) * (1 - mix(34, 60, pith));
  // 馱山獸走了幾百年，把路踩平了
  const m = march(x, z); if (m < 30) h += (3.2 + 2.4 * noise(x / 95, z / 95) + 0.3 * noise(x / 9, z / 9) - h) * 0.9 * (1 - mix(9, 30, m));
  // 河：接著城裡的運河往南北流
  const river = Math.abs(x - canal(z)); if (river < 26 && z > -330 && z < 330) h += (WATER - 1.5 - h) * (1 - mix(3, 9 + 6 * (1 + noise(z / 30, 4)), river)) * mix(-330, -290, z) * (1 - mix(290, 330, z));
  // 年輪壁
  if (rim > RING.r - 40) h += 150 * mix(RING.r - 14, RING.r + 30, rim + 9 * noise(x / 22, z / 22)) + 9 * mix(RING.r - 40, RING.r - 14, rim);
  const c = land(clamp(x, SIZE.x0, SIZE.x1), clamp(z, SIZE.z0, SIZE.z1)), flat = mix(3, 46, d);
  const gorge = river < 9 && (z < SIZE.z0 || z > SIZE.z1) ? 1 : flat;
  return c + (h - c) * gorge;
}

/** 立體的東西：巨根（一節一節的圓柱）與蕈傘、巨石（橢球）。都可以踩、可以爬。 */
export interface Shape { /** 方塊：半寬、半高、半深，繞 Y 轉 ry。 */ box?: V3; ry?: number; /** 只在昨日街的某個時間存在。 */ era?: 0 | 1; a: V3; b: V3; ra: number; rb: number; /** 壓扁的程度，只用在球。 */ flat?: number; kind: 'bone' | 'root' | 'cap' | 'rock' | 'stem' | 'pillar' | 'tower' | 'trunk' | 'shelf' | 'post' | 'wall' | 'spike' | 'bracket'; bounce?: number }
export interface Root { name: string; r0: number; r1: number; pts: V3[] }
const ROOT: [string, number, number, [number, number, number][]][] = [
  ['母根', 5.2, 3.6, [[-38, -4, -66], [-62, 9, -48], [-96, 27, -18], [-136, 45, 22], [-182, 53, 62], [-226, 44, 92], [-262, 24, 112], [-292, -3, 126]]],
  ['攀天根', 4.4, 2.6, [[44, -4, -146], [36, 10, -172], [20, 30, -204], [-4, 50, -238], [-32, 66, -262], [-58, 76, -272]]],
  ['橫渡根', 4.2, 3.4, [[268, -3, 46], [292, 12, 28], [322, 27, 6], [356, 37, -14], [392, 38, -26], [418, 27, -34]]],
  ['水上根', 3.8, 3, [[-18, -3, 268], [8, 9, 290], [44, 20, 318], [88, 25, 340], [132, 22, 362], [172, 11, 386], [196, -4, 404]]],
  ['繞塔根', 4.6, 3.2, [[262, 2, -330], [232, 22, -356], [206, 44, -388], [196, 62, -424], [186, 72, -454], [166, 76, -474]]],
  ['斷根', 3.6, 3.9, [[196, -3, 152], [214, 8, 172], [236, 22, 196], [254, 36, 222]]],
  ['小拱', 2.4, 2, [[238, -2, -30], [246, 6, -36], [258, 9.5, -46], [270, 6, -56], [278, -2, -63]]],
];
/** 平滑後的巨根。點的 y 是離地高度，這裡換成世界座標。 */
export const ROOTS: Root[] = ROOT.map(([name, r0, r1, p]) => {
  const q = p.map(([x, y, z]): V3 => [x, y, z]), pts: V3[] = [];
  for (let i = 0; i + 1 < q.length; i++) {
    const a = q[i - 1] ?? q[i]!, b = q[i]!, c = q[i + 1]!, d = q[i + 2] ?? c, n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / 7));
    for (let k = 0; k < n; k++) { const t = k / n, f = (m: 0 | 1 | 2) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3); pts.push([f(0), f(1), f(2)]); }
  }
  pts.push(q[q.length - 1]!);
  return { name, r0, r1, pts };
});
/** 離最近的小路多遠；洞口前面被踩出來的那一片也算，草、樹與石頭就不會長進洞裡。 */
export function trail(x: number, z: number): number {
  let best = worn(x, z);
  for (const t of TRAILS) for (let i = 0; i + 1 < t.length; i++) { const [ax, az] = t[i]!, [bx, bz] = t[i + 1]!, dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(ax + dx * k - x, az + dz * k - z); if (d < best) best = d; }
  return best;
}
/** 過水的路面，一小段一小段：中心、朝向、半寬、半長、高度、每公尺升高多少。 */
export interface Deck { x: number; z: number; y: number; yaw: number; half: number; long: number; tilt: number }
export function decks(c: Crossing): Deck[] {
  const t = TRAILS[c.trail]!.slice(c.from, c.to + 1), cut = t.slice(1).map((q, i) => Math.hypot(q[0] - t[i]![0], q[1] - t[i]![1])), all = cut.reduce((a, b) => a + b, 0);
  const at = (s: number): [number, number] => { let i = 0; while (i < cut.length - 1 && s > cut[i]!) s -= cut[i++]!; const k = s / cut[i]!, [ax, az] = t[i]!, [bx, bz] = t[i + 1]!; return [ax + (bx - ax) * k, az + (bz - az) * k]; };
  const y0 = wild(...t[0]!) + c.up, y1 = wild(...t[t.length - 1]!) + c.up;
  if (c.id === 'root') { const n = 16, l = all + 1.6, high = (k: number) => y0 + (y1 - y0) * k - c.sag * 4 * k * (1 - k); return Array.from({ length: n }, (_, i): Deck => { const u = i / n, v = (i + 1) / n, [x, z] = at(((u + v) / 2) * l - 0.8), yaw = Math.atan2(t[1]![0] - t[0]![0], t[1]![1] - t[0]![1]); return { x, z, y: (high(u) + high(v)) / 2, yaw, half: c.half, long: l / n / 2 + 0.03, tilt: (high(v) - high(u)) / (l / n) }; }); }
  // 蕈盤一片疊著一片，高低差都在半步以內
  const n = Math.round(all / 1.75); return Array.from({ length: n + 1 }, (_, i): Deck => { const s = (i / n) * all, [x, z] = at(s), [u, v] = at(Math.min(all, s + 0.5)), [p, q] = at(Math.max(0, s - 0.5)), r = c.half + 0.35 * hash(i, 61); return { x, z, y: Math.max(wild(x, z) + 0.1, WATER + c.up + (i % 2) * 0.1 + 0.05 * hash(i, 67)), yaw: Math.atan2(u - p, v - q), half: r * 0.84, long: r * 0.84, tilt: 0 }; });
}
/** 在橋面正上方或正下方嗎？小路的顏色與草不會畫到河底去。 */
export const spanned = (x: number, z: number): boolean => CROSSINGS.some((c) => { const t = TRAILS[c.trail]!; for (let i = c.from; i < c.to; i++) { const [ax, az] = t[i]!, [bx, bz] = t[i + 1]!, dx = bx - ax, dz = bz - az, k = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz); if (k > 0 && k < 1 && Math.hypot(ax + dx * k - x, az + dz * k - z) < 3.2) return true; } return false; });
const crossShapes = (): Shape[] => CROSSINGS.flatMap((c) => decks(c).map((d): Shape => { const r = Math.hypot(d.half, d.long), at: V3 = [d.x, d.y - 0.1 - Math.abs(d.tilt) * d.long - 0.12, d.z]; return { a: at, b: at, ra: r, rb: r, kind: 'shelf', box: [d.half, 0.12, d.long], ry: d.yaw }; }));
/** 彈傘菇：踩上去會把人彈到空中。x、z、傘半徑、柄高、彈力。 */
export const CAPS: [number, number, number, number, number][] = [
  [-38, 42, 2.1, 1.1, 13], [-52, 54, 2.8, 2.2, 15], [-176, -18, 3.4, 2.4, 19], [-232, 30, 3, 2, 17], [-214, 150, 2.6, 1.6, 15], [-268, -60, 3.6, 3, 20], [-300, 40, 2.8, 2, 17],
  [356, 20, 3, 1.6, 21], [376, -140, 3.2, 1.8, 21], [368, 110, 3.1, 1.7, 21], [305, -205, 2.8, 1.6, 21], [-28, -250, 2.6, 1.5, 18], [232, 236, 2.8, 1.6, 22], [64, 330, 2.6, 1.8, 15], [140, 400, 3, 2.2, 16], [-62, 300, 2.6, 1.6, 17], [-196, -170, 3, 1.6, 20], [150, 168, 2.2, 1.2, 13],
];
/** 普通的巨蕈：只能爬，可以站在傘上。 */
export const SHROOMS: [number, number, number, number][] = [[-210, 78, 5.5, 13], [-246, -12, 6.5, 17], [-176, 108, 4.6, 9], [-282, 84, 7, 21], [-238, -118, 5.8, 14], [-312, -30, 6, 18], [-160, -72, 4.4, 8], [70, 372, 5, 7], [150, 342, 4.2, 6], [28, 396, 4.8, 8]];
/** 上升氣流：上環的根在呼吸。x、z、半徑、頂端高度。 */
export const DRAFTS: [number, number, number, number][] = [
  // 風井：地面的井口與根底的穹頂
  ...WELLS.flatMap((q): [number, number, number, number][] => [[q.x, q.z, SHAFT.r - 0.6, q.y + 30], [q.u, q.w, SHAFT.r - 0.9, SHAFT.top + 60]]),
  [262, 96, 7, 46], [330, 62, 7, 62], [404, -58, 8, 92], [456, 64, 8, 104], [-58, -232, 8, 84], [88, -396, 9, 128], [214, 296, 7, 62], [-150, 118, 7, 58], [40, 250, 7, 44], [-236, -168, 7, 66], [300, -292, 8, 78], [172, -250, 7, 52],
];
/** 立石與散落的巨石，位置固定。 */
const BOULDERS: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < 800 && out.length < 190; i++) {
    const x = RING.x + (hash(i, 11) * 2 - 1) * 450, z = RING.z + (hash(i, 23) * 2 - 1) * 450, s = 0.7 + 3.4 * hash(i, 37) ** 2.4, b = biome(x, z);
    if (beyond(x, z) < 14 || Math.hypot(x - RING.x, z - RING.z) > 445 || Math.abs(x - canal(z)) < 15 || (b.marsh > 0.3 && s > 1.6) || Math.hypot(x - 130, z + 462) < 70 || march(x, z) < 14 || trail(x, z) < s + 2 || mouthAt(x, z, s + 2)) continue;
    // 石頭會滾下陡坡，不會黏在崖壁上
    const h = wild(x, z), q = s + 0.8; if ([[q, 0], [-q, 0], [0, q], [0, -q]].some(([a, b]) => Math.abs(wild(x + a!, z + b!) - h) > q * 0.55)) continue;
    out.push([x, z, s, 0.6 + 0.35 * hash(i, 41)]);
  }
  return out;
})();
/** 舊環遺跡的石柱：x、z、半徑、高度、傾斜的 x 與 z。倒下的柱子可以當橋走。 */
export const PILLARS: [number, number, number, number, number, number][] = [
  ...Array.from({ length: 12 }, (_, i): [number, number, number, number, number, number] => { const a = (i / 12) * 6.2832, q = hash(i, 91); return [-70 + Math.cos(a) * 31, -290 + Math.sin(a) * 31, 1.25, i % 5 === 2 ? 2.5 + q * 2 : 8.5 + q * 2.5, q > 0.7 ? (q - 0.5) * 3 : 0, 0]; }),
  [-70, -290, 1.9, 13, 0.6, 0.4], [-54, -272, 1.3, 0.9, 12, 5], [-88, -304, 1.2, 1, -9, 7], [-40, -236, 1.2, 1.2, 10, -6], [-66, -236, 1.3, 7, 0, 0], [-56, -240, 1.3, 5.5, 0.8, 0], [176, -236, 1.1, 6, 0, 0.5], [166, -258, 1.1, 1, 8, 4], [330, -246, 1.4, 9, 0, 0], [316, -240, 1.3, 0.9, 7, -6], [-40, 300, 1.4, 7, 0.5, 0],
];
export interface Tree { x: number; y: number; z: number; s: number; kind: string; yaw: number; tint: number }
/** 野外的樹，位置固定。密林裡的又粗又高。 */
export const GROVE: Tree[] = (() => {
  const out: Tree[] = [], C = 11;
  for (let i = -46; i < 54; i++) for (let j = -50; j < 46; j++) {
    const x = (i + 0.15 + 0.7 * hash(i, j + 500)) * C, z = (j + 0.15 + 0.7 * hash(i + 500, j)) * C;
    if (beyond(x, z) < 9 || Math.hypot(x - RING.x, z - RING.z) > RING.r - 32 || Math.hypot(x - 130, z + 462) < 62 || Math.hypot(x + 70, z + 290) < 46) continue;
    const b = biome(x, z), clump = 0.5 + 0.5 * noise(x / 46 + 30, z / 46), land = landAt(x, z), card = CARDS[land === 'deep' ? 'meadow' : land], k = land === 'meadow' ? card.wood * clump ** 3 + b.forest * 0.9 : land === 'forest' ? card.wood * b.forest : card.wood * (0.4 + 1.2 * clump);
    if (hash(i + 77, j + 31) > k) continue;
    const y = wild(x, z), slope = Math.hypot(wild(x + 1.5, z) - wild(x - 1.5, z), wild(x, z + 1.5) - wild(x, z - 1.5)) / 3;
    if (wellAt(x, z, 11)) continue;
    if (slope > 0.62 || y < WATER + 0.25 || trail(x, z) < 3.4 || march(x, z) < 15) continue;
    const q = hash(i + 9, j + 3);
    const kind = pickTree(card, hash(i + 3, j + 9)), s = land === 'forest' ? 1.7 + 2.3 * q * q : land === 'high' ? 1 + 0.8 * q : land === 'pith' || land === 'curl' ? 1 + 1.3 * q * q : 0.9 + 0.9 * q;
    if (ROOTS.some((r) => r.pts.some((p) => Math.hypot(p[0] - x, p[2] - z) < 6 + s * 1.5 && p[1] < y + 9 * s + 4))) continue;
    out.push({ x, y, z, s, kind, /* 旗松的枝條只往背風的一邊長 */ yaw: kind === 'flag' ? -14 - 22 * hash(i, j) : hash(i, j) * 360, tint: hash(j, i) });
  }
  // 望風丘頂的獨木：全草原最大的一棵花樹
  out.push({ x: 300, y: wild(300, 150), z: 150, s: 5.6, kind: 'blossom', yaw: 20, tint: 0.5 });
  return out;
})();
export const TOWER = { x: 130, z: -462, r: 26, top: 430 };
export const SHAPES: Shape[] = [
  { a: [TOWER.x, 40, TOWER.z], b: [TOWER.x, TOWER.top - 24, TOWER.z], ra: TOWER.r, rb: TOWER.r - 5, kind: 'tower' }, { a: [TOWER.x, CROWN.y - 2.4, TOWER.z], b: [TOWER.x, CROWN.y - 2.4, TOWER.z], ra: CROWN.r, rb: CROWN.r, flat: 0.1, kind: 'tower' },
  ...PILLARS.map(([x, z, r, h, u, v]): Shape => { const y = wild(x, z); return Math.hypot(u, v) > 5 ? { a: [x - u / 2, wild(x - u / 2, z - v / 2) + r * 0.6, z - v / 2], b: [x + u / 2, wild(x + u / 2, z + v / 2) + r * 0.6, z + v / 2], ra: r, rb: r, kind: 'pillar' } : { a: [x, y - 1, z], b: [x + u, y + h, z + v], ra: r, rb: r * 0.92, kind: 'pillar' }; }),
  ...GROVE.filter((t) => t.s > 0.9).map((t): Shape => ({ a: [t.x, t.y - 0.5, t.z], b: [t.x, t.y + 2.7 * t.s, t.z], ra: (t.kind === 'pine' ? 0.28 : 0.38) * t.s, rb: 0.26 * t.s, kind: 'trunk' })),
  ...ROOTS.flatMap((r) => r.pts.slice(0, -1).map((a, i): Shape => { const n = r.pts.length - 1, k = (t: number) => r.r0 + (r.r1 - r.r0) * t; return { a, b: r.pts[i + 1]!, ra: k(i / n), rb: k((i + 1) / n), kind: 'root' }; })),
  ...CAPS.flatMap(([x, z, r, t, v]): Shape[] => { const y = wild(x, z); return [{ a: [x, y - 0.5, z], b: [x, y + t, z], ra: r * 0.3, rb: r * 0.22, kind: 'stem' }, { a: [x, y + t, z], b: [x, y + t, z], ra: r, rb: r, flat: 0.42, kind: 'cap', bounce: v }]; }),
  ...SHROOMS.flatMap(([x, z, r, t]): Shape[] => { const y = wild(x, z); return [{ a: [x, y - 1, z], b: [x, y + t, z], ra: r * 0.24, rb: r * 0.17, kind: 'stem' }, { a: [x, y + t, z], b: [x, y + t, z], ra: r, rb: r, flat: 0.34, kind: 'cap' }]; }),
  ...BOULDERS.map(([x, z, s, f]): Shape => { const r = s * 0.8, low = Math.min(wild(x + r, z), wild(x - r, z), wild(x, z + r), wild(x, z - r)), y = Math.min(wild(x, z) + s * f * 0.35, low + s * f * 0.6); return { a: [x, y, z], b: [x, y, z], ra: s, rb: s, flat: f, kind: 'rock' }; }),
  ...crossShapes(), ...hollowShapes(),
  ...deepShapes(), ...spireShapes(), ...oldShapes(), ...hatchShapes(),
];
const CELL = 14, grids = [new Map<number, Shape[]>(), new Map<number, Shape[]>()] as const;
for (const s of SHAPES) {
  const r = Math.max(s.ra, s.rb) + 3;
  for (let i = Math.floor((Math.min(s.a[0], s.b[0]) - r) / CELL); i <= Math.floor((Math.max(s.a[0], s.b[0]) + r) / CELL); i++) for (let j = Math.floor((Math.min(s.a[2], s.b[2]) - r) / CELL); j <= Math.floor((Math.max(s.a[2], s.b[2]) + r) / CELL); j++) { const k = i * 8192 + j; grids.forEach((g, e) => { if (s.era === undefined || s.era === e) (g.get(k) ?? g.set(k, []).get(k)!).push(s); }); }
}
const NONE: Shape[] = [];
export const shapesAt = (x: number, z: number): readonly Shape[] => grids[ERA.now].get(Math.floor(x / CELL) * 8192 + Math.floor(z / CELL)) ?? NONE;

/** 到一個形狀表面的距離，裡面為負。 */
export function away(s: Shape, x: number, y: number, z: number): number {
  if (s.box) { const c = Math.cos(s.ry!), n = Math.sin(s.ry!), dx = x - s.a[0], dz = z - s.a[2], u = Math.abs(c * dx - n * dz) - s.box[0], v = Math.abs(y - s.a[1]) - s.box[1], w = Math.abs(n * dx + c * dz) - s.box[2]; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0); }
  if (s.flat) { const k = s.flat, u = x - s.a[0], v = (y - s.a[1]) / k, w = z - s.a[2], q = Math.hypot(u, v, w); return (q - s.ra) * (q < 1e-6 ? k : Math.hypot(u, v * k, w) / q); }
  const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], dz = s.b[2] - s.a[2], t = clamp(((x - s.a[0]) * dx + (y - s.a[1]) * dy + (z - s.a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1);
  return Math.hypot(x - s.a[0] - dx * t, y - s.a[1] - dy * t, z - s.a[2] - dz * t) - s.ra - (s.rb - s.ra) * t;
}
/** 到最近表面的距離，含地面。 */
export function field(x: number, y: number, z: number): number {
  const e = 0.35, h = wild(x, z), hole = isDeep(x) ? -99 : gap(x, y, z);
  // 人在洞裡時，地表的坡度用不到
  if (hole > 0 && y < h) { let d = hole; for (const s of shapesAt(x, z)) d = Math.min(d, away(s, x, y, z)); return d; }
  const gx = (wild(x + e, z) - wild(x - e, z)) / (2 * e), gz = (wild(x, z + e) - wild(x, z - e)) / (2 * e), pit = isDeep(x) ? null : wellAt(x, z, 1.6);
  let d = pit ? Math.max(y - pit.y, SHAFT.r + 0.3 - Math.hypot(x - pit.x, z - pit.z)) : (y - h) / Math.sqrt(1 + gx * gx + gz * gz);
  d = Math.max(d, hole);
  for (const s of shapesAt(x, z)) d = Math.min(d, away(s, x, y, z));
  return isDeep(x) ? Math.min(d, roofGap(x, y, z)) : d;
}
/** 在高度 y 時腳下的那一層地：在洞裡是洞底，否則是地表。 */
export const soil = (x: number, z: number, y: number): number => (isDeep(x) ? wild(x, z) : floorIn(x, z, y, wild(x, z)));
/** 腳下的地表在這裡是不是破的：植物問這個，才不會浮在天井上面。 */
export const opened = (x: number, z: number): boolean => hollowNear(x, z) && [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([a, b]) => gap(x + a!, wild(x + a!, z + b!) - 0.1, z + b!) > 0);
/** 身在哪個洞裡。 */
export const hollowOf = (x: number, y: number, z: number): Hollow | null => (isDeep(x) ? null : hollowAt(x, y, z, wild(x, z)));
/** 表面朝外的方向。 */
export function outward(x: number, y: number, z: number, f: (x: number, y: number, z: number) => number = field): V3 {
  const e = 0.08, a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1;
  return [a / l, b / l, c / l];
}
/** 這個位置正上方或腳下、可以站上去的形狀頂面；沒有就回傳 null。 */
export function topOf(s: Shape, x: number, z: number): number | null {
  if (s.box) { const c = Math.cos(s.ry!), n = Math.sin(s.ry!), dx = x - s.a[0], dz = z - s.a[2]; return Math.abs(c * dx - n * dz) < s.box[0] && Math.abs(n * dx + c * dz) < s.box[2] ? s.a[1] + s.box[1] : null; }
  if (s.flat) { const q = (x - s.a[0]) ** 2 + (z - s.a[2]) ** 2, r = s.ra * s.ra; return q < r * 0.94 ? s.a[1] + Math.sqrt(r - q) * s.flat : null; }
  const dx = s.b[0] - s.a[0], dz = s.b[2] - s.a[2], l = dx * dx + dz * dz, t = l > 0.01 ? clamp(((x - s.a[0]) * dx + (z - s.a[2]) * dz) / l, 0, 1) : 1, r = s.ra + (s.rb - s.ra) * t, d = Math.hypot(x - s.a[0] - dx * t, z - s.a[2] - dz * t);
  if (d >= r * 0.97) return null;
  // 斜著的圓柱，垂直方向的截面比較長
  const dy = s.b[1] - s.a[1], tilt = Math.sqrt(1 + (dy * dy) / Math.max(l, 0.01));
  return s.a[1] + dy * t + Math.sqrt(r * r - d * d) * (l > 0.01 ? tilt : 1);
}
/** 四座城門：名稱、位置、城牆方向、往外的方向。 */
export const GATES: { name: string; x: number; z: number; yaw: number; out: [number, number] }[] = [
  { name: '草原門', x: SIZE.x1 + 0.5, z: -3, yaw: 90, out: [1, 0] }, { name: '根門', x: 72, z: SIZE.z0 - 0.5, yaw: 0, out: [0, -1] }, { name: '水門', x: 62, z: SIZE.z1 + 0.5, yaw: 0, out: [0, 1] }, { name: '林門', x: SIZE.x0 - 0.5, z: -33, yaw: 90, out: [-1, 0] },
];
