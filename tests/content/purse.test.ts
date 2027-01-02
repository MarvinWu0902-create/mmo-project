import { expect, test } from 'vitest';
import { daily, Rng } from '@hengmu/core';
import { book, Bot, paths, threads } from './all.ts';

const price = new Map<string, number>();
/** 花錢弄到一個要多少銅葉；撿來的沒有成本，不算在「買齊再賣」裡。 */
const cost = (i: daily.Item, deep = 0): number => { const w = daily.wareOf(book, i); if (!w) return Infinity; const old = price.get(i); if (old !== undefined) return old; let best = w.sold?.length ? w.price : Infinity; if (deep < 5) for (const r of book.all('recipe')) if (r.out[0] === i) best = Math.min(best, r.in.reduce((a, [x, n]) => a + cost(x, deep + 1) * n, 0) / r.out[1]); if (deep === 0) price.set(i, best); return best; };
const back = (i: daily.Item): number => { const w = daily.wareOf(book, i); return w ? daily.backOf(w) : 0; };
test('買齊材料、做出來、換出去，再賣掉，都不會賺錢', () => {
  const bad: string[] = []; for (const r of book.all('recipe')) for (const v of [r, ...(r.flaw ? [r.flaw] : [])]) { const c = v.in.reduce((a, [x, n]) => a + cost(x) * n, 0), g = back(v.out[0]) * v.out[1]; if (c < g) bad.push(`recipe:${r.id}：花 ${c} 做出來賣 ${g}`); }
  for (const t of book.all('thing')) { const me: daily.Item = `thing:${t.id}`; if (back(me) > cost(me)) bad.push(`${me}：買 ${cost(me)} 賣 ${back(me)}`); for (const u of t.uses) if (u.k === 'swap' && cost(me) < back(u.for)) bad.push(`${me}：拿去換 ${u.for} 再賣，會賺`); } for (const i of [...book.all('thing'), ...book.all('gear')]) expect(Number.isSafeInteger(i.price) && i.price >= 0, i.id).toBe(true); expect(bad).toEqual([]);
});
/** 五種過法：想到什麼做什麼、一直買賣、只做手藝、只做委託、只逛不買。 */
const WAYS: Record<string, (b: Bot, r: Rng) => void> = {
  東摸西摸: (b, r) => { const g = r.pick([...book.all('thing'), ...book.all('gear')]), i = (book.has(`thing:${g.id}`) ? `thing:${g.id}` : `gear:${g.id}`) as daily.Item; const w = daily.wareOf(book, i)!, l = [...(w.sold ?? []), ...(w.buys ?? [])], p = book.all('place').filter((q) => q.shop && (l.includes(q.shop) || l.includes(q.id))), to = (p.length ? `place:${r.pick(p).id}` : 'person:heling') as daily.Ref; if (r.next() < 0.3) b.say({ k: 'gain', ref: 'place:town.corner', item: 'leaf', n: 5 }); b.go(to); b.send({ k: r.pick(['buy', 'buy', 'sell', 'use', 'equip'] as const), ref: i, to }); b.go('person:heling'); b.send({ k: 'give', ref: i, to: 'person:heling' }); },
  倒買倒賣: (b, r) => { const p = r.pick(book.all('place').filter((q) => q.shop)); b.go(`place:${p.id}`); const w = daily.shelfOf(b.s, b.who, b.c, `place:${p.id}`); if (w.length) b.send({ k: 'buy', ref: r.pick(w).item, to: `place:${p.id}`, n: r.int(1, 4) }); const bag = daily.goods(b.s.ledger, 'bag:me'); if (bag.length) b.send({ k: 'sell', ref: r.pick(bag)[0], to: `place:${p.id}`, n: r.int(1, 3) }); },
  只做手藝: (b, r) => { const q = r.pick(book.all('recipe')); if (!q) return; try { b.study(`recipe:${q.id}`); for (const [x, n] of q.in) b.get(x, n); b.bench(q.at); b.send({ k: 'make', ref: `recipe:${q.id}` }); } catch { /* 今天做不成 */ } },
  只做委託: (b, r) => { const [ref, l] = r.pick(threads); try { b.play(ref, r.pick(paths(l)).picks); } catch { /* 已經在做或缺東西 */ } },
  只逛不買: (b, r) => { const n = r.pick(book.all('nook')); if (n) { b.go(`nook:${n.id}`); b.send({ k: 'pick', ref: `nook:${n.id}`, pick: String(r.int(0, 2)) }); } b.say({ k: r.pick(['down', 'back'] as const), ref: 'place:camp0' }); },
};
test.each(Object.keys(WAYS))('%s，過十天，帳本差額為 0', (way) => {
  const b = new Bot(11), r = new Rng(77); daily.opening(b.s, 'me', b.c, 300, {}); const rich: number[] = [];
  for (let d = 1; d <= 10; d++) { b.clock.day = Math.max(b.clock.day, d); b.clock.hour = 9; for (let k = 0; k < 24; k++) { WAYS[way]!(b, r); b.wait(20); b.tick(); } rich.push(daily.have(b.s.ledger, 'bag:me', 'leaf')); }
  expect(daily.drift(b.s.ledger)).toEqual({}); expect(daily.overdrawn(b.s.ledger)).toEqual([]); expect(b.s.ledger.no, '帳幾乎沒動，等於沒測').toBeGreaterThan(5); if (way === '倒買倒賣') expect(rich[9]).toBeLessThanOrEqual(300); console.info(`${way}：銅葉 ${rich.join(' ')}；流水 ${b.s.ledger.no} 筆`);
});
