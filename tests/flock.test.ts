import { expect, test } from 'vitest';
import { apart, berths, covey, Coveys, landAt, Rng, type Covey } from '@hengmu/core';

const closest = (l: { x: number; z: number }[]) => { let d = 99; l.forEach((a, i) => l.forEach((b, j) => { if (j > i) d = Math.min(d, Math.hypot(a.x - b.x, a.z - b.z)); })); return d; };
test('獸群站開，走動與逃跑時身體都不重疊', () => {
  for (let seed = 1; seed < 40; seed++) {
    const r = new Rng(seed), n = r.int(4, 9), home = berths(n, 3.3, r), list = home.map(() => ({ x: 50, z: 0 })); expect(home.length).toBe(n); expect(closest(home.map(([x, z]) => ({ x, z })))).toBeGreaterThanOrEqual(3.3);
    for (const [x, z] of home) expect(Math.hypot(x, z)).toBeLessThan(12);
    // 從擠成一團開始散開，追著群的中心跑，中途不該再疊在一起
    for (let k = 0; k < 900; k++) { const cx = 50 + k * 0.15; list.forEach((b, i) => { const ex = cx + home[i]![0] - b.x, ez = home[i]![1] - b.z, e = Math.hypot(ex, ez); if (e > 1.2) { b.x += (ex / e) * Math.min(e, 11 / 60); b.z += (ez / e) * Math.min(e, 11 / 60); } }); apart(list, 2, 1 / 60); if (k > 240) expect(closest(list), `${seed} ${k}`).toBeGreaterThan(1.6); }
  }
});
/** 直直跑一段路，記下每一群飛起來時跑了多遠。 */
const run = (x: number, z: number, a: number, far: number, loud = 1.6, day = 1, hour = 8, rain = 0) => { const w = new Coveys(), out: { s: number; c: Covey }[] = []; for (let s = 0; s < far; s += 0.107) for (const c of w.step(1 / 60, x + Math.sin(a) * s, z + Math.cos(a) * s, loud, day, hour, rain)) out.push({ s, c }); return out; };
const roads = Array.from({ length: 24 }, (_, i): [number, number, number, number] => [[250, 60, 0.2, 260], [20, -130, -1.9, 280], [40, 150, -1.5, 300], [-120, 10, -1.3, 250]][i % 4]!.map((v, k) => v + (k === 2 ? (i - 12) * 0.04 : 0)) as [number, number, number, number]);
const all = (...rest: number[]) => roads.flatMap((q) => run(...q, ...(rest as [])));
test('驚鳥猜不到：間隔忽長忽短，每天每個時段都不同', () => {
  const gaps = roads.flatMap((q) => { const l = run(...q); return l.slice(1).map((v, i) => v.s - l[i]!.s); }), mean = gaps.reduce((a, b) => a + b, 0) / gaps.length, dev = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length);
  expect(gaps.length).toBeGreaterThan(30); expect(dev / mean).toBeGreaterThan(0.6); expect(mean).toBeGreaterThan(18); expect(mean).toBeLessThan(110);
  const at = (day: number, hour: number) => run(...roads[0]!, 1.6, day, hour).map((v) => v.s.toFixed(0)).join(); expect(new Set([at(1, 8), at(2, 8), at(3, 8), at(1, 17)]).size).toBeGreaterThan(2); expect(at(1, 8)).toBe(at(1, 8));
});
test('驚鳥看時段、天氣與你的腳步', () => {
  const dawn = all(1.6, 1, 7).length, noon = all(1.6, 1, 12).length, night = all(1.6, 1, 23).length, wet = all(1.6, 1, 7, 1).length, sneak = all(0.4, 1, 7).length;
  expect(dawn).toBeGreaterThan(noon); expect(noon).toBeGreaterThan(night * 3); expect(wet).toBeLessThan(dawn * 0.6); expect(sneak).toBeLessThan(dawn * 0.6);
});
test('八片地飛起來的鳥不一樣，數量也有多有少', () => {
  const seen = new Map<string, Set<string>>(), size = new Set<number>();
  for (let day = 1; day < 4; day++) for (let i = -14; i < 23; i++) for (let j = -21; j < 17; j++) { const c = covey(i, j, day, 7); if (!c) continue; const l = landAt(c.x, c.z); (seen.get(l) ?? seen.set(l, new Set()).get(l)!).add(c.kind); size.add(c.n); }
  expect([...seen.keys()].sort()).toEqual(['curl', 'forest', 'high', 'honey', 'marsh', 'meadow', 'pith', 'ruin']);
  for (const [l, k] of [['marsh', 'egret'], ['high', 'swift'], ['ruin', 'daw'], ['forest', 'dove'], ['meadow', 'finch']] as const) expect(seen.get(l)!.has(k), l).toBe(true); expect(size.size).toBeGreaterThan(9);
  // 剛飛走的草叢是空的
  const w = new Coveys(), [x, z, a] = roads[1]!; const pass = () => { let n = 0; for (let s = 0; s < 250; s += 0.107) n += w.step(1 / 60, x + Math.sin(a) * s, z + Math.cos(a) * s, 1.6, 1, 8).length; return n; }; expect(pass()).toBeGreaterThan(0); expect(pass()).toBe(0);
});
