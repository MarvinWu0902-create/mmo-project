import { expect, test } from 'vitest';
import { CRAFT_SAY, TABOO } from '@hengmu/content';
import { CRAFTS, Crafts, rank, roam, rover, STEPS, toward, wild, type Rover, type Steps } from '@hengmu/core';

const calm = { push: (x: number, z: number): [number, number] => [x, z], deck: () => -99, rain: 0, wind: 0, time: 0, say: () => {} };
const go = (p: Rover, sec: number, i: Partial<Steps>) => { for (let k = 0; k < sec * 60; k++) roam(p, { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false, ...i }, 1 / 60, calm); };
test('做得越多階數越高，升階只通知一次，文字都有', () => {
  for (const c of CRAFTS) { const k = new Crafts(); let ups = 0; for (let i = 0; i < 4000; i++) { const u = k.add(c, 1); if (u) { ups++; expect(u).toBe(ups); } } expect(ups).toBe(3); expect(toward(c, STEPS[c][0] - 0.001)).toBeGreaterThan(0.9); expect(rank(c, 0)).toBe(0); const s = CRAFT_SAY[c]!; expect(s.gain.length).toBe(3); for (const t of [s.name, s.how, ...s.gain]) for (const w of TABOO) expect(t).not.toContain(w); }
});
test('翔的第二階可以聚風往上躍，每次滑翔有次數限制，落地後恢復', () => {
  const at = (f: number): Rover => { const p = rover([290, wild(290, 60) + 60, 60]); p.mode = 'glide'; p.ground = false; p.feather = f; return p; };
  const a = at(1), b = at(2), c = at(3); for (const p of [a, b, c]) { go(p, 0.5, {}); go(p, 1 / 60, { gust: true }); }
  expect(a.vel[1]).toBeLessThan(0); expect(b.vel[1]).toBeGreaterThan(8); expect(b.puffs).toBe(1); go(b, 1, {}); go(b, 1 / 60, { gust: true }); expect(b.puffs).toBe(1); go(c, 1, {}); go(c, 1 / 60, { gust: true }); expect(c.puffs).toBe(2);
  go(b, 1 / 60, { crouch: true }); go(b, 12, {}); expect(b.ground).toBe(true); expect(b.puffs).toBe(0);
});
test('練過翔的人飛得更久', () => {
  const last = (f: number): number => { const p = rover([290, 900, 60]); p.mode = 'glide'; p.ground = false; p.feather = f; let t = 0; while (p.mode === 'glide' && !p.worn && t < 120) { go(p, 0.1, {}); t += 0.1; } return t; }; expect(last(1)).toBeGreaterThan(last(0) * 1.15);
});
