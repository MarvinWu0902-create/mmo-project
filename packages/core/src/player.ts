import type { Feel, QuirkId } from './daily/types.ts';
import { FIELD, type Terrain } from './field.ts';
import { ARTS, BLOCK, CHARGE, DOWN, GUARD, mixPose, PLAIN, READY, RUN, SKILLS, SPENT, SWINGS, swingPose, weary, wield, type Dash, type Dir, type Move, type Pose, type SkillId } from './moves.ts';
import { slog } from './roam.ts';
import { clamp, type V3 } from './vec.ts';

export interface Input {
  /** 左右與前後，-1 到 1。 */
  x: number; z: number;
  yaw: number; pitch: number;
  sprint: boolean; crouch: boolean; block: boolean;
  jump: boolean; dodge: boolean;
  attack: Dir | null;
  charge: SkillId | null;
  /** 揮劍時滑鼠順著劍路推動的程度，0 到 1。 */
  follow: number;
  /** 換手鍵按著：換手、接手，或扶起腳邊的同伴。 */
  hand?: boolean;
}
export const IDLE: Input = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, block: false, jump: false, dodge: false, attack: null, charge: null, follow: 0 };

export type Act = 'none' | 'swing' | 'skill' | 'dodge' | 'stagger' | 'dead';
export const EYE = 1.56;
const DODGE = { time: 0.3, dist: 3, safe: 0.25, cost: 24 };
/** 閃避按早了多久以內，仍會在能動的第一瞬間做出來。 */
export const BUFFER = 0.3;

export class Player {
  constructor(private readonly land: Terrain = FIELD) {}
  pos: V3 = [0, 0, 6];
  vel: V3 = [0, 0, 0];
  yaw = 0; pitch = 0;
  hp = 100; stamina = 100;
  act: Act = 'none'; t = 0;
  move: Move | null = null;
  skill: SkillId | null = null;
  pose: Pose = GUARD;
  from: Pose = GUARD;
  charging: SkillId | null = null;
  charged = 0;
  blocking = false;
  blockAt = 99; lastPress = 99;
  crouched = 0;
  ground = true;
  cooldown: Record<SkillId, number> = { dawn: 0, gale: 0, chase: 0, trefoil: 0, bough: 0, stoop: 0 };
  /** 學會了哪幾招；null 是全部。沒學會的蓄不起來。 */
  known: ReadonlySet<SkillId> | null = null;
  /** 手上這把劍（連同身上裝備）的手感與特性。 */
  feel: Required<Feel> = PLAIN; quirks: ReadonlySet<QuirkId> = new Set();
  /** 劍技出到第幾段，從 0 起。 */
  stage = 0;
  /** 這一招途中騙到一次出手。 */
  lured = false;
  /** 這一劍之前停了多久沒揮；上次有動作是多久以前（同伴跟著你的節奏打）。 */
  still = 0; quiet = 99;
  hits = new Set<number>();
  bonus = 0;
  dir: Dir | null = null;
  /** 剛閃過攻擊，下一擊加重的剩餘時間。 */
  counter = 0;
  /** 喘不過氣：體力用到見底，要回一些才恢復。 */
  spent = false;
  /** 劍練到第三階：彈反或閃過的瞬間劍會自己亮起來，這段時間放劍技不用蓄、也不用等。 */
  flow = false; lit = 0;
  private chain = 0;
  private chainAt = 9;
  rest = 0;
  /** 最近一次落地有多快。 */
  fell = 0;
  private slant = 1;
  /** 預輸入：早一點按也算數。next 為下一劍，early 為閃避還會等多久。 */
  private next: Dir | null = null;
  /** 上一次閃避是多久以前。 */
  dodged = 9;
  private early = 0; private way: [number, number] = [0, -1];
  private dash: [number, number] = [0, 0];
  private shake = 0;

