import { BASE, PACKS, TABOO } from '@hengmu/content';
import { daily, Rng, type V3 } from '@hengmu/core';

/** 九項內容測試與 thread 測試共用：所有分冊攤平成一列，加上一個照規則做事的機器人。 */
export interface Item { file: string; prefix: string; ref: daily.Ref; kind: daily.Kind; e: daily.Entry }
export const book = daily.makeBook([BASE, ...Object.values(PACKS)]);
export const items: Item[] = Object.entries(PACKS).flatMap(([file, pack]) => Object.entries(daily.FIELDS).flatMap(([f, kind]) => ((pack[f as keyof daily.Pack] ?? []) as daily.Entry[]).map((e): Item => ({ file, prefix: file.split('/').pop()!, ref: `${kind}:${e.id}`, kind, e }))));
export const threads = (['quest', 'legend', 'story'] as const).flatMap((k) => book.all(k).map((l) => [`${k}:${l.id}` as daily.Ref, l as daily.Thread] as const));
/** 分冊名 → 可以放哪些種類。用來分辨「別人還沒交」與「打錯字」。 */
const OWN: Record<string, daily.Kind[]> = { orders: ['order', 'title'], wild: ['nook', 'place', 'rumor', 'letter'], more: ['scene', 'road', 'foe'], city: ['nook', 'rumor', 'letter'] };
const KIND_OF: Record<string, daily.Kind> = { quests: 'quest', legends: 'legend', people: 'person', fellows: 'fellow', things: 'thing', gear: 'gear', recipes: 'recipe' };
for (const f of Object.keys(PACKS)) { const [dir, name] = f.split('/') as [string, string | undefined]; if (name && KIND_OF[dir]) OWN[name] = [...(OWN[name] ?? []), KIND_OF[dir]!]; } OWN.stories = ['story']; OWN.tunes = ['tune'];
export const pendable = (ref: string): boolean => { const k = daily.kindOf(ref), p = daily.idOf(ref).split('.')[0]!; return daily.idOf(ref).includes('.') && !!OWN[p]?.includes(k); };
/** 不給玩家看的欄位：只有審稿的人會讀。 */
export const BACKSTAGE = new Set(['from', 'why', 'turn', 'want', 'hides', 'aim', 'wont', 'wrong', 'clash', 'zone', 'next']);
export const seen = (e: unknown): { key: string; text: string }[] => daily.textsIn(e).filter((t) => !BACKSTAGE.has(t.key));
/** 系統腔與別人作品的專有名詞。 */
export const SYSTEMIC = ['任務', '獎勵', '解鎖', '經驗值', 'NPC', '副本', '點擊', '按鍵', '道具', '技能', '屬性', '升級', '存檔', '伺服器', '傳送點', '戰利品', '怪物', '打怪', '冒險者', '公會', '勇者', '史詩', '稀有'];
export const FOREIGN = ['艾恩葛朗特', '桐人', '亞絲娜', '桐谷', '林克', '薩爾達', '海拉魯', '瑪拉', '邁古瑪', '泰瑞亞', '晨風', '天際', '尼瑞瓦', '龍裔', '瓦登費爾', '洛聖都', '艾爾登', '原神', '提瓦特', '哥布林', '史萊姆', '精靈族', '獸人'];
export { TABOO };

