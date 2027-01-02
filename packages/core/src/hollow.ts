import { clamp, type V3 } from './vec.ts';
import type { Shape } from './wild.ts';

/** 山壁裡的洞：從實心的地形裡扣掉的空間。這個檔不讀地形（地表高度由呼叫的人給），載入順序才不會打結。 */
export type HollowId = 'lone' | 'throat' | 'tooth';
/** 剖面：拱、穹、直筒、往上收窄的縫。 */
export type Arch = 'arch' | 'dome' | 'drum' | 'slit';
/** 地板中線上的一點：位置、半寬、高。 */
export type Node = [x: number, y: number, z: number, r: number, h: number];
/** 一條廊或一間廳：沿著地板中線走的空間；只有一點就是廳。open 的一路開到天上。 */
export interface Hall { way: Node[]; arch: Arch; open?: boolean }
/** 洞口：在地表上的位置與半徑。地形畫面在這個圓裡換成洞自己的細網格。 */
export interface Mouth { id: string; x: number; z: number; r: number; /** 門檻的高度；從外面走進去的方向。 */ y: number; yaw: number; kind: 'door' | 'sky' | 'sill' }
export interface Hollow { id: HollowId; name: string; halls: Hall[]; mouths: Mouth[]; /** 走得通的路線，從這一頭到那一頭。 */ ways: V3[][]; /** 中央，用來決定什麼時候蓋、什麼時候收。 */ at: V3; reach: number }
const run = (arch: Arch, way: Node[], open = false): Hall => ({ way, arch, open });
const room = (arch: Arch, x: number, y: number, z: number, r: number, h: number, open = false): Hall => ({ way: [[x, y, z, r, h]], arch, open });

