import { readFileSync } from 'node:fs';
import { beforeAll, expect, test } from 'vitest';
import { atDoor, CALLING_TALK, CHATTER, converse, DOOR_LINES, FOLK, GIFT_LINES, GOODS, gossip, JOB_NAMES, JOB_TALK, REACTIONS, react, remind, stallGoods, TABOO, thanks, type Scene } from '@hengmu/content';
import { buildCity, Manners, openDay, populate, Town, type Citizen, type City, type Stroll, type Template, type TownMap } from '@hengmu/core';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')) as unknown, parts = json('city') as Record<string, Template>;
const IDLE: Stroll = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false };
let city: City, people: Citizen[], who: Map<string, Citizen>;
beforeAll(() => { city = buildCity(json('street') as TownMap, parts); people = populate(city, 495); who = new Map(people.map((p) => [p.id, p])); openDay(city, parts, people, null, 1); });
const seed = (p: Citizen) => Number(p.id.slice(1));
const scene = (times: number, hour = 12, more: Partial<Scene> = {}): Scene => ({ hour, rain: 0, fog: 0, wind: 0.28, bond: 1, times, parcel: null, badge: false, name: (id) => who.get(id)!.name, kind: (id) => JOB_NAMES[who.get(id)!.job]!, shop: () => '細線', street: '長街', ...more });
/** 只推進居民，不算玩家；min 是一天幾分鐘。 */
function live(t: Town, hours: number, min: number, each: (t: Town) => void): void { const dt = 0.25, pace = 24 / min; t.rate = pace / 60; for (let s = 0; s < (hours / pace) * 60; s += dt) { t.time += dt; t.hour = (t.hour + (dt / 60) * pace) % 24; for (const r of t.residents) r.step(dt); each(t); } }
const street = (t: Town) => t.residents.filter((r) => !r.away && !t.roomAt(r.pos[0], r.pos[2], r.pos[1]) && r.pos[0] > -38 && r.pos[0] < 216 && r.pos[2] > -108 && r.pos[2] < 122);

