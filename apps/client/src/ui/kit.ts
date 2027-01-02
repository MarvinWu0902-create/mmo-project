import { daily } from '@hengmu/core';
import type { Port } from '../daily/port.ts';
import type { Settings } from '../game/settings.ts';
import type { Host } from './host.ts';
import { icon } from './icons.ts';
import { feel, gearIcon, QUIRK, TRIM, worn } from './words.ts';

export type PageId = 'self' | 'bag' | 'arts' | 'quests' | 'legends' | 'folk' | 'trade' | 'prefs';
type Kid = Node | string | null | undefined | false;
/** 一小段畫面：`h('button.cell on', { title: '…' }, 子節點…)`。on 開頭的是事件。 */
export function h<T extends HTMLElement = HTMLElement>(spec: string, prop: Record<string, unknown> | null = null, ...kids: (Kid | Kid[])[]): T {
  const [tag, ...cls] = spec.split('.'), e = document.createElement(tag || 'div') as unknown as T; if (cls.length) e.className = cls.join(' '); if (tag === 'button') (e as unknown as HTMLButtonElement).type = 'button';
  for (const [k, v] of Object.entries(prop ?? {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'key') e.dataset.key = String(v); else if (k === 'style') e.style.cssText = String(v); else e.setAttribute(k, v === true ? '' : String(v)); }
  e.append(...kids.flat().filter((q): q is Node | string => !!q)); return e;
}
/** 記在這台機器上的小事：視窗位置、追蹤中的、隨身格、格子怎麼排、自己寫的話。不影響規則，換機器就重來。 */
export interface Memo { at: Partial<Record<PageId, [number, number]>>; last: PageId; track: daily.Ref[]; fold: boolean; pocket: (daily.Item | null)[]; cells: ({ item: daily.Item; n: number } | null)[]; words: Record<string, string>; stamps: { x: number; z: number }[]; shop: daily.Ref | null; seen: string[] }
const KEY = 'hengmu-ui';
export function recall(): Memo {
  const m: Memo = { at: {}, last: 'bag', track: [], fold: false, pocket: [null, null, null, null], cells: [], words: {}, stamps: [], shop: null, seen: [] };
  try { const r = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Memo>; for (const k of Object.keys(m) as (keyof Memo)[]) if (r[k] !== undefined && Array.isArray(r[k]) === Array.isArray(m[k])) (m as unknown as Record<string, unknown>)[k] = r[k]; } catch { /* 從頭記起 */ }
  return m;
}
export function keepMemo(m: Memo): void { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* 只在這次有效 */ } }

/** 每一頁畫的時候拿得到的東西。 */
export interface Ctx {
  port: Port | null; host: Host; memo: Memo; keep(): void; redraw(): void; open(id: PageId, arg?: Arg): void; /** 在這一頁底下說一句話。 */ say(text: string, bad?: boolean): void; send(w: daily.Wish, then?: () => void): void;
  /** 這一頁目前的狀態：選了哪一項、哪個分頁。 */ at: Record<string, string>; arg: Arg; readonly set: Settings;
}
export interface Arg { ref?: daily.Ref; at?: daily.Ref; bench?: daily.Bench; board?: daily.Ref }

export const thing = (b: daily.Book, i: daily.Ref): daily.Thing | undefined => (i.startsWith('thing:') ? b.get(i as `thing:${string}`) : undefined);
export const gear = (b: daily.Book, i: daily.Ref): daily.Gear | undefined => (i.startsWith('gear:') ? b.get(i as `gear:${string}`) : undefined);
/** 任何一件內容的名字。 */
export function name(b: daily.Book, r: daily.Ref): string { const e = b.get(r as `thing:${string}`) as { name?: string; title?: string } | undefined; return e?.name ?? e?.title ?? (r.startsWith('person:') ? '一位居民' : '說不出名字的東西'); }
export function pic(b: daily.Book, i: daily.Ref): SVGSVGElement { const t = thing(b, i), g = gear(b, i); return g ? icon(gearIcon(g), g.look.tint) : icon(t?.icon ?? 'bag', t?.tint ?? 36); }

