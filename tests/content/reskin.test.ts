import { expect, test } from 'vitest';
import type { daily } from '@hengmu/core';
import { book } from './all.ts';

/** 把委託化成六格：動詞順序、場所種類、阻礙、抉擇、餘波、委託人處境。換人名、換東西，六格不會變。 */
export function shape(q: daily.Quest): string[] {
  const where = (b: daily.Beat): string => { const r = b.at && (typeof b.at === 'string' ? b.at : b.at.near); return !r ? '-' : r.startsWith('place:') ? book.get(r as `place:${string}`)?.kind ?? '?' : r.slice(0, r.indexOf(':')); }, echoes = (l: readonly daily.Echo[] | undefined): string => (l ?? []).map((e) => e.k).sort().join('+');
  return [q.beats.map((b) => b.do).join('>'), [...new Set(q.beats.map(where))].sort().join('+'), q.snag, q.beats.flatMap((b) => (Array.isArray(b.next) ? [b.next.map((o) => `${o.to === null ? '止' : '續'}${echoes(o.after)}`).sort().join('|')] : [])).join('/'), echoes([...q.after, ...q.beats.flatMap((b) => b.after ?? [])]), q.plight];
}
export const same = (a: string[], b: string[]): number => a.filter((v, i) => v === b[i]).length;
test('兩件委託不會有五格以上相同', () => { const l = book.all('quest').map((q) => [q, shape(q)] as const), bad: string[] = []; l.forEach(([a, s], i) => { for (const [b, t] of l.slice(0, i)) { const n = same(s, t); if (n >= 5) bad.push(`${a.id} 與 ${b.id} 有 ${n} 格一樣：${s.filter((v, k) => v === t[k]).join('；')}`); } }); expect(bad).toEqual([]); });
test('同一種動詞順序最多占 5%（二十件以內，最多兩件）', () => { const c = new Map<string, string[]>(); for (const q of book.all('quest')) { const k = shape(q)[0]!; c.set(k, [...(c.get(k) ?? []), q.id]); } const most = Math.max(2, Math.floor(book.all('quest').length * 0.05)); expect([...c].filter(([, l]) => l.length > most).map(([k, l]) => `${k}：${l.join('、')}`)).toEqual([]); });
test('這把尺量得出來：換了人名與東西，還是同一件', () => { const q = book.all('quest')[0]; if (!q) return; const twin = JSON.parse(JSON.stringify(q).replaceAll('person:azhen', 'person:n0')) as daily.Quest; twin.name = '別的名字'; expect(same(shape(q), shape(twin))).toBe(6); });
