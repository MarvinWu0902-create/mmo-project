import { kindOf } from './book.ts';
import { have } from './ledger.ts';
import { bagOf, echo, inTime, isItem, learn, meets, reach, roomFor, say, selfOf, shut, stamp, type Tx } from './self.ts';
import type { Area, Beat, Ctx, Daily, EmoteId, Ended, No, Quest, Ref, Thread, Track } from './types.ts';

/**
 * 「線」引擎：委託、傳說、故事共用。一條線由幾個「拍」組成，同一時間只站在其中一拍上。
 * 有些拍要玩家動手（`beat`），有些是事情發生了就自己往前（打倒、放過、做出來、走到、等到、做了那個動作）。
 */
export const MOST = 20;
export const threadOf = (c: Ctx, ref: Ref): Thread | undefined => { const k = kindOf(ref); return k === 'quest' || k === 'legend' || k === 'story' ? (c.book.get(ref as `quest:${string}`) as Thread | undefined) : undefined; };
export const beatOf = (l: Thread, id: string): Beat | undefined => l.beats.find((b) => b.id === id);
/** 這一拍要在哪裡做。沒寫的：交談找對方，其他不限地方。 */
export const placeOf = (l: Thread, b: Beat): Ref | Area | null => b.at ?? (b.do === 'talk' || b.do === 'give' ? (b.what && !isItem(b.what) ? b.what : l.who) : null);

/** 現在接不接得到；null 是可以。不檢查距離，所以介面也能用。 */
export function closed(s: Daily, who: string, c: Ctx, ref: Ref): No | null {
  const l = threadOf(c, ref), me = selfOf(s, who); if (!l) return 'bad-ref'; if (me.on[ref]) return 'already';
  const d: Ended | undefined = me.done[ref], again = l.kind === 'quest' ? (l as Quest).again : undefined; if (d && (again === undefined || c.clock.day - d.day < again)) return 'already';
  if (l.kind === 'legend' && !me.says[ref]) return 'not-yet'; if (shut(s, who, c, ref) || !meets(s, who, l.need, c)) return 'need'; return inTime(l.when, c) ? null : 'not-now';
}
export function accept(t: Tx, ref: Ref): No | null {
  const no = closed(t.s, t.who, t.c, ref); if (no) return no;
  const l = threadOf(t.c, ref)!; if (Object.keys(t.me.on).length >= MOST) return 'full';
  // 傳說是自己決定要追的，在哪裡都可以；其他要到板子前或那個人面前
  if (l.kind !== 'legend') { const far = reach(t.c, (l as Quest).board ?? l.who); if (far) return far; }
  const first = l.beats[0].id; t.then.push(() => { t.me.on[ref] = { beat: first, since: stamp(t.c), n: 0, picks: [], path: [] }; }); say(t, { k: 'on', ref, beat: first }); return null;
}
export function drop(t: Tx, ref: Ref): No | null { if (!t.me.on[ref]) return 'not-on'; t.then.push(() => { delete t.me.on[ref]; }); say(t, { k: 'off', ref }); return null; }

/** 這一拍做完：餘波、換下一拍，或整條線結束。 */
function pass(t: Tx, ref: Ref, l: Thread, k: Track, b: Beat, pick?: string): void {
  const o = Array.isArray(b.next) ? b.next.find((q) => q.id === pick) : undefined, next = Array.isArray(b.next) ? o!.to : b.next;
  say(t, { k: 'beat', ref, beat: b.id, ...(pick ? { pick } : {}), next }); echo(t, ref, b.after); echo(t, ref, o?.after);
  const picks = pick ? [...k.picks, pick] : k.picks;
  if (next !== null) { t.then.push(() => { t.me.on[ref] = { beat: next, since: stamp(t.c), n: 0, picks, path: [...k.path, b.id] }; }); return; }
  echo(t, ref, l.after); const day = t.c.clock.day, old = t.me.done[ref], says = 'says' in l ? (l as Thread & { says: { truth: string }[] }).says : null, mine = t.me.trust[ref], guess = says && mine !== undefined ? (says[mine]?.truth === 'yes' ? 'right' as const : 'wrong' as const) : undefined;
  t.then.push(() => { delete t.me.on[ref]; t.me.done[ref] = { day, picks, times: (old?.times ?? 0) + 1, ...(guess ? { guess } : {}) }; t.me.did[ref] ??= day; }); say(t, { k: 'end', ref, ...(guess ? { guess } : {}) });
}
const here = (c: Ctx, l: Thread, b: Beat): No | null => { const at = placeOf(l, b); return at ? reach(c, at) : null; };
/** 時候、條件、地方對不對。 */
const fits = (t: Tx, l: Thread, b: Beat): No | null => (!inTime(b.when, t.c) ? 'not-now' : !meets(t.s, t.who, b.need, t.c) ? 'need' : here(t.c, l, b));

