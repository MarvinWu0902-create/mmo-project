import { into } from './boxes.ts';
import type { City } from './city.ts';
import type { Fit, Letter, Nook, SetId, Thing } from './daily/types.ts';
import { HILL, SQUARE, STREETS, zoneAt } from './land.ts';
import { WILDS, type Wilds } from './lands.ts';
import { Rng } from './rng.ts';
import { stand } from './roam.ts';
import { GRAINS, PLACES } from './secrets.ts';
import { DENS } from './prowl.ts';
import { CIRCLES } from './songs.ts';
import { Ground } from './town.ts';
import { beyond, biome, DRAFTS, GROVE, HILLS, landAt, march, opened, RING, SHAPES, trail, TRAILS, WATER, wild } from './wild.ts';

/** 擺件器：寫手說「這種東西適合放在哪」，這裡替它找位置。同一份資料與同一座城，永遠擺成一樣；資料變多，街上就自己變密。 */
type P2 = [number, number];
/** 放得下一件小東西的地方。 */
export interface Slot { x: number; y: number; z: number; /** 面朝哪裡，弧度；0 是朝 +z。 */ yaw: number; fit: Fit; zone: string; /** 貼在牆上的東西用這一面牆。 */ wall?: P2; wild: boolean }
/** 擺好的一件。key 每一件不同，id 是寫手給的編號。 */
export interface Laid extends Slot { key: string; id: string; set: SetId; s: number; /** 0–1，給畫面換一點顏色與樣子。 */ tint: number; /** 掛在牆上。 */ hung: boolean }
/** 貼著牆掛的幾組；其他的放在地上。 */
export const HUNG: ReadonlySet<SetId> = new Set<SetId>(['sill-letter', 'notice', 'carving', 'chalk', 'mirror', 'bell', 'cloth', 'rope']);
/** 要多大的空間（半徑）。 */
const WIDE: Partial<Record<SetId, number>> = { cart: 0.75, boat: 1.1, campfire: 0.6, bones: 0.6, stump: 0.5, chair: 0.4, signpost: 0.35, cairn: 0.45 };
/** 同一種東西最近隔多遠；同一組模型隔多遠；任兩件隔多遠（城裡、野外）。 */
export const APART = { same: 200, set: 26, town: 5.5, wild: 17 };
/** 城裡身邊幾公尺算「旁邊」；野外走路時的「旁邊」。 */
export const NEAR = { town: 8, wild: 20 };
const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const hash = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const NUM = new Map<string, number>(), name = (s: string): number => { const old = NUM.get(s); if (old !== undefined) return old; let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; NUM.set(s, h); return h; };

// ---------------------------------------------------------------- 安靜地
/** 每片地三處什麼都不放的地方：走到那裡，只有風。 */
export const QUIET: { land: Wilds; x: number; z: number; r: number }[] = WILDS.flatMap((land, i) => {
  const r = new Rng(9001 + i * 131), out: { land: Wilds; x: number; z: number; r: number }[] = [], R = 30;
  for (const keep of [60, 42, 24, 0, -12, -20]) for (let k = 0; k < 900 && out.length < 3; k++) {
    const x = RING.x + r.range(-430, 430), z = RING.z + r.range(-430, 430); if (landAt(x, z) !== land || Math.hypot(x - RING.x, z - RING.z) > RING.r - 60 || beyond(x, z) < (keep < 0 ? 25 : 45) || wild(x, z) < WATER - 0.4) continue;
    if (trail(x, z) < (keep > 20 ? 27 : keep < 0 ? 9 : 14) || PLACES.some((p) => far(p, { x, z }) < keep + 12) || out.some((q) => far(q, { x, z }) < (keep > 20 ? 75 : keep < 0 ? 42 : 50))) continue; out.push({ land, x: Math.round(x), z: Math.round(z), r: keep < 0 ? 20 : R });
  }
  return out;
});
export const hushed = (x: number, z: number): boolean => QUIET.some((q) => Math.hypot(q.x - x, q.z - z) < q.r);

