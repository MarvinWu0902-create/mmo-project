import { bad, callName, Crew, fault, fromWire, Gate, leapt, LOOKS, MODES, pack, packSnap, pipe, readName, readPose, readSnap, SIZE, SOLO, Track, toWire, unpack, type Dial, type Ears, type Pose } from '@hengmu/net';
import { expect, test } from 'vitest';
import { World } from '../apps/server/src/world.ts';
import { local } from '../apps/client/src/net/choose.ts';
import { dialRoom, type Room } from '../apps/client/src/net/room.ts';
import { Rng } from '@hengmu/core';

const P = (o: Partial<Pose> = {}): Pose => ({ n: 60, x: 1, y: 0, z: 2, yaw: 1, mode: 'walk', look: 3, hi: 0, call: 'wave', group: 0, ...o });
const bytes = (o: Partial<Pose> = {}) => pack(toWire(P(o)));

test('一筆樣子來回不失真，兩種包裝得到同樣結果', () => {
  const r = new Rng(5);
  for (let i = 0; i < 2000; i++) {
    const p = P({ n: r.int(0, 2 ** 32 - 1), x: r.range(-2000, 4000), y: r.range(-200, 900), z: r.range(-2000, 2000), yaw: r.range(-9, 9), mode: r.pick([...MODES]), look: r.int(0, LOOKS - 1), hi: r.int(0, 255), call: r.pick(['wave', 'nod', 'point'] as const), group: r.int(0, 9999) }), w = toWire(p), a = readPose(w), b = readPose(pack(w));
    expect(b).toEqual(a); expect(pack(w).byteLength).toBe(SIZE); expect(unpack(pack(w))).toEqual(w);
    expect(Math.hypot(a!.x - p.x, a!.y - p.y, a!.z - p.z)).toBeLessThan(0.02); expect(Math.cos(a!.yaw - p.yaw)).toBeGreaterThan(0.999); expect([a!.mode, a!.look, a!.hi, a!.call, a!.n]).toEqual([p.mode, p.look, p.hi, p.call, p.n]);
  }
  expect(JSON.stringify({ p: toWire(P({ x: 3999.9, z: -1999.9 })) }).length).toBeLessThan(100);
});

test('不合格的資料整筆丟掉，不會丟出例外', () => {
  const ok = toWire(P());
  expect(readPose(ok)).not.toBeNull();
  for (const raw of [null, undefined, 1, 'x', {}, [], [1], ok.slice(1), [...ok, 0], new Uint8Array(3), new Uint8Array(SIZE + 1), new Uint8Array(SIZE), { length: 11 }]) expect(readPose(raw)).toBeNull();
  for (let i = 0; i < ok.length; i++) for (const v of [NaN, Infinity, -Infinity, 0.5, -1e9, 1e12, '1', null, {}, [1], true]) { const w: unknown[] = [...ok]; w[i] = v; expect(readPose(w), `${i} ${String(v)}`).toBeNull(); }
  const r = new Rng(9); for (let i = 0; i < 5000; i++) { const b = Uint8Array.from({ length: SIZE }, () => r.int(0, 255)), p = readPose(b); if (p) { expect(Math.abs(p.x)).toBeLessThanOrEqual(4000); expect(MODES).toContain(p.mode); } }
  // 送出端自己算錯時，也不會送出不合格的東西
  expect(readPose(toWire(P({ x: NaN, y: Infinity, yaw: -0.0001, n: -5 })))).not.toBeNull();
});

test('名字：長度、用字、冒充與標記都擋得住', () => {
  for (const s of ['阿苔', '拾葉客', 'Moss7', '小·明', 'ＡＢＣ', 'さくら']) expect(readName(s), s).not.toBeNull();
  expect(readName('  阿苔 ')).toBe('阿苔'); expect(readName('ＡＢＣ')).toBe('ABC');
  for (const [s, why] of [['', 'short'], ['a', 'short'], ['一二三四五六七八九', 'long'], ['x'.repeat(17), 'long'], ['x'.repeat(9999), 'long'], ['<b>hi</b>', 'char'], ['a b', 'char'], ['阿\u202e苔', 'char'], ['阿\u200b苔', 'char'], ['a\nb', 'char'], ['http://x', 'char'], ['😀😀', 'char'], ['官方客服', 'word'], ['4dm1n', 'word'], ['ＡＤＭＩＮ', 'word'], ['f·u·c·k', 'word'], [5, 'type'], [null, 'type'], [{ toString: () => 'x' }, 'type']] as const) { expect(fault(s), String(s)).toBe(why); expect(readName(s)).toBeNull(); }
  const all = new Set(Array.from({ length: 84 }, (_, i) => callName(i))); expect(all.size).toBe(84); for (const s of all) expect(readName(s), s).toBe(s);
  for (const q of [-3, NaN, Infinity, 1e20, 2.5]) expect(readName(callName(q))).not.toBeNull();
});

