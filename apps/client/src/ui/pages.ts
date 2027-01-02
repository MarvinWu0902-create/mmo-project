import type { daily } from '@hengmu/core';
import type { Doing, LegendPage, View, Ware } from '../daily/port.ts';
import { WHY } from '../daily/port.ts';
import { ACTIONS, keyName } from '../game/settings.ts';
import { doll } from './doll.ts';
import { icon, mark, move, rings, svg } from './icons.ts';
import { about, blank, btn, cell, common, gear, h, hover, name, pic, SLOTS, sortOf, tabs, thing, tilt, uses, type Ctx, type Sort } from './kit.ts';
import { BENCH, diff, feel, mood, QUIRK, SLOT, SLOT_ICON, STYLE, TRIM, when, worn } from './words.ts';

const wet = (): HTMLElement[] => [blank('這一頁的墨還沒乾', '等一下就看得見了。')];
const scroll = (k: string, ...kids: (Node | string | null | false | undefined)[]): HTMLElement => { const e = h('div.scroll', { 'data-scroll': k }, kids); return e; };
const sec = (t: string, ...kids: (Node | string | null | false | undefined)[]): HTMLElement => h('section.part', null, h('h3', null, t), kids);
const lines = (q: readonly string[]): HTMLElement[] => q.map((s) => h('p', null, s));
const who = (b: daily.Book, r: daily.Ref): string => name(b, r);

// ---------------------------------------------------------------- 角色與裝備：我現在是什麼樣子
export function self(c: Ctx): HTMLElement[] {
  if (!c.port) return wet(); const b = c.port.book, v = c.port.view(), now = c.host.now(), pick = (c.at.slot ?? '') as daily.Slot | '';
  const slot = (s: daily.Slot): HTMLElement => {
    const w = v.worn[s], g = w && gear(b, w.gear), e = h(`button.slot.${s}${pick === s ? '.on' : ''}${g ? `.${g.look.trim}` : '.none'}`, { key: `slot-${s}`, 'aria-pressed': String(pick === s), onclick: () => { c.at.slot = pick === s ? '' : s; c.redraw(); }, oncontextmenu: (q: Event) => { q.preventDefault(); if (w) c.send({ k: 'equip', ref: w.gear }); } }, g ? pic(b, w.gear) : icon(SLOT_ICON[s], 40), h('span', null, g?.name ?? SLOT[s]));
    if (g) hover(e, () => about(c, w.gear as daily.Item, [h('p.keys', null, '右鍵：脫下')])); return e;
  };
  const body = [now.hp >= 0.99 ? '身上沒有傷。' : now.hp > 0.6 ? '擦破了幾處，不礙事。' : now.hp > 0.3 ? '傷口還在滲，走快一點就會痛。' : '站著都在晃。', v.warm > now.day * 24 + now.hour ? '肚子裡是暖的。' : '有點餓，手指是涼的。', now.stamina < 0.4 ? '還在喘。' : ''].filter(Boolean);
  const old = SLOTS.filter((s) => { const w = v.worn[s], g = w && gear(b, w.gear); return g && w.left / g.wear < 0.3; }), left = h('div.figure', null, doll(Object.fromEntries(SLOTS.map((s) => [s, v.worn[s] && gear(b, v.worn[s]!.gear)?.look]))), ...SLOTS.map(slot));
  if (pick) {
    const w = v.worn[pick], g = w && gear(b, w.gear), rest = v.bag.filter((q) => gear(b, q.item)?.slot === pick);
    return [h('div.two', null, left, scroll(`slot-${pick}`, btn('← 全部看看', () => { c.at.slot = ''; c.redraw(); }, 'bare', { key: 'back' }), h('h3', null, `${SLOT[pick]}　${g?.name ?? '空著'}`), g && h('p.soft', null, `${TRIM[g.look.trim]}．${worn(w.left / g.wear)}　${g.say}`), ...(g ? lines(feel(g.feel)) : []), g && btn('脫下', () => c.send({ k: 'equip', ref: w.gear }), '', { key: 'off' }),
      sec('行囊裡能換的', ...(rest.length ? rest.map((q) => swapRow(c, q.item, g)) : [h('p.soft', null, `沒有別的${SLOT[pick]}。鋪子裡、別人手上，也許有。`)]))))];
  }
  const f = feel(v.feel);
  return [h('div.two', null, left, scroll('self', sec('手感', ...(f.length ? lines(f) : [h('p', null, '拿著跟平常一樣順手。')]), ...v.quirks.map((q) => h('p.quirk', null, QUIRK[q]))), sec('身體', ...lines(body), ...old.map((s) => h('p.bad', null, `${gear(b, v.worn[s]!.gear)!.name}快撐不住了，要找人修。`))),
    sec('別人怎麼叫你', ...(v.titles.length ? v.titles.map((t) => { const q = b.get(t as `title:${string}`); return h('p', null, h('b', null, `「${q?.name ?? '……'}」`), q ? h('small', null, `　${who(b, q.who)}先叫的`) : null); }) : [h('p.soft', null, '還沒有人給你取名字。')]))))];
}
/** 換上去差在哪：一條一條說，前面的記號和顏色說的是同一件事。 */
function gap(a: daily.Gear, b: daily.Gear | undefined): HTMLElement { const d = b ? diff(a.feel, b.feel) : []; return h('ul.gap', null, ...(d.length ? d.map((q) => h(`li${q.good === null ? '' : q.good ? '.up' : '.down'}`, null, q.text)) : [h('li', null, b ? '拿起來差不多' : '這一格現在空著')]), a.quirk && h('li.q', null, QUIRK[a.quirk])); }
function swapRow(c: Ctx, i: daily.Item, on: daily.Gear | undefined): HTMLElement { const g = gear(c.port!.book, i)!; return h('div.swap', null, cell(c, i, 1, { onclick: () => c.send({ k: 'equip', ref: i }), key: `c-${i}` }), h('div', null, h('b', null, g.name), gap(g, on)), btn('換上', () => c.send({ k: 'equip', ref: i }), 'go', { key: `go-${i}`, 'aria-label': `換上${g.name}` })); }