// ---------------------------------------------------------------- 找空位
/** 城裡放得下東西的地方：牆邊、門邊、牆角、椅旁、橋頭、水邊。全部確認站得到、不擋路。 */
export function townSlots(city: City, ground = new Ground(city.map)): Slot[] {
  const { map } = city, land = map.land!, out: Slot[] = [], doors = city.homes.map((h) => map.nodes[h.node]!).concat(city.rooms.filter((q) => map.nodes[`d${q.id}`]).map((q) => map.nodes[`d${q.id}`]!));
  const rooms = (x: number, z: number): boolean => city.rooms.some((q) => x > q.x0 - 0.3 && x < q.x1 + 0.3 && z > q.z0 - 0.3 && z < q.z1 + 0.3);
  const put = (fit: Fit, x: number, z: number, yaw: number, wall?: P2): void => {
    const y = land(x, z); if (x > 213 || beyond(x, z) > 0 || rooms(x, z) || doors.some((d) => Math.hypot(d[0] - x, d[1] - z) < 0.95) || city.sites.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.3)) return;
    const [u, w] = ground.push(x, z, y, 1.4, 0.2); if (Math.hypot(u - x, w - z) > 0.03 || Math.abs(ground.height(x, z, y + 0.1) - y) > 0.25 || city.curb(x, z) < -0.75) return;
    out.push({ x, y, z, yaw, fit, zone: zoneAt(x, z).name, ...(wall ? { wall } : {}), wild: false });
  };
  for (const h of city.homes) {
    const g = h.spec.wing, half = (h.spec.w - (g?.w ?? 0)) / 2, mid = g ? (-g.s * g.w) / 2 : 0, d = h.spec.d / 2, yaw = (h.yaw * Math.PI) / 180, self = { ...h, s: 1 }, at = (u: number, fit: Fit): void => { const [x, z] = into(self, u, d + 0.3); put(fit, x, z, yaw, into(self, u, d + 0.015)); };
    const front = h.spec.front; // 店面的窗前不擋
    for (let u = mid - half + 0.35, k = 0; u < mid + half - 0.3; u += 0.95, k++) { const off = Math.abs(u - h.spec.door); if (off < 1 || (front && u > front.win[0] - 0.2 && u < front.win[1] + 0.2)) continue; at(u, off < 1.7 ? 'door' : u < mid - half + 0.8 || u > mid + half - 0.8 ? 'corner' : k % 2 ? 'window' : 'wall'); }
  }
  for (const p of city.placed.slice(0)) {
    const a = (p.yaw * Math.PI) / 180, beside = (fit: Fit, r: number, n = 3): void => { for (let k = 0; k < n; k++) { const q = a + Math.PI / 2 + (k * 2 * Math.PI) / n, x = p.x + Math.sin(q) * r, z = p.z + Math.cos(q) * r; put(fit, x, z, q); } };
    if (p.kind === 'bench') beside('bench', 1.15, 2); else if (p.kind === 'well' || p.kind === 'fountain') beside('well', p.kind === 'well' ? 1.35 : 2.9, 4); else if (['tree', 'maple', 'willow', 'birch', 'blossom', 'pine', 'poplar'].includes(p.kind) && city.curb(p.x, p.z) < 6) beside('tree', 0.35 + 0.55 * p.s, 2); else if (p.kind === 'stall') beside('wall', 1.9, 2); else if (p.kind === 'arch') beside('wall', 1.9, 4);
  }
  // 河岸與橋頭：貼著石欄內側，刻字的掛在欄上
  for (const b of city.banks) { const a = Math.atan2(b.face[0] - b.stand[0], b.face[1] - b.stand[1]); for (const e of [-1.1, 0, 1.1]) for (const d of [0, -0.3]) put('water', b.stand[0] + Math.sin(a) * d + Math.cos(a) * e, b.stand[1] + Math.cos(a) * d - Math.sin(a) * e, a + Math.PI, [b.stand[0] + Math.sin(a) * 0.36 + Math.cos(a) * e, b.stand[1] + Math.cos(a) * 0.36 - Math.sin(a) * e]); }
  for (const q of map.spots) if (q.use === 'bridge') for (const s of [-1, 1]) for (const d of [6.7, 7.2, 7.8]) for (const e of [0.25, -0.25, 0.7]) put('bridge', q.pos[0] + s * d, q.pos[2] + Math.sign(q.yaw ? -1 : 1) * e, s > 0 ? -Math.PI / 2 : Math.PI / 2);
  for (const s of STREETS) { const steps = s.name === '百階' || s.name === '石階巷'; s.line.forEach(([x, z], i) => { const q = s.line[i + 1]; if (!q) return; const l = Math.hypot(q[0] - x, q[1] - z) || 1, nx = (q[1] - z) / l, nz = -(q[0] - x) / l; for (const e of [-1, 1]) for (const o of [0.15, -0.35]) put(steps ? 'stairs' : 'path', x + nx * e * (s.w / 2 + o), z + nz * e * (s.w / 2 + o), Math.atan2(-nx * e, -nz * e)); }); }
  for (const c of [SQUARE, { ...HILL, r: 13 }]) for (let k = 0; k < 40; k++) { const a = k * 2.4, d = c.r * Math.sqrt((k + 0.5) / 40), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (Object.entries(map.nodes).every(([n, p]) => !/^(p|chapel|hall)/.test(n) || Math.hypot(p[0] - x, p[1] - z) > 1.9)) put('path', x, z, Math.atan2(c.x - x, c.z - z)); }
  return out;
}
/** 野外放得下東西的地方。根旁、樹下、石邊、路邊、坡頂、水岸、空地、崖邊、營地。 */
export function wildSlots(camps: readonly { x: number; z: number }[]): Slot[] {
  const out: Slot[] = [], slope = (x: number, z: number): number => Math.hypot(wild(x + 1, z) - wild(x - 1, z), wild(x, z + 1) - wild(x, z - 1)) / 2;
  const put = (fit: Fit, x: number, z: number, yaw: number, steep = 0.5): void => {
    const y = wild(x, z); if (beyond(x, z) < 7 || Math.hypot(x - RING.x, z - RING.z) > RING.r - 34 || y < WATER + 0.12 || slope(x, z) > steep || hushed(x, z) || opened(x, z) || march(x, z) < 9 || Math.abs(stand(x, z, 400) - y) > 0.12 || trail(x, z) < 1.15) return;
    out.push({ x, y, z, yaw, fit, zone: landAt(x, z), wild: true });
  };
  GROVE.forEach((t, i) => { if (i % 2 && landAt(t.x, t.z) === 'forest') return; const a = hash(i, 3) * 6.28, r = 0.55 + 0.42 * t.s; put('tree', t.x + Math.sin(a) * r, t.z + Math.cos(a) * r, a); });
  SHAPES.forEach((s, i) => {
    if (s.a[0] > 1200 || s.era !== undefined) return; const a = hash(i, 9) * 6.28;
    if (s.kind === 'rock') put('rock', s.a[0] + Math.sin(a) * (s.ra + 0.5), s.a[2] + Math.cos(a) * (s.ra + 0.5), a);
    else if (s.kind === 'pillar') put('rock', s.a[0] + Math.sin(a) * (s.ra + 0.7), s.a[2] + Math.cos(a) * (s.ra + 0.7), a);
    else if (s.kind === 'root') for (const q of [0.25, 0.75]) { const x = s.a[0] + (s.b[0] - s.a[0]) * q, y = s.a[1] + (s.b[1] - s.a[1]) * q, z = s.a[2] + (s.b[2] - s.a[2]) * q, l = Math.hypot(s.b[0] - s.a[0], s.b[2] - s.a[2]) || 1, e = a > 3.14 ? 1 : -1, r = s.ra + 0.6; if (y - s.ra < wild(x, z) + 0.8) put('root', x + ((s.b[2] - s.a[2]) / l) * r * e, z - ((s.b[0] - s.a[0]) / l) * r * e, Math.atan2((s.b[2] - s.a[2]) * e, -(s.b[0] - s.a[0]) * e)); }
  });
  for (const t of TRAILS) for (let i = 0; i + 1 < t.length; i++) { const [ax, az] = t[i]!, [bx, bz] = t[i + 1]!, l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l; for (let d = 2; d < l; d += 5) { const e = hash(d, i + l) > 0.5 ? 1 : -1, o = 1.5 + hash(i, d) * 0.9; put('path', ax + ((bx - ax) * d) / l + nx * e * o, az + ((bz - az) * d) / l + nz * e * o, Math.atan2(-nx * e, -nz * e)); } }
  for (const [x, z, r] of HILLS) for (const k of [0, 1, 2]) { const a = k * 2.1 + x; put('hilltop', x + Math.sin(a) * r * 0.14, z + Math.cos(a) * r * 0.14, a); }
  for (const c of camps) for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.4; put('camp', c.x + Math.sin(a) * 4.6, c.z + Math.cos(a) * 4.6, a + Math.PI); }
  const C = 13; for (let i = -28; i < 44; i++) for (let j = -40; j < 34; j++) {
    const x = (i + 0.15 + 0.7 * hash(i, j)) * C, z = (j + 0.15 + 0.7 * hash(j + 99, i)) * C, g = slope(x, z), y = wild(x, z), a = hash(i + 5, j + 7) * 6.28; if (Math.hypot(x - RING.x, z - RING.z) > RING.r - 34) continue;
    if (y < WATER + 1.1) put('shore', x, z, a); else if (g > 0.2) { const edge = [3, 5].some((d) => slope(x + Math.sin(a) * d, z + Math.cos(a) * d) > 0.9); put(edge ? 'cliff' : 'slope', x, z, a); } else put('clearing', x, z, a);
  }
  // 根底：地在很深的地方，抬頭是城的背面
  for (let x = 1335; x < 1670; x += 15) for (let z = -160; z < 165; z += 15) { const u = x + hash(x, z) * 9, w = z + hash(z, x) * 9, y = wild(u, w); if (Math.hypot(u - 1500, w) > 165 || y < WATER + 0.15 || slope(u, w) > 0.5 || Math.abs(stand(u, w, y + 0.3) - y) > 0.12) continue; out.push({ x: u, y, z: w, yaw: hash(x, w) * 6.28, fit: y < WATER + 1.4 ? 'shore' : hash(w, u) > 0.5 ? 'root' : 'rock', zone: 'deep', wild: true }); }
  return out;
}

