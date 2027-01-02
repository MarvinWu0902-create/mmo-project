import { FIELD, height, RADIUS, walk, type Terrain } from './field.ts';
import { BLADE, PARRY, ruin, type Dir, type Pose, type SkillId } from './moves.ts';
import { Player, type Input } from './player.ts';
import { Rng } from './rng.ts';
import { add, clamp, mul, segments, view, type V3 } from './vec.ts';
import type { Blow, Warden } from './warden.ts';
import { BITE, LEAP, Wolf } from './wolf.ts';

export type Stuff = 'fur' | 'shell' | 'wood' | 'stone' | 'metal';
export interface GameEvent {
  type: 'swing' | 'ready' | 'skill' | 'dodge' | 'jump' | 'land' | 'hit' | 'parry' | 'block' | 'hurt' | 'dead' | 'kill' | 'warn' | 'warn-bite' | 'leap' | 'wolf-land' | 'feint' | 'wave' | 'clear' | 'evade' | 'boss' | 'spent' | 'breath';
  id?: number; at?: V3; damage?: number; stuff?: Stuff; head?: boolean; dir?: Dir; heavy?: boolean; counter?: boolean; /** 上撩挑斷了牠的攻擊。 */ lift?: boolean; /** 砍在樹皮上，沒什麼用。 */ dull?: boolean; skill?: SkillId; wave?: number; broken?: boolean; from?: V3; /** 首領的動靜。 */ word?: string;
}
/** 練習用的樁，各代表一種材質。 */
export interface Post { id: number; pos: V3; stuff: Stuff; wobble: number }
export type Mode = 'practice' | 'hunt' | 'wild';

/** 玩家中心到狼身體表面的最小水平距離。 */
export const GAP = 0.72;

/** 一波有幾隻狼。最多三隻，再往上只提高耐力。 */
export const wolvesIn = (wave: number): number => Math.min(3, 1 + Math.floor((wave - 1) / 2));

export class Arena {
  readonly player: Player;
  wolves: Wolf[] = [];
  /** 沒有在打你、但劍碰得到的狼：正在退走的，或還沒發現你的。 */
  quarry: Wolf[] = [];
  posts: Post[] = [];
  /** 斷冠上的數輪者；不在場時為 null。 */
  boss: Warden | null = null;
  wave = 0;
  time = 0;
  score = { kills: 0, parries: 0, hits: 0, taken: 0, evades: 0 };
  /** 手機的彈反時間稍長，補償觸控延遲。 */
  parryWindow = PARRY;
  /** 劍的熟練帶來的加成：傷害倍率。第三階見 Player.flow。 */
  might = 1;
  private pause = 1.2;
  private lastAttack = -9;
  private nextId = 1;
  private events: GameEvent[] = [];
  private blade: [V3, V3] | null = null;
  private readonly rng: Rng;

  constructor(readonly mode: Mode, seed = 1, land: Terrain = FIELD) {
    this.player = new Player(land);
    this.rng = new Rng(seed);
    if (mode === 'practice') {
      const kinds: Stuff[] = ['wood', 'fur', 'shell', 'stone', 'metal'];
      this.posts = kinds.map((stuff, i) => {
        const a = ((i - 2) * 30 * Math.PI) / 180;
        const x = Math.sin(a) * 4.6, z = 6 - Math.cos(a) * 4.6;
        return { id: this.nextId++, pos: [x, height(x, z), z], stuff, wobble: 0 };
      });
    }
  }

  get over(): boolean { return this.player.act === 'dead'; }

  /** 劍身在世界中的兩端。 */
  edge(pose: Pose = this.player.pose): [V3, V3] {
    const p = this.player;
    const grip = add(p.eye, view(pose.grip, p.yaw, p.pitch)), dir = view(pose.dir, p.yaw, p.pitch);
    return [add(grip, mul(dir, BLADE.base)), add(grip, mul(dir, BLADE.tip + BLADE.reach + (p.skill === 'gale' ? 0.5 : 0)))];
  }