// ---------------------------------------------------------------- 行囊：這是什麼、能幹嘛
const ROOM = 40;
/** 東西的總數由世界說了算；哪一格放哪些，是自己排的。 */
function lay(c: Ctx, v: View): Ctx['memo']['cells'] {
  const left = new Map(v.bag.map((q) => [q.item, q.n])), full = (i: daily.Item) => thing(c.port!.book, i)?.stack ?? 1;
  const out = Array.from({ length: ROOM }, (_, i) => { const q = c.memo.cells[i], k = q ? Math.min(q.n, left.get(q.item) ?? 0, full(q.item)) : 0; if (!q || k <= 0) return null; left.set(q.item, left.get(q.item)! - k); return { item: q.item, n: k }; }) as Ctx['memo']['cells'];
  for (const [item, n] of left) { let r = n; for (const q of out) if (r > 0 && q?.item === item) { const k = Math.min(r, full(item) - q.n); q.n += k; r -= k; } while (r > 0) { const k = Math.min(r, full(item)), at = out.indexOf(null), q = { item, n: k }; if (at < 0) out.push(q); else out[at] = q; r -= k; } }
  c.memo.cells = out; return out;
}
export function bag(c: Ctx): HTMLElement[] {
  if (!c.port) return wet(); const b = c.port.book, v = c.port.view(), cells = lay(c, v), tab = (c.at.tab ?? '全部') as Sort | '全部', pick = c.at.pick as daily.Item | undefined, has = pick && v.bag.find((q) => q.item === pick);
  const put = (from: string, to: number): void => { const i = Number(from), a = cells[i], z = cells[to]; if (!a || i === to) return; const cap = thing(b, a.item)?.stack ?? 1; if (z?.item === a.item && z.n < cap) { const k = Math.min(a.n, cap - z.n); z.n += k; a.n -= k; if (!a.n) cells[i] = null; } else { cells[to] = a; cells[i] = z ?? null; } c.keep(); c.redraw(); };
  const split = (i: number): void => { const a = cells[i]!, k = Math.floor(a.n / 2), at = cells.indexOf(null); if (!k || at < 0) { c.say(k ? '沒有空的格子可以分。' : '只有一個，分不開。', true); return; } a.n -= k; cells[at] = { item: a.item, n: k }; c.keep(); c.redraw(); };
  const grid = scroll('bag', h('div.cells', null, cells.map((q, i) => {
    const drop = { ondragover: (e: DragEvent) => e.preventDefault(), ondrop: (e: DragEvent) => { e.preventDefault(); put(e.dataTransfer!.getData('text/plain'), i); } }; if (!q) return tab === '全部' ? h('div.cell.none', drop) : null; if (tab !== '全部' && sortOf(b, q.item) !== tab) return null;
    return cell(c, q.item, q.n, { ...drop, key: `bag-${i}`, draggable: 'true', 'aria-pressed': String(pick === q.item), ondragstart: (e: DragEvent) => e.dataTransfer!.setData('text/plain', String(i)), onclick: (e: MouseEvent) => { if (e.shiftKey) split(i); else { c.at.pick = q.item; c.redraw(); } }, oncontextmenu: (e: Event) => { e.preventDefault(); const k = common(c, q.item); if (k) c.send(k.wish, () => c.say(`${name(b, q.item)}，${k.label}了。`)); else c.say('這樣東西，現在自己用不上。', true); } });
  })), tab !== '全部' && !v.bag.some((q) => sortOf(b, q.item) === tab) && h('p.soft', null, { 材料: '還沒撿過什麼。城外的草叢、樹根邊，蹲下來看。', 吃的: '沒有吃的。灰麥坊的爐子天沒亮就開了。', 工具: '兩手空空。', 紀念: '還沒有捨不得丟的東西。' }[tab]));
  const do1 = has ? common(c, pick!) : null, side = scroll('bag-one', ...(has ? [about(c, pick!), h('div.acts', null, do1 && btn(do1.label, () => c.send(do1.wish, () => c.say(`${do1.label}了。`)), 'go', { key: 'do' }), ...c.memo.pocket.map((q, i) => btn(keyName(c.set.keys[`item${i + 5}` as 'item5']), () => { c.memo.pocket = c.memo.pocket.map((o, k) => (k === i ? (q === pick ? null : pick!) : o === pick ? null : o)); c.keep(); c.redraw(); }, 'key', { key: `pk-${i}`, 'aria-pressed': String(q === pick), 'aria-label': `放到隨身第 ${i + 1} 格` }))), h('p.soft.tiny', null, '數字是隨身的格子，走路時按一下就能用。')]
    : [blank(v.bag.length ? '挑一樣看看' : '行囊是空的', v.bag.length ? '左鍵看，右鍵直接用。拖著可以換位置，按住 Shift 點一下分成兩份。' : '走到哪裡，都會有東西想跟你走。')]));
  return [h('div.top', null, tabs(c, 'tab', ['全部', '材料', '吃的', '工具', '紀念'], tab), h('span.coins', null, icon('coin', 32), `銅葉 ${v.leaf}`)), h('div.two.wide', null, grid, side)];
}

