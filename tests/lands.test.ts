import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { beyond, biome, CARDS, GROVE, landAt, LANDS, meadowy, pickTree, plot, RING, WILDS, type Wilds } from '@hengmu/core';
import { FLORA, spotAt } from '../apps/client/src/town/flora.ts';
import { CUTS, ROCKS } from '../apps/client/src/town/landtrees.ts';

/** sRGB 換成 Lab，用來量兩個顏色看起來差多少。 */
const lab = (hex: string): [number, number, number] => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; }) as [number, number, number], f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const mean = (l: Wilds) => { const all = CARDS[l].ground.flat.flat().map(lab); return [0, 1, 2].map((i) => all.reduce((a, q) => a + q[i]!, 0) / all.length) as [number, number, number]; };
const field = (step: number): [number, number][] => { const out: [number, number][] = []; for (let x = -340; x < 545; x += step) for (let z = -485; z < 405; z += step) if (Math.hypot(x - RING.x, z - RING.z) < RING.r - 32 && beyond(x, z) > 3) out.push([x, z]); return out; };

test('八片地都在，新的兩片有名字，也有足夠大的範圍', () => {
  const n = new Map<string, number>(); for (const [x, z] of field(10)) n.set(landAt(x, z), (n.get(landAt(x, z)) ?? 0) + 1);
  for (const l of WILDS) { expect(n.get(l) ?? 0, l).toBeGreaterThan(50); expect(CARDS[l].name).toBe(LANDS[l]); expect(CARDS[l].id).toBe(l); }
  expect(landAt(56, -232)).toBe('curl'); expect(landAt(-133, 186)).toBe('honey'); expect(landAt(-70, -290)).toBe('ruin'); expect(landAt(130, -462)).toBe('pith');
  // 強弱是連續的：走一步不會突然換一片地
  for (const [x, z] of field(23)) { const a = biome(x, z), b = biome(x + 0.5, z); for (const k of ['ruin', 'pith', 'curl', 'honey', 'forest', 'high'] as const) expect(Math.abs(a[k] - b[k]), `${k} ${x},${z}`).toBeLessThan(0.16); }
});
test('地表顏色兩兩分得開', () => { for (const a of WILDS) for (const b of WILDS) if (a < b) { const p = mean(a), q = mean(b); expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), `${a} 與 ${b}`).toBeGreaterThan(12); } });
test('同一片地裡有三種小區塊，每種都占得到地方', () => {
  const n = new Map<string, number[]>(); for (const [x, z] of field(6)) { const l = landAt(x, z), c = n.get(l) ?? n.set(l, [0, 0, 0]).get(l)!; c[plot(x, z).i]!++; }
  for (const l of WILDS) { const c = n.get(l)!, all = c[0]! + c[1]! + c[2]!; for (const q of c) expect(q / all, `${l} ${c}`).toBeGreaterThan(0.12); expect(CARDS[l].ground.flat).toHaveLength(3); }
});
test('每片地至少四種只長在那裡的植物，身分證與畫面一一對得上', () => {
  expect(new Set(FLORA.map((f) => f.kind)).size).toBe(FLORA.length);
  for (const l of WILDS) { const mine = FLORA.filter((f) => f.land === l).map((f) => f.kind); expect(mine.sort()).toEqual([...CARDS[l].flora].sort()); expect(mine.length, l).toBeGreaterThan(3); }
  // 真的長得出來，也不會長到別人的地上
  const h = (k: number) => ((k * 0.37 + 0.013) % 1), n = new Map<string, number>();
  for (const [x, z] of field(9)) { const b = biome(x, z); for (const f of FLORA) { const w = f.land === 'meadow' ? meadowy(b) : b[f.land as keyof typeof b]; if (w < 0.35) continue; if (f.grow(x, z, (k) => (k === 3 ? (x * 7 + z * 3 + 9999) % 10 / 10 : h(k)), spotAt(x, z, b, Math.min(1, w * 1.4)))) n.set(f.kind, (n.get(f.kind) ?? 0) + 1); } }
  for (const f of FLORA) expect(n.get(f.kind) ?? 0, f.kind).toBeGreaterThan(0);
});
test('髓道山沒有草，高地與遺跡只有縫裡長', () => {
  expect(CARDS.pith.lawn[2]).toBe(0); expect(CARDS.pith.flora.some((k) => ['gold', 'seam', 'sedge', 'bellgrass', 'bow'].includes(k))).toBe(false);
  for (const l of ['high', 'ruin', 'curl', 'honey'] as const) expect(CARDS[l].lawn[2], l).toBeLessThan(0.2);
  // 草原的高草不會越過邊界
  const gold = FLORA.find((f) => f.kind === 'gold')!; for (const [x, z] of field(12)) { const b = biome(x, z); if (landAt(x, z) !== 'pith' || b.pith < 0.72) continue; expect(meadowy(b)).toBeLessThan(0.35); } expect(gold.land).toBe('meadow');
});
test('樹與石頭認得出是哪片地', () => {
  const own = (['walker', 'stilt', 'flag', 'husk', 'spur', 'scroll', 'candle'] as const), home = { walker: 'forest', stilt: 'marsh', flag: 'high', husk: 'ruin', spur: 'pith', scroll: 'curl', candle: 'honey' } as const;
  for (const k of own) { const list = GROVE.filter((t) => t.kind === k); expect(list.length, k).toBeGreaterThan(3); expect(CUTS[k], k).toBeDefined(); for (const t of list) expect(landAt(t.x, t.z), k).toBe(home[k]); }
  for (const l of WILDS) { expect(CARDS[l].trees.reduce((a, [, v]) => a + v, 0)).toBeCloseTo(1); expect(pickTree(CARDS[l], 0.9999)).toBe(CARDS[l].trees.at(-1)![0]); expect(ROCKS[CARDS[l].rock.form]).toBeDefined(); }
  // 旗松全部朝同一邊
  for (const t of GROVE.filter((q) => q.kind === 'flag')) expect(Math.abs(t.yaw + 25)).toBeLessThan(12);
});
test('每片地兩種以上的聲音，下雨換一組而不是全停，檔案都在', () => {
  const here = (n: string) => existsSync(new URL(`../apps/client/public/audio/${n}.mp3`, import.meta.url)), beds = new Set<string>();
  for (const l of WILDS) { const s = CARDS[l].sound; beds.add(s.bed); expect(here(s.bed), s.bed).toBe(true); expect(new Set(s.near.map((q) => q.name)).size, l).toBeGreaterThan(1); expect(new Set(s.rain.map((q) => q.name)).size, l).toBeGreaterThan(1); for (const when of ['day', 'night'] as const) expect(s.near.filter((q) => !q.when || q.when === when).length, `${l} ${when}`).toBeGreaterThan(1); for (const q of [...s.near, ...s.rain, ...(s.step ? [s.step] : [])]) expect(here(q.name), q.name).toBe(true); }
  expect(beds.size).toBe(WILDS.length);
});
