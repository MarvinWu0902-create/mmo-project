/** 消息：你在城外做過的事，會在城裡一個傳一個。時間以小時計。 */
export type Tale = 'songs' | 'gate' | 'bright' | 'beast' | 'street';
export const TALES: Tale[] = ['songs', 'gate', 'bright', 'beast', 'street'];
/** 傳開的速度：幾個小時後大約六成的人聽過。抬頭就看得見的傳得快。 */
const PACE: Record<Tale, number> = { songs: 22, gate: 16, bright: 7, beast: 26, street: 20 };
const hash = (a: string, b: string): number => { let h = 2166136261; for (const c of a + b) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export class News {
  private readonly since = new Map<Tale, number>(); private readonly told = new Set<string>();
  /** 一件事開始有人知道。回傳是不是新的。 */
  learn(k: Tale, now: number): boolean { if (this.since.has(k)) return false; this.since.set(k, now); return true; }
  has(k: Tale): boolean { return this.since.has(k); }
  /** 現在有多少比例的人聽過。 */
  reach(k: Tale, now: number): number { const s = this.since.get(k); return s === undefined ? 0 : 1 - Math.exp(-Math.max(0, now - s + 0.6) / PACE[k]); }
  knows(who: string, k: Tale, now: number): boolean { return hash(who, k) < this.reach(k, now); }
  /** 這個人還沒跟你提過的消息，最新的先講。 */
  fresh(who: string, now: number): Tale | null { const l = TALES.filter((k) => this.knows(who, k, now) && !this.told.has(`${who}/${k}`)); return l.sort((a, b) => this.since.get(b)! - this.since.get(a)!)[0] ?? null; }
  tell(who: string, k: Tale): void { this.told.add(`${who}/${k}`); }
  /** 兩個人都聽過的事，會變成他們的話題。 */
  shared(a: string, b: string, now: number, seed: number): Tale | null { const l = TALES.filter((k) => this.knows(a, k, now) && this.knows(b, k, now)); return l.length && seed % 100 < 42 ? l[seed % l.length]! : null; }
  save(now: number): { age: Partial<Record<Tale, number>>; told: string[] } { return { age: Object.fromEntries([...this.since].map(([k, v]) => [k, Math.round((now - v) * 10) / 10])), told: [...this.told] }; }
  load(s: { age?: Partial<Record<Tale, number>>; told?: string[] }, now: number): void { for (const k of TALES) { const a = Number(s.age?.[k]); if (Number.isFinite(a) && a >= 0) this.since.set(k, now - a); } if (Array.isArray(s.told)) for (const q of s.told) if (typeof q === 'string') this.told.add(q); }
}
