import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { DEEDS, HAIL, PAGES, TABOO, TALK } from '@hengmu/content';
import { DAY, LIVES, Town, type Stroll, type TownMap } from '@hengmu/core';

const map = JSON.parse(readFileSync(new URL('../apps/client/public/assets/street.json', import.meta.url), 'utf8')) as TownMap;
const IDLE: Stroll = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false };
/** 依序走過各點，回傳是否都到得了。 */
function tour(t: Town, points: [number, number][], limit = 14): string {
  for (const [x, z] of points) {
    let s = 0;
    while (Math.hypot(t.player.pos[0] - x, t.player.pos[2] - z) > 0.25) {
      t.step(1 / 60, { ...IDLE, z: 1, yaw: Math.atan2(-(x - t.player.pos[0]), -(z - t.player.pos[2])) });
      if ((s += 1 / 60) > limit) return `卡在 ${t.player.pos.map((v) => v.toFixed(2)).join(', ')}，要去 ${x}, ${z}`;
    }
  }
  return '';
}

test('居民路線沒有穿過家具或牆', () => {
  const t = new Town(map), bad: string[] = [];
  for (const [a, b] of map.edges) {
    const y = ['bar', 'barEnd', 'barOut', 'hall', 't1', 't2', 'doorIn'].includes(a) ? 0.34 : 0;
    if (!t.ground.clear(map.nodes[a]!, map.nodes[b]!, y, 0.2)) bad.push(`${a} 到 ${b}`);
  }
  expect(bad).toEqual([]);
});

test('推門走進酒館、上樓，進到客房', () => {
  const t = new Town(map);
  t.residents.length = 0;
  expect(tour(t, [[0.6, 6], [0.6, 2.6], [0.45, 0.5], [3.0, 0.7], [3.2, 1.75], [4.38, 1.75], [4.38, -3.0], [3.3, -3.0], [3.1, -1.0], [1.6, -1.0], [-1.5, -0.5]])).toBe('');
  expect(t.player.pos[1]).toBeCloseTo(3.54, 1);
  expect(t.indoors).toBe(true);
  expect(t.doors.every((d) => d.open)).toBe(true);
});

test('亂走一小時不會掉出街角或卡進牆裡', () => {
  const t = new Town(map, 5);
  let yaw = 0, free = 0;
  for (let i = 0; i < 60 * 60 * 20; i++) {
    if (i % 90 === 0) yaw = t.rng.range(0, 6.3);
    t.step(1 / 60, { ...IDLE, z: 1, sprint: i % 700 < 300, jump: i % 211 === 0, yaw });
    const p = t.player.pos, b = map.bounds;
    if (p[0] < b.x0 || p[0] > b.x1 || p[2] < b.z0 || p[2] > b.z1 || p[1] < -0.01 || p[1] > 8 || p.some(Number.isNaN)) throw new Error(`跑到 ${p.join(', ')}`);
    const [x, z] = t.ground.push(p[0], p[2], p[1], 1.5, 0.2);
    if (Math.hypot(x - p[0], z - p[2]) < 0.02) free++;
  }
  expect(free / (60 * 60 * 20)).toBeGreaterThan(0.995);
});

test('居民一整天都有事做，也不會卡住', () => {
  const t = new Town(map, 3);
  t.player.pos = [-12, 0, -4];
  const acts = new Map(Object.keys(LIVES).map((k) => [k, new Set<string>()]));
  const walk = new Map<string, number>();
  for (let i = 0; i < 60 * 60 * DAY.real; i++) {
    t.step(1 / 60, IDLE);
    for (const r of t.residents) {
      acts.get(r.id)!.add(r.act);
      walk.set(r.id, r.act === 'walk' ? (walk.get(r.id) ?? 0) + 1 / 60 : 0);
      if (walk.get(r.id)! > 60) throw new Error(`${r.id} 走了一分鐘還沒到 ${r.task.at}，停在 ${r.pos.join(', ')}`);
    }
  }
  for (const [id, a] of acts) expect(a.size, `${id}：${[...a].join('、')}`).toBeGreaterThanOrEqual(3);
});

test('擋住居民時，他會讓路或開口借過', () => {
  const t = new Town(map, 2);
  t.residents.splice(0, t.residents.length, t.residents.find((r) => r.id === 'azhen')!);
  const r = t.residents[0]!;
  t.step(1 / 60, IDLE);
  let least = 9, done = false;
  for (let i = 0; i < 60 * 90 && !done; i++) {
    if (r.act === 'walk' && r.path.length > 1 && i % 600 === 0) t.player.pos = [r.pos[0] + Math.sin(r.yaw) * 1.6, r.pos[1], r.pos[2] + Math.cos(r.yaw) * 1.6];
    t.step(1 / 60, IDLE);
    least = Math.min(least, Math.hypot(r.pos[0] - t.player.pos[0], r.pos[2] - t.player.pos[2]));
    done = r.task.at === 'plaza' && r.act === 'guard';
  }
  expect(least).toBeGreaterThan(0.3);
  expect(done).toBe(true);
});

test('坐下再站起來，不會卡在家具裡', () => {
  const t = new Town(map);
  t.residents.length = 0;
  t.seats.forEach((s, i) => {
    t.sit(i);
    expect(t.player.seat).toBe(i);
    t.step(1 / 60, { ...IDLE, z: 1 });
    expect(t.player.seat, s.id).toBe(null);
    const p = t.player.pos, [x, z] = t.ground.push(p[0], p[2], p[1], 1.5, 0.22);
    expect(Math.hypot(x - p[0], z - p[2]), `${s.id} ${s.pos.join(',')}`).toBeLessThan(0.1);
  });
});

test('居民台詞合乎世界設定，而且都說得出口', () => {
  const all = [...Object.values(TALK).flat().flatMap((t) => t.text), ...Object.values(HAIL).flat().map((t) => t.text), ...Object.values(PAGES).flat().flatMap((p) => p.text), ...Object.values(DEEDS).flatMap((d) => d.say ?? [])];
  for (const line of all) { expect(line.length, line).toBeLessThanOrEqual(80); for (const w of TABOO) expect(line).not.toContain(w); }
  for (const id of Object.keys(LIVES)) { expect(TALK[id]!.length).toBeGreaterThanOrEqual(5); expect(TALK[id]!.some((t) => !t.when)).toBe(true); }
  expect(Object.keys(DEEDS).length).toBeGreaterThanOrEqual(20);
});
