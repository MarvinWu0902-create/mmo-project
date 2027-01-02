import { FIELD, type Terrain } from './field.ts';
import type { Rng } from './rng.ts';
import { clamp, turn, type V3 } from './vec.ts';

export type WolfState = 'enter' | 'circle' | 'feint' | 'crouch' | 'leap' | 'land' | 'close' | 'bite' | 'hurt' | 'broken' | 'retreat' | 'dead'
  // 沒有戰鬥時
  | 'idle' | 'walk' | 'trot' | 'alert' | 'howl' | 'lie';

/** 所有攻擊都要先給玩家看得見、來得及反應的預告。 */
export const TELL = { leap: 0.58, bite: 0.42, behind: 1.35 };
export const LEAP = { time: 0.42, damage: 24, height: 0.45, max: 5.6, land: 0.8 };
export const BITE = { active: 0.1, recover: 0.5, damage: 14, range: 2.45 };
/** 戰鬥用的體型倍率：比設定圖略大，第一人稱才看得清楚頭部動作。 */
export const SCALE = 1.15;

export interface Foe { pos: V3; facing: [number, number] }

export class Wolf {
  state: WolfState = 'enter';
  t = 0;
  pos: V3;
  yaw = 0;
  hp: number;
  speed = 0;
  side = 1;
  /** 這次攻擊的預告長度；玩家看不到時會延長。 */
  tell = 0;
  struck = false;
  air = 0;
  guard = 0;          // 短暫不會被打斷，避免一直被壓制
  flinch = 0;
  scared = false;
  private wait: number;
  private v: [number, number] = [0, 0];
  private push: [number, number] = [0, 0];

  /** 體型倍率與名字；老狼比較大。 */
  slope = 0; size = 1; name = '鬃尾狼';

  constructor(readonly id: number, x: number, z: number, readonly max: number, private readonly rng: Rng, private readonly land: Terrain = FIELD) {
    this.pos = [x, land.height(x, z), z];
    this.hp = max;
    this.side = rng.next() < 0.5 ? -1 : 1;
    this.wait = rng.range(0.5, 1.2);
  }

  get alive(): boolean { return this.state !== 'dead'; }
  /** 還沒發現有人。 */
  get unaware(): boolean { return ['idle', 'walk', 'howl', 'lie'].includes(this.state); }
  get attacking(): boolean { return this.state === 'crouch' || this.state === 'leap' || this.state === 'bite' || this.state === 'close'; }
  get forward(): [number, number] { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }

  /** 身體與頭的碰撞範圍。 */
  body(): { a: V3; b: V3; head: V3 } {
    const [x, z] = this.forward;
    const low = { crouch: 0.2, bite: 0.1, land: 0.16, circle: 0.07, broken: 0.2 }[this.state as string] ?? 0;
    const y = this.pos[1] + this.air - low;
    const k = SCALE * this.size, at = (f: number, h: number): V3 => [this.pos[0] + x * f * k, y + h * k, this.pos[2] + z * f * k];
    const nod = this.state === 'broken' ? -0.3 : this.state === 'crouch' || this.state === 'land' ? -0.14 : 0;
    return { a: at(-0.5, 0.74), b: at(0.34, 0.74), head: at(0.72, 0.98 + nod) };
  }

  to(s: WolfState): void { this.state = s; this.t = 0; this.struck = false; if (s !== 'leap') this.air = 0; }

  shove(x: number, z: number, k: number): void { this.push = [x * k, z * k]; }

