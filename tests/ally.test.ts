import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { Arena, buildCity, CHARGE, DENS, field, IDLE, Prowl, RELAY, Rng, TACTICS, TELL, Town, wild, Wolf, type GameEvent, type Input, type Tactic } from '@hengmu/core';
import { bouts, FLAT, masher, reader, scholar, still, type Bot } from './bots.ts';

const DT = 1 / 60, KINDS = Object.keys(TACTICS) as Tactic[];
const run = (a: Arena, secs: number, input: Partial<Input> | ((t: number) => Partial<Input>) = {}): GameEvent[] => { const out: GameEvent[] = []; for (let t = 0; t < secs - 1e-9; t += DT) out.push(...a.step(DT, { ...IDLE, pitch: -0.3, ...(typeof input === 'function' ? input(t) : input) })); return out; };
const scene = (style: Tactic, wolves: [number, number][] = [[0, -3]], hp = 5000) => { const a = new Arena('wild', 7, FLAT); a.player.pos = [0, 0, 0]; const ws = wolves.map(([x, z], i) => { const w = new Wolf(80 + i, x, z, hp, new Rng(i + 2), FLAT); w.yaw = Math.atan2(-x, -z); w.to('circle'); return w; }); a.wolves.push(...ws); const m = a.enlist(1, '同伴', style); return { a, ws, w: ws[0]!, m }; };
const words = (e: GameEvent[], type: 'swap' | 'mate'): string[] => e.filter((q) => q.type === type).map((q) => q.word!);

describe('四種打法', () => {
  test('狼會改追同伴；引的人引走最多，守在你身邊的人最少', () => {
    const share = (style: Tactic): number => { const { a, ws } = scene(style, [[-1.5, -3], [1.5, -3], [0, 3.4]]); let n = 0; for (let t = 0; t < 40; t += DT) { a.player.hp = 100; a.allies[0]!.hp = 90; a.step(DT, IDLE); n += ws.filter((w) => w.prey === 1).length / ws.length / (40 / DT); } return n; };
    const s = Object.fromEntries(KINDS.map((k) => [k, share(k)])) as Record<Tactic, number>; console.log('被引走的比例', JSON.stringify(s)); for (const k of ['guard', 'flank', 'lure'] as const) expect(s[k], k).toBeGreaterThan(0.05); expect(s.lure).toBeGreaterThan(s.calm + 0.1); expect(s.guard).toBeGreaterThan(s.calm);
  });
  test('擋在前面的會架住撲擊，繞的人真的站到牠背後', () => {
    const { a, w, m } = scene('guard'); let block = 0; for (let t = 0; t < 40; t += DT) { a.player.hp = 100; m.hp = 120; w.turnOn(1, 1); for (const e of a.step(DT, IDLE)) if (e.type === 'mate' && e.word === 'block') block++; } expect(block).toBeGreaterThan(3);
    const f = scene('flank'); let back = 0, n = 0; const bot = masher(); for (let t = 0; t < 30; t += DT) { f.a.player.hp = 100; f.a.step(DT, bot(f.a, DT, [])); if (f.w.prey === 0) { const [fx, fz] = f.w.forward; n++; if ((f.m.pos[0] - f.w.pos[0]) * fx + (f.m.pos[2] - f.w.pos[2]) * fz < 0) back++; } } expect(back / n).toBeGreaterThan(0.5);
  });
  test('沉得住氣的人在旁邊，你喘得比較順', () => { const back = (on: boolean): number => { const a = new Arena('wild', 2, FLAT); if (on) a.enlist(1, '同伴', 'calm'); a.player.stamina = 10; run(a, 1.5); return a.player.stamina; }; expect(back(true)).toBeGreaterThan(back(false) + 5); });
});

