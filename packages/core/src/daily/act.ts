import { equip, wearDown } from './gear.ts';
import { give, pick, use } from './bag.ts';
import { buy, make, sell, study } from './trade.ts';
import { kindOf } from './book.ts';
import { have, post } from './ledger.ts';
import { accept, beat, drifting, drop, happened, trust } from './thread.ts';
import { bagOf, befriend, hear, know, learn, meets, reach, say, selfOf, shut, type Tx } from './self.ts';
import { ACTS, EMOTES, SLOTS, type Ctx, type Daily, type EmoteId, type Intent, type Item, type No, type Ref, type Result, type Slot, type Witness } from './types.ts';

/** 記得最近多少個流水號。比這更舊的重送一律不算，也不會重做。 */
export const WINDOW = 512;
/** 同伴最多幾位。 */
export const PARTY = 3;
/** 世界發生過的事記幾天。編號以 `ever:` 開頭的永遠記得。 */
export const MEMORY = 30;

const open = (s: Daily, who: string, c: Ctx, why: Tx['why']): Tx => ({ s, me: selfOf(s, who), who, c, why, moves: [], facts: [], then: [] });
/** 定案：先過帳，過得了才改其他的。 */
function close(t: Tx, key: string): Result {
  const e = t.moves.length ? post(t.s.ledger, key, t.why, t.c.clock, t.moves) : undefined; if (e === null) return { ok: false, why: 'short' };
  for (const f of t.then) f();
  // 賣掉或送走最後一件，磨損也跟著走
  for (const m of t.moves) if (m.thing.startsWith('gear:') && m.from === bagOf(t.who) && !have(t.s.ledger, bagOf(t.who), m.thing) && !have(t.s.ledger, `worn:${t.who}`, m.thing)) delete t.me.fray[m.thing];
  return { ok: true, facts: e ? [{ who: t.who, k: 'moves', moves: t.moves, why: t.why }, ...t.facts] : t.facts, ...(e ? { entry: e } : {}) };
}
function party(t: Tx, i: Intent): No | null {
  const f = t.c.book.get(i.ref as `fellow:${string}`); if (!f || kindOf(i.ref) !== 'fellow') return 'bad-ref'; const inIt = t.me.party.includes(i.ref);
  if (i.pick === 'leave') { if (!inIt) return 'not-on'; t.then.push(() => { t.me.party = t.me.party.filter((q) => q !== i.ref); }); say(t, { k: 'party', ref: i.ref, join: false }); return null; }
  if (i.pick !== 'join') return 'bad-pick'; if (inIt) return 'already'; if (t.me.party.length >= PARTY) return 'full'; const no = reach(t.c, i.ref); if (no) return no; if (shut(t.s, t.who, t.c, i.ref) || !meets(t.s, t.who, f.need, t.c)) return 'refuse';
  t.then.push(() => { t.me.party.push(i.ref); }); know(t, i.ref); say(t, { k: 'party', ref: i.ref, join: true }); return null;
}
function run(t: Tx, i: Intent): No | null {
  switch (i.k) {
    case 'accept': return kindOf(i.ref) === 'recipe' ? study(t, i.ref) : kindOf(i.ref) === 'art' ? studyArt(t, i.ref) : accept(t, i.ref);
    case 'drop': return drop(t, i.ref); case 'beat': return beat(t, i.ref, i.pick); case 'buy': return buy(t, i); case 'sell': return sell(t, i); case 'make': return make(t, i); case 'equip': return equip(t, i.ref); case 'use': return use(t, i); case 'pick': return pick(t, i); case 'give': return give(t, i); case 'party': return party(t, i); case 'trust': return trust(t, i.ref, i.n);
    case 'emote': if (!EMOTES.includes(i.pick as EmoteId)) return 'bad-pick'; say(t, { k: 'emote', pick: i.pick as EmoteId, ...(i.to ? { to: i.to } : {}) }); happened(t, i.pick as EmoteId, null); return null;
  }
}
function studyArt(t: Tx, ref: Ref): No | null { const a = t.c.book.get(ref as `art:${string}`); if (!a) return 'bad-ref'; if (ref in t.me.did) return 'already'; if (shut(t.s, t.who, t.c, ref) || !meets(t.s, t.who, a.need, t.c)) return 'need'; const no = reach(t.c, a.teacher); if (no) return no; know(t, ref); return null; }

/** 資料從網路來，先看長得對不對。 */
const sane = (i: Intent): boolean => ACTS.includes(i.k) && typeof i.ref === 'string' && i.ref.length < 120 && i.ref.includes(':') && (i.n === undefined || (Number.isSafeInteger(i.n) && i.n >= 0 && i.n <= 99)) && [i.pick, i.to].every((q) => q === undefined || (typeof q === 'string' && q.length < 120));
/**
 * 收一個意圖，回發生了什麼。直接改 `s`；不成立時除了記下編號，什麼都不動。
 * 同一個編號再送：成立過就回成立但沒有新的事，不成立過就回同樣的理由。
 */
