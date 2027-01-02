import { expect, test } from 'vitest';
import { daily } from '@hengmu/core';
import { book, items, paths, pendable, threads } from './all.ts';

test('編號照規矩，而且以分冊名開頭', () => { for (const i of items) { expect(i.e.id, `${i.file} 的編號`).toMatch(/^[a-z0-9]+\.[a-z0-9][a-z0-9-]*$/); expect(i.e.id.split('.')[0], i.ref).toBe(i.prefix); } });
test('指到的東西都存在；別人還沒交的列成「待補」，整合時（STRICT=1）必須是 0', () => {
  const bad: string[] = [], wait: string[] = [];
  for (const i of items) for (const r of daily.refsIn(i.e)) if (!book.has(r)) (pendable(r) ? wait : bad).push(`${i.ref}（${i.file}）→ ${r}`);
  if (wait.length) console.warn(`待補 ${wait.length}：\n${wait.join('\n')}`); expect(bad, '打錯字，或不在 IDS.md 裡').toEqual([]); if (process.env.STRICT) expect(wait).toEqual([]);
});
test('欄位指對種類：誰是人、在哪裡是地方、要給的是東西', () => {
  const bad: string[] = [], want = (ref: string, r: daily.Ref | undefined, ...k: daily.Kind[]): void => { if (r && !k.includes(daily.kindOf(r))) bad.push(`${ref}：${r} 應該是 ${k.join('／')}`); };
  for (const [ref, l] of threads) { want(ref, l.who, 'person', 'fellow', 'nook', 'order'); if ('board' in l) want(ref, (l as daily.Quest).board, 'place', 'nook'); for (const b of l.beats) { const at = b.at && (typeof b.at === 'string' ? b.at : b.at.near); want(`${ref} ${b.id}`, at, 'place', 'person', 'fellow', 'nook', 'letter', 'foe'); if (['take', 'give', 'make'].includes(b.do)) { want(`${ref} ${b.id}`, b.what, 'thing', 'gear'); if (!b.what) bad.push(`${ref} ${b.id}：${b.do} 要寫 what`); } if (b.do === 'fight' || b.do === 'spare') { want(`${ref} ${b.id}`, b.what, 'foe'); if (!b.what) bad.push(`${ref} ${b.id}：${b.do} 要寫 what`); } if (['go', 'look', 'guard', 'search', 'listen'].includes(b.do) && !b.at) bad.push(`${ref} ${b.id}：${b.do} 要寫 at`); } }
  for (const r of book.all('recipe')) { want(r.id, r.teacher, 'person', 'fellow', 'letter'); } for (const g of book.all('letter')) { want(g.id, g.by, 'person', 'fellow', 'order'); want(g.id, g.at, 'place', 'nook', 'person'); }
  expect(bad).toEqual([]);
});
test('條件會成立', () => {
  const bad: string[] = [], walk = (ref: string, v: unknown): void => { if (Array.isArray(v)) v.forEach((x) => walk(ref, x)); else if (v && typeof v === 'object') { const w = (v as { when?: daily.Entry['when'] }).when; if (w) { if (w.hour && (w.hour[0] === w.hour[1] || w.hour.some((h) => h < 0 || h > 24))) bad.push(`${ref}：hour ${w.hour.join('–')}`); if (w.weather && !w.weather.length) bad.push(`${ref}：weather 是空的`); if (w.every && (w.every[0] < 1 || w.every[1] < 0 || w.every[1] >= w.every[0])) bad.push(`${ref}：every`); if (w.after && w.weather?.length === 1 && w.weather[0] === w.after) bad.push(`${ref}：不可能同時「正在」又「剛過」`); } Object.values(v).forEach((x) => walk(ref, x)); } };
  for (const i of items) walk(i.ref, i.e); expect(bad).toEqual([]);
});
test('線接得起來：每一拍走得到、每條路都有盡頭、選項至少兩個而且結果不同', () => {
  const bad: string[] = [];
  for (const [ref, l] of threads) {
    const ids = l.beats.map((b) => b.id), all = paths(l), been = new Set(all.flatMap((p) => p.beats.map((b) => b.id))), opts = l.beats.flatMap((b) => (Array.isArray(b.next) ? b.next.map((o) => o.id) : []));
    if (new Set(ids).size !== ids.length) bad.push(`${ref}：拍的 id 重複`); if (new Set(opts).size !== opts.length) bad.push(`${ref}：選項 id 重複`); for (const id of ids) if (!been.has(id)) bad.push(`${ref}：走不到「${id}」，或它沒有盡頭`);
    for (const b of l.beats) { for (const to of Array.isArray(b.next) ? b.next.map((o) => o.to) : [b.next]) if (to !== null && !ids.includes(to)) bad.push(`${ref} ${b.id}：沒有「${to}」這一拍`); if ((b.do === 'choose') !== Array.isArray(b.next)) bad.push(`${ref} ${b.id}：choose 配選項，其他動詞不配`); if (Array.isArray(b.next)) { if (b.next.length < 2) bad.push(`${ref} ${b.id}：選項要兩個以上`); const ends = b.next.map((o) => JSON.stringify(all.filter((p) => p.picks.includes(o.id)).map((p) => p.echoes))); if (new Set(ends).size !== ends.length) bad.push(`${ref} ${b.id}：選哪個都一樣`); } if (b.how && b.do !== 'try') bad.push(`${ref} ${b.id}：how 只配 try`); }
    if (all.some((p) => !p.echoes.length)) bad.push(`${ref}：有一種走法沒有留下任何餘波`);
  }
  for (const i of items) { const walk = (v: unknown): void => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { const e = v as daily.Echo; if (e.k === 'place' && book.has(e.nook) && !book.get(e.nook as `nook:${string}`)?.states?.[e.state]) bad.push(`${i.ref}：${e.nook} 沒有「${e.state}」這個樣子`); Object.values(v).forEach(walk); } }; walk(i.e); }
  expect(bad).toEqual([]);
});
test('傳說：三種說法、一對矛盾、一種全錯，揭露推翻得了其中一種', () => {
  for (const l of book.all('legend')) { expect(l.says.length, l.id).toBeGreaterThanOrEqual(3); const c = new Map<string, number>(); for (const s of l.says) if (s.clash) c.set(s.clash, (c.get(s.clash) ?? 0) + 1); expect([...c.values()].some((n) => n > 1), `${l.id} 沒有互相矛盾的說法`).toBe(true); expect(l.says.some((s) => s.truth === 'no'), `${l.id} 沒有一種是錯的`).toBe(true); expect(l.turns.length, l.id).toBeGreaterThan(0); for (const t of l.turns) expect(l.says[t]?.truth, `${l.id} 推翻的第 ${t} 種說法`).not.toBe('yes'); expect(l.beats.some((b) => ['try', 'wait', 'listen', 'make'].includes(b.do) || (b.do === 'look' && b.when)), `${l.id} 沒有一拍是玩家自己試`).toBe(true); }
});
test('東西至少兩種用處；裝備一定有一樣手感或特性不同；款式從清單挑', () => {
  for (const i of items) { if (i.kind === 'thing') { const t = i.e as daily.Thing; expect(new Set(t.uses.map((u) => JSON.stringify(u))).size, `${i.ref} 的用處`).toBeGreaterThanOrEqual(2); expect(!!(t.sold?.length || t.buys?.length || t.grow) || book.into(i.ref).length > 0, `${i.ref} 沒有地方得到`).toBe(true); for (const u of t.uses) if (u.k === 'craft' && book.has(u.for)) { const r = book.get(u.for as `recipe:${string}`)!; expect([...r.in, ...(r.flaw?.in ?? [])].some(([x]) => x === i.ref), `${i.ref} 說能做 ${u.for}，配方裡卻沒有它`).toBe(true); } } if (i.kind === 'gear') { const g = i.e as daily.Gear; expect(!!g.quirk || Object.values(g.feel).some((v) => v && v !== 1), `${i.ref} 跟別件沒有差別`).toBe(true); expect(daily.SHAPES3[g.slot] as readonly string[], i.ref).toContain(g.look.shape); } }
  const feel = book.all('gear').map((g) => `${g.slot}${JSON.stringify(Object.entries(g.feel).sort())}${g.quirk ?? ''}`), twice = feel.filter((f, k) => feel.indexOf(f) !== k); expect(twice, '手感與特性完全一樣的裝備').toEqual([]);
});