describe('倒下與扶起', () => {
  test('同伴會倒下；站在旁邊按住換手鍵扶得起來，沒人扶就一直躺著', () => {
    const { a, w, m } = scene('flank', [[0, -3]]); m.fall(); expect(m.up).toBe(false); run(a, 3); expect(m.up).toBe(false); expect(w.prey).toBe(0);
    a.wolves = []; const b = scene('flank', [[0, -30]]); b.ws[0]!.to('idle'); b.a.wolves = []; b.a.quarry = []; b.m.fall(); b.a.player.pos = [b.m.pos[0] + 1, 0, b.m.pos[2]]; const e = run(b.a, RELAY.lift + 0.1, { hand: true }); expect(words(e, 'mate')).toContain('rise'); expect(b.m.hp).toBeGreaterThan(20); expect(b.m.hp).toBeLessThan(60);
  });
  test('打完之後，倒下的人自己站得起來', () => { const { a, m } = scene('guard', []); m.fall(); run(a, 5); expect(m.up).toBe(true); });
  test('同伴倒下時，追他的狼立刻回頭找你', () => { const { a, w, m } = scene('lure'); w.turnOn(1, 9); expect(w.prey).toBe(1); m.fall(); run(a, 0.1); expect(w.prey).toBe(0); });
});

describe('換手', () => {
  /** 放一招曦斬，硬直時有沒有按換手。 */
  const finish = (hand: boolean) => { const s = scene('flank', [[0, -2.2]]); s.m.pos = [1.5, 0, 0.5]; s.a.player.charging = 'dawn'; s.a.player.charged = CHARGE + 0.01; let free = -1; const e: GameEvent[] = []; for (let t = 0; t < 1.4; t += DT) { s.w.to(s.w.state === 'broken' ? 'broken' : 'circle'); const p = s.a.player; e.push(...s.a.step(DT, { ...IDLE, hand: hand && p.open > 0.1 })); if (free < 0 && t > 0.1 && p.act === 'none') free = t; } return { ...s, e, free }; };
  test('你收不了招時，窗口會打開，他自己補上來，狼改去追他', () => { const r = finish(false), w = words(r.e, 'swap'); expect(w[0]).toBe('open'); expect(w).toContain('cover'); expect(w).not.toContain('trade'); expect(r.w.prey).toBe(1); });
  test('這時按換手，硬直馬上結束', () => { const a = finish(false), b = finish(true); expect(words(b.e, 'swap')).toContain('trade'); expect(b.free).toBeLessThan(a.free - 0.2); expect(b.a.score.relays).toBe(1); });
  test('太早按也算：放開劍技就按著，窗口一開就成立', () => { const s = scene('guard', [[0, -2.2]]); s.a.player.charging = 'gale'; s.a.player.charged = CHARGE + 0.01; expect(words(run(s.a, 1, (t) => ({ hand: t > 0.05 && t < 0.1 })), 'swap')).toContain('trade'); });
  test('沒有同伴、或他正倒在地上，就沒有窗口', () => { const s = scene('flank', [[0, -2.2]]); s.m.fall(); s.a.player.charging = 'dawn'; s.a.player.charged = CHARGE + 0.01; expect(words(run(s.a, 1), 'swap')).toEqual([]); });
  /** 他喊了之後，陌生人隔多久才有反應。 */
  const stranger = (lag: number) => { const r = bouts((s) => scholar(s, { relay: lag }), 40, ['flank']), n = (k: string): number => r.all.reduce((q, b) => q + (b.log[`swap:${k}`] ?? 0), 0); return { calls: n('call'), take: n('take'), rate: n('take') / Math.max(1, n('take') + n('miss')) }; };
  test('第一次一起打的人也接得住：聽到喊聲後半秒、甚至將近一秒才動手，都來得及', () => { const a = stranger(0.35), b = stranger(0.9); console.log('接手', JSON.stringify({ a, b })); expect(a.calls).toBeGreaterThan(8); expect(a.rate).toBeGreaterThan(0.8); expect(b.rate).toBeGreaterThan(0.7); }, 90000);
  test('接手的那一下：不用蓄就能放劍技；直接砍也會加重', () => { const open = () => { const s = scene('guard', [[0, -1.9]]); s.w.reel(3); s.a.window = { kind: 'call', by: 1, wolf: s.w.id, left: 1, span: 1 }; return s; }; const a = open(); const e = run(a.a, 0.2, (t) => (t < 0.02 ? { hand: true } : t < 0.06 ? { charge: 'dawn' } : {})); expect(words(e, 'swap')).toContain('take'); expect(e.some((q) => q.type === 'skill')).toBe(true); const b = open(), hit = run(b.a, 0.5, (t) => ({ attack: t ? null : 'left' })).find((q) => q.type === 'hit')!; expect(hit.counter).toBe(true); expect(b.a.score.relays).toBe(1); });
});