export const HOLLOWS: Hollow[] = [
  // 含聲洞：水往山裡流。大廳有天光，水從地板的洞落到下面那一層
  { id: 'lone', name: '含聲洞', at: [-207, 2, -203], reach: 52, halls: [
    run('arch', [[-170.5, 3.4, -180.5, 2.7, 3.5], [-178, 3.1, -182.5, 2.5, 3.2], [-185, 2.5, -188, 2.1, 2.9], [-189.5, 1.7, -193, 2.8, 4.6], [-193, 1.2, -196.6, 3.4, 6], [-197, 1.2, -200, 4, 7]]),
    room('dome', -205, 1.2, -204, 13, 18), room('drum', -203, 1.2, -199, 3.8, 99, true),
    run('arch', [[-211, 1.2, -212.5, 3.2, 6], [-213, 1.3, -215.4, 2.9, 5.2], [-217.5, 4.4, -222.6, 2.3, 4.2], [-222, 7.6, -232, 2.4, 3.8], [-226, 10.3, -245, 2.8, 4.2]]),
    room('drum', -213, -9.4, -196.5, 2.9, 13), room('dome', -218, -9.4, -193, 8.5, 7.2),
    run('arch', [[-224.4, -9.4, -190.4, 2.8, 4.4], [-226.8, -9.3, -188.4, 2.5, 3.8], [-230, -6.6, -183.6, 2, 3.1], [-235, -2.6, -184, 2, 2.9], [-239.5, 1.4, -189.5, 2.3, 3.2], [-246.8, 3.3, -189.5, 2.7, 3.8]]),
  ], mouths: [
    { id: 'lone-e', x: -175.5, z: -181.5, r: 6.4, y: 3.4, yaw: 1.4, kind: 'door' }, { id: 'lone-n', x: -224.5, z: -240, r: 6.4, y: 10.3, yaw: 3.5, kind: 'door' }, { id: 'lone-w', x: -244.6, z: -189.5, r: 6.6, y: 3.4, yaw: -1.57, kind: 'door' }, { id: 'lone-sky', x: -203, z: -199, r: 6.2, y: 36, yaw: 0, kind: 'sky' },
  ], ways: [
    [[-165, 3, -179.5], [-170.5, 3.4, -180.5], [-178, 3.1, -182.5], [-185, 2.5, -188], [-189.5, 1.7, -193], [-193, 1.2, -196.6], [-197, 1.2, -200], [-204, 1.2, -207], [-213, 1.3, -215.4], [-217.5, 4.4, -222.6], [-222, 7.6, -232], [-226, 10.3, -245], [-228, 10, -249]],
    [[-217, -9.4, -189.8], [-224, -9.4, -189.8], [-226.8, -9.3, -188.4], [-230, -6.6, -183.6], [-235, -2.6, -184], [-239.5, 1.4, -189.5], [-249, 3.4, -189.5], [-253, 3, -189.5]],
  ] },
  // 風喉：又窄又高的縫，風從這裡過。中段有一扇朝著城的窗，盡頭在上一階
  { id: 'throat', name: '風喉', at: [412, 14, 104], reach: 52, halls: [
    run('slit', [[375, 6, 121, 2.5, 8], [384, 6.6, 119.5, 2.2, 10.5], [392, 7.4, 114, 1.9, 12], [397, 8.4, 106.5, 2.2, 13], [404, 9.4, 101, 3.2, 14]]),
    room('dome', 408, 9.6, 100, 6.8, 15), run('slit', [[403, 9.8, 95, 1.1, 99], [414, 9.8, 105, 1.1, 99]], true),
    run('arch', [[401.6, 9.6, 93.6, 1.9, 3.6], [396, 11.9, 88.8, 1.7, 2.7], [390, 13.5, 85, 2.3, 3.4], [381, 13.7, 82.5, 2.4, 3.6]]),
    run('slit', [[413, 9.6, 104, 2.4, 9], [415.4, 9.7, 106.4, 2.3, 8.6], [422, 12.6, 113, 2, 8], [430, 16, 117.5, 2, 7], [438, 19.4, 117, 2.2, 7.5], [446, 23, 109.5, 2.3, 7], [444, 26, 100, 2.4, 6], [435.8, 27.3, 94.6, 2.7, 5.5]]),
  ], mouths: [
    { id: 'throat-w', x: 380.5, z: 120, r: 8, y: 6, yaw: -1.57, kind: 'door' }, { id: 'throat-ear', x: 385.5, z: 83.5, r: 6, y: 13.6, yaw: -1.4, kind: 'sill' }, { id: 'throat-e', x: 437.4, z: 95.6, r: 7, y: 27.2, yaw: -2.16, kind: 'door' }, { id: 'throat-sky', x: 408.5, z: 100, r: 10.5, y: 29, yaw: 0, kind: 'sky' },
  ], ways: [[[370, 6, 121.5], [375, 6, 121], [384, 6.6, 119.5], [392, 7.4, 114], [397, 8.4, 106.5], [404, 9.4, 101], [415.4, 9.7, 106.4], [422, 12.6, 113], [430, 16, 117.5], [438, 19.4, 117], [446, 23, 109.5], [444, 26, 100], [435, 27.2, 94], [430, 27.5, 91]], [[408, 9.6, 100], [401.6, 9.6, 93.6], [396, 11.9, 88.8], [390, 13.5, 85], [387.5, 13.6, 84.2]]] },
  // 空牙：獨牙裡面是空的。三層錯開的筒，一層一層往上爬，從牙尖出來
  { id: 'tooth', name: '空牙', at: [252, 16, 260], reach: 40, halls: [
    run('arch', [[276.2, -0.2, 243.9, 2.4, 3.4], [271, 0, 247.5, 2.3, 3.2], [264, 0.7, 253, 1.9, 2.8], [259, 1.1, 257, 2.6, 4.4]]),
    room('drum', 253, 1.2, 262, 8, 15.5), room('drum', 247.5, 12.5, 265.5, 6, 15.5), room('drum', 253, 24.5, 260, 5, 10), room('drum', 248, 28.5, 257.5, 3.2, 99, true),
  ], mouths: [{ id: 'tooth-e', x: 274.4, z: 245, r: 6, y: -0.3, yaw: 2.17, kind: 'door' }, { id: 'tooth-sky', x: 248, z: 257.5, r: 5.4, y: 39, yaw: 0, kind: 'sky' }],
  ways: [[[281, -0.5, 240.5], [277.5, -0.4, 243], [271, 0, 247.5], [264, 0.7, 253], [259, 1.1, 257], [253, 1.2, 262]]] },
];

