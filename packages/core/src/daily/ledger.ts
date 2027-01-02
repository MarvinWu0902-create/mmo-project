import type { Acct, Coin, Entry$, Item, Ledger, Move } from './types.ts';

/** 流水只留最後這麼多筆；餘額是另外存的，所以丟掉舊流水不影響數字。 */
export const LOG = 200;
/** 只有世界與店可以欠。 */
const mayOwe = (a: string): boolean => a.startsWith('world:') || a.startsWith('shop:');
export const newLedger = (): Ledger => ({ no: 0, bal: {}, log: [] });
export const have = (l: Ledger, a: Acct, t: Item | Coin): number => l.bal[a]?.[t] ?? 0;
/** 一個帳戶裡全部的東西，不含銅葉。 */
export const goods = (l: Ledger, a: Acct): [Item, number][] => Object.entries(l.bal[a] ?? {}).filter(([k]) => k !== 'leaf') as [Item, number][];

/** 記一筆：整批成功，或完全不發生（回 null）。 */
export function post(l: Ledger, key: string, why: Entry$['why'], k: { day: number; hour: number }, moves: Move[]): Entry$ | null {
  const net = new Map<string, Map<string, number>>(), add = (a: string, t: string, n: number): void => { let m = net.get(a); if (!m) net.set(a, (m = new Map())); m.set(t, (m.get(t) ?? 0) + n); };
  for (const m of moves) { if (!Number.isSafeInteger(m.n) || m.n <= 0 || m.from === m.to) return null; add(m.from, m.thing, -m.n); add(m.to, m.thing, m.n); }
  for (const [a, m] of net) for (const [t, n] of m) { const v = (l.bal[a]?.[t] ?? 0) + n; if (!Number.isSafeInteger(v) || (v < 0 && !mayOwe(a))) return null; }
  for (const [a, m] of net) { const b = (l.bal[a] ??= {}); for (const [t, n] of m) { const v = (b[t] ?? 0) + n; if (v) b[t] = v; else delete b[t]; } if (!Object.keys(b).length) delete l.bal[a]; }
  const e: Entry$ = { no: ++l.no, key, day: k.day, hour: k.hour, why, moves }; l.log.push(e); if (l.log.length > LOG) l.log.splice(0, l.log.length - LOG);
  return e;
}
/** 每一種東西在所有帳戶的總和。借貸差額就是這裡不為 0 的部分，所以永遠應該是空的。 */
export function drift(l: Ledger): Record<string, number> { const out: Record<string, number> = {}; for (const b of Object.values(l.bal)) for (const [t, n] of Object.entries(b)) out[t] = (out[t] ?? 0) + n; for (const t of Object.keys(out)) if (!out[t]) delete out[t]; return out; }
/** 不該為負的帳戶有沒有變成負的。 */
export const overdrawn = (l: Ledger): string[] => Object.entries(l.bal).filter(([a, b]) => !mayOwe(a) && Object.values(b).some((n) => n < 0)).map(([a]) => a);