// ---------------------------------------------------------------- 劍技：下一步練什麼
const KNOTS: [number, number][] = [[9, 50], [25, 34], [41, 62], [58, 36], [74, 60], [91, 40]];
/** 一片橫長的木紋，每一招是一個節。木紋自己會繞過去。 */
function grain(): string { let out = ''; for (let y0 = 2; y0 < 100; y0 += 4.2) { let d = ''; for (let x = 0; x <= 100; x += 2) { let y = y0; for (const [kx, ky] of KNOTS) { const g = Math.exp(-(((x - kx) / 6.5) ** 2)) * 15, s = y0 - ky; y += Math.sign(s || 1) * g * Math.exp(-Math.abs(s) / 24); } d += `${x ? 'L' : 'M'}${x} ${(y + Math.sin(x * 0.13 + y0) * 0.5).toFixed(2)}`; } out += `<path d="${d}"/>`; } return out; }
let wood = '';
const baseArts = ['art:dawn', 'art:gale'];
export function arts(c: Ctx): HTMLElement[] {
  if (!c.port) return wet(); const b = c.port.book, v = c.port.view(), all = [...b.all('art')].slice(0, 6), can = (r: string) => r in v.did || baseArts.includes(r), id = (q: daily.Art): daily.Ref => `art:${q.id}`;
  if (!all.length) return [blank('木紋還是平的', '還沒有人教過你怎麼揮劍。')];
  const at = all.find((q) => q.id === c.at.art) ?? all.find((q) => !can(id(q))) ?? all[0]!, ok = can(id(at)), next = all.find((q) => !can(id(q))), slots = c.set.arts;
  const board = h('div.grain', null, svg(wood ||= grain(), '0 0 100 100', 'wood'), ...all.map((q, i) => { const k = KNOTS[i]!, on = can(id(q)), e = h(`button.knot${on ? '' : '.dim'}${q === at ? '.on' : ''}`, { style: `left:${k[0]}%;top:${k[1]}%`, key: `art-${q.id}`, 'aria-pressed': String(q === at), 'aria-label': `${q.name}${on ? '' : '，還沒學會'}`, onclick: () => { c.at.art = q.id; c.redraw(); } }, svg(rings(i + 2, 4), '0 0 100 100', 'rings'), move(q.id), h('span', null, on ? q.name : '？？')); return e; }));
  board.querySelector('svg')!.setAttribute('preserveAspectRatio', 'none');
  const put = (i: number): void => { const l = [...slots]; const was = l.indexOf(at.id); if (was >= 0) l[was] = l[i] ?? null; l[i] = at.id; c.set.arts = l; c.keep(); c.host.sound('ready', 0.4); c.redraw(); };
  const crafts = c.host.crafts();
  return [h('p.lead', null, next ? [`下一步：去找${who(b, next.teacher)}。`, h('small', null, next === at ? '　他會的那一招，就是底下這個影子。' : '　他那裡有你沒見過的揮法。')] : '木紋上的節都亮了。剩下的，是把每一招用成三種。'), board,
    h('div.two.art', null, scroll('art', h('h3', null, ok ? at.name : '還沒學會的一招', !ok && h('small', null, `　${who(b, at.teacher)}會`)), h('p', null, ok ? at.say || '手已經記住了。' : '只看過影子。光看是學不會的，要有人帶著你的手走一遍。'), h('ol.uses', null, ...[0, 1, 2].map((i) => h('li', null, ok ? at.uses[i] ?? '還有一種用法，等你自己試出來。' : '……'))),
      ok && h('div.acts', null, h('span.soft', null, '放到'), ...[0, 1, 2, 3].map((i) => btn(keyName(c.set.keys[`art${i + 1}` as 'art1']), () => put(i), 'key', { key: `slot-${i}`, 'aria-pressed': String(slots[i] === at.id), 'aria-label': `放到第 ${i + 1} 格` })), h('span.soft', null, '按住蓄力，亮了再放開'))),
      scroll('crafts', h('h3', null, '熟練'), ...crafts.map((q) => h('div.craft', null, h('b', null, q.name), svg(rings(q.name.charCodeAt(0), q.rank + 1, 40), '0 0 100 100', 'rings'), h('span', null, h('small', null, ['剛開始', '第一圈', '第二圈', '第三圈'][q.rank]!), q.say)))))];
}

