/** 布告欄每天換幾張：同一天看幾次都一樣，貼三天左右就換下來，別的登環者每天也會接走幾張。 */
export const BOARD = { most: 12, least: 4, stay: 3 };
/** 有人來撕紙的時刻。那時候板子前都有登環者。 */
export const TEARS = [9.7, 13.9, 16.4];
const hash = (s: string, n: number): number => { let h = 2166136261 ^ n; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** 這一天早上新舊紙一起算，板子上有哪些。 */
function up(ids: readonly string[], day: number): string[] {
  const every = Math.max(BOARD.stay + 1, Math.round((BOARD.stay * ids.length) / BOARD.most)), on = (id: string, d: number): boolean => ((d + Math.floor(hash(id, 1) * every)) % every + every) % every < BOARD.stay, list = ids.filter((id) => on(id, day));
  for (const id of [...ids].sort((a, b) => hash(a, 2) - hash(b, 2))) { if (list.length >= Math.min(BOARD.least, ids.length)) break; if (!list.includes(id)) list.push(id); }
  return list.sort((a, b) => hash(a, 3) - hash(b, 3)).slice(0, BOARD.most);
}
/** 這一天會被別人接走的，依時刻排。板子快空的時候，他們會留給你。 */
export function torn(ids: readonly string[], day: number): { id: string; at: number }[] {
  const old = new Set(before(ids, day)), list = up(ids, day).filter((id) => !old.has(id)), n = list.length > 8 ? 3 : list.length > 6 ? 2 : list.length > BOARD.least ? 1 : 0; return [...list].sort((a, b) => hash(a, day + 50) - hash(b, day + 50)).slice(0, n).map((id, i) => ({ id, at: TEARS[i]! }));
}
/** 前兩天被接走、到今天本來還貼著的。 */
function before(ids: readonly string[], day: number): string[] { const out: string[] = []; for (let d = Math.max(1, day - BOARD.stay + 1); d < day; d++) out.push(...up(ids, d).filter((id) => !out.includes(id)).sort((a, b) => hash(a, d + 50) - hash(b, d + 50)).slice(0, up(ids, d).length > 6 ? 2 : 0)); return out; }
/** 現在板子上看得到哪幾張。 */
export function posted(ids: readonly string[], day: number, hour: number): string[] { const gone = new Set([...before(ids, day), ...torn(ids, day).filter((q) => hour >= q.at).map((q) => q.id)]), list = up(ids, day).filter((id) => !gone.has(id)); return list.length || !ids.length ? list : up(ids, day).slice(0, 1); }
