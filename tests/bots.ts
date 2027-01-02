import { Arena, ARTS, CHARGE, DENS, IDLE, Rng, SKILLS, Wolf, type Dir, type GameEvent, type Input, type SkillId, type Tactic } from '@hengmu/core';

export type Bot = (a: Arena, dt: number, events: GameEvent[]) => Input;

/** 轉頭有速度上限，和真人一樣不能瞬間回頭。 */
function look(a: Arena, dt: number, yaw: number): { yaw: number; off: number } {
  const p = a.player;
  const d = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw));
  return { yaw: p.yaw + Math.sign(d) * Math.min(Math.abs(d), 7 * dt), off: Math.abs(d) };
}
function nearest(a: Arena) {
  const p = a.player.pos;
  return a.wolves.filter((w) => w.alive).map((w) => ({ w, d: Math.hypot(w.pos[0] - p[0], w.pos[2] - p[2]) }))
    .sort((x, y) => (Number(y.w.attacking) - Number(x.w.attacking)) * 5 + x.d - y.d)[0];
}
const toward = (a: Arena, x: number, z: number) => Math.atan2(-(x - a.player.pos[0]), -(z - a.player.pos[2]));

/** 站著不動。 */
export const still: Bot = () => IDLE;

/** 不看預告，只會往前亂砍。 */
export function masher(): Bot {
  let n = 0;
  return (a, dt) => {
    const t = nearest(a);
    if (!t) return { ...IDLE, yaw: a.player.yaw };
    const { yaw, off } = look(a, dt, toward(a, t.w.pos[0], t.w.pos[2]));
    return { ...IDLE, yaw, pitch: -0.3, z: t.d > 1.5 ? 1 : 0, attack: off < 0.5 && t.d < 2.4 ? (['left', 'right'] as Dir[])[n++ % 2]! : null };
  };
}

/** 看懂預告的玩家：反應需要時間，時機也會有誤差。 */
export function reader(seed: number, reaction = 0.25, error = 0.05, parry = true): Bot {
  const rng = new Rng(seed);
  let plan: { id: number; at: number; until: number; side: number } | null = null;
  let now = 0, charge = 0;
  return (a, dt, events) => {
    now += dt;
    const p = a.player;
    const t = nearest(a);
    if (!t) return { ...IDLE, yaw: p.yaw };
    for (const e of events) {
      const w = a.wolves.find((q) => q.id === e.id);
      if (!w) continue;
      // 預告結束後還要多久才碰到人
      const lead = e.type === 'warn' ? w.tell + 0.24 : e.type === 'warn-bite' ? w.tell : 0;
      if (!lead) continue;
      const early = (parry ? 0.08 : 0.12) + rng.range(-error, error);
      const at = now + Math.max(reaction, lead - early);
      plan = { id: w.id, at, until: at + 0.4, side: rng.next() < 0.5 ? -1 : 1 };
    }
    const { yaw, off } = look(a, dt, toward(a, t.w.pos[0], t.w.pos[2]));
    const base: Input = { ...IDLE, yaw, pitch: t.d < 1.6 ? -0.38 : -0.24 };
    if (plan && now > plan.until) plan = null;
    if (plan && now >= plan.at) return parry ? { ...base, block: true } : { ...base, x: plan.side, dodge: now - plan.at < dt * 1.5 };
    if (plan) { charge = 0; return base; }
    const open = t.w.state === 'broken' || t.w.state === 'land' || t.w.state === 'hurt';
    if (t.w.state === 'broken' && t.d < 2.6 && off < 0.3 && p.cooldown.dawn <= 0 && (p.act === 'none' || charge > 0)) {
      charge += dt;
      if (charge < CHARGE + 0.03) return { ...base, charge: 'dawn', z: t.d > 1.6 ? 1 : 0 };
      charge = 0;
      return base;
    }
    charge = 0;
    return { ...base, z: t.d > (open ? 1.5 : 2.6) ? 1 : t.d < 1.1 ? -1 : 0, attack: off < 0.35 && t.d < 2.2 && (open || p.stamina > 55) ? (['left', 'right', 'down'] as Dir[])[Math.floor(rng.next() * 3)]! : null };
  };
}

export function fight(bot: Bot, seed: number, limit = 240): { wave: number; time: number; arena: Arena; log: Record<string, number> } {
  const a = new Arena('hunt', seed);
  const dt = 1 / 60;
  let events: GameEvent[] = [];
  const log: Record<string, number> = {};
  while (a.time < limit && !a.over) {
    events = a.step(dt, bot(a, dt, events));
    for (const e of events) log[e.type] = (log[e.type] ?? 0) + 1;
  }
  return { wave: a.wave, time: a.time, arena: a, log };
}

