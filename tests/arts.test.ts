import { Arena, ARTS, buildCity, CHARGE, crownTop, daily, heft, IDLE, PLAIN, Player, Prowl, Rng, SKILLS, SWINGS, TELL, TOWER, Town, wield, Wolf, type GameEvent, type Input, type SkillId } from '@hengmu/core';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { bouts, delayed, FLAT, masher, scholar, spammer, strafer } from './bots.ts';

const DT = 1 / 60;
type Plan = Partial<Input> | ((t: number, a: Arena) => Partial<Input>);
const run = (a: Arena, secs: number, input: Plan = {}): GameEvent[] => { const out: GameEvent[] = []; for (let t = 0; t < secs - 1e-9; t += DT) out.push(...a.step(DT, { ...IDLE, pitch: -0.3, ...(typeof input === 'function' ? input(t, a) : input) })); return out; };
/** 空地上的一隻或幾隻狼；正前方是 -z。 */
const field = (at: [number, number][], hp = 500): { a: Arena; ws: Wolf[]; w: Wolf } => { const a = new Arena('wild', 3, FLAT); a.player.pos = [0, 0, 0]; const ws = at.map(([x, z], i) => { const w = new Wolf(60 + i, x, z, hp, new Rng(i + 5), FLAT); w.yaw = Math.atan2(-x, -z); return w; }); a.wolves.push(...ws); return { a, ws, w: ws[0]! }; };
/** 已經蓄好了，下一步就放。 */
const primed = (a: Arena, k: SkillId): void => { a.player.charging = k; a.player.charged = CHARGE + 0.01; };
const hits = (e: GameEvent[]): GameEvent[] => e.filter((q) => q.type === 'hit'), sum = (e: GameEvent[]): number => hits(e).reduce((n, q) => n + q.damage!, 0);

describe('一招一份資料', () => {
  test('六招的資料都完整：三種用法、不該用的時候、動作光聲三種預兆、換手窗口', () => {
    expect(ARTS).toEqual(['dawn', 'gale', 'chase', 'trefoil', 'bough', 'stoop']); const seen = new Set<string>();
    for (const k of ARTS) { const s = SKILLS[k], last = s.more.at(-1) ?? s; expect(s.id).toBe(k); expect(new Set(s.uses).size).toBe(3); expect(s.avoid.length).toBeGreaterThan(8); expect(s.slack, k).toBeGreaterThanOrEqual(0.3); for (const q of [s.tell.body, s.tell.light, s.tell.cue]) { expect(seen.has(q), q).toBe(false); seen.add(q); } expect(s.swap[1]).toBeLessThanOrEqual(last.recover + 1e-9); expect(s.swap[1] - s.swap[0], k).toBeGreaterThan(0.35); expect(last.cancel, k).toBe(1); }
  });
  test('曦斬與橫嵐的數字跟以前一樣', () => { const f = (k: SkillId) => { const { windup, active, recover, damage, stamina, targets, cancel, cooldown, push } = SKILLS[k]; return [windup, active, recover, damage, stamina, targets, cancel, cooldown, push]; }; expect(f('dawn')).toEqual([0.07, 0.16, 0.44, 36, 18, 1, 1, 4, 2.6]); expect(f('gale')).toEqual([0.07, 0.2, 0.5, 22, 20, 4, 1, 7, 5]); });
  test('劍技途中劍不會瞬間跳動，也不會轉動你的視角', () => { for (const k of ARTS) { const { a } = field([[0, -3]]); let last = a.player.pose.grip, far = 0; run(a, 3, (t) => { const g = a.player.pose.grip; far = Math.max(far, Math.hypot(g[0] - last[0], g[1] - last[1], g[2] - last[2])); last = g; expect(a.player.yaw).toBe(t ? 0.2 : 0); return { yaw: 0.2, charge: t < 0.35 ? k : null, attack: t > 0.5 ? 'left' : null }; }); expect(far, k).toBeLessThan(0.19); } });
  test('沒學會的招蓄不起來', () => { const a = new Arena('practice'); a.player.known = new Set<SkillId>(['dawn']); expect(run(a, 0.6, (t) => ({ charge: t < 0.4 ? 'chase' : null })).some((e) => e.type === 'skill')).toBe(false); expect(run(a, 0.6, (t) => ({ charge: t < 0.4 ? 'dawn' : null })).some((e) => e.type === 'skill')).toBe(true); });
});

