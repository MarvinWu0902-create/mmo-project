import { clamp, type V3 } from './vec.ts';
import { inOld, oldFloor, oldGap } from './old.ts';
import { inSpire, shaftGap, spireFloor } from './spire.ts';
import { noise, type Shape } from './wild.ts';

/** 根底：初環下面的空洞。放在遠處的座標，由三口風井接起來；往下跳會從穹頂落進來，張開葉翼順著風能再上去。 */
export const DEEP = { x: 1500, z: 0, r: 170, lake: { x: 1548, z: 44, r: 50 } };
export interface Well { id: string; name: string; /** 地面上的位置與井口高度。 */ x: number; z: number; y: number; /** 穹頂上的位置。 */ u: number; w: number }
export const WELLS: Well[] = [
  { id: 'wellA', name: '林井', x: -140, z: -160, y: 5.9, u: 1415, w: -62 }, { id: 'wellB', name: '高井', x: 470, z: 40, y: 40.1, u: 1604, w: -22 }, { id: 'wellC', name: '草井', x: -130, z: 280, y: 8.4, u: 1470, w: 112 },
];
/** 井的半徑、地面往下多深會換到另一邊、另一邊的高度。 */
export const SHAFT = { r: 6.4, drop: 40, top: 132 };
const mix = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const isDeep = (x: number): boolean => x > 1200;
export const wellAt = (x: number, z: number, pad = 0): Well | null => WELLS.find((q) => Math.hypot(q.x - x, q.z - z) < SHAFT.r + pad) ?? null;

/** 馱山獸的骨頭：脊椎、十對肋骨與頭骨。牠比上面那一隻大得多。 */
const SPINE = { x: 1440, z: 4, yaw: 0.5, y: 15 };
const bone = (u: number, v: number, y: number): V3 => [SPINE.x + Math.sin(SPINE.yaw) * u + Math.cos(SPINE.yaw) * v, y, SPINE.z + Math.cos(SPINE.yaw) * u - Math.sin(SPINE.yaw) * v];
export const BONES: { a: V3; b: V3; ra: number; rb: number }[] = (() => {
  const out: { a: V3; b: V3; ra: number; rb: number }[] = [], seg = (a: V3, b: V3, ra: number, rb: number) => out.push({ a, b, ra, rb });
  for (let i = 0; i < 12; i++) { const h = (k: number) => SPINE.y + 9.5 * Math.sin(((k + 1.5) / 15) * Math.PI); seg(bone(-38 + i * 6, 0, h(i)), bone(-32 + i * 6, 0, h(i + 1)), 1.9 - Math.abs(i - 5) * 0.12, 1.9 - Math.abs(i - 4) * 0.12); }
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) {
    if ((i === 3 && s > 0) || (i === 7 && s < 0)) continue; // 斷掉的兩根
    const u = -32 + i * 6.4, top = SPINE.y + 9.5 * Math.sin(((i + 2.4) / 15) * Math.PI), w = 13.5 * Math.sin(((i + 2) / 13) * Math.PI) + 3, p: V3[] = [0, 0.3, 0.62, 0.86, 1].map((t) => bone(u + t * 3, s * w * Math.sin(t * 2.5) * 1.15, top * (1 - t * t) - 1.5 * t));
    for (let k = 0; k < 4; k++) seg(p[k]!, p[k + 1]!, 1.05 - k * 0.14, 1.05 - (k + 1) * 0.14);
  }
  return out;
})();
export const SKULL = { at: bone(50, 0, 7.5), r: 9.5 };

/** 從地面一直長到穹頂的根。 */
export const STEMS: { a: V3; b: V3; ra: number; rb: number }[] = ([[1385, 38, 3.4, 9, 6], [1480, -96, 4.2, -8, 10], [1560, -70, 3.0, 12, -6], [1522, 8, 2.6, -6, -9], [1625, 52, 3.8, -10, 8], [1430, 84, 3.1, 7, -10], [1510, 138, 2.8, 10, 4], [1590, 128, 3.5, -12, -8], [1366, -28, 2.7, 8, -7], [1548, -128, 3.3, -6, 9], [1644, -40, 2.6, -9, -9], [1400, -112, 2.9, 11, 7]] as const).map(([x, z, r, dx, dz]) => ({ a: [x, -4, z] as V3, b: [x + dx, 96, z + dz] as V3, ra: r * 1.25, rb: r * 0.8 }));
/** 根底的巨蕈：x、z、傘半徑、柄高、彈力。 */
export const GLOWCAPS: [number, number, number, number, number][] = [[1452, -84, 4.2, 7, 19], [1578, 4, 5.0, 10, 21], [1500, 84, 3.8, 6, 18], [1610, 86, 5.4, 12, 22], [1405, 6, 3.6, 5, 17], [1530, -44, 4.6, 9, 20], [1462, 50, 4.4, 14, 21], [1640, 12, 4.0, 8, 19], [1476, -40, 3.2, 20, 20]];
/** 五盞舊燈。全部點亮，北邊的門會打開。 */
export const OLD_LAMPS: { id: string; x: number; z: number; name: string }[] = [{ id: 'l0', x: 1408, z: -78, name: '井下的燈' }, { id: 'l1', x: 1616, z: -36, name: '崖邊的燈' }, { id: 'l2', x: 1484, z: 126, name: '根間的燈' }, { id: 'l3', x: 1552, z: 48, name: '湖心的燈' }, { id: 'l4', x: SKULL.at[0], z: SKULL.at[2], name: '骨中的燈' }];
/** 北邊岩壁上的門。 */
export const PITH_GATE = { x: 1500, z: -148, yaw: 0 };

