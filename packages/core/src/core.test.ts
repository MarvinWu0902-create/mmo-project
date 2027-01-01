import { expect, test } from 'vitest';
import { FixedClock, Rng } from './index.ts';

test('不同畫面率得到相同的規則步數', () => {
  const run = (fps: number) => {
    const c = new FixedClock(60);
    for (let i = 0; i < fps * 2; i++) c.advance(1 / fps, () => {});
    return c.tick;
  };
  for (const fps of [30, 60, 120]) expect(Math.abs(run(fps) - 120)).toBeLessThanOrEqual(1);
});

test('長時間卡頓不會一次補跑太多步', () => {
  expect(new FixedClock(60, 5).advance(10, () => {})).toBe(5);
});

test('相同種子得到相同亂數，且落在範圍內', () => {
  const a = new Rng(7), b = new Rng(7);
  for (let i = 0; i < 1000; i++) {
    const v = a.range(-2, 3);
    expect(v).toBe(b.range(-2, 3));
    expect(v).toBeGreaterThanOrEqual(-2);
    expect(v).toBeLessThan(3);
  }
});
