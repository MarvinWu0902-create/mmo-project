import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { beyond, buildCity, DENS, field, Prowl, Town, WATER, wild, type GameEvent, type Mood } from '@hengmu/core';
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
  expect(k.mood).toBe('hunt'); expect(w.armed).toBe(true); w.sheath(); expect(t.held).toBe(false); t.player.mode = 'climb';
  for (let n = 0; n < 60 * 8; n++) w.step(1 / 60, null);
  expect(['leave', 'rest']).toContain(k.mood); expect(w.foes).toBe(0);
}, 60000);
test('站著不動會倒下，倒下後狼會離開', () => {
  const { t, w } = open(23), d = DENS[3]!, k = w.packs[3]!; put(t, d.x + 50, d.z); w.step(1 / 60, null); put(t, k.x + 5, k.z); let dead = false, ev: GameEvent[] = [];
  for (let n = 0; n < 60 * 90 && !dead; n++) { ev = w.step(1 / 60, w.armed ? still(w.arena, 1 / 60, ev) : null); dead = ev.some((e) => e.type === 'dead'); }
  expect(dead).toBe(true); for (let n = 0; n < 60 * 8; n++) w.step(1 / 60, null); expect(['leave', 'rest']).toContain(k.mood);
}, 60000);