/** 立體的平滑雜訊，-1 到 1。 */
const hash = (i: number, j: number, k: number): number => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function grain3(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w);
  const f = (q: number) => (hash(i, j, q) * (1 - a) + hash(i + 1, j, q) * a) * (1 - b) + (hash(i, j + 1, q) * (1 - a) + hash(i + 1, j + 1, q) * a) * b;
  return (f(k) * (1 - c) + f(k + 1) * c) * 2 - 1;
}
/** 洞壁的起伏，每個洞一種：濕洞是圓的鼓包，風喉是一層一層的，空牙是直的溝。 */
function rough(id: HollowId, x: number, y: number, z: number): number {
  if (id === 'lone') return 0.5 * grain3(x / 3.4, y / 2.8, z / 3.4) + 0.12 * grain3(x / 1.3, y / 1.3, z / 1.3);
  if (id === 'throat') return 0.2 * Math.sin(y * 2.3 + 1.6 * grain3(x / 9, 3, z / 9)) + 0.3 * grain3(x / 5, y / 6, z / 5);
  return 0.42 * grain3(x / 1.9, y / 14, z / 1.9) + 0.15 * grain3(x / 4, y / 3, z / 4);
}
/** 地板的起伏，走起來才不像鋪過。 */
const lump = (x: number, z: number): number => 0.14 * grain3(x / 2.6, 9, z / 2.6);

/** 剖面在高度 v（0 到 1）時剩多寬；離中線 u（0 到 1）時有多高。兩個互為反函數。 */
const wide = (k: Arch, v: number): number => { if (v <= 0) return 1; if (v >= 1) return 0; if (k === 'dome') return Math.sqrt(1 - v * v); if (k === 'slit') return v < 0.25 ? 1 : 1 - ((v - 0.25) / 0.75) ** 1.4; const s = k === 'drum' ? 0.86 : 0.5; return v < s ? 1 : Math.sqrt(1 - ((v - s) / (1 - s)) ** 2); };
const tall = (k: Arch, u: number): number => { if (u >= 1) return 0; if (u <= 0) return 1; if (k === 'dome') return Math.sqrt(1 - u * u); if (k === 'slit') return 0.25 + 0.75 * (1 - u) ** (1 / 1.4); const s = k === 'drum' ? 0.86 : 0.5; return s + (1 - s) * Math.sqrt(1 - u * u); };