/** 什麼東西放哪個分頁。 */
export type Sort = '材料' | '吃的' | '工具' | '紀念';
export function sortOf(b: daily.Book, i: daily.Item): Sort { if (gear(b, i)) return '工具'; const u = thing(b, i)?.uses ?? [], has = (...k: string[]) => u.some((q) => k.includes(q.k)); return has('eat') ? '吃的' : has('mend', 'light', 'lure') ? '工具' : has('craft') ? '材料' : '紀念'; }
/** 用得上的地方。還不知道的只說一半，讓人想去問。 */
export function uses(c: Ctx, i: daily.Item): string[] {
  const b = c.port!.book, v = c.port!.view(), t = thing(b, i); if (!t) return [];
  const knows = (r: daily.Ref) => r in v.did || r in v.bond;
  return [...new Set(t.uses.map((u): string => {
    switch (u.k) {
      case 'eat': return `吃了會好一點${u.warm ? `，身子暖 ${u.warm} 個鐘頭` : ''}。`;
      case 'craft': return u.for in v.did ? `做${name(b, u.for)}用得上。` : '有人會拿它做東西，你還沒學會。';
      case 'gift': return knows(u.to) ? `${name(b, u.to)}會喜歡。` : '有一個人看到它會很高興。';
      case 'mend': return `修得好身上的${{ blade: '劍', coat: '衣服', hands: '手套', feet: '鞋', wing: '葉翼', charm: '佩件' }[u.slot]}。`;
      case 'light': return `點起來，亮 ${u.hours} 個鐘頭。`; case 'lure': return '放在地上，會有東西聞著過來。';
      case 'swap': return knows(u.with) ? `${name(b, u.with)}願意拿東西跟你換。` : '有人願意拿東西換它。'; case 'read': return '上面有字。'; case 'show': return '拿給對的人看，他會想起什麼。';
    }
  }))];
}
/** 右鍵或按兩下：這樣東西最常做的事。 */
export function common(c: Ctx, i: daily.Item): { label: string; wish: daily.Wish } | null {
  const b = c.port!.book; if (gear(b, i)) return { label: '換上', wish: { k: 'equip', ref: i } }; const u = thing(b, i)?.uses.find((q) => ['eat', 'mend', 'light', 'lure', 'read'].includes(q.k));
  return u ? { label: { eat: '吃', mend: '拿來修', light: '點起來', lure: '放下', read: '讀' }[u.k as 'eat'], wish: { k: 'use', ref: i, ...(u.k === 'mend' ? { to: u.slot } : {}) } } : null;
}

// ---- 浮出來的說明：停 0.3 秒才出現
let card: HTMLElement | null = null, wait = 0;
export function hideCard(): void { clearTimeout(wait); card?.remove(); card = null; }
export function hover(e: HTMLElement, make: () => HTMLElement): void {
  const show = (ms: number) => { hideCard(); wait = window.setTimeout(() => { if (!e.isConnected) return; card = make(); card.classList.add('card'); document.getElementById('papers')!.append(card); const r = e.getBoundingClientRect(), w = card.offsetWidth, t = card.offsetHeight; card.style.left = `${Math.max(8, r.right + 8 + w > innerWidth ? r.left - w - 8 : r.right + 8)}px`; card.style.top = `${Math.max(8, Math.min(innerHeight - t - 8, r.top - 6))}px`; }, ms); };
  e.addEventListener('pointerenter', () => show(300)); e.addEventListener('focus', () => { if (e.matches(':focus-visible')) show(300); }); for (const k of ['pointerleave', 'blur', 'pointerdown']) e.addEventListener(k, hideCard);
}
/** 一樣東西的說明卡。 */
export function about(c: Ctx, i: daily.Item, more: Kid[] = [], /** 架上全新的，不是身上那一件。 */ fresh = false): HTMLElement {
  const b = c.port!.book, g = gear(b, i), t = thing(b, i), v = c.port!.view(), left = g && !fresh && Object.values(v.worn).find((q) => q?.gear === i)?.left;
  return h('div.about', null, h('header', null, pic(b, i), h('div', null, h('b', null, name(b, i)), h('small', null, g ? `${{ blade: '劍', coat: '衣', hands: '手', feet: '腳', wing: '葉翼', charm: '佩件' }[g.slot]}．${TRIM[g.look.trim]}${!left ? left === 0 ? `．${worn(0)}` : '' : `．${worn(left / g.wear)}`}` : sortOf(b, i)))),
    h('p', null, g?.say ?? t?.say), (g ?? t)?.from && h('p.soft', null, (g ?? t)!.from), ...(g ? [...feel(g.feel), g.quirk && QUIRK[g.quirk]] : uses(c, i)).map((q) => q && h('p.use', null, q)), ...more);
}
/** 一格。做工畫在邊上，不用發光的框。 */
export function cell(c: Ctx, i: daily.Item | null, n = 1, prop: Record<string, unknown> = {}): HTMLElement {
  if (!i) return h('div.cell.none', prop); const b = c.port!.book, g = gear(b, i), e = h(`button.cell${g ? `.${g.look.trim}` : ''}`, { 'aria-label': `${name(b, i)}${n > 1 ? ` ${n} 個` : ''}`, ...prop }, pic(b, i), n > 1 && h('i.n', null, String(n)));
  hover(e, () => about(c, i, [common(c, i) ? h('p.keys', null, `右鍵：${common(c, i)!.label}`) : null])); return e;
}
export const btn = (text: string, go: () => void, cls = '', prop: Record<string, unknown> = {}): HTMLElement => h(`button${cls && `.${cls}`}`, { onclick: go, ...prop }, text);
/** 分頁標。 */
export const tabs = (c: Ctx, k: string, names: string[], now: string): HTMLElement => h('div.tabs', { role: 'tablist' }, names.map((n) => h('button', { role: 'tab', 'aria-selected': String(n === now), key: `${k}-${n}`, onclick: () => { c.at[k] = n; c.redraw(); } }, n)));
export const blank = (title: string, text: string): HTMLElement => h('div.blank', null, h('b', null, title), h('p', null, text));
/** 一個人、一件事的固定小數：同一張紙每次都歪一樣多。 */
export const tilt = (s: string): number => { let a = 7; for (const q of s) a = (a * 31 + q.charCodeAt(0)) % 9973; return a / 9973; };
export const SLOTS = daily.SLOTS;