// ---------------------------------------------------------------- 委託：有誰在等
const left3 = (c: Ctx, q: Doing): string => { if (q.until !== null) { const n = c.host.now(), k = q.until - (n.day * 24 + n.hour); return k > 0 ? `還要等到${when(q.until)}` : '時候到了'; } return q.of > 1 ? `${q.n}／${q.of}` : ''; };
export const tracked = (c: Pick<Ctx, 'memo'>, v: View): Doing[] => { const on = v.doing.filter((q) => c.memo.track.includes(q.ref)); return (on.length ? on : v.doing).slice(0, 3); };
function follow(c: Ctx, r: daily.Ref): HTMLElement { const on = c.memo.track.includes(r); return btn(on ? '不貼在手邊' : '貼在手邊', () => { if (!on && c.memo.track.length >= 3) c.memo.track.shift(); c.memo.track = on ? c.memo.track.filter((q) => q !== r) : [...c.memo.track, r]; c.keep(); c.say(on ? '從手邊拿下來了。' : '夾在右邊了，走路時也看得到。'); c.redraw(); }, '', { key: 'track', 'aria-pressed': String(on) }); }
/** 放下要按兩次。不罰，但是委託人會說一句。 */
function give(c: Ctx, r: daily.Ref, last: string): HTMLElement { const sure = c.at.drop === r; return btn(sure ? '真的放下' : '放下', () => { if (!sure) { c.at.drop = r; c.say('再按一次就放下。不會怎麼樣，只是他會知道。'); c.redraw(); return; } c.at.drop = ''; c.send({ k: 'drop', ref: r }, () => c.say(last)); }, sure ? 'warn' : '', { key: 'drop' }); }
function choices(c: Ctx, q: Doing): HTMLElement | null { return q.options.length ? h('div.choose', null, h('b', null, '要怎麼做？'), ...q.options.map((o) => h('button', { key: `o-${o.id}`, disabled: !!o.no, onclick: () => c.send({ k: 'beat', ref: q.ref, pick: o.id }) }, o.pick, o.no && h('small', null, `　${WHY[o.no]}`)))) : null; }
export function quests(c: Ctx): HTMLElement[] {
  if (!c.port) return wet(); const b = c.port.book, v = c.port.view(), board = c.arg.board, got = (r: daily.Ref) => b.get(r as `quest:${string}`);
  if (board) return notices(c, v, board);
  const mine = v.doing.filter((q) => q.kind !== 'legend'), done = v.done.filter((r) => r.startsWith('quest:') || r.startsWith('story:')), tab = c.at.tab ?? '手上的', list = tab === '手上的' ? mine.map((q) => q.ref) : done, pick = list.includes(c.at.pick as daily.Ref) ? (c.at.pick as daily.Ref) : list[0], on = mine.find((q) => q.ref === pick), q = pick && got(pick), boards = new Map<daily.Ref, number>(); for (const o of v.open) if (o.board) boards.set(o.board, (boards.get(o.board) ?? 0) + 1);
  const row = (r: daily.Ref): HTMLElement => { const d = mine.find((o) => o.ref === r), t = got(r); return h(`button.line${r === pick ? '.on' : ''}`, { key: r, 'aria-pressed': String(r === pick), onclick: () => { c.at.pick = r; c.at.drop = ''; c.redraw(); } }, h('b', null, c.memo.track.includes(r) && h('i.pinned', null, ''), d?.name ?? t?.name ?? '一件事'), h('small', null, d ? [t ? `${who(b, t.who)}　` : '', left3(c, d)] : '做完了')); };
  const side = h('div.list', null, tabs(c, 'tab', ['手上的', '做完的'], tab), scroll('quests', ...list.map(row), !list.length && h('p.soft', null, tab === '手上的' ? '手上沒有事。' : '還沒有做完的事。')), ...[...boards].slice(0, 2).map(([r, n]) => h('p.soft.tiny', null, `${who(b, r)}還貼著 ${n} 張。`)));
  if (!pick || !q) return [h('div.two.side', null, side, blank('沒有人在等你', boards.size ? '去布告欄看看，紙疊了好幾層。' : '街上的人聊久了，會說出想拜託的事。'))];
  return [h('div.two.side', null, side, h(`article.note.h${Math.floor(tilt(pick) * 3)}`, null, scroll('quest', h('h3', null, on?.name ?? q.name), h('p.soft', null, `${who(b, q.who)}寫的`), ...('ask' in q ? q.ask : []).map((s) => h('p.hand', null, s)), on && h('div.now', null, h('b', null, '現在'), h('p', null, on.hint), left3(c, on) && h('small', null, left3(c, on))), on && choices(c, on), !on && h('p.done', null, '這件事結束了。')), on && h('div.acts', null, follow(c, pick), give(c, pick, 'drop' in q ? `${who(b, q.who)}：「${q.drop}」` : '你把它放下了。'))))];
}
/** 站在布告欄前：紙有新有舊，疊在一起。 */
function notices(c: Ctx, v: View, board: daily.Ref): HTMLElement[] {
  const b = c.port!.book, all = v.open.filter((q) => q.board === board).map((q) => q.ref), pick = all.includes(c.at.note as daily.Ref) ? (c.at.note as daily.Ref) : null, q = pick && b.get(pick as `quest:${string}`);
  if (!all.length) return [blank('板子是空的', '只剩圖釘和撕剩的紙角。明天再來。')];
  return [h('p.lead', null, who(b, board), h('small', null, `　${all.length} 張`)), h('div.board', null, scroll('board', h('div.pins', null, ...all.map((r) => { const t = b.get(r as `quest:${string}`)!, k = tilt(r); return h(`button.note.h${Math.floor(k * 3)}${r === pick ? '.on' : ''}`, { key: r, style: `--a:${((k - 0.5) * 7).toFixed(1)}deg`, 'aria-pressed': String(r === pick), onclick: () => { c.at.note = r; c.redraw(); } }, h('b', null, t.name), h('span', null, t.ask[0] ?? '')); }))),
    q && h(`article.note.read.h${Math.floor(tilt(pick) * 3)}`, null, h('h3', null, q.name), ...q.ask.map((s) => h('p.hand', null, s)), h('p.soft', null, `—— ${who(b, q.who)}`), h('div.acts', null, btn('撕下這一張', () => c.send({ k: 'accept', ref: pick }, () => { c.at.pick = pick; c.at.note = ''; c.say(`撕下來了。去找${who(b, q.who)}。`); }), 'go', { key: 'take' }), btn('看別張', () => { c.at.note = ''; c.redraw(); }, '', { key: 'else' }))))];
}

