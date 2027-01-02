import { expect, test } from 'vitest';
import { NEWS_CHAT, NEWS_FIRST, NEWS_TALK, OLD_SAY, OLD_TALK, TABOO, WARDEN_TALK } from '@hengmu/content';
import { News, TALES } from '@hengmu/core';

const ids = Array.from({ length: 300 }, (_, i) => `c${i}`);
test('消息會慢慢傳開，知道的人不會又忘記', () => {
  const n = new News(); expect(n.reach('beast', 100)).toBe(0); expect(n.learn('beast', 100)).toBe(true); expect(n.learn('beast', 130)).toBe(false); let last = 0;
  for (const h of [1, 6, 24, 72]) { const k = ids.filter((q) => n.knows(q, 'beast', 100 + h)).length; expect(k).toBeGreaterThanOrEqual(last); last = k; } expect(ids.filter((q) => n.knows(q, 'beast', 101)).length).toBeLessThan(45); expect(last).toBeGreaterThan(250);
  n.learn('bright', 100); expect(n.reach('bright', 108)).toBeGreaterThan(n.reach('beast', 108));
});
test('每個人同一件事只跟你說一次；存檔後接著傳', () => {
  const n = new News(); n.learn('songs', 0); const who = ids.find((q) => n.knows(q, 'songs', 40))!; expect(n.fresh(who, 40)).toBe('songs'); n.tell(who, 'songs'); expect(n.fresh(who, 40)).toBeNull();
  const m = new News(); m.load(JSON.parse(JSON.stringify(n.save(40))), 24); expect(m.reach('songs', 24)).toBeCloseTo(n.reach('songs', 40), 2); expect(m.fresh(who, 24)).toBeNull(); new News().load({ age: { songs: NaN }, told: [3 as never] }, 1);
  let chat = 0; for (let s = 0; s < 400; s++) if (n.shared('c1', 'c2', 900, s)) chat++; expect(chat).toBeGreaterThan(100); expect(chat).toBeLessThan(230);
});
test('消息的文字合乎這個世界，長度放得下', () => {
  for (const k of TALES) { expect(NEWS_TALK[k]!.any.length).toBeGreaterThanOrEqual(3); expect(NEWS_CHAT[k]!.length).toBeGreaterThanOrEqual(2); for (const c of NEWS_CHAT[k]!) { expect(c.length).toBe(4); for (const t of c) expect(t.length, t).toBeLessThanOrEqual(32); } }
  const all = [...Object.values(NEWS_TALK).flatMap((q) => Object.values(q).flat(2)), ...Object.values(NEWS_CHAT).flat(2), ...NEWS_FIRST.text, NEWS_FIRST.note, NEWS_FIRST.wait, NEWS_FIRST.lamp, ...WARDEN_TALK.flat(), ...Object.values(OLD_SAY).flatMap((q) => [...q.hear, q.look, q.done]), ...OLD_TALK.truth]; for (const t of all) { expect(t.length, t).toBeLessThanOrEqual(64); for (const w of TABOO) expect(t).not.toContain(w); } expect(new Set(all.filter((t) => t.length > 6)).size).toBeGreaterThan(all.filter((t) => t.length > 6).length - 3);
});
