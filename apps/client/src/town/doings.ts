import { daily, posted, ready, torn, type Resident, type V3 } from '@hengmu/core';
import * as THREE from 'three';
import { WHY } from '../daily/port.ts';
import type { Purse } from './purse.ts';
import { row, text } from './trade.ts';
import type { Reach } from './nookview.ts';

/** 委託、傳說與有名有姓的人，要跟街角借的手。 */
export interface Stagehand {
  purse: Purse; /** 第幾天、幾點、天氣。 */ clock(): daily.Ctx['clock']; at(): V3; where(key: string): V3 | null; /** 眼前一步的地方。 */ front(): THREE.Vector3; ground(x: number, z: number): number;
  note(t: string): void; page(title: string, text: string[]): void; sheet(title: string, nodes: HTMLElement[]): () => void; open(page: 'trade' | 'quests', arg: { at?: daily.Ref; board?: daily.Ref }): boolean;
  /** 讓他開口；done 是聽完之後。 */ speak(id: string, mood: number, text: string[], done?: () => void): boolean; near(id: string): Resident | null; tap(at: THREE.Vector3, low: boolean, run: () => void): void; chime(): void; /** 說完話之後，多一個可以做的事。 */ offer(id: string, label: string, go: () => void): void;
}
/** 醒來那天就貼著、一直留到你去接的那一張：沒有人會替你補自己的名字。 */
const FIRST = 'gate.first-line', BOARD: daily.Ref = 'place:town.board';
const HOW: Record<daily.EmoteId, string> = { wave: '揮揮手', bow: '彎腰行禮', knock: '敲兩下', clap: '拍拍手', point: '用手指著它', sit: '坐下來', dance: '跳一段', hush: '示意安靜', shrug: '聳聳肩', cheer: '喊出來', cry: '不忍著', raise: '舉起手' };
const DO: Record<daily.Verb, string> = { go: '看看四周', talk: '問一問', look: '看清楚', take: '拿起來', give: '交出去', make: '動手做', fight: '', spare: '', guard: '在這裡守著', wait: '在這裡等', listen: '靜下來聽', search: '找一找', mend: '修好它', try: '試試看', choose: '想一想要怎麼做' };
type Fresh = { mood: number; text: string[]; done?: () => void };

/** 一條線在街上怎麼走：在對的地方伸手、跟對的人開口，世界就往前一拍。 */
export class Doings {
  constructor(private readonly h: Stagehand) { h.purse.port.on((f) => this.hear(f)); }
  private get port(): Purse['port'] { return this.h.purse.port; } private get book(): daily.Book { return this.port.book; }
  // ---- 布告欄 ----
  /** 這塊板子一共有哪些紙。 */
  private pool(): string[] { return (this.papers ??= this.book.all('quest').filter((q) => q.board === BOARD && q.id !== FIRST).map((q) => `quest:${q.id}`)); } private papers: string[] | null = null;
  pinned(): daily.Ref[] { const c = this.h.clock(), first = `quest:${FIRST}` as daily.Ref, list = posted(this.pool(), c.day, c.hour) as daily.Ref[]; if (!this.book.has(first) || list.includes(first)) return list; const v = this.h.purse.port.whole(); return v.done.includes(first) || v.doing.some((d) => d.ref === first) ? list : [first, ...list.slice(0, 11)]; }
  /** 今天幾點、哪一張會被別人接走。 */
  torn(): { id: string; at: number }[] { return torn(this.pool(), this.h.clock().day); }
  /** 接得到的：貼在板上、條件也成立。 */
  free(): daily.Ref[] { return this.port.view().open.filter((q) => q.board === BOARD).map((q) => q.ref); }
  board(old: () => void): void {
    if (this.h.open('quests', { board: BOARD })) return; const list = this.free(); let shut = (): void => {};
    const rows = list.map((r) => { const q = this.book.get(r as `quest:${string}`)!; return row(q.name, `${this.name(q.who)}　${q.ask[0] ?? ''}`, '讀', () => { shut(); this.paper(r, old); }); });
    shut = this.h.sheet('布告欄', [text(list.length ? '新舊疊著貼了好幾層。有幾張還沒有人接。' : '能接的都被接走了。明天會有人來貼新的。'), ...rows, row('看舊告示', '被雨淋過，字還讀得出來', '', () => { shut(); old(); })]);
  }
  private paper(r: daily.Ref, old: () => void): void { const q = this.book.get(r as `quest:${string}`)!; let shut = (): void => {}; shut = this.h.sheet(q.name, [...q.ask.map((s) => text(s)), text(`——${this.name(q.who)}`, 'coins'), row('撕下這張', '收進手記', '接下', () => { shut(); this.send({ k: 'accept', ref: r }); }), row('放回去', '', '', () => { shut(); this.board(old); })]); }
  name(r: daily.Ref): string { const k = daily.kindOf(r); if (k === 'person' || k === 'fellow') return (this.book.get(r as `person:${string}`) as { name: string } | undefined)?.name ?? '有人'; return (this.book.get(r as `place:${string}`) as { name?: string } | undefined)?.name ?? ''; }
  send(w: daily.Wish): boolean { const r = this.port.now(w); if (!r.ok) this.h.note(WHY[r.why]); return r.ok; }

