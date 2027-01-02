import { JOB_NAMES, PARCELS, SHOP_TALK } from '@hengmu/content';
import type { Citizen, City, daily, Parcel, Resident, Room, Town } from '@hengmu/core';
import type { Ui } from './town.ts';
import { full, label, type Purse } from './purse.ts';
import { WHY } from '../daily/port.ts';

/** 店、跑腿與送禮要跟街角借的手。 */
export interface Counterpart {
  town: Town; city: City; who: ReadonlyMap<string, Citizen>; purse: Purse; ui: Ui; /** 手上的包裹。 */ held(): Parcel | null; hold(p: Parcel | null): void;
  coin(): void; mark(k: string): void; store(): void; voice(r: Resident): void; refuses(c: Citizen): boolean; nameOf(id: string): string; resident(id: string): Resident;
  /** 他開口說的話。 */ tell(id: string, mood: number, text: string[]): void; /** 收禮的反應，交情一併記下。 */ thanks(id: string, item: string): string[]; cheer(id: string): void;
}
export function row(label: string, note: string, right: string, go: (() => void) | null): HTMLElement {
  const b = document.createElement('button'), a = document.createElement('span'), s = document.createElement('small'), r = document.createElement('b');
  b.type = 'button'; b.className = 'row'; a.textContent = label; s.textContent = note; r.textContent = right; a.append(s); b.append(a, r);
  if (go) b.onclick = (e) => { e.stopPropagation(); go(); }; else b.disabled = true;
  return b;
}
export function text(s: string, cls = ''): HTMLElement { const p = document.createElement('p'); p.textContent = s; p.className = cls; return p; }

