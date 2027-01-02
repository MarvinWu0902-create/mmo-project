import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { daily } from '@hengmu/core';
import { book } from './all.ts';

/** 機器只擋得住明顯的：共用句子、同一種開口。遮名配對要由沒看過稿的人做，用 `VOICE=/tmp/voice.txt npm run content` 出題。 */
const all = [...book.all('person').filter((p) => p.id.includes('.')), ...book.all('fellow')].map((p) => ({ id: p.id, name: p.name ?? p.id, lines: Object.values(p.lines as Record<string, daily.Line[]>).flatMap((l) => l.flatMap((q) => q.text)) }));
test('沒有兩個人說同一句話', () => { const who = new Map<string, string>(), bad: string[] = []; for (const p of all) for (const t of new Set(p.lines)) { const o = who.get(t); if (o && t.length > 4) bad.push(`${p.id} 與 ${o}：${t}`); who.set(t, p.id); } expect(bad).toEqual([]); });
test('第一次開口不是同一個起手式', () => { const c = new Map<string, string[]>(); for (const p of all) { const k = p.lines[0]?.replace(/[^\u4e00-\u9fff]/g, '').slice(0, 2) ?? ''; c.set(k, [...(c.get(k) ?? []), p.id]); } expect([...c].filter(([, l]) => l.length > 2).map(([k, l]) => `「${k}」：${l.join('、')}`)).toEqual([]); });
test('一個人不會每句都用同一個語尾', () => { const bad: string[] = []; for (const p of all) { if (p.lines.length < 8) continue; const c = new Map<string, number>(); for (const t of p.lines) { const k = t.replace(/[^\u4e00-\u9fff]/g, '').slice(-1); c.set(k, (c.get(k) ?? 0) + 1); } const [k, n] = [...c].sort((a, b) => b[1] - a[1])[0]!; if (n / p.lines.length > 0.45 && n > 5) bad.push(`${p.id} 有 ${n} 句以「${k}」結尾`); } expect(bad).toEqual([]); });
test('出遮名配對的題目', () => { const to = process.env.VOICE; if (!to) return; const l = all.flatMap((p) => p.lines.filter((t) => t.length >= 8).slice(0, 4).map((t) => [t, p.name] as const)).sort((a, b) => a[0].charCodeAt(2) - b[0].charCodeAt(2)).slice(0, 20); writeFileSync(to, `${l.map(([t], i) => `${i + 1}. ${t}`).join('\n')}\n\n人選：${[...new Set(l.map((q) => q[1]))].sort().join('、')}\n\n${'\n'.repeat(30)}答案：${l.map((q, i) => `${i + 1}${q[1]}`).join(' ')}\n`); });
