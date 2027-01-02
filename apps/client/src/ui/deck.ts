import type { daily } from '@hengmu/core';
import type { Port } from '../daily/port.ts';
import { WHY } from '../daily/port.ts';
import { ACTIONS, keyName, type Settings } from '../game/settings.ts';
import type { Host } from './host.ts';
import { icon, mark, rings, svg } from './icons.ts';
import { h, hideCard, keepMemo, recall, type Arg, type Ctx, type Memo, type PageId } from './kit.ts';
import { arts, bag, folk, legends, prefs, quests, self, trade } from './pages.ts';

interface Page { title: string; pic(): SVGSVGElement; /** 幾圈年輪、哪一棵樹。 */ rings: [number, number]; /** 寬高，以字級為單位。 */ size: [number, number]; /** 預設位置 0–1。 */ at: [number, number]; draw(c: Ctx): HTMLElement[] }
const PAGES: Record<PageId, Page> = {
  self: { title: '角色與裝備', pic: () => icon('coat', 176), rings: [6, 3], size: [44, 37], at: [0.06, 0.5], draw: self }, bag: { title: '行囊', pic: () => icon('bag', 26), rings: [4, 11], size: [50, 37], at: [0.96, 0.5], draw: bag },
  arts: { title: '劍技', pic: () => icon('blade', 200), rings: [8, 5], size: [66, 38], at: [0.5, 0.45], draw: arts }, quests: { title: '委託', pic: () => icon('letter', 8), rings: [5, 17], size: [56, 38], at: [0.3, 0.5], draw: quests },
  legends: { title: '傳說手記', pic: () => icon('book', 8), rings: [9, 23], size: [66, 39], at: [0.5, 0.5], draw: legends }, folk: { title: '同伴與組織', pic: () => mark('folk', 176), rings: [7, 31], size: [56, 38], at: [0.6, 0.5], draw: folk },
  trade: { title: '價目與工作檯', pic: () => mark('scale', 36), rings: [5, 41], size: [68, 39], at: [0.5, 0.5], draw: trade }, prefs: { title: '按鍵與設定', pic: () => mark('prefs', 176), rings: [3, 47], size: [52, 39], at: [0.5, 0.5], draw: prefs },
};
export const ORDER: PageId[] = ['self', 'bag', 'arts', 'quests', 'legends', 'folk', 'trade', 'prefs'];
interface Open { id: PageId; box: HTMLElement; body: HTMLElement; word: HTMLElement; at: Record<string, string>; arg: Arg; hush: number }

