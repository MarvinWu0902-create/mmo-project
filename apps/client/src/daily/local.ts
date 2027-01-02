import { BASE, PACKS } from '@hengmu/content';
import { daily, Rng, type Clock, type V3 } from '@hengmu/core';
import type { Port } from './port.ts';

/** 存檔的鑰匙。整包一次寫入，所以不會出現「錢存了、東西沒存」。 */
export const KEY = 'hengmu-daily';
/** 以前的錢袋與行蹤，只讀一次，不改也不刪。 */
const OLD = 'hengmu-town-purse', OLD_NOW = 'hengmu-town-now';
/** 第一次來的人身上有幾枚。 */
const FIRST = 12;
export interface World {
  /** 世界的時鐘，直接拿 town 的日期、時刻、天氣。 */ clock(): Clock; /** 玩家站在哪裡。 */ at(): V3;
  /** 會動的東西在哪裡：居民編號（`n37`、`heling`）、`nook:…`、`fellow:…`、`thing:…@株`。找不到回 null。 */ where?(key: string): V3 | null;
}
type Store = Pick<Storage, 'getItem' | 'setItem'>;
interface Saved { v: 1; rev: number; state: daily.Daily }
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** 讀回來的東西可能是別的版本，也可能被改壞。少欄位就補上，帳不平就不收。 */
export function revive(raw: string | null): Saved | null {
  if (!raw) return null;
  try {
    const q = JSON.parse(raw) as Partial<Saved>, s = q.state; if (q.v !== 1 || !obj(s) || !obj(s.ledger) || !obj(s.ledger.bal) || !Array.isArray(s.ledger.log) || !Number.isSafeInteger(s.ledger.no) || !obj(s.who)) return null;
    for (const b of Object.values(s.ledger.bal)) if (!obj(b) || Object.values(b).some((n) => !Number.isSafeInteger(n))) return null; if (Object.keys(daily.drift(s.ledger)).length || daily.overdrawn(s.ledger).length) return null;
    const state: daily.Daily = { ...daily.newDaily(), ...s, who: Object.fromEntries(Object.entries(s.who).map(([k, me]) => [k, { ...daily.newSelf(), ...me }])) }; return { v: 1, rev: Number.isSafeInteger(q.rev) ? q.rev! : 0, state };
  } catch { return null; }
}
const counts = (v: unknown): Record<string, number> => (obj(v) ? Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]) && e[1] > 0)) : {});
const parse = (s: string | null): Record<string, unknown> => { try { const v: unknown = JSON.parse(s ?? '{}'); return obj(v) ? v : {}; } catch { return {}; } };

/** 單機的「伺服器」：規則跟連線版用同一份，只是住在同一個瀏覽器裡。 */
export class Local implements Port {
  readonly book: daily.Book; private s!: daily.Daily; private rev = 0; private raw: string | null = null; private ears = new Set<(f: daily.Fact) => void>(); private seen: { key: string; view: daily.View } | null = null;
  constructor(private readonly world: World, private readonly store: Store | null = globalThis.localStorage ?? null, private readonly who = 'me', book?: daily.Book) { this.book = book ?? daily.makeBook([BASE, ...Object.values(PACKS)]); this.load(); }
  /** 每次的亂數由「第幾筆帳、第幾個意圖」決定：重新整理不能重擲。 */
  private get c(): daily.Ctx { const me = daily.selfOf(this.s, this.who); return { book: this.book, clock: this.world.clock(), at: this.world.at(), rng: new Rng(this.s.ledger.no * 7919 + me.top * 104729 + 17), where: (k) => this.world.where?.(k) ?? null }; }
  private read(k: string): string | null { try { return this.store?.getItem(k) ?? null; } catch { return null; } }
  private load(): void {
    const raw = this.read(KEY), got = revive(raw) ?? revive(this.read(`${KEY}-back`)); this.raw = raw; this.seen = null;
    if (got) { this.s = got.state; this.rev = got.rev; daily.mendTracks(this.s, this.who, this.c); this.write(`${KEY}-back`, JSON.stringify({ v: 1, rev: this.rev, state: this.s })); return; }
    // 有存檔卻讀不懂：原樣留一份，不要直接蓋掉
    if (raw) this.write(`${KEY}-bad`, raw);
    this.s = daily.newDaily(); const old = this.read(OLD), p = parse(old), drop = parse(this.read(OLD_NOW)).drop, coins = typeof p.coins === 'number' && Number.isFinite(p.coins) ? p.coins : FIRST;
    daily.opening(this.s, this.who, this.c, coins, counts(p.bag), counts(p.bond), obj(drop) && typeof drop.coins === 'number' ? drop.coins : 0); this.save();
  }
  private write(k: string, v: string): boolean { try { this.store?.setItem(k, v); return true; } catch { return false; } }
  private save(): void { const t = JSON.stringify({ v: 1, rev: ++this.rev, state: this.s } satisfies Saved); if (this.write(KEY, t)) this.raw = t; }
  /** 另一個分頁剛剛存過，就先換成它的：後寫的不會把花掉的錢蓋回來。 */
  private fresh(): void { const now = this.read(KEY); if (now !== null && now !== this.raw) { const g = revive(now); if (g) { this.s = g.state; this.rev = g.rev; this.raw = now; this.seen = null; } } }
  private settle(r: daily.Result): daily.Result { if (!r.ok || r.again || (!r.facts.length && !r.entry)) return r; this.seen = null; this.save(); for (const f of r.facts) for (const e of [...this.ears]) try { e(f); } catch (x) { console.error(x); } return r; }

  /** 跟 send 一樣，但馬上回；單機的程式需要同一格就知道結果時用。 */
  now(w: daily.Wish): daily.Result { this.fresh(); return this.settle(daily.act(this.s, { ...w, who: this.who, id: `${this.who}#${daily.selfOf(this.s, this.who).top + 1}` }, this.c)); }
  send(w: daily.Wish): Promise<daily.Result> { return Promise.resolve(this.now(w)); }
  /** 世界發生的事。id 由事情本身決定（`dew:日:第幾顆`、`wolf:窩:日:第幾隻`、`ever:warden`），同一件事只算一次。只有單機的世界程式可以叫，介面不行。 */
  tell(w: Omit<daily.Witness, 'who'>): daily.Result { this.fresh(); return this.settle(daily.witness(this.s, { ...w, who: this.who }, this.c)); }
  /** 每秒叫一次：走到、等到的線自己往前。 */
  step(): void { this.settle(daily.tick(this.s, this.who, this.c)); }
  on(hear: (f: daily.Fact) => void): () => void { this.ears.add(hear); return () => { this.ears.delete(hear); }; }
  view(): daily.View { const k = this.world.clock(), key = `${k.day}|${Math.floor(k.hour * 2)}|${k.weather}`; if (this.seen?.key !== key) this.seen = { key, view: daily.viewOf(this.s, this.who, this.c) }; return this.seen.view; }
  shelf(at: daily.Ref): daily.Ware[] { return daily.shelfOf(this.s, this.who, this.c, at); }
  bench(kind: daily.Bench): daily.Craftable[] { return daily.benchOf(this.s, this.who, this.c, kind); }
  /** 接不接得到、為什麼；給委託板用。 */
  closed(ref: daily.Ref): daily.No | null { return daily.closed(this.s, this.who, this.c, ref); }
}