/** 一段中線；一格裡同一條廊的幾段放在一起，轉彎與坡度才接得順。 */
interface Bit { a: Node; b: Node; dx: number; dz: number; l: number }
interface Cut { s: Hall; id: HollowId; bits: Bit[] }
const CELL = 8, grid = new Map<number, Cut[]>(), key = (i: number, j: number): number => i * 8192 + j;
for (const w of HOLLOWS) for (const s of w.halls) for (let n = 0; n < Math.max(1, s.way.length - 1); n++) {
  const a = s.way[n]!, b = s.way[n + 1] ?? a, dx = b[0] - a[0], dz = b[2] - a[2], r = Math.max(a[3], b[3]) + 2.5, bit: Bit = { a, b, dx, dz, l: dx * dx + dz * dz || 1 };
  for (let i = Math.floor((Math.min(a[0], b[0]) - r) / CELL); i <= Math.floor((Math.max(a[0], b[0]) + r) / CELL); i++) for (let j = Math.floor((Math.min(a[2], b[2]) - r) / CELL); j <= Math.floor((Math.max(a[2], b[2]) + r) / CELL); j++) { const k = key(i, j), l = grid.get(k) ?? grid.set(k, []).get(k)!, c = l.find((q) => q.s === s); if (c) c.bits.push(bit); else l.push({ s, id: w.id, bits: [bit] }); }
}
const at = (x: number, z: number): Cut[] | undefined => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
/** 這一點在這條廊的哪裡：離中線多遠、半寬、地板、高。 */
const P = { d: 0, r: 0, f: 0, h: 0 };
function place(c: Cut, x: number, z: number): typeof P {
  let m = 1e9, w = 0; P.r = P.f = P.h = 0;
  for (const q of c.bits) {
    const t = clamp(((x - q.a[0]) * q.dx + (z - q.a[2]) * q.dz) / q.l, 0, 1), d = Math.hypot(x - q.a[0] - q.dx * t, z - q.a[2] - q.dz * t);
    if (d < m) m = d; const k = c.bits.length > 1 ? Math.exp(-4 * d) + 1e-12 : 1; w += k; P.f += k * (q.a[1] + (q.b[1] - q.a[1]) * t); P.r += k * (q.a[3] + (q.b[3] - q.a[3]) * t); P.h += k * (q.a[4] + (q.b[4] - q.a[4]) * t);
  }
  P.d = m; P.f /= w; P.r /= w; P.h /= w; return P;
}
/** 這根直柱裡洞的最低與最高；畫面用來決定要算哪一段。 */
export function spanAt(x: number, z: number, pad = 1.2): [number, number] | null { const l = at(x, z); if (!l) return null; let a = 1e9, b = -1e9; for (const c of l) { const { d, r, f, h } = place(c, x, z); if (d > r + pad) continue; a = Math.min(a, f); b = Math.max(b, f + (c.s.open ? 60 : h)); } return b > a ? [a, b] : null; }
/** 附近有沒有洞。大部分的地方沒有，先問這個最便宜。 */
export const hollowNear = (x: number, z: number): boolean => at(x, z) !== undefined;
/** 到洞壁的距離：裡面為正、外面為負；附近沒有洞時是 -99。 */
export function gap(x: number, y: number, z: number): number {
  const l = at(x, z); if (!l) return -99;
  let best = -99, q = 0, g = 0, set = false;
  for (const c of l) {
    const { s, id } = c, { d, r, f, h } = place(c, x, z); if (d > r + 2.5) continue;
    if (!set) { set = true; q = rough(id, x, y, z); g = lump(x, z); }
    const e = d - q, v = (y - f) / h; let k = r * (s.open ? 1 : wide(s.arch, v)) - e;
    if (!s.open) { const up = f + h * tall(s.arch, e / r) - y; k = k > 0 && up > 0 ? Math.min(k, up) : Math.max(Math.min(k, 0), Math.min(up, 0)); }
    k = Math.min(k, y - f - g); if (k > best) best = k;
  }
  return best;
}
const PAD = 0.5, STEP = 0.45;
/** 站在高度 y 時，這根直柱裡腳下的洞底與頭上的洞頂。h 是地表高度；不在洞裡回傳 null。 */
const S = { floor: 0, roof: 0 };
function shelf(x: number, z: number, y: number, h: number): typeof S | null {
  const l = at(x, z); if (!l) return null;
  const open = gap(x, h, z) > 0; if (!open && y + STEP >= h) return null;
  const from = Math.min(y + STEP, h), to = Math.min(y, h) - 0.25, spans: [number, number][] = [], g = lump(x, z); let lo = 1e9, hi = -1e9;
  for (const c of l) { const s = c.s, { d, r, f, h: t } = place(c, x, z); if (d > r + PAD) continue; spans.push([f + g, s.open ? 1e6 : f + t * tall(s.arch, Math.min(0.97, d / r))]); }
  for (const [a, b] of spans) if (a <= from && b >= to) { lo = Math.min(lo, a); hi = Math.max(hi, b); }
  if (lo > 1e8) return null;
  for (let n = 0; n < spans.length; n++) for (const [a, b] of spans) { if (a < lo && b >= lo) lo = a; if (b > hi && a <= hi) hi = b; }
  S.floor = lo; S.roof = open ? 1e6 : Math.min(hi, h); return S;
}
/** 在高度 y 時腳下的地：在洞裡是洞底，否則是地表。h 是地表高度。 */
export const floorIn = (x: number, z: number, y: number, h: number): number => shelf(x, z, y, h)?.floor ?? h;
/** 頭上還有多高；外面是 99。 */
export function headroom(x: number, z: number, y: number, h: number): number { const q = shelf(x, z, y, h); return q && q.roof < 1e5 ? q.roof - y : 99; }
/** 身在哪個洞裡；h 是地表高度。 */
export function hollowAt(x: number, y: number, z: number, h: number): Hollow | null { const l = at(x, z); return l && y < h + 0.2 && gap(x, y, z) > 0 ? HOLLOWS.find((w) => w.id === l[0]!.id)! : null; }
/** 離洞口多近就算洞口：草、樹、石頭、動物與路上的事都避開。 */
export const mouthAt = (x: number, z: number, pad = 0): Mouth | null => { for (const w of HOLLOWS) { if (Math.hypot(w.at[0] - x, w.at[2] - z) > w.reach + 16 + pad) continue; for (const m of w.mouths) if (Math.hypot(m.x - x, m.z - z) < m.r + pad) return m; } return null; };
/** 洞口被踩出來的那一小片離這裡多遠。門口往外延伸幾步，天井只是不長草，沒有人踩；崖上的窗本來就長不了草。 */
export function worn(x: number, z: number): number {
  let best = 1e9;
  for (const w of HOLLOWS) { if (Math.hypot(w.at[0] - x, w.at[2] - z) > w.reach + 20) continue; for (const m of w.mouths) { if (m.kind === 'sill') continue; if (m.kind === 'sky') { best = Math.min(best, Math.max(1.85, Math.hypot(m.x - x, m.z - z) - m.r + 2.6)); continue; } const ux = Math.sin(m.yaw), uz = Math.cos(m.yaw), k = clamp((x - m.x) * ux + (z - m.z) * uz, 2.4, 9), d = Math.hypot(x - m.x - ux * k, z - m.z - uz * k); best = Math.min(best, Math.max(0, d - 2.2)); } }
  return best;
}
/** 被山包住的程度：洞口是 0，走進去十幾公尺就是 1。聲音、天氣與手上的光都看這個。 */
export function shut(x: number, y: number, z: number, h: number): number {
  const w = hollowAt(x, y, z, h); if (!w) return 0; let d = 99;
  for (const m of w.mouths) d = Math.min(d, m.kind === 'sky' ? Math.hypot(m.x - x, m.z - z) * 1.6 + 5 + Math.max(0, m.y - y - 12) * 0.25 : Math.hypot(m.x - x, m.z - z, (m.y - y) * 2));
  return clamp((d - 2.5) / 11, 0, 1);
}
/** 風喉一陣一陣地過風，空牙隔一陣子吐一口氣。回傳風往哪吹、多快。 */
export const BREATH = { every: 34, last: 11, gust: 17 };
export const exhale = (t: number): number => { const k = (((t % BREATH.every) + BREATH.every) % BREATH.every) / BREATH.last; return k < 1 ? Math.sin(k * Math.PI) ** 0.6 : 0; };
export const inhale = (t: number): number => 0.3 + 0.7 * Math.max(0, Math.sin((t / BREATH.gust) * Math.PI * 2)) ** 2;
/** 氣在空牙裡走的路。 */
const FLUE: V3[] = [[252, 2, 262], [249, 11, 264.5], [249, 15, 264.5], [250.6, 20, 262.6], [250.6, 24.5, 262.4], [249.6, 28, 258.6], [248, 31.5, 257.5], [248, 58, 257.5]];
export function draw(x: number, y: number, z: number, t: number, h: number): V3 | null {
  // 空牙的氣一路吹出牙尖，還會往上衝一段；三層筒錯開，氣也跟著彎
  if (y > 2 && y < 58 && Math.hypot(x - 251, z - 261) < 10 && (y < h ? hollowAt(x, y, z, h)?.id === 'tooth' : Math.hypot(x - 248, z - 257.5) < 4)) {
    const k = exhale(t) * clamp((58 - y) / 8, 0, 1); if (k <= 0) return null;
    let i = 0; while (i + 2 < FLUE.length && FLUE[i + 1]![1] < y) i++; const a = FLUE[i]!, b = FLUE[i + 1]!, q = clamp((y - a[1]) / (b[1] - a[1]), 0, 1); return [clamp((a[0] + (b[0] - a[0]) * q - x) * 0.7, -1, 1), k, clamp((a[2] + (b[2] - a[2]) * q - z) * 0.7, -1, 1)];
  }
  const w = hollowAt(x, y, z, h); if (!w || w.id !== 'throat') return null;
  const k = inhale(t), way = w.ways[0]!; let best = 7, u = 0, v = 0;
  for (let i = 0; i + 1 < way.length; i++) { const a = way[i]!, b = way[i + 1]!, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), q = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (l * l), 0, 1), d = Math.hypot(x - a[0] - dx * q, z - a[2] - dz * q, (y - a[1] - (b[1] - a[1]) * q) * 0.3); if (d < best) { best = d; u = dx / l; v = dz / l; } }
  return best < 7 ? [u * k, 0, v * k] : null;
}

