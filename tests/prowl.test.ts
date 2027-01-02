import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { beyond, buildCity, DENS, field, IDLE as STILL, Prowl, Town, WATER, wild, type GameEvent, type Mood } from '@hengmu/core';
import { masher, reader, still } from './bots.ts';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), city = buildCity(json('street'), json('city'));
const open = (hour = 11) => { const t = new Town(city.map, 1, city.rooms); t.setWeather('clear'); t.hour = hour; const w = new Prowl(t); return { t, w }; };
const IDLE = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false };
const put = (t: Town, a: number, b: number) => { let x = a, z = b; for (let i = 0; i < 24 && field(x, wild(x, z) + 0.95, z) < 0.6; i++) { x = a + Math.cos(i) * (1 + i * 0.2); z = b + Math.sin(i) * (1 + i * 0.2); } t.player.pos = [x, wild(x, z), z]; t.player.vel = [0, 0, 0]; t.player.mode = 'walk'; t.player.ground = true; t.step(1 / 60, IDLE); };

test('每個狼窩都站得下一群狼，牠們四處走動時不下水、不卡進石頭', () => {
  const { t, w } = open(21), bad: string[] = [];
  for (const d of DENS) {
    expect(beyond(d.x, d.z), d.id).toBeGreaterThan(20);
    put(t, d.x + 60, d.z); t.player.mode = 'glide'; const k = w.packs.find((q) => q.den === d)!, seen = new Set<Mood>(); let far = 0;
    for (let i = 0; i < 30 * 150; i++) { w.step(1 / 30, null); seen.add(k.mood); if (i % 30) continue; for (const b of k.wolves) { const [x, y, z] = b.pos; far = Math.max(far, Math.hypot(x - d.x, z - d.z)); if (y < WATER - 0.4) bad.push(`${d.id} 下水`); if (field(x, y + 0.8, z) < 0.2) bad.push(`${d.id} 卡在石頭裡`); } }
    expect(k.wolves.length, d.id).toBe(d.n); expect(seen.has('roam'), d.id).toBe(true); expect(far, d.id).toBeGreaterThan(6); expect(far, d.id).toBeLessThan(110);
  }
  expect([...new Set(bad)]).toEqual([]);
}, 60000);
test('狼先發現你、跟著你，才撲上來；看得懂預告的人打得贏', () => {
  let wins = 0, masherHurt = 0, readerHurt = 0;
  for (const [i, id] of ['fern', 'moss', 'ring', 'far'].entries()) for (const kind of [0, 1]) {
    const { t, w } = open(), d = DENS.find((q) => q.id === id)!, k = w.packs.find((q) => q.den === d)!, order: Mood[] = [];
    put(t, d.x + 50, d.z); w.step(1 / 60, null); put(t, k.x + 9, k.z + 2);
    const bot = kind ? reader(i + 3) : masher(); let ev: GameEvent[] = [];
    for (let n = 0; n < 60 * 120 && k.back === 0 && w.arena.player.hp > 0; n++) { w.arena.player.hp = Math.max(w.arena.player.hp, kind ? 0 : 1); ev = w.step(1 / 60, w.armed ? bot(w.arena, 1 / 60, ev) : null); if (order.at(-1) !== k.mood) order.push(k.mood); if (k.mood === 'leave') break; }
    expect(order.slice(0, 3).includes('watch'), id).toBe(true); expect(order.includes('hunt'), id).toBe(true);
    if (kind) { readerHurt += w.arena.score.taken; if (k.back || k.mood === 'leave') wins++; } else masherHurt += w.arena.score.taken;
  }
  console.log(wins, masherHurt, readerHurt);
  expect(wins).toBeGreaterThanOrEqual(3); expect(masherHurt).toBeGreaterThan(readerHurt);
}, 60000);
test('爬上高處或跑遠了，狼會放棄回家；回城後不會跟進來', () => {
  const { t, w } = open(), d = DENS[1]!, k = w.packs[1]!;
  put(t, d.x + 50, d.z); w.step(1 / 60, null); put(t, k.x + 5, k.z);
  for (let n = 0; n < 60 * 20 && k.mood !== 'hunt'; n++) w.step(1 / 60, null);
  expect(k.mood).toBe('hunt'); expect(w.armed).toBe(true); w.sheath(); expect(t.held).toBe(false); t.player.mode = 'climb'; t.player.pos[1] += 6;
  for (let n = 0; n < 60 * 8; n++) w.step(1 / 60, null);
  expect(['leave', 'rest']).toContain(k.mood); expect(w.foes).toBe(0);
}, 60000);
test('站著不動會倒下，倒下後狼會離開', () => {
  const { t, w } = open(23), d = DENS[3]!, k = w.packs[3]!; put(t, d.x + 50, d.z); w.step(1 / 60, null); put(t, k.x + 5, k.z); let dead = false, ev: GameEvent[] = [];
  for (let n = 0; n < 60 * 90 && !dead; n++) { ev = w.step(1 / 60, w.armed ? still(w.arena, 1 / 60, ev) : null); dead = ev.some((e) => e.type === 'dead'); }
  expect(dead).toBe(true); for (let n = 0; n < 60 * 8; n++) w.step(1 / 60, null); expect(['leave', 'rest']).toContain(k.mood);
}, 60000);