// ---------------------------------------------------------------- 狼群場：照野外九個狼窩的數量與耐力，輪流打
export const FLAT = { height: () => 0, walk: (x: number, z: number, dx: number, dz: number): [number, number] => [x + dx, z + dz] };
export interface Bout { won: boolean; dead: boolean; time: number; hp: number; arena: Arena; log: Record<string, number> }
/** 一場：平地，第 seed 個狼窩的狼從前方圍上來；全部打倒算贏，倒下或三分鐘沒打完都算輸。 */
export function bout(bot: Bot, seed: number, mates: readonly Tactic[] = [], setup?: (a: Arena) => void, limit = 180): Bout {
  const a = new Arena('wild', seed, FLAT), d = DENS[seed % DENS.length]!, rng = new Rng(seed * 131 + 7), dt = 1 / 60; a.wave = 2; a.player.pos = [0, 0, 0];
  for (let i = 0; i < d.n; i++) { const old = i === 0 && !!d.old, w = new Wolf(50 + i, (i - (d.n - 1) / 2) * 2.4, -8 - rng.range(0, 1.5), old ? d.hp * 2.2 : Math.round(d.hp * rng.range(0.9, 1.12)), rng, FLAT); if (old) w.size = 1.28; a.wolves.push(w); }
  mates.forEach((m, i) => a.enlist(i + 1, `同伴${i + 1}`, m)); setup?.(a);
  let events: GameEvent[] = []; const log: Record<string, number> = {};
  while (a.time < limit && !a.over && a.wolves.some((w) => w.alive)) { events = a.step(dt, bot(a, dt, events)); for (const e of events) { const k = e.word && e.type !== 'boss' ? `${e.type}:${e.word}` : e.skill && e.type === 'skill' ? `skill:${e.skill}` : e.type; log[k] = (log[k] ?? 0) + 1; } }
  return { won: !a.over && !a.wolves.some((w) => w.alive), dead: a.over, time: a.time, hp: a.player.hp, arena: a, log };
}
export const bouts = (bot: (seed: number) => Bot, n = 45, mates: readonly Tactic[] = [], setup?: (a: Arena) => void): { win: number; dead: number; time: number; hp: number; all: Bout[] } => { const all = Array.from({ length: n }, (_, i) => bout(bot(i + 1), i + 1, mates, setup)), mean = (f: (b: Bout) => number): number => all.reduce((s, b) => s + f(b), 0) / n; return { win: mean((b) => Number(b.won)), dead: mean((b) => Number(b.dead)), time: mean((b) => b.time), hp: mean((b) => b.hp), all }; };
/** 手上的動作晚了 secs 秒才送到；視角在自己的畫面上，不會晚。 */
export function delayed(bot: Bot, secs: number): Bot { const line: Input[] = Array.from({ length: Math.round(secs * 60) }, () => IDLE); return (a, dt, e) => { const i = bot(a, dt, e); line.push(i); return { ...line.shift()!, yaw: i.yaw, pitch: i.pitch }; }; }

/** 只會橫著走、左右亂砍。 */
export function strafer(side = 1): Bot { const m = masher(); return (a, dt, e) => { const i = m(a, dt, e); return { ...i, x: side, z: i.z * 0.6 }; }; }
/** 只會一招：好了就放，還沒好就亂砍（fill）或乾等。 */
export function spammer(art: SkillId, fill = true): Bot {
  const m = masher(); let hold = 0;
  return (a, dt, e) => {
    const i = m(a, dt, e), p = a.player; if (p.act === 'skill') return { ...i, attack: null, charge: p.t > 0.1 ? art : null };
    if ((p.cooldown[art] <= 0 && p.stamina > SKILLS[art].stance.breath + 1) || p.charging === art) { if (p.act !== 'none') return { ...i, attack: null }; hold = p.charging === art && p.charged >= CHARGE ? 0 : 1; return { ...i, attack: null, charge: hold ? art : null }; }
    return fill ? i : { ...i, attack: null };
  };
}

