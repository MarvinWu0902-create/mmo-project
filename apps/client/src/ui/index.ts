import type { daily } from '@hengmu/core';
import { type Port, WHY } from '../daily/port.ts';
import { keyName, type Action, type Settings } from '../game/settings.ts';
import { Deck, ORDER } from './deck.ts';
import type { Channel, Host } from './host.ts';
import { Hud } from './hud.ts';
import { common, keepMemo, name, type Arg, type PageId } from './kit.ts';
import { marks } from './marks.ts';
import './ui.css';

/** 電腦上的整套介面。主程式只認這個類別；手機不載入。 */
export class Face {
  readonly deck: Deck; readonly hud: Hud; private port: Port | null = null; private off = () => {}; private said = 0;
  constructor(private readonly host: Host, private readonly set: Settings) {
    this.deck = new Deck(host, set); document.body.append(this.deck.ribbons, this.deck.root);
    this.hud = new Hud(document.getElementById('hud')!, host, this.deck, set, document.getElementById('errand')!); this.hud.use = (i) => this.item(i);
  }
  get any(): boolean { return this.deck.any; }
  /** 接上世界。單機是 local.ts，連線版換一個。 */
  mount(port: Port): void { this.off(); this.port = this.deck.port = this.hud.port = port; this.off = port.on((f) => this.hear(f)); this.hud.keys(); this.deck.update(true); }
  tick(dt: number): void { this.hud.tick(dt); this.deck.update(); }
  open(id: PageId, arg: Arg = {}): void { this.deck.open(id, arg); }
  /** 被攻擊：把紙收起來，手空出來。 */
  flee(): boolean { const was = this.deck.any; this.deck.closeAll(true); return was; }
  log(c: Channel, who: string, text: string): void { this.hud.say(c, who, text); }
  /** 設定改了。 */
  changed(): void { this.hud.keys(); this.deck.tags(); this.deck.refresh(); }
  /** 按下一個動作。回傳 true 表示這一下是給介面的。 */
  press(a: Action, at = performance.now()): boolean {
    if ((ORDER as string[]).includes(a)) { const near = a === 'trade' ? this.host.near?.() : null; this.deck.toggle(a as PageId, near?.shop ? { at: near.shop } : near?.bench ? { bench: near.bench } : {}); return true; }
    switch (a) {
      case 'free': if (this.deck.any) this.deck.closeAll(); else this.deck.open(this.deck.memo.last); return true;
      case 'chat': this.hud.write(); return true; case 'emote': this.hud.spin(true, at); return true;
      case 'item5': case 'item6': case 'item7': case 'item8': this.item(Number(a[4]) - 5); return true;
      case 'art1': case 'art2': case 'art3': case 'art4': if (!this.host.now().armed) this.hint(this.host.now().outside ? `劍還在鞘裡。按 ${keyName(this.set.keys.draw)} 拔劍。` : '城裡不拔劍。出了城門，劍技才用得上。'); return false;
      case 'dodge': if (!this.host.now().armed && this.set.keys.jump !== this.set.keys.dodge && this.set.keys.dodge !== 'Space') this.hint('收著劍的時候，用走的就好。拔了劍才會閃。'); return false;
      case 'rest': if (!this.host.rest?.()) this.hint('這裡不好坐。找張椅子，或是營火邊。'); return true;
      case 'swap': if (!this.host.swap?.()) this.hint('沒有人可以換手。'); return true;
      default: return false;
    }
  }
  private hint(text: string): void { const t = performance.now(); if (t - this.said < 2500) return; this.said = t; this.host.note(text); }
  private item(i: number): void {
    const it = this.deck.memo.pocket[i], p = this.port; if (!it || !p) { this.hint(`這一格還空著。按 ${keyName(this.set.keys.bag)} 打開行囊，挑一樣放上來。`); return; }
    const k = common({ port: p } as Parameters<typeof common>[0], it); if (!k) { this.hint('這樣東西，現在自己用不上。'); return; } void p.send(k.wish).then((r) => { if (!r.ok) this.host.note(WHY[r.why]); });
  }
  /** 打開地圖之前：把圈和章準備好。 */
  chart(): void { const v = this.port?.view(); marks.circles = (v?.doing ?? []).flatMap((q) => (q.area ? [{ ...q.area, name: q.name }] : [])); marks.stamps = this.deck.memo.stamps; }
  /** 在腳下蓋一個章；蓋過的地方再蓋一次就是擦掉。地圖還不會畫章的時候回 null。 */
  stamp(x: number, z: number): string | null { const l = this.deck.memo.stamps, i = l.findIndex((q) => Math.hypot(q.x - x, q.z - z) < 12); if (!marks.ready) return null; if (i >= 0) l.splice(i, 1); else l.push({ x: Math.round(x), z: Math.round(z) }); keepMemo(this.deck.memo); return i >= 0 ? '擦掉了。' : '蓋好了。'; }
  get canStamp(): boolean { return marks.ready; }
  /** 發生的事寫進街談，紙上的字自己會變。 */
  private hear(f: daily.Fact): void {
    const b = this.port!.book, me = (t: string) => this.hud.say('me', '', t);
    if (f.k === 'moves') for (const m of f.moves) { if (!m.to.startsWith('bag:') && !(m.from.startsWith('bag:') && m.thing === 'leaf')) continue; if (m.from.startsWith('worn:') || f.why === 'open') continue; if (m.thing === 'leaf') me(m.to.startsWith('bag:') ? `收到 ${m.n} 枚銅葉。` : `花掉 ${m.n} 枚銅葉。`); else me(`得到${name(b, m.thing)}${m.n > 1 ? `，${m.n} 個` : ''}。`); }
    else if (f.k === 'on') { const t = this.deck.memo; if (t.track.length < 3 && !t.track.includes(f.ref)) { t.track.push(f.ref); keepMemo(t); } me(`接下了「${name(b, f.ref)}」。`); }
    else if (f.k === 'off') this.forget(f.ref); else if (f.k === 'end') { this.forget(f.ref); me(`「${name(b, f.ref)}」有了結果。`); }
    else if (f.k === 'party') this.hud.say('side', '', `${name(b, f.ref)}${f.join ? '跟你一起走。' : '先走了。'}`);
  }
  private forget(r: daily.Ref): void { const t = this.deck.memo; t.track = t.track.filter((q) => q !== r); keepMemo(t); }
}
