import { expect, test } from 'vitest';
import { SONG_SAY, TABOO } from '@hengmu/content';
import { beyond, CIRCLES, clearOf, DENS, GRAINS, GROVE, landAt, Songs, stand, STYLES, trail, WATER, WIND_GAP, wild, type Circle } from '@hengmu/core';

const play = (s: Songs, c: Circle, order: number[], gap = 1, hour = 23) => { let t = 0, r = ''; for (const d of order) { t += gap; r = s.strike(c, c.stones.findIndex((q) => q.deg === d), t, hour); } return r; };
test('六片地各有一圈，站在自己的地上，不擋路也不泡在水裡', () => {
  expect(CIRCLES.map((c) => c.land).sort()).toEqual(['forest', 'high', 'marsh', 'meadow', 'pith', 'ruin']); expect(new Set(CIRCLES.map((c) => c.twist)).size).toBe(6);
  for (const c of CIRCLES) { expect(landAt(c.x, c.z), c.land).toBe(c.land); expect(beyond(c.x, c.z)).toBeGreaterThan(10); expect(trail(c.x, c.z), c.land).toBeGreaterThan(c.r + 1); expect(clearOf(c.x, c.z), c.land).toBeGreaterThan(c.r + 12); expect(GROVE.every((t) => Math.hypot(t.x - c.x, t.z - c.z) > c.r + 1), c.land).toBe(true); expect(DENS.every((d) => Math.hypot(d.x - c.x, d.z - c.z) > 40), c.land).toBe(true); expect(GRAINS.every((g) => Math.hypot(g.at[0] - c.x, g.at[2] - c.z) > c.r + 3), c.land).toBe(true); for (const s of c.stones) { expect(wild(s.x, s.z), c.land).toBeGreaterThan(WATER - 0.2); expect(Math.abs(stand(s.x, s.z, 400) - s.y), c.land).toBeLessThan(0.2); } for (const d of c.order) expect(c.stones.some((s) => s.deg === d), `${c.land} ${d}`).toBe(true); expect(new Set(c.stones.map((s) => s.deg)).size).toBe(c.stones.length); }
  const up = CIRCLES.find((c) => c.twist === 'high')!, far = up.stones.find((s) => s.deg === up.order.at(-1))!; expect(far.y - wild(up.x, up.z)).toBeGreaterThan(4.5);
});
test('照順序敲才會解開，敲錯可以馬上重來', () => {
  for (const c of CIRCLES) { const s = new Songs(); expect(play(s, c, [c.order[0]!, c.order[0]!]), c.land).not.toBe('done'); expect(play(s, c, c.order), c.land).toBe('done'); expect(s.done.has(c.land)).toBe(true); expect(s.strike(c, 0, 99, 12)).toBe('free'); }
});
test('每圈的規則不同：水邊倒著敲、風裡不能慢、凝時才醒', () => {
  const by = (t: string) => CIRCLES.find((c) => c.twist === t)!, theme = (c: Circle) => STYLES[c.land].theme.map(([d]) => d);
  expect(play(new Songs(), by('mirror'), theme(by('mirror')))).not.toBe('done'); expect(play(new Songs(), by('wind'), by('wind').order, WIND_GAP + 1)).not.toBe('done'); expect(play(new Songs(), by('night'), by('night').order, 1, 12)).toBe('asleep');
  expect(by('mute').stones.filter((s) => s.mark).sort((a, b) => a.mark - b.mark).map((s) => s.deg)).toEqual(by('mute').order);
  for (const q of Object.values(SONG_SAY)) for (const line of [q.hear, q.hint, q.done]) for (const w of TABOO) expect(line).not.toContain(w);
});
