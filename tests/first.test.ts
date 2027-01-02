import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { DAY, ERA, flow, readJourney, rover, roam, steady, Town, type GameEvent, type TownMap } from '@hengmu/core';
import { Drill, type Stage } from '../apps/client/src/game/drill.ts';
import { Hints, readTime } from '../apps/client/src/game/hints.ts';
import { ACTIONS, fill, load } from '../apps/client/src/game/settings.ts';
import { DRILL, HOW } from '@hengmu/content';

const map = JSON.parse(readFileSync(new URL('../apps/client/public/assets/street.json', import.meta.url), 'utf8')) as TownMap;
const idle = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false }, calm = { push: (x: number, z: number): [number, number] => [x, z], deck: () => -999, rain: 0, wind: 0.2, time: 0, say: () => {} };
const town = () => { const t = new Town(map, 4); t.residents.length = 0; return t; };

test('第一次來是早上；一天約 42 分鐘，「凝」占四分之一', () => {
  const t = town(); expect(t.hour).toBeGreaterThan(DAY.dawn + 1); expect(t.hour).toBeLessThan(9.5);
  let all = 0, night = 0, rolled = 0; const from = t.hour, day = t.day;
  for (let last = t.hour; !rolled || t.hour < from; last = t.hour) { t.step(0.1, idle); all += 0.1; if (t.hour >= DAY.dusk || t.hour < DAY.dawn) night += 0.1; if (t.hour < last) rolled++; if (all > 9000) break; }
  expect(all / 60).toBeGreaterThan(36); expect(all / 60).toBeLessThan(48); expect(night / all).toBeGreaterThan(0.2); expect(night / all).toBeLessThan(0.3); expect(t.day).toBe(day + 1); expect(rolled).toBe(1);
  expect(flow(23)).toBeGreaterThan(flow(12));
  // 從進城到天黑，至少有二十分鐘可以逛
  expect((DAY.dusk - DAY.first) / flow(12)).toBeGreaterThan(20);
});
test('離開時的樣子存得下來，也讀得回來', () => {
  const t = town(); t.hour = 14.25; t.setWeather('fog'); for (let i = 0; i < 300; i++) t.step(1 / 60, idle);
  const j = { day: 3, ...t.skies, pos: [262, 4.5, 40], yaw: 1.2, hp: 55, parcel: { item: '信', from: 'a', to: 'b', room: true, pay: 5 }, drop: { at: [250, 4, 52], coins: 7 } }, r = readJourney(JSON.parse(JSON.stringify(j)))!;
  expect(r).toEqual(j); const u = town(); u.resume(r); expect(u.skies).toEqual(t.skies); expect(u.weather).toBe('fog'); expect(u.fog).toBeGreaterThan(0.2);
});
test('壞掉的存檔不會讓人卡住', () => {
  for (const q of [null, 3, 'x', {}, { hour: 5 }, { day: 1, hour: 26, pos: [0, 0, 0] }, { day: 1, hour: 5, pos: [0, null, 0] }, { day: 1, hour: 5, pos: [1e9, 0, 0] }, { day: 0, hour: 5, pos: [0, 0, 0] }]) expect(readJourney(q)).toBeNull();
  const r = readJourney({ day: 2, hour: 5, pos: [1, 2, 3], hp: -4, weather: '下雪', parcel: { item: 3 }, drop: { at: [1, 2], coins: 9 }, rain: 'x' })!; expect(r).toMatchObject({ hp: 100, weather: 'clear', parcel: null, drop: null, rain: 0 });
});
test('飛著、掛著、坐著、拔著劍的時候，不拿來當下次的起點', () => {
  const t = town(), p = t.player; t.step(1 / 60, idle); expect(steady(t)).toBe(true);
  p.mode = 'glide'; expect(steady(t)).toBe(false); p.mode = 'walk'; p.ground = false; expect(steady(t)).toBe(false); p.ground = true; t.held = true; expect(steady(t)).toBe(false); t.held = false; t.sit(0); expect(steady(t)).toBe(false); t.sit(null);
  p.pos = [3206, 0, 17]; ERA.now = 1; expect(steady(t)).toBe(false); ERA.now = 0; expect(steady(t)).toBe(true);
});

