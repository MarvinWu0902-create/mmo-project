import { Arena, CHARGE, IDLE, Rng, type Dir, type GameEvent, type Input } from '@hengmu/core';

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
