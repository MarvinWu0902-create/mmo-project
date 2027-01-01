/** 根前城的地勢與水路。畫面與規則用同一份公式。 */
export const SIZE = { x0: -13, x1: 217, z0: -108, z1: 122 };
/** 手工製作的餘燈街角，生成時避開。 */
export const CORNER = { x0: -13, x1: 20, z0: -6, z1: 24 };
export const HILL = { x: 165, z: -31, h: 11 }, SQUARE = { x: 78, z: 33, r: 20 }, PARK = { x: 165, z: 72, r: 21 };
export const BRIDGES = [-78, -30, 22, 74];
const mix = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 運河中線的 x。河道會彎。 */
export function canal(z: number): number { return 103.5 + 7 * (1 - Math.cos((z - 22) / 34)); }
/** 地面高度：燈堂山、南邊的舊根坡、北邊的麥丘；街角、廣場與河岸保持平坦。 */
export function land(x: number, z: number): number {
  const hill = HILL.h * (1 - mix(13, 50, Math.hypot(x - HILL.x, z - HILL.z)));
  const south = 5.2 * mix(-44, -92, z) * (0.75 + 0.25 * Math.sin(x * 0.055 + 1)), north = 3.6 * mix(44, 96, z) * (0.6 + 0.4 * Math.sin(x * 0.05 + 4.2));
  const roll = 0.55 * Math.sin(x * 0.07 + 2) * Math.sin(z * 0.08);
  const calm = mix(6, 24, Math.abs(x - canal(z))) * mix(20, 38, Math.hypot(x - SQUARE.x, z - SQUARE.z)) * mix(0, 16, Math.hypot(Math.max(CORNER.x0 - x, 0, x - CORNER.x1 - 5), Math.max(CORNER.z0 - 4 - z, 0, z - CORNER.z1 - 3)));
  return Math.max(0, hill + (south + north + roll + 0.55) * calm);
}