test('提示會排隊：第一句讀得完，重要的先說，不會被蓋掉', () => {
  const h = new Hints(), a = '慢慢走就好。靠近東西，會出現可以做的事。', go = (s: number) => { let x = ''; for (let i = 0; i < s * 20; i++) x = h.step(0.05); return x; };
  h.push(a); expect(go(1.5)).toBe(a); h.push('四座城門今天都開著。'); h.push('教你一件事。', 2); expect(go(readTime(a) - 1.7)).toBe(a);
  expect(go(0.4)).toBe('教你一件事。'); expect(go(readTime('教你一件事。') + 0.1)).toBe('四座城門今天都開著。'); expect(go(9)).toBe('');
});
test('急的話馬上說，被打斷的教學之後再說一次；過去的事不再提', () => {
  const h = new Hints(); h.push('教學。', 2); h.step(0.5); h.push('狼看見你了。', 3, 'wolf'); expect(h.step(0.05)).toBe('狼看見你了。'); h.drop('wolf'); expect(h.step(0.05)).toBe('教學。');
  h.clear(); h.push('甲'); for (let i = 0; i < 30; i++) h.push(`閒話${i}`); h.push('重要', 2); expect(h.queued).toBeLessThanOrEqual(5); let seen = ''; for (let i = 0; i < 200; i++) seen += h.step(0.1); expect(seen).toContain('重要');
  h.clear(); h.hold = '按住格擋。'; expect(h.step(0.1)).toBe('按住格擋。'); h.push('別的事。'); expect(h.step(0.1)).toBe('別的事。');
  h.clear(); h.push('石碑第一句', 0); h.step(0.3); h.push('石碑第二句', 0); expect(h.step(0.05), '玩家自己點的，馬上換下一句').toBe('石碑第二句');
});
test('第一次拔劍分步教，做到就換下一步，教過不再教', () => {
  const told = new Set<Stage>(), d = new Drill((k) => told.has(k), (k) => told.add(k)), e = (type: GameEvent['type']): GameEvent[] => [{ type }];
  expect(d.step(0.1, [], false, 0), '沒有敵人時先教閃避').toBe('dodge'); expect(d.step(0.1, [], false, 2)).toBe('block'); for (let i = 0; i < 6; i++) d.step(0.1, [], true, 2); expect(d.step(0.1, [], false, 2)).toBe('parry');
  expect(d.step(0.1, e('parry'), false, 2)).toBe('dodge'); expect(d.step(0.1, e('dodge'), false, 2)).toBe('skill'); expect(d.step(0.1, e('skill'), false, 2)).toBeNull(); expect(told.size).toBe(4);
});
test('每一句教學都換得成玩家自己的按鍵與手機按鈕', () => {
  const s = load(); for (const [pc, touch] of [...Object.values(HOW), ...Object.values(DRILL)]) { for (const q of [fill(pc, s, false), fill(touch, s, true)]) { expect(q).not.toMatch(/[{}]/); expect(q).not.toContain('undefined'); } expect(fill(touch, s, true), touch).not.toMatch(/按鍵|空白鍵/); }
  s.keys.jump = 'KeyX'; expect(fill('按 {jump}', s, false)).toBe('按 X'); expect(fill('點{jump}', s, true)).toBe('點「跳」'); expect(Object.keys(ACTIONS)).toContain('jump');
});

test('氣力用完時葉翼仍打得開，只是沉得快；飛到一半用完也不會掉下去', () => {
  const fall = (stamina: number, tired: boolean) => { const p = rover([290, 900, 60]); p.ground = false; p.air = 1; p.stamina = stamina; p.tired = tired; roam(p, { ...idle, jump: true }, 1 / 60, calm); expect(p.mode).toBe('glide'); for (let i = 0; i < 180; i++) roam(p, idle, 1 / 60, calm); return p; };
  const fresh = fall(1, false), worn = fall(0, true); expect(fresh.worn).toBe(false); expect(worn.worn).toBe(true); expect(worn.mode).toBe('glide'); expect(worn.vel[1]).toBeLessThan(fresh.vel[1] * 2); expect(worn.vel[1]).toBeGreaterThan(-8);
  const half = fall(0.03, false); expect(half.mode).toBe('glide'); expect(half.worn).toBe(true); roam(half, { ...idle, jump: true }, 1 / 60, calm); expect(half.mode).toBe('walk');
});