  get eye(): V3 { return [this.pos[0], this.pos[1] + EYE - this.crouched * 0.5, this.pos[2]]; }
  get safe(): boolean { return (this.act === 'dodge' && this.t < DODGE.safe) || this.grace > 0 || (this.act === 'skill' && this.stage === 0 && this.t < (SKILLS[this.skill!].safe ?? 0)); }
  /** 整個人貼著地：撲過來的會從頭上過去，咬下來的正好咬到臉。 */
  get under(): boolean { return !!this.move?.low && this.t < this.move.windup + this.move.active + 0.12; }
  /** 正帶著身體衝的那一段。 */
  get rush(): Dash | null { const m = this.move; if (!m?.dash) return null; for (const d of m.dash) { const a = this.t - d.at - (d.on === 'active' ? m.windup : 0); if (a >= 0 && a < d.time) return d; } return null; }
  /** 這一段已經衝了多遠。 */
  ran = 0;
  /** 劍技全部揮完、動不了的時候，過了幾秒；不在硬直裡就是 -1。 */
  get open(): number { const m = this.move; return this.act === 'skill' && m && m.cancel >= 1 && this.stance === 'recover' ? this.t - m.windup - m.active : -1; }
  /** 換上一把劍。規則只認手感與特性，不認是哪一把。 */
  arm(feel: Required<Feel>, quirks: readonly QuirkId[] = []): void { this.feel = Object.entries(PLAIN).every(([k, v]) => feel[k as keyof Feel] === v) ? PLAIN : feel; this.quirks = new Set(quirks); }
  /** 衝到人面前了：不用把路跑完，直接出手。 */
  arrive(): void { const m = this.move; if (m && this.stance === 'windup') this.t = Math.max(this.t, m.windup - 0.02); }
  /** 有人補上來：硬直就此結束。 */
  relief(): void { this.end(); this.grace = 0.3; this.spent = false; this.stamina = Math.min(100, this.stamina + 18); }
  private grace = 0; private on = false; private was: Dash | null = null; private line: [number, number] = [0, -1];
  /** 剛按下格擋的一小段時間。連續亂按不會成立。 */
  parrying(window: number): boolean { return this.blocking && this.blockAt <= window && this.lastPress > 0.32; }
  /** 上撩的劍正在往上走。 */
  get rising(): boolean { const m = this.move; return !!m && ((this.act === 'swing' && this.dir === 'up' && !this.spent) || (this.skill === 'chase' && this.ran > 1.2)) && !this.hits.size && this.t > m.windup - 0.05 && this.t < m.windup + m.active; }
  get stance(): 'windup' | 'active' | 'recover' | null {
    if (!this.move) return null;
    return this.t < this.move.windup ? 'windup' : this.t < this.move.windup + this.move.active ? 'active' : 'recover';
  }

  /** 命中一次；連續命中的第三下回傳 true。 */
  landed(): boolean {
    this.chain = this.chainAt < 1.1 ? this.chain + 1 : 1;
    this.chainAt = 0;
    if (this.chain < 3) return false;
    this.chain = 0;
    return true;
  }

  spend(n: number): void { this.stamina = Math.max(0, this.stamina - n); this.rest = 0; }
  /** 讀對了一招。 */
  read(): void { if (this.flow) this.lit = 1.6; }

  stagger(time: number): void {
    this.end();
    this.act = 'stagger';
    this.shake = time;
    this.blocking = false;
  }

  /** 收著劍的時候：只有時間在走。 */
  idle(dt: number): void { for (const k of ARTS) this.cooldown[k] = Math.max(0, this.cooldown[k] - dt); this.counter = this.lit = 0; this.rest += dt; if (this.stamina >= SPENT.back) this.spent = false; }

  end(): void {
    this.act = 'none'; this.t = 0; this.move = null; this.skill = null; this.next = null; this.charging = null; this.charged = 0;
  }

