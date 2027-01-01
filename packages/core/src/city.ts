import { Rng } from './rng.ts';
import type { Spot, TownMap } from './town.ts';
import type { V3 } from './vec.ts';

/** 根前城的配置。同一個種子永遠得到同一座城，畫面與規則讀同一份資料。 */
export interface Template { solids: number[][]; spots: Spot[]; w?: number; d?: number; door?: number; room?: [number, number, number, number, number, number]; hinge?: V3 }
export interface Placed { kind: string; x: number; y: number; z: number; yaw: number; s: number; tint?: number }
export interface Room { id: string; kind: string; name: string; x0: number; x1: number; z0: number; z1: number; y0: number; top: number; keeper?: [number, number, number, number]; till?: V3 }
export interface District { name: string; x0: number; x1: number; z0: number; z1: number; sound: 'market' | 'water' | 'craft' | 'garden' | 'quiet' }
export interface Home { id: string; kind: string; x: number; y: number; z: number; yaw: number; node: string; district: string; room?: string }
/** 地面：矩形與鋪面。 */
export interface Patch { x0: number; x1: number; z0: number; z1: number; y: number; kind: 'cobble' | 'flag' | 'dirt' | 'grass' | 'plank' }
export interface City { map: TownMap; placed: Placed[]; rooms: Room[]; districts: District[]; homes: Home[]; patches: Patch[]; names: Map<string, string>; streets: { name: string; x0: number; x1: number; z0: number; z1: number }[] }

export const SIZE = { x0: -13, x1: 217, z0: -108, z1: 122 };
/** 手工製作的餘燈街角，生成時避開。 */
const CORNER = { x0: -13, x1: 20, z0: -6, z1: 24 };
const XS: [number, number][] = [[-9, 20], [26, 59.5], [64.5, 93.6], [113, 143.5], [148.5, 181.7], [186.3, 213]];
const ZS: [number, number][] = [[-104, -84.2], [-79.7, -48.5], [-43.5, -12.5], [-7.5, 10.6], [16.6, 49.5], [54.5, 85.7], [90.3, 118]];
const ROADS_X: [number, number, string][] = [[-11, 4, '西牆內街'], [23, 6, '根幹路'], [62, 5, '年輪街'], [96, 4, '西河岸'], [111, 4, '東河岸'], [146, 5, '葉脈街'], [184, 4.6, '樹皮巷'], [215, 4, '東牆內街']];
const ROADS_Z: [number, number, string][] = [[-106, 4, '南牆內街'], [-82, 4.5, '落葉巷'], [-46, 5, '鐵砧街'], [-10, 5, '晾衣巷'], [13.6, 6, '長街'], [52, 5, '麥香街'], [88, 4.6, '苔石巷'], [120, 4, '北牆內街']];
const CANAL = { x0: 100, x1: 107 };
const BRIDGES = [-46, 13.6, 52, 88];
const HIGH = 2.4;
export const SHOP_NAMES: Record<string, string[]> = {
  bakery: ['灰麥坊', '第二爐', '麥穗與蜜', '早起的爐子', '圓餅屋'], smithy: ['三聲鐵砧', '冷鋼鋪', '慢火打鐵', '鐵屑巷鋪'], herbs: ['苔與根', '乾葉鋪', '七種苦味', '綠瓶子'], tailor: ['細線', '兩尺半', '補丁鋪', '風衣屋'], books: ['缺頁書屋', '舊紙', '年輪書鋪'], home: ['空屋', '編織者的家', '鐘匠的家', '老水手的家', '教書人的家'],
};

const RAD = Math.PI / 180;
/** 把組件座標轉成世界座標。 */
export function into(p: Placed, x: number, z: number): [number, number] {
  const c = Math.cos(p.yaw * RAD), s = Math.sin(p.yaw * RAD);
  return [p.x + (x * c + z * s) * p.s, p.z + (-x * s + z * c) * p.s];
}