describe('人多不等於不用打（平地、九個狼窩輪流、各 45 場）', () => {
  const odds = (b: (s: number) => Bot, mates: Tactic[] = []) => bouts(b, 45, mates);
  test('有同伴在，你比較不會倒下', () => { const alone = odds(() => masher()), log: Record<string, number> = { 一個人: alone.dead }; for (const k of KINDS) { const r = odds(() => masher(), [k]); log[k] = r.dead; expect(r.dead, k).toBeLessThan(alone.dead * 0.6); } console.log('倒下率', JSON.stringify(log)); }, 90000);
  test('你站著不動，他們不會替你打完', () => { const log: Record<string, number> = {}; for (const p of [...KINDS.map((k) => [k]), ['guard', 'flank'], KINDS] as Tactic[][]) { const r = odds(() => still, p); log[p.join('+')] = r.win; expect(r.win, p.join()).toBeLessThanOrEqual(0.35); } console.log('站著不動', JSON.stringify(log)); }, 90000);
  test('就算你不會倒下，只在旁邊看，也沒有人會替你收尾', () => { const a = scene('flank', [[0, -4]], 60).a; for (let t = 0; t < 120; t += DT) { a.player.hp = 100; for (const m of a.allies) m.hp = m.max; a.step(DT, IDLE); } expect(a.wolves.some((w) => w.alive)).toBe(true); });
  test('同一個種子重播，結果完全相同', () => { const f = () => { const r = odds((s) => scholar(s), ['guard', 'lure']).all.slice(0, 6); return r.map((b) => [b.time, b.hp, b.log, b.arena.allies.map((m) => [m.pos, m.hp])]); }; expect(f()).toEqual(f()); }, 90000);
});

describe('野外一起走', () => {
  const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), city = buildCity(json('street'), json('city'));
  const put = (t: Town, a: number, b: number): void => { let x = a, z = b; for (let i = 0; i < 24 && field(x, wild(x, z) + 0.95, z) < 0.6; i++) { x = a + Math.cos(i) * (1 + i * 0.2); z = b + Math.sin(i) * (1 + i * 0.2); } t.player.pos = [x, wild(x, z), z]; t.player.vel = [0, 0, 0]; t.player.mode = 'walk'; t.player.ground = true; };
  test('沒事時跟在後面不擋路；狼撲上來就一起打，倒下的狼算你們的', () => {
    const t = new Town(city.map, 1, city.rooms); t.setWeather('clear'); t.hour = 11; const w = new Prowl(t), d = DENS.find((q) => q.id === 'moss')!, k = w.packs.find((q) => q.den === d)!; put(t, d.x + 50, d.z); w.step(DT, null); const m = w.invite(1, '同伴', 'flank');
    const from = [...t.player.pos]; for (let i = 0; i < 60 * 6; i++) { t.step(DT, { x: 0, z: 1, yaw: -Math.PI / 2, pitch: 0, sprint: false, crouch: false, jump: false }); w.sight = -Math.PI / 2 + Math.PI; w.step(DT, null); } expect(Math.hypot(t.player.pos[0] - from[0]!, t.player.pos[2] - from[2]!)).toBeGreaterThan(8); const gap = Math.hypot(m.pos[0] - t.player.pos[0], m.pos[2] - t.player.pos[2]); expect(gap).toBeLessThan(6); expect(gap).toBeGreaterThan(0.8);
    put(t, k.x + 9, k.z + 2); m.pos = [t.player.pos[0] + 1.5, t.player.pos[1], t.player.pos[2]]; const bot = reader(3); let ev: GameEvent[] = [], helped = 0; for (let i = 0; i < 60 * 90 && !k.back && k.mood !== 'leave'; i++) { ev = w.step(DT, w.armed ? bot(w.arena, DT, ev) : null); helped += ev.filter((e) => e.type === 'mate').length; if (w.arena.over) break; } expect(w.arena.over).toBe(false); expect(k.gone || k.back).toBeTruthy(); expect(helped).toBeGreaterThan(0); expect(Number.isFinite(m.pos[1])).toBe(true); w.part(1); expect(w.mates.length).toBe(0); void TELL;
  }, 60000);
});
