import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { BASE, PACKS } from '@hengmu/content';
import { already, arrange, buildCity, daily, emptiness, GATES, Ground, hushed, mail, NEAR, outdoors, outwards, populate, Rng, sprout, strides, townSlots, wildSlots, type Template, type TownMap, type V3 } from '@hengmu/core';
import { sing } from '../apps/client/src/town/streetlife.ts';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')) as unknown;
const city = buildCity(json('street') as TownMap, json('city') as Record<string, Template>); populate(city, 495); const ground = new Ground(city.map), book = daily.makeBook([BASE, ...Object.values(PACKS)]), nooks = book.all('nook');
const near = (n: daily.Nook) => n.links.flatMap((r) => { const p = r.startsWith('place:') ? book.spot(r) : null; return p && p.at[0] < 1200 ? [{ x: p.at[0], z: p.at[1] }] : []; });
const slots = { town: townSlots(city, ground), wild: wildSlots(city.outland.camps) }, t0 = performance.now(), laid = arrange(city, nooks, { ground, ...slots, near }), ms = performance.now() - t0;

test('真的內容：每一件都有家，說好在哪裡的就在那附近', () => {
  const lost = nooks.filter((n) => !laid.some((q) => q.id === n.id)).map((n) => `${n.id} ${n.fits.join()} ${n.zone.join()}`); expect(lost).toEqual([]);
  const gap = (n: daily.Nook) => Math.min(...laid.filter((q) => q.id === n.id).flatMap((q) => near(n).map((p) => Math.hypot(p.x - q.x, p.z - q.z)))), tied = nooks.filter((n) => near(n).length), far = tied.map((n) => [gap(n), n.id] as const).sort((a, b) => b[0] - a[0]);
  console.log(`小角落 ${nooks.length} 種擺出 ${laid.length} 件，${ms.toFixed(0)} 毫秒；有寫地點的 ${tied.length} 種，離那裡最遠：${far.slice(0, 6).map(([d, id]) => `${id} ${d.toFixed(0)}`).join('、')}`);
  expect(far.filter(([d]) => d <= 30).length / far.length).toBeGreaterThan(0.8);   // 其餘是「提到別的地方」，本來就不在那裡 expect(laid.find((q) => q.id === 'river.depth-line')?.zone).toBe('河岸區');
});
test('真的內容：街上與野外的密度達標，安靜地仍然是空的', () => {
  const a = emptiness(strides(), already(city), NEAR.town), b = emptiness(strides(), [...already(city), ...laid.filter((q) => !q.wild)], NEAR.town), c = emptiness(outwards(GATES), outdoors(city), NEAR.wild), d = emptiness(outwards(GATES), [...outdoors(city), ...laid.filter((q) => q.wild)], NEAR.wild);
  console.log(`街道空白 ${(a.share * 100).toFixed(0)}% → ${(b.share * 100).toFixed(0)}%，最長 ${a.longest.toFixed(0)} → ${b.longest.toFixed(0)} 公尺；野外直走空白 ${(c.share * 100).toFixed(0)}% → ${(d.share * 100).toFixed(0)}%`);
  expect(b.share).toBeLessThanOrEqual(0.3); expect(b.longest).toBeLessThanOrEqual(50); expect(d.share).toBeLessThanOrEqual(0.45); expect(laid.filter((q) => q.wild && hushed(q.x, q.z))).toEqual([]);
});
test('書信放在它的地方，走到那裡就讀得到；可採的東西長得出來', () => {
  const letters = book.all('letter').filter((l) => l.at.startsWith('place:')), sheets = mail(city, letters, (r) => book.spot(r), [...slots.town, ...slots.wild], ground, laid), want = letters.filter((l) => book.spot(l.at)!.at[0] < 1200);
  expect(want.filter((l) => !sheets.some((q) => q.key === `letter:${l.id}`)).map((l) => l.id)).toEqual([]);
  for (const q of sheets) { const p = book.spot(letters.find((l) => `letter:${l.id}` === q.key)!.at)!; expect(Math.hypot(p.at[0] - q.x, p.at[1] - q.z), q.key).toBeLessThan(p.r); }
  const grown = sprout(city, book.all('thing'), [...slots.town, ...slots.wild], laid), kinds = book.all('thing').filter((t) => t.grow); console.log(`書信 ${sheets.length}，可採 ${kinds.length} 種 ${grown.length} 株`); expect(kinds.filter((t) => !grown.some((q) => q.ref === `thing:${t.id}`)).map((t) => `${t.id} ${t.grow!.zone.join()} ${t.grow!.fits.join()}`)).toEqual([]);
});
test('稱號：條件成立才叫得出來，不成立了會收回；同一個人的交情只有一份', () => {
  const at: V3 = [0, 0, 0], s = daily.newDaily(), c: daily.Ctx = { book, clock: { day: 1, hour: 9, weather: 'clear' }, at, rng: new Rng(1), where: () => at }, rich = book.all('title').find((t) => t.need?.some((n) => 'leaf' in n) && t.lost?.length)!, ref = `title:${rich.id}` as const; let n = 0;
  const tell = (w: Omit<daily.Witness, 'who' | 'id'>) => daily.witness(s, { ...w, who: 'me', id: `t${n++}` }, c);
  expect(tell({ k: 'called', ref })).toMatchObject({ ok: false, why: 'not-yet' }); tell({ k: 'gain', ref: 'place:inn', item: 'leaf', n: 50 }); const got = tell({ k: 'called', ref }); expect(got.ok && got.facts.some((f) => f.k === 'title' && f.on)).toBe(true); expect(daily.selfOf(s, 'me').titles).toEqual([ref]); expect(tell({ k: 'called', ref }).ok).toBe(false);
  tell({ k: 'spend', ref: 'place:inn', item: 'leaf', n: 30 }); expect(tell({ k: 'called', ref }).ok).toBe(true); expect(daily.selfOf(s, 'me').titles).toEqual([]);
  const f = book.all('fellow').find((q) => q.body)!; tell({ k: 'bond', ref: `fellow:${f.id}`, n: 2 }); tell({ k: 'bond', ref: `person:${f.body}`, n: 1 }); expect(daily.selfOf(s, 'me').bond).toEqual({ [`person:${f.body}`]: 3 });
});
test('每一段樂句都哼得出來', () => { for (const t of book.all('tune')) { const n = sing(t.notes); expect(n.length, t.id).toBeGreaterThan(5); expect(n.every((q) => Number.isFinite(q.pitch)), t.id).toBe(true); } });