/** 機器人的世界：要找的人永遠站在機器人找得到的地方，人在原地、時鐘照撥。 */
export class Bot {
  s = daily.newDaily(); no = 0; clock = { day: 1, hour: 9, weather: 'clear' as const as 'clear' | 'rain' | 'fog' | 'wind', since: {} }; at: V3 = [0, 0, 0]; rng: Rng; n = 0; facts: daily.Fact[] = [];
  constructor(seed = 1, readonly who = 'me') { this.rng = new Rng(seed); }
  get c(): daily.Ctx { return { book, clock: this.clock, at: this.at, rng: this.rng, where: (k) => Bot.place(k) }; }
  /** 會走動的人與小物，給每一個固定而不同的位置。 */
  static place(k: string): V3 { let h = 7; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) % 9973; return [(h % 97) * 3 - 30, 0, Math.floor(h / 97) * 3 - 100]; }
  get me(): daily.Self { return daily.selfOf(this.s, this.who); }
  go(to: daily.Ref | daily.Area): void { const ref = typeof to === 'string' ? to : to.near; if (daily.kindOf(ref) === 'letter') { this.go(book.get(ref as `letter:${string}`)!.at); return; } const p = book.spot(ref), m = p ? null : Bot.place(daily.bodyOf(book, ref)); const y = typeof to === 'string' && ref.startsWith('place:') ? book.get(ref as `place:${string}`) : undefined; this.at = p ? [p.at[0], y?.y !== undefined ? y.y + 1 : 0, p.at[1]] : m!; }
  send(w: daily.Wish): daily.Result { const r = daily.act(this.s, { ...w, id: `${this.who}#${++this.no}`, who: this.who }, this.c); if (r.ok) this.facts.push(...r.facts); return r; }
  say(w: Omit<daily.Witness, 'id' | 'who'>): daily.Result { const r = daily.witness(this.s, { ...w, id: `bot:${++this.n}`, who: this.who }, this.c); if (r.ok) this.facts.push(...r.facts); return r; }
  tick(): void { const r = daily.tick(this.s, this.who, this.c); if (r.ok) this.facts.push(...r.facts); }
  /** 撥到條件成立的時候。 */
  until(w: daily.Entry['when']): void { if (!w) return; const k = this.clock; if (w.hour) { if (k.hour >= w.hour[0] + 0.5) k.day++; k.hour = (w.hour[0] + 0.5) % 24; } if (w.weather) k.weather = w.weather[0]!; if (w.every) while (((k.day % w.every[0]) + w.every[0]) % w.every[0] !== w.every[1]) k.day++; if (w.after) k.since = { [w.after]: 1 }; }
  wait(min: number): void { this.clock.hour += min / 60; while (this.clock.hour >= 24) { this.clock.hour -= 24; this.clock.day++; } }
  have(i: daily.Item): number { return daily.have(this.s.ledger, daily.bagOf(this.who), i); }

  /** 弄到一樣東西：買、採、做；都不行就當成世界給的，並記在 gifted。 */
  gifted: string[] = [];
  get(i: daily.Item, n: number, deep = 0): void {
    if (this.have(i) >= n || deep > 4) return; const w = daily.wareOf(book, i)!, r = book.all('recipe').find((q) => q.out[0] === i);
    if (r) { this.study(`recipe:${r.id}`, deep); while (this.have(i) < n) { for (const [x, k] of r.in) this.get(x, k, deep + 1); this.bench(r.at); const q = this.send({ k: 'make', ref: `recipe:${r.id}` }); if (!q.ok) throw new Error(`做不出 ${r.id}：${q.why}`); } return; }
    const shop = book.all('place').find((p) => p.shop && (w.sold?.includes(p.shop) || w.sold?.includes(p.id)));
    if (shop) { this.say({ k: 'gain', ref: 'place:town.corner', item: 'leaf', n: w.price * n }); this.go(`place:${shop.id}`); while (this.have(i) < n) { const q = this.send({ k: 'buy', ref: i, to: `place:${shop.id}` }); if (!q.ok && q.why === 'sold-out') { this.clock.day++; continue; } if (!q.ok) throw new Error(`買不到 ${i}：${q.why}`); } return; }
    const g = i.startsWith('thing:') ? book.get(i as `thing:${string}`)?.grow : undefined;
    if (g) { this.until(g.when); for (let k = 0; this.have(i) < n && k < 40; k++) { const node = `${i}@${k}`; this.at = Bot.place(node); this.send({ k: 'pick', ref: i, to: node }); } return; }
    this.gifted.push(i); this.say({ k: 'gain', ref: 'place:town.corner', item: i, n: n - this.have(i) });
  }
  bench(k: daily.Bench): void { const p = book.all('place').find((q) => { this.go(`place:${q.id}`); return daily.atBench(this.c, k); }); if (!p) throw new Error(`沒有工作檯 ${k}`); }
  study(ref: daily.Ref, deep = 0): void { if (daily.knows(this.s, this.who, ref)) return; const r = book.get(ref as `recipe:${string}`)!; this.satisfy(ref, r.need, deep); this.until(r.when); this.go(r.teacher); if (r.teacher.startsWith('letter:')) { const l = book.get(r.teacher as `letter:${string}`)!; this.satisfy(r.teacher, l.need, deep); this.until(l.when); this.send({ k: 'pick', ref: r.teacher }); } const q = this.send({ k: 'accept', ref }); if (!q.ok) throw new Error(`學不會 ${ref}：${q.why}`); }
  /** 把前置條件做到：先做完要先做的線、先打開它。 */
  satisfy(ref: daily.Ref, need: daily.Need[] | undefined, deep = 0): void {
    if (deep > 6) throw new Error(`前置條件繞圈：${ref}`);
    if (daily.shut(this.s, this.who, this.c, ref)) { for (const [r, l] of threads) { if (r === ref || this.me.on[r]) continue; for (const p of paths(l)) if (p.echoes.some((e) => e.k === 'open' && e.ref === ref)) { this.play(r, p.picks, deep + 1); if (!daily.shut(this.s, this.who, this.c, ref)) return; } } throw new Error(`沒有路打得開 ${ref}`); }
    for (const n of need ?? []) {
      if (daily.meets(this.s, this.who, [n], this.c)) continue;
      if ('did' in n) { const l = threads.find(([r]) => r === n.did); if (l) { const p = paths(l[1]).find((q) => !n.pick || q.picks.includes(n.pick)); if (!p) throw new Error(`沒有選項 ${n.pick}：${n.did}`); this.play(n.did, p.picks, deep + 1); } else if (n.did.startsWith('recipe:')) this.study(n.did, deep + 1); else this.say({ k: daily.kindOf(n.did) === 'letter' || daily.kindOf(n.did) === 'rumor' ? 'read' : 'been', ref: n.did }); }
      else if ('has' in n) this.get(n.has, n.n ?? 1, deep); else if ('leaf' in n) this.say({ k: 'gain', ref: 'place:town.corner', item: 'leaf', n: n.leaf }); else if ('bond' in n) this.say({ k: 'bond', ref: n.bond[0], n: n.bond[1] });
      else if ('wears' in n) { this.get(n.wears as daily.Item, 1, deep); this.send({ k: 'equip', ref: n.wears }); } else if ('with' in n) { this.go(n.with); this.send({ k: 'party', ref: n.with, pick: 'join' }); }
      if (!daily.meets(this.s, this.who, [n], this.c)) throw new Error(`滿足不了條件 ${JSON.stringify(n)}：${ref}`);
    }
  }
  /** 從接下到做完。picks 是每個抉擇選哪一個。回傳走過的拍。 */
  play(ref: daily.Ref, picks: string[], deep = 0): string[] {
    const l = threads.find(([r]) => r === ref)![1], choose = [...picks], walked: string[] = []; if (this.me.done[ref]) return walked; this.satisfy(ref, l.need, deep);
    const must = (r: daily.Result, what: string): void => { if (!r.ok) throw new Error(`${ref} ${what}：${r.why}（第 ${this.clock.day} 天 ${this.clock.hour.toFixed(1)} 點）`); };
    if (l.kind === 'legend') { this.say({ k: 'heard', ref, n: 0 }); this.say({ k: 'heard', ref, n: 1 }); } this.until(l.when); this.go((l as daily.Quest).board ?? l.who); must(this.send({ k: 'accept', ref }), '接不到');
    for (let i = 0; this.me.on[ref] && i < 60; i++) {
      const b = l.beats.find((q) => q.id === this.me.on[ref]!.beat)!, at = daily.placeOf(l, b); walked.push(b.id);
      if (b.do === 'give' || (b.do === 'mend' && b.what)) this.get(b.what as daily.Item, b.n ?? 1, deep); this.ready(b.need, deep); this.until(b.when); if (at) this.go(at); const pick = Array.isArray(b.next) ? choose.shift() : undefined; if (pick) { this.ready((b.next as daily.Option[]).find((o) => o.id === pick)!.need, deep); if (at) this.go(at); }
      if (b.do === 'fight' || b.do === 'spare') for (let k = 0; k < (b.n ?? 1); k++) must(this.say({ k: b.do === 'fight' ? 'fell' : 'spare', ref: b.what! }), b.id);
      else if (b.do === 'make') { const r = book.all('recipe').find((q) => q.out[0] === b.what)!; if (!r) throw new Error(`${ref} ${b.id}：沒有配方做得出 ${b.what}`); this.study(`recipe:${r.id}`, deep); for (let k = 0; k < 20 && this.me.on[ref]?.beat === b.id; k++) { for (const [x, m] of r.in) this.get(x, m, deep); this.bench(r.at); must(this.send({ k: 'make', ref: `recipe:${r.id}` }), b.id); } }
      else if (b.do === 'try' && b.how) must(this.send({ k: 'emote', ref, pick: b.how }), b.id); else if (b.do === 'go') this.tick();
      else if (b.do === 'guard' || b.do === 'wait') { must(this.send({ k: 'beat', ref }), b.id); this.wait((b.n ?? 1) + 0.1); this.tick(); }
      else must(this.send({ k: 'beat', ref, ...(pick ? { pick } : {}) }), b.id);
      if (this.me.on[ref]?.beat === b.id && !(Array.isArray(b.next) && b.next.some((o) => o.to === b.id))) throw new Error(`${ref} 卡在「${b.id}」`);
    }
    if (this.me.on[ref]) throw new Error(`${ref} 走了 60 拍還沒結束`); return walked;
  }
  ready(need: daily.Need[] | undefined, deep: number): void { if (need?.length) this.satisfy('place:town.corner', need, deep + 1); }
}
export interface Path { picks: string[]; beats: daily.Beat[]; echoes: daily.Echo[] }
/** 一條線從頭到尾的每一種走法。 */
export function paths(l: daily.Thread, max = 200): Path[] {
  const out: Path[] = [], go = (id: string, p: Path, been: string[]): void => { const b = l.beats.find((q) => q.id === id); if (!b || been.includes(id) || out.length >= max) return; const q: Path = { picks: p.picks, beats: [...p.beats, b], echoes: [...p.echoes, ...(b.after ?? [])] }, next = (to: string | null, r: Path): void => { if (to === null) out.push({ ...r, echoes: [...r.echoes, ...l.after] }); else go(to, r, [...been, id]); }; if (Array.isArray(b.next)) for (const o of b.next) next(o.to, { ...q, picks: [...q.picks, o.id], echoes: [...q.echoes, ...(o.after ?? [])] }); else next(b.next, q); };
  go(l.beats[0].id, { picks: [], beats: [], echoes: [] }, []); return out;
}
