import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { converse, CURIOS, DEEDS, FEASTS, GOODS, gossip, HELP, PARCELS, SIGHTS, TABOO, TOMES, type Scene } from '@hengmu/content';
import { DAY, agenda, buildCity, feastOf, interior, land, LANDMARKS, openDay, populate, RECIPES, SCENES, SIZE, Town, type Stroll, type Template, type TownMap } from '@hengmu/core';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')) as unknown;
const base = json('street') as TownMap, parts = json('city') as Record<string, Template>;
const city = buildCity(base, parts), people = populate(city, 495);
openDay(city, parts, people, null, 1);
const IDLE: Stroll = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false };

test('城的規模：面積為街角的一百倍，房屋、商店與居民都到齊', () => {
  expect((SIZE.x1 - SIZE.x0) * (SIZE.z1 - SIZE.z0)).toBeGreaterThan(52500);
  expect(city.homes.length).toBeGreaterThan(300);
  expect(city.rooms.length).toBeGreaterThanOrEqual(22);
  expect(people.length).toBe(495);
  expect(new Set(people.map((p) => p.name)).size).toBe(495);
});
test('不是複製貼上：每棟房子都不同，左鄰右舍也不相像', () => {
  const sign = (h: (typeof city.homes)[number]) => { const s = h.spec; return [s.w.toFixed(1), s.d.toFixed(1), s.floors.map((f) => f.toFixed(2)).join('/'), s.roof, s.side, !!s.wing, s.turret].join(); };
  expect(new Set(city.homes.map(sign)).size).toBe(city.homes.length);
  const styles = new Set(city.homes.map((h) => h.spec.style));
  expect(styles.size).toBe(7);
  // 七公尺到十二公尺內的鄰居，外形輪廓至少要差兩項
  let same = 0, pairs = 0;
  city.homes.forEach((a, i) => city.homes.slice(i + 1).forEach((b) => {
    if (Math.hypot(a.x - b.x, a.z - b.z) > 9) return;
    pairs++;
    const p = a.spec, q = b.spec, h = (s: typeof p) => s.floors.reduce((u, v) => u + v, 0);
    const diff = [Math.abs(p.w - q.w) > 0.5, Math.abs(h(p) - h(q)) > 0.5, p.roof !== q.roof, p.side !== q.side, !!p.wing !== !!q.wing, p.turret !== q.turret, p.style !== q.style].filter(Boolean).length;
    if (diff < 2) same++;
  }));
  expect(same / pairs).toBeLessThan(0.06);
  const yaws = new Set(city.homes.map((h) => Math.round(((h.yaw % 90) + 90) % 90 / 6)));
  expect(yaws.size).toBeGreaterThan(12);
  const heights = city.homes.map((h) => h.y);
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(8);
});
test('二十五間室內都不同，家具全部放得下，走道不被擋住', () => {
  const inside = city.homes.filter((h) => h.spec.front);
  expect(inside.length).toBe(RECIPES.length);
  const looks = inside.map((h) => { const i = interior(h.spec); expect(i.missing, h.spec.name).toEqual([]); expect(i.pieces.length, h.spec.name).toBeGreaterThan(h.spec.name === '空屋' ? 3 : 5); return [h.spec.w, h.spec.d, h.spec.front!.recipe.plan, h.spec.front!.recipe.floor, h.spec.front!.recipe.tone.join(), i.pieces.map((p) => p.k).sort().join()].join('|'); });
  expect(new Set(looks).size).toBe(RECIPES.length);
  // 同類的店，家具組合至少三成不一樣
  for (const a of RECIPES) for (const b of RECIPES) if (a !== b && a.kind === b.kind) { const set = (q: typeof a) => new Set([...q.back, ...q.left, ...q.right, ...q.mid, ...q.hang]), x = set(a), y = set(b), both = [...x].filter((k) => y.has(k)).length; expect(both / new Set([...x, ...y]).size, `${a.name}、${b.name}`).toBeLessThan(0.7); }
  const t = new Town(city.map, 1, city.rooms);
  for (const q of city.rooms) for (const p of q.way.slice(0, -1)) { const n = city.map.nodes[`t${q.id}`]!; expect(t.ground.clear(n, q.way[0]!, q.y0 + 0.1, 0.17), `${q.name} 進櫃檯`).toBe(true); void p; }
  for (const q of RECIPES) expect(CURIOS[q.name]?.length, q.name).toBeGreaterThan(1);
});
test('街上隨時有事發生，每天都不一樣', () => {
  for (const h of [7.5, 10, 13, 17, 20]) expect(city.scenes.filter((s) => s.from <= h && s.to > h).length, `${h} 點`).toBeGreaterThan(8);
  for (const s of city.scenes) { expect(s.cast.length, s.kind).toBeGreaterThan(0); expect(HELP[s.kind], s.kind).toBeDefined(); }
  for (let d = 1; d < 13; d++) {
    const a = agenda(city.sites, d), b = agenda(city.sites, d + 1);
    expect(new Set([...a.values()]).size, `第 ${d} 天`).toBeGreaterThan(SCENES.length * 0.75);
    expect([...a].filter(([id, k]) => b.get(id) === k).length / a.size, `第 ${d} 天與隔天`).toBeLessThan(0.2);
  }
  expect([1, 2, 3, 4, 5, 6].map(feastOf)).toEqual([null, '風箏日', null, '花祭', null, '提燈節']);
  for (const k of LANDMARKS) expect(SIGHTS[k.id]!.length).toBeGreaterThan(1);
  for (const t of [...Object.values(CURIOS).flat(), ...Object.values(SIGHTS).flat(), ...Object.values(FEASTS), ...Object.values(HELP).flatMap((h) => [...h.lines, h.after]), ...SCENES.flatMap((k) => k.lines)]) for (const w of TABOO) expect(t).not.toContain(w);
});
test('下雨時街頭散場，雨停後回來', () => {
  const t = new Town(city.map, 5, city.rooms, people);
  t.hour = 12; t.settle(320); t.player.pos = [90, 0, 27];
  const at = () => t.residents.filter((r) => r.task?.out && r.act !== 'walk').length, before = at();
  expect(before).toBeGreaterThan(60);
  t.pace = 0; t.setWeather('rain');
  for (let i = 0; i < 60 * 70; i++) t.step(1 / 60, IDLE);
  expect(at()).toBeLessThan(before * 0.1);
  expect(t.residents.filter((r) => r.act === 'shelter').length).toBeGreaterThan(40);
  t.setWeather('clear');
  for (let i = 0; i < 60 * 160; i++) t.step(1 / 60, IDLE);
  expect(at()).toBeGreaterThan(before * 0.6);
}, 60000);
test('同一個種子得到同一座城', () => {
  expect(JSON.stringify(buildCity(base, parts).placed)).toBe(JSON.stringify(city.placed));
});
test('每個門口、場景與地標都走得到，路線不穿牆', () => {
  const t = new Town(city.map, 1, city.rooms), lost: string[] = [], bad: string[] = [];
  for (const n of Object.keys(city.map.nodes)) if (!t.ground.route('plaza', n).length) lost.push(n);
  expect(lost).toEqual([]);
  for (const [a, b] of city.map.edges) { const p = city.map.nodes[a]!, q = city.map.nodes[b]!; if (!t.ground.clear(p, q, t.ground.height(...p, land(...p) + 0.1), 0.18)) bad.push(`${a} ${p.map((v) => v.toFixed(1))} 到 ${b} ${q.map((v) => v.toFixed(1))}`); }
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
  expect(t.player.pos[1]).toBeGreaterThan(10);
  const shop = city.rooms.find((r) => r.kind === 'bakery')!;
  go(`t${shop.id}`, 'chapelN');
  expect(t.room?.id).toBe(shop.id);
});
test.each([1, 4, 6])('五百名居民過完第 %i 天，沒有人卡住，計算也夠快', (day) => {
  const t = new Town(city.map, 3, city.rooms, people);
  openDay(city, parts, people, t, day);
  // 第一天照真正的長度過，其餘兩天加快，省一點時間
  t.pace = day === 1 ? 1 : 1.8; const steps = Math.round((60 * 60 * DAY.real) / t.pace), mark = t.day; let shops = 0;
  t.player.pos = [90, 0, 27];
  const walk = new Map<string, number>(), stuck = new Map<string, string>();
  let busy = 0, outdoors = 0, n = 0;
  const t0 = performance.now();
  for (let i = 0; i < steps; i++) {
    t.step(1 / 60, IDLE);
    if (i % 60) continue;
    for (const r of t.residents) {
      const w = r.act === 'walk' ? (walk.get(r.id) ?? 0) + 1 : 0;
      walk.set(r.id, w);
      if (w > 900) stuck.set(r.id, `${r.id} 往 ${r.task.at} 停在 ${r.pos.map((v) => v.toFixed(1)).join(', ')}`);
    }
    if (t.hour > 9 && t.hour < 17) { n++; outdoors += t.residents.filter((r) => !r.away).length; shops += t.residents.filter((r) => r.act === 'tend').length; busy++; }
  }
  const ms = (performance.now() - t0) / steps; expect(t.day).toBe(mark + 1);
  expect([...stuck.values()]).toEqual([]);
  expect(outdoors / n).toBeGreaterThan(360);
  expect(busy).toBeGreaterThan(0); expect(shops / n).toBeGreaterThan(14);
  expect(ms).toBeLessThan(1.5);
}, 300000);