// ---------------------------------------------------------------- 量密度
/** 沿每條街每 2 公尺取一點；廣場與山頂另外取。回傳一條條連續的走法。 */
export const strides = (): P2[][] => STREETS.map((s) => s.line.flatMap(([x, z], i): P2[] => { const q = s.line[i + 1]; if (!q) return [[x, z]]; const n = Math.max(1, Math.round(Math.hypot(q[0] - x, q[1] - z) / 2)); return Array.from({ length: n }, (_, k): P2 => [x + ((q[0] - x) * k) / n, z + ((q[1] - z) * k) / n]); }));
/** 身邊 r 公尺內什麼都沒有的比例，以及最長連續空白幾公尺。 */
export function emptiness(lines: readonly P2[][], things: readonly { x: number; z: number }[], r: number): { share: number; longest: number; mean: number } {
  let n = 0, e = 0, longest = 0, sum = 0;
  for (const l of lines) { let run = 0; l.forEach(([x, z], i) => { const got = things.filter((t) => Math.hypot(t.x - x, t.z - z) < r).length; n++; sum += got; const step = i ? Math.hypot(x - l[i - 1]![0], z - l[i - 1]![1]) : 0; if (got) run = 0; else { e++; run += step; longest = Math.max(longest, run); } }); }
  return { share: n ? e / n : 0, longest, mean: n ? sum / n : 0 };
}
/** 本來就動得了手的東西（店裡的也算）。 */
export const already = (city: City): { x: number; z: number }[] => [...city.map.spots.filter((s) => s.use).map((s) => ({ x: s.pos[0], z: s.pos[2] })), ...city.landmarks];