export function buildCity(base: TownMap, parts: Record<string, Template>, seed = 41): City {
  const r = new Rng(seed);
  const map: TownMap = { ...base, solids: [...base.solids], spots: [...base.spots], floors: [...base.floors], ramps: [...base.ramps], doors: [...base.doors], nodes: { ...base.nodes }, edges: [...base.edges], plants: [...base.plants], bounds: { x0: SIZE.x0 + 0.4, x1: SIZE.x1 - 0.4, z0: SIZE.z0 + 0.4, z1: SIZE.z1 - 0.4 } };
  const placed: Placed[] = [], rooms: Room[] = [], homes: Home[] = [], patches: Patch[] = [], names = new Map<string, string>();
  let serial = 0;
  rooms.push({ id: 'inn', kind: 'inn', name: '餘燈', x0: base.inside.x0, x1: base.inside.x1, z0: base.inside.z0, z1: base.inside.z1, y0: 0.2, top: 6.1 });

  const put = (kind: string, x: number, z: number, yaw = 0, y = 0, s = 1, tint?: number): Placed => {
    const p: Placed = { kind, x, y, z, yaw: ((yaw % 360) + 360) % 360, s, ...(tint === undefined ? {} : { tint }) };
    placed.push(p);
    const t = parts[kind];
    if (!t) throw new Error(`沒有組件 ${kind}`);
    for (const [a, b, c, hx, hy, hz, q] of t.solids) { const [u, w] = into(p, a!, c!); map.solids.push([u, y + b! * s, w, hx! * s, hy! * s, hz! * s, (q! + p.yaw) % 360]); }
    for (const q of t.spots) {
      if (q.kind === 'keeper') continue;
      const [u, w] = into(p, q.pos[0], q.pos[2]);
      map.spots.push({ ...q, pos: [u, y + q.pos[1] * s, w], yaw: (q.yaw + p.yaw) % 360, id: q.id ? `${q.id}#${serial}` : q.kind === 'seat' ? `c${serial}-${map.spots.length}` : undefined } as Spot);
    }
    serial++;
    return p;
  };

  // ---- 路網：街道交叉點，沿路加點，門口再接上來 ----
  const node = (id: string, x: number, z: number) => { map.nodes[id] = [x, z]; return id; };
  const link = (a: string, b: string) => { if (a !== b) map.edges.push([a, b]); };
  const lines: { along: 'x' | 'z'; at: number; pts: { v: number; id: string }[] }[] = [];
  const inCorner = (x: number, z: number, g = 0) => x < CORNER.x1 + g && x > CORNER.x0 - g && z > CORNER.z0 - g && z < CORNER.z1 + g;
  const road = (along: 'x' | 'z', at: number, from: number, to: number) => { const l = { along, at, pts: [] as { v: number; id: string }[] }; lines.push(l); return Object.assign(l, { from, to }) as typeof l & { from: number; to: number }; };
  const roads = [
    ...ROADS_X.flatMap(([x]) => (x < CORNER.x1 ? [road('z', x, -106, -10), road('z', x, 27, 120)] : [road('z', x, -106, 120)])),
    ...ROADS_Z.flatMap(([z]) => { const x0 = z > CORNER.z0 && z < CORNER.z1 ? 23 : -11; return BRIDGES.includes(z) ? [road('x', z, x0, 215)] : [road('x', z, x0, 96), road('x', z, 111, 215)]; }),
  ];
  const onRoad = (l: (typeof roads)[number], v: number): string => {
    const hit = l.pts.find((p) => Math.abs(p.v - v) < 0.8);
    if (hit) return hit.id;
    const [x, z] = l.along === 'x' ? [v, l.at] : [l.at, v];
    // 兩條路的交叉點共用一個節點
    for (const o of roads) for (const q of o.pts) { const [a, b] = o.along === 'x' ? [q.v, o.at] : [o.at, q.v]; if (Math.hypot(a - x, b - z) < 0.8) { l.pts.push({ v, id: q.id }); return q.id; } }
    const id = node(`r${Object.keys(map.nodes).length}`, x, z);
    l.pts.push({ v, id });
    return id;
  };
  for (const a of roads) for (const b of roads) if (a.along === 'x' && b.along === 'z' && b.at >= a.from - 0.1 && b.at <= a.to + 0.1 && a.at >= b.from - 0.1 && a.at <= b.to + 0.1) { onRoad(a, b.at); onRoad(b, a.at); }
  const toRoad = (x: number, z: number): string => {
    let best = 1e9, pick = roads[0]!, v = 0;
    for (const l of roads) {
      const u = Math.min(l.to, Math.max(l.from, l.along === 'x' ? x : z)), d = l.along === 'x' ? Math.hypot(u - x, l.at - z) : Math.hypot(l.at - x, u - z);
      if (d < best) { best = d; pick = l; v = u; }
    }
    return onRoad(pick, v);
  };

  // ---- 一棟房子：民宅或商店 ----
  const houseKinds = Object.keys(parts).filter((k) => /^h\d+$/.test(k));
  const shopsLeft: string[] = [];
  for (let i = 0; i < 5; i++) for (const k of ['bakery', 'smithy', 'herbs', 'tailor', 'books', 'home']) if (SHOP_NAMES[k]![i]) shopsLeft.push(k);
  const used: Record<string, number> = {};
  const nearDoor: [number, number][] = [];
  const build = (x: number, z: number, yaw: number, kind: string, y = 0, district = '', via?: string): Home => {
    const shop = kind in SHOP_NAMES, t = parts[kind]!;
    const p = put(kind, x, z, yaw, y, 1, shop ? undefined : r.next());
    const id = `b${serial}`, [dx, dz] = into(p, t.door!, t.d! / 2 + 1.0);
    const door = node(`d${serial}`, dx, dz);
    nearDoor.push([dx, dz]);
    link(door, via ?? toRoad(dx, dz));
    const home: Home = { id, kind, x, y, z, yaw: p.yaw, node: door, district };
    if (shop) {
      placed.push({ kind: `${kind}-in`, x, y, z, yaw: p.yaw, s: 1 });
      const q = parts[`${kind}-in`]!, n = (used[kind] = (used[kind] ?? 0) + 1) - 1, name = SHOP_NAMES[kind]![n % SHOP_NAMES[kind]!.length]!;
      for (const [a, b, c, hx, hy, hz, e] of q.solids) { const [u, w] = into(p, a!, c!); map.solids.push([u, y + b!, w, hx!, hy!, hz!, (e! + p.yaw) % 360]); }
      const room: Room = { id, kind, name, x0: 0, x1: 0, z0: 0, z1: 0, y0: y + 0.1, top: y + t.room![5] };
      for (const s of q.spots) {
        const [u, w] = into(p, s.pos[0], s.pos[2]), pos: V3 = [u, y + s.pos[1], w];
        if (s.kind === 'keeper') { room.keeper = [u, y + s.pos[1], w, p.yaw * RAD]; continue; }
        if (s.id === 'till') room.till = pos;
        map.spots.push({ ...s, pos, yaw: (s.yaw + p.yaw) % 360, id: s.id ? `${s.id}@${id}` : s.kind === 'seat' ? `s${id}` : undefined } as Spot);
      }
      const [ax, az] = into(p, t.room![0], t.room![2]), [bx, bz] = into(p, t.room![1], t.room![3]);
      Object.assign(room, { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) });
      rooms.push(room);
      map.floors.push({ x0: room.x0 - 0.1, x1: room.x1 + 0.1, z0: room.z0 - 0.1, z1: room.z1 + 0.1, y: y + 0.18, s: kind === 'smithy' ? 'stone' : 'wood' });
      const [hx, hz] = into(p, t.hinge![0], t.hinge![2]);
      map.doors.push({ id, model: 'roomdoor', pos: [hx, y + t.hinge![1], hz], yaw: p.yaw, w: 1.12, open: -100 });
      const inn = into(p, t.door!, 1.55), till = into(p, 1.0, 0.25);
      link(door, node(`i${id}`, inn[0], inn[1])); link(`i${id}`, node(`t${id}`, till[0], till[1]));
      names.set(id, name);
      home.room = id;
    }
    homes.push(home);
    return home;
  };

  // ---- 街區 ----
  const DIST: Record<string, [string, District['sound']]> = { '2,4': ['根心廣場', 'market'], '4,2': ['燈堂臺', 'quiet'], '4,5': ['根鬚園', 'garden'], '1,2': ['鐵砧區', 'craft'], '2,2': ['鐵砧區', 'craft'], '1,5': ['麥香區', 'quiet'], '2,5': ['麥香區', 'quiet'], '3,4': ['河東市集', 'market'] };
  const zones: District[] = [];
  const dress = (x0: number, x1: number, z0: number, z1: number, y: number): void => {
    // 街區中庭：菜圃、樹、晾衣繩、水井
    const w = x1 - x0, d = z1 - z0;
    if (w < 4 || d < 4) return;
    patches.push({ x0, x1, z0, z1, y: y + 0.012, kind: r.next() < 0.6 ? 'grass' : 'dirt' });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, spot = (g = 1.2): [number, number] => [r.range(x0 + g, x1 - g), r.range(z0 + g, z1 - g)];
    const taken: [number, number, number][] = [];
    const drop = (k: string, size: number, yaw = r.range(0, 360)): void => { for (let i = 0; i < 12; i++) { const [x, z] = spot(size); if (taken.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + size)) { taken.push([x, z, size]); put(k, x, z, yaw, y); return; } } };
    const n = Math.max(1, Math.round((w * d) / 120));
    for (let i = 0; i < n; i++) drop('tree', 1.4);
    if (r.next() < 0.5) drop('well', 1.3); else drop('bench', 1);
    for (let i = 0; i < n * 2; i++) drop('crops', 1.1, r.next() < 0.5 ? 0 : 90);
    for (const k of ['firewood', 'barrel', 'hay', 'bucket', 'trough', 'sack', 'crate', 'broom']) if (r.next() < 0.6) drop(k, 0.7);
    if (w > 7) { const q = Math.min(1, w / 9); placed.push({ kind: 'laundry', x: cx, y: y + 2.9, z: cz, yaw: r.range(-20, 20), s: q }); }
    for (let i = 0; i < Math.round(w * d * 0.32); i++) { const [x, z] = spot(0.3); map.plants.push([r.pick(['grass', 'grass', 'grass', 'clover', 'daisy', 'wheatgrass', 'bellflower', 'fern', 'poppy', 'bush']), +x.toFixed(2), y, +z.toFixed(2), Math.round(r.range(0, 360)), +r.range(0.8, 1.3).toFixed(2)]); }
  };
  /** 沿街排房子，中間留中庭。sides：南、北、西、東是否臨街。 */
  const block = (x0: number, x1: number, z0: number, z1: number, name: string, shopRate: number): void => {
    const deep = 7.0, small = z1 - z0 < 17 || x1 - x0 < 17;
    const row = (from: number, to: number, place: (v: number, k: string) => void): void => {
      let v = from;
      while (to - v > 5) {
        const room = to - v, fits = houseKinds.filter((k) => { const q = parts[k]!.w!; return q <= room && (room - q > 5 || room - q < 2.2); });
        let k = fits.length ? r.pick(fits) : houseKinds.find((q) => parts[q]!.w! <= room);
        if (!k) break;
        if (r.next() < shopRate && shopsLeft.length && room > 7.4 && (room - 7.4 > 5 || room - 7.4 < 2.2)) k = shopsLeft.splice(r.int(0, Math.min(5, shopsLeft.length - 1)), 1)[0]!;
        const w = parts[k]!.w!;
        place(v + w / 2, k);
        v += w + (r.next() < 0.1 && room - w > 8 ? 2.6 : 0.12);
      }
    };
    row(x0, x1, (v, k) => build(v, z1 - parts[k]!.d! / 2 - 0.9, 0, k, 0, name));
    row(x0, x1, (v, k) => build(v, z0 + parts[k]!.d! / 2 + 0.9, 180, k, 0, name));
    if (!small) {
      row(z0 + deep + 0.7, z1 - deep - 0.7, (v, k) => build(x1 - parts[k]!.d! / 2 - 0.9, v, 90, k, 0, name));
      row(z0 + deep + 0.7, z1 - deep - 0.7, (v, k) => build(x0 + parts[k]!.d! / 2 + 0.9, v, -90, k, 0, name));
      dress(x0 + 7.6, x1 - 7.6, z0 + 7.6, z1 - 7.6, 0);
    } else if (z1 - z0 > 15.5) dress(x0 + 0.5, x1 - 0.5, z0 + 7.5, z1 - 7.5, 0);
  };

  XS.forEach(([x0, x1], i) => ZS.forEach(([z0, z1], j) => {
    const key = `${i},${j}`, [name, sound] = DIST[key] ?? [i <= 1 ? '城門區' : i >= 4 ? '東牆邊' : j < 2 ? '南巷' : '河岸區', i === 2 || i === 3 ? 'water' : 'quiet'] as [string, District['sound']];
    if (i === 0 && j === 3) return;
    const a = i === 0 && j === 4 ? 26.5 : z0;
    zones.push({ name, x0, x1, z0: a, z1, sound });
    if (key === '2,4' || key === '4,2' || key === '4,5') return;
    block(x0, x1, a, z1, name, j === 4 || j === 2 || j === 3 ? 0.34 : 0.12);
  }));

  // 根心廣場
  {
    const [x0, x1] = XS[2]!, [z0, z1] = ZS[4]!, cx = (x0 + x1) / 2, cz = 30.8;
    patches.push({ x0: x0 - 2.5, x1, z0, z1, y: 0.013, kind: 'flag' });
    put('heart', cx - 3, cz, 0);
    put('hall', cx + 4, z1 - 5.6, 0);
    put('fountain', x1 - 5, z0 + 6);
    // 進出廣場的走道要留空
    const at = (k: number): [number, number] => { const a = (k / 8) * 6.283 + 0.1; return [cx - 3 + Math.cos(a) * 7.9, cz + Math.sin(a) * 7.9]; };
    const ways: [number, number, number, number][] = [[cx + 4.5, z0 + 1, ...at(7)], [cx - 9, z0 + 1, ...at(6)], [x0 - 0.5, cz + 1, ...at(4)], [cx - 10, z1 - 1, ...at(3)], [x1, cz + 1.2, ...at(0)]];
    const apart = ([ax, az, bx, bz]: [number, number, number, number], x: number, z: number): number => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
    for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283 + 0.35, x = cx - 3 + Math.cos(a) * 11.2, z = cz + Math.sin(a) * 10.4; if (z < z1 - 12.6 && x < x1 - 3 && x > x0 + 1.5 && Math.hypot(x - (x1 - 5), z - (z0 + 6)) > 4.4 && ways.every((w) => apart(w, x, z) > 2.1)) put('stall', x, z, (Math.atan2(cx - 3 - x, cz - z) * 180) / Math.PI); }
    for (const [x, z, q] of [[x0 + 1, z0 + 1.5, 0], [x1 - 2, z0 + 1.2, 180], [x0 + 1, z1 - 1.5, 0], [x1 - 1.5, z1 - 2, 180]] as const) { put('banner', x, z, q); }
    for (const dx of [-5, 0, 5]) for (const k of ['fruit', 'greens', 'basket', 'sackopen']) put(k, cx + 4 + dx + r.range(-1.2, 1.2), z1 - 6.5 + r.range(-2, 2), r.range(0, 360));
    for (const dx of [-3.4, 3.4]) put('table', cx + 4 + dx, z1 - 7.5);
    const ring: string[] = [];
    for (let k = 0; k < 8; k++) ring.push(node(`p${k}`, ...at(k)));
    ring.forEach((n, k) => link(n, ring[(k + 1) % 8]!));
    const gate = (x: number, z: number, n: string) => { const id = node(`g${Object.keys(map.nodes).length}`, x, z); link(id, toRoad(x, z)); link(id, n); };
    [7, 6, 4, 3, 0].forEach((k, i) => gate(ways[i]![0], ways[i]![1], ring[k]!));
    names.set('p6', '根心'); 
  }
  // 燈堂臺：高起一層的臺地，南北各有階梯
  {
    const [x0, x1] = XS[4]!, [z0, z1] = ZS[2]!, cx = (x0 + x1) / 2;
    map.floors.push({ x0, x1, z0: z0 + 5.6, z1: z1 - 5.6, y: HIGH, s: 'stone' }, { x0, x1: cx - 3.1, z0, z1, y: HIGH, s: 'stone' }, { x0: cx + 3.1, x1, z0, z1, y: HIGH, s: 'stone' });
    map.ramps.push({ x0: cx - 3, x1: cx + 3, z0: z1 - 5.6, z1, y0: HIGH, y1: 0, s: 'stone' }, { x0: cx - 3, x1: cx + 3, z0, z1: z0 + 5.6, y0: 0, y1: HIGH, s: 'stone' });
    patches.push({ x0, x1, z0: z0 + 5.6, z1: z1 - 5.6, y: HIGH, kind: 'flag' }, { x0, x1: cx - 3, z0, z1, y: HIGH, kind: 'flag' }, { x0: cx + 3, x1, z0, z1, y: HIGH, kind: 'flag' });
    put('stairs', cx, z1 - 2.8, 0); put('stairs', cx, z0 + 2.8, 180);
    const side = (ax: number, az: number, bx: number, bz: number, yaw: number) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 5)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; const p: Placed = { kind: 'terrace', x: ax + (bx - ax) * t, y: 0, z: az + (bz - az) * t, yaw, s: 1 }; placed.push(p); for (const [a, b, c, hx, hy, hz, q] of parts.terrace!.solids) { const [u, w] = into(p, a!, c!); map.solids.push([u, b!, w, hx! * 1.0, hy!, hz!, (q! + yaw) % 360]); } } };
    side(x0, z1, cx - 3.3, z1, 0); side(cx + 3.3, z1, x1, z1, 0); side(x0, z0, cx - 3.3, z0, 180); side(cx + 3.3, z0, x1, z0, 180); side(x0, z0, x0, z1, 270); side(x1, z0, x1, z1, 90);
    put('chapel', cx, -27, 0, HIGH);
    const top = node('chapelN', cx, z1 - 6.6), bottom = node('chapelS', cx, z0 + 6.5), e = node('chapelE', cx + 6.6, z1 - 8), w = node('chapelW', cx - 6.6, z1 - 8), e2 = node('chapelE2', cx + 6.6, z0 + 6.7), w2 = node('chapelW2', cx - 6.6, z0 + 6.7);
    for (const [a, b] of [[top, e], [top, w], [e, e2], [w, w2], [bottom, e2], [bottom, w2]] as const) link(a, b);
    link(top, node('stairN', cx, z1 + 0.8)); link('stairN', toRoad(cx, z1 + 1)); link(bottom, node('stairS', cx, z0 - 0.8)); link('stairS', toRoad(cx, z0 - 1));
    for (const [s, yaw] of [[-1, 90], [1, -90]] as const) for (const dz of [-9.5, -2.8, 3.9]) build(cx + s * (16.6 - 3.9), (z0 + z1) / 2 + dz, yaw, r.pick(houseKinds.filter((k) => parts[k]!.w! < 6.5)), HIGH, '燈堂臺', s < 0 ? (dz < 0 ? w2 : w) : dz < 0 ? e2 : e);
    for (const [x, z] of [[cx - 6, z1 - 4], [cx + 6, z1 - 4], [cx - 12, z1 - 3], [cx + 12, z1 - 3], [cx - 11, z0 + 3], [cx + 11, z0 + 3]] as const) put('tree', x, z, r.range(0, 360), HIGH, 0.8);
    for (const s of [-1, 1]) { put('bench', cx + s * 5.5, z1 - 1.6, 180, HIGH); put('banner', cx + s * 3.6, z1 - 6.4, 90, HIGH); }
  }
  // 根鬚園：池塘、樹籬、風車
  {
    const [x0, x1] = XS[4]!, [z0, z1] = ZS[5]!, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    patches.push({ x0, x1, z0, z1, y: 0.01, kind: 'grass' }, { x0: cx - 1.3, x1: cx + 1.3, z0, z1, y: 0.018, kind: 'dirt' }, { x0, x1, z0: cz - 1.3, z1: cz + 1.3, y: 0.019, kind: 'dirt' });
    put('fountain', cx, cz);
    put('windmill', x1 - 6, z1 - 7, 200); placed.push({ kind: 'sails', x: x1 - 6 + Math.sin(200 * RAD) * 2.95, y: 7.7, z: z1 - 7 + Math.cos(200 * RAD) * 2.95, yaw: 200, s: 1 });
    const trees: [number, number][] = [];
    for (let i = 0; i < 400 && trees.length < 22; i++) { const x = r.range(x0 + 2, x1 - 2), z = r.range(z0 + 2, z1 - 2); if (Math.abs(x - cx) < 2.6 || Math.abs(z - cz) < 2.6 || Math.hypot(x - x1 + 6, z - z1 + 7) < 6 || trees.some(([a, b]) => Math.hypot(a - x, b - z) < 3.4)) continue; trees.push([x, z]); put('tree', x, z, r.range(0, 360), 0, r.range(0.75, 1.25)); }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { put('hedge', cx + s * 2.1, z0 + 2.5 + k * 2.9, 90); put('hedge', x0 + 2.5 + k * 2.9, cz + s * 2.1, 0); }
    for (const [x, z, q] of [[cx + 4, cz + 3, 180], [cx - 4, cz + 3, 180], [cx + 4, cz - 3, 0], [cx - 4, cz - 3, 0]] as const) put('bench', x, z, q);
    for (let i = 0; i < 620; i++) { const x = r.range(x0 + 0.5, x1 - 0.5), z = r.range(z0 + 0.5, z1 - 0.5); if (Math.abs(x - cx) < 1.5 || Math.abs(z - cz) < 1.5) continue; map.plants.push([r.pick(['grass', 'grass', 'grass', 'clover', 'daisy', 'bellflower', 'poppy', 'fern', 'bush', 'wheatgrass', 'ambercap', 'rootfern']), +x.toFixed(2), 0, +z.toFixed(2), Math.round(r.range(0, 360)), +r.range(0.8, 1.4).toFixed(2)]); }
    const c = [node('k0', cx + 3.9, cz), node('k1', cx, cz + 3.9), node('k2', cx - 3.9, cz), node('k3', cx, cz - 3.9)];
    c.forEach((n, k) => link(n, c[(k + 1) % 4]!));
    link(c[0]!, node('kE', x1 - 0.6, cz)); link('kE', toRoad(x1, cz)); link(c[2]!, node('kW', x0 + 0.6, cz)); link('kW', toRoad(x0, cz)); link(c[1]!, node('kN', cx, z1 - 0.6)); link('kN', toRoad(cx, z1)); link(c[3]!, node('kS', cx, z0 + 0.6)); link('kS', toRoad(cx, z0));
  }

  // ---- 運河：石欄、橋與船 ----
  for (const x of [CANAL.x0 - 0.3, CANAL.x1 + 0.3]) {
    const yaw = x < 103.5 ? 90 : 270;
    for (let z = SIZE.z0 + 2.5; z < SIZE.z1; z += 5) {
      const b = BRIDGES.find((q) => Math.abs(q - z) < 5);
      if (b === undefined) { put('parapet', x, z, yaw); continue; }
      // 橋頭兩側補到剛好
      const near = z < b ? Math.min(z + 2.5, b - 2.5) : z + 2.5, far = z < b ? z - 2.5 : Math.max(z - 2.5, b + 2.5), L = Math.abs(near - far);
      if (L > 0.3) { const c = (near + far) / 2; placed.push({ kind: 'parapet', x, y: 0, z: c, yaw, s: 1, tint: L / 5 }); map.solids.push([x, 0.6, c, 0.2, 0.6, L / 2, 0]); }
    }
  }
  for (const z of BRIDGES) {
    put('bridge', 103.5, z);
    map.spots.push({ kind: 'thing', id: `rail#${z}`, use: 'bridge', pos: [103.5, 1.95, z + 2.2], yaw: 0 }, { kind: 'thing', id: `rail2#${z}`, use: 'bridge', pos: [103.5, 1.95, z - 2.2], yaw: 180 });
    map.ramps.push({ x0: 97, x1: 101, z0: z - 2.3, z1: z + 2.3, y0: 0, y1: 0.95, s: 'stone', axis: 'x' }, { x0: 106, x1: 110, z0: z - 2.3, z1: z + 2.3, y0: 0.95, y1: 0, s: 'stone', axis: 'x' });
    map.floors.push({ x0: 101, x1: 106, z0: z - 2.3, z1: z + 2.3, y: 0.95, s: 'stone' });
  }
  for (let i = 0; i < 16; i++) { const z = r.range(SIZE.z0 + 8, SIZE.z1 - 8); if (BRIDGES.every((b) => Math.abs(b - z) > 5)) placed.push({ kind: 'boat', x: r.next() < 0.5 ? 101.3 : 105.7, y: -1.12, z, yaw: r.pick([0, 180]) + r.range(-8, 8), s: 1 }); }

  // ---- 城牆與角樓 ----
  for (let x = SIZE.x0 + 5; x < SIZE.x1; x += 10) { put('wallseg', x, SIZE.z0 - 0.5, 0); put('wallseg', x, SIZE.z1 + 0.5, 180); }
  for (let z = SIZE.z0 + 5; z < SIZE.z1; z += 10) { put('wallseg', SIZE.x1 + 0.5, z, -90); if (z < -8 || z > 24) put('wallseg', SIZE.x0 - 0.5, z, 90); }
  for (const [x, z] of [[SIZE.x0 - 2, SIZE.z0 - 2], [SIZE.x1 + 2, SIZE.z0 - 2], [SIZE.x0 - 2, SIZE.z1 + 2], [SIZE.x1 + 2, SIZE.z1 + 2], [103.5, SIZE.z0 - 2.4], [103.5, SIZE.z1 + 2.4], [SIZE.x1 + 2.6, 14], [SIZE.x0 - 3, 25]] as const) put('tower', x, z);

  // 從街角通往長街，以及後巷的缺口
  put('arch', 21, 13.6, 90);
  build(16.2, 20.4, 180, 'h9', 0, '城門區', node('mouth', 16, 14)); link('mouth', node('mouth2', 12.0, 13.4)); link('mouth2', 'h3'); link('mouth', toRoad(23, 13.6));
  link('alleyEnd', node('back', 6.9, -6.6)); link('back', toRoad(6.9, -10));
  patches.push({ x0: 12.2, x1: 20.2, z0: 10.7, z1: 16.6, y: 0.008, kind: 'cobble' });
  for (const [x, z] of [[17.2, 11.5], [18.0, 16.2]] as const) put('pot2', x, z);

  // ---- 街道傢俱 ----
  const clear = (x: number, z: number, g: number) => nearDoor.every(([a, b]) => Math.hypot(a - x, b - z) > g) && !inCorner(x, z, 1);
  const homeEdge: [number, number, number, number][] = homes.filter((h) => h.y === 0).map((h) => [h.x, h.z, h.yaw, parts[h.kind]!.w!]);
  for (const [x, z, yaw, w] of homeEdge) {
    const p: Placed = { kind: '', x, y: 0, z, yaw, s: 1 }, d = 3.0;
    for (const s of [-1, 1]) {
      const [a, b] = into(p, s * (w / 2 - 0.7), d + 0.5);
      if (r.next() > 0.62 || !clear(a, b, 1.35)) continue;
      const k = r.pick(['barrel', 'crate', 'sack', 'pot', 'pot2', 'planter', 'bench', 'firewood', 'basket', 'bucket', 'ladder', 'broom', 'greens', 'stool', 'pot', 'wheel', 'hay', 'fishrack', 'hatch']);
      if (k === 'hatch' || k === 'fishrack') { if (w < 6.5) continue; }
      if (k === 'wheel') { placed.push({ kind: k, x: a, y: 0.45, z: b, yaw, s: 1 }); continue; }
      put(k, a, b, yaw + (['bench', 'planter', 'ladder', 'firewood', 'fishrack'].includes(k) ? 0 : r.range(-25, 25)));
      if (k === 'barrel' && r.next() < 0.5) put('barrel', ...into(p, s * (w / 2 - 1.35), d + 0.45));
      if (k === 'crate' && r.next() < 0.5) placed.push({ kind: r.pick(['greens', 'fruit', 'basket']), x: a, y: 0.52, z: b, yaw: yaw + r.range(-30, 30), s: 1 });
    }
  }
  // 街燈、旗繩、路牌與推車
  for (const [x] of ROADS_X) for (let z = -98; z < 118; z += 19) { const q = z + r.range(-2, 2), u = x + (x < 0 ? 1.4 : x > 200 ? -1.5 : (x === 96 ? -1.5 : x === 111 ? 1.5 : (r.next() < 0.5 ? -1 : 1) * (ROADS_X.find((a) => a[0] === x)![1] / 2 - 0.35))); if (clear(u, q, 1.6) && ROADS_Z.every((a) => Math.abs(a[0] - q) > a[1] / 2 + 0.6)) put('lamp', u, q, u > x ? -90 : 90); }
  for (const [z, w] of ROADS_Z) for (let x = 3; x < 212; x += 21) { const u = x + r.range(-2, 2); if (u > 93 && u < 114) continue; const q = z + (r.next() < 0.5 ? -1 : 1) * (w / 2 - 0.35); if (clear(u, q, 1.6) && !inCorner(u, q, 2) && ROADS_X.every((a) => Math.abs(a[0] - u) > a[1] / 2 + 0.6)) put('lamp', u, q, q > z ? 180 : 0); }
  for (const [z, w, name] of ROADS_Z.slice(1, 7)) for (let x = 32; x < 205; x += 13) { if ((x > 90 && x < 116) || r.next() > (name === '長街' || name === '麥香街' ? 0.7 : 0.25)) continue; placed.push({ kind: r.next() < 0.6 ? 'pennants' : 'laundry', x, y: r.range(4.0, 4.9), z, yaw: 90 + r.range(-14, 14), s: w / 5.6 }); }
  for (const [x] of ROADS_X.slice(1, 7)) for (const [z] of ROADS_Z.slice(1, 7)) { const u = x + (x === 96 ? -1.6 : x === 111 ? 1.6 : 2.0), v = z + 2.0; if (r.next() < 0.6 && clear(u, v, 1.4)) put('signpost', u, v, r.range(-8, 8)); }
  for (let i = 0; i < 15; i++) { const [z, w] = r.pick(ROADS_Z.slice(1, 7)), x = r.range(30, 200), q = z + (r.next() < 0.5 ? -1 : 1) * (w / 2 - 0.1); if ((x > 90 && x < 116) || !clear(x, q, 2.6) || ROADS_X.some((a) => Math.abs(a[0] - x) < a[1] / 2 + 2)) continue; if (w >= 5) put('cart', x, q, 90 + r.range(-6, 6)); }
  for (const x of [66, 116, 150]) put('notice', x, 16.9, 180);

  // 路面
  for (const [x, w] of ROADS_X) { const a = x === 96 ? [92.5, CANAL.x0] : x === 111 ? [CANAL.x1, 113] : x < 0 ? [-13, -8.9] : x > 210 ? [212.9, 217] : [x - w / 2 - 1.2, x + w / 2 + 1.2]; if (x < 0) patches.push({ x0: a[0]!, x1: a[1]!, z0: SIZE.z0, z1: -6.0, y: 0.002, kind: 'cobble' }, { x0: a[0]!, x1: a[1]!, z0: 24, z1: SIZE.z1, y: 0.002, kind: 'cobble' }); else patches.push({ x0: a[0]!, x1: a[1]!, z0: SIZE.z0, z1: SIZE.z1, y: 0.002, kind: 'cobble' }); }
  for (const [z, w] of ROADS_Z) for (const [a, b] of [[z > -6 && z < 24 ? 20 : -13, CANAL.x0], [CANAL.x1, 217]] as const) patches.push({ x0: a, x1: b, z0: z - w / 2 - 1.2, z1: z + w / 2 + 1.2, y: 0.004, kind: 'cobble' });

  for (const l of roads) { l.pts.sort((a, b) => a.v - b.v); for (let i = 1; i < l.pts.length; i++) link(l.pts[i - 1]!.id, l.pts[i]!.id); }
  const streets = [...ROADS_X.map(([x, w, name]) => ({ name, x0: x - w / 2 - 1, x1: x + w / 2 + 1, z0: SIZE.z0, z1: SIZE.z1 })), ...ROADS_Z.map(([z, w, name]) => ({ name, x0: SIZE.x0, x1: SIZE.x1, z0: z - w / 2 - 1, z1: z + w / 2 + 1 }))];
  return { map, placed, rooms, districts: [{ name: '餘燈街角', ...CORNER, sound: 'quiet' }, ...zones], homes, patches, names, streets };
}
