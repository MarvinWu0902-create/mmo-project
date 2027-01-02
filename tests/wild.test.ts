import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { DRILL, GRAIN_SAY, HOW, RUMORS, TABOO } from '@hengmu/content';
import { buildCity, canal, CROSSINGS, decks, footpath, GRADE, SHAPES, TRAILS, trail, Ground, openDay, populate, Town, beyond, biome, DRAFTS, draft, field, GATES, GRAINS, hollowOf, HILLS, MAP_N, PLACES, reveal, land, landAt, RING, roam, ROOTS, rover, SIZE, stand, WATER, wild, type Land, type Rover, type Steps } from '@hengmu/core';

const calm = { push: (x: number, z: number): [number, number] => [x, z], deck: () => -99, rain: 0, wind: 0.2, time: 0, say: () => {} };
const at = (x: number, z: number): Rover => rover([x, wild(x, z), z]);
const go = (p: Rover, sec: number, i: Partial<Steps>, stop?: () => boolean): void => { for (let k = 0; k < sec * 60; k++) { roam(p, { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false, ...i }, 1 / 60, calm); if (stop?.()) return; } };
const toward = (x: number, z: number, a: number, b: number) => Math.atan2(-(a - x), -(b - z));

test('城門兩側的地面接得起來', () => {
  for (const g of GATES) for (let d = -3; d < 30; d += 0.5) {
    const x = g.x + g.out[0] * d, z = g.z + g.out[1] * d, h = beyond(x, z) > 0 ? wild(x, z) : land(x, z), x2 = x + g.out[0] * 0.5, z2 = z + g.out[1] * 0.5, k = beyond(x2, z2) > 0 ? wild(x2, z2) : land(x2, z2);
    expect(Math.abs(h - k), `${g.name} ${d}`).toBeLessThan(0.5);
  }
}, 60000);
test('六種地貌都在，地形有高有低', () => {
  const seen = new Map<Land, number>(); let top = -99, low = 99;
  for (let x = -350; x < 550; x += 10) for (let z = -490; z < 410; z += 10) { if (Math.hypot(x - RING.x, z - RING.z) > RING.r - 30 || beyond(x, z) === 0) continue; const k = landAt(x, z); seen.set(k, (seen.get(k) ?? 0) + 1); const h = wild(x, z); top = Math.max(top, h); low = Math.min(low, h); expect(Number.isFinite(h)).toBe(true); }
  for (const k of ['meadow', 'forest', 'marsh', 'high', 'ruin', 'pith'] as const) expect(seen.get(k) ?? 0, k).toBeGreaterThan(40);
  expect(top).toBeGreaterThan(60); expect(low).toBeLessThan(WATER);
}, 60000);
test('走得上緩坡，陡崖要用爬的，爬到頂會站起來', () => {
  const [cx, cz, r, h] = HILLS.find((q) => q[4] === 'mesa' && q[3] > 40)!, p = at(cx + r + 8, cz), foot = p.pos[1]; let climbed = false;
  const yaw = toward(p.pos[0], p.pos[2], cx, cz);
  go(p, 90, { z: 1, yaw }, () => { climbed ||= p.mode === 'climb'; if (p.mode === 'climb' && p.stamina < 0.2) p.stamina = 1; return Math.hypot(p.pos[0] - cx, p.pos[2] - cz) < r * 0.4; });
  expect(climbed).toBe(true); expect(p.pos[1]).toBeGreaterThan(foot + h * 0.7); expect(p.mode).toBe('walk'); expect(p.ground).toBe(true);
}, 60000);
test('沿著巨根可以一路走到半空中', () => {
  for (const root of ROOTS.filter((q) => q.r0 > 3)) {
    const top = root.pts.reduce((a, b) => (b[1] > a[1] ? b : a)), first = root.pts.findIndex((q) => q[1] + root.r0 > wild(q[0], q[2]) + 0.6), q = root.pts[first]!, p = rover([q[0], stand(q[0], q[2], 99), q[2]]);
    let n = first;
    for (let k = 0; k < 60 * 120 && root.pts[n] !== top; k++) { const t = root.pts[n + 1]!; go(p, 1 / 60, { z: 1, yaw: toward(p.pos[0], p.pos[2], t[0], t[2]) }); if (p.stamina < 0.3) p.stamina = 1; if (Math.hypot(t[0] - p.pos[0], t[2] - p.pos[2]) < 1.4) n++; }
    expect(p.pos[1], `${root.name} 走到 ${p.pos.map((v) => v.toFixed(1))}，頂點 ${top.map((v) => v.toFixed(1))}`).toBeGreaterThan(top[1] - 1);
  }
}, 60000);
test('滑翔會前進很遠，氣流會往上帶', () => {
  const p = rover([140, 60, 190]); p.ground = false; p.air = 1; go(p, 1 / 60, { jump: true }); expect(p.mode).toBe('glide');
  go(p, 6, { yaw: 0 }); expect(140 - 0).toBeGreaterThan(0); expect(190 - p.pos[2]).toBeGreaterThan(35); expect(p.pos[1]).toBeGreaterThan(45);
  for (const [x, z, , top] of DRAFTS) { expect(draft(x, wild(x, z) + 2, z)).toBeGreaterThan(0.5); expect(top).toBeGreaterThan(wild(x, z) + 18); }
  const [x, z] = DRAFTS[0]!, q = rover([x, wild(x, z) + 6, z]); q.mode = 'glide'; q.ground = false; const y0 = q.pos[1]; let yaw = 0; go(q, 0, {}); for (let k = 0; k < 60 * 8; k++) { yaw += 0.03; roam(q, { x: 0, z: -1, yaw, pitch: 0, sprint: false, crouch: false, jump: false }, 1 / 60, calm); if (q.mode !== 'glide') break; } expect(q.pos[1]).toBeGreaterThan(y0 + 8);
}, 60000);
test('在野外亂走不會穿進地裡、卡住或掉出世界', () => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); let stuck = 0, legs = 0;
  for (let n = 0; n < 60; n++) {
    let x = 0, z = 0; do { x = RING.x + (rnd() * 2 - 1) * 420; z = RING.z + (rnd() * 2 - 1) * 420; } while (Math.hypot(x - RING.x, z - RING.z) > 425 || beyond(x, z) < 6);
    const p = at(x, z); p.pos[1] = stand(x, z, 400);
    for (let leg = 0; leg < 5; leg++) {
      const yaw = rnd() * 6.283, x0 = p.pos[0], z0 = p.pos[2], y0 = p.pos[1], jump = rnd() < 0.3;
      for (let k = 0; k < 60 * 6; k++) { roam(p, { x: 0, z: 1, yaw, pitch: -0.1, sprint: rnd() < 0.5, crouch: false, jump: jump && k % 50 === 0 }, 1 / 60, calm); const d = field(p.pos[0], p.pos[1] + 0.95, p.pos[2]); expect(d, `${p.pos.map((v) => v.toFixed(2))} ${p.mode}`).toBeGreaterThan(-0.6); expect(p.pos.every(Number.isFinite)).toBe(true); }
      legs++; if (Math.hypot(p.pos[0] - x0, p.pos[2] - z0) + Math.abs(p.pos[1] - y0) < 1.5) stuck++;
    }
    expect(Math.hypot(p.pos[0] - RING.x, p.pos[2] - RING.z)).toBeLessThan(RING.r + 60);
  }
  expect(stuck / legs).toBeLessThan(0.08);
  expect(biome(0, 0).high).toBe(0); expect(SIZE.x0).toBe(-13);
}, 60000);
test('每個地方、每顆根粒都到得了，說路的內容齊全', () => {
  const ids = PLACES.map((p) => p.id); expect(new Set(RUMORS.map((r) => r.place))).toEqual(new Set(ids));
  for (const p of PLACES) { let top = -99; for (let a = 0; a < 6.28; a += 0.3) for (let d = 0; d < p.r; d += 1.5) top = Math.max(top, stand(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 600)); expect(top, p.name).toBeGreaterThan((p.y ?? -99) + 1); }
  expect(GRAINS.length).toBeGreaterThan(55); expect(new Set(GRAINS.map((g) => g.id)).size).toBe(GRAINS.length);
  for (const g of GRAINS) { for (const q of [g.at, ...(g.kind === 'chime' ? [] : g.more)]) { expect(Math.abs(stand(q[0], q[2], q[1] + 0.2) - q[1]), `${g.id} ${q}`).toBeLessThan(0.5); if (!hollowOf(q[0], q[1] + 1, q[2])) expect(q[1], g.id).toBeGreaterThan(WATER - 0.2); expect(Math.hypot(q[0] - RING.x, q[2] - RING.z), g.id).toBeLessThan(RING.r - 18); } }
  for (const k of ['stone', 'petal', 'chime', 'ring', 'bowl', 'glow'] as const) expect(GRAINS.filter((g) => g.kind === k).length, k).toBeGreaterThan(3);
  for (const t of [...RUMORS.flatMap((r) => [...r.say, r.note, r.found]), ...GRAIN_SAY, ...Object.values(HOW).flat(), ...Object.values(DRILL).flat()]) { for (const w of TABOO) expect(t).not.toContain(w); expect(t.length, t).toBeLessThanOrEqual(64); }
  const seen = new Uint8Array(MAP_N * MAP_N); reveal(seen, 230, wild(230, 0), 0); const a = seen.reduce((n, v) => n + v, 0); reveal(seen, 230, 60, 0); expect(seen.reduce((n, v) => n + v, 0)).toBeGreaterThan(a * 3);
}, 60000);
test('從崖邊衝出去會騰空，可以張開葉翼；蹲著走不會', () => {
  const edge = (crouch: boolean) => { const p = rover([252, stand(252, 272, 99), 272]); let air = 0; for (let k = 0; k < 240; k++) { roam(p, { x: 0, z: 1, yaw: Math.PI, pitch: 0, sprint: !crouch, crouch, jump: p.air > 0.5 }, 1 / 60, calm); air = Math.max(air, p.air); if (p.mode === 'glide') return 'glide'; } return air; };
  expect(edge(false)).toBe('glide'); expect(edge(true)).not.toBe('glide');
}, 60000);
test('小路不再是陡坡，也不會泡進水裡', () => {
  const span = (n: number, i: number) => CROSSINGS.some((c) => c.trail === n && i >= c.from && i < c.to);
  TRAILS.forEach((t, n) => { for (let i = 0; i + 1 < t.length; i++) { if (span(n, i)) continue; const [ax, az] = t[i]!, [bx, bz] = t[i + 1]!, l = Math.hypot(bx - ax, bz - az), q = Math.ceil(l / 0.5); for (let k = 1; k <= q; k++) { const p = (j: number) => wild(ax + ((bx - ax) * j) / q, az + ((bz - az) * j) / q), x = ax + ((bx - ax) * k) / q, z = az + ((bz - az) * k) / q; expect(Math.abs(p(k) - p(k - 1)) / (l / q), `T${n} ${x.toFixed(0)},${z.toFixed(0)}`).toBeLessThan(0.8); expect(p(k), `T${n} ${x.toFixed(0)},${z.toFixed(0)}`).toBeGreaterThan(WATER); } } });
  expect(footpath().every((p) => Math.abs(p.rise) < GRADE + 0.12)).toBe(true);
  // 路中央沒有蕈傘或石頭擋著
  for (const p of footpath()) if (beyond(p.x, p.z) > 3) expect(field(p.x, p.y + 0.95, p.z), `T${p.trail} ${p.x.toFixed(0)},${p.z.toFixed(0)}`).toBeGreaterThan(0.5);
}, 60000);
test('兩座橋真的走得過去：玩家不會落水，底下的河還在，扶手擋得住人', () => {
  const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), g = new Ground(buildCity(json('street'), json('city')).map), feet = { ...calm, push: (x: number, z: number, y: number): [number, number] => g.push(x, z, y, 1.62, 0.27), deck: (x: number, z: number, y: number) => g.height(x, z, y) };
  for (const c of CROSSINGS) for (const back of [false, true]) {
    const line = TRAILS[c.trail]!.slice(c.from - 1, c.to + 2); if (back) line.reverse(); const p = at(...line[0]!); let n = 1, low = 99, air = 0, time = 0;
    for (; time < 60 * 60 && n < line.length; time++) { const [x, z] = line[n]!; roam(p, { x: 0, z: 1, yaw: toward(p.pos[0], p.pos[2], x, z), pitch: 0, sprint: back, crouch: false, jump: false }, 1 / 60, feet); low = Math.min(low, p.pos[1]); air = Math.max(air, p.air); expect(p.mode, c.name).toBe('walk'); if (Math.hypot(x - p.pos[0], z - p.pos[2]) < 0.6) n++; }
    expect(n, `${c.name} 走到 ${p.pos.map((v) => v.toFixed(1))}`).toBe(line.length); expect(low, c.name).toBeGreaterThan(c.id === 'root' ? 5 : WATER); expect(air, c.name).toBeLessThan(0.3);
    expect(Math.min(...decks(c).map((d) => wild(d.x, d.z))), c.name).toBeLessThan(WATER - 0.3);
  }
  const root = CROSSINGS[0]!, d = decks(root)[8]!, p = rover([d.x, d.y, d.z]); expect(Math.abs(d.x - canal(d.z))).toBeLessThan(3);
  for (let k = 0; k < 180; k++) roam(p, { x: 0, z: 1, yaw: d.yaw + Math.PI / 2, pitch: 0, sprint: true, crouch: false, jump: false }, 1 / 60, feet); expect(p.pos[1]).toBeGreaterThan(d.y - 1); expect(Math.hypot(p.pos[0] - d.x, p.pos[2] - d.z)).toBeLessThan(4);
}, 60000);
test('石頭都落在站得住的坡上，底部埋進土裡', () => {
  const rocks = SHAPES.filter((s) => s.kind === 'rock' && s.a[0] < 1200); expect(rocks.length).toBeGreaterThan(150);
  for (const { a: [x, y, z], ra, flat } of rocks) { const r = ra + 0.8, h = wild(x, z); for (const [u, v] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) expect(Math.abs(wild(x + u, z + v) - h) / r, `${x.toFixed(0)},${z.toFixed(0)}`).toBeLessThan(0.6); expect(y - ra * flat!).toBeLessThan(h); expect(trail(x, z)).toBeGreaterThan(ra + 1.5); }
});
test('居民走得出城：街道接得上小路與營地，路上沒有東西擋住', () => {
  const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), city = buildCity(json('street'), json('city')), g = new Ground(city.map), people = populate(city, 495);
  const home = Object.keys(city.map.nodes).find((n) => /^r\d/.test(n))!, bad: string[] = [];
  for (const q of city.outland.camps) expect(g.route(home, q.node).length, q.name).toBeGreaterThan(5);
  for (const [a, b] of city.map.edges) if (/^(o|g|camp)\d/.test(a) || /^(o|g|camp)\d/.test(b)) { const p = city.map.nodes[a]!, q = city.map.nodes[b]!; if (!g.clear(p, q, g.height(p[0], p[1], 99), 0.24)) bad.push(`${a}-${b} ${p.map((v) => v.toFixed(0))}→${q.map((v) => v.toFixed(0))}`); }
  expect(bad).toEqual([]);
  // 過橋的那一段，腳要踩在橋面上
  for (const c of CROSSINGS) { const [a, b] = [TRAILS[c.trail]![c.from]!, TRAILS[c.trail]![c.to]!], id = (q: [number, number]) => Object.keys(city.map.nodes).find((n) => city.map.nodes[n]![0] === q[0] && city.map.nodes[n]![1] === q[1])!, way = g.route(id(a), id(b)); expect(way.length, c.name).toBeGreaterThan(2); let y = g.height(...a, 99); for (const go of [way, [...way].reverse()]) for (let i = 0; i + 1 < go.length; i++) { const p = city.map.nodes[go[i]!]!, q = city.map.nodes[go[i + 1]!]!; for (let k = 0; k <= 60; k++) { const x = p[0] + ((q[0] - p[0]) * k) / 60, z = p[1] + ((q[1] - p[1]) * k) / 60; y = g.height(x, z, y); expect(y, `${c.name} ${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThan(c.id === 'root' ? 6 : WATER + 0.1); } } }
  const town = new Town(city.map, 7, city.rooms, people); openDay(city, json('city'), people, town, 1);
  for (const [h, least] of [[10, 12], [14, 12], [22, 8]] as const) { town.hour = h; town.settle(700); const out = town.residents.filter((r) => !r.away && beyond(r.pos[0], r.pos[2]) > 2); expect(out.length, `${h} 點`).toBeGreaterThan(least); for (const r of out) expect(Math.abs(r.pos[1] - g.height(r.pos[0], r.pos[2], 99)), r.id).toBeLessThan(1.2); if (h === 22) expect(out.filter((r) => r.seated).length).toBeGreaterThan(4); }
}, 120000);