describe('逐風', () => {
  /** 前方兩公尺處有一道四公尺寬的深溝。 */
  const gap = { height: (_x: number, z: number) => (z < -1.5 && z > -5.5 ? -30 : 0), walk: FLAT.walk };
  test('空地上也能跨過裂縫；別的招、別的跑法都掉下去', () => { const over = (k: SkillId | null): boolean => { const a = new Arena('wild', 1, gap); a.player.pos = [0, 0, -1.2]; if (k) primed(a, k); run(a, 1.2, (t) => (k ? {} : { z: 1, sprint: true, jump: t === 0 })); return a.player.pos[1] > -0.5 && a.player.pos[2] < -5.4; }; expect(over('chase')).toBe(true); for (const k of ARTS) if (k !== 'chase') expect(over(k), k).toBe(false); });
  test('追得上拉開距離的狼，貼著牠用就沒有力道', () => { const at = (d: number, k: SkillId): number => { const { a, w } = field([[0, -d]]); w.to('retreat'); primed(a, k); return sum(run(a, 0.9)); }; for (const k of ARTS) if (k !== 'chase') expect(at(4.4, k), k).toBe(0); expect(at(4.4, 'chase')).toBeGreaterThan(20); expect(at(1.5, 'chase')).toBeLessThan(at(4.4, 'chase') * 0.7); });
  test('衝進牠騰空的那一瞬，把牠挑翻', () => { const { a, w } = field([[0, -5]]); w.to('crouch'); w.tell = TELL.leap; primed(a, 'chase'); a.player.charging = null; const e = run(a, 1.2, (t) => { if (Math.abs(t - TELL.leap + 0.12) < DT / 2) primed(a, 'chase'); return {}; }); expect(e.some((q) => q.lift)).toBe(true); expect(a.player.hp).toBe(100); });
});

describe('三葉', () => {
  test('按一次出一段，不按就停；停下來馬上能擋，出完第三段才有整段硬直', () => {
    const n = (more: number): number => { const { a } = field([[0, -1.7]]); primed(a, 'trefoil'); let left = more; return run(a, 2, () => { const p = a.player, go = p.act === 'skill' && p.t > 0.1 && p.stage < more && left > p.stage - 1; if (go) left = more; return { attack: go ? 'left' : null }; }).filter((e) => e.type === 'skill').length; }; expect([n(0), n(1), n(2), n(5)]).toEqual([1, 2, 3, 3]);
    const free = (stage: number): number => { const { a } = field([]); primed(a, 'trefoil'); let from = -1, at = -1; run(a, 2.5, (t) => { const p = a.player; if (p.stage === stage && p.stance === 'recover' && from < 0) from = t; if (from >= 0 && at < 0 && p.blocking) at = t; return from >= 0 ? { block: true } : { attack: p.act === 'skill' && p.stage < stage ? 'left' : null }; }); return at - from; }; expect(free(0)).toBeLessThan(0.16); expect(free(2)).toBeGreaterThan(0.5);
  });
  test('三個方向各一隻，一劍給一隻', () => { const ring: [number, number][] = [[-1.5, -0.9], [0, -1.75], [1.5, -0.9]], { a, ws } = field(ring); for (const w of ws) { w.to('crouch'); w.t = 0.31; w.tell = 9; } primed(a, 'trefoil'); const e = run(a, 1.5, () => { const p = a.player, w = ws[p.stage]!; return { yaw: Math.atan2(-w.pos[0], -w.pos[2]), attack: p.act === 'skill' && p.t > 0.1 ? 'left' : null }; }); expect(new Set(hits(e).map((q) => q.id)).size).toBe(3); });
});

describe('回枝', () => {
  const bitten = (k: SkillId, wait: number): { hp: number; dmg: number; lured: boolean } => { const { a, w } = field([[0, -1.9]]); w.to('bite'); w.tell = TELL.bite; const e = run(a, 1.3, (t) => { if (Math.abs(t - wait) < DT / 2) primed(a, k); return {}; }); return { hp: a.player.hp, dmg: sum(e), lured: e.some((q) => q.lured) }; };
  test('牠咬下來的時候退開再刺回去：不受傷，而且刺得特別深；太早太晚都差一點也成立', () => { for (const t of [0.1, 0.2, 0.3, 0.4]) { const r = bitten('bough', t); expect(r.hp, String(t)).toBe(100); expect(r.lured, String(t)).toBe(true); expect(r.dmg, String(t)).toBeGreaterThan(SKILLS.bough.damage * 1.9); } });
  test('沒人出手時後撤一步，繞著走的那隻會被引出來', () => { const { a, w } = field([[0, -3]]); w.to('circle'); primed(a, 'bough'); a.step(DT, IDLE); expect(w.state).toBe('close'); expect(run(a, 1).some((e) => e.lured)).toBe(true); });
  test('牠已經站不穩的時候用就虧了', () => { const dmg = (k: SkillId): number => { const { a, w } = field([[0, -1.8]]); w.reel(1.3); primed(a, k); return sum(run(a, 1)); }; expect(dmg('dawn')).toBeGreaterThan(dmg('bough') * 2.5); });
});

