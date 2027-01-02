import type { daily } from '@hengmu/core';
import type { Port } from '../daily/port.ts';
import { keyName, type Settings } from '../game/settings.ts';
import type { Channel, Host, Now, Side } from './host.ts';
import type { Deck } from './deck.ts';
import { icon, mark, move, rings, svg } from './icons.ts';
import { btn, h, keepMemo, name, pic } from './kit.ts';
import { tracked } from './pages.ts';
import { EMOTE, SKY, when } from './words.ts';

const CH: Record<Channel, string> = { near: '附近', side: '同伴', city: '全城', me: '自己' }, TALK: Channel[] = ['near', 'side', 'city'];
/** 最常用的四個在正上、右、下、左。 */
const WHEEL: daily.EmoteId[] = ['wave', 'cheer', 'clap', 'point', 'raise', 'dance', 'sit', 'cry', 'shrug', 'bow', 'hush', 'knock'], QUICK: daily.EmoteId[] = ['wave', 'point', 'sit', 'bow'];
/** 沒有變化多久之後淡下去。 */
const CALM = 6;
/** 平常留在畫面上的東西。世界先說話，這些只在有變化的時候亮起來。 */
export class Hud {
  private readonly dial = h('div', { id: 'dial' }); private readonly folder = h('aside', { id: 'folder', 'aria-label': '手邊的事' }); private readonly belt = h('div', { id: 'belt' }); private readonly band = h('div', { id: 'band', 'aria-label': '同伴' }); private readonly street = h('div', { id: 'street' }); private readonly log = h('div.log', { role: 'log' }); private readonly wheel = h('div', { id: 'gestures', hidden: true });
  private readonly north: SVGGElement; private readonly wood: SVGGElement; private readonly sky: SVGGElement; private readonly hour = h('b'); private readonly where = h('p.at'); private readonly purse = h('p.coins');
  private readonly input = h<HTMLInputElement>('input', { type: 'text', maxlength: 60, 'aria-label': '說話' }); private channel: Channel = 'near'; private readonly tag = h('button', { onclick: () => this.turn() }); private readonly pen = h('div.pen', { hidden: true }, this.tag, this.input);
  private shown: Record<string, string> = {}; private still = 0; private stir = ''; port: Port | null = null; private aim = [0, 0]; private chosen: daily.EmoteId | null = null; private readonly slots: { box: HTMLElement; fill: HTMLElement; n: HTMLElement }[] = [];
  constructor(root: HTMLElement, private readonly host: Host, private readonly deck: Deck, private readonly set: Settings, private readonly errand: HTMLElement) {
    const face = svg(`<circle class="plate" cx="60" cy="60" r="56"/><g class="sky"></g><path class="night" d="${arc(60, 60, 42, 117, 252)}"/><g class="north"><path class="ring" d="${arc(60, 60, 46.5, 9, 351)}"/><path class="gap" d="M60 7L65 18H55Z"/></g><g class="wood"><g class="rings" transform="translate(23 23) scale(.74)">${rings(13, 7, 48)}</g><path class="crack" d="M60 49C58 42 62 36 60 22"/></g><circle class="core" cx="60" cy="60" r="17"/>`, '0 0 120 120', 'face');
    this.north = face.querySelector('.north')!; this.wood = face.querySelector('.wood')!; this.sky = face.querySelector('.sky')!; this.dial.append(h('div.plate', null, face, this.hour), this.where, this.purse);
    for (let i = 0; i < 8; i++) { const fill = h('i.cool'), n = h('small'), box = h(`button.spot${i < 4 ? '.art' : '.item'}`, { tabindex: '-1', onclick: () => { if (i < 4) this.deck.open('arts'); else this.use(i - 4); } }, h('span.pic'), fill, n, h('kbd')); this.slots.push({ box, fill, n }); this.belt.append(box); }
    this.street.append(this.log, this.pen); this.input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Tab') { e.preventDefault(); this.turn(); } else if (e.code === 'Escape') this.hush(); else if (e.code === 'Enter' && !e.isComposing) { const t = this.input.value.trim(); this.input.value = ''; this.hush(); if (t) { this.say(this.channel, '你', t); this.host.said?.(this.channel, t); } } }); this.input.addEventListener('blur', () => { if (!this.pen.hidden) this.hush(); });
    root.append(this.band, this.dial, this.folder, this.street, this.belt, this.wheel); this.turn(0); this.keys();
  }
  /** 按鍵改了，或換了一招、換了隨身的東西。 */
  keys(): void { this.shown = {}; }
  private turn(k = 1): void { this.channel = TALK[(TALK.indexOf(this.channel) + k) % TALK.length]!; this.tag.textContent = CH[this.channel]; if (k) this.input.focus(); }
  get writing(): boolean { return !this.pen.hidden; }
  write(): void { this.pen.hidden = false; this.street.classList.add('open'); this.input.focus(); }
  hush(): void { this.pen.hidden = true; this.street.classList.remove('open'); this.input.blur(); }
  /** 街談多一句。 */
  say(c: Channel, who: string, text: string): void {
    const last = this.log.lastElementChild; if (last?.textContent === `${CH[c]}${who}${text}`) return; const p = h(`p.${c}`, null, h('i', null, CH[c]), who && h('b', null, who), h('span', null, text)); this.log.append(p); while (this.log.childElementCount > 40) this.log.firstElementChild!.remove(); this.log.scrollTop = 1e6; setTimeout(() => p.classList.add('old'), 6000);
  }
  private put(k: string, v: string, go: () => void): void { if (this.shown[k] !== v) { this.shown[k] = v; go(); } }
  tick(dt: number): void {
    const n = this.host.now(), v = this.port?.view() ?? null; this.face(n, v?.leaf ?? n.leaf); this.folk(v?.party ?? []);
    const list = v ? tracked({ memo: this.deck.memo }, v) : [], job = this.errand.textContent ?? '';
    this.put('folder', `${this.deck.memo.fold}|${job}|${list.map((q) => q.ref + q.beat + q.hint + q.n).join()}`, () => {
      const fold = this.deck.memo.fold; this.folder.replaceChildren(...(list.length || job ? [h('header', null, h('b', null, '手邊的事'), btn(fold ? '攤開' : '折起來', () => { this.deck.memo.fold = !fold; keepMemo(this.deck.memo); }, 'plain'))] : []), ...(fold ? [] : list.map((q) => h(`button.slip.${q.kind}`, { onclick: () => this.deck.open(q.kind === 'legend' ? 'legends' : 'quests', { ref: q.ref }) }, h('b', null, q.name), h('span', null, q.hint), q.of > 1 && h('small', null, `${q.n}／${q.of}`))))); this.errand.hidden = fold; if (job) this.folder.append(this.errand); });
    this.bar(n, v); const on = n.armed || n.foes > 0 || n.hp < 0.995 || document.body.classList.contains('papers'), s = `${n.armed}|${n.place}|${Math.round(n.hp * 50)}|${this.shown.folder}|${this.shown.pocket}|${v?.leaf ?? n.leaf}|${this.set.arts.join()}`; if (s !== this.stir || on) { this.stir = s; this.still = 0; } else this.still += dt;
    this.put('calm', String(this.still > CALM), () => document.body.classList.toggle('calm', this.still > CALM));
  }
  private face(n: Now, leaf: number): void {
    const a = Math.round((((n.yaw * 180) / Math.PI) % 360) * 2) / 2, t = Math.round((n.hour - 12) * 15 * 2) / 2; this.put('yaw', String(a), () => this.north.setAttribute('transform', `rotate(${a} 60 60)`)); this.put('hour', String(t), () => this.wood.setAttribute('transform', `rotate(${t} 60 60)`));
    this.put('name', when(n.hour), () => { this.hour.textContent = when(n.hour); }); this.put('sky', n.weather, () => { this.sky.innerHTML = Array.from({ length: 20 }, (_, i) => `<g transform="rotate(${i * 18} 60 60)">${{ clear: i % 5 ? '' : '<circle cx="60" cy="8.5" r="1.6"/>', rain: '<path d="M61.5 5.5L58.5 11.5"/>', fog: '<path d="M53.5 7q3 -2.4 6.5 0t6.5 0M55 11q2.5 -2 5 0t5 0"/>', wind: i % 2 ? '' : '<path d="M51 9.5C57 5.5 65 6 68 9.5C69.5 12 65 12.5 65.5 10"/>' }[n.weather]}</g>`).join(''); this.dial.setAttribute('aria-label', `${when(n.hour)}，${SKY[n.weather]}`); });
    this.put('place', n.place, () => { this.where.textContent = n.place; }); this.put('leaf', String(leaf), () => this.purse.replaceChildren(icon('coin', 32), String(leaf)));
  }
  private folk(party: readonly daily.Ref[]): void {
    const live = this.host.sides?.() ?? [], all: Side[] = live.length ? live : party.map((ref) => ({ ref, hp: 1, doing: '' })); this.put('band', all.map((q) => `${q.ref}${Math.round(q.hp * 40)}${q.doing}`).join(), () => this.band.replaceChildren(...all.slice(0, 3).map((q) => h(`div.mate${q.hp < 0.3 ? '.low' : ''}`, null, svg(rings(q.ref.length + q.ref.charCodeAt(8), 4), '0 0 100 100', 'rings'), h('div', null, h('b', null, this.port ? name(this.port.book, q.ref) : '同伴', h('i.tag', null, '居民')), h('span.bar', null, h('i', { style: `transform:scaleX(${Math.max(0, Math.min(1, q.hp)).toFixed(3)})` })), q.doing && h('small', null, q.doing))))));
  }
  private bar(n: Now, v: { bag: { item: daily.Item; n: number }[] } | null): void {
    const pocket = this.deck.memo.pocket, key = (i: number) => keyName(this.set.keys[(i < 4 ? `art${i + 1}` : `item${i + 1}`) as 'art1']);
    this.put('pocket', `${this.set.arts.join()}|${pocket.map((q) => `${q}${v?.bag.find((o) => o.item === q)?.n ?? 0}`).join()}|${Array.from({ length: 8 }, (_, i) => key(i)).join()}|${!!this.port}`, () => this.slots.forEach(({ box, n: num }, i) => {
      const art = i < 4 ? this.set.arts[i] : null, it = i >= 4 ? pocket[i - 4] : null, have = it ? v?.bag.filter((o) => o.item === it).reduce((a, o) => a + o.n, 0) ?? 0 : 0, label = art ? (this.port && this.port.book.get(`art:${art}`)?.name) || { dawn: '曦斬', gale: '橫嵐' }[art] || '劍技' : it && this.port ? name(this.port.book, it) : '空著';
      box.querySelector('.pic')!.replaceChildren(...(art ? [move(art)] : it && this.port ? [pic(this.port.book, it)] : [])); box.classList.toggle('none', !art && !it); box.classList.toggle('out', !!it && !have); num.textContent = it && have > 1 ? String(have) : ''; box.querySelector('kbd')!.textContent = key(i); box.setAttribute('aria-label', `${key(i)}，${label}`); }));
    if (n.armed) for (let i = 0; i < 4; i++) { const a = this.set.arts[i], s = a ? this.host.art(a) : null, k = s ? Math.round((s.cd / s.of) * 50) / 50 : 0, { box, fill, n: num } = this.slots[i]!; this.put(`cd${i}`, `${k}|${s?.lit}|${s && s.cd > 0 ? Math.ceil(s.cd) : ''}`, () => { fill.style.transform = `scaleY(${k})`; box.classList.toggle('lit', !!s?.lit); num.textContent = s && s.cd > 0 ? String(Math.ceil(s.cd)) : ''; }); }
  }
  /** 用隨身第 i 格。 */
  use: (i: number) => void = () => {};
  // ---- 表情：按住、往那個方向推、放開；點一下就留著，慢慢選
  private since = 0; private more: { key: string; text: string; go(): void }[] = [];
  get spinning(): boolean { return !this.wheel.hidden; }
  /** at 是按下或放開的那一刻（事件自己的時間），畫面卡住時也不會算錯。 */
  spin(on: boolean, at: number): void {
    if (on) { if (this.spinning) { this.finish(); return; } this.aim = [0, 0]; this.chosen = null; this.since = at; this.more = this.host.greet?.()?.extra() ?? [];
      this.wheel.replaceChildren(mark('talk'), ...WHEEL.map((id, i) => { const a = (i / WHEEL.length) * Math.PI * 2 - Math.PI / 2, n = QUICK.indexOf(id); return h('span', { 'data-key': id, style: `left:${50 + Math.cos(a) * 40}%;top:${50 + Math.sin(a) * 40}%` }, n >= 0 && h('kbd', null, String(n + 1)), EMOTE[id]); }), h('div', null, this.more.map((q) => h('p', null, h('kbd', null, q.key), q.text)))); this.wheel.hidden = false;
    } else if (this.spinning && (this.chosen || at - this.since > 260)) this.finish();
  }
  /** 轉盤開著時的按鍵：1 到 4 是最常用的，N 改名字，X 不看某人。 */
  quick(code: string): boolean { if (!this.spinning) return false; const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code), m = this.more.find((q) => code === `Key${q.key}`); if (n >= 0) { this.chosen = QUICK[n]!; this.finish(); return true; } if (m) { this.chosen = null; this.finish(); m.go(); return true; } if (code === 'Escape') { this.chosen = null; this.finish(); return true; } return false; }
  finish(): void {
    if (!this.spinning) return; this.wheel.hidden = true; const id = this.chosen; if (!id) return; this.say('near', '你', `（${EMOTE[id]}）`); void this.port?.send({ k: 'emote', ref: 'person:me', pick: id });
    const g = this.host.greet?.(), net = { wave: 'wave', point: 'point', sit: 'sit', bow: 'nod' } as const; if (g && id in net) g.pick(net[id as keyof typeof net]);
  }
  steer(x: number, y: number): void { const l = Math.hypot(this.aim[0]! + x, this.aim[1]! + y), k = l > 90 ? 90 / l : 1; this.aim = [(this.aim[0]! + x) * k, (this.aim[1]! + y) * k]; if (Math.hypot(...(this.aim as [number, number])) < 24) { this.pick(null); return; } const n = WHEEL.length; this.pick(WHEEL[Math.round(((Math.atan2(this.aim[1]!, this.aim[0]!) + Math.PI / 2) / (Math.PI * 2)) * n + n) % n]!); }
  private pick(id: daily.EmoteId | null): void { if (id === this.chosen) return; this.chosen = id; for (const e of this.wheel.querySelectorAll<HTMLElement>('span')) e.classList.toggle('on', e.dataset.key === id); }
}
/** 從正上方順時針算的一段圓弧，角度制。 */
function arc(x: number, y: number, r: number, a: number, b: number): string { const p = (d: number) => `${(x + Math.sin((d * Math.PI) / 180) * r).toFixed(2)} ${(y - Math.cos((d * Math.PI) / 180) * r).toFixed(2)}`; return `M${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}`; }