/** 攤在桌上的紙：最多兩張，位置記得住，世界不會停下來等。 */
export class Deck {
  readonly root = h('div', { id: 'papers' }); readonly ribbons = h('nav', { id: 'ribbons', 'aria-label': '翻到哪一頁' }); readonly memo: Memo = recall();
  port: Port | null = null; private readonly list: Open[] = []; private readonly kept = new Map<PageId, Record<string, string>>(); private last: unknown = null;
  /** 主程式那張大紙（地圖、信、舊商店）開著沒有。 */
  sheet: () => 'map' | 'page' | null = () => null; shutSheet: () => void = () => {};
  constructor(private readonly host: Host, private readonly set: Settings) { addEventListener('resize', () => { for (const o of this.list) this.place(o); }); }
  get any(): boolean { return this.list.length > 0; }
  has(id: PageId): boolean { return this.list.some((o) => o.id === id); }
  toggle(id: PageId, arg: Arg = {}): void { if (this.has(id)) this.close(id); else this.open(id, arg); }
  open(id: PageId, arg: Arg = {}): void {
    this.shutSheet(); const was = this.list.find((o) => o.id === id);
    if (was) { was.arg = arg; if (arg.ref) was.at.pick = arg.ref; this.raise(was); this.paint(was); return; }
    while (this.list.length > 1) this.drop(this.list[0]!);
    const p = PAGES[id], [n, seed] = p.rings, word = h('p.word', { role: 'status' }), body = h('div.sheet');
    const stamp = h('div.stamp', { title: '拖著這裡移動' }, svg(rings(seed, n), '0 0 100 100', 'rings'), p.pic());
    const head = h('header', null, h('h2', null, p.title), h('button.shut', { 'aria-label': `闔上${p.title}`, onclick: () => this.close(id) }, '闔上', h('kbd', null, 'Esc')));
    const box = h(`section.paper.${id}`, { role: 'dialog', 'aria-label': p.title, style: `--w:${p.size[0]}em;--h:${p.size[1]}em`, onpointerdown: () => this.raise(o) }, stamp, head, body, word), o: Open = { id, box, body, word, arg, at: this.kept.get(id) ?? {}, hush: 0 };
    if (arg.ref) o.at.pick = arg.ref; this.kept.set(id, o.at); this.drag(o, [stamp, head]); this.list.push(o); this.root.append(box); this.tags(); this.paint(o); this.place(o);
    this.memo.last = id; keepMemo(this.memo); this.host.sound('page', 0.5); this.host.grab(true);
  }
  close(id?: PageId): void { const o = id ? this.list.find((q) => q.id === id) : this.list.at(-1); if (!o) return; this.drop(o); this.host.sound('page', 0.35); this.tags(); if (!this.any) this.host.grab(false); }
  closeAll(quiet = false): void { if (!this.any) return; while (this.list.length) this.drop(this.list[0]!); if (!quiet) this.host.sound('page', 0.35); this.tags(); this.host.grab(false); }
  private drop(o: Open): void { hideCard(); clearTimeout(o.hush); const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); o.box.remove(); }
  private raise(o: Open): void { if (this.list.at(-1) === o) return; this.list.splice(this.list.indexOf(o), 1); this.list.push(o); this.list.forEach((q, i) => { q.box.style.zIndex = String(i); }); }
  /** 視窗變小時自己縮回畫面裡，不壓到上緣的書籤。 */
  private place(o: Open): void {
    const top = this.ribbons.offsetHeight + 14, w = o.box.offsetWidth, t = o.box.offsetHeight, [x, y] = this.memo.at[o.id] ?? PAGES[o.id].at;
    o.box.style.left = `${Math.round(Math.max(0, innerWidth - w) * x)}px`; o.box.style.top = `${Math.round(top + Math.max(0, innerHeight - t - top - 10) * y)}px`;
  }
  private drag(o: Open, by: HTMLElement[]): void {
    for (const e of by) e.addEventListener('pointerdown', (d) => {
      if ((d.target as HTMLElement).closest('button') || d.button) return; const r = o.box.getBoundingClientRect(), x0 = d.clientX - r.left, y0 = d.clientY - r.top, top = this.ribbons.offsetHeight + 14; e.setPointerCapture(d.pointerId); o.box.classList.add('held');
      const move = (q: PointerEvent) => { const fx = innerWidth - r.width, fy = innerHeight - r.height - top - 10, k = (v: number, f: number) => (f > 1 ? Math.min(1, Math.max(0, v / f)) : 0.5); this.memo.at[o.id] = [k(q.clientX - x0, fx), k(q.clientY - y0 - top, fy)]; this.place(o); };
      const up = () => { e.removeEventListener('pointermove', move); o.box.classList.remove('held'); keepMemo(this.memo); }; e.addEventListener('pointermove', move); e.addEventListener('pointerup', up, { once: true }); e.addEventListener('pointercancel', up, { once: true });
    });
  }
  /** 重畫一頁。捲到哪裡、游標停在哪顆按鈕，都留著；正在寫字就先不動。 */
  private paint(o: Open): void {
    const act = document.activeElement as HTMLElement | null, mine = !!act && o.body.contains(act); if (mine && act instanceof HTMLTextAreaElement) return; hideCard();
    const key = mine ? act.dataset.key : undefined, scroll = [...o.body.querySelectorAll<HTMLElement>('[data-scroll]')].map((e) => [e.dataset.scroll!, e.scrollTop] as const);
    o.body.replaceChildren(...PAGES[o.id].draw(this.ctx(o))); for (const [k, y] of scroll) { const e = o.body.querySelector<HTMLElement>(`[data-scroll="${k}"]`); if (e) e.scrollTop = y; }
    if (key) o.body.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  }
  private ctx(o: Open): Ctx {
    const say = (text: string, bad = false): void => { o.word.textContent = text; o.word.classList.toggle('bad', bad); clearTimeout(o.hush); o.hush = window.setTimeout(() => { o.word.textContent = ''; }, 2600 + text.length * 90); };
    return { port: this.port, host: this.host, memo: this.memo, keep: () => keepMemo(this.memo), redraw: () => this.paint(o), open: (id, arg) => this.open(id, arg), at: o.at, arg: o.arg, set: this.set, say,
      send: (w: daily.Wish, then) => { if (!this.port) return; void this.port.send(w).then((r) => { if (!r.ok) { say(WHY[r.why], true); this.host.sound('lid', 0.25); } else then?.(); this.update(true); }); } };
  }
  /** 世界變了就重畫開著的頁。 */
  update(force = false): void { const v = this.port?.view() ?? null; if (!force && v === this.last) return; this.last = v; for (const o of this.list) if (force || o.id !== 'prefs') this.paint(o); }

  refresh(): void { for (const o of this.list) this.paint(o); }

  /** 上緣的書籤：滑鼠放開時才出現，每一條寫著自己的鍵。 */
  tags(): void {
    const s = this.sheet(), on = this.any || !!s; this.ribbons.classList.toggle('on', on); document.body.classList.toggle('papers', on); if (!on) return;
    const one = (id: PageId | 'map', title: string, p: SVGSVGElement, open: boolean, go: () => void) => h(`button${open ? '.on' : ''}`, { 'aria-pressed': String(open), onclick: go }, p, h('span', null, title), this.set.keys[id] && h('kbd', null, keyName(this.set.keys[id])));
    const SHORT: Partial<Record<PageId, string>> = { trade: '價目', prefs: '設定', self: '裝備', folk: '同伴', legends: '手記' };
    const all = ORDER.map((id) => one(id, SHORT[id] ?? PAGES[id].title, PAGES[id].pic(), this.has(id), () => this.toggle(id)));
    all.splice(5, 0, one('map', ACTIONS.map, icon('map', 40), s === 'map', () => { if (this.sheet() === 'map') this.shutSheet(); else { this.closeAll(true); this.host.chart(); } })); this.ribbons.replaceChildren(...all);
  }
  /** 方向鍵移到那個方向最近的一項。 */
  walk(code: string): boolean {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[code]; if (!d || !this.any) return false;
    const top = this.list.at(-1)!.box, all = [...top.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea')].filter((e) => e.offsetParent), me = document.activeElement as HTMLElement | null;
    if (!me || !top.contains(me) || me === top) { all.find((e) => e.closest('.sheet'))?.focus(); return true; } if (me instanceof HTMLInputElement && me.type === 'range' && d[0]) return false;
    const mid = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] as const; }, [x, y] = mid(me); let best: HTMLElement | null = null, far = Infinity;
    for (const e of all) { if (e === me) continue; const [a, b] = mid(e), f = (a - x) * d[0]! + (b - y) * d[1]!, s = Math.abs((a - x) * d[1]!) + Math.abs((b - y) * d[0]!); if (f > 3 && f + s * 2.2 < far) { far = f + s * 2.2; best = e; } }
    best?.focus(); best?.scrollIntoView({ block: 'nearest' }); return true;
  }
}
