import { callName, fault, readName, WIDE, type Call } from '@hengmu/net';
import { press } from '../game/controls.ts';
import { keyName } from '../game/settings.ts';

const el = <K extends keyof HTMLElementTagNameMap>(t: K, text = '', cls = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(t); e.textContent = text; e.className = cls; return e; };
const INK = 'color:var(--ink);text-shadow:none';
const CSS = `
.peer { position: absolute; left: 0; top: 0; display: grid; justify-items: center; gap: 3px; pointer-events: none; white-space: nowrap; will-change: transform; }
.peer b { padding: 1px 10px 2px; border-radius: 10px 10px 10px 3px; background: #fdf4dfd9; box-shadow: inset 0 -2px 0 #ffb64099; ${INK}; font: 700 calc(15px * var(--t))/1.45 "LXGW WenKai TC", "Kaiti TC", serif; opacity: 0; transition: opacity .35s; }
.peer.close b { opacity: 1; }
.peer i { width: 13px; height: 13px; border: 3px solid #ffd58a; border-radius: 48% 52% 50% 50%; box-shadow: 0 0 0 1.6px #3a2230b0, inset 0 0 0 1.4px #3a223090; opacity: .7; }
#wheel { position: absolute; left: 50%; top: 50%; width: 272px; height: 272px; margin: -136px; border-radius: 51% 49% 50% 50%; background: radial-gradient(circle, #fdf4dff2 0 54px, #fdf4dfc4 55px 100%); border: 3px solid var(--ink); ${INK}; pointer-events: auto; }
#wheel button { position: absolute; left: 50%; top: 50%; width: 88px; height: 76px; margin: -38px -44px; padding: 2px; display: grid; justify-items: center; align-content: center; gap: 1px; border-color: transparent; background: none; font: 700 16px/1.2 "LXGW WenKai TC", "Kaiti TC", serif; touch-action: none; }
#wheel button.on { background: #ffe0a0; border-color: var(--ink); }
#wheel svg { width: 34px; height: 34px; fill: none; stroke: var(--ink); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
#wheel small { font: 600 15px/1 "Noto Sans TC", sans-serif; color: var(--soft); }
#wheel > p { position: absolute; left: 50%; top: 50%; translate: -50% -50%; width: 92px; text-align: center; font: 700 14px/1.35 "LXGW WenKai TC", "Kaiti TC", serif; overflow-wrap: anywhere; }
#wheel > div { position: absolute; left: 50%; top: calc(100% + 10px); translate: -50% 0; display: flex; gap: 8px; } #wheel > div button { all: unset; cursor: pointer; white-space: nowrap; padding: 5px 13px 6px; border-radius: 12px; background: #33202bd9; color: #fff8e6; font: 600 calc(14px * var(--t))/1.4 "Noto Sans TC", sans-serif; }
@media (max-height: 480px) { #wheel { top: 42%; scale: .82; } }
#hail { display: none; position: absolute; top: max(12px, env(safe-area-inset-top)); right: calc(170px + max(14px, env(safe-area-inset-right))); pointer-events: auto; text-shadow: none; touch-action: none; } .touch.town:not(.armed) #hail { display: block; }
#myName { width: 100%; min-height: 48px; padding: 6px 14px; border: 2px solid var(--line); border-radius: 12px; background: #fffaf0; color: var(--ink); font: 700 20px/1.4 "LXGW WenKai TC", "Kaiti TC", serif; user-select: text; -webkit-user-select: text; }
#nameSay { min-height: 1.5em; color: var(--soft); } #nameSay.no { color: #a8321f; }`;
/** 筆畫自己畫的四個小圖：揮手、點頭、指向前方、坐下。 */
const ART: Record<Move, string> = {
  wave: 'M12 29c-3-4-6-9-5-11 2-2 4 2 5 3L10 9c0-3 3-3 4 0l1 8 1-10c0-3 4-3 4 0v10l2-8c1-3 4-2 4 1l-2 13c0 4-2 6-4 8M28 6l3-3M30 12l4-1',
  nod: 'M17 6c6 0 9 4 9 9s-4 10-9 10-9-5-9-10 3-9 9-9zM13 15v1M21 15v1M14 20c2 2 4 2 6 0M31 9v14m-3-4 3 4 3-4',
  point: 'M4 20c3-4 6-7 10-7h15c3 0 3 4 0 4H19c3 0 3 4 0 4h-1c2 0 2 4-1 4h-1c2 0 1 4-2 4H9c-2 0-4-2-5-3',
  sit: 'M15 4c3 0 5 2 5 5s-2 5-5 5-5-2-5-5 2-5 5-5zM14 14c-3 3-4 8-3 13h12c3 0 3-4 0-4h-6M5 31h26',
};
export type Move = Call | 'sit';
const MOVES: { id: Move; name: string; x: number; y: number }[] = [{ id: 'wave', name: '揮手', x: 0, y: -1 }, { id: 'point', name: '指向前方', x: 1, y: 0 }, { id: 'sit', name: '坐下', x: 0, y: 1 }, { id: 'nod', name: '點頭', x: -1, y: 0 }];

