import { expect, test } from 'vitest';
import { daily, type Clock, type V3 } from '@hengmu/core';
import { KEY, Local, revive } from '../apps/client/src/daily/local.ts';
import { WHY } from '../apps/client/src/daily/port.ts';
import { book, Bot } from './content/all.ts';

class Box { m = new Map<string, string>(); full = false; getItem(k: string): string | null { return this.m.get(k) ?? null; } setItem(k: string, v: string): void { if (this.full) throw new Error('滿了'); this.m.set(k, v); } }
/** 一個假的世界：時鐘可以撥，人可以放到任何地方。 */
function open(box = new Box()) { const w = { clock: { day: 1, hour: 9, weather: 'clear' } as Clock, at: [0, 0, 0] as V3 }, mk = (): Local => new Local({ clock: () => w.clock, at: () => w.at, where: (k) => Bot.place(k) }, box, 'me', book); const go = (r: daily.Ref): void => { const p = book.spot(r); w.at = p ? [p.at[0], 0, p.at[1]] : Bot.place(daily.bodyOf(book, r)); }; return { box, w, mk, go }; }

test('從頭走一遍：接委託→做完→買裝備→穿上→存檔→讀回', async () => {
  const { box, w, mk, go } = open(); box.setItem('hengmu-town-purse', JSON.stringify({ coins: 33, bag: { ration: 2, mane: 5, 沒聽過的東西: 1 }, bond: { heling: 2, n4: 1 }, met: { heling: 9 }, runs: 3 })); const before = box.getItem('hengmu-town-purse'), p = mk(), heard: daily.Fact[] = []; p.on((f) => heard.push(f));
  expect(p.view()).toMatchObject({ leaf: 33, bond: { 'person:heling': 2, 'person:n4': 1 } }); expect(Object.fromEntries(p.view().bag.map((q) => [q.item, q.n]))).toEqual({ 'thing:ration': 2, 'thing:mane': 5, 'thing:沒聽過的東西': 1 });
  const Q: daily.Ref = 'quest:gate.two-counts', must = async (q: daily.Wish): Promise<void> => { const r = await p.send(q); expect(r.ok, `${q.k} ${q.ref} ${r.ok ? '' : WHY[r.why]}`).toBe(true); };
  expect(p.view().open).toContainEqual({ ref: Q, board: 'place:town.board' }); go('place:town.board'); await must({ k: 'accept', ref: Q }); expect(p.view().doing[0]).toMatchObject({ ref: Q, hint: '阿榛說先到石碑旁邊，照簿子把名字對一遍。' });
  go('place:town.tablet'); await must({ k: 'beat', ref: Q }); w.clock = { ...w.clock, hour: 18 }; go('person:muchuan'); await must({ k: 'beat', ref: Q }); expect(p.view().doing[0]!.options.map((o) => o.id)).toEqual(['tell', 'hide']); go('person:azhen'); await must({ k: 'beat', ref: Q, pick: 'tell' }); expect(p.view()).toMatchObject({ leaf: 41, doing: [], done: [Q] });
  const G: daily.Ref = 'gear:wear.warm-wraps', S: daily.Ref = 'place:b73'; go(S); expect(p.shelf(S).find((q) => q.item === G)).toEqual({ item: G, price: 12, back: 6, left: null, no: null }); await must({ k: 'buy', ref: G, to: S }); await must({ k: 'equip', ref: G }); expect(p.view()).toMatchObject({ leaf: 29, worn: { hands: { gear: G, left: 160 } }, quirks: ['warm'] });
  expect(heard.map((f) => f.k)).toEqual(expect.arrayContaining(['on', 'beat', 'end', 'moves', 'wear', 'bond', 'echo'])); expect(box.getItem('hengmu-town-purse')).toBe(before);
  const again = mk(); expect(again.view()).toEqual(p.view()); expect(again.view().bag).toEqual(p.view().bag); expect(again.view().bag.find((q) => q.item === 'thing:ration')?.n).toBe(2); expect(daily.drift(revive(box.getItem(KEY))!.state.ledger)).toEqual({});
});
test('新來的人有 12 枚；開帳只有一次；掉在野外的錢袋也搬過來', () => { const a = open(); expect(a.mk().view().leaf).toBe(12); expect(a.mk().view().leaf).toBe(12); const b = open(); b.box.setItem('hengmu-town-purse', '{"coins":0,"bag":{"dew":3}}'); b.box.setItem('hengmu-town-now', '{"drop":{"at":[1,2,3],"coins":17}}'); const p = b.mk(); expect(p.view()).toMatchObject({ leaf: 0, held: 17 }); expect(p.tell({ id: 'pouch:1', k: 'back', ref: 'place:camp0' }).ok).toBe(true); expect(b.mk().view()).toMatchObject({ leaf: 17, held: 0 }); });
test('兩個分頁：花掉的錢不會回來', () => { const { mk, go } = open(), a = mk(), b = mk(); go('place:b2'); expect(a.now({ k: 'buy', ref: 'thing:rootpie', to: 'place:b2', n: 2 }).ok).toBe(true); expect(b.now({ k: 'buy', ref: 'thing:rootpie', to: 'place:b2' })).toMatchObject({ ok: false, why: 'no-leaf' }); expect(b.view().leaf).toBe(2); });
test('重新整理不能再撿一次同一顆凝露', () => { const { mk } = open(), dew = { id: 'dew:1:4', k: 'gain', ref: 'thing:dew', item: 'thing:dew' } as const; expect(mk().tell(dew).ok).toBe(true); const p = mk(); expect(p.tell(dew)).toMatchObject({ again: true }); expect(p.view().bag).toEqual([{ item: 'thing:dew', n: 1 }]); });
test('存檔壞掉：用備份；連備份都沒有就留一份原樣再重新開始。存不進去也照樣能玩', () => {
  const a = open(); a.go('place:b2'); a.mk().now({ k: 'buy', ref: 'thing:ration', to: 'place:b2' }); a.mk(); a.box.setItem(KEY, '{"v":1,"state":'); expect(a.mk().view().leaf).toBe(10); const b = open(); b.box.setItem(KEY, 'xx'); expect(b.mk().view().leaf).toBe(12); expect(b.box.getItem(`${KEY}-bad`)).toBe('xx');
  const c = open(); c.mk(); const s = JSON.parse(c.box.getItem(KEY)!) as { state: daily.Daily }; s.state.ledger.bal['bag:me']!.leaf = 9999; expect(revive(JSON.stringify(s))).toBeNull(); const d = open(); d.box.full = true; const p = d.mk(); d.go('place:b2'); expect(p.now({ k: 'buy', ref: 'thing:ration', to: 'place:b2' }).ok).toBe(true); expect(p.view().leaf).toBe(10);
});
test('沒有變化時 view 是同一個；每一種不成立的理由都有一句話', () => { const { mk, go } = open(), p = mk(), v = p.view(); expect(p.view()).toBe(v); go('place:b2'); p.now({ k: 'buy', ref: 'gear:blades.long-breath', to: 'place:b2' }); expect(p.view()).toBe(v); p.now({ k: 'buy', ref: 'thing:ration', to: 'place:b2' }); expect(p.view()).not.toBe(v); for (const n of daily.NOS) expect(WHY[n].length, n).toBeGreaterThan(3); });