// ---------------------------------------------------------------- 傳說手記：我信哪一種說法
export function legends(c: Ctx): HTMLElement[] {
  const tab = c.at.tab ?? '傳說', bar = tabs(c, 'tab', ['傳說', '走過的路'], tab); if (tab === '走過的路') { const j = c.host.journal(); return [bar, j.length ? scroll('roads', ...lines(j)) : blank('還沒有走過的路', '聽人說起一個地方，走到了，就會寫在這裡。')]; }
  if (!c.port) return [bar, ...wet()]; const b = c.port.book, v = c.port.view(), on = v.legends.find((q) => q.ref === c.at.pick) ?? v.legends[0];
  if (!on) return [bar, blank('還沒有聽說過什麼', '酒館傍晚以後話最多。三個人說同一件事，會有三種說法。')];
  const STATE: Record<LegendPage['state'], string> = { heard: '聽說了', on: '在查', done: '揭開了' }, l = b.get(on.ref as `legend:${string}`), now = v.doing.find((q) => q.ref === on.ref), heard = on.says.filter((q) => q.text).length;
  const say = (q: LegendPage['says'][number], i: number): HTMLElement => q.text ? h(`div.say${on.trust === i ? '.on' : ''}`, null, h('b', null, who(b, q.by)), ...q.text.map((t) => h('p.hand', null, t)), on.state !== 'done' ? h('button.seal', { key: `s-${i}`, 'aria-pressed': String(on.trust === i), onclick: () => c.send({ k: 'trust', ref: on.ref, n: i }, () => c.say(`你圈了${who(b, q.by)}的說法。`)) }, on.trust === i ? '我信這個' : '圈這個') : on.trust === i && h('small.seal', null, '你當時信的')) : h('div.say.none', null, h('b', null, '還有人說過別的'), h('p.soft', null, '還沒聽到。'));
  const proof = on.proof ? h('div.proof', null, on.proof.startsWith('thing:') ? pic(b, on.proof) : icon('letter', 8), h('div', null, h('b', null, name(b, on.proof)), ...(on.proof.startsWith('letter:') ? b.get(on.proof as `letter:${string}`)?.text ?? [] : [thing(b, on.proof)?.say ?? '']).map((s) => h('p.hand', null, s)))) : h('div.proof.none', null, h('p.soft', null, '這裡空著。還沒有一件摸得到的東西。'));
  const pen = h<HTMLTextAreaElement>('textarea', { maxlength: 120, rows: 2, placeholder: '自己的話', 'aria-label': '自己寫一句', oninput: () => { c.memo.words[on.ref] = pen.value; c.keep(); } }); pen.value = c.memo.words[on.ref] ?? '';
  return [bar, h('div.two.side.spread', null, h('div.list', null, scroll('legends', ...v.legends.map((q) => h(`button.line${q === on ? '.on' : ''}`, { key: q.ref, 'aria-pressed': String(q === on), onclick: () => { c.at.pick = q.ref; c.redraw(); } }, h('b', null, q.name), h('small', null, STATE[q.state]))))),
    h('div.leafs', null, scroll(`says-${on.ref}`, h('h3', null, on.name, h('small', null, `　${heard}／${on.says.length} 種說法`)), ...on.says.map(say)),
      scroll(`proof-${on.ref}`, h('h3', null, '物證'), proof, now ? h('div.now', null, h('b', null, '可以試試'), h('p', null, now.hint), left3(c, now) && h('small', null, left3(c, now))) : on.state === 'heard' && h('div.now', null, h('p', null, '只是聽說。要不要去弄清楚？'), btn('去查', () => c.send({ k: 'accept', ref: on.ref }, () => c.say('翻到新的一頁。')), 'go', { key: 'seek' })), now && choices(c, now),
        on.state === 'done' && h('div.now', null, h('b', null, on.guess === 'right' ? '你猜對了。' : on.guess === 'wrong' ? `你猜的是${on.trust === null ? '另一種' : who(b, on.says[on.trust]!.by)}。` : '你沒有猜。'), l && h('p', null, l.opens.ask)), h('h3', null, '自己的話'), pen, now && h('div.acts', null, follow(c, on.ref)))))];
}

