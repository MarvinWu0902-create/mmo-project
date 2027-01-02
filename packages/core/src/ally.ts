import type { Fellow } from './daily/types.ts';
import { FIELD, type Terrain } from './field.ts';
import { BLOCK, DOWN, GUARD, mixPose, SWINGS, swingPose, type Dir, type Move, type Pose } from './moves.ts';
import type { Player } from './player.ts';
import type { Rng } from './rng.ts';
import { clamp, turn, type V3 } from './vec.ts';
import { BITE, type Wolf } from './wolf.ts';

/** guard 擋在前面、flank 繞到背後、lure 把牠引開、calm 守在身邊讓大家穩下來。 */
export type Tactic = Fellow['style'];
/** post 走位、swing 出手、block 架住、slip 閃開、cover 補上來、call 喊你接手、down 倒下、help 扶人、reel 被打歪。 */
export type AllyAct = 'post' | 'swing' | 'block' | 'slip' | 'cover' | 'call' | 'down' | 'help' | 'reel';
/** 每種打法的差別全部在這裡。damage 刻意比你低很多：他們製造機會，收尾的是你。 */
export const TACTICS: Record<Tactic, { hp: number; damage: number; /** 兩次出手之間隔多久。 */ rest: [number, number]; /** 吸引狼的程度。 */ draw: number; /** 被攻擊時架住、閃開的把握。 */ block: number; slip: number; /** 站多遠。 */ stand: number }> = {
  guard: { hp: 120, damage: 9, rest: [3.2, 4.4], draw: 0.95, block: 0.9, slip: 0, stand: 1.9 },
  flank: { hp: 90, damage: 11, rest: [2.5, 3.6], draw: 0.45, block: 0, slip: 0.66, stand: 1.8 },
  lure: { hp: 90, damage: 7, rest: [4, 5.4], draw: 1.1, block: 0, slip: 0.86, stand: 3.4 },
  calm: { hp: 100, damage: 7, rest: [4.4, 6], draw: 0.05, block: 0.6, slip: 0.2, stand: 2.4 },
};
/** 換手的時間。call 夠長，第一次看到的人也來得及；react 是他看到你收不了招、衝上來要多久。 */
export const RELAY = { call: 1.9, every: 11, react: 0.16, cover: 0.34, hold: 1.7, again: 5, range: 8, lift: 1.4, reel: 1.9 };
/** 他看得到的戰場。 */
export interface Scene { player: Player; dead: boolean; wolves: readonly Wolf[]; mates: readonly Ally[]; /** 大傢伙：在哪裡、砍不砍得進去。 */ giant: { pos: V3; open: boolean } | null }
export type Say = (word: string, data?: { id?: number; at?: V3; damage?: number }) => void;

/** 一起出城的登環者。規則跟玩家分開，但用同一把劍、同一套姿勢，所以看得懂他在做什麼。 */
export class Ally {
  pos: V3; vel: V3 = [0, 0, 0]; yaw = 0; speed = 0;
  hp: number; readonly max: number;
  act: AllyAct = 'post'; t = 0;
  pose: Pose = GUARD; private from: Pose = GUARD;
  move: Move | null = null; dir: Dir = 'left';
  /** 正在對付哪一隻；沒有就是 0。 */
  mark = 0; hit = false;
  /** 扶他起來的進度，秒。 */
  lifted = 0;
  /** 替你擋在前面還有多久、多久後才能再補一次、多久後才會再喊。 */
  hold = 0; spare = 0; hush = 5;
  /** 野外沒有打鬥時由別人帶路（E3 的登環者行程），規則不動他。 */
  led = false;
  wait: number; private side: number; private dodge: [number, number] = [0, 0]; private think = 0; private taunt = 3; private nerve = true; private answered = -1; private heavy = false; private still = 0;

