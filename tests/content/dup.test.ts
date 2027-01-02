import { expect, test } from 'vitest';
import * as content from '@hengmu/content';
import { daily } from '@hengmu/core';
import { items, seen } from './all.ts';

const grams = (s: string): Set<string> => { const q = s.replace(/[^\u4e00-\u9fff]/g, ''), o = new Set<string>(); for (let i = 0; i + 3 <= q.length; i++) o.add(q.slice(i, i + 3)); return o; };
const long = (s: string): boolean => (s.match(/[\u4e00-\u9fff]/g) ?? []).length >= 12;
/** 新寫的跟新寫的、跟原本就有的，都比一遍。舊的跟舊的不比；風聲自己的筆記與走樣版本本來就像，也不比。 */
export function twins(mine: { ref: string; key?: string; text: string }[], old: string[], from = 0.5): { k: number; a: string; b: string }[] {
  const rows = [...old.map((text) => ({ ref: '原本就有', key: '', text })), ...mine].filter((r) => long(r.text)), start = old.filter(long).length, sets = rows.map((r) => grams(r.text)), inv = new Map<string, number[]>(), out: { k: number; a: string; b: string }[] = [];
  sets.forEach((g, i) => { const hit = new Map<number, number>(); for (const k of g) { const l = inv.get(k); if (l) { if (i >= start) for (const j of l) hit.set(j, (hit.get(j) ?? 0) + 1); l.push(i); } else inv.set(k, [i]); } for (const [j, n] of hit) { if (rows[i]!.ref === rows[j]!.ref && [rows[i]!.key, rows[j]!.key].some((q) => q === 'note' || q === 'told')) continue; const k = n / Math.min(g.size, sets[j]!.size); if (n >= 3 && k >= from && rows[i]!.text !== rows[j]!.text) out.push({ k, a: `${rows[i]!.ref}「${rows[i]!.text}」`, b: `${rows[j]!.ref}「${rows[j]!.text}」` }); else if (rows[i]!.text === rows[j]!.text) out.push({ k: 1, a: `${rows[i]!.ref}「${rows[i]!.text}」`, b: rows[j]!.ref }); } });
  return out.sort((a, b) => b.k - a.k);
}
test('十二字以上的句子，兩兩不太像（三字片段重疊 0.6 以上就紅燈）', () => {
  const { BASE: _b, PACKS: _p, ...rest } = content; void _b; void _p; const old = [...new Set(daily.textsIn(rest).map((t) => t.text))], mine = items.flatMap((i) => seen(i.e).map((t) => ({ ref: i.ref, key: t.key, text: t.text }))), l = twins(mine, old), show = (q: { k: number; a: string; b: string }): string => `${q.k.toFixed(2)} ${q.a} ＝ ${q.b}`;
  const near = l.filter((q) => q.k < 0.6); if (near.length) console.warn(`有點像，請人看一眼：\n${near.slice(0, 40).map(show).join('\n')}`); expect(l.filter((q) => q.k >= 0.6).map(show)).toEqual([]);
});
test('這把尺量得出來', () => { expect(twins([{ ref: 'a', text: '那個走路會東看西看的人今天又來了' }, { ref: 'b', text: '今天又來了那個走路會東看西看的人' }], []).length).toBe(1); expect(twins([{ ref: 'a', text: '灰麥餅剛出爐，旁邊那盤自己拿去' }, { ref: 'b', text: '水井很深，水面映著上環的根與燈' }], [])).toEqual([]); });