test('談話有變化、不說禁詞，也不會說出空白的名字', () => {
  const said = new Set<string>(), by = new Map(people.map((p) => [p.id, p]));
  for (const p of people) for (let times = 0; times < 6; times++) for (const [hour, rain, fog, wind] of [[7, 0, 0, 0.3], [13, 1, 0, 0.4], [18, 0, 1, 0.1], [22, 0, 0, 1]] as const) {
    const s: Scene = { hour, rain, fog, wind, bond: times, times, parcel: null, badge: false, name: (id) => by.get(id)?.name ?? '', shop: () => '細線', street: '長街', kind: (id) => by.get(id)?.job ?? '' };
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

test('街上的人會找到對象，面對面聊完四句', () => {
  const props = openDay(city, parts, people, null as never, 1); void props;
  const town = new Town(city.map, 5, city.rooms, people); town.hour = 12.6; town.settle(200);
  const still = { x: 0, z: 0, yaw: 0, jump: false, sprint: false, crouch: false } as never;
  let met = 0, done = 0, far = 0, off = 0, samples = 0; const before = new Set<unknown>();
  for (const at of [[78, 20], [20, 2], [120, 40]] as const) {
    town.player.pos = [at[0], city.map.land!(at[0], at[1]), at[1]];
    for (let i = 0; i < 60 * 70; i++) {
      town.step(1 / 60, still);
      for (const c of town.chats) {
        if (!before.has(c)) { before.add(c); met++; }
        if (c.turn === 3 && c.t < 1 / 50) done++;
        if (c.turn < 1 || c.a.asked > 0 || c.b.asked > 0) continue;
        const d = Math.hypot(c.a.pos[0] - c.b.pos[0], c.a.pos[2] - c.b.pos[2]), yaw = Math.atan2(c.b.pos[0] - c.a.pos[0], c.b.pos[2] - c.a.pos[2]);
        samples++; if (d > 1.9 || d < 0.45) far++; if (Math.cos(yaw - c.a.yaw) < 0.9) off++;
      }
    }
  }
  expect(met).toBeGreaterThan(6); expect(done).toBeGreaterThan(4);
  expect(far / samples).toBeLessThan(0.12); expect(off / samples).toBeLessThan(0.05);
  for (const c of town.chats) { expect(c.a.mate).toBe(c.b); expect(c.b.mate).toBe(c.a); }
});
test('閒聊的內容夠多，而且符合世界設定', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 4000; i++) {
    const a = people[(i * 7) % people.length]!, b = people[(i * 13 + 5) % people.length]!;
    const q = gossip({ a, b, kin: i % 9 === 0, hour: i % 24, rain: i % 11 ? 0 : 1, fog: i % 13 ? 0 : 1, wind: i % 17 ? 0 : 1, feast: [null, '風箏日', '花祭', '提燈節'][i % 4]!, helped: i % 2 ? [] : ['劈柴', '棋局'], who: people[i % people.length]!.name, craft: '石匠', shop: '麵包坊', street: '長街' }, i * 31 + 7);
    expect(q).toHaveLength(4); seen.add(q[0]);
    for (const t of q) { expect(t.length, t).toBeGreaterThan(0); expect(t.length, t).toBeLessThanOrEqual(32); expect(t).not.toMatch(/undefined|null/); for (const w of TABOO) expect(t).not.toContain(w); }
  }
  expect(seen.size).toBeGreaterThan(70);
});

test('沒有人站在別人身上', () => {
  for (const h of [8, 9, 12.6, 18]) {
    const town = new Town(city.map, 5, city.rooms, people); town.hour = h; town.settle(300);
    const r = town.residents.filter((q) => !q.away && !q.seated && q.speed < 0.1 && !q.task.out), bad: string[] = [];
    r.forEach((a, i) => r.slice(i + 1).forEach((b) => { if (Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]) < 0.45 && Math.abs(a.pos[1] - b.pos[1]) < 0.6) bad.push(`${h} ${a.act}@${a.task.at} ${b.act}@${b.task.at}`); }));
    expect(bad.length, bad.slice(0, 6).join('\n')).toBeLessThanOrEqual(2);
  }
});
