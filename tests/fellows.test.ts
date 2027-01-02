import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { Counter, Purse, shelves } from '../apps/client/src/town/purse.ts';
import { Doings, type Stagehand } from '../apps/client/src/town/doings.ts';
import { beyond, buildCity, Company, openDay, populate, posted, ROSTER, TEAMS, torn, Town, trips, yardOf, type Stroll, type Template, type TownMap } from '@hengmu/core';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')) as unknown, parts = json('city') as Record<string, Template>;
const city = buildCity(json('street') as TownMap, parts), people = populate(city, 495), who = new Map(people.map((p) => [p.id, p])); openDay(city, parts, people, null, 1);
const ids = new Set(ROSTER.map((s) => s.body)), IDLE: Stroll = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false };
const g3 = city.map.nodes.g3!, yard = yardOf(city);
const PLACES: Record<string, (t: Town, p: readonly number[]) => boolean> = {
  餘燈: (t, p) => t.roomAt(p[0]!, p[2]!, p[1])?.id === 'inn', 布告欄: (_, p) => Math.hypot(p[0]! + 8.2, p[2]! - 6.3) < 5.5, 廣場: (_, p) => Math.hypot(p[0]! - 77, p[2]! - 31) < 21, 林門: (_, p) => Math.hypot(p[0]! - g3[0], p[2]! - g3[1]) < 11,
};
/** 只推進登環者；一天 42 分鐘。 */
function live(t: Town, hours: number, each: (t: Town) => void): void { const dt = 0.25, pace = 24 / 42; t.rate = pace / 60; for (let s = 0; s < (hours / pace) * 60; s += dt) { t.time += dt; t.hour = (t.hour + (pace * dt) / 60) % 24; for (const r of t.residents) if (ids.has(r.id)) r.step(dt); for (const d of t.doors) d.hold = 0; each(t); } }