// ---------------------------------------------------------------- 同伴與組織：今天誰有空
export function folk(c: Ctx): HTMLElement[] {
  if (!c.port) return wet(); const b = c.port.book, v = c.port.view(), n = c.host.now(), tab = c.at.tab ?? '同伴', bar = tabs(c, 'tab', ['同伴', '組織'], tab);
  if (tab === '組織') {
    const all = b.all('order'), on = all.find((q) => q.id === c.at.order) ?? all[0]; if (!on) return [bar, blank('還沒有聽過哪個組織', '他們有自己的桌子、自己的規矩。在酒館坐久了就會看到。')]; const r: daily.Ref = `order:${on.id}`;
    return [bar, h('div.two.side', null, h('div.list', null, scroll('orders', ...all.map((q) => h(`button.line${q === on ? '.on' : ''}`, { key: q.id, 'aria-pressed': String(q === on), onclick: () => { c.at.order = q.id; c.redraw(); } }, h('b', null, q.name), h('small', null, who(b, q.seat)))))), scroll(`order-${on.id}`, h('h3', null, on.name), h('p', null, on.aim), h('p.hand', null, mood(v.bond[r] ?? 0)), sec('常在那裡的人', h('p', null, on.people.map((q) => who(b, q)).join('、'))), on.grudge.length > 0 && sec('有帳要算', ...on.grudge.map((q) => h('p', null, h('b', null, `${who(b, q.with)}　`), q.why)))))];
  }
  const all = b.all('fellow').filter((q) => `fellow:${q.id}` in v.bond || v.party.includes(`fellow:${q.id}`) || `fellow:${q.id}` in v.did), on = all.find((q) => q.id === c.at.fellow) ?? all[0];
  if (!on) return [bar, blank('還沒有認識的登環者', '城門邊、酒館的長桌，常有人在等最後一個同伴。先說上話，名字才會寫進來。')];
  const at = (q: daily.Fellow) => { const d = [...q.day].sort((x, y) => x.from - y.from); return d.findLast((o) => o.from <= n.hour) ?? d.at(-1); }, r: daily.Ref = `fellow:${on.id}`, here = v.party.includes(r), d = at(on), full = v.party.length >= 3;
  return [bar, h('div.two.side', null, h('div.list', null, scroll('fellows', ...all.map((q) => h(`button.line${q === on ? '.on' : ''}`, { key: q.id, 'aria-pressed': String(q === on), onclick: () => { c.at.fellow = q.id; c.redraw(); } }, h('b', null, q.name, h('i.tag', null, '居民')), h('small', null, v.party.includes(`fellow:${q.id}`) ? '跟你一起走' : at(q)?.do ?? '不知道在哪裡'))))),
    h('div.col', null, scroll(`fellow-${on.id}`, h('h3', null, on.name, h('i.tag', null, '居民')), h('p.hand', null, on.aim), sec('打起來的時候', h('p', null, `${STYLE[on.style]}。`), h('p.soft', null, on.wont)), sec('現在', h('p', null, here ? '跟你一起走。' : d ? `在${who(b, d.at)}，${d.do}。` : '沒有人知道。')), on.shuns.length > 0 && sec('不去的地方', h('p', null, on.shuns.map((q) => who(b, q)).join('、'))), on.team && h('p.soft', null, `平常跟${who(b, on.team)}的人一起。`)),
      h('div.acts', null, here ? btn('先分開走', () => c.send({ k: 'party', ref: r, pick: 'leave' }, () => c.say('「那，回頭見。」')), '', { key: 'leave' }) : btn('邀他一起走', () => c.send({ k: 'party', ref: r, pick: 'join' }, () => c.say(`${on.name}跟上來了。`)), 'go', { key: 'join', disabled: full }), full && !here && h('span.soft', null, '已經四個人了，路上會太擠。'))))];
}

