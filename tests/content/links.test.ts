import { expect, test } from 'vitest';
import { book, items } from './all.ts';

test('每件指出三件以上不同的東西', () => { const thin = items.filter((i) => book.out(i.ref).length < 3).map((i) => `${i.ref}（${i.file}）只有 ${book.out(i.ref).length}`); expect(thin).toEqual([]); });
test('每件都有人指向它（小角落除外）', () => { const lone = items.filter((i) => i.kind !== 'nook' && !book.into(i.ref).length).map((i) => `${i.ref}（${i.file}）`); expect(lone, '拿掉它不會影響任何東西').toEqual([]); });
test('報告連結總數', () => { const n = items.reduce((a, i) => a + book.out(i.ref).length, 0); console.info(`內容 ${items.length} 件，連結 ${n} 條，平均 ${(n / Math.max(1, items.length)).toFixed(1)}`); expect(n).toBeGreaterThanOrEqual(0); });
