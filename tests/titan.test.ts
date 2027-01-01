import { expect, test } from 'vitest';
import { foot, toTitan, LENGTH, newTitan, fromTitan, roam, rover, SHAPES, stepTitan, titanField, titanTop, WATER, wild, away, type Steps } from '@hengmu/core';

test('馱山獸繞一整圈：腳踩在地上，不撞到巨根、樹與石頭，也不會太陡', () => {
  const t = newTitan(0); let worst = 9, tilt = 0, steps = 0; const solid = SHAPES.filter((s) => s.kind !== 'tower');
  for (let k = 0; t.s < LENGTH; k++) {
    stepTitan(t, 0.2, false); if (k % 10) continue; steps++;
    for (const [x, y, z] of [[0, 9, 0], [0, 9, 12], [0, 9, -12], [7, 5, 8], [-7, 5, 8], [7, 5, -8], [-7, 5, -8], [0, 15, 0], [0, 8, 20]] as const) { const p = fromTitan(t, [x, y, z]); for (const s of solid) if (Math.hypot(s.a[0] - p[0], s.a[2] - p[2]) < 30 || Math.hypot(s.b[0] - p[0], s.b[2] - p[2]) < 30) worst = Math.min(worst, away(s, ...p)); }
    const h = [[0, 12], [0, -12], [7, 0], [-7, 0]].map(([x, z]) => { const p = fromTitan(t, [x!, 0, z!]); return Math.max(WATER - 1.1, wild(p[0], p[2])) - t.y; }); tilt = Math.max(tilt, ...h.map(Math.abs));
  }
  expect(steps).toBeGreaterThan(100); expect(worst).toBeGreaterThan(0.5); expect(tilt).toBeLessThan(6.5);
  for (let k = 0; k < 6; k++) expect(Math.abs(foot(t, k).z)).toBeLessThan(13);
}, 60000);
test('從尾巴走得上牠的背，站著會被載著走', () => {
  const t = newTitan(120), w = { push: (x: number, z: number): [number, number] => [x, z], deck: () => -99, rain: 0, wind: 0, time: 0, say: () => {}, extra: (x: number, y: number, z: number) => titanField(t, x, y, z), top: (x: number, z: number, y: number) => titanTop(t, x, z, y) };
  for (let i = 0; i < 30; i++) stepTitan(t, 0.1, true);
  const a = fromTitan(t, [0, 0, -31.5]), p = rover([a[0], wild(a[0], a[2]), a[2]]), go = (i: Partial<Steps>) => roam(p, { x: 0, z: 0, yaw: t.yaw + Math.PI, pitch: 0, sprint: false, crouch: false, jump: false, ...i }, 1 / 60, w);
  for (let k = 0; k < 60 * 30 && toTitan(t, ...p.pos)[2] < 0; k++) { const q = toTitan(t, ...p.pos); go({ z: 1, x: Math.max(-1, Math.min(1, q[0])) * 0.5 }); }
  const q = toTitan(t, ...p.pos); expect(q[2]).toBeGreaterThan(-1); expect(q[1]).toBeGreaterThan(15); expect(p.ground).toBe(true);
}, 60000);
