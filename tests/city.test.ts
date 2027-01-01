import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { converse, DEEDS, GOODS, PARCELS, TABOO, TOMES, type Scene } from '@hengmu/content';
import { buildCity, populate, SIZE, Town, type Stroll, type Template, type TownMap } from '@hengmu/core';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')) as unknown;
const base = json('street') as TownMap, parts = json('city') as Record<string, Template>;
const city = buildCity(base, parts), people = populate(city, 495);
const IDLE: Stroll = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false };

test('城的規模：面積為街角的一百倍，房屋、商店與居民都到齊', () => {
  expect((SIZE.x1 - SIZE.x0) * (SIZE.z1 - SIZE.z0)).toBeGreaterThan(52500);
  expect(city.homes.length).toBeGreaterThan(400);
  expect(city.rooms.length).toBeGreaterThanOrEqual(24);
  expect(people.length).toBe(495);
  expect(new Set(people.map((p) => p.name)).size).toBe(495);
});
test('同一個種子得到同一座城', () => {
  expect(JSON.stringify(buildCity(base, parts).placed)).toBe(JSON.stringify(city.placed));
});
test('每個門口與地標都走得到，路線不穿牆', () => {
  const t = new Town(city.map, 1, city.rooms), lost: string[] = [], bad: string[] = [];
  for (const n of Object.keys(city.map.nodes)) if (!t.ground.route('plaza', n).length) lost.push(n);
  expect(lost).toEqual([]);
  const y = (n: string) => (/^chapel|stairN$|stairS$/.test(n) && !/^stair/.test(n) ? 2.4 : t.ground.height(...city.map.nodes[n]!, 0.3));
  for (const [a, b] of city.map.edges) if (!t.ground.clear(city.map.nodes[a]!, city.map.nodes[b]!, y(a), 0.18)) bad.push(`${a} ${city.map.nodes[a]!.map((v) => v.toFixed(1))} 到 ${b} ${city.map.nodes[b]!.map((v) => v.toFixed(1))}`);
  expect(bad).toEqual([]);
});
test('房屋不重疊，也不蓋在路上', () => {
  const bad: string[] = [], h = city.homes.filter((q) => q.kind !== 'x');
  const box = (q: (typeof h)[number]) => { const p = parts[q.kind]!, side = q.yaw % 180 !== 0, w = (side ? p.d! : p.w!) / 2, d = (side ? p.w! : p.d!) / 2; return [q.x - w, q.x + w, q.z - d, q.z + d] as const; };
  h.forEach((a, i) => h.slice(i + 1).forEach((b) => { const p = box(a), q = box(b), ox = Math.min(p[1], q[1]) - Math.max(p[0], q[0]), oz = Math.min(p[3], q[3]) - Math.max(p[2], q[2]); if (ox > 0.05 && oz > 0.05) bad.push(`${a.kind} ${a.x.toFixed(1)},${a.z.toFixed(1)} 與 ${b.kind} ${b.x.toFixed(1)},${b.z.toFixed(1)}`); }));
  expect(bad).toEqual([]);
});
test('從街角走到廣場、過橋、上燈堂臺', () => {
  const t = new Town(city.map, 2, city.rooms);
  t.residents.length = 0;
  t.player.pos = [-0.5, 0, 8];
  const go = (to: string, from: string) => {
    for (const n of t.ground.route(from, to)) {
      const [x, z] = city.map.nodes[n]!;
      for (let i = 0; Math.hypot(t.player.pos[0] - x, t.player.pos[2] - z) > 0.3; i++) { t.step(1 / 60, { ...IDLE, z: 1, sprint: true, yaw: Math.atan2(t.player.pos[0] - x, t.player.pos[2] - z) }); if (i > 2400) throw new Error(`往 ${n} 時卡在 ${t.player.pos.map((v) => v.toFixed(1)).join(', ')}`); }
    }
  };
  go('p0', 'plaza'); go('chapelN', 'p0');
  expect(t.player.pos[1]).toBeCloseTo(2.4, 1);
  const shop = city.rooms.find((r) => r.kind === 'bakery')!;
  go(`t${shop.id}`, 'chapelN');
  expect(t.room?.id).toBe(shop.id);
});
test('五百名居民過完一天，沒有人卡住，計算也夠快', () => {
  const t = new Town(city.map, 3, city.rooms, people);
  t.player.pos = [84, 0, 26];
  const walk = new Map<string, number>(), stuck = new Map<string, string>();
  let busy = 0, outdoors = 0, n = 0;
  const t0 = performance.now();
  for (let i = 0; i < 60 * 60 * 24; i++) {
    t.step(1 / 60, IDLE);
    if (i % 60) continue;
    for (const r of t.residents) {
      const w = r.act === 'walk' ? (walk.get(r.id) ?? 0) + 1 : 0;
      walk.set(r.id, w);
      if (w > 900) stuck.set(r.id, `${r.id} 往 ${r.task.at} 停在 ${r.pos.map((v) => v.toFixed(1)).join(', ')}`);
    }
    if (t.hour > 9 && t.hour < 17) { n++; outdoors += t.residents.filter((r) => !r.away).length; busy++; }
  }
  const ms = (performance.now() - t0) / (60 * 60 * 24);
  expect([...stuck.values()]).toEqual([]);
  expect(outdoors / n).toBeGreaterThan(380);
  expect(busy).toBeGreaterThan(0);
  expect(ms).toBeLessThan(1.5);
}, 120000);

test('談話有變化、不說禁詞，也不會說出空白的名字', () => {
  const said = new Set<string>(), by = new Map(people.map((p) => [p.id, p]));
  for (const p of people) for (let times = 0; times < 6; times++) for (const [hour, rain, fog, wind] of [[7, 0, 0, 0.3], [13, 1, 0, 0.4], [18, 0, 1, 0.1], [22, 0, 0, 1]] as const) {
    const s: Scene = { hour, rain, fog, wind, bond: times, times, parcel: null, badge: false, name: (id) => by.get(id)?.name ?? '', shop: () => '細線', street: '長街', kind: (id) => by.get(id)!.job };
    const l = converse(p, s, Number(p.id.slice(1)));
    expect(l.text.length).toBeGreaterThan(0);
    for (const t of l.text) { expect(t.length, t).toBeLessThanOrEqual(64); expect(t).not.toMatch(/undefined|null/); for (const w of TABOO) expect(t).not.toContain(w); }
    said.add(l.text.join('/'));
  }
  expect(said.size).toBeGreaterThan(2500);
  for (const t of [...TOMES.flatMap((q) => q.text), ...GOODS.map((g) => g.note), ...PARCELS]) for (const w of TABOO) expect(t).not.toContain(w);
  expect(new Set(GOODS.map((g) => g.id)).size).toBe(GOODS.length);
  expect(Object.keys(DEEDS).length).toBeGreaterThanOrEqual(33);
});