  /** 接下去的那一段。每一段都可以朝不同方向。 */
  private onward(say: (e: string, data?: object) => void): void { const k = this.skill!, m = wield(SKILLS[k].more[this.stage]!, this.feel), n = this.stage + 1; this.from = this.pose; this.move = m; this.t = 0; this.stage = n; this.on = false; this.ran = 0; this.was = null; this.bonus = 0; this.hits.clear(); this.spend(m.stamina); say('skill', { skill: k, stage: n }); }
  /** 剛砍中一劍，下一劍出得快一點（彈手的劍）。 */
  quick = 0;
  private begin(m: Move, skill: SkillId | null, dir: Dir | null = null): void {
    this.dir = dir;
    this.from = this.pose;
    this.act = skill ? 'skill' : 'swing';
    this.skill = skill;
    m = wield(m, this.feel); if (this.quick > 0 && !skill) m = { ...m, windup: m.windup * 0.72 }; this.quick = 0;
    this.move = this.spent && !skill ? weary(m) : m;
    this.t = 0; this.stage = 0; this.on = false; this.lured = false; this.ran = 0; this.was = null; this.still = this.quiet; this.quiet = 0;
    this.next = null;
    this.bonus = 0;
    this.hits.clear();
    this.blocking = false;
    this.spend(m.stamina);
    if (skill) this.cooldown[skill] = m.cooldown;
  }

