import { expect, test } from 'vitest';
import { degree, Score, STYLES, type Land, type Moment, type Note } from '@hengmu/core';

const mood = (land: Land, m: Partial<Moment> = {}): Moment => ({ land, night: 0, high: 0, speed: 0, glide: false, climb: false, ride: false, lit: 0, danger: false, rain: 0, ...m });
const listen = (land: Land, sec: number, m: Partial<Moment> = {}, seed = 3): { t: number; n: Note }[] => { const s = new Score(seed), out: { t: number; n: Note }[] = []; for (let i = 0; i < sec * 30; i++) for (const n of s.next(1 / 30, mood(land, m))) out.push({ t: i / 30 + n.at, n }); return out; };

test('每片地都在自己的音階上，大多數時間是安靜的', () => {
  for (const land of Object.keys(STYLES) as Land[]) {
    const all = listen(land, 600), s = STYLES[land].scale, tune = all.filter((q) => q.n.voice === STYLES[land].lead); expect(tune.length, land).toBeGreaterThan(50); expect(all.length / 600, land).toBeLessThan(1.1);
    for (const q of tune) expect(s, `${land} ${q.n.pitch}`).toContain(((q.n.pitch % 12) + 12) % 12);
    for (const q of all) { expect(Math.abs(q.n.pitch)).toBeLessThan(40); expect(q.n.gain).toBeLessThan(1); }
    const on = new Set(tune.map((q) => Math.floor(q.t / 2))); expect(on.size * 2, `${land} 太滿了`).toBeLessThan(430);
  }
});
test('每次聽都不一樣，但同一片地的動機認得出來', () => {
  const a = listen('meadow', 300, {}, 1).map((q) => q.n.pitch).join(), b = listen('meadow', 300, {}, 2).map((q) => q.n.pitch).join(); expect(a).not.toBe(b);
  const s = new Score(9), one = s.arrive('meadow').map((n) => n.pitch).slice(0, 5); expect(one).toEqual(STYLES.meadow.theme.map(([d]) => degree(STYLES.meadow.scale, d)));
  expect(new Set((Object.keys(STYLES) as Land[]).map((l) => STYLES[l].theme.join('|'))).size).toBe(9);
});
test('飛得越快音符越密；打鬥時安靜下來', () => {
  expect(listen('high', 30, { glide: true, speed: 16 }).length).toBeGreaterThan(listen('high', 30, { glide: true, speed: 6 }).length * 1.4); expect(listen('forest', 120, { danger: true })).toEqual([]);
});
