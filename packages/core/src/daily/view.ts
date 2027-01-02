import { kindOf } from './book.ts';
import { feelOf } from './gear.ts';
import { wearing } from './bag.ts';
import { goods, have } from './ledger.ts';
import { bagOf, meets, selfOf } from './self.ts';
import { beatOf, closed, placeOf, threadOf } from './thread.ts';
import { backOf, barred, knows, leftOf, sells, shopWares, wareOf } from './trade.ts';
import { SLOTS, type Bench, type Ctx, type Daily, type Feel, type Item, type Legend, type No, type QuirkId, type Ref, type Slot } from './types.ts';

/** 給介面看的樣子。全部由狀態算出來，不存檔。 */
export interface Ware { item: Item; price: number; /** 賣回去得多少；0 表示不收。 */ back: number; /** 今天還剩幾個；null 為不限。 */ left: number | null; /** 為什麼現在買不到。 */ no: No | null }
export interface Craftable { recipe: Ref; can: boolean; lack: [Item, number][] }
/** 一條進行中的線，介面要的都在這裡。 */
export interface Doing { ref: Ref; kind: 'quest' | 'legend' | 'story'; name: string; beat: string; /** 手記那一句。 */ hint: string; /** 打倒 n／of。 */ n: number; of: number; /** 等到什麼時候（日×24＋時）。 */ until: number | null; /** 現在能選的；不是抉擇就是空的。 */ options: { id: string; pick: string; no: No | null }[]; /** 委託人畫的圈；沒有就是 null。 */ area: { x: number; z: number; r: number } | null; picks: string[] }
export interface LegendPage { ref: Ref; name: string; /** 並列的說法；沒聽過的不給字，只知道還有。 */ says: { by: Ref; text: string[] | null }[]; trust: number | null; /** 物證摸到了沒有。 */ proof: Ref | null; state: 'heard' | 'on' | 'done'; guess: 'right' | 'wrong' | null }
export interface View {
  leaf: number; bag: { item: Item; n: number }[]; worn: Partial<Record<Slot, { gear: Ref; left: number }>>; /** 身上裝備加起來的手感。 */ feel: Required<Feel>; quirks: QuirkId[];
  doing: Doing[]; /** 現在接得到的委託與故事；board 是貼在板子上的。 */ open: { ref: Ref; board: Ref | null }[]; done: Ref[];
  legends: LegendPage[]; party: Ref[]; titles: Ref[]; bond: Record<string, number>; did: Record<string, number>; /** 吃暖了，到什麼時候（日×24＋時）。 */ warm: number;
  /** 掉在野外還沒撿的銅葉。 */ held: number; /** 被餘波改過的小角落。 */ nooks: Record<string, string>; /** 正在被傳的風聲 → 從哪一天開始。 */ talk: Record<string, number>;
}
export function viewOf(s: Daily, who: string, c: Ctx): View {
  const me = selfOf(s, who), f = feelOf(s, who, c), worn: View['worn'] = {};
  for (const slot of SLOTS) { const g = wearing({ s, who, c }, slot); if (g) worn[slot] = { gear: g, left: Math.max(0, c.book.get(g as `gear:${string}`)!.wear - (me.fray[g] ?? 0)) }; }
  const doing = Object.entries(me.on).flatMap(([r, k]): Doing[] => {
    const ref = r as Ref, l = threadOf(c, ref), b = l && beatOf(l, k.beat); if (!l || !b) return []; const at = placeOf(l, b), spot = at && typeof at !== 'string' ? c.book.spot(at.near) : null, timed = b.do === 'guard' || b.do === 'wait';
    return [{ ref, kind: l.kind, name: l.name, beat: b.id, hint: b.hint, n: k.n, of: b.n ?? 1, until: timed && k.wait !== undefined ? k.wait + (b.n ?? 1) / 60 : null, options: Array.isArray(b.next) ? b.next.map((o) => ({ id: o.id, pick: o.pick, no: meets(s, who, o.need, c) ? null : 'need' })) : [], area: spot && at && typeof at !== 'string' ? { x: spot.at[0], z: spot.at[1], r: at.r } : null, picks: k.picks }];
  });
  const open = [...c.book.all('quest').map((q) => [`quest:${q.id}` as Ref, q.board ?? null] as const), ...c.book.all('story').map((q) => [`story:${q.id}` as Ref, null] as const)].filter(([r]) => !closed(s, who, c, r)).map(([ref, board]) => ({ ref, board }));
  const legends = Object.entries(me.says).flatMap(([r, got]): LegendPage[] => { const ref = r as Ref, l = c.book.get(ref as `legend:${string}`) as Legend | undefined; return l ? [{ ref, name: l.name, says: l.says.map((q, i) => ({ by: q.by, text: got.includes(i) ? q.text : null })), trust: me.trust[ref] ?? null, proof: l.proof in me.did || have(s.ledger, bagOf(who), l.proof as Item) > 0 ? l.proof : null, state: me.done[ref] ? 'done' : me.on[ref] ? 'on' : 'heard', guess: me.done[ref]?.guess ?? null }] : []; });
  return { leaf: have(s.ledger, bagOf(who), 'leaf'), bag: goods(s.ledger, bagOf(who)).map(([item, n]) => ({ item, n })), worn, ...f, doing, open, done: Object.keys(me.done) as Ref[], legends, party: [...me.party] as Ref[], titles: [...me.titles] as Ref[], bond: { ...me.bond }, did: { ...me.did }, warm: me.warm, held: have(s.ledger, `hold:${who}`, 'leaf'), nooks: { ...s.nooks }, talk: { ...s.talk } };
}
/** 一間店現在擺著什麼，連同買不到的理由；買不起的也列出來。 */
export function shelfOf(s: Daily, who: string, c: Ctx, at: Ref): Ware[] {
  const p = kindOf(at) === 'place' ? c.book.get(at as `place:${string}`) : undefined; if (!p?.shop) return [];
  return shopWares(c.book).filter((i) => sells(s, p, i, wareOf(c.book, i)!)).map((item) => { const w = wareOf(c.book, item)!, l = w.buys ?? w.sold ?? []; return { item, price: w.price, back: l.includes(p.shop!) || l.includes(p.id) ? backOf(w) : 0, left: leftOf(s, c, p, item, w), no: barred(s, who, c, p, item) }; });
}
/** 學會的配方裡，這種工作檯做得了哪些、缺什麼。 */
export const benchOf = (s: Daily, who: string, c: Ctx, k: Bench): Craftable[] => c.book.all('recipe').filter((r) => r.at === k && knows(s, who, `recipe:${r.id}`)).map((r) => { const lack = r.in.map(([i, n]): [Item, number] => [i, n - have(s.ledger, bagOf(who), i)]).filter(([, n]) => n > 0); return { recipe: `recipe:${r.id}` as Ref, can: !lack.length, lack }; });
/** 風聲傳了兩天就走樣。 */
export const TWIST = 2;
export const twisted = (since: number, day: number): boolean => day - since >= TWIST;