test('二十四位登環者：名字住處不變，長相與傷各不相同，每位都有事做', () => {
  expect(ROSTER).toHaveLength(24); expect(ids.size).toBe(24); for (let k = 0; k < TEAMS; k++) expect(ROSTER.filter((s) => s.team === k)).toHaveLength(3);
  for (const s of ROSTER) { const c = who.get(s.body)!; expect([c.job, !!c.fellow, c.keeper], s.body).toEqual(['climber', true, undefined]); expect(new Set(c.usual.plans.flatMap((p) => p.tasks.map((q) => q.at))).size, c.name).toBeGreaterThanOrEqual(4); }
  expect(people.filter((c) => c.job === 'guard').length).toBeGreaterThan(40);
});
test('白天四個地方隨時看得到登環者兩位以上；一天六隊出城、六隊回來', { timeout: 60000 }, () => {
  const t = new Town(city.map, 7, city.rooms, people); t.player.pos = [-400, 0, -60]; t.hour = 5; t.settle(60);
  const few: Record<string, number> = {}, gaps: string[] = [], out = new Set<string>(), left = new Map<number, number>(), home = new Map<number, number>(), crowd: Record<string, number> = {};
  const count = (k: string) => t.residents.filter((r) => ids.has(r.id) && !r.away && PLACES[k]!(t, r.pos)).length, drill: number[] = [];
  live(t, 17, () => {
    if (t.hour >= 8 && t.hour < 18) { for (const k of Object.keys(PLACES)) { const n = count(k); few[k] = Math.min(few[k] ?? 99, n); crowd[k] = Math.max(crowd[k] ?? 0, n); if (n < 2 && gaps.at(-1)?.slice(0, 6) !== `${k} ${t.hour.toFixed(1)}`.slice(0, 6)) gaps.push(`${k} ${t.hour.toFixed(1)}`); } drill.push(t.residents.filter((r) => r.act === 'drill' && Math.hypot(r.pos[0] - yard.x, r.pos[2] - yard.z) < 6).length); }
    for (const r of t.residents) { const s = ids.has(r.id) ? who.get(r.id)!.fellow! : null; if (!s || s.team === null) continue; const o = beyond(r.pos[0], r.pos[2]) > 1; if (o && !out.has(r.id)) { out.add(r.id); left.set(s.team, (left.get(s.team) ?? 0) + 1); } else if (!o && out.delete(r.id)) home.set(s.team, (home.get(s.team) ?? 0) + 1); }
  });
  console.log('最少', JSON.stringify(few), '最多', JSON.stringify(crowd), '空檔', gaps.join('、'), '操練場有人練', `${((drill.filter((n) => n > 0).length / drill.length) * 100).toFixed(0)}%`);
  for (const k of Object.keys(PLACES)) expect(few[k], `${k}：${gaps.join()}`).toBeGreaterThanOrEqual(2);
  expect([...left.values()].filter((n) => n >= 3)).toHaveLength(6); expect([...home.values()].filter((n) => n >= 3)).toHaveLength(6); expect(trips()).toHaveLength(6);
});
test('同行：跟著你的腳印走，不穿牆；叫他等就停，爬牆之後趕得上來，不肯去的地方會停在外面', { timeout: 60000 }, () => {
  const t = new Town(city.map, 7, city.rooms, people); t.hour = 9; t.settle(40); const c = new Company(t), a = t.residents.find((r) => r.id === 'n33')!, b = t.residents.find((r) => r.id === 'n193')!;
  const way = t.ground.route('h3', 'p3').map((n) => city.map.nodes[n]!); t.player.pos = [way[0]![0], 0, way[0]![1]]; for (const r of [a, b]) { r.path = []; r.pos = [way[0]![0] + 1, 0, way[0]![1]]; }
  expect(c.join('n33') && c.join('n193')).toBe(true); expect(c.join('n33')).toBe(false); let worst = 0, inWall = 0, n = 0, walked = 0;
  const go = (pts: readonly (readonly [number, number])[], sprint = false): void => { for (const [x, z] of pts) for (let k = 0; k < 900; k++) { const p = t.player.pos, dx = x - p[0], dz = z - p[2]; if (Math.hypot(dx, dz) < 0.5) break; const was = [p[0], p[2]]; t.step(1 / 30, { ...IDLE, z: 1, yaw: Math.atan2(-dx, -dz), sprint }); c.step(1 / 30); const q = t.player.pos; walked += Math.hypot(q[0] - was[0]!, q[2] - was[1]!); for (const m of c.mates) { n++; worst = Math.max(worst, Math.hypot(m.r.pos[0] - q[0], m.r.pos[2] - q[2])); const [u, w] = t.ground.push(m.r.pos[0], m.r.pos[2], m.r.pos[1], 1.5, 0.1); if (Math.hypot(u - m.r.pos[0], w - m.r.pos[2]) > 0.05) inWall++; } } };
  go(way.slice(1)); expect(walked).toBeGreaterThan(40); expect(worst, '離太遠').toBeLessThan(9); expect(inWall / n).toBeLessThan(0.01);
  c.halt('n33', true); const held = [...a.pos]; const back = [...way].reverse().slice(1, 9); go(back); expect(Math.hypot(a.pos[0] - held[0]!, a.pos[2] - held[2]!)).toBeLessThan(0.6); c.halt('n33', false);
  t.player.pos = [-60, city.map.land!(-60, -34), -34]; for (let k = 0; k < 30 * 9; k++) { t.step(1 / 30, { ...IDLE, z: 0.5, yaw: Math.PI / 2 }); c.step(1 / 30); } for (const m of c.mates) expect(Math.hypot(m.r.pos[0] - t.player.pos[0], m.r.pos[2] - t.player.pos[2])).toBeLessThan(9);
  c.shuns.set('n33', [{ x: t.player.pos[0], z: t.player.pos[2], r: 12 }]); c.said.length = 0; for (let k = 0; k < 60; k++) c.step(1 / 30); expect(c.said.filter((q) => q.id === 'n33' && q.k === 'refuse')).toHaveLength(1);
  c.leave('n33'); c.leave('n193'); expect(a.cast).toBeNull(); for (let k = 0; k < 200; k++) a.step(0.2); expect(a.path.length + (a.act === 'walk' ? 0 : 1)).toBeGreaterThan(0);
});
test('布告欄：同一天固定，隔天換幾張，別人接走的會消失，永遠留著幾張', () => {
  const ids = Array.from({ length: 50 }, (_, i) => `quest:x.${i}`); let changed = 0; const all = new Set<string>();
  for (let d = 1; d < 40; d++) {
    const a = posted(ids, d, 7), b = posted(ids, d, 17), c = posted(ids, d + 1, 7); expect(posted([...ids], d, 7)).toEqual(a); expect(a.length, `第 ${d} 天`).toBeGreaterThanOrEqual(4); expect(a.length).toBeLessThanOrEqual(12); expect(b.length).toBeGreaterThanOrEqual(3);
    const gone = torn(ids, d).map((q) => q.id); expect(a.filter((q) => !b.includes(q)).sort()).toEqual([...gone].sort()); for (const id of a) all.add(id);
    if (c.some((q) => !a.includes(q)) && a.some((q) => c.includes(q))) changed++;
  }
  expect(changed).toBeGreaterThan(30); expect(all.size).toBeGreaterThan(40); expect(posted(['quest:a'], 3, 12)).toEqual(['quest:a']); expect(posted([], 3, 12)).toEqual([]);
});
test('第一天：板子上有寫給你的那一張，禾鈴與芽豆會開口拜託；問板子不會繞圈', () => {
  const store = new Map<string, string>(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, q: string) => { store.set(k, q); } } });
  const clock = { day: 1, hour: 8, weather: 'clear' as const }, me: [number, number, number] = [-8, 0, 6.5], bag: { d?: Doings } = {}, notes: string[] = [], where = (k: string): [number, number, number] | null => (k.startsWith('thing:') || k.startsWith('nook:') ? null : [...me]);
  const port = new Counter({ clock: () => clock, at: () => me, where, posted: (r) => bag.d?.pinned().includes(r) ?? true }, shelves().book), purse = new Purse(port, () => '1');
  const offers: { label: string; go: () => void }[] = [], h: Stagehand = { purse, clock: () => clock, at: () => me, where, front: () => ({}) as never, ground: () => 0, job: () => '', note: (t) => { notes.push(t); }, page: () => {}, sheet: () => () => {}, open: () => false, speak: () => false, near: () => null, tap: (_a, _b, run) => run(), chime: () => {}, offer: (_i, label, go) => { offers.push({ label, go }); } };
  const d = (bag.d = new Doings(h)), first = 'quest:gate.first-line' as const; expect(d.pinned()[0]).toBe(first); expect(d.free()).toContain(first); expect(port.view().open.filter((q) => q.board).every((q) => d.pinned().includes(q.ref))).toBe(true);
  expect(d.send({ k: 'accept', ref: first })).toBe(true); expect(d.pinned()).not.toContain(first); expect(port.view().doing[0]?.ref).toBe(first); expect(notes.length).toBeGreaterThan(0);
  for (const [id, quest] of [['heling', 'gate.warm-seat'], ['yadou', 'gate.read-aloud']] as const) { const q = d.says(id, 0); expect(q?.text.length, id).toBeGreaterThan(0); q!.done!(); offers.at(-1)!.go(); expect(port.view().doing.map((o) => o.ref)).toContain(`quest:${quest}`); }
  expect(purse.coins).toBe(12); purse.earn(5, 'x:1'); purse.earn(5, 'x:1'); expect(purse.coins).toBe(17); purse.warm('n37', 2); expect(purse.bond.n37).toBe(2);
});
