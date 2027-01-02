import { ready, type Cond } from '../when.ts';
import { bodyOf, kindOf, soul } from './book.ts';
import { goods, have, newLedger } from './ledger.ts';
import type { Area, Ctx, Daily, Echo, Entry$, Fact, Item, Move, Need, No, Ref, Self } from './types.ts';

export const newDaily = (): Daily => ({ v: 1, ledger: newLedger(), who: {}, past: {}, nooks: {}, stock: {}, sold: { day: 0, n: {} }, talk: {} });
export const newSelf = (): Self => ({ top: 0, seen: {}, on: {}, done: {}, did: {}, bond: {}, says: {}, trust: {}, open: [], titles: [], party: [], fray: {}, once: {}, warm: 0 });
export const selfOf = (s: Daily, who: string): Self => (s.who[who] ??= newSelf());
export const stamp = (c: Ctx): number => c.clock.day * 24 + c.clock.hour;

/** 一次還沒定案的改動：先把要搬的、要改的都列出來，最後一次做完，中途不成立就什麼都沒發生。 */
export interface Tx { s: Daily; me: Self; who: string; c: Ctx; why: Entry$['why']; moves: Move[]; facts: Fact[]; then: (() => void)[] }
export const say = (t: Tx, f: Fact extends infer F ? (F extends { who: string } ? Omit<F, 'who'> : never) : never): void => { t.facts.push({ who: t.who, ...f } as Fact); };
export const bagOf = (who: string): `bag:${string}` => `bag:${who}`;
export const wornOf = (who: string): `worn:${string}` => `worn:${who}`;
export const isItem = (r: string | undefined): r is Item => !!r && (r.startsWith('thing:') || r.startsWith('gear:'));

// ---------------------------------------------------------------- 條件
export const inTime = (w: Cond | undefined, c: Ctx): boolean => !w || ready(w, c.clock);
export function meets(s: Daily, who: string, need: readonly Need[] | undefined, c: Ctx): boolean {
  const me = s.who[who] ?? newSelf(), l = s.ledger;
  const one = (n: Need): boolean => {
    if ('not' in n) return !one(n.not); if ('has' in n) return have(l, bagOf(who), n.has) + have(l, wornOf(who), n.has) >= (n.n ?? 1); if ('leaf' in n) return have(l, bagOf(who), 'leaf') >= n.leaf;
    if ('did' in n) { const d = me.done[n.did]; return n.pick ? !!d?.picks.includes(n.pick) : ['quest', 'legend', 'story'].includes(kindOf(n.did)) ? !!d : n.did in me.did; }
    if ('bond' in n) return (me.bond[soul(c.book, n.bond[0])] ?? 0) >= n.bond[1]; if ('wears' in n) return goods(l, wornOf(who)).some(([g]) => g === n.wears); return me.party.includes(n.with);
  };
  return (need ?? []).every(one);
}
/** 還沒被打開的東西，接不到、買不到、學不到。 */
export const shut = (s: Daily, who: string, c: Ctx, ref: Ref): boolean => c.book.gated(ref) && !s.who[who]?.open.includes(ref);

// ---------------------------------------------------------------- 距離
/** 伸手的距離：人、小物、其他。 */
export const ARM = { person: 4.5, nook: 3.5, other: 6 };
/** 站的地方夠不夠近。人走開了是 not-here，只是站太遠是 too-far。 */
export function reach(c: Ctx, at: Ref | Area): No | null {
  const ref = typeof at === 'string' ? at : at.near, kind = kindOf(ref), fixed = c.book.spot(ref), [x, y, z] = c.at;
  if (kind === 'letter') { const l = c.book.get(ref as `letter:${string}`); return l ? reach(c, l.at) : 'bad-ref'; }
  const moving = fixed ? null : c.where?.(bodyOf(c.book, ref)) ?? null; if (!fixed && !moving) return 'not-here';
  const p = fixed ? fixed.at : ([moving![0], moving![2]] as const), r = typeof at === 'string' ? fixed?.r ?? (kind === 'person' || kind === 'fellow' ? ARM.person : kind === 'nook' ? ARM.nook : ARM.other) : at.r;
  if (Math.hypot(p[0] - x, p[1] - z) > r) return 'too-far';
  if (moving && typeof at === 'string' && Math.abs(moving[1] - y) > 3) return 'too-far';
  const place = kind === 'place' && typeof at === 'string' ? c.book.get(ref as `place:${string}`) : undefined; return place && ((place.y !== undefined && y < place.y) || (place.top !== undefined && y > place.top)) ? 'too-far' : null;
}