  // ---- 眼前 ----
  private beats(): { ref: daily.Ref; l: daily.Thread; b: daily.Beat; at: daily.Ref | daily.Area | null }[] { const c = this.ctx(); return this.port.view().doing.flatMap((d) => { const l = daily.threadOf(c, d.ref), b = l && daily.beatOf(l, d.beat); return l && b ? [{ ref: d.ref, l, b, at: daily.placeOf(l, b) }] : []; }); }
  private ctx(): daily.Ctx { return { book: this.book, clock: this.h.clock(), at: this.h.at(), rng: null as never, where: (k) => this.h.where(k) }; }
  private body(r: daily.Ref): string | null { const k = daily.kindOf(r); return k === 'person' || k === 'fellow' ? daily.bodyOf(this.book, r) : null; }
  reach(): Reach[] {
    const out: Reach[] = [], c = this.ctx(), p = this.h.at();
    for (const { ref, l, b, at } of this.beats()) {
      if (['fight', 'spare', 'make'].includes(b.do) || (at && typeof at === 'string' && this.body(at) && !(b.do === 'try' && b.how))) continue; if (!daily.inTime(b.when, c) || (at && daily.reach(c, at))) continue;
      const q = this.port.view().doing.find((d) => d.ref === ref)!, key = typeof at === 'string' ? at : at?.near ?? null, spot = key && daily.kindOf(key) === 'nook' ? this.h.where(key) : null, pos = spot ? new THREE.Vector3(spot[0], spot[1] + 0.5, spot[2]) : this.h.front(); if ((b.do === 'wait' || b.do === 'guard') && q.until !== null && q.until > c.clock.day * 24 + c.clock.hour) continue;
      const who = b.what && this.body(b.what) ? this.h.near(this.body(b.what)!) : null, what = b.what && this.book.has(b.what) ? (this.book.get(b.what as `thing:${string}`) as { name?: string } | undefined)?.name : undefined, label = b.do === 'try' && b.how ? HOW[b.how] : b.do === 'talk' && b.what ? `問${this.name(b.what)}` : b.do === 'take' && what ? `拿${what}` : b.do === 'give' && what ? `交出${what}` : b.do === 'search' ? `找${what ?? '一找'}` : DO[b.do];
      if (who) pos.set(who.pos[0], who.pos[1] + 1.2, who.pos[2]);
      out.push({ id: `beat:${ref}`, pos, range: spot ? 4 : 9, label, go: () => { if (b.do === 'try' && b.how) { this.send({ k: 'emote', ref, pick: b.how }); return; } if (Array.isArray(b.next)) { this.choose(ref, l, b); return; } this.h.tap(pos, true, () => { this.send({ k: 'beat', ref }); }); } });
    }
    for (const q of this.book.all('letter')) { const r = `letter:${q.id}` as const; if (r in this.port.view().did || !daily.inTime(q.when, c)) continue; const place = daily.kindOf(q.at) === 'place' ? this.book.get(q.at as `place:${string}`) : undefined, s = place ? [place.x, this.h.ground(place.x, place.z) + 1, place.z] as V3 : this.h.where(q.at); if (!s || Math.hypot(s[0] - p[0], s[2] - p[2]) > (place ? Math.min(6, place.r) : 3.2)) continue; out.push({ id: r, pos: place ? this.h.front() : new THREE.Vector3(...s), range: place ? 9 : 3.6, label: { letter: '讀那封信', carving: '看刻的字', notice: '讀那張紙', diary: '翻那本日誌', list: '看那張單子' }[q.sort], go: () => this.h.tap(this.h.front(), false, () => { if (this.send({ k: 'pick', ref: r })) this.h.page(q.title, q.text); }) }); }
    return out;
  }
  private choose(ref: daily.Ref, l: daily.Thread, b: daily.Beat): void {
    const d = this.port.view().doing.find((q) => q.ref === ref); if (!d) return; let shut = (): void => {};
    shut = this.h.sheet(l.name, [text(b.hint), ...d.options.map((o) => row(o.pick, o.no ? '現在還不行。' : '', '', o.no ? null : () => { shut(); this.send({ k: 'beat', ref, pick: o.id }); }))]);
  }