  constructor(readonly id: number, readonly name: string, readonly style: Tactic, at: V3, private readonly rng: Rng, private readonly land: Terrain = FIELD) {
    this.pos = [at[0], land.height(at[0], at[2], at[1]), at[2]]; this.hp = this.max = TACTICS[style].hp; this.side = rng.next() < 0.5 ? -1 : 1; this.wait = rng.range(1, 2.4);
  }
  get up(): boolean { return this.act !== 'down'; }
  get forward(): [number, number] { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }
  /** 現在抽得出手來補位。 */
  get free(): boolean { return (this.act === 'post' || this.act === 'block') && this.spare <= 0; }
  /** 出手中的哪一段。 */
  get stance(): 'windup' | 'active' | 'recover' | null { const m = this.move; return !m ? null : this.t < m.windup ? 'windup' : this.t < m.windup + m.active ? 'active' : 'recover'; }
  private to(a: AllyAct): void { this.act = a; this.t = 0; if (a !== 'swing' && a !== 'cover') this.move = null; }
  private strike(dir: Dir, heavy: boolean): void { this.dir = dir; this.heavy = heavy; this.from = this.pose; this.hit = false; const m = SWINGS[dir]; this.move = heavy ? { ...m, windup: 0.3, recover: 0.5 } : { ...m, windup: 0.34, recover: 0.42 }; }
  /** 補上來：衝到那隻狼前面砍一劍，接下來牠就衝著他去。 */
  cover(w: Wolf | null): void { this.to('cover'); this.strike('right', true); this.move = { ...this.move!, windup: RELAY.cover }; this.mark = w?.id ?? 0; this.hold = RELAY.hold; this.spare = RELAY.again; }
  /** 你接下了他喊的那一下。 */
  thanks(): void { if (this.act === 'call') this.to('post'); this.wait = Math.max(this.wait, 2.4); this.hp = Math.min(this.max, this.hp + 8); }
  fall(): void { this.hp = 0; this.lifted = 0; this.hold = 0; this.mark = 0; this.to('down'); }
  rise(share: number): void { this.hp = Math.max(1, Math.round(this.max * share)); this.lifted = 0; this.still = 0; this.to('post'); this.wait = 1.6; }

  /** 被打到。回傳實際發生了什麼。 */
  struck(w: Wolf, damage: number): 'block' | 'slip' | 'hurt' | 'down' {
    const dx = w.pos[0] - this.pos[0], dz = w.pos[2] - this.pos[2], d = Math.hypot(dx, dz) || 1, facing = (this.forward[0] * dx + this.forward[1] * dz) / d > 0.2;
    if (this.act === 'slip' && this.t < 0.42) return 'slip';
    if (this.act === 'block' && facing) { this.hp = Math.max(1, this.hp - damage * 0.3); this.vel[0] -= (dx / d) * 2.6; this.vel[2] -= (dz / d) * 2.6; return 'block'; }
    this.hp -= damage * 1.25; if (this.hp <= 0) { this.fall(); return 'down'; }
    this.to('reel'); this.vel[0] -= (dx / d) * 4; this.vel[2] -= (dz / d) * 4; return 'hurt';
  }