const KEY = 'hengmu-me';
/** 你在別人眼中的稱呼與外觀，存在這台裝置。 */
export class Self {
  name: string; readonly look: number;
  constructor(looks: number) {
    let s: { name?: unknown; look?: unknown } = {}; try { s = (JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) as typeof s; } catch { /* 讀不到就重新取 */ }
    this.name = readName(s.name) ?? callName(Math.floor(Math.random() * 1e6)); this.look = Number.isInteger(s.look) && (s.look as number) >= 0 && (s.look as number) < looks ? (s.look as number) : Math.floor(Math.random() * looks); this.save();
  }
  save(): void { try { localStorage.setItem(KEY, JSON.stringify({ name: this.name, look: this.look })); } catch { /* 不能儲存時，這次有效 */ } }
}

export interface Hooks { /** 可以招呼的時候才打得開。 */ ready(): boolean; taken(): readonly string[]; touch(): boolean; /** 電腦的表情鍵。 */ emote(): string; name(): string; pick(m: Move): void; rename(): void; /** 看著的那個人的名字；沒有就是 null。 */ facing(): { name: string; hidden: boolean } | null; /** 有沒有被你藏起來的人。 */ hiding(): boolean; mute(): void }
/** 招呼轉盤：一個鍵叫出來，往哪邊甩就是哪一個。 */
export class Wheel {
  private readonly root = el('div'); private readonly spots: HTMLButtonElement[]; private readonly mid = el('p'); private readonly more = el('div');
  private readonly dir = { x: 0, y: 0 }; private on = -1; private since = 0;
  readonly hail = el('button', '招呼');
  constructor(hud: HTMLElement, private readonly h: Hooks) {
    this.root.id = 'wheel'; this.root.hidden = true; this.root.setAttribute('role', 'menu');
    this.spots = MOVES.map((m, i) => { const b = el('button'), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); b.type = 'button'; s.setAttribute('viewBox', '0 0 36 36'); p.setAttribute('d', ART[m.id]); s.append(p); b.append(s, el('span', m.name), el('small', String(i + 1))); b.style.translate = `${m.x * 88}px ${m.y * 90}px`; press(b, () => this.done(i)); this.root.append(b); return b; });
    this.root.append(this.mid, this.more); this.hail.id = 'hail'; this.hail.type = 'button'; this.hail.hidden = true; press(this.hail, () => this.toggle()); hud.append(this.root, this.hail);
    // 轉盤開著的時候，滑鼠是在選，不是在轉頭；所以要比遊戲的操作先聽到
    addEventListener('mousemove', (e) => { if (!this.open) return; e.stopImmediatePropagation(); this.aim(e.movementX, e.movementY); }, true);
    addEventListener('mousedown', (e) => { if (!this.open || this.root.contains(e.target as Node)) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.button === 0 && this.on >= 0) this.done(this.on); else this.shut(); }, true);
    addEventListener('keydown', (e) => {
      if (!this.h.touch()) return; // 電腦的轉盤併進表情輪（ui/hud.ts）
      if (!this.open) { if (e.code === this.key && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement)) this.toggle(); return; }
      const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (e.code !== this.key && e.code !== 'KeyN' && e.code !== 'KeyX' && n < 0) return;
      e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return;
      if (n >= 0) this.done(n); else if (e.code === 'KeyN') { this.shut(); this.h.rename(); } else if (e.code === 'KeyX') { this.shut(); this.h.mute(); } else this.shut();
    }, true);
    // 按住、甩、放開，一口氣做完也可以
    addEventListener('keyup', (e) => { if (this.open && e.code === this.key && this.on >= 0 && performance.now() - this.since > 160) this.done(this.on); }, true);
  }
  /** 預設 T；玩家把 T 改成別的用途時，往後找一個沒人用的。 */
  get key(): string { const t = this.h.taken(); return ['KeyT', 'KeyG', 'KeyB', 'KeyH'].find((k) => !t.includes(k)) ?? 'KeyT'; }
  get label(): string { return this.h.touch() ? '點「招呼」' : `按住 ${keyName(this.h.emote())}`; }
  get open(): boolean { return !this.root.hidden; }
  private aim(dx: number, dy: number): void {
    const d = this.dir; d.x += dx; d.y += dy; const l = Math.hypot(d.x, d.y); if (l > 70) { d.x *= 70 / l; d.y *= 70 / l; }
    this.light(l < 22 ? -1 : MOVES.findIndex((m) => (Math.abs(d.x) > Math.abs(d.y) ? m.x === Math.sign(d.x) : m.y === Math.sign(d.y))));
  }
  private light(i: number): void { this.on = i; this.spots.forEach((b, k) => b.classList.toggle('on', k === i)); }
  toggle(): void {
    if (this.open) { this.shut(); return; } if (!this.h.ready()) return;
    this.dir.x = this.dir.y = 0; this.light(-1); this.since = performance.now(); this.mid.textContent = this.h.name();
    const T = this.h.touch(); this.more.replaceChildren(...this.extra().map(({ key, text, go }) => { const b = el('button', T ? text : `${key}　${text}`); b.type = 'button'; press(b, () => { this.shut(); go(); }); return b; }));
    for (const s of this.root.querySelectorAll('small')) s.hidden = T; this.root.hidden = false;
  }
  /** 轉盤底下那幾行：改名字、不看某人。 */
  extra(): { key: string; text: string; go(): void }[] { const f = this.h.facing(); return [{ key: 'N', text: '改名字', go: () => this.h.rename() }, ...(f ? [{ key: 'X', text: `不看「${f.name}」`, go: () => this.h.mute() }] : this.h.hiding() ? [{ key: 'X', text: '重新看見藏起來的人', go: () => this.h.mute() }] : [])]; }
  shut(): void { this.root.hidden = true; }
  private done(i: number): void { this.shut(); this.h.pick(MOVES[i]!.id); }
}

