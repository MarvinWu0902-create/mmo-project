import { have } from './ledger.ts';
import { happened } from './thread.ts';
import { bagOf, inTime, isItem, know, meets, reach, roomFor, say, shut, type Tx } from './self.ts';
import type { Bench, Book, Ctx, Daily, Gear, Intent, Item, No, Place, Recipe, Ref, Thing } from './types.ts';

type Ware = Pick<Thing & Gear, 'id' | 'price' | 'sold' | 'buys' | 'few' | 'when' | 'need'>;
export const wareOf = (b: Book, i: Item): Ware | undefined => (i.startsWith('thing:') ? b.get(i as `thing:${string}`) : b.get(i as `gear:${string}`)) as Ware | undefined;
const shopOf = (b: Book, ref: string | undefined): Place | null => { const p = ref?.startsWith('place:') ? b.get(ref as `place:${string}`) : undefined; return p?.shop ? p : null; };
const at = (p: Place, l: readonly string[] | undefined): boolean => !!l?.some((q) => q === p.shop || q === p.id);
export const shopWares = (b: Book): Item[] => [...b.all('thing').map((q): Item => `thing:${q.id}`), ...b.all('gear').map((q): Item => `gear:${q.id}`)];
/** 賣回去得多少：有店賣的拿一半，撿來或做來的照收購價。所以買進賣出永遠不會賺。 */
export const backOf = (w: Pick<Ware, 'price' | 'sold'>): number => (w.sold?.length ? Math.floor(w.price / 2) : w.price);
/** 這間店賣不賣；餘波多給的存貨，原本不賣的店也會擺出來。 */
export const sells = (s: Daily, p: Place, i: Item, w: Ware): boolean => at(p, w.sold) || (!w.sold?.length && at(p, w.buys) && (s.stock[i] ?? 0) > 0);
/** 今天還剩幾個；null 為不限。 */
export function leftOf(s: Daily, c: Ctx, p: Place, i: Item, w: Ware): number | null { if (w.sold?.length && w.few === undefined) return null; const gone = s.sold.day === c.clock.day ? s.sold.n[`${p.id}|${i}`] ?? 0 : 0; return Math.max(0, (w.sold?.length ? w.few! : 0) - gone) + (s.stock[i] ?? 0); }
const count = (i: Intent): number | null => { const n = i.n ?? 1; return Number.isSafeInteger(n) && n >= 1 && n <= 99 ? n : null; };

/** 不看距離與口袋：這間店現在肯不肯賣這個。 */
export function barred(s: Daily, who: string, c: Ctx, p: Place, i: Item, n = 1): No | null { const w = wareOf(c.book, i); if (!w) return 'bad-ref'; if (!sells(s, p, i, w)) return 'not-sold'; if (shut(s, who, c, i) || !meets(s, who, w.need, c)) return 'need'; if (!inTime(w.when, c)) return 'not-now'; const left = leftOf(s, c, p, i, w); return left !== null && left < n ? 'sold-out' : null; }
export function buy(t: Tx, i: Intent): No | null {
  const p = shopOf(t.c.book, i.to), n = count(i), item = i.ref; if (!isItem(item)) return 'bad-ref'; if (!p) return 'not-here'; if (!n) return 'bad-pick'; const far = reach(t.c, `place:${p.id}`) ?? barred(t.s, t.who, t.c, p, item, n); if (far) return far;
  const w = wareOf(t.c.book, item)!, cost = w.price * n; if (have(t.s.ledger, bagOf(t.who), 'leaf') < cost) return 'no-leaf'; if (!roomFor(t, [[item, n]])) return 'full';
  if (cost) t.moves.push({ thing: 'leaf', n: cost, from: bagOf(t.who), to: `shop:${p.id}` }); t.moves.push({ thing: item, n, from: `shop:${p.id}`, to: bagOf(t.who) }); know(t, item);
  t.then.push(() => { const s = t.s, day = t.c.clock.day; if (s.sold.day !== day) s.sold = { day, n: {} }; const k = `${p.id}|${item}`, gone = s.sold.n[k] ?? 0, usual = w.sold?.length ? Math.max(0, (w.few ?? Infinity) - gone) : 0, extra = Math.max(0, n - usual); if (extra) { s.stock[item] = (s.stock[item] ?? 0) - extra; if (!s.stock[item]) delete s.stock[item]; } if (w.few !== undefined && n - extra) s.sold.n[k] = gone + n - extra; }); return null;
}
export function sell(t: Tx, i: Intent): No | null {
  const p = shopOf(t.c.book, i.to), n = count(i), item = i.ref; if (!isItem(item)) return 'bad-ref'; const w = wareOf(t.c.book, item); if (!w) return 'bad-ref'; if (!p) return 'not-here'; if (!n) return 'bad-pick'; const far = reach(t.c, `place:${p.id}`); if (far) return far;
  const pay = backOf(w) * n; if (!pay || !at(p, w.buys ?? w.sold)) return 'not-wanted'; if (have(t.s.ledger, bagOf(t.who), item) < n) return 'short';
  t.moves.push({ thing: item, n, from: bagOf(t.who), to: `shop:${p.id}` }, { thing: 'leaf', n: pay, from: `shop:${p.id}`, to: bagOf(t.who) }); return null;
}