export function floorAt(x: number, z: number): number {
  if (inSpire(x)) return spireFloor(x, z); if (inOld(x)) return oldFloor(x, z);
  const u = x - DEEP.x, v = z - DEEP.z, rr = Math.hypot(u, v), l = Math.hypot(x - DEEP.lake.x, z - DEEP.lake.z);
  let h = 7 + 5 * noise(x / 38, z / 38) + 2.2 * noise(x / 13 + 4, z / 13) + 0.5 * noise(x / 4, z / 4);
  // 東邊高一層，崖下是湖
  h += 11 * mix(66, 82, u + 10 * noise(z / 26, 3)) * (1 - mix(60, 92, Math.abs(v + 22)));
  h += (-5.5 - h) * (1 - mix(DEEP.lake.r * 0.55, DEEP.lake.r, l + 7 * noise(x / 15, z / 15)));
  // 湖心的小島
  const i = Math.hypot(x - 1552, z - 48); h += (1.6 - h) * (1 - mix(3.5, 11, i));
  // 門前的平台與台階
  const g = Math.max(Math.abs(x - PITH_GATE.x) - 13, Math.abs(z - PITH_GATE.z - 8) - 12, 0); h += (9 - h) * (1 - mix(0, 14, g));
  return h + 120 * mix(DEEP.r - 20, DEEP.r + 6, rr + 7 * noise(x / 17, z / 17) + (Math.abs(x - PITH_GATE.x) < 16 && z < -120 ? -4 : 0));
}
export const roofAt = (x: number, z: number): number => 84 + 9 * noise(x / 30 + 50, z / 30) + 5 * noise(x / 11, z / 11 + 20) - 30 * mix(DEEP.r - 70, DEEP.r, Math.hypot(x - DEEP.x, z - DEEP.z));
/** 到穹頂與井壁的距離。 */
export function roofGap(x: number, y: number, z: number): number { if (inSpire(x)) return shaftGap(x, y, z); if (inOld(x)) return oldGap(x, y, z); let d = (roofAt(x, z) - y) * 0.85; for (const q of WELLS) d = Math.max(d, SHAFT.r - Math.hypot(x - q.u, z - q.w)); return d; }
/** 地面上的井口：把地形往下挖。 */
export function dig(x: number, z: number, h: number): number { for (const q of WELLS) { const d = Math.hypot(q.x - x, q.z - z); if (d > 15) continue; h += (q.y - h) * (1 - mix(8, 15, d)); if (d < SHAFT.r + 0.6) h -= 62 * (1 - mix(SHAFT.r - 0.1, SHAFT.r + 0.6, d)); } return h; }
/** 掉得夠深或升得夠高，就換到另一邊。回傳移動量。 */
export function passage(p: V3, up: number): V3 | null {
  if (isDeep(p[0])) { const q = WELLS.find((w) => Math.hypot(w.u - p[0], w.w - p[2]) < SHAFT.r + 1); return q && p[1] > SHAFT.top + 1 && up > 0 ? [q.x - q.u, q.y - SHAFT.drop - SHAFT.top, q.z - q.w] : null; }
  const q = wellAt(p[0], p[2], 1); return q && p[1] < q.y - SHAFT.drop && up < 0 ? [q.u - q.x, SHAFT.top - (q.y - SHAFT.drop), q.w - q.z] : null;
}
/** 在風井的井筒裡。 */
export const inShaft = (x: number, y: number, z: number): boolean => (isDeep(x) ? y > 72 && WELLS.some((q) => Math.hypot(q.u - x, q.w - z) < SHAFT.r + 1) : (wellAt(x, z, 1)?.y ?? -999) > y + 0.5);
/** 身處地底的程度：0 在地面，1 完全在下面。 */
export function depth(x: number, y: number, z: number): number { if (isDeep(x)) return 1; const q = wellAt(x, z, 3); return q ? clamp((q.y + 1 - y) / 26, 0, 1) : 0; }
export const deepShapes = (): Shape[] => [
  ...BONES.map((b): Shape => ({ ...b, kind: 'bone' })), { a: SKULL.at, b: SKULL.at, ra: SKULL.r, rb: SKULL.r, flat: 0.72, kind: 'bone' },
  ...STEMS.map((b): Shape => ({ ...b, kind: 'root' })),
  ...GLOWCAPS.flatMap(([x, z, r, t, v]): Shape[] => { const y = floorAt(x, z); return [{ a: [x, y - 0.5, z], b: [x, y + t, z], ra: r * 0.28, rb: r * 0.2, kind: 'stem' }, { a: [x, y + t, z], b: [x, y + t, z], ra: r, rb: r, flat: 0.42, kind: 'cap', bounce: v }]; }),
];
