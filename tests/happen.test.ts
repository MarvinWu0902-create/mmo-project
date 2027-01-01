import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { LETTERS, ROAD, TABOO } from '@hengmu/content';
import { AFFAIRS, buildCity, field, Happen, IDLE, populate, Prowl, Town, TRAILS, WATER, wild, type Affair } from '@hengmu/core';
import { reader } from './bots.ts';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), city = buildCity(json('street'), json('city')), people = populate(city, 495), job = new Map(people.map((p) => [p.id, p.job as string]));
const rest = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false };
const open = () => { const t = new Town(city.map, 5, city.rooms, people); t.hour = 11; t.setWeather('clear'); t.havens = city.outland.camps; const w = new Prowl(t), h = new Happen(t, w, (id) => job.get(id) ?? ''); return { t, w, h }; };
const put = (t: Town, x: number, z: number) => { t.player.pos = [x, wild(x, z), z]; t.player.vel = [0, 0, 0]; t.player.mode = 'walk'; t.player.ground = true; };
const { t, w, h } = open();

test.each(AFFAIRS)('%s：在小路附近找得到地方，插手就有結果，收場後人會回去過日子', (kind: Affair) => {
  let good = 0; const from = TRAILS.flat().filter(([x, z]) => Math.hypot(x - 100, z + 40) > 190);
  for (const [x, z] of from.filter((_, i) => i % 5 === AFFAIRS.indexOf(kind) % 5).slice(0, 4)) {
    w.arena.revive(100); w.sheath(); put(t, x, z); t.step(1 / 60, rest); if (!h.start(kind)) continue;
    const q = h.now!, who = q.who; expect(field(q.x, wild(q.x, q.z) + 0.9, q.z)).toBeGreaterThan(0.5); expect(wild(q.x, q.z)).toBeGreaterThan(WATER);
    const bot = reader(3); let ev: ReturnType<Prowl['step']> = [];
    const go = (sec: number, move: () => void, stop: () => boolean) => { for (let i = 0; i < sec * 60 && !stop(); i++) { move(); who?.step(1 / 60); ev = w.step(1 / 60, w.armed ? bot(w.arena, 1 / 60, ev) : null); w.arena.player.hp = Math.max(40, w.arena.player.hp); h.step(1 / 60); } }, over = () => ['won', 'missed', 'kept'].includes(q.stage);
    const walk = (a: number, b: number, v: number) => () => { if (w.armed) return; const p = t.player.pos, dx = a - p[0], dz = b - p[2], d = Math.hypot(dx, dz); if (d > 0.6) { const nx = p[0] + (dx / d) * v / 60, nz = p[2] + (dz / d) * v / 60; t.player.pos = [nx, wild(nx, nz), nz]; } };
    go(60, walk(q.x + 1.2, q.z, 6), () => Math.hypot(t.player.pos[0] - q.x, t.player.pos[2] - q.z) < 2 || over() || w.foes > 0 || kind === 'thief' && q.stage === 'busy');
    if (kind === 'stuck' || kind === 'calf') { for (let i = 0; i < 3; i++) h.help(); go(6, () => {}, over); }
    else if (kind === 'letter') h.help();
    else if (kind === 'thief') { go(75, () => walk(q.body!.x, q.body!.z, 6.3)(), () => q.stage !== 'busy'); if (q.stage === 'choice') h.settle(good % 2 === 1); }
    else if (kind === 'race') { h.help(); go(60, walk(...q.goal!, 6.3), over); }
    else if (kind === 'lost') { h.help(); go(150, () => { const p = t.player.pos, d = who ? Math.hypot(who.pos[0] - p[0], who.pos[2] - p[2]) : 0; if (d < 9) walk(...q.goal!, 3.4)(); }, over); }
    else go(100, () => {}, over);
    if (q.stage === 'won' || q.stage === 'kept') good++;
    if (kind === 'calf') expect(h.trust).toBe(t.day + 1);
    h.close(); if (who) { expect(who.cast).toBeNull(); for (let i = 0; i < 600; i++) who.step(1 / 30); expect(Number.isFinite(who.pos[0])).toBe(true); }
  }
  expect(good).toBeGreaterThanOrEqual(2);
});
test('走在路上自己就會遇到事，不是每一步都有', () => {
  const q = open(), seen: string[] = []; let was: unknown = null; put(q.t, 260, 20);
  for (let i = 0; i < 20 * 60 * 30; i++) { const a = i / 30 / 40; const x = 330 + Math.sin(a) * 60, z = 40 + Math.cos(a) * 60; q.t.player.pos = [x, Math.max(wild(x, z), WATER), z]; q.w.sight = a + 1.57; q.w.calm = 99; q.h.step(1 / 30); if (q.h.now && q.h.now !== was) { was = q.h.now; seen.push(q.h.now.kind); } }
  expect(seen.length).toBeGreaterThan(4); expect(seen.length).toBeLessThan(26); expect(new Set(seen).size).toBeGreaterThan(3);
});
test('路上的文字不用現代詞，也不會太長', () => {
  const all = [...LETTERS.flat(), ...Object.values(ROAD).flatMap((r) => [r.name, ...r.call, ...r.ask, r.label, ...(r.step ?? []), ...r.won, ...(r.kept ?? []), ...r.missed, ...(r.word ?? [])])];
  for (const s of all) { expect(s.length, s).toBeLessThanOrEqual(80); for (const q of TABOO) expect(s).not.toContain(q); }
  expect(Object.keys(ROAD).sort()).toEqual([...AFFAIRS].sort()); void IDLE;
});