/** 哪裡有這種工作檯。 */
const BENCH: Record<Bench, (p: Place) => boolean> = { forge: (p) => p.shop === 'smithy', hearth: (p) => p.shop === 'bakery' || p.shop === 'inn', loom: (p) => p.shop === 'tailor', mortar: (p) => p.shop === 'herbs', camp: (p) => p.kind === 'camp' };
export const atBench = (c: Ctx, k: Bench): boolean => c.book.all('place').some((p) => BENCH[k](p) && !reach(c, `place:${p.id}`));
export const knows = (s: Daily, who: string, ref: Ref): boolean => { const me = s.who[who]; return !!me && ref in me.did; };
/** 請教：配方與劍技要到教的人面前（寫在紙上的，讀過就會）。 */
export function study(t: Tx, ref: Ref): No | null {
  const r = t.c.book.get(ref as `recipe:${string}`) ?? null; if (!r) return 'bad-ref'; if (knows(t.s, t.who, ref)) return 'already'; if (shut(t.s, t.who, t.c, ref) || !meets(t.s, t.who, r.need, t.c)) return 'need'; if (!inTime(r.when, t.c)) return 'not-now';
  if (r.teacher.startsWith('letter:')) { if (!(r.teacher in t.me.did)) return 'not-yet'; } else { const no = reach(t.c, r.teacher); if (no) return no; } know(t, ref); return null;
}
/** 照配方做。pick 為 flaw 是照抄錯的那一版。 */
export function make(t: Tx, i: Intent): No | null {
  const r = t.c.book.get(i.ref as `recipe:${string}`) as Recipe | undefined, n = count(i); if (!r || !i.ref.startsWith('recipe:')) return 'bad-ref'; if (!n) return 'bad-pick'; if (i.pick === 'flaw' ? !r.flaw : !knows(t.s, t.who, i.ref)) return 'unknown-recipe'; if (!atBench(t.c, r.at)) return 'no-bench';
  const v = i.pick === 'flaw' ? r.flaw! : r, need = new Map<Item, number>(); for (const [x, k] of v.in) need.set(x, (need.get(x) ?? 0) + k * n); for (const [x, k] of need) if (have(t.s.ledger, bagOf(t.who), x) < k) return 'short'; if (!roomFor(t, [[v.out[0], v.out[1] * n], ...[...need].map(([x, k]): [Item, number] => [x, -k])])) return 'full';
  for (const [x, k] of need) t.moves.push({ thing: x, n: k, from: bagOf(t.who), to: 'world:made' }); t.moves.push({ thing: v.out[0], n: v.out[1] * n, from: 'world:made', to: bagOf(t.who) }); know(t, v.out[0]); say(t, { k: 'used', ref: i.ref }); happened(t, 'make', v.out[0], v.out[1] * n); return null;
}
