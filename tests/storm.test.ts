import { expect, test } from 'vitest';
import { beyond, dewAt, RING, STORM, stormAt, wetAt } from '@hengmu/core';

test('樹脂雲每天走不同的路，從外面來、往外面去，不會瞬間移動', () => {
  const mid = new Set<string>();
  for (let day = 1; day < 20; day++) { let last = stormAt(day, STORM.from); expect(stormAt(day, 8).power).toBe(0); for (let h = STORM.from; h <= STORM.to; h += 0.02) { const s = stormAt(day, h); expect(Math.hypot(s.x - last.x, s.z - last.z)).toBeLessThan(6); expect(s.power).toBeLessThanOrEqual(1); last = s; } const m = stormAt(day, 16); expect(m.power).toBe(1); expect(Math.hypot(m.x - RING.x, m.z - RING.z)).toBeLessThan(RING.r); expect(wetAt(m, m.x, m.z)).toBe(1); expect(wetAt(m, m.x + STORM.r + 1, m.z)).toBe(0); mid.add(`${Math.round(m.x / 30)},${Math.round(m.z / 30)}`); }
  expect(mid.size).toBeGreaterThan(12);
});
test('凝露只出現在雲走過的地方，而且都在走得到的草地上', () => {
  let total = 0; for (let day = 1; day < 16; day++) { expect(dewAt(day, 12)).toEqual([]); const half = dewAt(day, 16), all = dewAt(day, 20); expect(half.length).toBeLessThanOrEqual(all.length); total += all.length; expect(new Set(all.map((d) => d.id)).size).toBe(all.length); for (const d of all) expect(beyond(d.x, d.z)).toBeGreaterThan(7); }
  expect(total / 15).toBeGreaterThan(8);
});