/** 買賣、跑腿、送禮。錢與東西一律送意圖給帳房，這裡只翻成畫面。 */
export class Trade {
  private readonly jobs = new Map<string, { item: string; to: string; room: boolean; pay: number; label: string; until: number }>();
  constructor(private readonly h: Counterpart) {}
  private get port(): Purse['port'] { return this.h.purse.port; }
  /** 架上的貨：買不起的也擺出來，看得到差幾枚。 */
  wares(at: daily.Ref, again: (say: string) => void, only?: (item: string) => boolean): HTMLElement[] {
    const { h } = this, book = this.port.book, coins = h.purse.coins, good = (w: daily.Ware) => label(book, w.item), list = this.port.shelf(at).filter((w) => !only || only(w.item));
    const buy = list.map((w) => { const g = good(w), poor = coins < w.price; return row(g.name, w.no === 'sold-out' ? '今天的賣完了。' : w.left !== null && w.left < 4 ? `${g.say}（剩 ${w.left}）` : g.say, poor && !w.no ? `${w.price}　差 ${w.price - coins}` : `${w.price}`, poor || w.no ? null : () => { const r = this.port.now({ k: 'buy', ref: w.item, to: at }); if (!r.ok) { h.ui.note(WHY[r.why], 0); return; } h.coin(); h.mark('buy'); again(['拿好，別摔了。', '謝謝惠顧。', '眼光不錯。'][h.purse.coins % 3]!); }); });
    const place = book.get(at as `place:${string}`), sell = this.port.view().bag.flatMap(({ item, n }) => { const e = item.startsWith('gear:') ? book.get(item as `gear:${string}`) : book.get(item as `thing:${string}`); if (!e || !place?.shop || !(e.buys ?? []).some((q) => q === place.shop || q === place.id)) return []; const pay = e.sold?.length ? Math.floor(e.price / 2) : e.price; return pay ? [row(`賣掉${e.name}`, `${e.say}（身上有 ${n}）`, `得 ${pay}`, () => { const r = this.port.now({ k: 'sell', ref: item, to: at }); if (!r.ok) { h.ui.note(WHY[r.why], 0); return; } h.coin(); again('這個我收。還有的話再拿來。'); })] : []; });
    return [...buy, ...sell];
  }
  shop(id: string): void {
    const { h } = this, room = h.city.rooms.find((r) => r.id === id)!, keeper = h.town.residents.find((r) => h.who.get(r.id)?.keeper === id), here = keeper?.act === 'tend'; h.mark('shop');
    const due = h.held()?.room && h.held()!.to === id ? h.held()! : null; if (!here && due) { this.leave(`老闆不在。你把${due.item}放在櫃檯上，旁邊壓著說好的`); return; }
    if (!here) { h.ui.note(room.kind === 'home' ? '桌上留著一張字條：「去買東西，馬上回來。」' : '老闆不在，櫃檯上蓋著一塊布。白天再來。', 0); return; }
    if (keeper) h.voice(keeper); const c = h.who.get(keeper!.id)!; if (h.refuses(c)) return; h.purse.meet(c.id);
    // 電腦版有整套價目表；沒有待交的包裹時直接翻開它
    if (!due && h.ui.open?.('trade', { at: `place:${id}` })) { this.hint(room, c); return; }
    const draw = (say: string): void => {
      const nodes: HTMLElement[] = [text(`${c.name}：「${say}」`), text(`身上有 ${h.purse.coins} 枚銅葉`, 'coins')], p = h.held(); let shut = (): void => {};
      if (p?.room && p.to === id) nodes.push(row(`交出${p.item}`, '你送到了', `得 ${p.pay}`, () => { shut(); this.deliver(c.id); }));
      nodes.push(...this.wares(`place:${id}`, (s) => { shut(); draw(s); }));
      if (!h.held()) nodes.push(this.job(room, c, () => shut()));
      shut = h.ui.sheet(room.name, nodes);
    };
    draw(SHOP_TALK[room.kind] ?? '慢慢看。');
  }
  /** 翻開價目表時，跑腿改由老闆開口。 */
  private hint(room: Room, c: Citizen): void { if (this.h.held()) return; const e = this.errand(room, c); this.h.ui.note(`${c.name}：「${e.item}要送到${e.label}，${e.pay} 枚銅葉。要接就跟我說一聲。」`, 0); }
  job(room: Room, c: Citizen, shut: () => void): HTMLElement { const { h } = this, e = this.errand(room, c); return row(`接跑腿：${e.item}`, `送到${e.label}`, `賺 ${e.pay}`, () => { h.hold({ item: e.item, from: room.id, to: e.to, room: e.room, pay: e.pay }); h.mark('errand'); h.store(); shut(); h.ui.note(`收下了${e.item}。左上角的箭頭會指出方向。`, 2); }); }
  /** 每家店同一時間只有一件跑腿，過一陣子才換。 */
  private errand(from: Room, c: Citizen) {
    const { h } = this, old = this.jobs.get(from.id); if (old && h.town.time < old.until) return old;
    const r = h.town.rng, room = r.next() < 0.55, shops = h.city.rooms.filter((q) => q.id !== from.id && q.keeper && q.kind !== 'home'), q = r.pick(shops), friend = h.who.get(r.next() < 0.5 ? c.friend : r.pick([...h.who.keys()]))!, far = room ? [q.x0, q.z0] : [friend.home.x, friend.home.z];
    const e = { item: r.pick(PARCELS), to: room ? q.id : friend.id, room, pay: 3 + Math.round(Math.hypot(far[0]! - from.x0, far[1]! - from.z0) / 22), label: room ? `${q.name}的櫃檯` : `${friend.name}（${JOB_NAMES[friend.job]}）手上`, until: h.town.time + 400 }; this.jobs.set(from.id, e); return e;
  }
  private paid(): Parcel { const { h } = this, p = h.held()!; h.hold(null); this.jobs.delete(p.from); h.purse.earn(p.pay, h.purse.odd(`run-${p.from}-${p.to}`)); h.purse.runs++; h.purse.save(); h.store(); h.coin(); h.mark('errand'); return p; }
  deliver(id: string): void { const p = this.paid(); this.h.purse.warm(id, 1); this.h.tell(id, 2, [`${p.item}？太好了，我等了一整天。`, `這是說好的 ${p.pay} 枚銅葉。路上辛苦了。`]); }
  /** 收件人不在或睡了，東西留下，照樣拿到報酬。 */
  leave(say: string): void { const p = this.paid(); if (!p.room) this.h.purse.warm(p.to, 1); this.h.ui.note(`${say} ${p.pay} 枚銅葉。`); }
  gift(id: string): void {
    const { h } = this, shut = h.ui.sheet(`送什麼給${h.nameOf(id)}？`, this.port.view().bag.map(({ item, n }) => { const g = label(this.port.book, item); return row(g.name, g.say, `有 ${n}`, () => {
      shut(); const r = this.port.now({ k: 'give', ref: full(item), to: `person:${id}` }); if (!r.ok) { h.ui.note(WHY[r.why], 0); return; }
      const said = h.thanks(id, item); h.mark('gift'); h.cheer(id); h.tell(id, 2, said);
    }); }));
  }
}