  /** 回傳發生的事件名稱。 */
  step(dt: number, foe: Foe, mayAttack: boolean, pace: number): string | null {
    this.t += dt;
    this.guard = Math.max(0, this.guard - dt);
    const dx = foe.pos[0] - this.pos[0], dz = foe.pos[2] - this.pos[2];
    const dist = Math.hypot(dx, dz) || 1e-6;
    const aim = Math.atan2(dx, dz);
    const seen = (-dx * foe.facing[0] - dz * foe.facing[1]) / dist > 0.35;
    const face = (rate: number) => { this.yaw += clamp(turn(this.yaw, aim), -rate * dt, rate * dt); };
    let vx = 0, vz = 0;
    let out: string | null = null;
    const go = (s: number, x = dx / dist, z = dz / dist) => { vx = x * s; vz = z * s; };

    switch (this.state) {
      case 'enter':
        face(6); go(5.6);
        if (dist < 5) this.to('circle');
        break;
      case 'circle': {
        face(7);
        const want = 3.2;
        const r = clamp((dist - want) * 1.5, -2.4, 3.6);
        vx = (dx / dist) * r + (-dz / dist) * this.side * 1.75;
        vz = (dz / dist) * r + (dx / dist) * this.side * 1.75;
        this.wait -= dt * pace;
        if (dist > 7.5) { this.to('enter'); break; }
        if (this.wait <= 0 && dist < 5.6) {
          const roll = this.rng.next();
          if (!mayAttack || roll < 0.2) { this.to('feint'); this.wait = this.rng.range(0.7, 1.5); out = 'feint'; }
          else if (roll < 0.62 && dist > 2.4) { this.to('crouch'); this.tell = TELL.leap * (seen ? 1 : TELL.behind); out = 'warn'; }
          else this.to('close');
          if (this.rng.next() < 0.5) this.side *= -1;
        }
        break;
      }
      case 'feint':
        face(7);
        if (this.t < 0.24) go(4.6);
        else go(-3.6);
        if (this.t > 0.62) this.to('circle');
        break;
      case 'close':
        face(8); go(5.4);
        if (dist < BITE.range - 0.3) { this.to('bite'); this.tell = TELL.bite * (seen ? 1 : TELL.behind); out = 'warn-bite'; }
        else if (this.t > 1.4) { this.to('circle'); this.wait = this.rng.range(0.5, 1.2); }
        break;
      case 'crouch':
        // 最後 0.14 秒鎖定方向，玩家側閃才有意義
        if (this.t < this.tell - 0.14) face(5.5);
        go(this.t < 0.25 ? -0.9 : 0);
        if (this.t >= this.tell) {
          // 落點在玩家身前，撲中時是撞上，不是穿過去
          const d = clamp(dist - 0.35, 1.8, LEAP.max);
          const [fx, fz] = this.forward;
          this.v = [(fx * d) / LEAP.time, (fz * d) / LEAP.time];
          this.to('leap'); out = 'leap';
        }
        break;
      case 'leap':
        [vx, vz] = this.v;
        this.air = Math.sin(clamp(this.t / LEAP.time, 0, 1) * Math.PI) * LEAP.height;
        if (this.t >= LEAP.time) { this.to('land'); out = 'land'; }
        break;
      case 'land':
        go(Math.max(0, 1.6 - this.t * 7), ...this.forward);
        if (this.t >= LEAP.land) this.rest();
        break;
      case 'bite':
        // 先後仰拉開距離，玩家才看得到張嘴的動作
        if (this.t < this.tell - 0.1) { face(6); if (dist < 2.5) go(-1.6); }
        else if (this.t < this.tell + BITE.active) go(6.4, ...this.forward);
        if (this.t >= this.tell + BITE.active + BITE.recover) this.rest();
        break;
      case 'hurt':
        if (this.t >= 0.54) {
          if (this.flinch >= 3) { this.flinch = 0; this.guard = 1.6; this.to('retreat'); } else { this.to('circle'); this.wait = Math.min(this.wait, 0.55); }
        }
        break;
      case 'broken':
        if (this.t >= 1.5) { this.flinch = 0; this.rest(); }
        break;
      case 'retreat':
        face(7); go(dist < 5.5 ? -4.4 : 0);
        if (this.t >= 0.85) this.rest();
        break;
      case 'dead': break;
    }
    if (this.state !== 'hurt' && this.state !== 'broken') this.flinch = Math.max(0, this.flinch - dt * 0.2);
    vx += this.push[0]; vz += this.push[1];
    const f = Math.exp(-7 * dt);
    this.push = [this.push[0] * f, this.push[1] * f];
    this.move(vx * dt, vz * dt, dt);
    return out;
  }
  private move(dx: number, dz: number, dt: number): void {
    const y = this.pos[1], [x, z] = this.land.walk(this.pos[0], this.pos[2], dx, dz, 0.42, y, 0.26);
    this.speed = Math.hypot(x - this.pos[0], z - this.pos[2]) / dt;
    this.pos = [x, this.land.height(x, z, y + 0.6), z];
    // 身體順著坡度前後傾
    const [fx, fz] = this.forward, a = this.land.height(x + fx * 0.5, z + fz * 0.5, this.pos[1] + 0.6), b = this.land.height(x - fx * 0.5, z - fz * 0.5, this.pos[1] + 0.6);
    this.slope += (clamp(a - b, -0.9, 0.9) - this.slope) * Math.min(1, dt * 8);
  }
  /** 沒有戰鬥時走向一個地方。回傳剩下的距離。 */
  stroll(dt: number, x: number, z: number, pace: number): number {
    this.t += dt; const dx = x - this.pos[0], dz = z - this.pos[2], d = Math.hypot(dx, dz);
    if (d > 0.1) this.yaw += clamp(turn(this.yaw, Math.atan2(dx, dz)), -3.4 * dt, 3.4 * dt);
    const [fx, fz] = this.forward, v = Math.min(pace, d * 2); this.move(fx * v * dt, fz * v * dt, dt);
    return d;
  }
  /** 原地轉向某處。 */
  look(dt: number, x: number, z: number): void { this.t += dt; this.speed = 0; this.yaw += clamp(turn(this.yaw, Math.atan2(x - this.pos[0], z - this.pos[2])), -3 * dt, 3 * dt); }

  private rest(): void { this.to('circle'); this.wait = this.rng.range(0.45, 1.35); }

  /** heavy：連擊的第三下，一定打退。 */
  hurt(damage: number, heavy = false): 'dead' | 'hurt' | 'held' {
    this.hp -= damage;
    if (this.hp <= 0) { this.hp = 0; this.to('dead'); return 'dead'; }
    if (this.state === 'broken') return 'held';
    if (!this.scared && this.hp < this.max * 0.35) { this.scared = true; this.guard = 1; this.to('retreat'); return 'hurt'; }
    if (this.guard > 0 || this.state === 'leap') return 'held';
    this.flinch = heavy ? 3 : this.flinch + 1;
    this.to('hurt');
    return 'hurt';
  }
}