describe('伏草', () => {
  test('把正要撲的腳掃掉；已經騰空的從頭上過去，不會受傷', () => {
    const { a, w } = field([[0.3, -2]]); w.to('crouch'); w.tell = TELL.leap; primed(a, 'stoop'); run(a, 0.5); expect(w.state).toBe('broken'); expect(a.player.hp).toBe(100);
    const leap = (k: SkillId | null, wait: number): number => { const f = field([[0, -3.6]]); f.w.to('crouch'); f.w.tell = TELL.leap; run(f.a, 1.5, (t) => { if (k && Math.abs(t - wait) < DT / 2) primed(f.a, k); return {}; }); return f.a.player.hp; }; expect(leap(null, 0)).toBeLessThan(100); for (const t of [0.5, 0.6, 0.7]) expect(leap('stoop', t), String(t)).toBe(100); for (const k of ['dawn', 'gale', 'trefoil'] as const) expect(leap(k, 0.6), k).toBeLessThan(100);
  });
  test('蹲低的時候被咬，比站著還痛', () => { const hp = (k: SkillId): number => { const { a, w } = field([[0, -1.9]]); w.to('bite'); w.tell = TELL.bite; run(a, 0.9, (t) => { if (Math.abs(t - 0.28) < DT / 2) primed(a, k); return {}; }); return a.player.hp; }; expect(hp('stoop')).toBeLessThan(90); expect(hp('stoop')).toBeLessThan(hp('bough')); });
  test('樹皮很厚的大傢伙，只有腳踝砍得進去', () => {
    const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), city = buildCity(json('street'), json('city'));
    const leg = (k: SkillId): boolean[] => { const t = new Town(city.map, 1, city.rooms), p = new Prowl(t), g = p.warden, q = p.arena.player; t.player.pos = [TOWER.x + 4, crownTop(8) + 0.05, TOWER.z - 6]; t.player.ground = true; p.draw(); g.wake(); g.state = 'walk'; q.pos = [g.pos[0] + g.forward[0] * 1.9 + g.forward[1] * 0.7, g.pos[1], g.pos[2] + g.forward[1] * 1.9 - g.forward[0] * 0.7]; primed(p.arena, k); const out: boolean[] = []; for (let i = 0; i < 40; i++) { g.state = 'walk'; for (const e of p.step(DT, { ...IDLE, yaw: Math.atan2(q.pos[0] - g.pos[0], q.pos[2] - g.pos[2]), pitch: -0.25 })) if (e.type === 'hit') out.push(!!e.dull); } return out; };
    expect(leg('stoop')).toEqual([false]); expect(leg('gale')).toEqual([true]);
  });
});

describe('每招的主要用法，晚 200 毫秒按也成立', () => {
  /** 剛好的時候是 best；從那一刻起晚 slack 秒以內都要成立。 */
  const WINDOW: Record<SkillId, { best: number; at: number[]; set: (w: Wolf) => void; ok: (e: GameEvent[], a: Arena) => boolean }> = {
    dawn: { best: 0.1, at: [1.8], set: (w) => w.reel(1.5), ok: (e) => sum(e) > 80 }, gale: { best: 0.1, at: [1.9, 1.9, 1.9], set: (w) => { w.to('crouch'); w.t = 0.3; w.tell = 1.2; }, ok: (e, a) => hits(e).length === 3 && a.player.hp === 100 },
    chase: { best: 0.35, at: [5], set: (w) => { w.to('crouch'); w.tell = TELL.leap; }, ok: (e, a) => e.some((q) => q.lift) && a.player.hp === 100 }, trefoil: { best: 0.1, at: [1.7], set: (w) => w.reel(1.5), ok: (e) => hits(e).length > 0 },
    bough: { best: 0.1, at: [1.9], set: (w) => { w.to('bite'); w.tell = TELL.bite; }, ok: (e, a) => e.some((q) => q.lured) && a.player.hp === 100 }, stoop: { best: 0.4, at: [3.6], set: (w) => { w.to('crouch'); w.tell = TELL.leap; }, ok: (_e, a) => a.player.hp === 100 },
  };
  for (const k of ARTS) test(SKILLS[k].name, () => { const { best, at, set, ok } = WINDOW[k]; for (const late of [0, 0.1, 0.2, SKILLS[k].slack]) { const { a, ws } = field(at.map((d, i): [number, number] => [at.length > 1 ? (i - 1) * 1.2 : 0, -d])); for (const w of ws) { w.yaw = 0; set(w); } const e = run(a, best + late + 1.2, (t) => { if (Math.abs(t - best - late) < DT / 2) primed(a, k); return {}; }); expect(ok(e, a), `晚 ${late}`).toBe(true); } });
});
test('劍技與換手的聲音檔都在', () => { for (const n of [...ARTS.map((k) => SKILLS[k].tell.cue), 'swap-open', 'swap-call', 'swap-take', 'taunt']) expect(existsSync(new URL(`../apps/client/public/audio/${n}.mp3`, import.meta.url)), n).toBe(true); });