test('太多筆會被擋，一直送壞資料就不再聽', () => {
  const g = new Gate(20, 40); let n = 0; for (let i = 0; i < 1000; i++) if (g.pass(i)) n++; expect(n).toBeLessThanOrEqual(61); expect(g.shut).toBe(false);
  let t = 0; const c = new Crew(() => t, () => 50, () => 100);
  for (let i = 0; i < 19; i++) { t += 50; c.pose('a', 'junk'); } t += 50; c.pose('a', toWire(P())); expect(c.count).toMatchObject({ bad: 19, got: 1 });
  for (let i = 0; i < 40; i++) { t += 50; c.pose('a', 'junk'); } expect(c.count.bad).toBe(39); t += 50; c.pose('a', toWire(P({ n: 999 }))); expect(c.count.got).toBe(1);
  for (let i = 0; i < 999; i++) c.pose(`p${i}`, toWire(P())); expect(c.mates.size).toBe(256);
  c.card('p1', '<img src=x>'); expect(c.mates.get('p1')!.name).toMatch(/^[\p{Script=Han}]+$/u);
});

test('補間：走路順、舊的不收、站很久再走不會滑、瞬移不會拖過去', () => {
  const k = new Track(0.05, 0.125); let t = 100;
  for (let i = 0; i < 40; i++) { k.push(P({ n: 600 + i * 3, x: i * 0.2 }), t + 0.03 * ((i * 7) % 3) / 3); t += 0.05; }
  const a = k.at(t - 0.05)!, b = k.at(t - 0.03)!; expect(a.speed).toBeCloseTo(4, 1); expect(b.x - a.x).toBeCloseTo(0.08, 1); expect(Math.abs(39 * 0.2 - 0.125 * 4 - a.x)).toBeLessThan(0.15);
  expect(k.push(P({ n: 600, x: 50 }), t)).toBe(false);
  t += 30; expect(k.at(t)!.speed).toBe(0); k.push(P({ n: 600 + 39 * 3 + 1800, x: 39 * 0.2 + 0.2 }), t); const c = k.at(t)!; expect(c.x).toBeCloseTo(7.8, 2);
  k.push(P({ n: 600 + 39 * 3 + 1803, x: 300 }), t + 0.05); const d = k.at(t + 0.05)!; expect(d).toMatchObject({ x: 300, jumped: true, speed: 0 }); expect(k.at(t + 0.06)!.jumped).toBe(false);
  // 轉身走短的那一邊
  const y = new Track(0.05, 0); y.push(P({ n: 60, yaw: 0.1 }), 1); y.push(P({ n: 63, yaw: 6.2 }), 1.05); expect(Math.abs(Math.sin(y.at(1.025)!.yaw))).toBeLessThan(0.11);
  expect(leapt(P(), P({ n: 63, x: 1.3 }))).toBe(false);
});

test('壞網路：像 TCP 的不掉也不亂序，像 room 的真的會掉', () => {
  for (const stream of [true, false]) {
    let t = 0; const q: { at: number; run: () => void }[] = [], r = new Rng(3), go = pipe({ delay: 80, jitter: 60, loss: 0.2, cut: 0 }, { now: () => t, later: (run, ms) => { q.push({ at: t + ms, run }); }, roll: () => r.next() }, stream), got: number[] = [];
    for (let i = 0; i < 500; i++) { go(() => got.push(i)); t += 50; } q.sort((a, b) => a.at - b.at).forEach((x) => x.run());
    if (stream) expect(got).toEqual(Array.from({ length: 500 }, (_, i) => i)); else { expect(got.length).toBeGreaterThan(350); expect(got.length).toBeLessThan(440); }
  }
});
test('壞網路包得住任何連線；接不上就是 null', async () => {
  const lab = { now: () => 0, later: (run: () => void) => run(), roll: () => 0.9 }, w = { delay: 1, jitter: 0, loss: 0, cut: 0 }, heard: unknown[] = [], sent: Pose[] = [], ears: Ears = { pose: (_, q) => heard.push(q), card() {}, gone() {}, lost() {} };
  const dial: Dial = async (e) => { e.pose('a', 1); return { ...SOLO, kind: 'server', pose: (p) => { sent.push(p); e.pose('a', 2); } }; }, l = await bad(dial, w, lab)(ears); l!.pose(P()); expect(heard).toEqual([1, 2]); expect(sent).toHaveLength(1);
  expect(await bad(async () => null, w, lab)(ears)).toBeNull();
});

