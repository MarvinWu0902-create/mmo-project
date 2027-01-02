import { expect, test } from 'vitest';
import { daily } from '@hengmu/core';
import { book, FOREIGN, items, seen, SYSTEMIC, TABOO } from './all.ts';

test('沒有禁用詞、系統腔與別人作品的專有名詞', () => {
  const bad: string[] = [];
  for (const i of items) { for (const t of seen(i.e)) { for (const w of [...TABOO, ...SYSTEMIC, ...FOREIGN]) if (t.text.includes(w)) bad.push(`${i.ref} ${t.key}：「${w}」← ${t.text}`); if (/[一二三四五六七八九十百]年|上週|星期|禮拜|每個月|小時(?!候)|分鐘/.test(t.text)) bad.push(`${i.ref} ${t.key}：年月的說法 ← ${t.text}`); } for (const t of daily.textsIn(i.e)) { for (const w of FOREIGN) if (t.text.includes(w)) bad.push(`${i.ref} ${t.key}：「${w}」`); if (/馱山獸(以前)?不只一隻|不只一隻馱山獸/.test(t.text)) bad.push(`${i.ref} ${t.key}：這件事沒有被採用`); } }
  expect(bad).toEqual([]);
});
test('一個對話框 42 字內，一次最多 3 框；書信每行 80 字內', () => {
  const bad: string[] = [], box = (ref: string, v: unknown, key = ''): void => { if (Array.isArray(v)) { if (['text', 'say', 'see', 'ask', 'later'].includes(key) && v.length && v.every((x) => typeof x === 'string') && !ref.startsWith('letter:') && v.length > 3) bad.push(`${ref} ${key}：一次 ${v.length} 框 ← ${v[0]}`); v.forEach((x) => box(ref, x, key)); } else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => box(ref, x, k)); };
  for (const i of items) { box(i.ref, i.e); for (const t of seen(i.e)) if (t.text.length > (i.kind === 'letter' ? 80 : 42)) bad.push(`${i.ref} ${t.key}：${t.text.length} 字 ← ${t.text}`); }
  expect(bad).toEqual([]);
});
test('不要每句都用同一種腔調', () => {
  const all = items.flatMap((i) => seen(i.e).map((t) => t.text)).filter((t) => t.length >= 6), share = (f: (t: string) => boolean): number => all.filter(f).length / Math.max(1, all.length); if (all.length < 100) return;
  expect(share((t) => t.startsWith('……')), '「……」開頭').toBeLessThan(0.04); expect(share((t) => /不是[^，。]{1,12}，(而)?是/.test(t)), '「不是 A，是 B」').toBeLessThan(0.015);
});
test('每一種說話的時刻都有寫', () => { for (const p of book.all('person')) if (p.id.includes('.')) for (const m of daily.PERSON_MOMENTS) expect(p.lines[m].length, `${p.id} ${m}`).toBeGreaterThan(0); for (const f of book.all('fellow')) { for (const m of daily.FELLOW_MOMENTS) expect(f.lines[m].length, `${f.id} ${m}`).toBeGreaterThan(0); expect(new Set(f.day.map((d) => d.at)).size, `${f.id} 的一天`).toBeGreaterThanOrEqual(3); } });
