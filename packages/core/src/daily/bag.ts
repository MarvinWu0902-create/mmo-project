import { kindOf, soul } from './book.ts';
import { have } from './ledger.ts';
import { bagOf, befriend, hear, inTime, isItem, know, learn, meets, once, reach, roomFor, say, shut, stamp, wornOf, type Tx } from './self.ts';
import type { Intent, Item, No, NookVerb, Ref, Slot, Use } from './types.ts';

/** 小角落現在的動詞：被餘波改過就換一組。 */
export const verbsOf = (t: Tx, ref: Ref): NookVerb[] | null => { const n = t.c.book.get(ref as `nook:${string}`); return n ? n.states?.[t.s.nooks[ref] ?? '']?.verbs ?? n.verbs : null; };
/** 伸手：小角落的動詞、讀一張紙、採一株東西。 */
export function pick(t: Tx, i: Intent): No | null {
  const { ref } = i, kind = kindOf(ref);
  if (kind === 'letter') { const l = t.c.book.get(ref as `letter:${string}`); if (!l) return 'bad-ref'; const no = reach(t.c, ref); if (no) return no; if (!inTime(l.when, t.c)) return 'not-now'; if (!meets(t.s, t.who, l.need, t.c) || shut(t.s, t.who, t.c, ref)) return 'need'; learn(t, ref); return null; }
  if (kind === 'nook') {
    const e = t.c.book.get(ref as `nook:${string}`), v = verbsOf(t, ref)?.[Number(i.pick ?? 0)]; if (!e) return 'bad-ref'; if (!v) return 'bad-pick'; const no = reach(t.c, ref); if (no) return no;
    if (!inTime(e.when, t.c)) return 'not-now'; if (!meets(t.s, t.who, e.need, t.c) || !meets(t.s, t.who, v.need, t.c) || shut(t.s, t.who, t.c, ref)) return 'need';
    if ((v.once || v.gives) && !once(t, `${ref}|${t.s.nooks[ref] ?? ''}|${i.pick ?? 0}`, v.once ?? 'day')) return 'today';
    if (v.gives) { if (!roomFor(t, [[v.gives, v.n ?? 1]])) return 'full'; t.moves.push({ thing: v.gives, n: v.n ?? 1, from: 'world:found', to: bagOf(t.who) }); } know(t, ref); if (v.tells) learn(t, v.tells); say(t, { k: 'nook', ref, verb: Number(i.pick ?? 0) }); return null;
  }
  const g = kind === 'thing' ? t.c.book.get(ref as `thing:${string}`) : undefined; if (!g?.grow) return 'bad-ref'; if (!i.to?.startsWith(`${ref}@`)) return 'not-here';
  const no = (() => { const p = t.c.where?.(i.to!); if (!p) return 'not-here' as const; return Math.hypot(p[0] - t.c.at[0], p[1] - t.c.at[1], p[2] - t.c.at[2]) > 4 ? 'too-far' as const : null; })(); if (no) return no;
  if (!meets(t.s, t.who, g.need, t.c)) return 'need'; const right = inTime(g.grow.when, t.c); if (!right && !g.grow.spoil) return 'not-now'; if (!once(t, i.to, 'day')) return 'today';
  const got = right ? (ref as Item) : g.grow.spoil!, n = right ? t.c.rng.int(...g.grow.n) : 1; if (!roomFor(t, [[got, n]])) return 'full'; t.moves.push({ thing: got, n, from: 'world:found', to: bagOf(t.who) }); know(t, got); return null;
}
/** 送給人。一天第一份才算交情，所以不能用便宜東西堆出來。 */
export function give(t: Tx, i: Intent): No | null {
  if (!isItem(i.ref) || !t.c.book.has(i.ref)) return 'bad-ref'; const to = i.to as Ref | undefined, n = i.n ?? 1; if (!to || (kindOf(to) !== 'person' && kindOf(to) !== 'fellow') || !t.c.book.has(to)) return 'not-here'; const no = reach(t.c, to); if (no) return no; if (have(t.s.ledger, bagOf(t.who), i.ref) < n) return 'short';
  t.moves.push({ thing: i.ref, n, from: bagOf(t.who), to: 'world:spent' }); say(t, { k: 'used', ref: i.ref, to }); if (once(t, `gift|${soul(t.c.book, to)}`, 'day')) befriend(t, to, usesOf(t, i.ref).reduce((a, u) => (u.k === 'gift' && soul(t.c.book, u.to) === soul(t.c.book, to) ? Math.max(a, u.n) : a), 1)); return null;
}
const usesOf = (t: Tx, i: Item): Use[] => (i.startsWith('thing:') ? t.c.book.get(i as `thing:${string}`)?.uses ?? [] : []);
/** 用一樣東西。pick 可以指名哪一種用法；不寫就照對象與順序挑第一個用得上的。 */
export function use(t: Tx, i: Intent): No | null {
  if (!isItem(i.ref) || !t.c.book.has(i.ref)) return 'bad-ref'; if (have(t.s.ledger, bagOf(t.who), i.ref) < 1) return 'short'; const item = i.ref, who = i.to && /^(person|fellow):/.test(i.to) ? (i.to as Ref) : null;
  const is = (r: Ref): boolean => !!who && soul(t.c.book, r) === soul(t.c.book, who), u = usesOf(t, item).find((q) => (i.pick ? q.k === i.pick : true) && (q.k === 'show' ? is(q.to) : q.k === 'swap' ? is(q.with) : !who && (q.k === 'mend' ? !i.to || i.to === q.slot : q.k !== 'craft' && q.k !== 'gift'))); if (!u) return 'bad-pick';
  if (who) { const no = reach(t.c, who); if (no) return no; } const eatUp = (): void => { t.moves.push({ thing: item, n: 1, from: bagOf(t.who), to: 'world:spent' }); };
  switch (u.k) {
    case 'eat': { eatUp(); const until = stamp(t.c) + (u.warm ?? 0); t.then.push(() => { if (u.warm) t.me.warm = Math.max(t.me.warm, until); }); say(t, { k: 'ate', ref: item, heal: u.heal, warm: u.warm ?? 0 }); return null; }
    case 'mend': { const g = wearing(t, u.slot), off = g ? t.me.fray[g] ?? 0 : 0; if (!g || !off) return 'bad-pick'; eatUp(); const left = Math.max(0, off - u.n), wear = t.c.book.get(g as `gear:${string}`)!.wear; t.then.push(() => { if (left) t.me.fray[g] = left; else delete t.me.fray[g]; }); say(t, { k: 'frayed', slot: u.slot, left: wear - left }); return null; }
    case 'light': case 'lure': eatUp(); break;
    case 'read': learn(t, u.ref); break;
    case 'show': learn(t, u.tells); if (kindOf(u.tells) === 'legend') hear(t, u.tells, null); break;
    case 'swap': if (!once(t, `swap|${item}|${who}`, 'day')) return 'today'; if (!roomFor(t, [[u.for, 1]])) return 'full'; eatUp(); t.moves.push({ thing: u.for, n: 1, from: 'world:found', to: bagOf(t.who) }); know(t, u.for); break;
    default: return 'bad-pick';
  }
  say(t, { k: 'used', ref: item, ...(i.to ? { to: i.to } : {}) }); return null;
}
/** 身上某一格穿著什麼。 */
export const wearing = (t: Pick<Tx, 's' | 'who' | 'c'>, slot: Slot): Ref | null => (Object.keys(t.s.ledger.bal[wornOf(t.who)] ?? {}) as Ref[]).find((g) => t.c.book.get(g as `gear:${string}`)?.slot === slot) ?? null;