// ---------------------------------------------------------------- 擺
const fine = (l: readonly Laid[], n: Nook, s: Slot): boolean => { for (const o of l) if (o.set === n.set && far(o, s) < (o.id === n.id ? APART.same : APART.set)) return false; return true; };
const hung = (n: { set: SetId }, s: Slot): boolean => HUNG.has(n.set) && !!s.wall;
/** 一格放不放得下這一種：地方、分區、要多大。 */
const takes = (n: Nook, s: Slot, ground: Ground | null): boolean => {
  if (!n.fits.includes(s.fit) || !n.zone.includes(s.zone)) return false; if (hung(n, s)) return true;
  const w = WIDE[n.set]; if (!w || !ground) return true; const [u, v] = ground.push(s.x, s.z, s.y, 1.2, w * (s.wall ? 0.28 : 0.7)); return Math.hypot(u - s.x, v - s.z) < 0.12;
};
/** 一種東西最多擺幾個：常見的靠距離限制，少見的兩個，有祕密的只有一個。 */
const MANY = { 1: 99, 2: 2, 3: 1 } as const;
/** 把所有小角落擺進世界。先讓每一種都有一個家，再用常見的把空白補起來。 */
export function arrange(city: City, nooks: readonly Nook[], opts: { town?: Slot[]; wild?: Slot[]; ground?: Ground; /** 這件東西跟哪些地方有關；有寫就擺在那附近。 */ near?: (n: Nook) => readonly { x: number; z: number }[] } = {}): Laid[] {
  const out: Laid[] = [], ground = opts.ground ?? new Ground(city.map); if (!nooks.length) return out;
  const order = [...nooks].sort((a, b) => a.fits.length * a.zone.length - b.fits.length * b.zone.length || (a.id < b.id ? -1 : 1)), seed = (id: string, s: Slot) => hash(name(id) % 9973, Math.round(s.x * 7 + s.z * 13));
  const run = (slots: Slot[], mine: readonly Nook[], points: P2[], known: { x: number; z: number }[], r: number, gap: number, g: Ground | null, enough: number): void => {
    if (!slots.length || !mine.length) return;
    const B = r * 2, bins = new Map<string, number[]>(); points.forEach(([x, z], i) => { const k = `${Math.floor(x / B)},${Math.floor(z / B)}`; (bins.get(k) ?? bins.set(k, []).get(k)!).push(i); });
    const reach = (x: number, z: number): number[] => { const l: number[] = [], i = Math.floor(x / B), j = Math.floor(z / B); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of bins.get(`${i + a},${j + b}`) ?? []) if (Math.hypot(points[q]![0] - x, points[q]![1] - z) < r) l.push(q); return l; };
    // 每一格還補得到幾個空點，點亮一處就順手扣掉
    const see = slots.map((s) => reach(s.x, s.z)), worth = see.map((l) => l.length), from: number[][] = points.map(() => []), dark = new Uint8Array(points.length).fill(1); see.forEach((l, i) => { for (const q of l) from[q]!.push(i); }); let left = points.length; const light = (l: number[]): void => { for (const q of l) if (dark[q]) { dark[q] = 0; left--; for (const i of from[q]!) worth[i]! -= 1; } }; for (const k of known) light(reach(k.x, k.z));
    const gain = (i: number): number => worth[i]!, here: Laid[] = [], count = new Map<string, number>();
    const clear = (s: Slot): boolean => here.every((o) => far(o, s) >= gap), may = (n: Nook, s: Slot): boolean => fine(out, n, s) && fine(here, n, s) && takes(n, s, g);
    const place = (n: Nook, i: number): void => { const s = slots[i]!, k = count.get(n.id) ?? 0, q = seed(n.id, s); count.set(n.id, k + 1); here.push({ ...s, key: `${n.id}#${k}`, id: n.id, set: n.set, s: 0.94 + 0.14 * q, tint: q, hung: hung(n, s), yaw: s.yaw + (s.wall ? 0 : (q - 0.5) * 0.7) }); light(see[i]!); };
    const best = (n: Nook): number => { let at = -1, top = -1; slots.forEach((s, i) => { if (!n.fits.includes(s.fit) || !clear(s)) return; const v = Math.min(gain(i), 9) + 3 * seed(n.id, s); if (v > top && may(n, s)) { top = v; at = i; } }); return at; };
    // 說好在哪裡的，先擺到那附近；有動過手腳的（states）與有祕密的先挑
    const tie = (n: Nook): readonly { x: number; z: number }[] => opts.near?.(n) ?? [], rank = (n: Nook): number => (n.states ? 0 : 1) + (n.rare === 3 ? 0 : 1);
    for (const n of order.filter((q) => mine.includes(q) && tie(q).length).sort((a, b) => rank(a) - rank(b))) { const to = tie(n); let at = -1, top = 60; slots.forEach((s, i) => { if (!n.fits.includes(s.fit) || !n.zone.includes(s.zone)) return; const d = Math.min(...to.map((p) => far(p, s))) + 2 * seed(n.id, s); if (d < top && here.every((o) => far(o, s) >= Math.min(gap, 2.2)) && may(n, s)) { top = d; at = i; } }); if (at >= 0) place(n, at); }
    // 少見的、只住在一兩區的先挑；常見的留著補空白
    const picky = (n: Nook): boolean => n.rare > 1 || n.zone.length < 3; for (const n of order) if (mine.includes(n) && picky(n) && !count.get(n.id)) { const i = best(n); if (i >= 0) place(n, i); }
    // 空白從補得最多的地方開始。邊上先用已經擺過的那幾種，把沒用過的留給中間：中間擺了一個，兩百公尺內就不能再有第二個
    const common = mine.filter((n) => MANY[n.rare] > 1), dead = new Set<number>(), jig = slots.map((s) => seed('fill', s) * 1.5), cap = (n: Nook): number => count.get(n.id) ?? 0;
    // 城小，同一種放在中間就只放得下一個：先替每一種挑一組彼此夠遠、補得最多的位置
    if (!slots[0]!.wild) for (const n of common) {
      const list = slots.map((_, i) => [gain(i) + 2 * seed(n.id, slots[i]!), i] as const).filter(([v, i]) => v >= 2 && n.fits.includes(slots[i]!.fit) && clear(slots[i]!) && may(n, slots[i]!)).sort((a, b) => b[0] - a[0]); let top = 0, pick: number[] = [];
      for (const [, a] of list.slice(0, 40)) { const set = [a]; let sum = 0; for (const [v, i] of list) { if (i === a) { sum += v; continue; } if (set.every((o) => far(slots[o]!, slots[i]!) >= APART.same) && set.length < 4) { set.push(i); sum += v; } } if (sum > top) { top = sum; pick = set; } }
      for (const i of pick.slice(0, MANY[n.rare])) if (clear(slots[i]!) && may(n, slots[i]!)) place(n, i);
    }
    while (left > points.length * (1 - enough)) {
      let at = -1, top = 0; for (let i = 0; i < slots.length; i++) { if (dead.has(i)) continue; const v = gain(i); if (v <= 0) { dead.add(i); continue; } const q = v + jig[i]!; if (q > top) { top = q; at = i; } } if (at < 0) break;
      const s = slots[at]!; dead.add(at); if (!clear(s)) continue; const list = common.filter((q) => cap(q) < MANY[q.rare] && may(q, s)).sort((a, b) => cap(b) - cap(a) || seed(a.id, s) - seed(b.id, s)), n = list[0]; if (n) place(n, at);
    }
    for (const n of order) if (mine.includes(n) && !cap(n)) { const i = best(n); if (i >= 0) place(n, i); }
    out.push(...here);
  };
  const isLand = (z: string): boolean => z === 'deep' || (WILDS as readonly string[]).includes(z), town = nooks.filter((n) => n.zone.some((z) => !isLand(z))), open = nooks.filter((n) => n.zone.some(isLand));
  if (town.length) run(opts.town ?? townSlots(city, ground), town, strides().flat(), already(city), NEAR.town, APART.town, ground, 0.95);
  if (open.length) { const slots = opts.wild ?? wildSlots(city.outland.camps), grid: P2[] = []; for (let x = -330; x < 540; x += 7) for (let z = -470; z < 400; z += 7) if (beyond(x, z) > 7 && Math.hypot(x - RING.x, z - RING.z) < RING.r - 30 && wild(x, z) > WATER - 0.5 && !hushed(x, z)) grid.push([x, z]); run(slots, open, grid, outdoors(city), NEAR.wild, APART.wild, null, 0.95); }
  return out;
}
/** 野外本來就停得下來的地方：有名字的地、根粒、氣流、石歌、狼窩、營地。 */
export const outdoors = (city: City): { x: number; z: number }[] => [...PLACES, ...GRAINS.map((g) => ({ x: g.at[0], z: g.at[2] })), ...DRAFTS.map(([x, z]) => ({ x, z })), ...CIRCLES, ...DENS, ...city.outland.camps].filter((p) => p.x < 1200);
/** 出城門往五個方向直走的路線，用來量野外有多空；跟 t1 的走法相同。 */
export const outwards = (gates: readonly { x: number; z: number; out: [number, number] }[]): P2[][] => gates.flatMap((g) => [-50, -25, 0, 25, 50].map((d): P2[] => { const a = Math.atan2(g.out[0], g.out[1]) + (d * Math.PI) / 180, l: P2[] = []; for (let k = 10; k < 345; k += 2) { const x = g.x + Math.sin(a) * k, z = g.z + Math.cos(a) * k; if (Math.hypot(x - RING.x, z - RING.z) > RING.r - 40) break; if (beyond(x, z) > 3) l.push([x, z]); } return l; }));
/** 地貌的強度，給畫面決定地上要不要沾草。 */
export const mossy = (x: number, z: number): number => { const b = biome(x, z); return Math.max(b.forest, b.marsh); };