describe('每一把劍都不一樣', () => {
  const heavy = { ...PLAIN, windup: 0.12, recover: 0.12, weight: 2, ruin: 1.3 }, light = { ...PLAIN, windup: -0.03, recover: -0.06, weight: -1 }, long = { ...PLAIN, windup: 0.1, recover: 0.08, reach: 0.5, weight: 1 };
  test('節奏、長度、體力、推力都真的變了，傷害不變；平常那把一個字都沒動', () => { expect(wield(SWINGS.left, PLAIN)).toBe(SWINGS.left); const h = heft(heavy), l = heft(light), g = heft(long), n = heft(PLAIN); expect(h.beat).toBeGreaterThan(n.beat * 1.3); expect(l.beat).toBeLessThan(n.beat * 0.9); expect(g.span).toBeCloseTo(n.span + 0.5); expect(h.breath).toBeLessThan(l.breath); expect(h.shove).toBeGreaterThan(l.shove * 1.5); expect(h.breaks).toBe(true); expect(l.breaks).toBe(false); expect(wield(SWINGS.left, heavy).damage).toBe(SWINGS.left.damage); });
  test('重劍輕揮就打斷撲擊，長劍搆得到平常搆不到的地方', () => { const stop = (f: typeof heavy): string => { const { a, w } = field([[0, -1.9]]); a.player.arm(f); w.to('crouch'); w.t = 0.31; w.tell = 1.3; run(a, 0.5, (t) => ({ attack: t ? null : 'left' })); return w.state; }; expect(stop(heavy)).toBe('hurt'); expect(stop(light)).toBe('crouch'); const far = (f: typeof heavy): number => { const { a, w } = field([[0, -2.7]]); a.player.arm(f); w.to('broken'); return hits(run(a, 0.6, (t) => ({ attack: t ? null : 'left' }))).length; }; expect(far(long)).toBe(1); expect(far(light)).toBe(0); });
  test('特性在打鬥裡有作用', () => { const dodge = (q: daily.QuirkId[]): number => { const p = new Player(FLAT); p.arm(PLAIN, q); p.step(DT, { ...IDLE, dodge: true }, () => {}); return p.stamina; }; expect(dodge(['light-step'])).toBeGreaterThan(dodge([])); const calm = (q: daily.QuirkId[]): number => { const { a, w } = field([[0, -1.9]]); w.to('bite'); w.tell = TELL.bite; a.player.arm(PLAIN, q); run(a, 0.7, { block: true }); return a.player.stamina; }; expect(calm(['steady'])).toBeGreaterThan(calm([])); });
  test('店裡試揮：城裡也拔得出來，收劍之後換回自己的', () => { const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), city = buildCity(json('street'), json('city')), t = new Town(city.map, 1, city.rooms), p = new Prowl(t); expect(t.outside).toBe(false); expect(p.draw()).toBe(false); p.wear(light); expect(p.tryOut(heavy, ['patient'])).toBe(true); const e: GameEvent[] = []; for (let i = 0; i < 40; i++) e.push(...p.step(DT, { ...IDLE, attack: i ? null : 'left' })); expect(e.some((q) => q.type === 'swing')).toBe(true); expect(p.arena.player.feel).toBe(heavy); p.sheath(); expect(p.arena.player.feel).toBe(light); });
});

describe('看情況用招才贏得漂亮（平地、九個狼窩輪流、各 45 場）', () => {
  const good = bouts((s) => scholar(s));
  test('只會一招的人，勝率明顯低於看情況用招的人', () => { const log: Record<string, string> = { 看情況: `${Math.round(good.win * 100)}%` }; for (const k of ARTS) { const fill = bouts(() => spammer(k)), only = bouts(() => spammer(k, false)); log[SKILLS[k].name] = `${Math.round(fill.win * 100)}% ${Math.round(only.win * 100)}%`; expect(fill.win, k).toBeLessThan(good.win - 0.15); expect(only.win, k).toBeLessThan(0.4); } console.log(JSON.stringify(log)); expect(good.win).toBeGreaterThan(0.9); }, 90000);
  test('橫移亂砍不是最佳解', () => { for (const side of [1, -1]) { const r = bouts(() => strafer(side)); expect(r.win).toBeLessThan(good.win - 0.15); expect(r.hp).toBeLessThan(good.hp - 30); } expect(bouts(() => masher()).win).toBeLessThan(good.win - 0.15); }, 90000);
  test('動作晚 200 毫秒才送到，看得懂預告的人還是打得贏', () => { const r = bouts((s) => delayed(scholar(s, { lag: 0.2 }), 0.2)); console.log('200ms', r.win, Math.round(r.hp)); expect(r.win).toBeGreaterThanOrEqual(0.8); }, 90000);
});