// ---------------------------------------------------------------- 行囊
/** 行囊幾格。 */
export const SLOTS_IN_BAG = 40;
const stackOf = (c: Ctx, i: Item): number => (i.startsWith('thing:') ? c.book.get(i as `thing:${string}`)?.stack ?? 20 : 1);
/** 再放這些進去會不會滿。 */
export function roomFor(t: Tx, add: [Item, number][]): boolean { const n = new Map(goods(t.s.ledger, bagOf(t.who))); for (const [i, k] of add) n.set(i, (n.get(i) ?? 0) + k); let c = 0; for (const [i, k] of n) c += Math.ceil(k / stackOf(t.c, i)); return c <= SLOTS_IN_BAG; }

// ---------------------------------------------------------------- 知道了什麼
export function know(t: Tx, ref: Ref): void { if (ref in t.me.did) return; const day = t.c.clock.day; t.then.push(() => { t.me.did[ref] ??= day; }); say(t, { k: 'did', ref }); }
/** 聽到一種說法，傳說就出現在手記上。 */
export function hear(t: Tx, legend: Ref, n: number | null): void { const l = t.c.book.get(legend as `legend:${string}`); if (!l || (n !== null && !l.says[n])) return; const got = t.me.says[legend]; if (got && (n === null || got.includes(n))) return; t.then.push(() => { const g = (t.me.says[legend] ??= []); if (n !== null && !g.includes(n)) g.push(n); }); if (n !== null) say(t, { k: 'heard', ref: legend, n }); }
/** 聽到、讀到、看到：風聲與書信會牽出它們在說的傳說。 */
export function learn(t: Tx, ref: Ref): void {
  if (kindOf(ref) === 'legend') { hear(t, ref, null); return; }
  know(t, ref);
  if (kindOf(ref) === 'rumor') { const r = t.c.book.get(ref as `rumor:${string}`); if (r && kindOf(r.about) === 'legend') hear(t, r.about, null); }
  for (const l of t.c.book.all('legend')) if (l.proof === ref) hear(t, `legend:${l.id}`, null);
}
export function befriend(t: Tx, ref: Ref, n: number): void { if (!n) return; const who = soul(t.c.book, ref); const now = Math.max(0, (t.me.bond[who] ?? 0) + n); t.then.push(() => { const v = Math.max(0, (t.me.bond[who] ?? 0) + n); if (v) t.me.bond[who] = v; else delete t.me.bond[who]; }); say(t, { k: 'bond', with: who, n, now }); }
/** 餘波：世界真的改了什麼。 */
export function echo(t: Tx, from: Ref, list: readonly Echo[] | undefined): void {
  for (const e of list ?? []) {
    say(t, { k: 'echo', from, echo: e });
    if (e.k === 'pay') t.moves.push({ thing: 'leaf', n: e.n, from: 'world:quest', to: bagOf(t.who) }); else if (e.k === 'give') t.moves.push({ thing: e.item, n: e.n, from: 'world:quest', to: bagOf(t.who) });
    else if (e.k === 'bond') befriend(t, e.who, e.n); else if (e.k === 'talk') t.then.push(() => { t.s.talk[e.rumor] ??= t.c.clock.day; }); else if (e.k === 'place') t.then.push(() => { t.s.nooks[e.nook] = e.state; });
    else if (e.k === 'open') t.then.push(() => { if (!t.me.open.includes(e.ref)) t.me.open.push(e.ref); }); else if (e.k === 'stock') t.then.push(() => { t.s.stock[e.item] = (t.s.stock[e.item] ?? 0) + e.n; }); else t.then.push(() => { if (!t.me.titles.includes(e.id)) t.me.titles.push(e.id); });
  }
}
/** 每天或一輩子一次。用過回 false。 */
export function once(t: Tx, key: string, span: 'day' | 'ever'): boolean { if (span === 'day') key = `d|${key}`; const last = t.me.once[key]; if (last !== undefined && (span === 'ever' || last === t.c.clock.day)) return false; t.then.push(() => { t.me.once[key] = t.c.clock.day; }); return true; }