// ---------------------------------------------------------------- 可採的東西
/** 長出來的一株。key 就是帳房認得的編號：`thing:raw.x@3`。 */
export interface Sprout { key: string; ref: `thing:${string}`; x: number; y: number; z: number; yaw: number; s: number; tint: number; wild: boolean }
/** 依「長在哪片地、什麼地方」把可採的東西種下去。採掉的隔天再長，位置不變。 */
export function sprout(city: City, things: readonly Thing[], slots: readonly Slot[], taken: readonly Laid[] = []): Sprout[] {
  const out: Sprout[] = [], grid = new Map<string, { x: number; z: number }[]>(), cell = (x: number, z: number): string => `${Math.floor(x / 6)},${Math.floor(z / 6)}`, add = (p: { x: number; z: number }): void => { const k = cell(p.x, p.z); (grid.get(k) ?? grid.set(k, []).get(k)!).push(p); }, clear = (p: Slot): boolean => { for (let a = -6; a <= 6; a += 6) for (let b = -6; b <= 6; b += 6) if (grid.get(cell(p.x + a, p.z + b))?.some((o) => far(o, p) < 2.6)) return false; return true; };
  for (const t of taken) add(t);
  for (const t of [...things].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const g = t.grow; if (!g) continue; const n = name(t.id) % 997, list = slots.filter((s) => g.zone.includes(s.zone) && g.fits.includes(s.fit)).map((s) => [hash(n, Math.round(s.x * 3 + s.z * 11)), s] as const).sort((a, b) => a[0] - b[0]), mine: Sprout[] = [];
    for (const [q, s] of list) { const most = s.wild ? 18 : 4; if (mine.length >= 20 || mine.filter((o) => o.wild === s.wild).length >= most || mine.some((o) => far(o, s) < (s.wild ? 30 : 45)) || !clear(s)) continue; add(s); mine.push({ key: `thing:${t.id}@${mine.length}`, ref: `thing:${t.id}`, x: s.x, y: s.y, z: s.z, yaw: q * 6.28, s: 0.85 + q * 0.4, tint: q, wild: s.wild }); }
    out.push(...mine);
  }
  return out;
}