export interface Habit { /** 看到之後多久才動手。 */ react?: number; error?: number; /** 知道自己的動作會晚多久送到，會提早按。 */ lag?: number; /** 會用哪幾招。 */ arts?: readonly SkillId[]; /** 會不會接手：聽到喊聲之後多久按。null 是不會。 */ relay?: number | null }
/** 看情況用招的人：預告來了先擋或閃，站不穩才收尾，被圍才橫掃，跑遠了才追。反應與時機都會有誤差。 */
export function scholar(seed: number, { react = 0.25, error = 0.05, lag = 0, arts = ARTS, relay = 0.35 }: Habit = {}): Bot {
  const rng = new Rng(seed); let plan: { id: number; at: number; until: number; how: 'block' | 'dodge' | 'stoop'; side: number } | null = null, now = 0, want: SkillId | null = null, held = 0, rest = 0, swap = -1, more = 0, bait = -1, rush = 0;
  return (a, dt, events) => {
    now += dt; rest -= dt; const p = a.player, t = nearest(a); if (!t) return { ...IDLE, yaw: p.yaw };
    for (const e of events) {
      if (relay !== null && e.type === 'swap' && e.word === 'call') swap = now + relay;
      const w = a.wolves.find((q) => q.id === e.id); if (!w || w.prey || (lag > 0 && e.type === 'warn-bite' && plan?.id === w.id)) continue; const lead = e.type === 'warn' ? w.tell + 0.22 : e.type === 'warn-bite' ? w.tell + 0.02 : 0; if (!lead) continue;
      const at = now + Math.max(react, lead - 0.08 - lag + rng.range(-error, error)); plan = { id: w.id, at, until: at + (e.type === 'warn' ? 0.42 : 0.3), how: lag > 0 && e.type === 'warn-bite' ? 'dodge' : e.type === 'warn' && arts.includes('stoop') && p.cooldown.stoop <= 0 && p.stamina > 30 && p.act === 'none' && rng.next() < 0.6 ? 'stoop' : 'block', side: rng.next() < 0.5 ? -1 : 1 };
      if (want === 'bough' && p.charging === 'bough') { bait = now + Math.max(react, lead - 0.12 - lag); plan = null; } else if (plan.how === 'stoop') plan.until = plan.at + 0.2;
    }
    // 延遲高的人不等牠張口：看牠直直衝過來，就知道要咬了
    if (lag > 0) { const c = a.wolves.find((w) => w.alive && !w.prey && w.state === 'close'); if (c && rush !== c.id) { rush = c.id; const d = Math.hypot(c.pos[0] - p.pos[0], c.pos[2] - p.pos[2]), at = now + Math.max(react, Math.max(0, d - 2.15) / 5.4 + 0.46 - 0.12 - lag + rng.range(-error, error)); plan = { id: c.id, at, until: at + 0.3, how: 'dodge', side: rng.next() < 0.5 ? -1 : 1 }; } else if (!c) rush = 0; }
    const { yaw, off } = look(a, dt, toward(a, t.w.pos[0], t.w.pos[2])), base: Input = { ...IDLE, yaw, pitch: t.d < 1.6 ? -0.38 : -0.24 };
    if (swap >= 0 && now >= swap) { swap = -1; if (a.window?.kind === 'call') return { ...base, hand: true }; }
    // 舉著回枝等：牠出手就退，等太久就自己引
    if (want === 'bough') { held += dt; if (plan && p.charging !== 'bough') want = null; else if (bait > 0 ? now >= bait : held > 1.1) { want = null; bait = -1; rest = 0.3 + lag; return base; } else return { ...base, charge: 'bough', z: t.d > 3.4 ? 0.6 : 0 }; }
    if (plan && now > plan.until) plan = null;
    if (plan?.how === 'stoop') { want = null; return now > plan.at - CHARGE - 0.06 && now < plan.at ? { ...base, charge: 'stoop' } : base; }
    if (plan && now >= plan.at) { want = null; return plan.how === 'block' ? { ...base, block: true } : { ...base, x: plan.side, dodge: now - plan.at < dt * 1.5 }; }
    if (p.act === 'skill') { if (relay !== null && a.allies.length && p.open >= 0) return { ...base, hand: true }; const go = p.skill === 'trefoil' && !plan && more-- > 0; return { ...base, attack: go && p.t > 0.1 ? 'left' : null }; }
    const ok = (k: SkillId): boolean => arts.includes(k) && p.cooldown[k] <= 0 && p.stamina > SKILLS[k].stamina, close = a.wolves.filter((w) => w.alive && Math.hypot(w.pos[0] - p.pos[0], w.pos[2] - p.pos[2]) < 2.9 && !w.prey), st = t.w.state, left = st === 'broken' ? t.w.span - t.w.t : st === 'land' ? 0.8 + t.w.slip - t.w.t : 0;
    if (want) { held += dt; if (plan || (held > 0.2 && p.charging !== want && p.lit <= 0 && lag === 0)) { want = null; return base; } if (held < (p.lit > 0 ? 0.03 : CHARGE + 0.035)) return { ...base, charge: want, z: t.d > 1.7 ? 1 : 0 }; const k = want; want = null; rest = 0.3 + lag; more = k === 'trefoil' ? 99 : 0; return base; }
    const use = (k: SkillId): Input => { want = k; held = 0; bait = -1; return { ...base, charge: k }; };
    if (!plan && rest <= 0 && p.act === 'none' && off < 0.4) {
      if (left > (p.lit > 0 ? 0.15 : 0.45) + lag && t.d < 2.7 && ok('dawn')) return use('dawn');
      if (close.length > 1 && !close.some((w) => w.attacking) && ok('gale')) return use('gale');
      if (st === 'circle' && t.d < 2.5 && ok('stoop') && ok('dawn')) return use('stoop');
      if ((st === 'retreat' || st === 'hurt' || st === 'land') && t.d > 3 && t.d < 6 && ok('chase')) return use('chase');
      if (left > 0.6 + lag && t.d < 2.2 && ok('trefoil')) return use('trefoil');
      if (st === 'circle' && t.d < 3.6 && close.length < 2 && p.stamina > 70 && ok('bough')) return use('bough');
    }
    const open = st === 'broken' || st === 'land' || st === 'hurt';
    return { ...base, z: t.d > (open ? 1.5 : 2.6) ? 1 : t.d < 1.1 ? -1 : 0, attack: !plan && off < 0.35 && t.d < 2.2 && (open || p.stamina > 60) ? (['left', 'right', 'down'] as Dir[])[Math.floor(rng.next() * 3)]! : null };
  };
}