  step(dt: number, s: Scene, say: Say): void {
    this.t += dt; this.wait -= dt; this.hold = Math.max(0, this.hold - dt); this.spare = Math.max(0, this.spare - dt); this.hush = Math.max(0, this.hush - dt); this.taunt = Math.max(0, this.taunt - dt); this.think -= dt;
    const p = s.player, foes = s.wolves.filter((w) => w.alive), busy = foes.length > 0 || !!s.giant, k = TACTICS[this.style];
    let gx = this.pos[0], gz = this.pos[2], pace = 0, goal = GUARD, look: V3 | null = null;
    if (this.act === 'down') { this.still += dt; this.pose = mixPose(this.pose, DOWN, Math.min(1, dt * 4)); this.vel[0] = this.vel[2] = this.speed = 0; if (!busy && this.still > 4) { this.rise(0.3); say('rise', { at: [...this.pos] }); } return; }
    if (!busy) { this.hp = Math.min(this.max, this.hp + 4 * dt); this.mark = 0; }
    const w = foes.find((q) => q.id === this.mark) ?? null;
    if (this.think <= 0 && (this.act === 'post' || this.act === 'block') && this.hold <= 0) { this.think = 0.5; this.mark = this.pick(p, foes)?.id ?? 0; }

    // 有狼衝著他來：看得懂預告，但不是每次都來得及
    const upon = (q: Wolf): boolean => { if (q.prey === this.id) return true; const x = this.pos[0] - q.pos[0], z = this.pos[2] - q.pos[2], d = Math.hypot(x, z), [fx, fz] = q.forward; return d < 3.4 && x * fx + z * fz > d * 0.9; };
    const danger = foes.find((q) => upon(q) && ((k.block > 0 && q.state === 'crouch' && q.t > q.tell - 0.12) || (q.state === 'leap' && (k.block > 0 || q.t > 0.04)) || (q.state === 'bite' && q.t > q.tell - 0.16 && q.t < q.tell + BITE.active)));
    if (danger && danger.born !== this.answered && (this.act === 'post' || this.act === 'call')) {
      this.answered = danger.born; const r = this.rng.next(); this.nerve = r < k.block + k.slip;
      if (r < k.block) { this.to('block'); } else if (this.nerve) { const dx = this.pos[0] - danger.pos[0], dz = this.pos[2] - danger.pos[2], d = Math.hypot(dx, dz) || 1; this.dodge = [(-dz / d) * this.side + (dx / d) * 0.35, (dx / d) * this.side + (dz / d) * 0.35]; this.side *= -1; this.to('slip'); }
    }
    if (danger) look = danger.pos;

    switch (this.act) {
      case 'post': {
        const fallen = this.hold <= 0 && !foes.some((q) => q.prey === this.id && q.attacking) ? s.mates.find((m) => m !== this && !m.up && Math.hypot(m.pos[0] - this.pos[0], m.pos[2] - this.pos[2]) < (this.style === 'calm' ? 9 : 4)) : undefined;
        if (fallen && (this.style === 'calm' || !busy)) { gx = fallen.pos[0]; gz = fallen.pos[2]; pace = 4; look = fallen.pos; if (Math.hypot(gx - this.pos[0], gz - this.pos[2]) < 1.3) this.to('help'); break; }
        if (w) { const at = this.post(w, p); gx = at[0]; gz = at[1]; pace = this.style === 'flank' ? 4.8 : 4.1; look = w.pos; }
        else if (s.giant) { const dx = this.pos[0] - s.giant.pos[0], dz = this.pos[2] - s.giant.pos[2], d = Math.hypot(dx, dz) || 1, r = s.giant.open ? 2.9 : 7.5; gx = s.giant.pos[0] + (dx / d) * r; gz = s.giant.pos[2] + (dz / d) * r; pace = 4.3; look = s.giant.pos; if (s.giant.open && Math.abs(d - r) < 0.7 && this.wait <= 0) { this.to('swing'); this.strike('down', false); } }
        else { // 沒事的時候跟在你斜後方，不擋路
          const a = p.yaw + (this.id % 2 ? 0.75 : -0.75), d = Math.hypot(p.pos[0] - this.pos[0], p.pos[2] - this.pos[2]); gx = p.pos[0] + Math.sin(a) * 2.4; gz = p.pos[2] + Math.cos(a) * 2.4; const far = Math.hypot(gx - this.pos[0], gz - this.pos[2]); pace = this.led || d > 45 || far < 0.5 ? 0 : clamp(far * 1.4, 0, 6.2); }
        if (w && !s.dead) {
          const d = Math.hypot(w.pos[0] - this.pos[0], w.pos[2] - this.pos[2]);
          if (this.style === 'lure' && this.taunt <= 0 && w.prey !== this.id && !w.attacking) { this.taunt = 5.5; w.turnOn(this.id, 4.5); say('taunt', { id: w.id, at: [...this.pos] }); }
          if (this.style === 'guard' && this.taunt <= 0 && w.prey === 0 && w.state === 'circle' && p.hp < 55) { this.taunt = 7; w.turnOn(this.id, 3.5); say('taunt', { id: w.id, at: [...this.pos] }); }
          const opening = ['land', 'broken', 'hurt'].includes(w.state) || (w.prey !== this.id && w.attacking);
          // 太久沒看到你動手，他就只守不攻：他替你擋著，等你回神
          if (this.wait <= 0 && p.quiet < 9 && (opening || this.wait < -1.5)) { if (d < 2.15) { const big = this.hush <= 0 && p.quiet < 5 && w.state !== 'leap' && Math.hypot(p.pos[0] - w.pos[0], p.pos[2] - w.pos[2]) < RELAY.range; this.to('swing'); this.strike(big ? 'up' : this.rng.next() < 0.5 ? 'left' : 'right', big); } else { gx = w.pos[0]; gz = w.pos[2]; pace = 5; } }
        }
        break;
      }
      case 'block': goal = BLOCK; if (w) look = w.pos; if (this.t > 0.75 && !danger) this.to('post'); break;
      case 'slip': { const u = this.t / 0.34; if (u < 1) { const v = (2.7 / 0.34) * 1.5 * (1 - u * u); this.vel[0] = this.dodge[0] * v; this.vel[2] = this.dodge[1] * v; } if (this.t > 0.5) this.to('post'); break; }
      case 'cover': if (w && this.t < this.move!.windup + 0.06) { const dx = w.pos[0] - this.pos[0], dz = w.pos[2] - this.pos[2], d = Math.hypot(dx, dz) || 1, v = clamp((d - 1.35) / Math.max(0.05, this.move!.windup + 0.06 - this.t), 0, 13); this.vel[0] = (dx / d) * v; this.vel[2] = (dz / d) * v; look = w.pos; } // 落到下面，跟出手共用收尾
      // falls through
      case 'swing': {
        if (w) { look = w.pos; if (this.act === 'swing' && this.stance === 'windup') { const d = Math.hypot(w.pos[0] - this.pos[0], w.pos[2] - this.pos[2]); gx = w.pos[0]; gz = w.pos[2]; pace = d > 1.5 ? 3.4 : 0; } }
        else if (s.giant) look = s.giant.pos;
        const m = this.move!;
        if (!this.hit && this.t >= m.windup + m.active * 0.5) { this.hit = true; this.connect(w, s, say); }
        if (this.t >= m.windup + m.active + m.recover) { const slow = p.quiet > 5 ? 2.6 : 1; this.wait = this.rng.range(...k.rest) * slow; if (this.heavy && w?.alive && w.state === 'broken' && w.span - w.t > 0.6 && this.hush <= 0) { this.to('call'); this.hush = RELAY.every; say('call', { id: w.id, at: [...w.pos] }); } else this.to('post'); }
        break;
      }
      // 劍高高舉起、往旁邊讓開：現在換你
      case 'call': goal = CALL; if (w) { const dx = this.pos[0] - w.pos[0], dz = this.pos[2] - w.pos[2], d = Math.hypot(dx, dz) || 1; look = w.pos; gx = w.pos[0] + (dx / d) * 2.9; gz = w.pos[2] + (dz / d) * 2.9; pace = 2.4; } if (this.t > RELAY.call) this.to('post'); break;
      case 'help': { const m = s.mates.find((q) => q !== this && !q.up && Math.hypot(q.pos[0] - this.pos[0], q.pos[2] - this.pos[2]) < 1.7); goal = DOWN; if (!m) { this.to('post'); break; } look = m.pos; m.lifted += dt * (this.style === 'calm' ? 0.6 : 0.4); if (m.lifted >= RELAY.lift) { m.rise(0.4); say('rise', { at: [...m.pos] }); this.to('post'); } break; }
      case 'reel': if (this.t > 0.5) this.to('post'); break;
    }
    if (this.act === 'swing' || this.act === 'cover') this.pose = swingPose(this.move!, this.t, this.from); else this.pose = mixPose(this.pose, goal, 1 - Math.exp(-(this.act === 'block' ? 24 : 9) * dt));
    this.walk(dt, gx, gz, pace, look);
  }
  private connect(w: Wolf | null, s: Scene, say: Say): void {
    const k = TACTICS[this.style];
    if (!w) { if (s.giant?.open && Math.hypot(s.giant.pos[0] - this.pos[0], s.giant.pos[2] - this.pos[2]) < 3.8) say('chop', { at: [s.giant.pos[0], s.giant.pos[1] + 1, s.giant.pos[2]], damage: k.damage }); return; }
    const dx = w.pos[0] - this.pos[0], dz = w.pos[2] - this.pos[2], d = Math.hypot(dx, dz) || 1; if (!w.alive || d > 2.5 || (w.state === 'leap' && w.air > 0.3)) { this.heavy = false; return; }
    const r = w.hurt(k.damage, this.heavy); w.shove(dx / d, dz / d, this.heavy ? 2.4 : 1); if (r !== 'dead' && this.heavy) w.reel(this.act === 'cover' ? 1 : RELAY.reel + 0.6);
    w.turnOn(this.id, this.act === 'cover' ? RELAY.hold + 1 : 1.2); say(r === 'dead' ? 'kill' : 'hit', { id: w.id, at: [w.pos[0], w.pos[1] + 0.9, w.pos[2]], damage: k.damage });
  }
  /** 要對付哪一隻：擋的人找你沒在看的，繞的人找正對著你的，引的人找還沒被引走的。 */
  private pick(p: Player, foes: readonly Wolf[]): Wolf | null {
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); let best: Wolf | null = null, top = -99;
    for (const w of foes) { const x = w.pos[0] - p.pos[0], z = w.pos[2] - p.pos[2], d = Math.hypot(x, z) || 1, front = (x * fx + z * fz) / d, mine = w.prey === this.id ? 1 : 0; const v = this.style === 'flank' ? front + (w.prey === 0 ? 0.6 : 0) + mine * 0.5 : this.style === 'guard' ? -front * 0.8 + (w.prey === 0 ? 0.8 : 0) + mine * 0.7 - d * 0.05 : this.style === 'lure' ? -front + mine * (this.taunt > 1 ? 1.2 : -1.2) : -d * 0.2 + mine; if (v > top) { top = v; best = w; } }
    return best;
  }
  /** 該站在哪裡。 */
  private post(w: Wolf, p: Player): [number, number] {
    const k = TACTICS[this.style], dx = p.pos[0] - w.pos[0], dz = p.pos[2] - w.pos[2], d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    if (this.hold > 0) return [w.pos[0] + ux * 1.5, w.pos[2] + uz * 1.5];
    if (this.style === 'guard') return [w.pos[0] + ux * k.stand - uz * this.side * 0.9, w.pos[2] + uz * k.stand + ux * this.side * 0.9];
    if (this.style === 'flank') { const [fx, fz] = w.forward, near = this.wait < 0.6 ? k.stand : 2.6, lat = (this.pos[2] - w.pos[2]) * fx - (this.pos[0] - w.pos[0]) * fz; if (Math.abs(lat) > 0.3) this.side = Math.sign(lat); return [w.pos[0] - fx * near * 0.8 - fz * this.side * near * 0.6, w.pos[2] - fz * near * 0.8 + fx * this.side * near * 0.6]; }
    if (this.style === 'lure') return [w.pos[0] - ux * k.stand, w.pos[2] - uz * k.stand];
    return [p.pos[0] + ux * 1.1 - uz * this.side * 1.7, p.pos[2] + uz * 1.1 + ux * this.side * 1.7];
  }
  private walk(dt: number, gx: number, gz: number, pace: number, look: V3 | null): void {
    const dx = gx - this.pos[0], dz = gz - this.pos[2], d = Math.hypot(dx, dz), v = d < 0.15 ? 0 : Math.min(pace, d * 4), rush = this.act === 'slip' || this.act === 'cover', f = Math.min(1, (rush ? 2 : 9) * dt);
    const tx = d > 1e-4 ? (dx / d) * v : 0, tz = d > 1e-4 ? (dz / d) * v : 0; this.vel[0] += (tx - this.vel[0]) * f; this.vel[2] += (tz - this.vel[2]) * f;
    const y = this.pos[1], [x, z] = this.land.walk(this.pos[0], this.pos[2], this.vel[0] * dt, this.vel[2] * dt, 0.34, y, 0.3); this.speed = Math.hypot(x - this.pos[0], z - this.pos[2]) / dt; this.pos = [x, this.land.height(x, z, y + 0.6), z];
    const to = look ? Math.atan2(look[0] - x, look[2] - z) : this.speed > 0.4 ? Math.atan2(this.vel[0], this.vel[2]) : this.yaw; this.yaw += clamp(turn(this.yaw, to), -8 * dt, 8 * dt);
  }
}
/** 喊換手的姿勢：劍直直舉高，隔很遠也看得到。 */
export const CALL: Pose = { grip: [0.24, 0.22, -0.3], dir: [0, 1, 0], edge: [0, 0, -1] };