export interface Street { name: string; w: number; line: [number, number][] }
const spiral = (deg: number): [number, number] => { const a = (deg * Math.PI) / 180, r = 36 - (21 * (deg - 125)) / 325; return [HILL.x + Math.cos(a) * r, HILL.z + Math.sin(a) * r]; };
/** 橋頭的座標。 */
export const head = (z: number, s: number): [number, number] => [canal(z) + s * 7.4, z];
const bank = (s: number): [number, number][] => { const out: [number, number][] = []; for (let z = -102; z <= 117; z += 9) if (BRIDGES.every((b) => Math.abs(b - z) > 4.5)) out.push(head(z, s)); for (const b of BRIDGES) out.push(head(b, s)); return out.sort((a, b) => a[1] - b[1]); };
/** 街道由人決定走向，共用的座標就是路口。 */
const PLAN: [string, number, [number, number][]][] = [
  ['長街', 6, [[16, 13.6], [24, 13.6], [36, 9], [50, 12], [60, 22]]],
  ['橋頭街', 5, [[95, 24], head(22, -1)]],
  ['東市街', 5, [head(22, 1), [122, 24], [134, 12], [144.3, -1.5]]],
  ['燈堂坡道', 4.4, Array.from({ length: 14 }, (_, i) => spiral(125 + i * 25))],
  ['百階', 3.2, [[134, 12], [149, 11], [158, 2], [163, -9], [165, -18]]],
  ['石階巷', 2.8, [[160, -76], [163, -66], spiral(275)]],
  ['鐵砧街', 5, [[36, 9], [34, -4], [40, -18], [52, -30], [66, -38], [82, -35], head(-30, -1)]],
  ['炭火路', 4.4, [head(-30, 1), [124, -40], [127, -56], [140, -70], [160, -76], [188, -73], [205, -58], [210, -32], [207, -4], [198, 16], [180, 29], [160, 33], [142, 31], [122, 24]]],
  ['晾衣巷', 3.2, [[6.9, -10], [18, -14], [28, -11], [34, -4]]],
  ['西牆巷', 3.4, [[6.9, -10], [-4, -17], [-8, -31], [-4, -48], [8, -60], [24, -66], [40, -62], [50, -46], [52, -30]]],
  ['落葉巷', 3.8, [[24, -66], [30, -82], [46, -93], [66, -95], [84, -87], head(-78, -1)]],
  ['樹瘤巷', 3, [[66, -38], [63, -54], [71, -72], [66, -95]]],
  ['舊根路', 4, [head(-78, 1), [130, -84], [143, -94], [164, -97], [186, -90], [205, -58]]],
  ['窄巷', 2.6, [[127, -56], [131, -70], [130, -84]]],
  ['麥香街', 4.6, [[62, 46], [52, 53], [38, 52], [22, 45], [6, 40], [-6, 36]]],
  ['穀倉路', 3.8, [[-6, 36], [-9, 50], [-3, 64], [10, 73], [26, 74], [40, 82], [57, 79], [76, 71], head(74, -1)]],
  ['貓尾巷', 2.8, [[38, 52], [36, 66], [40, 82]]],
  ['爐灰巷', 2.8, [[91, 50], [86, 61], [76, 71]]],
  ['北坡路', 3.8, [[26, 74], [17, 90], [28, 105], [49, 111], [71, 106], [86, 95], head(97, -1)]],
  ['風車路', 4.2, [head(74, 1), [128, 77], [134, 93], [150, 107], [173, 111], [194, 103], [207, 85], [205, 61], [202, 38], [198, 16]]],
  ['布市街', 4, [[122, 24], [126, 44], [124, 60], [128, 77]]],
  ['園邊路', 3.2, [[128, 77], [140, 72], [147, 72]]],
  ['園東路', 3.2, [[183, 72], [194, 68], [205, 61]]],
  ['鐘匠巷', 3, [[160, 33], [163, 42], [165, 54]]],
  ['補鞋巷', 2.8, [[180, 29], [186, 44], [202, 38]]],
  ['西河岸', 3.6, bank(-1)],
  ['東河岸', 3.6, bank(1)],
];
/** 平滑曲線，每段保留原本的控制點。 */
function smooth(p: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i - 1] ?? p[i]!, b = p[i]!, c = p[i + 1]!, d = p[i + 2] ?? c, n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3.6));
    for (let k = 0; k < n; k++) { const t = k / n, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); out.push([f(0), f(1)]); }
  }
  out.push(p[p.length - 1]!);
  return out;
}
export const STREETS: Street[] = PLAN.map(([name, w, pts]) => ({ name, w, line: smooth(pts) }));

/** 分區。每一區的建材、屋頂與生活都不同。 */
export type Style = 'gate' | 'craft' | 'river' | 'lamp' | 'wheat' | 'root' | 'tower';
export interface Zone { name: string; style: Style; sound: 'market' | 'water' | 'craft' | 'garden' | 'quiet' }
export function zoneAt(x: number, z: number): Zone {
  if (x < CORNER.x1 && z > CORNER.z0 && z < CORNER.z1) return { name: '餘燈街角', style: 'gate', sound: 'quiet' };
  if (Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r + 1) return { name: '根心廣場', style: 'gate', sound: 'market' };
  if (Math.hypot(x - PARK.x, z - PARK.z) < PARK.r) return { name: '根鬚園', style: 'wheat', sound: 'garden' };
  if (Math.abs(x - canal(z)) < 21) return { name: '河岸區', style: 'river', sound: 'water' };
  if (Math.hypot(x - HILL.x, z - HILL.z) < 43) return { name: '燈堂坡', style: 'lamp', sound: 'quiet' };
  if (z < -58) return { name: '舊根里', style: 'root', sound: 'quiet' };
  if (x < canal(z)) return z < -8 ? { name: '鐵砧區', style: 'craft', sound: 'craft' } : z > 36 ? { name: '麥香區', style: 'wheat', sound: 'garden' } : { name: '城門區', style: 'gate', sound: 'quiet' };
  if (z > 84 && x < 178) return { name: '染坊里', style: 'craft', sound: 'craft' };
  return { name: '東牆邊', style: 'tower', sound: 'quiet' };
}