  // ---- 跟人說話 ----
  /** 這個人現在有沒有要緊的話：先是手上的事，再來是要拜託你的，然後是他聽過的說法，最後才是平常的招呼。 */
  says(id: string, met: number): Fresh | null {
    const c = this.ctx(), me = (r: daily.Ref): boolean => this.body(r) === id;
    for (const { ref, l, b, at } of this.beats()) { if (typeof at !== 'string' || !me(at)) continue; if (!daily.inTime(b.when, c)) continue; if (Array.isArray(b.next)) { this.choose(ref, l, b); return { mood: 0, text: [] }; } if (['fight', 'spare', 'make', 'wait', 'guard'].includes(b.do)) continue; if (this.send({ k: 'beat', ref })) return { mood: 0, text: [] }; return null; }
    const view = this.port.view(), ask = view.open.map((q) => q).filter((q) => !q.board).map((q) => this.book.get(q.ref as `quest:${string}`)).find((q) => q && q.kind === 'quest' && me(q.who));
    if (ask && !this.heard.has(ask.id)) { this.heard.add(ask.id); return { mood: 6, text: ask.ask, done: () => this.h.offer(id, '答應他', () => { this.send({ k: 'accept', ref: `quest:${ask.id}` }); }) }; }
    // 故事沒有寫在紙上：他一開口，第一章就開始了
    for (const o of view.open) { const s = this.book.get(o.ref as `story:${string}`); if (!s || s.kind !== 'story' || !me(s.who) || !this.port.now({ k: 'accept', ref: o.ref }).ok) continue; const b = s.beats[0], at = daily.placeOf(s, b); if (typeof at === 'string' && me(at) && b.do === 'talk' && !Array.isArray(b.next)) this.send({ k: 'beat', ref: o.ref }); return { mood: 0, text: [] }; }
    const craft = [...this.book.all('art').map((q) => [`art:${q.id}` as daily.Ref, q.name, q.teacher, q.need, q.say] as const), ...this.book.all('recipe').map((q) => [`recipe:${q.id}` as daily.Ref, q.name, q.teacher, q.need, q.craft] as const)].find(([r, , t, need]) => me(t) && !(r in view.did) && this.port.meets(need) && !this.port.book.gated(r)); if (craft && met % 2 === 1 && craft[4]) return { mood: 0, text: [craft[4]], done: () => this.h.offer(id, `請教${craft[1]}`, () => { if (this.send({ k: 'accept', ref: craft[0] })) { this.h.chime(); this.h.note(`學會了「${craft[1]}」。`); } }) };
    for (const q of this.book.all('legend')) { const i = q.says.findIndex((s) => me(s.by)), r = `legend:${q.id}` as const; if (i < 0 || view.legends.some((g) => g.ref === r && g.says[i]?.text)) continue; if ((q.when && !ready(q.when, c.clock)) || !this.port.meets(q.need)) continue; return { mood: 0, text: q.says[i]!.text, done: () => { this.port.tell({ id: `ever:heard:${q.id}:${i}`, k: 'heard', ref: r, n: i }); } }; }
    const p = this.book.all('person').find((q) => q.body === id && q.lines.hail.length), f = this.book.all('fellow').find((q) => q.body === id), bond = view.bond[`person:${id}`] ?? 0;
    const pick = (l: readonly daily.Line[] | undefined): Fresh | null => { const ok = (l ?? []).filter((q) => daily.inTime(q.when, c) && this.port.meets(q.need)); const q = ok[met % Math.max(1, ok.length)]; return q ? { mood: q.mood ?? 0, text: q.text } : null; };
    if (p) return (met === 0 ? pick(p.lines.hail) : (c.clock.weather === 'rain' && met % 2 ? pick(p.lines.rain) : null) ?? ((c.clock.hour >= 20 || c.clock.hour < 5) && met % 2 ? pick(p.lines.night) : null) ?? (bond >= 6 && met % 5 === 4 ? pick(p.lines.secret) : null) ?? (bond >= 3 ? pick(p.lines.close) : null) ?? pick(p.lines.again)) ?? pick(p.lines.hail);
    return f ? pick(met % 3 === 2 ? f.lines.rest : f.lines.hail) : null;
  }
  private readonly heard = new Set<string>();

  // ---- 發生了什麼 ----
  private lines(list: readonly daily.Line[] | undefined, who: daily.Ref): void {
    for (const q of list ?? []) { if (!daily.inTime(q.when, this.ctx()) || !this.port.meets(q.need)) continue; const by = q.who ?? who; if (by === 'me') { for (const s of q.text) this.h.note(s); continue; } const id = this.body(by), r = id && this.h.near(id); if (r && this.h.speak(id, q.mood ?? 0, q.text)) continue; for (const s of q.text) this.h.note(daily.kindOf(by) === 'place' ? s : `${this.name(by)}：「${s}」`); }
  }
  private hear(f: daily.Fact): void {
    const thread = 'ref' in f ? daily.threadOf(this.ctx(), f.ref) : undefined;
    if (f.k === 'on' && thread) { this.h.chime(); const b = daily.beatOf(thread, f.beat); if (b) this.h.note(b.hint); }
    else if (f.k === 'off' && thread && 'drop' in thread) this.h.note(`${this.name(thread.who)}：「${(thread as daily.Quest).drop}」`);
    else if (f.k === 'beat' && thread) { const b = daily.beatOf(thread, f.beat)!, o = Array.isArray(b.next) ? b.next.find((q) => q.id === f.pick) : undefined; this.lines(b.say, thread.who); this.lines(o?.say, thread.who); const n = f.next ? daily.beatOf(thread, f.next) : undefined; if (n) this.h.note(n.hint); }
    else if (f.k === 'end') this.h.chime();
    else if (f.k === 'count' && f.until !== undefined && f.n === 0) this.h.note('先在這裡待著，不要走開。');
  }
}
