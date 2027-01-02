import { BRIDGES, canal, head, CORNER, HILL, land, PARK, SIZE, SQUARE, STREETS, zoneAt, type Style } from './land.ts';
import { CIRCLES, tallOf } from './songs.ts';
import { outland, type Outland } from './outland.ts';
import { beyond, GATES, RING, wild } from './wild.ts';
import { box, gap, hits, into, type Box } from './boxes.ts';
import { furnish, RECIPES, type Recipe } from './furnish.ts';
import { LANDMARKS, type Landmark } from './landmarks.ts';
import { Rng } from './rng.ts';
import { SCENES, type Scenery, type Site } from './scenes.ts';
import type { Spot, TownMap } from './town.ts';
import type { V3 } from './vec.ts';

/** 根前城的配置。同一個種子永遠得到同一座城，畫面與規則讀同一份資料。 */
export interface Template { solids: number[][]; spots: Spot[]; }
export interface Placed { kind: string; x: number; y: number; z: number; yaw: number; s: number; tint?: number; id?: string }
/** 室內。x0–z1 為外框；turn 為中心與朝向，hw、hd 為半寬與半深。 */
export interface Room { id: string; kind: string; name: string; x0: number; x1: number; z0: number; z1: number; y0: number; top: number; turn: [number, number, number, number]; hw: number; hd: number; /** 從客人站的地方走到櫃檯後面的路。 */ way: [number, number][]; recipe: Recipe | null; keeper?: [number, number, number, number]; till?: V3 }
/** 一棟房子的設計。每棟都不同，細節由 seed 決定。 */
export type Roof = 'gable' | 'cross' | 'hip' | 'shed' | 'flat' | 'dome' | 'thatch' | 'steep' | 'moss';
export interface House { style: Style; seed: number; w: number; d: number; floors: number[]; jut: number[]; lean: number; roof: Roof; side: boolean; pitch: number; wing: { s: -1 | 1; w: number; d: number; h: number } | null; turret: -1 | 0 | 1; door: number; chimney: [number, number] | null; lamp: boolean; base: number; shop: string | null; name?: string; /** 店面：門中央、窗的左右，以及室內的配色。 */ front?: { door: number; win: [number, number]; recipe: Recipe } }
export interface Home { id: string; kind: string; x: number; y: number; z: number; yaw: number; node: string; district: string; spec: House; room?: string }
export interface City { map: TownMap; placed: Placed[]; /** 城外的小路與營地。 */ outland: Outland; rooms: Room[]; homes: Home[]; names: Map<string, string>; banks: { node: string; stand: [number, number]; face: [number, number] }[]; scenes: Scenery[]; sites: Site[]; /** 三十六盞石燈。 */ stones: V3[]; landmarks: Landmark[]; /** 固定的東西有多少，之後的是當天才擺出來的。 */ fixed: number; hens: [number, number][]; paved(x: number, z: number): 'cobble' | 'flag' | 'grass' | 'dirt'; /** 離路緣多遠；負值在路上，最多 12。 */ curb(x: number, z: number): number }
export { SIZE } from './land.ts';
const RAD = Math.PI / 180;
/** 各區的樹與路燈。 */
export const SPECIES: Record<Style, string[]> = { gate: ['tree', 'tree', 'birch'], craft: ['maple', 'maple', 'birch'], river: ['willow', 'willow', 'poplar'], lamp: ['blossom', 'blossom', 'birch'], wheat: ['poplar', 'tree', 'blossom', 'poplar'], root: ['pine', 'pine', 'tree'], tower: ['maple', 'birch', 'pine'] };
export const LAMPS: Record<Style, string> = { gate: 'lamp', craft: 'lampcraft', river: 'lampriver', lamp: 'lamphill', wheat: 'lampfarm', root: 'lamproot', tower: 'lamptower' };
export { into } from './boxes.ts';
const ROOFS: Record<Style, [Roof, number][]> = {
  gate: [['gable', 5], ['cross', 3], ['hip', 2], ['steep', 1]], craft: [['shed', 4], ['gable', 3], ['flat', 1], ['cross', 2]], river: [['steep', 6], ['gable', 2], ['cross', 2]],
  lamp: [['hip', 4], ['dome', 3], ['flat', 3]], wheat: [['thatch', 8], ['gable', 1]], root: [['moss', 7], ['steep', 2], ['thatch', 1]], tower: [['flat', 4], ['hip', 3], ['steep', 2], ['shed', 1]],
};
const TALL: Record<Style, [number, number][]> = { gate: [[2, 5], [3, 3], [1, 1]], craft: [[1, 4], [2, 5], [3, 1]], river: [[2, 2], [3, 5], [4, 2]], lamp: [[1, 3], [2, 5], [3, 1]], wheat: [[1, 7], [2, 3]], root: [[1, 4], [2, 4], [3, 2]], tower: [[3, 4], [4, 4], [5, 2], [2, 1]] };
const WIDE: Record<Style, [number, number]> = { gate: [4.6, 8.4], craft: [5.4, 10.5], river: [3.6, 6], lamp: [6, 10.5], wheat: [5.2, 9], root: [4, 7.4], tower: [3.8, 6.4] };

/** 屋頂高出牆頂多少。 */
export function rise(h: House): number {
  const body = h.w - (h.wing?.w ?? 0), span = h.side ? body : h.d;
  switch (h.roof) {
    case 'steep': return span * 0.78 * h.pitch;
    case 'hip': return Math.min(body, h.d) * 0.36 * h.pitch;
    case 'shed': return h.d * 0.3 * h.pitch;
    case 'flat': return 0.7;
    case 'dome': return Math.min(body, h.d) * 0.44;
    case 'thatch': return span * 0.52 * h.pitch;
    default: return span * 0.46 * h.pitch;
  }
}
/** 店面的室內：試幾種擺法，挑每件家具都放得下的。 */
export function interior(h: House): ReturnType<typeof furnish> {
  const f = h.front!, m = f.door < 0 ? 1 : -1;
  let best = furnish(f.recipe, new Rng(h.seed), m);
  for (let k = 1; best.missing.length && k < 40; k++) { const q = furnish(f.recipe, new Rng(h.seed + k), m); if (q.missing.length < best.missing.length) best = q; }
  return best;
}
/** 設計一棟房子。 */
export function design(r: Rng, style: Style, max: number): House {
  const weigh = <T,>(list: [T, number][]): T => { let n = r.next() * list.reduce((a, b) => a + b[1], 0); for (const [v, w] of list) { n -= w; if (n <= 0) return v; } return list[0]![0]; };
  const [lo, hi] = WIDE[style], w = Math.min(max, r.range(lo, hi)), d = r.range(5, style === 'craft' || style === 'lamp' ? 8.4 : 7.2), n = weigh(TALL[style]);
  const floors = Array.from({ length: n }, (_, i) => r.range(i ? 2.2 : 2.5, i ? 2.8 : 3.2)), wing = w > 6.6 && r.next() < 0.62 ? { s: r.pick([-1, 1] as const), w: w * r.range(0.3, 0.44), d: d * r.range(0.5, 0.82), h: n > 1 && r.next() < 0.35 ? floors[0]! + floors[1]! * 0.9 : floors[0]! * r.range(0.82, 1) } : null;
  const roof = weigh(ROOFS[style]), body = wing ? w - wing.w : w;
  const main = (wing ? (-wing.s * wing.w) / 2 : 0), smoky = r.next() < (style === 'lamp' ? 0.25 : 0.72);
  return { style, seed: r.int(1, 1e9), w, d, floors, jut: floors.map((_, i) => (i && (style === 'gate' || style === 'river' || style === 'root') ? r.range(0, 0.42) : 0)), lean: style === 'root' ? r.range(-0.05, 0.05) : style === 'gate' || style === 'river' ? r.range(-0.018, 0.018) : 0, roof, side: r.next() < (roof === 'steep' ? 0.85 : 0.4), pitch: r.range(0.8, 1.3), wing, turret: n > 1 && r.next() < (style === 'lamp' ? 0.3 : style === 'tower' ? 0.25 : 0.1) ? r.pick([-1, 1] as const) : 0, door: main + r.range(-0.28, 0.28) * body, chimney: smoky ? [main + r.pick([-0.34, 0.34]) * body, r.range(-0.3, 0.05) * d] : null, lamp: r.next() < 0.5, base: 0, shop: null };
}

