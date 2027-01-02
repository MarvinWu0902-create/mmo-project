import { stand } from './roam.ts';
import { clamp, type V3 } from './vec.ts';
import { beyond, DRAFTS, HILLS, PILLARS, RING, ROOTS, SHROOMS, trail, WATER, wild } from './wild.ts';

/** 有名字的地方。走到附近才會寫上地圖。 */
export interface Place { id: string; name: string; x: number; z: number; r: number; /** 至少要站這麼高才算到，用在根頂與山頂。 */ y?: number; /** 不能高過這裡才算到，用在山裡面的洞。 */ top?: number }
export const PLACES: Place[] = [
  { id: 'crown', name: '斷冠', x: 130, z: -462, r: 70, y: 420 },
  { id: 'wind', name: '望風丘', x: 300, z: 150, r: 20 }, { id: 'fingers', name: '三指岩', x: 361, z: -83, r: 27 }, { id: 'cross', name: '橫渡根', x: 366, z: -18, r: 24, y: 24 }, { id: 'knee', name: '膝蓋拱', x: 258, z: -46, r: 17 },
  { id: 'fang', name: '獨牙', x: 252, z: 262, r: 19, y: 34 }, { id: 'circle', name: '舊環', x: -70, z: -290, r: 33 }, { id: 'climb', name: '攀天根的盡頭', x: -52, z: -270, r: 13, y: 66 }, { id: 'pith', name: '髓門', x: 130, z: -420, r: 24 },
  { id: 'watch', name: '望城台', x: 322, z: -246, r: 36, y: 28 }, { id: 'caps', name: '巨蕈林', x: -258, z: 62, r: 40 }, { id: 'mother', name: '母根之巔', x: -182, z: 62, r: 26, y: 46 }, { id: 'table', name: '林中石台', x: -190, z: 20, r: 22, y: 18 },
  { id: 'deep', name: '深林孤石', x: -205, z: -205, r: 32, y: 26 }, { id: 'mirror', name: '鏡水心', x: 105, z: 365, r: 26 }, { id: 'span', name: '水上根', x: 88, z: 340, r: 20, y: 20 }, { id: 'south', name: '南台', x: -40, z: 300, r: 28, y: 20 },
  { id: 'top', name: '高地之頂', x: 508, z: 10, r: 40 }, { id: 'broken', name: '斷柱', x: 171, z: -247, r: 20 }, { id: 'snap', name: '斷根口', x: 251, z: 218, r: 9, y: 32 },
  { id: 'wellA', name: '林井', x: -140, z: -160, r: 13 }, { id: 'wellB', name: '高井', x: 470, z: 40, r: 13 }, { id: 'wellC', name: '草井', x: -130, z: 280, r: 13 },
  { id: 'hollow', name: '含聲洞', x: -205, z: -204, r: 12, top: 18 }, { id: 'throat', name: '風喉', x: 408, z: 100, r: 7, top: 22 }, { id: 'tooth', name: '空牙', x: 253, z: 262, r: 8, top: 15 },
  { id: 'spire', name: '塔腹', x: 2300, z: 0, r: 60 }, { id: 'old', name: '昨日街', x: 3200, z: 24, r: 24 }, { id: 'lookout', name: '觀天樓', x: 3250, z: -76, r: 14 },
  { id: 'under', name: '根底', x: 1500, z: 0, r: 185 }, { id: 'bones', name: '巨獸之骨', x: 1440, z: 4, r: 17 }, { id: 'lake', name: '底湖', x: 1552, z: 48, r: 14 }, { id: 'gate', name: '髓門', x: 1500, z: -138, r: 15 },
];
/** 根粒藏身的方式。 */
export type GrainKind = 'stone' | 'petal' | 'chime' | 'ring' | 'bowl' | 'glow';
export interface Grain { id: string; kind: GrainKind; at: V3; /** 其他相關的位置：花會去的地方、空中的光圈、缺的那顆石頭。 */ more: V3[] }
const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
const up = (x: number, z: number): V3 => [x, stand(x, z, 400), z];
const even = (x: number, z: number, r: number): boolean => { const y = wild(x, z); for (let k = 0; k < 8; k++) if (Math.abs(wild(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r) - y) > r * 0.3) return false; return y > WATER + 0.3 && Math.abs(stand(x, z, 400) - y) < 0.05; };
/** 在附近找一塊平地。 */
export function plain(x: number, z: number, r = 2.4): [number, number] { for (let k = 0; k < 260; k++) { const a = k * 2.4, d = Math.sqrt(k) * 2.2, u = x + Math.cos(a) * d, w = z + Math.sin(a) * d; if (beyond(u, w) > 10 && trail(u, w) > 2.5 && even(u, w, r)) return [u, w]; } return [x, z]; }
export const GRAINS: Grain[] = (() => {
  const out: Grain[] = [], add = (kind: GrainKind, at: V3, more: V3[] = []) => out.push({ id: `${kind}${out.filter((g) => g.kind === kind).length}`, kind, at, more });
  // 一顆不該在那裡的石頭：山頂、傘頂、根的最高處、柱頂
  for (const [x, z, r, , k] of HILLS) if (k === 'mesa' && Math.hypot(x + 70, z + 290) > 20) add('stone', up(x + r * 0.2, z - r * 0.15));
  for (const [x, z, r] of SHROOMS) add('stone', up(x + r * 0.15, z));
  for (const q of ROOTS) if (q.r0 > 3.5) { const t = q.pts.reduce((a, b) => (b[1] > a[1] ? b : a)); add('stone', up(t[0], t[2])); }
  for (const [x, z, , h, u, v] of PILLARS) if (h > 10.4 && Math.hypot(u, v) < 4) add('stone', up(x + u, z + v));
  // 走近就會換地方的花
  for (const [x, z] of [[262, 70], [-60, 120], [40, -160], [300, -170], [150, 250]] as const) { const p = plain(x, z), list: V3[] = []; for (let k = 0; k < 5; k++) { const a = hash(x + k) * 1.6 + k * 0.5 + hash(z) * 6.28, prev = k ? list[k - 1]! : up(...p), q = plain(prev[0] + Math.cos(a) * 9, prev[2] + Math.sin(a) * 9, 1); list.push(up(...q)); } add('petal', up(...p), list); }
  // 木鈴：敲響之後，空中會出現一圈光，滑翔穿過去
  DRAFTS.forEach(([x, z, r, top], i) => { const a = hash(i + 3) * 6.28, p = plain(x + Math.cos(a) * (r + 5), z + Math.sin(a) * (r + 5), 1.2), base = wild(x, z); let b = hash(i + 40) * 6.28, q: V3 = [x, 0, z]; for (let k = 0; k < 12; k++, b += 0.55) { const u = x + Math.cos(b) * 46, w = z + Math.sin(b) * 46; if (Math.hypot(u - RING.x, w - RING.z) < 430 && beyond(u, w) > 12 && stand(u, w, 400) < base + (top - base) * 0.45) { q = [u, base + (top - base) * 0.66, w]; break; } } if (q[1]) add('chime', up(...p), [q]); });
  // 圍成一圈的石頭少了一顆
  for (const [x, z] of [[240, 20], [90, 170], [-40, -130], [330, 130], [210, -210], [-120, 220], [420, -120]] as const) { const p = plain(x, z, 2.8), a = hash(x * 3 + z) * 6.28, b = a + 1 + hash(x) * 3, q = plain(p[0] + Math.cos(b) * (7 + 5 * hash(z)), p[1] + Math.sin(b) * (7 + 5 * hash(z)), 0.7), y = wild(...p); add('ring', [p[0], y, p[1]], [[p[0] + Math.cos(a) * 1.7, wild(p[0] + Math.cos(a) * 1.7, p[1] + Math.sin(a) * 1.7), p[1] + Math.sin(a) * 1.7], up(...q)]); }
  // 一排供碗，有一個是空的
  for (const [x, z] of [[-84, -276], [172, -238], [120, -404], [30, 388], [-214, 46]] as const) add('bowl', up(...plain(x, z, 1.4)));
  // 只在凝時出現的小光
  for (const [x, z] of [[-170, -40], [-250, 120], [-290, -10], [-220, -120], [80, 350], [140, 380], [470, -40], [20, 250], [300, 40]] as const) add('glow', up(...plain(x, z, 1)));
  // 每個洞裡各藏一顆：池子後面、窗邊的角落、爬到一半的蕈架上
  for (const [x, y, z] of [[-223.8, -9.4, -196.4], [393.4, 12.6, 85.6], [246.8, 21.2, 270.6]] as const) add('stone', [x, stand(x, z, y + 0.6), z]);
  return out;
})();
/** 每找到幾顆根粒，氣息就變長一些。 */
export const PER_BREATH = 4;
export const breathOf = (n: number): number => 1 + 0.16 * Math.floor(n / PER_BREATH);

/** 走過的地方才會畫在地圖上。站得越高，看得越遠。 */
export const MAP_CELL = 20, MAP_N = 54;
export function reveal(seen: Uint8Array, x: number, y: number, z: number): boolean {
  const high = y - Math.max(0, wild(x, z) * 0.35), r = 62 + clamp(high, 0, 60) * 3.1, x0 = RING.x - (MAP_N * MAP_CELL) / 2, z0 = RING.z - (MAP_N * MAP_CELL) / 2; let fresh = false;
  const n = Math.ceil(r / MAP_CELL), ci = Math.floor((x - x0) / MAP_CELL), cj = Math.floor((z - z0) / MAP_CELL);
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) if (i >= 0 && j >= 0 && i < MAP_N && j < MAP_N && Math.hypot(x0 + (i + 0.5) * MAP_CELL - x, z0 + (j + 0.5) * MAP_CELL - z) < r && !seen[j * MAP_N + i]) { seen[j * MAP_N + i] = 1; fresh = true; }
  return fresh;
}
