import type { Book, Entry, Kind, Pack, Ref, Shelf } from './types.ts';

/** 分冊裡的欄位名 → 種類。 */
export const FIELDS = { places: 'place', nooks: 'nook', people: 'person', fellows: 'fellow', orders: 'order', titles: 'title', things: 'thing', gear: 'gear', recipes: 'recipe', quests: 'quest', stories: 'story', legends: 'legend', rumors: 'rumor', letters: 'letter', foes: 'foe', arts: 'art', tunes: 'tune', scenes: 'scene', roads: 'road' } as const satisfies Record<keyof Pack, Kind>;
export const kindOf = (ref: string): Kind => ref.slice(0, ref.indexOf(':')) as Kind;
export const idOf = (ref: string): string => ref.slice(ref.indexOf(':') + 1);
/** 城裡 500 人每一位都指得到：`person:n0` 到 `person:n494`。 */
const CROWD = /^person:n(\d|[1-9]\d|[1-3]\d\d|4[0-8]\d|49[0-4])$/;
const REF = /^(place|nook|person|fellow|order|thing|gear|recipe|quest|story|legend|rumor|letter|foe|art|title|tune|scene|road):[a-z0-9.-]+$/i;

/** 一件內容裡出現過的所有引用：不必記得哪個欄位有，凡是長得像引用的字串都算。 */
export function refsIn(v: unknown, out = new Set<Ref>()): Set<Ref> {
  if (typeof v === 'string') { if (REF.test(v)) out.add(v as Ref); } else if (Array.isArray(v)) for (const x of v) refsIn(x, out); else if (v && typeof v === 'object') for (const x of Object.values(v)) refsIn(x, out);
  return out;
}
/** 一件內容裡所有給人看的字。key 是欄位名，用來分辨「說出口的」與「給審稿看的」。 */
export function textsIn(v: unknown, key = '', out: { key: string; text: string }[] = []): { key: string; text: string }[] {
  if (typeof v === 'string') { if (/[\u4e00-\u9fff]/.test(v)) out.push({ key, text: v }); } else if (Array.isArray(v)) for (const x of v) textsIn(x, key, out); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) textsIn(x, k, out);
  return out;
}

export function makeBook(packs: readonly Pack[]): Book {
  const map = new Map<string, Entry>(), lists = new Map<Kind, Entry[]>(), outs = new Map<string, Ref[]>(), ins = new Map<string, Ref[]>(), none: readonly Ref[] = [], shut = new Set<string>();
  const opens = (v: unknown): void => { if (Array.isArray(v)) v.forEach(opens); else if (v && typeof v === 'object') { const o = v as { k?: unknown; ref?: unknown }; if (o.k === 'open' && typeof o.ref === 'string') shut.add(o.ref); Object.values(v).forEach(opens); } };
  for (const p of packs) for (const [f, kind] of Object.entries(FIELDS)) for (const e of (p[f as keyof Pack] ?? []) as Entry[]) { const r = `${kind}:${e.id}`; if (map.has(r)) throw new Error(`編號重複：${r}`); map.set(r, e); const l = lists.get(kind); if (l) l.push(e); else lists.set(kind, [e]); }
  for (const [r, e] of map) { opens(e); const l = [...refsIn(e)].filter((q) => q !== r); outs.set(r, l); for (const q of l) { const b = ins.get(q); if (b) b.push(r as Ref); else ins.set(q, [r as Ref]); } }
  const book: Book = {
    get: <K extends Kind>(ref: `${K}:${string}`) => map.get(ref) as Shelf[K] | undefined,
    all: <K extends Kind>(kind: K) => (lists.get(kind) ?? []) as Shelf[K][],
    has: (ref) => map.has(ref) || CROWD.test(ref),
    spot(ref) { const k = kindOf(ref); if (k === 'place') { const p = map.get(ref) as Shelf['place'] | undefined; return p ? { at: [p.x, p.z], r: p.r } : null; } if (k === 'foe') { const f = map.get(ref) as Shelf['foe'] | undefined; return f ? book.spot(f.at) : null; } return null; },
    gated: (ref) => shut.has(ref), into: (ref) => ins.get(ref) ?? none, out: (ref) => outs.get(ref) ?? none,
  };
  return book;
}
/** 居民編號（town.residents 的 id）→ 內容裡的那個人；沒有專屬內容就是 `person:n37`。 */
export function personOf(book: Book, body: string): Ref { const p = book.all('person').find((q) => q.body === body && q.id !== body) ?? book.all('fellow').find((q) => q.body === body); return p ? (`${book.has(`person:${p.id}`) ? 'person' : 'fellow'}:${p.id}` as Ref) : `person:${body}`; }
/** 這個人的身體編號；地點、小物沒有身體，直接用引用去問。 */
export function bodyOf(book: Book, ref: Ref): string { const k = kindOf(ref); if (k === 'person') return book.get(ref as `person:${string}`)?.body ?? idOf(ref); if (k === 'fellow') return book.get(ref as `fellow:${string}`)?.body ?? ref; return ref; }
/** 同一個人只有一份交情：不論從 `person:west.ropewright` 還是 `person:n46` 提到他，都記在身體那個編號上。 */
export const soul = (book: Book, ref: Ref): Ref => { const k = kindOf(ref), b = k === 'person' || k === 'fellow' ? bodyOf(book, ref) : ref; return b === ref ? ref : `person:${b}`; };
