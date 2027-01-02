import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { already, APART, arrange, buildCity, emptiness, GATES, Ground, hushed, landAt, NEAR, outdoors, outwards, QUIET, strides, townSlots, WILDS, wildSlots, type Template, type TownMap } from '@hengmu/core';
import { DEV } from './dev/nooks.ts';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')) as unknown;
const city = buildCity(json('street') as TownMap, json('city') as Record<string, Template>), ground = new Ground(city.map), t0 = performance.now(), opts = { ground, town: townSlots(city, ground), wild: wildSlots(city.outland.camps) }, t1 = performance.now(), laid = arrange(city, DEV, opts), t2 = performance.now();
const town = laid.filter((q) => !q.wild), wild = laid.filter((q) => q.wild);

test('城裡走到哪，身邊八公尺多半有動得了手的東西；最長空白不超過五十公尺', { timeout: 30000 }, () => {
  const was = emptiness(strides(), already(city), NEAR.town), now = emptiness(strides(), [...already(city), ...town], NEAR.town);
  console.log(`街道空白 ${(was.share * 100).toFixed(0)}% → ${(now.share * 100).toFixed(0)}%　最長 ${was.longest.toFixed(0)} → ${now.longest.toFixed(0)} 公尺　平均 ${was.mean.toFixed(2)} → ${now.mean.toFixed(2)} 件　城裡 ${town.length} 件（空位 ${opts.town.length}），野外 ${wild.length} 件（空位 ${opts.wild.length}），找空位 ${(t1 - t0).toFixed(0)}、擺 ${(t2 - t1).toFixed(0)} 毫秒`);
  expect(now.share).toBeLessThanOrEqual(0.45);
  // 兩百公尺內不重複，所以三十種補不滿一座城。第一輪的稿量（城裡約八十種）就要過關
  const more = Array.from({ length: 3 }, (_, k) => DEV.filter((n) => n.rare === 1).map((n) => ({ ...n, id: `${n.id}-${k}` }))).flat(), full = emptiness(strides(), [...already(city), ...arrange(city, more, opts).filter((q) => !q.wild)], NEAR.town);
  console.log(`第一輪稿量（${more.filter((n) => n.zone.includes('鐵砧區')).length} 種）：空白 ${(full.share * 100).toFixed(0)}%　最長 ${full.longest.toFixed(0)} 公尺`); expect(full.share).toBeLessThanOrEqual(0.3); expect(full.longest).toBeLessThanOrEqual(50);
});
test('三十種就能讓野外直走的空白少掉三成；安靜地還是空的', () => {
  const was = emptiness(outwards(GATES), outdoors(city), NEAR.wild), now = emptiness(outwards(GATES), [...outdoors(city), ...wild], NEAR.wild);
  console.log(`野外直走空白 ${(was.share * 100).toFixed(0)}% → ${(now.share * 100).toFixed(0)}%　最長 ${was.longest.toFixed(0)} → ${now.longest.toFixed(0)} 公尺`);
  expect(now.share).toBeLessThanOrEqual(0.5); /* 三十種的上限；45% 的門檻用真的內容量，在 nooks.test.ts */ expect(QUIET).toHaveLength(WILDS.length * 3);
  for (const l of WILDS) expect(QUIET.filter((q) => q.land === l && landAt(q.x, q.z) === l), l).toHaveLength(3); expect(wild.filter((q) => hushed(q.x, q.z))).toEqual([]);
});
test('同一種東西兩百公尺內只有一個，而且每一種都擺得出來', () => {
  for (const q of laid) for (const o of laid) if (q !== o && q.id === o.id) expect(Math.hypot(q.x - o.x, q.z - o.z), `${q.key} ${o.key}`).toBeGreaterThanOrEqual(APART.same);
  expect(DEV.filter((n) => !laid.some((q) => q.id === n.id)).map((n) => n.id)).toEqual([]);
});
test('同一份資料擺兩次完全一樣；資料變多，街上自己變密', { timeout: 30000 }, () => {
  const few = arrange(city, DEV.slice(0, 12), opts); expect(arrange(city, DEV.slice(0, 12), opts)).toEqual(few); expect(laid.length).toBeGreaterThan(few.length * 1.5);
});