/** 洞裡立體的東西：石筍、蕈架、會彈的菇。畫面在 hollowview.ts。 */
export const SPIKES: { id: HollowId; x: number; y: number; z: number; r: number; h: number }[] = [
  { id: 'lone', x: -198.5, y: 1.2, z: -210, r: 0.95, h: 3.6 }, { id: 'lone', x: -196.8, y: 1.2, z: -208.4, r: 0.55, h: 1.7 }, { id: 'lone', x: -214.6, y: 1.3, z: -205.4, r: 0.8, h: 2.6 }, { id: 'lone', x: -222.6, y: -9.4, z: -196.6, r: 0.7, h: 2.2 }, { id: 'lone', x: -215.2, y: -9.4, z: -187.6, r: 0.9, h: 3 }, { id: 'lone', x: -213.4, y: -9.4, z: -188.6, r: 0.5, h: 1.3 },
];
/** 空牙壁上的蕈架：爬累了可以站上去喘口氣。 */
export const BRACKETS: { x: number; y: number; z: number; r: number }[] = [[258.9, 5.4, 267.2, 1.7], [251.8, 8.6, 269.2, 1.6], [242.3, 17.4, 263, 1.5], [246.6, 21, 270.8, 1.5], [257.2, 28.4, 262.3, 1.3], [245.8, 35, 258.9, 1]].map(([x, y, z, r]) => ({ x: x!, y: y!, z: z!, r: r! }));
export const PUFF = { x: -214.4, y: -9.4, z: -198.3, r: 1.7, t: 0.9, v: 18 };
export const hollowShapes = (): Shape[] => [
  ...SPIKES.map((q): Shape => ({ a: [q.x, q.y - 0.5, q.z], b: [q.x, q.y + q.h, q.z], ra: q.r, rb: 0.12, kind: 'spike' })),
  ...BRACKETS.map((q): Shape => ({ a: [q.x, q.y, q.z], b: [q.x, q.y, q.z], ra: q.r, rb: q.r, flat: 0.22, kind: 'bracket' })),
  { a: [PUFF.x, PUFF.y - 0.5, PUFF.z], b: [PUFF.x, PUFF.y + PUFF.t, PUFF.z], ra: 0.5, rb: 0.4, kind: 'stem' }, { a: [PUFF.x, PUFF.y + PUFF.t, PUFF.z], b: [PUFF.x, PUFF.y + PUFF.t, PUFF.z], ra: PUFF.r, rb: PUFF.r, flat: 0.42, kind: 'cap', bounce: PUFF.v },
];

/** 含聲洞的溪：從洞外的小泉往山裡流，穿過大廳，落進地板的洞。 */
export const BROOK: V3[] = [[-163.5, 3.2, -186.5], [-167, 2.6, -183.6], [-171, 3.1, -181.9], [-178, 3.1, -183.8], [-184.6, 2.5, -188.9], [-189.4, 1.7, -194], [-196.6, 1.2, -201.4], [-202.6, 1.2, -200.6], [-207.6, 1.2, -197.6], [-211.4, 1.2, -196.8]];
/** 下面那一層的池子。 */
export const POOL = { x: -219.6, y: -9.34, z: -193.6, r: 4.4 };
/** 離溪水或池子多遠，以水邊為 1。 */
export function brook(x: number, y: number, z: number): number {
  if (y < -6) return Math.hypot(x - POOL.x, z - POOL.z) / POOL.r; let d = 99;
  for (let i = 0; i + 1 < BROOK.length; i++) { const a = BROOK[i]!, b = BROOK[i + 1]!, dx = b[0] - a[0], dz = b[2] - a[2], k = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - dx * k, z - a[2] - dz * k)); }
  return d / 0.75;
}