/** 玩家動手做目前這一拍。 */
export function beat(t: Tx, ref: Ref, pick?: string): No | null {
  const l = threadOf(t.c, ref), k = t.me.on[ref]; if (!l) return 'bad-ref'; if (!k) return 'not-on'; const b = beatOf(l, k.beat); if (!b) return 'bad-ref';
  const no = fits(t, l, b); if (no) return no;
  const item = isItem(b.what) ? b.what : null, n = b.n ?? 1; let chosen: string | undefined;
  if (Array.isArray(b.next)) { const o = b.next.find((q) => q.id === pick); if (!o) return 'bad-pick'; if (!meets(t.s, t.who, o.need, t.c)) return 'need'; chosen = o.id; }
  switch (b.do) {
    case 'fight': case 'spare': case 'make': return 'not-yet';
    case 'try': if (b.how) return 'not-yet'; break;
    case 'guard': case 'wait': {
      const now = stamp(t.c), until = (k.wait ?? now) + n / 60; if (k.wait === undefined) { t.then.push(() => { k.wait = now; }); say(t, { k: 'count', ref, beat: b.id, n: 0, of: n, until }); return null; } if (now + 1e-9 < until) return 'wait'; break;
    }
    case 'give': case 'mend': if (item) { if (have(t.s.ledger, bagOf(t.who), item) < n) return 'short'; t.moves.push({ thing: item, n, from: bagOf(t.who), to: 'world:quest' }); } break;
    case 'take': case 'search': if (item) { if (!roomFor(t, [[item, n]])) return 'full'; t.moves.push({ thing: item, n, from: 'world:quest', to: bagOf(t.who) }); } break;
    default:
  }
  if (b.what && ['letter', 'rumor', 'legend', 'nook'].includes(kindOf(b.what))) learn(t, b.what);
  pass(t, ref, l, k, b, chosen); return null;
}

/** `foe:wolf` 是任何一隻狼；指名的老狼只算牠自己。 */
const same = (c: Ctx, want: Ref | undefined, got: Ref): boolean => want === got || (want === 'foe:wolf' && kindOf(got) === 'foe' && !!c.book.get(got as `foe:${string}`)?.at.startsWith('place:den.'));
/** 世界上有事發生，看看哪幾條線因此往前：打倒、放過、做出來、做了那個動作。 */
export function happened(t: Tx, what: 'fight' | 'spare' | 'make' | EmoteId, ref: Ref | null, n = 1): void {
  for (const [r, k] of Object.entries(t.me.on)) {
    const l = threadOf(t.c, r as Ref), b = l && beatOf(l, k.beat); if (!l || !b || Array.isArray(b.next)) continue;
    const mine = b.do === 'try' ? b.how === what : b.do === what && !!ref && same(t.c, b.what, ref); if (!mine || fits(t, l, b)) continue;
    const of = b.do === 'try' ? 1 : b.n ?? 1, got = Math.min(of, k.n + n); if (got >= of) pass(t, r as Ref, l, k, b); else { t.then.push(() => { k.n = got; }); say(t, { k: 'count', ref: r as Ref, beat: b.id, n: got, of }); }
  }
}
/** 每隔一會兒問一次：走到了沒有、等完了沒有。等到一半走開就重來。 */
export function drifting(t: Tx): void {
  for (const [r, k] of Object.entries(t.me.on)) {
    const l = threadOf(t.c, r as Ref), b = l && beatOf(l, k.beat); if (!l || !b || Array.isArray(b.next)) continue;
    if (b.do === 'go' && !fits(t, l, b)) pass(t, r as Ref, l, k, b);
    else if ((b.do === 'guard' || b.do === 'wait') && k.wait !== undefined) { if (here(t.c, l, b)) { t.then.push(() => { delete k.wait; }); say(t, { k: 'count', ref: r as Ref, beat: b.id, n: 0, of: b.n ?? 1 }); } else if (!fits(t, l, b) && stamp(t.c) + 1e-9 >= k.wait + (b.n ?? 1) / 60) pass(t, r as Ref, l, k, b); }
  }
}
/** 圈選「我信這個」。只能選聽過的，揭露之後不能改。 */
export function trust(t: Tx, ref: Ref, n: number | undefined): No | null { if (!t.c.book.get(ref as `legend:${string}`) || kindOf(ref) !== 'legend') return 'bad-ref'; if (t.me.done[ref]) return 'already'; if (n === undefined || !t.me.says[ref]?.includes(n)) return 'bad-pick'; t.then.push(() => { t.me.trust[ref] = n; }); say(t, { k: 'trust', ref, n }); return null; }
/** 讀存檔時用：線或拍已經改名、刪掉的，放回還沒接的狀態。 */
export function mendTracks(s: Daily, who: string, c: Ctx): Ref[] { const me = selfOf(s, who), lost: Ref[] = []; for (const [r, k] of Object.entries(me.on)) { const l = threadOf(c, r as Ref); if (!l || !beatOf(l, k.beat)) { delete me.on[r]; lost.push(r as Ref); } } return lost; }