// ---------------------------------------------------------------- 書信
/** 一張擺在原地的紙、刻文或日誌。 */
export interface Sheet { key: `letter:${string}`; sort: Letter['sort']; x: number; y: number; z: number; yaw: number; wall?: P2; hung: boolean; tint: number }
/** 餘燈裡擺得下紙的桌面：大廳兩張桌子、樓上的書桌。 */
const TABLES: [number, number, number, number][] = [[-2.84, 1.11, 1.6, 0.4], [2.62, 1.11, 2.42, -0.5], [2.98, 1.11, 2.02, 2.2], [-3.1, 4.32, 3.48, 3.0], [-2.16, 1.11, 2.3, 2.6]];
/** 把書信放到它該在的地方，走到就看得見。洞裡、塔裡與昨日街不放模型（那裡的高度由別的規則管）。 */
export function mail(city: City, letters: readonly Letter[], spot: (ref: Letter['at']) => { at: readonly [number, number]; r: number } | null, slots: readonly Slot[], ground: Ground, taken: readonly { x: number; z: number }[] = []): Sheet[] {
  const out: Sheet[] = [], used: { x: number; z: number }[] = [...taken]; let table = 0;
  for (const l of letters) {
    const p = spot(l.at); if (!p || p.at[0] > 1200) continue; const [px, pz] = p.at, tint = hash(name(l.id) % 997, 5), flat = l.sort === 'letter' || l.sort === 'diary';
    if (l.at === 'place:inn') { const t = TABLES[table++ % TABLES.length]!; out.push({ key: `letter:${l.id}`, sort: l.sort, x: t[0], y: t[1], z: t[2], yaw: t[3], hung: false, tint }); continue; }
    let best: Slot | null = null, top = 1e9; for (const s of slots) { const d = Math.hypot(s.x - px, s.z - pz); if (d > p.r - 0.8 || used.some((o) => far(o, s) < 1.15)) continue; const v = d + (s.wall && !flat ? -4 : 0) + 2 * hash(name(l.id) % 997, Math.round(s.x * 5 + s.z)); if (v < top) { top = v; best = s; } }
    if (!best) for (let k = 0; k < 60 && !best; k++) { const a = k * 2.4 + tint * 6, d = 0.9 + Math.sqrt(k) * 0.42; if (d > p.r - 0.5) break; const x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d, y = Math.max(city.map.land!(x, z), 0), [u, w] = ground.push(x, z, y, 1.4, 0.24); if (Math.hypot(u - x, w - z) < 0.03 && !used.some((o) => far(o, { x, z }) < 1.15)) best = { x, y, z, yaw: a, fit: 'path', zone: '', wild: false }; }
    if (!best) continue; used.push(best); out.push({ key: `letter:${l.id}`, sort: l.sort, x: best.x, y: best.y, z: best.z, yaw: best.yaw, ...(best.wall ? { wall: best.wall } : {}), hung: !!best.wall && !flat, tint });
  }
  return out;
}