  step(dt: number, i: Input, say: (e: string, data?: object) => void): void {
    this.yaw = i.yaw; this.pitch = i.pitch;
    this.t += dt; this.dodged += dt; this.blockAt += dt; this.lastPress += dt; this.rest += dt; this.chainAt += dt; this.counter = Math.max(0, this.counter - dt); this.lit = Math.max(0, this.lit - dt); this.quiet += dt; this.grace = Math.max(0, this.grace - dt); this.quick = Math.max(0, this.quick - dt);
    for (const k of ARTS) this.cooldown[k] = Math.max(0, this.cooldown[k] - dt);
    if (this.act === 'dead') { this.pose = mixPose(this.pose, DOWN, Math.min(1, dt * 4)); this.fall(dt); return; }

    const m = this.move;
    const phase = this.stance;
    const late = m !== null && phase === 'recover' && (this.t - m.windup - m.active) / m.recover >= m.cancel;
    // 有效的那一瞬以外，揮劍隨時可以改成閃避或格擋；劍技不行
    const free = this.act === 'none' || (this.act === 'swing' && phase !== 'active') || (this.act === 'skill' && late && m.cancel < 1);
    // 有後續的劍技：再按一次（攻擊或同一招）才接下一段，不按就收
    if (this.act === 'skill' && m && SKILLS[this.skill!].more[this.stage]) { if (this.t > 0.06 && (i.attack || i.charge === this.skill)) this.on = true; if (this.on && late && !i.block && !i.dodge && this.stamina > 4) { this.onward(say); i = { ...i, attack: null, charge: null }; } else if (i.attack) i = { ...i, attack: null }; }

    // 閃避
    this.early = Math.max(0, this.early - dt);
    if (i.dodge) { this.early = BUFFER; const s = Math.hypot(i.x, i.z); this.way = s > 0.2 ? [i.x / s, i.z / s] : [0, -1]; }
    if (this.early > 0 && free && this.stamina >= DODGE.cost * 0.6 && this.ground) {
      this.quiet = 0;
      this.end(); this.early = 0;
      const [fx, fz] = [-Math.sin(i.yaw), -Math.cos(i.yaw)], [x, z] = this.way;
      this.dash = [fx * z - fz * x, fz * z + fx * x];
      this.act = 'dodge'; this.dodged = 0;
      this.blocking = false;
      this.spend(this.quirks.has('light-step') ? DODGE.cost * 0.78 : DODGE.cost);
      say('dodge');
    }

    // 格擋
    if (i.block && free && this.act !== 'dodge' && !i.charge) {
      if (!this.blocking) {
        if (this.act !== 'none') this.end();
        this.blocking = true; this.quiet = 0;
        this.lastPress = this.blockAt;
        this.blockAt = 0;
      }
    } else if (this.blocking) this.blocking = false;

    // 劍技：維持起手式，放開後發動
    if (i.charge && this.act === 'none' && !this.blocking && (this.cooldown[i.charge] <= 0 || this.lit > 0 || this.charging === i.charge) && (!this.known || this.known.has(i.charge)) && this.stamina > SKILLS[i.charge].stance.breath && (this.ground || !SKILLS[i.charge].stance.ground)) {
      if (this.charging !== i.charge) { this.charging = i.charge; this.charged = this.lit > 0 ? CHARGE - 1e-6 : this.quirks.has('glow') ? 0.07 : 0; this.from = this.pose; }
      const before = this.charged;
      this.charged += dt;
      if (before < CHARGE && this.charged >= CHARGE) say('ready', { skill: i.charge });
    } else if (this.charging) {
      const k = this.charging;
      const full = this.charged >= CHARGE;
      this.charging = null; this.charged = 0;
      if (full && !i.charge && this.act === 'none' && !this.blocking) { this.lit = 0; this.begin(SKILLS[k], k); say('skill', { skill: k, stage: 0 }); }
    }

    // 普通攻擊，收招後段可預先輸入
    if (i.attack && !this.charging) {
      if ((this.act === 'none' || late) && this.stamina > 4) { this.begin(SWINGS[i.attack], null, i.attack); say('swing', { dir: i.attack }); }
      else if (this.act === 'swing' || this.act === 'dodge') this.next = i.attack;
    }
    if (this.next && !this.blocking && ((late && this.act === 'swing') || this.act === 'none') && this.stamina > 4) { const d = this.next; this.begin(SWINGS[d], null, d); say('swing', { dir: d }); }

    if (this.move) {
      if (this.stance === 'active') this.bonus = Math.max(this.bonus, clamp(i.follow, 0, 1));
      if (this.t >= this.move.windup + this.move.active + this.move.recover) this.end();
    }
    if (this.act === 'dodge' && this.t >= DODGE.time) { const d = this.next; this.end(); this.next = d; }
    if (this.act === 'stagger' && this.t >= this.shake) this.end();

    this.travel(dt, i, say);
    if (this.stamina <= 0 && !this.spent) { this.spent = true; say('spent'); } else if (this.spent && this.stamina >= SPENT.back) { this.spent = false; say('breath'); }
    if (this.rest > 0.55 && !this.blocking) this.stamina = Math.min(100, this.stamina + (this.quirks.has('long-breath') ? 41 : 34) * this.ease * dt);
    else if (this.blocking && this.rest > 0.9) this.stamina = Math.min(100, this.stamina + 9 * dt);
    this.aim(dt, i);
  }