  step(dt: number, input: Input): GameEvent[] {
    this.events = [];
    this.time += dt;
    const p = this.player;
    p.step(dt, input, (type, data) => this.events.push({ type: type as GameEvent['type'], at: [...p.pos], ...data }));
    for (const q of this.posts) part(p.pos, q.pos, 0.95, 1);
    this.cut();
    this.beasts(dt); if (this.boss) this.giant(this.boss, dt);
    for (const q of this.posts) q.wobble = Math.max(0, q.wobble - dt * 2.2);
    if (this.mode === 'hunt' && !this.over) this.waves(dt);
    return this.events;
  }
  /** 歸根之後重新站起來。 */
  revive(hp: number): void { const p = this.player; p.end(); p.hp = hp; p.stamina = 100; p.spent = false; p.blocking = false; this.wolves = []; this.blade = null; }

  private cut(): void {
    const p = this.player, m = p.move;
    const now = this.edge();
    const last = this.blade ?? now;
    this.blade = now;
    if (!m || p.stance !== 'active') return;
    // 把這一步掃過的區域切成數段檢查，快劍也不會穿過去
    const steps = 5;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const mid = (i: 0 | 1): V3 => [0, 1, 2].map((a) => last[i][a]! + (now[i][a]! - last[i][a]!) * t) as V3;
      const a = mid(0), b = mid(1);
      for (const w of this.quarry.length ? [...this.wolves, ...this.quarry] : this.wolves) {
        if (!w.alive || p.hits.has(w.id) || p.hits.size >= m.targets) continue;
        const s = w.body();
        const head = segments(a, b, s.head, s.head), body = segments(a, b, s.a, s.b);
        const top = head.d < 0.27;
        if (!top && body.d > 0.37) continue;
        p.hits.add(w.id);
        const broken = w.state === 'broken';
        // 沒發現你的狼，第一劍一定重
        const heavy = p.landed(), counter = p.counter > 0 || w.unaware;
        p.counter = 0;
        const damage = Math.round(m.damage * this.might * (1 + 0.15 * p.bonus) * (top ? 1.3 : 1) * (broken ? ruin(p.skill, p.dir) : p.dir === 'down' && w.state === 'land' ? 1.3 : 1) * (heavy || counter ? 1.5 : 1));
        // 上撩：在牠咬下來或騰空的那一瞬間由下往上，可以把牠挑翻
        const lift = p.dir === 'up' && !p.spent && !broken && (w.state === 'leap' || (w.state === 'bite' && w.t > w.tell - 0.2 && !w.struck));
        const fx = w.pos[0] - p.pos[0], fz = w.pos[2] - p.pos[2], d = Math.hypot(fx, fz) || 1;
        w.shove(fx / d, fz / d, m.push * (heavy || counter ? 4 : 1.1));
        const r = w.hurt(damage, heavy || counter || lift || !!p.skill);
        if (r !== 'dead' && lift) { w.air = 0; w.reel(1.1); p.read(); } else if (r !== 'dead' && p.skill === 'gale' && !broken) w.reel(0.85);
        this.score.hits++;
        this.events.push({ type: 'hit', id: w.id, at: top ? head.at : body.at, damage, stuff: 'fur', head: top, broken, heavy, counter, ...(lift ? { lift } : {}), ...(p.dir ? { dir: p.dir } : {}), ...(p.skill ? { skill: p.skill } : {}) });
        if (r === 'dead') { this.score.kills++; this.events.push({ type: 'kill', id: w.id, at: [...w.pos] }); }
      }
      const g = this.boss;
      if (g?.fighting && !p.hits.has(g.id)) {
        let best = { d: 9, at: a }, top = false; for (const l of g.limbs()) { const h = segments(a, b, l.a, l.b), d = h.d - l.r; if (d < 0.16 && (l.part === 'head' ? d < 0.16 : d < best.d) && !(top && l.part !== 'head')) { best = { d, at: h.at }; top = l.part === 'head'; } }
        if (best.d < 0.16) {
          p.hits.add(g.id); const broken = g.state === 'broken', heavy = p.landed(), counter = p.counter > 0; p.counter = 0;
          // 站著的時候樹皮很厚；手陷在地裡或趴下來才砍得進去
          const dull = !top && !broken && g.state !== 'stuck' && g.state !== 'hurt', damage = Math.max(1, Math.round(m.damage * this.might * (1 + 0.15 * p.bonus) * (top ? 1.45 : 1) * (broken ? ruin(p.skill, p.dir) : dull ? 0.4 : 1) * (heavy || counter ? 1.5 : 1))), was = g.phase, r = g.hurt(damage, (heavy || counter) && !dull); this.score.hits++;
          // 他身上的琥珀裂開時，會有一點流到你這裡
          if (r !== 'dead' && g.phase !== was) { p.hp = Math.min(100, p.hp + 30); this.events.push({ type: 'boss', word: 'crack', id: g.id, at: best.at }); }
          this.events.push({ type: 'hit', id: g.id, at: best.at, damage, stuff: top ? 'shell' : 'wood', ...(dull ? { dull } : {}), head: top, broken, heavy, counter, ...(p.dir ? { dir: p.dir } : {}), ...(p.skill ? { skill: p.skill } : {}) }); if (r === 'dead') { this.score.kills++; this.events.push({ type: 'boss', word: 'kneel', id: g.id, at: [...g.pos] }); }
        }
      }
      for (const q of this.posts) {
        if (p.hits.has(q.id) || p.hits.size >= m.targets) continue;
        const hit = segments(a, b, add(q.pos, [0, 0.2, 0]), add(q.pos, [0, 1.7, 0]));
        if (hit.d > 0.27) continue;
        p.hits.add(q.id);
        q.wobble = 1;
        this.score.hits++;
        this.events.push({ type: 'hit', id: q.id, at: hit.at, damage: Math.round(m.damage * (1 + 0.15 * p.bonus)), stuff: q.stuff, ...(p.skill ? { skill: p.skill } : {}) });
      }
    }
  }

  private beasts(dt: number): void {
    const p = this.player;
    const foe = { pos: p.pos, vel: p.vel, facing: [-Math.sin(p.yaw), -Math.cos(p.yaw)] as [number, number] };
    // 離你視線最近的那一隻正面牽制，其他的繞後
    { let front: Wolf | null = null, best = -2; for (const w of this.wolves) { if (!w.alive) continue; const x = w.pos[0] - p.pos[0], z = w.pos[2] - p.pos[2], k = (x * foe.facing[0] + z * foe.facing[1]) / (Math.hypot(x, z) || 1); if (k > best) { best = k; front = w; } } for (const w of this.wolves) w.flank = w !== front; }
    const pace = 0.85 + Math.min(0.5, this.wave * 0.06);
    let busy = this.wolves.filter((w) => w.attacking).length;
    for (const w of this.wolves) {
      if (!w.alive) { w.t += dt; continue; }
      const before = w.attacking, struck = w.struck;
      // 第五波起，第二隻狼可以接著出手，但兩次預告一定錯開
      const room = busy < 1 || (this.wave >= 5 && busy < 2 && this.time - this.lastAttack > 1);
      const e = w.step(dt, foe, room && !this.over, pace);
      if (!before && w.attacking) { busy++; this.lastAttack = this.time; }
      if (e) this.events.push({ type: (e === 'land' ? 'wolf-land' : e) as GameEvent['type'], id: w.id, at: [...w.pos] });
      // 剛好閃開、牠撲了個空，也算讀對
      if (!struck && p.dodged < 0.7 && !this.over) { if (e === 'land') this.dodge(w, [...w.pos]); else if (w.state === 'bite' && !w.struck && w.t >= w.tell + BITE.active) { w.struck = true; this.dodge(w, [...w.body().head]); } }
      this.strike(w);
    }
    // 狼與狼、狼與玩家不重疊
    for (let i = 0; i < this.wolves.length; i++) {
      const a = this.wolves[i]!;
      if (!a.alive) continue;
      for (let j = i + 1; j < this.wolves.length; j++) {
        const b = this.wolves[j]!;
        if (b.alive) part(a.pos, b.pos, 1.4, 0.5);
      }
      this.apart(a);
    }
    for (const w of this.wolves) if (w.alive) this.apart(w);
    this.wolves = this.wolves.filter((w) => w.alive || w.t < 4);
  }

  /** 玩家沒有拔劍時，首領與狼照樣做他們的事。 */
  lurk(dt: number): GameEvent[] { this.events = []; this.time += dt; this.player.idle(dt); this.beasts(dt); if (this.boss) this.giant(this.boss, dt); return this.events; }
  /** 數輪者走一步，並結算打到玩家的部分。 */
  private giant(g: Warden, dt: number): void {
    const p = this.player, blows: Blow[] = [];
    for (const word of g.step(dt, { pos: p.pos, ground: p.ground, crouched: p.crouched, alive: !this.over }, blows)) { this.events.push({ type: 'boss', word, id: g.id, at: word === 'slam' ? g.hand(g.arm) : [...g.pos] }); if (word === 'under' || word === 'over') { p.counter = 1.3; p.read(); this.score.evades++; this.events.push({ type: 'evade', id: g.id, at: g.hand(g.arm) }); } }
    for (const b of blows) this.deal(g, b);
    if (g.fighting || g.state === 'kneel') this.crowd(g, dt);
  }
  /** 他的身體佔著的地方，人和鏡頭都不會進去。滾過來時把人往旁邊擠開，不會從人身上輾過去。 */
  private crowd(g: Warden, dt: number): void {
    const p = this.player.pos, [fx, fz] = g.forward, roll = g.state === 'roll' && g.speed > 0;
    for (const l of g.limbs()) {
      if (l.part === 'hand') continue;
      const ux = l.b[0] - l.a[0], uz = l.b[2] - l.a[2], q = ux * ux + uz * uz, k = q > 1e-4 ? clamp(((p[0] - l.a[0]) * ux + (p[2] - l.a[2]) * uz) / q, 0, 1) : 0, x = l.a[0] + ux * k, z = l.a[2] + uz * k, y = l.a[1] + (l.b[1] - l.a[1]) * k;
      const min = l.r + (roll ? 0.85 : 0.5); let dx = p[0] - x, dz = p[2] - z, d = Math.hypot(dx, dz); if (d >= min || p[1] > y + l.r + 0.6 || p[1] + 1.8 < y - l.r) continue;
      if (roll) { const s = dx * fz - dz * fx >= 0 ? 1 : -1; p[0] += fz * s * 9 * dt; p[2] -= fx * s * 9 * dt; dx = p[0] - x; dz = p[2] - z; d = Math.hypot(dx, dz); if (d >= min) continue; }
      if (d < 1e-4) { dx = fx; dz = fz; d = 1; } p[0] += (dx / d) * (min - d); p[2] += (dz / d) * (min - d);
    }
  }
  private deal(g: Warden, b: Blow): void {
    if (this.over) return; const p = this.player, at: V3 = [b.from[0], Math.min(b.from[1], p.pos[1] + 1.3), b.from[2]], dx = b.from[0] - p.pos[0], dz = b.from[2] - p.pos[2], d = Math.hypot(dx, dz) || 1;
    if (p.safe) { this.score.evades++; p.counter = 1.3; p.read(); this.events.push({ type: 'evade', id: g.id, at }); return; }
    const sx = g.pos[0] - p.pos[0], sz = g.pos[2] - p.pos[2], sd = Math.hypot(sx, sz) || 1, facing = Math.max((-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d, (-Math.sin(p.yaw) * sx - Math.cos(p.yaw) * sz) / sd) > 0.3, back = b.kind === 'wave' ? 3 : b.kind === 'roll' ? 9 : 6;
    if (b.parry && facing && p.parrying(this.parryWindow)) { g.shock(); p.read(); p.stamina = Math.min(100, p.stamina + 24); this.score.parries++; this.events.push({ type: 'parry', id: g.id, at }); return; }
    if (b.kind === 'roll') { const [fx, fz] = g.forward, s = -dx * fz + dz * fx >= 0 ? 1 : -1; p.vel[0] = (fx * 0.4 + fz * s) * back; p.vel[2] = (fz * 0.4 - fx * s) * back; } else if (b.kind !== 'burst') { p.vel[0] -= (dx / d) * back; p.vel[2] -= (dz / d) * back; }
    if (facing && p.blocking && p.stamina > 0) { p.spend(b.damage * (b.solid ? 1.3 : 1.7)); this.lose(b.damage * (b.solid ? 0.25 : 0.5)); this.events.push({ type: 'block', id: g.id, at, damage: b.damage }); if (p.stamina <= 0 && !this.over) p.stagger(0.8); return; }
    this.score.taken++; this.events.push({ type: 'hurt', id: g.id, at, damage: b.damage, from: [...b.from] }); if (p.act !== 'skill') p.stagger(b.kind === 'wave' ? 0.18 : 0.34); this.lose(b.damage);
  }

  /** 狼的身體（含鼻尖）永遠和玩家保持距離，鏡頭不會進到牠的模型裡。 */
  private apart(w: Wolf): void {
    const p = this.player.pos, [fx, fz] = w.forward;
    const dx = p[0] - w.pos[0], dz = p[2] - w.pos[2];
    const k = clamp(dx * fx + dz * fz, -0.75, 1.0);
    const ox = dx - fx * k, oz = dz - fz * k, d = Math.hypot(ox, oz);
    if (d >= GAP) return;
    const [nx, nz] = d > 1e-4 ? [ox / d, oz / d] : [fx, fz];
    w.pos[0] -= nx * (GAP - d); w.pos[2] -= nz * (GAP - d);
  }

  private dodge(w: Wolf, at: V3): void { const p = this.player; this.score.evades++; p.counter = 1.3; p.read(); if (w.state === 'bite') w.reel(1.25); else w.slip = 0.6; this.events.push({ type: 'evade', id: w.id, at }); }
  private strike(w: Wolf): void {
    if (w.struck || this.over) return;
    const p = this.player;
    const s = w.body();
    let damage = 0;
    if (w.state === 'leap' && w.t > 0.2) {
      const near = segments(s.a, s.head, add(p.pos, [0, 0.5, 0]), add(p.pos, [0, 1.5, 0]));
      if (near.d < 0.86) damage = LEAP.damage;
    } else if (w.state === 'bite' && w.t >= w.tell && w.t < w.tell + BITE.active) {
      const near = segments(s.head, add(s.head, [w.forward[0] * 0.35, 0, w.forward[1] * 0.35]), add(p.pos, [0, 0.4, 0]), add(p.pos, [0, 1.5, 0]));
      if (near.d < 0.58) damage = BITE.damage;
    }
    if (!damage) return;
    w.struck = true;
    const at: V3 = [...s.head];
    if (p.safe) { this.dodge(w, at); return; }
    const dx = w.pos[0] - p.pos[0], dz = w.pos[2] - p.pos[2], d = Math.hypot(dx, dz) || 1;
    const facing = (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d > 0.35;
    // 劍正由下往上走，剛好把牠挑開
    if (facing && p.rising) { const n = Math.round(p.move!.damage * this.might); p.hits.add(w.id); if (w.hurt(n, true) === 'dead') { this.score.kills++; this.events.push({ type: 'hit', id: w.id, at, damage: n, stuff: 'fur', lift: true, dir: 'up' }, { type: 'kill', id: w.id, at: [...w.pos] }); return; } w.reel(1.1); w.shove(dx / d, dz / d, 3); p.read(); this.score.hits++; this.events.push({ type: 'hit', id: w.id, at, damage: n, stuff: 'fur', lift: true, dir: 'up' }); return; }
    if (facing && p.parrying(this.parryWindow)) {
      w.reel(); p.read();
      w.shove(dx / d, dz / d, 7);
      p.stamina = Math.min(100, p.stamina + 18);
      this.score.parries++;
      this.events.push({ type: 'parry', id: w.id, at });
      return;
    }
    if (facing && p.blocking && p.stamina > 0) {
      p.spend(damage * 1.15);
      if (w.state === 'leap') w.to('land');
      w.shove(dx / d, dz / d, 3.5);
      p.vel[0] -= (dx / d) * 4; p.vel[2] -= (dz / d) * 4;
      this.lose(damage * 0.2);
      this.events.push({ type: 'block', id: w.id, at, damage });
      if (p.stamina <= 0 && !this.over) p.stagger(0.8);
      return;
    }
    this.score.taken++;
    if (w.state === 'leap') w.to('land');
    w.shove(dx / d, dz / d, 2.5);
    p.vel[0] -= (dx / d) * 6; p.vel[2] -= (dz / d) * 6;
    this.events.push({ type: 'hurt', id: w.id, at, damage, from: [...w.pos] });
    if (p.act !== 'skill') p.stagger(0.28);
    this.lose(damage);
  }

  private lose(n: number): void {
    const p = this.player;
    p.hp = Math.max(0, p.hp - n);
    if (p.hp <= 0 && p.act !== 'dead') { p.end(); p.act = 'dead'; p.blocking = false; this.events.push({ type: 'dead' }); }
  }

  private waves(dt: number): void {
    if (this.wolves.some((w) => w.alive)) { this.pause = 3.4; return; }
    if (this.wave > 0 && this.pause === 3.4) {
      this.player.hp = Math.min(100, this.player.hp + 30);
      this.events.push({ type: 'clear', wave: this.wave });
    }
    this.pause -= dt;
    if (this.pause > 0) return;
    this.wave++;
    const n = wolvesIn(this.wave);
    const hp = Math.round(74 * (1 + 0.04 * (this.wave - 1)));
    const p = this.player;
    // 從玩家看得到的方向出現
    for (let i = 0; i < n; i++) {
      const a = p.yaw + Math.PI + (i - (n - 1) / 2) * 0.6 + this.rng.range(-0.15, 0.15);
      const spot = (b: number): [number, number] => walk(0, 0, clamp(p.pos[0] + Math.sin(b) * 12, -RADIUS + 1, RADIUS - 1), clamp(p.pos[2] + Math.cos(b) * 12, -RADIUS + 1, RADIUS - 1), 0.45, 9);
      let [x, z] = spot(a); if (Math.hypot(x - p.pos[0], z - p.pos[2]) < 6) [x, z] = spot(a + Math.PI);   // 人貼著場邊往外看
      this.wolves.push(new Wolf(this.nextId++, x, z, hp, this.rng));
    }
    this.pause = 3.4;
    this.events.push({ type: 'wave', wave: this.wave });
  }
}

/** 把重疊的兩者推開；share 為 a 承擔的比例。 */
function part(a: V3, b: V3, min: number, share: number): void {
  const dx = a[0] - b[0], dz = a[2] - b[2], d = Math.hypot(dx, dz);
  if (d >= min || d < 1e-6) return;
  const k = (min - d) / d;
  a[0] += dx * k * share; a[2] += dz * k * share;
  b[0] -= dx * k * (1 - share); b[2] -= dz * k * (1 - share);
}