const WHY = { type: '', short: '名字至少要一個字。', long: `太長了，最多 ${WIDE / 2} 個字（英文數字 ${WIDE} 個）。`, char: '只能用文字和數字，不能有空格或符號。', word: '這個名字不能用，換一個吧。' };
/** 取名字的那一頁。打字時，遊戲的快捷鍵都聽不到。 */
export function askName(now: string, taken: (s: string) => boolean, sheet: (title: string, nodes: HTMLElement[]) => () => void, done: (name: string) => void): void {
  const box = el('input'), say = el('p', `最多 ${WIDE / 2} 個字。附近的登環者走近時看得到，存在這台裝置。`), ok = el('button', '就叫這個', 'go'), dice = el('button', '想一個給我'), row = el('div', '', 'pair'); let shut = (): void => {};
  box.id = 'myName'; box.value = now; box.maxLength = 24; box.autocomplete = 'off'; box.spellcheck = false; box.setAttribute('aria-label', '你的名字'); say.id = 'nameSay'; ok.type = dice.type = 'button'; row.append(ok, dice);
  const check = (): string | null => { const f = fault(box.value), same = !f && taken(readName(box.value)!); say.classList.toggle('no', !!f || same); say.textContent = f ? WHY[f] : same ? '城裡已經有人叫這個名字了。' : '走近你的人會看到這個名字。'; ok.disabled = !!f || same; return f || same ? null : readName(box.value); };
  const go = (): void => { const n = check(); if (n) { shut(); done(n); } };
  box.oninput = (e) => { if (!(e as InputEvent).isComposing) check(); }; box.addEventListener('compositionend', check); ok.onclick = go; dice.onclick = () => { box.value = callName(Math.floor(Math.random() * 1e6)); check(); };
  entering = go; shut = sheet('你的名字', [box, say, row]); box.focus(); box.select();
}
let entering: () => void = () => {};
let ready = false;
/** 樣式與打字時的攔截，只裝一次。 */
export function dressUi(): void {
  if (ready) return; ready = true; const s = el('style', CSS); document.head.append(s);
  for (const k of ['keydown', 'keyup'] as const) addEventListener(k, (e) => {
    if ((e.target as HTMLElement | null)?.id !== 'myName' || (e.code === 'Escape' && !e.isComposing)) return;
    e.stopImmediatePropagation(); if (k === 'keydown' && e.code === 'Enter' && !e.isComposing) { e.preventDefault(); entering(); }
  }, true);
}
/** 頭上的名字與記號。 */
export class Tag {
  readonly root = el('div', '', 'peer'); private readonly b = el('b'); private at = '';
  constructor(hud: HTMLElement) { this.root.append(this.b, el('i')); this.root.hidden = true; hud.prepend(this.root); }
  set(name: string, x: number, y: number, close: boolean, fade: number): void {
    if (this.b.textContent !== name) this.b.textContent = name;
    const s = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; if (s !== this.at) this.root.style.transform = this.at = s;
    this.root.style.opacity = fade.toFixed(2); this.root.classList.toggle('close', close); this.root.hidden = false;
  }
  hide(): void { this.root.hidden = true; }
}