export function act(s: Daily, i: Intent, c: Ctx): Result {
  const m = typeof i.id === 'string' ? /^(.+)#(\d{1,15})$/.exec(i.id) : null; if (!m || m[1] !== i.who || i.who.length > 64) return { ok: false, why: 'bad-id' };
  const no = Number(m[2]), me = selfOf(s, i.who), old = me.seen[no]; if (old !== undefined) return old ? { ok: false, why: old as No, again: true } : { ok: true, again: true, facts: [] }; if (no <= me.top - WINDOW) return { ok: false, why: 'stale' };
  const t = open(s, i.who, c, i.ref), bad = sane(i) ? run(t, i) : 'bad-ref', r: Result = bad ? { ok: false, why: bad } : close(t, i.id);
  me.seen[no] = r.ok ? '' : r.why; if (no > me.top) { me.top = no; for (const k of Object.keys(me.seen)) if (Number(k) <= no - WINDOW) delete me.seen[Number(k)]; } return r;
}
/** 世界已經發生的事。只有伺服器能說；同一件事報幾次都只算一次。 */
export function witness(s: Daily, w: Witness, c: Ctx): Result {
  const key = `${w.who}|${w.id}`; if (key in s.past) return { ok: true, again: true, facts: [] };
  const t = open(s, w.who, c, w.k === 'down' ? 'lost' : w.ref), n = w.n ?? 1, leaf = have(s.ledger, bagOf(w.who), 'leaf'), held = have(s.ledger, `hold:${w.who}`, 'leaf'); if (!Number.isSafeInteger(n)) return { ok: false, why: 'bad-pick' }; let no: No | null = null;
  switch (w.k) {
    case 'fell': case 'spare': know(t, w.ref); happened(t, w.k === 'fell' ? 'fight' : 'spare', w.ref, n); break;
    case 'been': case 'learn': know(t, w.ref); break; case 'read': learn(t, w.ref); break;
    case 'heard': if (kindOf(w.ref) === 'legend') hear(t, w.ref, w.n ?? null); else learn(t, w.ref); break;
    case 'gain': if (!w.item || n < 1) no = 'bad-pick'; else { t.moves.push({ thing: w.item, n, from: 'world:found', to: bagOf(w.who) }); if (w.item !== 'leaf') know(t, w.item); } break;
    case 'spend': if (!w.item || n < 1) no = 'bad-pick'; else t.moves.push({ thing: w.item, n, from: bagOf(w.who), to: 'world:spent' }); break;
    // 倒下掉一半；上一袋還沒撿就又倒下，那一袋就找不回來了
    case 'down': if (held) t.moves.push({ thing: 'leaf', n: held, from: `hold:${w.who}`, to: 'world:lost' }); if (leaf > 1) t.moves.push({ thing: 'leaf', n: Math.floor(leaf / 2), from: bagOf(w.who), to: `hold:${w.who}` }); break;
    case 'back': if (!held) no = 'not-here'; else t.moves.push({ thing: 'leaf', n: held, from: `hold:${w.who}`, to: bagOf(w.who) }); break;
    case 'bond': befriend(t, w.ref, n); break;
    case 'called': {
      const q = c.book.get(w.ref as `title:${string}`), has = t.me.titles.includes(w.ref), gone = !!q?.lost?.length && meets(s, w.who, q.lost, c); if (!q || kindOf(w.ref) !== 'title') { no = 'bad-ref'; break; }
      const far = reach(c, q.who); if (far) { no = far; break; } if (has ? !gone : gone || !q.need?.length || !meets(s, w.who, q.need, c)) { no = 'not-yet'; break; }
      t.then.push(() => { t.me.titles = has ? t.me.titles.filter((r) => r !== w.ref) : [...t.me.titles, w.ref]; }); say(t, { k: 'title', ref: w.ref, on: !has }); break;
    }
    case 'fray': no = SLOTS.includes(w.pick as Slot) && n > 0 ? wearDown(t, w.pick as Slot, n) : 'bad-pick'; break;
  }
  if (no) return { ok: false, why: no }; const r = close(t, w.id); if (r.ok) s.past[key] = c.clock.day; return r;
}
/** 隔一會兒叫一次（每秒就夠）：走到、等到的線自己往前；過了一天順手忘掉太舊的事。 */
export function tick(s: Daily, who: string, c: Ctx): Result {
  const day = c.clock.day, me = selfOf(s, who); if (s.sold.day !== day) { s.sold = { day, n: {} }; for (const [k, d] of Object.entries(s.past)) if (d < day - MEMORY && !k.includes('|ever:')) delete s.past[k]; for (const [k, d] of Object.entries(me.once)) if (d < day && k.startsWith('d|')) delete me.once[k]; }
  const t = open(s, who, c, 'open'); drifting(t); if (!t.facts.length && !t.then.length) return { ok: true, facts: [] }; const f = t.facts.find((q) => 'ref' in q); if (f && 'ref' in f) t.why = f.ref; return close(t, `tick:${who}:${day}:${c.clock.hour.toFixed(4)}`);
}
/** 舊存檔第一次搬進來：銅葉、掉在野外還沒撿的錢袋（held）與每一樣東西，照原數記一筆「開帳」。已經有帳就不做。 */
export function opening(s: Daily, who: string, c: Ctx, leaf: number, bag: Record<string, number>, bond: Record<string, number> = {}, held = 0): Result {
  if (`${who}|ever:open` in s.past) return { ok: true, again: true, facts: [] }; const t = open(s, who, c, 'open'), whole = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);
  if (whole(leaf)) t.moves.push({ thing: 'leaf', n: whole(leaf), from: 'world:open', to: bagOf(who) }); if (whole(held)) t.moves.push({ thing: 'leaf', n: whole(held), from: 'world:open', to: `hold:${who}` });
  for (const [k, n] of Object.entries(bag)) if (whole(n)) t.moves.push({ thing: (isRef(k) ? k : `thing:${k}`) as Item, n: whole(n), from: 'world:open', to: bagOf(who) });
  const r = close(t, 'ever:open'); if (!r.ok) return r; for (const [k, n] of Object.entries(bond)) if (whole(n)) t.me.bond[isRef(k) ? k : `person:${k}`] = whole(n); s.past[`${who}|ever:open`] = c.clock.day; return r;
}
const isRef = (k: string): boolean => k.startsWith('thing:') || k.startsWith('gear:') || k.startsWith('person:');