test('一戶一戶的住處：孩子有大人，朋友是互相的，鋪子的老闆住樓上', () => {
  const under = new Map<unknown, Citizen[]>(); for (const p of people) under.set(p.home, [...(under.get(p.home) ?? []), p]);
  for (const l of under.values()) { expect(l.length).toBeLessThanOrEqual(7); expect(l.some((p) => p.job !== 'child'), l.map((p) => p.name).join()).toBe(true); }
  expect(people.filter((p) => p.friend && who.get(p.friend)!.friend === p.id).length).toBeGreaterThanOrEqual(494);
  for (const p of people) { expect(p.kin).not.toContain(p.friend); if (p.keeper) expect(p.home.id).toBe(p.keeper); }
  expect(people.filter((p) => p.home.room && city.rooms.find((q) => q.id === p.home.room)!.name === '空屋')).toEqual([]);
});
test.each([24, 48])('一天 %i 分鐘都成立：凝的時候街上安靜，初流有人挑水開店', (min) => {
  const t = new Town(city.map, 7, city.rooms, people); t.player.pos = [-400, 0, -60]; t.hour = 18.5; t.settle(200);
  const night: number[] = [], acts = new Set<string>(); let asleep = 0, early = 0, open = 0;
  live(t, 13, min, (q) => {
    if (q.hour > 0.2 && q.hour < 2) { night.push(street(q).length); asleep = Math.max(asleep, q.residents.filter((r) => r.act === 'sleep').length); }
    if (q.hour > 5.4 && q.hour < 7) { early = Math.max(early, street(q).length); for (const r of q.residents) if (r.act !== 'walk') acts.add(r.act); }
    if (q.hour > 7.2) open = Math.max(open, q.residents.filter((r) => r.act === 'tend' && who.get(r.id)?.keeper).length);
  });
  expect(Math.max(...night)).toBeLessThan(40); expect(asleep).toBeGreaterThanOrEqual(7); expect(early).toBeGreaterThan(90); expect(open).toBeGreaterThanOrEqual(17);
  for (const a of ['draw', 'sweep', 'stoop', 'fish', 'tend']) expect([...acts]).toContain(a);
}, 120000);
test('第一次談話因人、時段而異，說很久才會重複', () => {
  for (const h of [7, 12, 18, 22]) {
    expect(new Set(people.map((p) => converse(p, scene(0, h), seed(p)).text.slice(2).join('|'))).size, `${h} 點`).toBeGreaterThan(200);
    for (const job of Object.keys(JOB_TALK)) { const l = people.filter((p) => p.job === job).map((p) => converse(p, scene(0, h), seed(p)).text.slice(2).join('|')); expect(new Set(l).size / l.length, job).toBeGreaterThan(0.6); }
  }
  const first = people.map((p) => { const said = new Set<string>(); for (let n = 0; n < 24; n++) { const s = converse(p, scene(n), seed(p)).text.slice(n ? 0 : 2).join('|'); if (said.has(s)) return n; said.add(s); } return 24; }).sort((a, b) => a - b);
  expect(first[Math.floor(people.length * 0.05)]).toBeGreaterThan(15);
});
test('身分不會套成怪話，自我介紹不把活動當地點', () => {
  for (const p of people) for (let n = 0; n < 30; n++) for (const t of converse(p, scene(n, 12, { today: p.today }), seed(p)).text) {
    expect(t).not.toMatch(/做(孩子|老人家|登環者|守衛|燈堂的人)做了/); expect(t).not.toMatch(/平常在/); expect(t).not.toMatch(/undefined|null|\{/);
    for (const k of p.kin) if (who.get(k)!.job === 'child') expect(t).not.toContain(`家裡的飯是${who.get(k)!.name}煮的`);
  }
  for (let i = 0; i < 3000; i++) { const a = people[(i * 7) % 495]!, b = people[(i * 13 + 5) % 495]!; for (const t of gossip({ a, b, kin: false, hour: i % 24, rain: 0, fog: 0, wind: 0, feast: null, helped: [], who: '杉安', craft: '孩子', shop: '細線', street: '長街' }, i * 31)) expect(t).not.toContain('當孩子的'); }
});
test('文字的規矩：禁詞、長度、重複的招式、年月的說法', () => {
  const talk = [...Object.values(JOB_TALK).flat(2), ...Object.values(CALLING_TALK).flat(2), ...FOLK.EVERYDAY.flat(), ...Object.values(FOLK.ZONE_TALK).flat(2), ...Object.values(FOLK.TRAIT_TALK).flat(2), ...Object.values(FOLK.WEATHER).flat(2), ...FOLK.TIME_TALK.flatMap((q) => q[1].flat()), ...Object.values(FOLK.GREET).flatMap((g) => Object.values(g).flat())];
  const chat = [...CHATTER.DAILY, ...CHATTER.DAWN, ...CHATTER.DUSK, ...CHATTER.LATE, ...CHATTER.KIN_MORE, ...CHATTER.KIDS_MORE, ...CHATTER.TOWN_MORE, ...Object.values(CHATTER.ASK_MORE).flat(), ...Object.values(CHATTER.WET).flat()].flat(), all = [...talk, ...chat, ...REACTIONS, ...DOOR_LINES, ...GIFT_LINES, ...GOODS.map((g) => g.note)];
  for (const t of all) { expect(t.length, t).toBeGreaterThan(0); expect(t.length, t).toBeLessThanOrEqual(42); for (const w of TABOO) expect(t).not.toContain(w); expect(t).not.toMatch(/[一二三四五六七八九十百]年|上週|星期|禮拜|每個月/); }
  for (const [job, l] of Object.entries(JOB_TALK)) expect(l.length, job).toBeGreaterThanOrEqual(12);
  const share = (f: (t: string) => boolean) => all.filter(f).length / all.length;
  expect(share((t) => t.startsWith('……'))).toBeLessThan(0.02); expect(share((t) => /不是[^，。]{1,12}，(而)?是/.test(t))).toBeLessThan(0.01); expect(share((t) => t.includes('三十六'))).toBeLessThan(0.003); expect(share((t) => /沒有人(承認|敢動|說得出)/.test(t))).toBeLessThan(0.005);
  // 同一句話不會寫兩次
  expect(new Set(talk).size).toBe(talk.length);
});
test('撞人會越來越不客氣，隔天還記得', () => {
  const t = new Town(city.map, 7, city.rooms, people); t.hour = 12.4; t.settle(200); t.pace = 0;
  const m = new Manners(t, who), r = t.residents.find((q) => q.act === 'lean' && who.has(q.id) && q.speed < 0.1)!, said: number[] = [];
  for (let n = 0; n < 3; n++) {
    const w = m.said.length; t.player.pos = [r.pos[0] + Math.sin(r.yaw) * 2, r.pos[1], r.pos[2] + Math.cos(r.yaw) * 2]; t.player.vel = [0, 0, 0];
    for (let i = 0; i < 60 * 5 && m.said.filter((q) => q.who === r.id).length === w; i++) { const dx = r.pos[0] - t.player.pos[0], dz = r.pos[2] - t.player.pos[2]; t.step(1 / 60, { ...IDLE, z: 1, sprint: true, yaw: Math.atan2(-dx, -dz) }); m.step(1 / 60); }
    const last = m.said.splice(0).find((q) => q.who === r.id); expect(last?.kind).toBe('bump'); said.push(last!.level); for (let i = 0; i < 60 * 4; i++) m.step(1 / 60);
  }
  expect(said).toEqual([1, 2, 3]); expect(m.recall(r.id)).toBe(null);
  const keep = new Manners(t, who); keep.load(JSON.parse(JSON.stringify(m.save()))); t.day++; expect(keep.recall(r.id)).toBe('bump'); expect(keep.recall(r.id)).toBe(null);
  const c = who.get(r.id)!; expect(remind(c.trait, 'bump').length).toBeGreaterThan(3); keep.load({ marks: [[1, 2], ['x', null]], gifts: 'no' });
});
test('跟蹤、站桌子、半夜闖門、拔劍都有人開口', () => {
  const t = new Town(city.map, 7, city.rooms, people); t.hour = 12.4; t.settle(200); t.pace = 0; const m = new Manners(t, who), run = (s: number) => { for (let i = 0; i < s * 60; i++) { t.step(1 / 60, IDLE); m.step(1 / 60); } };
  const shop = city.rooms.find((q) => q.name === '灰麥坊')!, table = city.placed.find((p) => p.kind === 'breadtable' && Math.hypot(p.x - shop.turn[0], p.z - shop.turn[1]) < 5)!;
  t.player.pos = [table.x, table.y + 0.9, table.z]; run(4); expect(m.said.splice(0).map((w) => w.kind)).toContain('table');
  run(22); expect(m.barred(people.find((p) => p.keeper === shop.id)!.id)).toBe(true); m.said.length = 0;
  const w = t.residents.find((r) => r.speed > 0.6 && r.path.length > 10 && who.has(r.id) && !r.task.run && r.pos[0] < 216 && r.pos[0] > 0)!;
  for (let i = 0; i < 60 * 14; i++) { t.player.pos = [w.pos[0] - Math.sin(w.yaw) * 1.6, w.pos[1], w.pos[2] - Math.cos(w.yaw) * 1.6]; t.player.vel = [1, 0, 1]; w.step(1 / 60); m.step(1 / 60); }
  expect(m.said.splice(0).some((q) => q.kind === 'tail')).toBe(true);
  const g = t.residents.find((r) => who.get(r.id)?.job === 'guard' && !r.away && !t.roomAt(r.pos[0], r.pos[2], r.pos[1]) && r.pos[0] > 0 && r.pos[0] < 210 && Math.abs(r.pos[2]) < 100)!; t.player.pos = [g.pos[0] + 2, g.pos[1], g.pos[2]]; expect(m.sword()?.kind).toBe('ward');
  t.hour = 1; t.settle(320); const den = city.rooms.find((q) => q.name === '鐘匠的家')!, n = city.map.nodes[`t${den.id}`]!; t.player.pos = [n[0], den.y0 + 0.08, n[1]]; m.said.length = 0; run(30);
  expect(m.said.filter((q) => q.kind === 'intrude').map((q) => q.level)).toEqual([1, 2, 3]);
  expect(city.homes.find((h) => h.id === den.id)).toBeDefined(); t.player.pos = [0, 0, 8]; run(30); expect(t.residents.filter((r) => who.get(r.id)?.home.room === den.id && r.act === 'sleep').length).toBe(2);
});
test('每一扇門都敲得到，時段、交情與個性不同，反應也不同', () => {
  const t = new Town(city.map, 7, city.rooms, people); t.hour = 20; t.settle(320); const m = new Manners(t, who), doors = city.homes.filter((h) => !h.room), states = new Set<string>(); let up = 0;
  expect(doors.length).toBeGreaterThan(270); for (const h of doors) { const a = m.knock(h); states.add(a.state); if (a.state === 'up') { up++; expect(who.get(a.who!)!.home).toBe(h); } } expect(up).toBeGreaterThan(60); expect([...states].sort()).toEqual(expect.arrayContaining(['up', 'vacant']));
  t.hour = 2; t.settle(320); const h = doors.find((q) => m.knock(q).state === 'asleep')!; expect(m.knock(h).times).toBeGreaterThan(1);
  const said = new Set<string>(); for (const tr of ['warm', 'grumpy', 'shy', 'chatty', 'dreamy']) for (const hour of [6, 12, 19, 23]) for (const n of [1, 2, 4]) for (const i of [false, true]) said.add(atDoor(tr, hour, n, 3, i, false).join()); expect(said.size).toBeGreaterThan(45);
  const r = t.residents.find((q) => q.away && who.get(q.id)?.home === h)!; r.answer(city.map.nodes[h.node]!, [0, 0], 5); expect(r.away).toBe(false); r.retire(); expect(r.away).toBe(true);
});
test('收禮看送什麼、第幾次與個性；攤子隔天會換貨', () => {
  for (const p of people.slice(0, 200)) {
    const a = thanks(p, { good: 'gloves', nth: 1, same: 1, bond: 0 }), b = thanks(p, { good: 'burnt', nth: 2, same: 1, bond: 2 }), c = thanks(p, { good: 'burnt', nth: 3, same: 2, bond: 3 }), d = thanks(p, { good: 'burnt', nth: 4, same: 3, bond: 4 });
    expect(new Set([a, b, c, d].map((q) => q.text.join())).size).toBe(4); expect(a.bond).toBeGreaterThan(0); expect(d.bond).toBe(0);
  }
  for (const g of GOODS) for (const t of thanks(people[0]!, { good: g.id, nth: 1, same: 1, bond: 3 }).text) expect(t).toBeTruthy();
  for (let i = 0; i < 7; i++) { const a = stallGoods(i, 1); expect(new Set(a.map((g) => g.id)).size).toBe(5); expect(stallGoods(i, 2).map((g) => g.id)).not.toEqual(a.map((g) => g.id)); }
  for (const k of ['bump', 'tail', 'close', 'table', 'eat', 'intrude', 'sword', 'ward', 'rain', 'share']) for (const trait of ['warm', 'grumpy', 'shy', 'chatty', 'dreamy']) for (const l of [1, 2, 3] as const) expect(react({ id: 'n1', job: 'mason', trait }, k, l, 4), `${k}${trait}${l}`).toBeTruthy();
});
