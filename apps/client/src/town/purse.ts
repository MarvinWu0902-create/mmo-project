import { BASE, PACKS } from '@hengmu/content';
import { daily, ROSTER } from '@hengmu/core';
import { Local, type World } from '../daily/local.ts';

const KEY = 'hengmu-town-met', OLD = 'hengmu-town-purse';
const clean = (o: unknown): Record<string, number> => Object.fromEntries(Object.entries((o ?? {}) as Record<string, unknown>).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]) && e[1] > 0).map(([k, n]) => [k, Math.floor(n)]));
export interface Street extends World { /** 板子上今天貼著哪幾張。 */ posted(ref: daily.Ref): boolean }

/** 單機的帳房再加一層：沒貼在板子上的委託，介面就看不到。 */
export class Counter extends Local {
  private cut: { from: daily.View; key: string; view: daily.View } | null = null;
  constructor(private readonly street: Street, book: daily.Book) { super(street, undefined, undefined, book); }
  /** 帳房裡原本的樣子，不管貼不貼。決定要貼什麼的人只能問這個，問 view() 會繞回自己。 */
  whole(): daily.View { return super.view(); }
  /** 這句話、這個選項現在成不成立。 */
  meets(need: readonly daily.Need[] | undefined): boolean { return !need?.length || daily.meets(this['s'], 'me', need, this['c']); }
  private readonly said = new Map<string, number>();
  /** 從幾句話裡挑一句：只挑現在成立的；跟你做過的事有關、還沒說過的先說，其餘輪流。 */
  choose(key: string, lines: readonly daily.Line[] | undefined): daily.Line | null {
    const ok = (lines ?? []).filter((l) => daily.inTime(l.when, this['c']) && this.meets(l.need)); if (!ok.length) return null; const id = (l: daily.Line): string => `${key}|${l.text[0]}`, n = (l: daily.Line): number => this.said.get(id(l)) ?? 0;
    const pick = [...ok].map((l, i) => [n(l) * 10 - (n(l) === 0 && l.need?.length ? 5 : 0) - (n(l) === 0 && l.when ? 2 : 0) + i * 0.1, l] as const).sort((a, b) => a[0] - b[0])[0]![1]; this.said.set(id(pick), n(pick) + 1); return pick;
  }
  override view(): daily.View {
    const v = super.view(), on = v.open.filter((q) => !q.board || this.street.posted(q.ref)), key = on.map((q) => q.ref).join(); if (this.cut?.from === v && this.cut.key === key) return this.cut.view;
    this.cut = { from: v, key, view: on.length === v.open.length ? v : { ...v, open: on } }; return this.cut.view;
  }
}
/**
 * 隨身的錢、東西與交情。數字全部從帳房讀，要動就記一筆；這裡自己只記「見過幾次面、跑過幾趟腿」。
 * 每一筆都要給「事情本身」的編號，同一件事報兩次只算一次。
 */
export class Purse {
  met: Record<string, number> = {}; runs = 0; private n = 0;
  constructor(readonly port: Counter, private readonly stamp: () => string) {
    for (const k of [OLD, KEY]) try { const s = JSON.parse(localStorage.getItem(k) ?? '{}') as { met?: unknown; runs?: unknown }; if (s.met) this.met = clean(s.met); if (typeof s.runs === 'number') this.runs = s.runs; } catch { /* 無法讀取時從頭認識 */ }
  }
  save(): void { try { localStorage.setItem(KEY, JSON.stringify({ met: this.met, runs: this.runs })); } catch { /* 無法儲存時只保留到離開 */ } }
  get coins(): number { return this.port.view().leaf; }
  /** 測試與試玩捷徑用：差多少就補記一筆，帳還是平的。 */
  set coins(n: number) { const d = Math.max(0, Math.floor(n)) - this.coins; if (d > 0) this.earn(d, this.odd('hand')); else if (d < 0) this.spend(-d, this.odd('hand')); }
  /** 身上的東西。舊物品沿用原本的短名字（`ration`），新的是完整引用。 */
  get bag(): Readonly<Record<string, number>> { return Object.fromEntries(this.port.view().bag.map((q) => [q.item.startsWith('thing:') && !q.item.includes('.') ? q.item.slice(6) : q.item, q.n])); }
  get bond(): Readonly<Record<string, number>> { return new Proxy(this.port.view().bond, { get: (o, k) => (typeof k === 'string' ? o[k.includes(':') ? k : `person:${k}`] : undefined) }); }
  /** 沒有天生編號的小事：日、時刻、流水。 */
  odd(what: string): string { return `${what}:${this.stamp()}:${this.n++}`; }
  earn(n: number, id: string, from: daily.Ref = 'place:town.corner'): boolean { return n > 0 && this.ok(this.port.tell({ id, k: 'gain', ref: from, item: 'leaf', n })); }
  spend(n: number, id: string, to: daily.Ref = 'place:town.corner'): boolean { return n > 0 && this.ok(this.port.tell({ id, k: 'spend', ref: to, item: 'leaf', n })); }
  gain(item: string, n: number, id: string, from: daily.Ref = 'place:town.corner'): boolean { return n > 0 && this.ok(this.port.tell({ id, k: 'gain', ref: from, item: full(item), n })); }
  warm(who: string, n: number, id = this.odd(`bond-${who}`)): void { if (n) this.port.tell({ id, k: 'bond', ref: `person:${who}`, n }); }
  meet(who: string): void { this.met[who] = (this.met[who] ?? 0) + 1; this.save(); }
  private ok(r: daily.Result): boolean { return r.ok && !r.again; }
}
export const full = (k: string): daily.Item => (k.includes(':') ? (k as daily.Item) : `thing:${k}`);
/** 東西叫什麼、說明是什麼。查不到的舊東西也給得出名字，不讓畫面壞掉。 */
export function label(book: daily.Book, item: string): { name: string; say: string } { const r = full(item), e = r.startsWith('gear:') ? book.get(r as `gear:${string}`) : book.get(r as `thing:${string}`); return e ? { name: e.name, say: e.say } : { name: '說不出是什麼的東西', say: '放在袋底很久了。' }; }
/** 全部的書；獨行的登環者照寫手排的日子過。 */
export function shelves(): { book: daily.Book; asks: (body: string) => { from: number; x: number; z: number }[] | undefined } {
  const packs = [BASE, ...Object.values(PACKS)], first = daily.makeBook(packs), lone = new Map(first.all('fellow').filter((f) => f.body && ROSTER.some((s) => s.body === f.body && s.team === null)).map((f) => [f.body!, f.day.flatMap((d) => { const s = first.spot(d.at); return s ? [{ from: d.from, x: s.at[0], z: s.at[1] }] : []; })] as const));
  return { book: first, asks: (id) => lone.get(id) };
}