/** 走進狼窩，等牠們撲上來。 */
const brawl = (id: string, hour = 11) => { const { t, w } = open(hour), d = DENS.find((q) => q.id === id)!, k = w.packs.find((q) => q.den === d)!; put(t, d.x + 50, d.z); w.step(1 / 60, null); put(t, k.x + 6, k.z + 3); for (let n = 0; n < 60 * 30 && !w.armed; n++) w.step(1 / 60, null); return { t, w, k, d }; };
test('收劍不會讓狼停下來：牠們照樣動手，打中了會逼你拔劍，再拔劍也砍得到', () => {
  for (const id of ['moss', 'ring']) {
    const { t, w, k } = brawl(id), a = w.arena; for (let n = 0; n < 150; n++) w.step(1 / 60, STILL);
    w.sheath(); expect(w.armed).toBe(false); const from = k.wolves.map((q) => [...q.pos]), hp = a.player.hp; let moved = 0, forced = false;
    for (let n = 0; n < 60 * 12 && !forced; n++) { w.step(1 / 60, null); forced = w.armed; k.wolves.forEach((q, i) => { moved = Math.max(moved, Math.hypot(q.pos[0] - from[i]![0]!, q.pos[2] - from[i]![2]!)); }); }
    expect(moved, id).toBeGreaterThan(0.3); expect(forced, id).toBe(true); expect(a.player.hp, id).toBeLessThan(hp); expect(t.held).toBe(true);
    w.sheath(); w.draw(); const bot = masher(), hits = a.score.hits; let ev: GameEvent[] = []; for (let n = 0; n < 60 * 8; n++) { a.player.hp = 100; const i = bot(a, 1 / 60, ev), p = a.player.pos, q = [...a.wolves].sort((x, y) => Math.hypot(x.pos[0] - p[0], x.pos[2] - p[2]) - Math.hypot(y.pos[0] - p[0], y.pos[2] - p[2]))[0]; ev = w.step(1 / 60, q ? { ...i, pitch: Math.atan2(q.pos[1] - p[1] - 0.7, 1.7) } : i); } expect(a.score.hits, id).toBeGreaterThan(hits);
  }
}, 60000);
test('空手跑得掉：離開牠們的地盤就不追了', () => {
  const { t, w, k } = brawl('ring'); w.sheath(); const yaw = Math.atan2(-(t.player.pos[0] - k.den.x), -(t.player.pos[2] - k.den.z)); let forced = 0, n = 0;
  for (; n < 60 * 60 && k.mood === 'hunt' && !w.arena.over; n++) { w.sight = yaw + Math.PI; if (w.armed) { forced++; w.sheath(); } t.step(1 / 60, { ...IDLE, z: 1, yaw, sprint: true }); w.step(1 / 60, null); }
  expect(k.mood).toBe('leave'); expect(w.arena.over).toBe(false); expect(forced).toBeLessThan(4); expect(n / 60).toBeGreaterThan(3);
}, 60000);
test('退走的狼追得上、砍得到；倒下的不會因為你走開一趟就回來', () => {
  const { t, w, k, d } = brawl('moss'), a = w.arena, last = k.wolves[2]!; a.player.hp = 100; for (const q of k.wolves.slice(0, 2)) q.hp = 1;
  const bot = masher(); let ev: GameEvent[] = []; for (let n = 0; n < 60 * 60 && k.gone < 2; n++) { a.player.hp = 100; if (last.alive) last.hp = last.max; ev = w.step(1 / 60, bot(a, 1 / 60, ev)); }
  expect(k.gone).toBe(2); w.said.length = 0; last.hp = 10; last.scared = true; last.to('circle'); for (let n = 0; n < 30 && k.mood === 'hunt'; n++) w.step(1 / 60, STILL); expect(k.mood).toBe('leave'); expect(w.said.find((s) => s.type === 'leave')!.pack!.loot).toBe(2);
  // 走開再回來：還是只剩一隻，而且還帶著傷
  const keep = w.memory; w.sheath(); put(t, d.x + 230, d.z); for (let n = 0; n < 60; n++) w.step(1 / 60, null); expect(k.wolves.length).toBe(0); put(t, d.x + 60, d.z); w.step(1 / 60, null); expect(k.wolves.length).toBe(1); expect(k.wolves[0]!.hp).toBeLessThan(k.wolves[0]!.max * 0.6);
  // 追上去擊倒，整群就散了
  put(t, k.x + 3, k.z); w.draw(); k.wolves[0]!.hp = 1; let done = false; const b2 = masher(); for (let n = 0; n < 60 * 40 && !done; n++) { const q = k.wolves[0]; a.quarry = q ? [q] : []; ev = w.step(1 / 60, b2({ ...a, player: a.player, wolves: q ? [q] : [] } as never, 1 / 60, ev)); done = w.said.some((s) => s.type === 'cleared'); } expect(done).toBe(true); expect(k.back).toBe(t.day + 2);
  // 存檔讀得回來
  const z = open(), m = z.w.packs.find((q) => q.den.id === 'moss')!; z.w.memory = keep; expect(m.gone).toBe(2); put(z.t, d.x + 60, d.z); z.w.step(1 / 60, null); expect(m.wolves.length).toBe(1); z.t.day = m.mend; m.wolves = []; z.w.step(1 / 60, null); expect(m.wolves.length).toBe(3);
}, 60000);
test('從高處摔下來會掉血，但不會因此倒下', () => { const { t, w } = open(); put(t, 300, -44); t.player.harm = 30; w.step(1 / 60, null); expect(w.arena.player.hp).toBe(70); expect(w.said.some((s) => s.type === 'bruise')).toBe(true); w.arena.player.hp = 15; t.player.harm = 36; w.step(1 / 60, null); expect(w.arena.player.hp).toBe(12); });
