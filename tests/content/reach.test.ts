import { expect, test } from 'vitest';
import { type daily, beyond, CROSSINGS, decks, GATES, PLACES, RING, WATER, wild } from '@hengmu/core';
import { book, Bot, items, paths, threads } from './all.ts';

test('機器人照規則走完每一條線的每一種走法', () => {
  const bad: string[] = []; for (const [ref, l] of threads) for (const p of paths(l)) { const b = new Bot(3); try { const walked = b.play(ref, p.picks); if (walked.join() !== p.beats.map((q) => q.id).join()) bad.push(`${ref}［${p.picks.join()}］走成 ${walked.join('>')}`); } catch (e) { bad.push(`${ref}［${p.picks.join()}］${(e as Error).message}`); } } expect(bad).toEqual([]);
}, 90000);
/** 從四個城門往外，只走不爬走得到的範圍，每格 4 公尺。 */
const STEP = 4, key = (i: number, j: number): number => (i + 300) * 1000 + j + 300;
function onFoot(): Set<number> {
  const ok = new Set<number>(), q: [number, number][] = GATES.map((g) => [Math.round((g.x + g.out[0] * 8) / STEP), Math.round((g.z + g.out[1] * 8) / STEP)]), planks = CROSSINGS.flatMap(decks), h = (x: number, z: number): number => { const d = planks.find((p) => Math.hypot(p.x - x, p.z - z) < p.long + 3); return d ? Math.max(d.y, wild(x, z)) : wild(x, z); }; for (const [i, j] of q) ok.add(key(i, j));
  while (q.length) { const [i, j] = q.pop()!, y = h(i * STEP, j * STEP); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const x = (i + a) * STEP, z = (j + b) * STEP, k = key(i + a, j + b); if (ok.has(k) || Math.hypot(x - RING.x, z - RING.z) > RING.r || beyond(x, z) <= 0) continue; const w = h(x, z); if (Math.abs(w - y) > STEP || w < WATER - 0.9) continue; ok.add(k); q.push([i + a, j + b]); } }
  return ok;
}
test('新地名走得到，也不擠在舊地名旁邊', () => {
  const mine = items.filter((i) => i.kind === 'place').map((i) => i.e as daily.Place); if (!mine.length) return; const foot = onFoot(), bad: string[] = [];
  for (const p of mine) { if (p.kind === 'wild' || p.kind === 'camp') { let near = false; const n = Math.ceil(p.r / STEP); for (let a = -n; a <= n && !near; a++) for (let b = -n; b <= n && !near; b++) near = foot.has(key(Math.round(p.x / STEP) + a, Math.round(p.z / STEP) + b)); if (!near && p.y === undefined) bad.push(`${p.id} ${p.name} 走不到（${p.x}, ${p.z}）；真的要爬或滑翔才到，就寫 y`); } for (const o of [...PLACES, ...mine]) if (o.id !== p.id && Math.hypot(o.x - p.x, o.z - p.z) < 25) bad.push(`${p.id} ${p.name} 離 ${o.name} 不到 25 公尺`); }
  expect(bad).toEqual([]);
}, 60000);
test('要找的人那時候醒著：交談不會只排在凝最深的時候', () => {
  const late = new Set(['heling', 'muchuan', 'azhen']), bad: string[] = []; for (const [ref, l] of threads) for (const b of l.beats) { const at = b.at ?? (b.do === 'talk' ? l.who : undefined), h = b.when?.hour; if (!h || typeof at !== 'string' || !at.startsWith('person:')) continue; const p = book.get(at as `person:${string}`), body = p?.body ?? at.slice(7); if (!late.has(body) && p?.job !== 'guard' && p?.job !== 'lampkeeper' && (h[0] >= 23 || h[0] < 4) && h[1] <= 5) bad.push(`${ref} ${b.id}：${p?.name ?? body} 那時候在睡`); } expect(bad).toEqual([]);
});
