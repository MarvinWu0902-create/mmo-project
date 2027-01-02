import { plain } from './secrets.ts';
import type { TownMap } from './town.ts';
import { CROSSINGS, decks, GATES, TRAILS, wild } from './wild.ts';

/** 城外的營地：火堆、葉棚與四段當椅子的木頭。入夜後遠遠就看得到火光。 */
export interface Camp { id: string; name: string; x: number; z: number; yaw: number; node: string; seats: [number, number][] }
const SITES: [string, number, number, [number, number]][] = [['望風營地', 281, 101, [292, 104]], ['岩下營地', 338, -48, [332, -30]], ['舊環營地', -28, -224, [-10, -222]], ['髓道營地', 158, -400, [163, -407]], ['水邊營地', 82, 272, [80, 280]], ['林中營地', -208, 58, [-214, 66]], ['北坡營地', 150, -226, [150, -220]]];
export interface Outland { camps: Camp[]; /** 小路上的節點，由城門往外。 */ trail: string[][]; gates: string[] }

/** 把城外的小路接上城裡的街道，居民就走得出去。 */
export function outland(map: TownMap, nearest: (x: number, z: number) => string): Outland {
  const at = new Map<string, string>(), trail: string[][] = [], link = (a: string, b: string) => { if (a !== b) map.edges.push([a, b]); }; let n = 0;
  const node = (x: number, z: number): string => { const k = `${x.toFixed(1)},${z.toFixed(1)}`; let id = at.get(k); if (!id) { id = `o${n++}`; at.set(k, id); map.nodes[id] = [x, z]; } return id; };
  for (const t of TRAILS) {
    const row: string[] = [];
    for (let i = 0; i + 1 < t.length; i++) { const [ax, az] = t[i]!, [bx, bz] = t[i + 1]!, m = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 9)); for (let k = i ? 1 : 0; k <= m; k++) { const id = node(ax + ((bx - ax) * k) / m, az + ((bz - az) * k) / m), last = row[row.length - 1]; if (last) link(last, id); row.push(id); } }
    trail.push(row);
  }
  // 過水的地方：橋面給居民與玩家站，根橋兩側的扶手擋得住人
  for (const c of CROSSINGS) decks(c).forEach((d, i, all) => {
    const s = Math.sin(d.yaw), k = Math.cos(d.yaw), ex = Math.abs(k) * d.half + Math.abs(s) * d.long, ez = Math.abs(s) * d.half + Math.abs(k) * d.long;
    map.floors.push({ x0: d.x - ex, x1: d.x + ex, z0: d.z - ez, z1: d.z + ez, y: d.y, s: 'wood', turn: [d.x, d.z, k, s, d.half, d.long], tilt: d.tilt, ...(c.id === 'caps' ? { lip: 0.9 } : {}) });
    if (c.id === 'root' && i > 0 && i < all.length - 1) for (const e of [-1, 1]) map.solids.push([d.x + k * e * (d.half + 0.08), d.y + 0.55, d.z - s * e * (d.half + 0.08), 0.09, 0.5, d.long, (d.yaw * 180) / Math.PI]);
  });
  const gates = GATES.map((g, i) => { const q = `g${i}`; map.nodes[q] = i ? [g.x - g.out[0] * 2.5, g.z - g.out[1] * 2.5] : [215.4, -4.75]; let from = nearest(g.x - g.out[0] * 9, g.z - g.out[1] * 9); if (!i) { map.nodes.g0a = [210, -4.95]; link(from, 'g0a'); from = 'g0a'; } link(from, q); const first = trail.map((r) => r[0]!).reduce((a, b) => (Math.hypot(map.nodes[a]![0] - g.x, map.nodes[a]![1] - g.z) < Math.hypot(map.nodes[b]![0] - g.x, map.nodes[b]![1] - g.z) ? a : b)); link(q, first); return q; });
  const camps = SITES.map(([name, sx, sz, [tx, tz]], i): Camp => {
    const [x, z] = plain(sx, sz, 3.2), yaw = (Math.atan2(tx - x, tz - z) * 180) / Math.PI, id = `camp${i}`, a = (yaw * Math.PI) / 180, [ex, ez] = [x + Math.sin(a) * 3.4, z + Math.cos(a) * 3.4];
    map.nodes[id] = [ex, ez]; const near = [...at.values()].reduce((p, q) => (Math.hypot(map.nodes[p]![0] - ex, map.nodes[p]![1] - ez) < Math.hypot(map.nodes[q]![0] - ex, map.nodes[q]![1] - ez) ? p : q)); link(near, id);
    const seats = [0.9, 2.2, -0.9, -2.2].map((o): [number, number] => [x + Math.sin(a + o) * 1.75, z + Math.cos(a + o) * 1.75]);
    seats.forEach(([u, w], k) => map.spots.push({ kind: 'seat', id: `${id}s${k}`, pos: [u, wild(u, w) + 0.4, w], yaw: (Math.atan2(x - u, z - w) * 180) / Math.PI, h: 0.4 }));
    map.solids.push([x, wild(x, z) + 0.2, z, 0.5, 0.35, 0.5, 0]);
    const bx = x - Math.sin(a) * 3.6, bz = z - Math.cos(a) * 3.6; map.solids.push([bx, wild(bx, bz) + 0.8, bz, 1.5, 0.9, 0.9, yaw]);
    map.spots.push({ kind: 'lamp', pos: [x, wild(x, z) + 0.7, z], yaw: 0 });
    return { id, name, x, z, yaw, node: id, seats };
  });
  return { camps, trail, gates };
}