  /** 身邊有沉得住氣的人，喘得比較順。 */
  ease = 1;
  private travel(dt: number, i: Input, say: (e: string, data?: object) => void): void {
    this.crouched = clamp(this.crouched + (this.under && this.ground ? 12 : i.crouch && this.ground ? 7 : -7) * dt, 0, 1);
    const s = Math.min(1, Math.hypot(i.x, i.z));
    const sprint = i.sprint && i.z > 0.3 && this.act === 'none' && !this.blocking && !this.charging && this.stamina > 1 && !this.spent && this.crouched < 0.2;
    if (sprint && s > 0.2) this.spend(9 * dt);
    // 握著劍比空手略快一點站位，但跑不過空手；後退一定比前進慢
    const back = i.z < -0.2 ? 0.7 : Math.abs(i.x) > Math.abs(i.z) ? 0.9 : 1;
    let speed = sprint ? 6 : 3.4 * back;
    if (this.blocking || this.charging) speed = 2.3 * back;
    if (this.act === 'swing') speed = 3 * back;
    if (this.act === 'skill' || this.act === 'stagger') speed = 0.7;
    speed *= 1 - this.crouched * 0.45;
    const [fx, fz] = [-Math.sin(i.yaw), -Math.cos(i.yaw)];
    let tx = fx * i.z - fz * i.x, tz = fz * i.z + fx * i.x;
    const way = Math.hypot(tx, tz); this.slant += ((this.ground && way > 0.1 && this.land.grade ? slog(this.land.grade(this.pos[0], this.pos[2], tx / way, tz / way, this.pos[1])) : 1) - this.slant) * Math.min(1, 7 * dt); speed *= this.slant; tx *= speed; tz *= speed;
    // 出招時順著視線踏進一小步
    if (this.move && !this.move.dash && this.stance === 'active') { const k = this.act === 'skill' ? 2.8 : 0.9; tx += fx * k; tz += fz * k; }
    if (this.act === 'dodge') {
      const u = this.t / DODGE.time;
      const k = (DODGE.dist / DODGE.time) * 1.5 * (1 - u * u);
      tx = this.dash[0] * k; tz = this.dash[1] * k;
      this.vel[0] = tx; this.vel[2] = tz;
    }
    const d = this.rush;
    if (d) { if (d !== this.was) this.line = [fx, fz]; const u = (this.t - d.at - (d.on === 'active' ? this.move!.windup : 0)) / d.time, v = (d.dist / d.time) * 1.5 * (1 - u * u); tx = this.line[0] * v; tz = this.line[1] * v; this.vel[0] = tx; this.vel[2] = tz; }
    else if (this.was) { this.vel[0] *= 0.25; this.vel[2] *= 0.25; }
    this.was = d;
    const grip = !this.ground ? 3 : this.move ? 8 : 14;   // 出招時加減速更柔和
    this.vel[0] += (tx - this.vel[0]) * Math.min(1, grip * dt);
    this.vel[2] += (tz - this.vel[2]) * Math.min(1, grip * dt);
    if (i.jump && this.ground && (this.act === 'none' || this.act === 'swing') && this.stamina > 5) { this.vel[1] = 5.2; this.ground = false; this.spend(7); say('jump'); }
    const [x, z] = this.land.walk(this.pos[0], this.pos[2], this.vel[0] * dt, this.vel[2] * dt, 0.34, this.pos[1]);
    if (d) this.ran += Math.hypot(x - this.pos[0], z - this.pos[2]);
    this.pos[0] = x; this.pos[2] = z;
    const drop = -this.vel[1]; if (this.fall(dt)) { this.fell = drop; say('land'); }
  }

  private fall(dt: number): boolean {
    const h = this.land.height(this.pos[0], this.pos[2], this.pos[1]);
    if (this.rush?.hover) { if (this.pos[1] <= h) { this.pos[1] = h; this.ground = true; } else this.ground = false; this.vel[1] = 0; return false; }
    if (this.ground) {
      // 下坡與下樓梯時貼著地面，落差大才算離地
      if (this.pos[1] - h > 0.3) { this.ground = false; this.vel[1] = 0; } else this.pos[1] = h;
      return false;
    }
    this.vel[1] -= 17 * dt;
    this.pos[1] += this.vel[1] * dt;
    if (this.pos[1] <= h) { this.pos[1] = h; this.vel[1] = 0; this.ground = true; return true; }
    return false;
  }

  private aim(dt: number, i: Input): void {
    if (this.move) { this.pose = swingPose(this.move, this.t, this.from); return; }
    let goal = GUARD, rate = 11;
    if (this.charging) { goal = READY[this.charging]; rate = 15; }
    else if (this.blocking) { goal = BLOCK; rate = 26; }
    else if (this.act === 'dodge' || (i.sprint && i.z > 0.3 && Math.hypot(this.vel[0], this.vel[2]) > 5)) goal = RUN;
    this.pose = mixPose(this.pose, goal, 1 - Math.exp(-rate * dt));
  }
}