test('伺服器：只看得到附近的人，走遠與離線都會通知，名字改了才再送', () => {
  const w = new World(), go = (n = 1) => { w.tick += n; }, a = w.join('a', '阿苔'), b = w.join('b', '<b>'); expect(a).not.toBe(b);
  w.pose('a', bytes()); w.pose('b', bytes({ x: 5 })); let v = w.view('a'); expect(v.cards).toEqual([[b, expect.stringMatching(/^[\p{Script=Han}]+$/u)]]);
  const s = readSnap(v.bytes)!; expect(s.list.map((q) => q.id)).toEqual([b]); expect(readPose(s.list[0]!.pose)!.x).toBe(5); expect(s.ack).toBe(60);
  // 沒有動就不再送
  expect(w.view('a')).toEqual({ bytes: null, cards: [], out: [] });
  w.card('b', '新名字'); expect(w.view('a').cards).toEqual([[b, '新名字']]); w.card('b', 'admin'); expect(w.view('a').cards).toEqual([]);
  go(200); w.pose('b', bytes({ n: 6000, x: 400 })); expect(w.view('a').out).toEqual([b]); go(200); w.pose('b', bytes({ n: 12000, x: 6 })); v = w.view('a'); expect(v.cards).toHaveLength(1);
  w.away('b', true); expect(w.view('a').out).toEqual([b]); w.away('b', false); expect(w.view('a').bytes).not.toBeNull(); expect(w.view('b').cards).toEqual([[a, '阿苔']]); w.leave('b'); expect(w.view('a').out).toEqual([b]);
  for (let i = 0; i < 60; i++) { w.join(`q${i}`, null); w.pose(`q${i}`, bytes({ x: i })); } expect(readSnap(w.view('a').bytes)!.list).toHaveLength(40);
});
test('伺服器：飛快移動、灌水與亂送都進不來', () => {
  const w = new World(); w.join('a', 'aa'); let ok = 0;
  for (let i = 1; i <= 100; i++) { w.tick++; if (w.pose('a', bytes({ n: i * 3, x: i * 30 })) === 'ok') ok++; } expect(ok).toBeLessThan(12); expect(w.count.fast).toBeGreaterThan(80);
  const u = new World(); u.join('a', 'aa'); let n = 0; for (let i = 1; i <= 2000; i++) { if (i % 20 === 0) u.tick++; if (u.pose('a', bytes({ n: i })) === 'ok') n++; } expect(n).toBeLessThan(215);
  const k = new World(); k.join('a', 'aa'); let out = ''; for (let i = 0; i < 20; i++) { k.tick++; out = k.pose('a', i % 2 ? 'x' : new Uint8Array(4)); } expect(out).toBe('kick'); expect(k.pose('沒這個人', bytes())).toBe('drop');
  expect(readSnap(packSnap(1, 2, []))).toEqual({ tick: 1, ack: 2, list: [] }); for (const q of [null, new Uint8Array(8), new Uint8Array(12), 'x']) expect(readSnap(q)).toBeNull();
});

test('只連這台電腦上的伺服器', () => {
  expect(local('ws://127.0.0.1:5372')).toBe('ws://127.0.0.1:5372'); expect(local('http://localhost:9/x?y')).toBe('ws://localhost:9');
  for (const s of [null, '', '1', 'ws://evil.example', 'ws://127.0.0.1.evil.example', 'ws://127.0.0.1@evil.example', 'javascript:alert(1)', 'wss://localhost']) expect(local(s)).toBeNull();
});

test('room：自己不算、Claude 不算、離開與中止都收得到', async () => {
  const log: unknown[] = [], ears: Ears = { pose: (i, r) => log.push(['pose', i, r]), card: (i, r, m) => log.push(['card', i, r, m]), gone: (i) => log.push(['gone', i]), lost: () => log.push(['lost']) };
  let tell!: Parameters<Room['onPeers']>[0], end!: (e: unknown) => void; const mine: unknown[] = [];
  const room: Room = { presence: async (p) => { mine.push(p); }, peers: () => [], onPeers: (run, lost) => { tell = run; end = lost!; return () => {}; }, onConnection: () => () => {} };
  const l = (await dialRoom(room)(ears))!; l.card('阿苔'); l.pose(P()); expect(mine).toEqual([{ nm: '阿苔' }, { p: toWire(P()) }]);
  const q = (peer: string, o = {}) => ({ peer, isMe: false, sameTab: false, kind: 'viewer', presence: { p: [1], nm: peer }, ...o }), c = (o: object) => tell({ peers: [], joined: [], left: [], updated: [], ...o });
  c({ joined: [q('a'), q('me', { isMe: true, sameTab: true }), q('bot', { kind: 'agent' }), q('tab', { isMe: true }), q('empty', { presence: {} })] });
  expect(log).toEqual([['card', 'a', 'a', false], ['pose', 'a', [1]], ['card', 'tab', 'tab', true], ['pose', 'tab', [1]]]); log.length = 0;
  c({ updated: [q('a', { presence: { p: [2], nm: 'a' } })], left: [q('tab')] }); expect(log).toEqual([['gone', 'tab'], ['pose', 'a', [2]]]); log.length = 0;
  end({ code: 'not_granted' }); end({}); c({ joined: [q('z')] }); l.pose(P()); expect(log).toEqual([['lost']]); expect(mine).toHaveLength(2); expect(fromWire(toWire(P())).x).toBe(1);
});