// ---------------------------------------------------------------- 交易／工作檯：換上去差在哪
export function trade(c: Ctx): HTMLElement[] {
  if (!c.port) return wet(); const b = c.port.book, v = c.port.view(), near = c.host.near?.() ?? null, bench = c.arg.bench ?? (!c.arg.at ? near?.bench : undefined); if (bench) return craft(c, v, bench);
  const at = c.arg.at ?? near?.shop ?? c.memo.shop, place = at && (b.get(at as `place:${string}`) as daily.Place | undefined);
  if (!at || !place) return [blank('還沒有逛過哪間鋪子', '走到櫃檯前，價目就會抄在這裡。之後走遠了也翻得到。')]; if (c.memo.shop !== at) { c.memo.shop = at; c.keep(); }
  const far = !!c.host.near && near?.shop !== at, ware = c.port.shelf(at), mine = v.bag.map((q) => ({ ...q, back: ware.find((w) => w.item === q.item)?.back ?? sells(c, place, q.item) })).filter((q) => q.back > 0), tab = c.at.tab ?? '都看', shown = ware.filter((w) => tab === '都看' || (tab === '裝備' ? !!gear(b, w.item) : tab === '吃的' ? sortOf(b, w.item) === '吃的' : !gear(b, w.item) && sortOf(b, w.item) !== '吃的'));
  const sell = c.at.side === 'sell', list = sell ? mine.map((q) => q.item) : shown.map((w) => w.item), pick = list.includes(c.at.pick as daily.Item) ? (c.at.pick as daily.Item) : list[0], w = ware.find((q) => q.item === pick);
  const price = (q: Ware): HTMLElement => h(`span.price${q.price > v.leaf ? '.short' : ''}`, null, icon('coin', 32), String(q.price));
  const row = (q: Ware): HTMLElement => h(`button.ware${q.item === pick && !sell ? '.on' : ''}`, { key: `w-${q.item}`, 'aria-pressed': String(q.item === pick && !sell), onclick: () => { c.at.side = ''; c.at.pick = q.item; c.redraw(); } }, pic(b, q.item), h('span', null, h('b', null, name(b, q.item)), h('small', null, q.left === 0 ? '今天賣完了' : q.price > v.leaf ? `還差 ${q.price - v.leaf} 枚` : q.left === null ? '' : `只剩 ${q.left} 個`)), price(q));
  const give1 = pick && mine.find((q) => q.item === pick), g = pick && gear(b, pick), on = g && v.worn[g.slot] && gear(b, v.worn[g.slot]!.gear);
  const mid = pick ? h('div.col', null, scroll(`w-${pick}`, about(c, pick, [], !sell), g && sec(on ? `跟身上的${on.name}比` : `身上的${SLOT[g.slot]}`, gap(g, on || undefined))), h('div.acts', null, sell ? btn(`賣掉　得 ${give1 ? give1.back : 0} 枚`, () => c.send({ k: 'sell', ref: pick, to: at }, () => { c.host.sound('coin', 0.8); c.say('銅葉落進手心，叮的一聲。'); }), 'go', { key: 'sell' }) : w && btn(w.price > v.leaf ? `還差 ${w.price - v.leaf} 枚銅葉` : w.no ? WHY[w.no] : `買下　${w.price} 枚`, () => c.send({ k: 'buy', ref: pick, to: at }, () => { c.host.sound('coin', 0.8); c.say(`${name(b, pick)}，放進行囊了。`); }), 'go', { key: 'buy', disabled: w.price > v.leaf || !!w.no }))) : blank('架上是空的', '今天的都賣完了。明天早一點來。');
  return [h('div.top', null, h('b.place', null, place.name), far && h('span.soft', null, '抄下來的價目，要買得走到櫃檯前'), h('span.coins', null, icon('coin', 32), `銅葉 ${v.leaf}`)), h('div.three', null, h('div.list', null, tabs(c, 'tab', ['都看', '裝備', '吃的', '雜貨'], tab), scroll('ware', ...shown.map(row), !shown.length && h('p.soft', null, '這裡沒有這一類。'))), mid, h('div.list', null, h('h3', null, '這裡肯收的'), scroll('mine', mine.length ? h('div.cells', null, mine.map((q) => cell(c, q.item, q.n, { key: `m-${q.item}`, 'aria-pressed': String(sell && pick === q.item), onclick: () => { c.at.side = 'sell'; c.at.pick = q.item; c.redraw(); }, oncontextmenu: (e: Event) => { e.preventDefault(); c.send({ k: 'sell', ref: q.item, to: at }, () => c.host.sound('coin', 0.8)); } }))) : h('p.soft', null, '你身上沒有他想要的。'))))];
}
/** 店裡不擺、但是肯收的東西：照內容寫的收購價。 */
function sells(c: Ctx, p: daily.Place, i: daily.Item): number { const t = thing(c.port!.book, i) ?? gear(c.port!.book, i), l = t?.buys ?? t?.sold ?? []; return t && p.shop && (l.includes(p.shop) || l.includes(p.id)) ? (t.sold ? Math.floor(t.price / 2) : t.price) : 0; }
function craft(c: Ctx, v: View, k: daily.Bench): HTMLElement[] {
  const b = c.port!.book, all = c.port!.bench(k), on = all.find((q) => q.recipe === c.at.recipe) ?? all.find((q) => q.can) ?? all[0], r = on && b.get(on.recipe as `recipe:${string}`); if (!on || !r) return [h('div.top', null, h('b.place', null, BENCH[k])), blank('你還不會用這個', '會的人就在附近。看他做一次，問他一句。')];
  const have = (i: daily.Item) => v.bag.find((q) => q.item === i)?.n ?? 0, out = gear(b, r.out[0]);
  return [h('div.top', null, h('b.place', null, BENCH[k]), h('span.soft', null, `會做 ${all.length} 樣`)), h('div.two.side', null, h('div.list', null, scroll('recipes', ...all.map((q) => { const t = b.get(q.recipe as `recipe:${string}`)!; return h(`button.ware${q === on ? '.on' : ''}`, { key: q.recipe, 'aria-pressed': String(q === on), onclick: () => { c.at.recipe = q.recipe; c.redraw(); } }, pic(b, t.out[0]), h('span', null, h('b', null, t.name), h('small', null, q.can ? '材料夠了' : `還缺${q.lack.map(([i]) => name(b, i)).join('、')}`))); }))),
    h('div.col', null, scroll(`r-${on.recipe}`, h('div.make', null, ...r.in.map(([i, n]) => h(`div.need${have(i) < n ? '.short' : ''}`, null, cell(c, i), h('span', null, `${name(b, i)}　${have(i)}／${n}`))), h('div.to', null, '→'), h('div.need', null, cell(c, r.out[0], r.out[1]), h('span', null, name(b, r.out[0])))), h('p.hand', null, r.craft), h('p.soft', null, `${who(b, r.teacher)}教的。`), about(c, r.out[0]), out && sec('跟身上的比', gap(out, (v.worn[out.slot] && gear(b, v.worn[out.slot]!.gear)) || undefined))), h('div.acts', null, btn(on.can ? '動手做' : '材料不夠', () => c.send({ k: 'make', ref: on.recipe }, () => { c.host.sound('hit-metal', 0.5); c.say(`做好了：${name(b, r.out[0])}。`); }), 'go', { key: 'make', disabled: !on.can }))))];
}

// ---------------------------------------------------------------- 按鍵與設定
export function prefs(c: Ctx): HTMLElement[] { return [scroll('prefs', ...c.host.prefs(c.redraw))]; }
export { ACTIONS, mark, uses };