/** 輪廓的差異項數：寬、高、屋頂、朝向、側翼、塔、風格。 */
export function unlike(p: House, q: House): number {
  const h = (s: House) => s.floors.reduce((u, v) => u + v, 0);
  return [Math.abs(p.w - q.w) > 0.5, Math.abs(h(p) - h(q)) > 0.5, p.roof !== q.roof, p.side !== q.side, !!p.wing !== !!q.wing, p.turret !== q.turret, p.style !== q.style].filter(Boolean).length;
}

/** 一個組件帶來的障礙物與互動位置，換成世界座標。 */
export function lay(parts: Record<string, Template>, p: Placed, mark: string, seat: string): { solids: number[][]; spots: Spot[] } {
  const t = parts[p.kind];
  if (!t) throw new Error(`沒有組件 ${p.kind}`);
  return {
    solids: t.solids.map(([a, b, c, hx, hy, hz, q]) => { const [u, w] = into(p, a!, c!); return [u, p.y + b! * p.s, w, hx! * p.s, hy! * p.s, hz! * p.s, (q! + p.yaw) % 360]; }),
    spots: t.spots.map((q, i) => { const [u, w] = into(p, q.pos[0], q.pos[2]); return { ...q, pos: [u, p.y + q.pos[1] * p.s, w], yaw: (q.yaw + p.yaw) % 360, ...(q.h ? { h: q.h * p.s } : {}), id: q.id ? `${q.id}${mark}` : q.kind === 'seat' ? `${seat}-${i}` : undefined } as Spot; }),
  };
}

