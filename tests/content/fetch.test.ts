import { expect, test } from 'vitest';
import type { daily } from '@hengmu/core';
import { book } from './all.ts';

/** 純跑腿：只有走、拿、給、說，沒有抉擇。 */
export const errand = (q: daily.Quest): boolean => q.beats.every((b) => ['go', 'take', 'give', 'talk'].includes(b.do) && !Array.isArray(b.next));
test('純跑腿不超過一成，而且都有轉折', () => { const all = book.all('quest'), l = all.filter(errand); expect(l.length, `純跑腿：${l.map((q) => q.id).join('、')}`).toBeLessThanOrEqual(Math.floor(all.length * 0.1)); });
test('沒有抉擇的不超過一成；每件都寫了動機、轉折與處境', () => { const all = book.all('quest'), flat = all.filter((q) => !q.beats.some((b) => Array.isArray(b.next))); expect(flat.length, `沒有抉擇：${flat.map((q) => q.id).join('、')}`).toBeLessThanOrEqual(Math.floor(all.length * 0.1)); for (const q of all) { expect(q.turn.length, `${q.id} 的轉折`).toBeGreaterThanOrEqual(6); expect(q.why.length, `${q.id} 的動機`).toBeGreaterThanOrEqual(6); expect(q.why, `${q.id}：動機跟紙上寫的一樣`).not.toBe(q.ask.join('')); expect(q.ask.length, q.id).toBeGreaterThan(0); expect(q.drop.length, q.id).toBeGreaterThan(0); } });