export function buildCity(base: TownMap, parts: Record<string, Template>, seed = 41): City {
  /** 店鋪的地基要平，所以把店底下的地整平，往外一公尺多接回原本的坡。 */
  const pads: { b: Box; y: number }[] = [];
  const ground = (x: number, z: number): number => { let h = land(x, z); for (const p of pads) if (Math.abs(p.b.x - x) < 9 && Math.abs(p.b.z - z) < 9) { const t = Math.max(0, 1 - Math.max(0, gap(p.b, x, z)) / 1.5); h += (p.y - h) * t * t * (3 - 2 * t); } return h; };
  const r = new Rng(seed);
  const map: TownMap = { ...base, land: (x, z) => (beyond(x, z) > 0 ? wild(x, z) : ground(x, z)), solids: [...base.solids], spots: [...base.spots], floors: [...base.floors], ramps: [...base.ramps], doors: [...base.doors], nodes: { ...base.nodes }, edges: [...base.edges], plants: [...base.plants], bounds: { x0: RING.x - 540, x1: RING.x + 540, z0: RING.z - 540, z1: RING.z + 540 } };
  const placed: Placed[] = [], rooms: Room[] = [], homes: Home[] = [], names = new Map<string, string>(), i0 = base.inside;
  let serial = 0;
  rooms.push({ id: 'inn', kind: 'inn', name: '餘燈', ...i0, y0: 0.2, top: 6.1, turn: [(i0.x0 + i0.x1) / 2, (i0.z0 + i0.z1) / 2, 1, 0], hw: (i0.x1 - i0.x0) / 2, hd: (i0.z1 - i0.z0) / 2, way: [], recipe: null });

  /** 擺放組件。y 是離地高度。 */
  const put = (kind: string, x: number, z: number, yaw = 0, y = 0, s = 1, tint?: number): Placed => add({ kind, x, y: ground(x, z) + y, z, yaw: ((yaw % 360) + 360) % 360, s, ...(tint === undefined ? {} : { tint }) });
  const add = (p: Placed, room?: string): Placed => { placed.push(p); const q = lay(parts, p, room ? `@${room}` : `#${serial}`, `c${serial}`); map.solids.push(...q.solids); map.spots.push(...q.spots); serial++; return p; };

  // ---- 路網：沿著彎曲的街道放節點，座標相同就是路口 ----
  const key = (x: number, z: number) => `${Math.round(x * 5)},${Math.round(z * 5)}`, at = new Map<string, string>();
  const node = (id: string, x: number, z: number) => { map.nodes[id] = [x, z]; return id; };
  const link = (a: string, b: string) => { if (a !== b) map.edges.push([a, b]); };
  const path: { x: number; z: number; w: number; id: string }[] = [], dots: { x: number; z: number; w: number }[] = [];
  for (const s of STREETS) {
    let last = '';
    s.line.forEach(([x, z], i) => {
      let id = at.get(key(x, z));
      if (!id) { id = node(`r${path.length}`, x, z); at.set(key(x, z), id); path.push({ x, z, w: s.w, id }); }
      if (last) link(last, id);
      last = id;
      const q = s.line[i + 1];
      if (q) { const n = Math.ceil(Math.hypot(q[0] - x, q[1] - z) / 0.9); for (let k = 0; k < n; k++) dots.push({ x: x + ((q[0] - x) * k) / n, z: z + ((q[1] - z) * k) / n, w: s.w }); } else dots.push({ x, z, w: s.w });
    });
  }
  for (const z of BRIDGES) { const a = at.get(key(...head(z, -1))), b = at.get(key(...head(z, 1))); if (a && b) { const m = node(`r${path.length}`, canal(z), z); path.push({ x: canal(z), z, w: 3, id: m }); link(a, m); link(m, b); } }
  const nearest = (x: number, z: number, ok: (q: (typeof path)[number]) => boolean = () => true): string => { let best = 1e9, id = ''; for (const q of path) { const d = Math.hypot(q.x - x, q.z - z); if (d < best && ok(q)) { best = d; id = q.id; } } return id; };
  const cells = new Map<number, typeof dots>();
  for (const d of dots) { const k = Math.floor(d.x / 8) * 1000 + Math.floor(d.z / 8); (cells.get(k) ?? cells.set(k, []).get(k)!).push(d); }
  /** 離最近的路緣多遠；負值在路上。 */
  const curb = (x: number, z: number): number => { let m = 12; const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of cells.get(a * 1000 + b) ?? []) m = Math.min(m, Math.hypot(q.x - x, q.z - z) - q.w / 2); return m; };

  // ---- 保留地與已占用的地 ----
  const boxes: Box[] = [];
  const kept = (x: number, z: number, g: number): boolean => x < SIZE.x0 + 1.2 + g || x > SIZE.x1 - 1.2 - g || z < SIZE.z0 + 1.2 + g || z > SIZE.z1 - 1.2 - g || (x < CORNER.x1 + g && z > CORNER.z0 - g && z < CORNER.z1 + g) || (x < 24 && x > 11 && z > 9 && z < 17.5)
    || Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r + g || Math.hypot(x - PARK.x, z - PARK.z) < PARK.r + g || Math.hypot(x - HILL.x, z - HILL.z) < 13 + g || Math.abs(x - canal(z)) < 5 + g;
  const corners = (b: Box, g = 0): [number, number][] => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 0]].map(([u, v]) => { const a = u! * (b.hw + g), q = v! * (b.hd + g); return [b.x + a * b.c + q * b.s, b.z - a * b.s + q * b.c]; });
  const free = (b: Box, g: number, road = 0.12): boolean => {
    if (corners(b).some(([x, z]) => kept(x, z, 0.3))) return false;
    const big = { ...b, hw: b.hw + g, hd: b.hd + g };
    for (const o of boxes) if (Math.abs(o.x - b.x) < 16 && Math.abs(o.z - b.z) < 16 && hits(big, o)) return false;
    const R = Math.hypot(b.hw, b.hd) + 4, i = Math.floor(b.x / 8), j = Math.floor(b.z / 8);
    for (let a = i - 2; a <= i + 2; a++) for (let c = j - 2; c <= j + 2; c++) for (const q of cells.get(a * 1000 + c) ?? []) if (Math.hypot(q.x - b.x, q.z - b.z) < R && gap(b, q.x, q.z) < q.w / 2 + road) return false;
    return true;
  };

  // ---- 街頭場景：先留空地，房子再往旁邊讓 ----
  const nearDoor: [number, number][] = [];
  const sites: Site[] = [], keepClear: [number, number, number][] = [];
  const turned = (x: number, z: number, q: { x: number; z: number }) => Math.atan2(q.x - x, q.z - z) / RAD;
  const even = (x: number, z: number, R: number, max: number) => Math.abs(ground(x + R, z) - ground(x - R, z)) <= max && Math.abs(ground(x, z + R) - ground(x, z - R)) <= max;
  const open = path.filter((q) => !kept(q.x, q.z, 1) && q.w >= 2.8);

  // ---- 每一區獨有的地標：最先挑位置 ----
  const landmarks: Landmark[] = [];
  for (const k of LANDMARKS) {
    let spot: { x: number; z: number; yaw: number; road: string } | null = null;
    if (k.fixed) { const s = STREETS.find((q) => q.name === k.fixed)!, i = Math.floor(s.line.length * 0.52), a = s.line[i]!, b = s.line[i + 1]!; spot = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD, road: nearest(a[0], a[1]) }; }
    else if (k.water) spot = { x: canal(k.z) + 2.35, z: k.z, yaw: Math.atan2(canal(k.z + 1) - canal(k.z - 1), 2) / RAD, road: '' };
    else {
      let best = 1e9;
      for (const q of open) for (let n = 0; n < 12; n++) {
        const a = (n / 12) * 6.283, off = q.w / 2 + k.d / 2 + 0.7, x = q.x + Math.cos(a) * off, z = q.z + Math.sin(a) * off, far = Math.hypot(x - k.x, z - k.z), yaw = turned(x, z, q);
        if (far < best && even(x, z, 2, 1.6) && free(box(x, z, yaw, k.w, k.d), 0.3)) { best = far; spot = { x, z, yaw, road: q.id }; }
      }
    }
    if (!spot) throw new Error(`放不下地標 ${k.name}`);
    const { x, z, yaw } = spot, y = k.water ? 0 : ground(x, z), self = { x, z, yaw, s: 1 };
    landmarks.push({ ...k, x, y, z, yaw });
    for (const [a, c, hw, hd, h] of k.solids) { const [u, w] = into(self, a, c); map.solids.push([u, y + h / 2 - 1, w, hw, h / 2 + 1, hd, yaw]); if (k.fixed) { const b = box(u, w, yaw, hw * 2 + 0.6, hd * 2 + 0.6); boxes.push(b); } }
    if (!k.fixed && !k.water) { boxes.push(box(x, z, yaw, k.w, k.d)); const f = into(self, 0, k.d / 2 + 0.3); nearDoor.push(f); link(node(`m${k.id}`, ...f), spot.road); }
    if (k.id === 'furnace') { const [u, w] = into(self, 0, -0.8), [a, b] = into(self, 0, 2.6); map.spots.push({ kind: 'smoke', pos: [u, y + 9.8, w], yaw: 0 }, { kind: 'lamp', pos: [a, y + 0.9, b], yaw: 0 }); }
    const t = into(self, k.look[0], k.look[1]);
    map.spots.push({ kind: 'thing', id: `mark#${k.id}`, use: 'landmark', pos: [t[0], (k.water ? 0 : ground(...t)) + k.look[2], t[1]], yaw });
  }

  // ---- 街頭場景的空地：房子再往旁邊讓 ----
  {
    // 每一種先各留一處，需要空地最大的先挑
    const big = SCENES.map((_, k) => k).sort((a, b) => SCENES[b]!.r - SCENES[a]!.r);
    for (let n = 0; n < SCENES.length + 30; n++) {
      const kind = SCENES[n < SCENES.length ? big[n]! : (n * 7) % SCENES.length]!;
      for (let tries = 0; tries < 400; tries++) {
        const q = r.pick(open), a = r.range(0, 6.283), R = kind.r, x = q.x + Math.cos(a) * (q.w / 2 + R + 0.3), z = q.z + Math.sin(a) * (q.w / 2 + R + 0.3), { style } = zoneAt(x, z);
        if ((kind.zone && !kind.zone.includes(style)) || sites.some((s) => Math.hypot(s.x - x, s.z - z) < 14) || !even(x, z, R, 0.9)) continue;
        const yaw = turned(x, z, q), b = box(x, z, yaw, R * 2, R * 2);
        if (!free(b, 0.1, 0.05)) continue;
        boxes.push(b);
        const id = `s${sites.length}`, door = into({ x, z, yaw, s: 1 }, 0, R + 0.1);
        nearDoor.push(door); link(node(id, ...door), q.id);
        sites.push({ id, x, y: ground(x, z), z, yaw, r: R, node: id, style }); keepClear.push([x, z, R]);
        break;
      }
    }
  }

  // ---- 房屋 ----
  const shops = [...RECIPES];
  const level = (b: Box): number => { const h = corners(b).map(([x, z]) => ground(x, z)); return Math.max(...h) - Math.min(...h); };
  const build = (x: number, z: number, yaw: number, spec: House, q: Recipe | null, road: string): void => {
    const id = `b${serial++}`, self = { x, z, yaw, s: 1 }, district = zoneAt(x, z).name, kind = q?.kind ?? 'house';
    const [dx, dz] = into(self, spec.door, spec.d / 2 + 0.55);
    if (q) pads.push({ b: box(x, z, yaw, spec.w + 0.3, spec.d + 0.9), y: ground(dx, dz) });
    const y = ground(dx, dz), low = Math.min(...corners(box(x, z, yaw, spec.w, spec.d)).map(([a, b]) => ground(a, b)));
    spec.base = Math.max(0.3, y - low + 0.4);
    const door = node(`d${id}`, dx, dz);
    nearDoor.push([dx, dz]); link(door, road);
    const home: Home = { id, kind, x, y, z, yaw, node: door, district, spec };
    homes.push(home);
    const solid = (a: number, c: number, w: number, d: number, h: number) => { const [u, v] = into(self, a, c); map.solids.push([u, y + h / 2 - 2, v, w / 2, h / 2 + 2, d / 2, yaw]); };
    const H = spec.floors.reduce((a, b) => a + b, 0);
    if (spec.chimney) { const [u, v] = into(self, ...spec.chimney); map.spots.push({ kind: 'smoke', pos: [u, y + H + rise(spec) + 0.75, v], yaw: 0 }); }
    if (!q && spec.lamp) { const [u, v] = into(self, spec.door + 0.85, spec.d / 2 + 0.3); map.spots.push({ kind: 'lamp', pos: [u, y + 1.55, v], yaw }); }
    if (!q) {
      const g = spec.wing, mw = spec.w - (g?.w ?? 0);
      solid(g ? (-g.s * g.w) / 2 : 0, 0, mw, spec.d, H);
      if (g) solid((g.s * mw) / 2, -(spec.d - g.d) / 2, g.w, g.d, g.h);
      return;
    }
    // 外牆留出門洞，樓上是實心的
    const { door: dc } = spec.front!, W = spec.w, D = spec.d, wallAt = (a: number, c: number, w: number, d: number) => { const [u, v] = into(self, a, c); map.solids.push([u, y + 1.5, v, w / 2, 1.5, d / 2, yaw]); };
    wallAt(0, -D / 2 + 0.1, W, 0.24); wallAt(-W / 2 + 0.1, 0, 0.24, D); wallAt(W / 2 - 0.1, 0, 0.24, D);
    wallAt((-W / 2 + dc - 0.58) / 2, D / 2 - 0.1, dc - 0.58 + W / 2, 0.24); wallAt((W / 2 + dc + 0.58) / 2, D / 2 - 0.1, W / 2 - dc - 0.58, 0.24);
    { const [u, v] = into(self, 0, 0); map.solids.push([u, y + 3.1 + (H - 3.1) / 2, v, W / 2, (H - 3.1) / 2, D / 2, yaw]); }
    const hw = W / 2 - 0.1, hd = D / 2 - 0.1, c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), ex = Math.abs(c) * hw + Math.abs(s) * hd, ez = Math.abs(s) * hw + Math.abs(c) * hd;
    const inside = interior(spec), at2 = (p: [number, number]) => into(self, ...p), room: Room = { id, kind, name: q.name, x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez, y0: y + 0.1, top: y + 3.1, turn: [x, z, c, s], hw, hd, way: inside.way.map(at2), recipe: q };
    spec.name = q.name;
    if (inside.keeper) { const [u, w] = at2([inside.keeper[0], inside.keeper[1]]); room.keeper = [u, y + 0.18, w, (yaw + inside.keeper[2]) * RAD]; }
    if (inside.till) { const [u, w] = at2(inside.till); room.till = [u, y + 1.33, w]; }
    inside.pieces.forEach((p, k) => {
      const [u, w] = at2([p.x, p.z]); add({ kind: p.k, x: u, y: y + (/^hang|^chandelier|hang$/.test(p.k) ? 2.9 : 0.18), z: w, yaw: (((yaw + p.yaw) % 360) + 360) % 360, s: 1 }, id);
      if (k === inside.curio) { const a = (p.yaw * Math.PI) / 180, [e, f] = at2([p.x + Math.sin(a) * 0.35, p.z + Math.cos(a) * 0.35]); map.spots.push({ kind: 'thing', id: `curio@${id}`, use: 'curio', pos: [e, y + 1.5, f], yaw }); }
    });
    { const m = dc < 0 ? 1 : -1, [u, w] = at2([dc + m * 1.02, D / 2 + 0.3]); map.spots.push({ kind: 'lamp', pos: [u, y + 1.45, w], yaw }); }
    rooms.push(room);
    map.floors.push({ x0: room.x0, x1: room.x1, z0: room.z0, z1: room.z1, y: y + 0.18, s: ['stone', 'tile'].includes(q.floor) ? 'stone' : q.floor === 'rush' ? 'grass' : 'wood', turn: [x, z, c, s, hw + 0.1, hd + 0.1] });
    const [hx, hz] = at2([dc - 0.56, D / 2 - 0.1]);
    map.doors.push({ id, model: 'roomdoor', pos: [hx, y + 0.18, hz], yaw, w: 1.12, open: -100 });
    link(door, node(`i${id}`, ...at2(inside.enter))); link(`i${id}`, node(`t${id}`, ...at2(inside.stand)));
    names.set(id, q.name); home.room = id;
  };
  let wait = 2;
  // 第二輪把縫隙與後院填上小房子
  for (const fill of [false, true]) for (const street of [...STREETS].sort((a, b) => b.w - a.w)) {
    // 沿街一公尺一公尺往前量，兩側各自找位置
    const pts: { x: number; z: number; a: number }[] = [];
    street.line.forEach(([x, z], i) => { const q = street.line[i + 1]; if (!q) return; const L = Math.hypot(q[0] - x, q[1] - z), n = Math.max(1, Math.round(L / 0.8)); for (let k = 0; k < n; k++) pts.push({ x: x + ((q[0] - x) * k) / n, z: z + ((q[1] - z) * k) / n, a: Math.atan2(q[0] - x, q[1] - z) }); });
    for (const side of [1, -1]) {
      let i = r.int(0, 3);
      while (i < pts.length) {
        const style0 = zoneAt(pts[i]!.x, pts[i]!.z).style;
        let done = false;
        for (const shrink of fill ? [0.72, 0.58, 0.48] : [1, 0.78, 0.6]) {
          const m0 = pts[Math.min(pts.length - 1, i + 3)]!, style = zoneAt(m0.x + Math.cos(m0.a) * side * 6, m0.z - Math.sin(m0.a) * side * 6).style ?? style0;
          const shop = wait <= 0 && shops.length > 0 && shrink === 1 ? shops[0]! : null;
          let spec = design(r, style, 11 * shrink);
          // 跟附近的房子太像就重新設計
          const by = homes.filter((h) => Math.hypot(h.x - m0.x, h.z - m0.z) < 18).map((h) => h.spec);
          for (let k = 0; k < 12 && by.some((q) => unlike(spec, q) < 3); k++) spec = design(r, style, 11 * shrink);
          if (shop) {
            const mirror = r.pick([1, -1] as const), i = furnish(shop, new Rng(1), mirror);
            Object.assign(spec, { w: shop.w, d: shop.d, door: i.door, wing: null, turret: 0, shop: shop.kind, lean: 0, front: { door: i.door, win: i.win, recipe: shop } }); spec.floors[0] = 3.1; spec.jut[0] = 0; if (spec.floors.length < 2) { spec.floors.push(r.range(2.2, 2.9)); spec.jut.push(0); }
            if (spec.chimney) spec.chimney = [r.pick([-0.34, 0.34]) * shop.w, -0.2 * shop.d];
          }
          const mid = pts[Math.min(pts.length - 1, i + Math.round(spec.w / 1.6))]!, nx = Math.cos(mid.a) * side, nz = -Math.sin(mid.a) * side;
          const back = shop ? 1.15 : fill ? r.range(0.5, 7.5) : style === 'river' || style === 'tower' ? r.range(0.35, 0.8) : style === 'wheat' ? r.range(1, 3.4) : r.range(0.45, 1.7), off = street.w / 2 + back + spec.d / 2, x = mid.x + nx * off, z = mid.z + nz * off;
          const yaw = Math.atan2(-nx, -nz) / RAD + (shop ? 0 : r.range(-3.5, 3.5)), b = box(x, z, yaw, spec.w, spec.d);
          if (!free(b, 0.08) || keepClear.some(([a, c, R]) => gap(b, a, c) < R)) continue;
          if (shop && level(box(x, z, yaw, spec.w, spec.d + 2)) > 1.3) continue;
          const [dx, dz] = into({ x, z, yaw, s: 1 }, spec.door, spec.d / 2 + 0.55);
          // 門口要走得到街上
          const road = nearest(dx, dz, (q) => Math.hypot(q.x - dx, q.z - dz) < 9 && boxes.every((o) => { for (let k = 1; k < 24; k++) if (gap(o, dx + ((q.x - dx) * k) / 24, dz + ((q.z - dz) * k) / 24) < 0.32) return false; return true; }) && [1, 2, 3, 4, 5, 6, 7].every((k) => gap(b, dx + ((q.x - dx) * k) / 8, dz + ((q.z - dz) * k) / 8) > 0.3));
          if (!road) continue;
          // 之後的房子不能擋住這條路
          { const q = map.nodes[road]!; for (let k = 0; k <= 16; k++) keepClear.push([dx + ((q[0] - dx) * k) / 16, dz + ((q[1] - dz) * k) / 16, 0.42]); }
          boxes.push(b);
          if (shop) { shops.shift(); wait = 6; } else wait--;
          build(x, z, yaw, spec, shop, road);
          i += Math.round((spec.w + (r.next() < 0.62 ? 0.1 : r.next() < 0.6 ? r.range(1, 2.4) : r.range(3, 6))) / 0.8);
          done = true;
          break;
        }
        if (!done) i++;
      }
    }
  }

  // ---- 根心廣場 ----
  const heart: [number, number] = [75, 29];
  {
    const [hx, hz] = heart, ring = Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 6.283 + 0.1; return node(`p${k}`, hx + Math.cos(a) * 7.9, hz + Math.sin(a) * 7.9); });
    put('heart', hx, hz, 0); put('hall', 82, 45.5, 6); put('fountain', 90, 32);
    ring.forEach((n, k) => link(n, ring[(k + 1) % 8]!));
    const ways: [number, number, number, number][] = [];
    for (const [x, z] of [[60, 22], [95, 24], [62, 46], [91, 50]] as const) {
      const end = nearest(x, z), [ex, ez] = map.nodes[end]!;
      let n = ring.reduce((a, b) => (Math.hypot(map.nodes[a]![0] - ex, map.nodes[a]![1] - ez) < Math.hypot(map.nodes[b]![0] - ex, map.nodes[b]![1] - ez) ? a : b));
      if (x === 91) { link(end, node('hallE', 93, 41)); link('hallE', node('hallS', 86, 36.5)); n = ring[1]!; link('hallS', n); ways.push([93, 41, 91, 50], [93, 41, 86, 36.5], [86, 36.5, ...map.nodes[n]!]); continue; }
      link(end, n); ways.push([ex, ez, ...map.nodes[n]!]);
    }
    const apart = ([ax, az, bx, bz]: [number, number, number, number], x: number, z: number): number => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
    for (let k = 0; k < 15; k++) { const a = (k / 15) * 6.283 + 0.2, R = 11.5 + (k % 3) * 1.7, x = hx + Math.cos(a) * R, z = hz + Math.sin(a) * R; if (Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r - 1.5 && Math.hypot(x - 90, z - 32) > 4.4 && Math.hypot(x - 82, (z - 45.5) * 1.5) > 9.6 && ways.every((w) => apart(w, x, z) > 2.2) && placed.every((p) => p.kind !== 'stall' || Math.hypot(p.x - x, p.z - z) > 3.6)) put('stall', x, z, Math.atan2(hx - x, hz - z) / RAD + r.range(-16, 16)); }
    for (const [x, z, q] of [[63, 19, 40], [93, 19, 150], [60, 36, 20]] as const) if (ways.every((w) => apart(w, x, z) > 1)) put('banner', x, z, q);
    for (const dx of [-5, 0, 5]) for (const k of ['fruit', 'greens', 'basket', 'sackopen']) put(k, 82 + dx + r.range(-1.2, 1.2), 45.5 + r.range(-2, 2), r.range(0, 360));
    names.set('p6', '根心');
  }
  // ---- 山頂的燈堂 ----
  {
    const { x, z } = HILL;
    put('chapel', x, z - 0.5, 0);
    const n = nearest(165, -18), e = node('chapelE', x + 7.4, z + 6.5), w = node('chapelW', x - 7.4, z + 6.5), f = node('chapelN', x, z + 8.6);
    link(f, e); link(f, w); link(f, n);
    for (const s of [-1, 1]) { put('bench', x + s * 9.5, z + 1, -s * 90); put('banner', x + s * 3.4, z + 8, 90); put('blossom', x + s * 10, z - 7, r.range(0, 360), 0, 0.9, r.next()); put('planter', x + s * 7.6, z + 9.6, 0); }
  }
  // ---- 根鬚園 ----
  {
    const { x: cx, z: cz } = PARK;
    put('fountain', cx, cz);
    put('windmill', 178, 84, 215); placed.push({ kind: 'sails', x: 178 + Math.sin(215 * RAD) * 2.95, y: ground(178, 84) + 7.7, z: 84 + Math.cos(215 * RAD) * 2.95, yaw: 215, s: 1 });
    const c = [node('k0', cx + 3.9, cz), node('k1', cx, cz + 3.9), node('k2', cx - 3.9, cz), node('k3', cx, cz - 3.9)], lanes: [number, number, number, number][] = [];
    c.forEach((n, k) => link(n, c[(k + 1) % 4]!));
    for (const [n, x, z] of [['k2', 147, 72], ['k0', 183, 72], ['k3', 165, 54]] as const) { const q = nearest(x, z), a = map.nodes[n]!, b = map.nodes[q]!, mx = (a[0] + b[0]) / 2 + (x === 165 ? 2.4 : 0), mz = (a[1] + b[1]) / 2 + (x === 165 ? 0 : 2.6), m = node(`${n}m`, mx, mz); link(n, m); link(m, q); lanes.push([a[0], a[1], mx, mz], [mx, mz, b[0], b[1]]); }
    const lane = (x: number, z: number) => Math.min(...lanes.map(([ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); }));
    const open = (x: number, z: number, g: number) => Math.hypot(x - cx, z - cz) > 5.6 + g && Math.hypot(x - cx, z - cz) < PARK.r - g && lane(x, z) > 1.3 + g && curb(x, z) > 0.2 + g && Math.hypot(x - 178, z - 84) > 4 + g;
    const trees: [number, number][] = [];
    for (let i = 0; i < 700 && trees.length < 26; i++) { const x = cx + r.range(-21, 21), z = cz + r.range(-21, 21); if (!open(x, z, 0.6) || trees.some(([a, b]) => Math.hypot(a - x, b - z) < 2.9)) continue; trees.push([x, z]); put(r.pick(['tree', 'tree', 'blossom', 'birch', 'willow', 'maple']), x, z, r.range(0, 360), 0, r.range(0.6, 1.4), r.next()); }
    for (let k = 0; k < 5; k++) { const a = k * 1.257 + 0.6, x = cx + Math.cos(a) * 6.3, z = cz + Math.sin(a) * 6.3; if (lane(x, z) > 1.2 && trees.every(([u, v]) => Math.hypot(u - x, v - z) > 1.6)) put('bench', x, z, Math.atan2(cx - x, cz - z) / RAD); }
    for (let i = 0; i < 620; i++) { const x = cx + r.range(-21, 21), z = cz + r.range(-21, 21); if (open(x, z, 0)) map.plants.push([r.pick(['grass', 'grass', 'grass', 'clover', 'daisy', 'bellflower', 'poppy', 'fern', 'bush', 'wheatgrass', 'ambercap', 'rootfern']), +x.toFixed(2), +ground(x, z).toFixed(2), +z.toFixed(2), Math.round(r.range(0, 360)), +r.range(0.8, 1.4).toFixed(2)]); }
  }

  // ---- 運河：石欄、橋、船與釣位 ----
  const banks: City['banks'] = [];
  for (const s of [-1, 1]) for (let z = SIZE.z0 + 1.2; z < SIZE.z1; z += 2.4) {
    if (BRIDGES.some((b) => Math.abs(b - z) < 3.5)) continue;
    const x = canal(z) + s * 3.85, yaw = Math.atan2(canal(z + 1) - canal(z - 1), 2) / RAD + 90;
    placed.push({ kind: 'parapet', x, y: 0, z, yaw, s: 1, tint: 0.5 }); map.solids.push([x, 0.6, z, 1.25, 0.6, 0.2, yaw]);
  }
  for (const q of path) { const u = Math.abs(q.x - canal(q.z)); if (Math.abs(u - 7.4) < 0.3 && BRIDGES.every((b) => Math.abs(b - q.z) > 5)) { const s = Math.sign(canal(q.z) - q.x); banks.push({ node: q.id, stand: [q.x + s * 2.95, q.z], face: [canal(q.z), q.z] }); } }
  for (const z of BRIDGES) {
    const cx = canal(z);
    put('bridge', cx, z);
    map.spots.push({ kind: 'thing', id: `rail#${z}`, use: 'bridge', pos: [cx, 1.95, z + 2.2], yaw: 0 }, { kind: 'thing', id: `rail2#${z}`, use: 'bridge', pos: [cx, 1.95, z - 2.2], yaw: 180 });
    map.ramps.push({ x0: cx - 6.5, x1: cx - 2.5, z0: z - 2.3, z1: z + 2.3, y0: 0, y1: 0.95, s: 'stone', axis: 'x' }, { x0: cx + 2.5, x1: cx + 6.5, z0: z - 2.3, z1: z + 2.3, y0: 0.95, y1: 0, s: 'stone', axis: 'x' });
    map.floors.push({ x0: cx - 2.5, x1: cx + 2.5, z0: z - 2.3, z1: z + 2.3, y: 0.95, s: 'stone' });
  }
  for (let i = 0; i < 22; i++) { const z = r.range(SIZE.z0 + 8, SIZE.z1 - 8); if (BRIDGES.every((b) => Math.abs(b - z) > 5)) placed.push({ kind: 'boat', x: canal(z) + r.pick([-2.2, 2.2]), y: -1.12, z, yaw: Math.atan2(canal(z + 1) - canal(z - 1), 2) / RAD + r.pick([0, 180]) + r.range(-12, 12), s: r.range(0.8, 1.15) }); }

  // ---- 城牆與角樓 ----
  const gate = (x: number, z: number) => GATES.some((g) => Math.hypot(g.x - x, g.z - z) < 1);
  for (let x = SIZE.x0 + 5; x < SIZE.x1; x += 10) { if (!gate(x, SIZE.z0 - 0.5)) put('wallseg', x, SIZE.z0 - 0.5, 0, -0.8); if (!gate(x, SIZE.z1 + 0.5)) put('wallseg', x, SIZE.z1 + 0.5, 180, -0.8); }
  // 四座城門：石拱，兩側補上短牆
  for (const g of GATES) {
    const side = g.yaw === 90 ? [0, 1] as const : [1, 0] as const;
    put('arch', g.x, g.z, g.yaw);
    for (const s of [-1, 1]) for (const o of [4.3]) placed.push({ kind: 'gardenwall', x: g.x + side[0] * s * o, y: -0.1, z: g.z + side[1] * s * o, yaw: g.yaw, s: 1 });
    for (const s of [-1, 1]) map.solids.push([g.x + side[0] * s * 4.4, 3, g.z + side[1] * s * 4.4, 1.3, 3.4, 0.7, g.yaw]);
  }
  for (let z = SIZE.z0 + 5; z < SIZE.z1; z += 10) { if (!gate(SIZE.x1 + 0.5, z)) put('wallseg', SIZE.x1 + 0.5, z, -90, -0.8); if ((z < -8 || z > 24) && !gate(SIZE.x0 - 0.5, z)) put('wallseg', SIZE.x0 - 0.5, z, 90, -0.8); }
  for (const [x, z] of [[SIZE.x0 - 2, SIZE.z0 - 2], [SIZE.x1 + 2, SIZE.z0 - 2], [SIZE.x0 - 2, SIZE.z1 + 2], [SIZE.x1 + 2, SIZE.z1 + 2], [canal(SIZE.z0), SIZE.z0 - 2.4], [canal(SIZE.z1), SIZE.z1 + 2.4], [SIZE.x1 + 2.6, 14], [SIZE.x1 + 2.6, -60], [SIZE.x1 + 2.6, 70], [40, SIZE.z0 - 2.4], [160, SIZE.z0 - 2.4], [50, SIZE.z1 + 2.4], [SIZE.x0 - 3, 25], [SIZE.x0 - 3, -50]] as const) put('tower', x, z, 0, -0.8);

  // ---- 從街角通往長街與後巷 ----
  put('arch', 21, 13.6, 90);
  const mouth = nearest(16, 13.6);
  link(mouth, node('mouth2', 12.0, 13.4)); link('mouth2', 'h3');
  link('alleyEnd', node('back', 6.9, -6.6)); link('back', nearest(6.9, -10));
  for (const [x, z] of [[17.2, 11.3], [18.4, 16.4]] as const) put('pot2', x, z);

  // ---- 街邊的東西：依區域而不同 ----
  const clear = (x: number, z: number, g: number) => !kept(x, z, 0.4) && !(Math.abs(x - canal(z)) < 9 && BRIDGES.some((b) => Math.abs(b - z) < 3)) && nearDoor.every(([a, b]) => Math.abs(a - x) > 9 || Math.hypot(a - x, b - z) > g) && boxes.every((o) => Math.abs(o.x - x) > 12 || gap(o, x, z) > 0.34) && keepClear.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + 0.45);
  const taken: [number, number][] = [], stones: V3[] = [];
  const LITTER: Record<Style, string[]> = {
    gate: ['barrel', 'crate', 'pot', 'pot2', 'planter', 'bench', 'broom', 'hatch', 'cart'], craft: ['firewood', 'barrel', 'wheel', 'trough', 'crate', 'bucket', 'ladder', 'sack', 'firewood'], river: ['fishrack', 'barrel', 'crate', 'basket', 'bucket', 'sack', 'pot', 'fishrack'],
    lamp: ['planter', 'pot', 'pot2', 'bench', 'hedge', 'planter'], wheat: ['hay', 'sackopen', 'basket', 'greens', 'trough', 'pot', 'hay', 'bucket', 'crops'], root: ['firewood', 'bucket', 'basket', 'stool', 'pot', 'broom', 'sack'], tower: ['barrel', 'crate', 'sack', 'ladder', 'stool', 'bucket', 'table'],
  };
  for (const h of homes) for (let k = 0; k < 4; k++) {
    const [x, z] = into({ x: h.x, z: h.z, yaw: h.yaw, s: 1 }, r.range(-0.55, 0.55) * h.spec.w, h.spec.d / 2 + r.range(0.4, 0.9));
    if (r.next() > 0.6 || curb(x, z) < -0.35 || !clear(x, z, 1.25) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 1)) continue;
    const kind = r.pick(LITTER[h.spec.style]), long = ['bench', 'planter', 'cart', 'trough', 'hatch', 'hay', 'table', 'hedge', 'crops', 'fishrack', 'firewood'].includes(kind);
    if (long && (curb(x, z) < 0.25 || boxes.some((o) => gap(o, x, z) < 0.5) || !clear(x, z, 2.2))) continue;
    taken.push([x, z]);
    if (kind === 'wheel') placed.push({ kind, x, y: ground(x, z) + 0.45, z, yaw: h.yaw, s: 1 }); else put(kind, x, z, h.yaw + (long ? 0 : r.range(-40, 40)), 0, long ? 1 : r.range(0.85, 1.15));
  }
  // 三十六盞石燈，沿著坡道排到山頂
  { const way = STREETS.find((s) => s.name === '燈堂坡道')!; let n = 0, run = 0; way.line.forEach(([x, z], i) => { const q = way.line[i + 1]; if (!q) return; const L = Math.hypot(q[0] - x, q[1] - z); for (let k = 0; k < L && n < 36; k += 0.5) { run -= 0.5; if (run > 0) continue; const t = k / L, px = x + (q[0] - x) * t, pz = z + (q[1] - z) * t; for (const e of n % 2 ? [1, -1] : [-1, 1]) { const u = px + ((q[1] - z) / L) * e * (way.w / 2 + 0.25), v = pz - ((q[0] - x) / L) * e * (way.w / 2 + 0.25); if (curb(u, v) < 0.1 || nearDoor.some(([a, b]) => Math.hypot(a - u, b - v) < 1) || boxes.some((o) => gap(o, u, v) < 0.3)) continue; stones.push([u, ground(u, v), v]); map.solids.push([u, ground(u, v) + 0.6, v, 0.2, 0.6, 0.2, 0]); if (n % 3 === 0 && n !== 30) map.spots.push({ kind: 'lamp', pos: [u, ground(u, v) + 0.45, v], yaw: 0 }); taken.push([u, v]); n++; run = 2.7; break; } } }); }
  // 街燈只在夠寬的路上，窄巷靠窗光與燈堂的人
  for (const s of STREETS) { if (s.w < 3.5) continue; let run = r.range(4, 12); s.line.forEach(([x, z], i) => { const q = s.line[i + 1]; if (!q) return; const L = Math.hypot(q[0] - x, q[1] - z); run -= L; if (run > 0) return; for (const e of r.next() < 0.5 ? [1, -1] : [-1, 1]) { const u = x + ((q[1] - z) / L) * e * (s.w / 2 - 0.1), v = z - ((q[0] - x) / L) * e * (s.w / 2 - 0.1); if (clear(u, v, 1.5) && curb(u, v) > -0.35 && taken.every(([a, b]) => Math.hypot(a - u, b - v) > 1.2)) { put(LAMPS[zoneAt(u, v).style], u, v, Math.atan2(x - u, z - v) / RAD); taken.push([u, v]); run = r.range(13, 24); return; } } }); }
  // 跨街的晾衣繩與旗子：只掛在兩邊都有房子的地方
  for (const q of path) { if (q.w > 5.2 || r.next() > 0.16 || kept(q.x, q.z, 2)) continue; const st = zoneAt(q.x, q.z).style; if (st === 'lamp') continue; const near = homes.filter((h) => Math.hypot(h.x - q.x, h.z - q.z) < 9 && h.spec.floors.length > 1); if (near.length < 2) continue; const a = near[0]!, b = near.find((h) => (h.x - q.x) * (a.x - q.x) + (h.z - q.z) * (a.z - q.z) < 0); if (b) placed.push({ kind: st === 'gate' || st === 'wheat' ? 'pennants' : 'laundry', x: q.x, y: ground(q.x, q.z) + r.range(3.6, 5), z: q.z, yaw: -Math.atan2(b.z - a.z, b.x - a.x) / RAD, s: (q.w + 1.6) / 5.6 }); }

  // ---- 房子後面：樹、菜圃、雞、柴堆 ----
  const hens: [number, number][] = [], stuff: [number, number, number][] = [];
  const yard = (x: number, z: number, g: number) => !kept(x, z, 0.3) && curb(x, z) > 0.5 + g * 0.6 && boxes.every((o) => Math.abs(o.x - x) > 14 || gap(o, x, z) > g) && stuff.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + g) && nearDoor.every(([a, b]) => Math.hypot(a - x, b - z) > g + 0.9) && keepClear.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + g);
  const BACK: Record<Style, [string, number, number][]> = {
    gate: [['tree', 1.3, 5], ['well', 1.3, 0.12], ['crops', 1.3, 2], ['firewood', 0.8, 1]], craft: [['firewood', 0.8, 4], ['barrel', 0.5, 3], ['crate', 0.5, 2], ['wheel', 0.4, 1], ['tree', 1.3, 1]], river: [['fishrack', 0.8, 0.7], ['barrel', 0.5, 2], ['tree', 1.3, 2], ['bucket', 0.3, 1]],
    lamp: [['tree', 1.3, 6], ['hedge', 1.3, 4], ['bench', 1, 1], ['planter', 0.8, 2]], wheat: [['crops', 1.3, 8], ['tree', 1.3, 4], ['hay', 0.8, 3], ['well', 1.3, 0.12], ['gardenwall', 1.5, 1]], root: [['tree', 1.3, 7], ['firewood', 0.8, 1], ['well', 1.3, 0.12]], tower: [['barrel', 0.5, 2], ['tree', 1.3, 2], ['table', 0.9, 1], ['crate', 0.5, 2]],
  };
  for (let i = 0; i < 5200; i++) {
    const x = r.range(SIZE.x0 + 2, SIZE.x1 - 2), z = r.range(SIZE.z0 + 2, SIZE.z1 - 2), list = BACK[zoneAt(x, z).style];
    let n = r.next() * list.reduce((a, b) => a + b[2], 0), pick = list[0]!;
    for (const q of list) { n -= q[2]; if (n <= 0) { pick = q; break; } }
    if (!yard(x, z, pick[1])) continue;
    stuff.push([x, z, pick[1]]);
    if (pick[0] === 'wheel') placed.push({ kind: 'wheel', x, y: ground(x, z) + 0.1, z, yaw: r.range(0, 360), s: 1 });
    else put(pick[0] === 'tree' ? r.pick(SPECIES[zoneAt(x, z).style]) : pick[0], x, z, r.range(0, 360), 0, pick[0] === 'tree' ? r.range(0.5, 1.35) : 1, pick[0] === 'tree' ? r.next() : undefined);
    if (pick[0] === 'crops' && r.next() < 0.25 && hens.length < 26) hens.push([x + 1.6, z + 1.2]);
  }
  const GREEN: Record<Style, string[]> = { gate: ['grass', 'clover', 'daisy', 'fern'], craft: ['grass', 'grass', 'wheatgrass'], river: ['reed', 'grass', 'fern', 'clover'], lamp: ['grass', 'bellflower', 'daisy', 'bush'], wheat: ['wheatgrass', 'grass', 'poppy', 'daisy', 'clover'], root: ['fern', 'rootfern', 'ambercap', 'grass', 'fern'], tower: ['grass', 'clover', 'fern'] };
  for (let i = 0; i < 9000; i++) { const x = r.range(SIZE.x0 + 1, SIZE.x1 - 1), z = r.range(SIZE.z0 + 1, SIZE.z1 - 1); if (kept(x, z, 0) || curb(x, z) < 0.1 || boxes.some((o) => Math.abs(o.x - x) < 14 && gap(o, x, z) < 0.12)) continue; map.plants.push([r.pick(GREEN[zoneAt(x, z).style]), +x.toFixed(2), +ground(x, z).toFixed(2), +z.toFixed(2), Math.round(r.range(0, 360)), +r.range(0.7, 1.5).toFixed(2)]); }

  const paved = (x: number, z: number): 'cobble' | 'flag' | 'grass' | 'dirt' => {
    if (Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r || Math.hypot(x - HILL.x, z - HILL.z) < 13) return 'flag';
    if (curb(x, z) < 0.35) return 'cobble';
    const s = zoneAt(x, z).style;
    return s === 'craft' || s === 'tower' || s === 'river' ? 'dirt' : 'grass';
  };
  // 草原門內側的雜物收掉，才走得出去
  const jam = (x: number, z: number) => Math.abs(x - 213) < 5 && z > -6.2 && z < -3.4;
  for (let i = placed.length - 1; i >= 0; i--) if (jam(placed[i]!.x, placed[i]!.z) && placed[i]!.kind !== 'arch') placed.splice(i, 1);
  map.solids = map.solids.filter((s) => !(jam(s[0]!, s[2]!) && s[3]! < 0.8));
  const out = outland(map, nearest);
  for (const c of CIRCLES) for (const s of c.stones) map.solids.push([s.x, s.y + tallOf(s) / 2, s.z, 0.42, tallOf(s) / 2, 0.3, (s.yaw * 180) / Math.PI]);
  return { map, placed, outland: out, rooms, homes, names, banks, scenes: [], sites, landmarks, stones, fixed: map.spots.length, hens, paved, curb };
}
