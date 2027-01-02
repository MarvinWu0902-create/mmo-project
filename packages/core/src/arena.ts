import { FIELD, height, RADIUS, walk, type Terrain } from './field.ts';
import { Ally, RELAY, TACTICS, type Scene, type Tactic } from './ally.ts';
import { BLADE, PARRY, ruin, SKILLS, type Dir, type Pose, type SkillId } from './moves.ts';
import { Player, type Input } from './player.ts';
import { Rng } from './rng.ts';
import { add, clamp, mul, segments, view, type V3 } from './vec.ts';
import type { Blow, Warden } from './warden.ts';
import { BITE, LEAP, SCALE, Wolf } from './wolf.ts';
export { Ally, CALL, RELAY, TACTICS, type AllyAct, type Tactic } from './ally.ts';

export type Stuff = 'fur' | 'shell' | 'wood' | 'stone' | 'metal';
export interface GameEvent {
  type: 'swing' | 'ready' | 'skill' | 'dodge' | 'jump' | 'land' | 'hit' | 'parry' | 'block' | 'hurt' | 'dead' | 'kill' | 'warn' | 'warn-bite' | 'leap' | 'wolf-land' | 'feint' | 'wave' | 'clear' | 'evade' | 'boss' | 'spent' | 'breath'
    // 同伴的動靜（by 是誰，word 是做了什麼）與換手（word：open 你收不了招、cover 他補上、trade 你按了換手、call 他喊你、take 你接住、miss 錯過）
    | 'mate' | 'swap';
  /** 是哪一位同伴；沒有就是玩家自己。 */ by?: number; /** 劍技出到第幾段。 */ stage?: number; /** 回枝騙到了。 */ lured?: boolean;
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
  /** 一起打的人。單人時是空的，規則跟以前一個字都不差。 */
  allies: Ally[] = [];
  /** 沒有在打你、但劍碰得到的狼：正在退走的，或還沒發現你的。 */
  quarry: Wolf[] = [];
  posts: Post[] = [];
  /** 斷冠上的數輪者；不在場時為 null。 */
  boss: Warden | null = null;
  wave = 0;
  time = 0;
  score = { kills: 0, parries: 0, hits: 0, taken: 0, evades: 0, relays: 0, missed: 0, downs: 0 };
  /** 手機的彈反時間稍長，補償觸控延遲。 */
  parryWindow = PARRY;
  /** 劍的熟練帶來的加成：傷害倍率。第三階見 Player.flow。 */
  might = 1;
  private pause = 1.2;
  private lastAttack = -9;
  private nextId = 1;
  private events: GameEvent[] = [];
  private blade: [V3, V3] | null = null;
  private readonly rng: Rng; private readonly crew: Rng;

  constructor(readonly mode: Mode, seed = 1, private readonly land: Terrain = FIELD) {
    this.player = new Player(land);
    this.rng = new Rng(seed); this.crew = new Rng(seed * 7919 + 17);
    if (mode === 'practice') {
      const kinds: Stuff[] = ['wood', 'fur', 'shell', 'stone', 'metal'];
      this.posts = kinds.map((stuff, i) => {
        const a = ((i - 2) * 30 * Math.PI) / 180;
        const x = Math.sin(a) * 4.6, z = 6 - Math.cos(a) * 4.6;
        return { id: this.nextId++, pos: [x, height(x, z), z], stuff, wobble: 0 };
      });
    }
  }

  /** 找人一起打。id 是 1 以上的整數，由叫的人保證不重複。 */
  enlist(id: number, name: string, style: Tactic, at: V3 = this.player.pos, land = this.land): Ally { const old = this.allies.find((m) => m.id === id); if (old) return old; const a = id * 2.1, m = new Ally(id, name, style, [at[0] + Math.cos(a) * 1.7, at[1], at[2] + Math.sin(a) * 1.7], this.crew, land); this.allies.push(m); return m; }
  dismiss(id: number): void { this.allies = this.allies.filter((m) => m.id !== id); for (const w of this.wolves) if (w.prey === id) { w.prey = 0; w.spite = 0; } }
  /** 現在開著的換手窗口，給畫面與聲音用。 */
  window: { kind: 'open' | 'call'; by: number; wolf: number; left: number; span: number } | null = null;
  private want = 0; private held = false; private due = 0; private told = false; private helper: Ally | null = null;

  get over(): boolean { return this.player.act === 'dead'; }

  /** 劍身在世界中的兩端。 */
  edge(pose: Pose = this.player.pose): [V3, V3] {
    const p = this.player;
    const grip = add(p.eye, view(pose.grip, p.yaw, p.pitch)), dir = view(pose.dir, p.yaw, p.pitch);
    return [add(grip, mul(dir, BLADE.base)), add(grip, mul(dir, BLADE.tip + BLADE.reach + (p.move?.reach ?? p.feel.reach)))];
  }

  step(dt: number, input: Input): GameEvent[] {
    this.events = [];
    this.time += dt;
    const p = this.player;
    if (p.rush && p.rush.dist > 0 && p.stance === 'windup') { const [fx, fz] = [-Math.sin(p.yaw), -Math.cos(p.yaw)]; for (const w of [...this.wolves, ...this.quarry, ...(this.boss?.fighting ? [this.boss] : [])]) { const x = w.pos[0] - p.pos[0], z = w.pos[2] - p.pos[2], d = Math.hypot(x, z), near = w === this.boss ? 2.9 : 1.75; if (w.state !== 'dead' && d < near && x * fx + z * fz > d * 0.6) p.arrive(); } }
    p.step(dt, input, (type, data) => this.events.push({ type: type as GameEvent['type'], at: [...p.pos], ...data }));
    for (const q of this.posts) part(p.pos, q.pos, 0.95, 1);
    if (this.events.some((e) => e.type === 'skill' && e.skill === 'bough')) this.bait();
    this.cut();
    if (this.allies.length) this.relay(dt, !!input.hand);
    this.beasts(dt); if (this.boss) this.giant(this.boss, dt);
    if (this.allies.length) this.company(dt);
    for (const q of this.posts) q.wobble = Math.max(0, q.wobble - dt * 2.2);
    if (this.mode === 'hunt' && !this.over) this.waves(dt);
    return this.events;
  }
  /** 歸根之後重新站起來。 */
  revive(hp: number): void { const p = this.player; p.end(); p.hp = hp; p.stamina = 100; p.spent = false; p.blocking = false; this.wolves = []; this.blade = null; this.window = null; for (const m of this.allies) if (!m.up) m.rise(0.3); }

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
        const s = w.body(), low = !!m.low, chase = p.skill === 'chase';
        // 貼地的一劍只掃得到腳；人在半空，腳也在半空
        if (low) { if (w.air > 0.12) continue; const [x, z] = w.forward, k = SCALE * w.size; for (const q of [s.a, s.b]) q[1] -= 0.44 * k; s.b[0] += x * 0.28 * k; s.b[2] += z * 0.28 * k; }   // 連往前伸的前腳也算
        const head = segments(a, b, s.head, s.head), body = segments(a, b, s.a, s.b);
        const top = !low && head.d < 0.27;
        if (!top && body.d > 0.37) continue;
        p.hits.add(w.id);
        const broken = w.state === 'broken';
        // 沒發現你的狼，第一劍一定重
        const calls = this.window?.kind === 'call' && this.window.wolf === w.id, heavy = p.landed(), counter = p.counter > 0 || w.unaware || calls;
        p.counter = 0; if (calls) this.take();
        // 逐風要有距離才衝得出力道；回枝騙到了才刺得深
        if (p.skill === 'bough' && w.reckless) p.lured = true;
        const art = chase && p.ran < 2 ? 0.55 : p.lured ? 2 : 1, q = p.quirks, knack = (q.has('patient') && p.still > 1.2 ? 1.25 : 1) * (q.has('keen') && top ? 1.15 : 1);
        const damage = Math.round(m.damage * this.might * (1 + 0.15 * p.bonus) * art * knack * (top ? 1.3 : 1) * (broken ? ruin(p.skill, p.dir) * p.feel.ruin : p.dir === 'down' && w.state === 'land' ? 1.3 : 1) * (heavy || counter ? 1.5 : 1));
        // 上撩：在牠咬下來或騰空的那一瞬間由下往上，可以把牠挑翻
        const lift = (p.dir === 'up' || (chase && p.ran > 1.2)) && !p.spent && !broken && (w.state === 'leap' || (w.state === 'bite' && w.t > w.tell - 0.2 && !w.struck));
        const fx = w.pos[0] - p.pos[0], fz = w.pos[2] - p.pos[2], d = Math.hypot(fx, fz) || 1;
        w.shove(fx / d, fz / d, m.push * (heavy || counter ? 4 : 1.1));
        // 牠已經張口咬下來了，掃腳也攔不住；很重的劍，輕輕一揮也打得斷
        const biting = low && w.state === 'bite', fled = chase && (w.state === 'retreat' || w.state === 'trot');
        const r = w.hurt(damage, heavy || counter || lift || (!!p.skill && !biting) || p.feel.weight >= 2);
        if (r !== 'dead' && lift) { w.air = 0; w.reel(1.1); p.read(); } else if (r !== 'dead' && p.lured) w.reel(1.2); else if (r !== 'dead' && (m.reel || fled) && !broken && !biting) w.reel(m.reel ?? 0.9);
        w.grudge = Math.min(1, w.grudge + 0.3); if (q.has('sticky')) w.falter(0.35); if (q.has('thirsty')) p.stamina = Math.min(100, p.stamina + 2); if (q.has('springy')) p.quick = 0.7; if (q.has('loud') && heavy) for (const o of this.wolves) if (o !== w) o.falter(0.5);
        this.score.hits++;
        this.events.push({ type: 'hit', id: w.id, at: top ? head.at : body.at, damage, stuff: 'fur', head: top, broken, heavy, counter, ...(lift ? { lift } : {}), ...(p.lured ? { lured: true } : {}), ...(p.dir ? { dir: p.dir } : {}), ...(p.skill ? { skill: p.skill } : {}) });
        if (r === 'dead') { this.score.kills++; this.events.push({ type: 'kill', id: w.id, at: [...w.pos] }); }
      }
      const g = this.boss;
      if (g?.fighting && !p.hits.has(g.id)) {
        let best = { d: 9, at: a }, top = false, leg = false; for (const l of g.limbs()) { const h = segments(a, b, l.a, l.b), d = h.d - l.r; if (d < 0.16 && (l.part === 'head' ? d < 0.16 : d < best.d) && !(top && l.part !== 'head')) { best = { d, at: h.at }; top = l.part === 'head'; leg = l.part === 'leg' && !!m.low; } }
        if (best.d < 0.16) {
          p.hits.add(g.id); const broken = g.state === 'broken', heavy = p.landed(), counter = p.counter > 0; p.counter = 0;
          // 站著的時候樹皮很厚；手陷在地裡或趴下來才砍得進去
          const dull = !top && !leg && !broken && g.state !== 'stuck' && g.state !== 'hurt', damage = Math.max(1, Math.round(m.damage * this.might * (1 + 0.15 * p.bonus) * (top ? 1.45 : 1) * (broken ? ruin(p.skill, p.dir) * p.feel.ruin : leg ? 1.5 : dull ? 0.4 : 1) * (heavy || counter ? 1.5 : 1))), was = g.phase, r = g.hurt(damage, (heavy || counter) && !dull); this.score.hits++;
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
    { let front: Wolf | null = null, best = -2; for (const w of this.wolves) { if (!w.alive || w.prey) continue; const x = w.pos[0] - p.pos[0], z = w.pos[2] - p.pos[2], k = (x * foe.facing[0] + z * foe.facing[1]) / (Math.hypot(x, z) || 1); if (k > best) { best = k; front = w; } } for (const w of this.wolves) w.flank = w !== front; }
    if (this.allies.length) for (const w of this.wolves) if (w.alive) this.choose(w, dt);
    const pace = 0.85 + Math.min(0.5, this.wave * 0.06), calm = this.allies.filter((m) => m.style === 'calm' && m.up), near = (w: Wolf): boolean => calm.some((m) => Math.hypot(m.pos[0] - w.pos[0], m.pos[2] - w.pos[2]) < 6);
    // 一個人同時只會被一隻狼出手；分頭追不同的人，就各算各的
    const load: Record<number, number> = {}; for (const w of this.wolves) if (w.attacking) load[w.prey] = (load[w.prey] ?? 0) + 1;
    for (const w of this.wolves) {
      if (!w.alive) { w.t += dt; continue; }
      const before = w.attacking, struck = w.struck, busy = load[w.prey] ?? 0, mate = w.prey ? this.allies.find((m) => m.id === w.prey) : undefined;
      // 第五波起，第二隻狼可以接著出手，但兩次預告一定錯開
      const room = busy < 1 || (this.wave >= 5 && busy < 2 && this.time - this.lastAttack > 1);
      const e = w.step(dt, mate ? { pos: mate.pos, vel: mate.vel, facing: mate.forward } : foe, room && (!!mate || !this.over), calm.length && near(w) ? pace * 0.78 : pace);
      if (!before && w.attacking) { load[w.prey] = busy + 1; if (!mate) this.lastAttack = this.time; }
      if (e) this.events.push({ type: (e === 'land' ? 'wolf-land' : e) as GameEvent['type'], id: w.id, at: [...w.pos] });
      // 剛好閃開、牠撲了個空，也算讀對
      if (!struck && !mate && (p.dodged < 0.7 || (p.skill === 'bough' && p.stance !== 'recover')) && !this.over) { if (e === 'land') this.dodge(w, [...w.pos]); else if (w.state === 'bite' && !w.struck && w.t >= w.tell + BITE.active) { w.struck = true; this.dodge(w, [...w.body().head]); } }
      if (this.allies.length) this.maul(w);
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
    for (const w of this.wolves) if (w.alive) { this.apart(w); for (const m of this.allies) if (m.up && w.state !== 'leap') part(w.pos, m.pos, 1.05, 0.6); }
    this.wolves = this.wolves.filter((w) => w.alive || w.t < 4);
  }

  /** 玩家沒有拔劍時，首領與狼照樣做他們的事。 */
  lurk(dt: number): GameEvent[] { this.events = []; this.time += dt; this.player.idle(dt); this.beasts(dt); if (this.boss) this.giant(this.boss, dt); if (this.allies.length) this.company(dt); return this.events; }
  /** 沒有打鬥時同伴自己走。 */
  amble(dt: number): GameEvent[] { this.events = []; if (this.allies.length) { this.window = null; this.company(dt); } return this.events; }

  // ---- 同伴 ----
  private company(dt: number): void {
    const p = this.player, g = this.boss, s: Scene = { player: p, dead: this.over, wolves: this.wolves, mates: this.allies, giant: g?.fighting ? { pos: g.pos, open: g.state === 'broken' } : null };
    p.ease = this.allies.some((m) => m.style === 'calm' && m.up && Math.hypot(m.pos[0] - p.pos[0], m.pos[2] - p.pos[2]) < 5) ? 1.25 : 1;
    for (const m of this.allies) {
      m.step(dt, s, (word, data) => {
        if (word === 'kill') { this.events.push({ type: 'mate', by: m.id, word: 'hit', ...data }, { type: 'kill', by: m.id, ...data }); return; }
        if (word === 'call') { this.window = { kind: 'call', by: m.id, wolf: data!.id!, left: RELAY.call, span: RELAY.call }; this.events.push({ type: 'swap', by: m.id, word, ...data }); return; }
        if (word === 'chop' && g) { const dead = g.hurt(data!.damage!, false) === 'dead'; if (dead) this.events.push({ type: 'boss', word: 'kneel', id: g.id, at: [...g.pos] }); }
        this.events.push({ type: 'mate', by: m.id, word, ...data });
      });
      part(m.pos, p.pos, 0.85, 1); for (const o of this.allies) if (o.id > m.id) part(m.pos, o.pos, 0.9, 0.5);
    }
  }
  /** 這隻狼現在要追誰：近的、惹過牠的、還沒有人在對付的。 */
  private choose(w: Wolf, dt: number): void {
    w.spite = Math.max(0, w.spite - dt); w.grudge = Math.max(0, w.grudge - dt * 0.12); w.mull -= dt;
    const now = w.prey ? this.allies.find((m) => m.id === w.prey) : undefined; if (w.prey && !now?.up) { w.prey = 0; w.spite = 0; }
    if (w.attacking || w.spite > 0 || w.mull > 0) return; w.mull = 0.7;
    const on = (id: number): number => this.wolves.filter((q) => q !== w && q.alive && q.prey === id).length * 0.42, far = (q: V3): number => Math.hypot(q[0] - w.pos[0], q[2] - w.pos[2]) * 0.07, keep = (id: number): number => (w.prey === id ? 0.3 : 0);
    let best = 0, top = this.over ? -99 : 1 + w.grudge - far(this.player.pos) - on(0) + keep(0);
    for (const m of this.allies) { if (!m.up) continue; const v = drawOf(m) - far(m.pos) - on(m.id) + keep(m.id); if (v > top) { top = v; best = m.id; } }
    w.prey = best;
  }
  /** 狼打到同伴。擋在中間的人，會先被撲到。 */
  private maul(w: Wolf): void {
    if (w.struck) return; const leap = w.state === 'leap' && w.t > 0.2, bite = w.state === 'bite' && w.t >= w.tell && w.t < w.tell + BITE.active; if (!leap && !bite) return; const s = w.body();
    for (const m of this.allies) {
      if (!m.up) continue; const lo = add(m.pos, [0, 0.4, 0]), hi = add(m.pos, [0, 1.5, 0]), near = leap ? segments(s.a, s.head, lo, hi).d < 0.8 : segments(s.head, add(s.head, [w.forward[0] * 0.35, 0, w.forward[1] * 0.35]), lo, hi).d < 0.58; if (!near) continue;
      w.struck = true; const at: V3 = [...s.head], word = m.struck(w, leap ? LEAP.damage : BITE.damage); if (leap) w.to('land'); if (word === 'block') w.reel(0.9); else if (word === 'slip') w.slip = 0.5;
      if (word === 'down') { this.score.downs++; for (const q of this.wolves) if (q.prey === m.id) { q.prey = 0; q.spite = 0; } if (this.window?.by === m.id) this.window = null; }
      this.events.push({ type: 'mate', by: m.id, word, id: w.id, at }); return;
    }
  }
  /** 你接住了他喊的那一下。 */
  private take(): void { const q = this.window!, m = this.allies.find((a) => a.id === q.by); this.window = null; this.score.relays++; m?.thanks(); this.player.stamina = Math.min(100, this.player.stamina + 15); this.events.push({ type: 'swap', word: 'take', by: q.by, id: q.wolf, at: [...this.player.pos] }); }
  /** 換手：你收不了招時他補上；他喊的時候你接手；腳邊有人倒下就扶起來。 */
  private relay(dt: number, hand: boolean): void {
    const p = this.player, far = (m: Ally): number => Math.hypot(m.pos[0] - p.pos[0], m.pos[2] - p.pos[2]); this.want = Math.max(0, this.want - dt); if (hand && !this.held) this.want = 0.45; this.held = hand;
    for (const m of this.allies) { if (m.up) continue; if (hand && p.act === 'none' && !p.blocking && far(m) < 1.8) { this.want = 0; m.lifted += dt; if (m.lifted >= RELAY.lift) { m.rise(0.45); this.events.push({ type: 'mate', word: 'rise', by: m.id, at: [...m.pos] }); } } else m.lifted = Math.max(0, m.lifted - dt * 0.15); }
    const q = this.window; if (q) { q.left -= dt; const w = this.wolves.find((v) => v.id === q.wolf); if (q.kind === 'call' && !w?.alive) this.window = null; else if (q.left <= 0) { this.window = null; if (q.kind === 'call') { this.score.missed++; this.events.push({ type: 'swap', word: 'miss', by: q.by }); } } else if (q.kind === 'call' && this.want > 0 && p.act !== 'skill') { this.want = 0; this.take(); p.lit = 1.6; } }
    const o = p.open, k = p.skill ? SKILLS[p.skill].swap : null;
    if (o < 0 || !k) { this.told = false; this.helper = null; if (this.window?.kind === 'open') this.window = null; return; }
    if (o < k[0] || o > k[1]) return;
    if (!this.told) {
      this.told = true; this.helper = this.allies.filter((m) => m.free && far(m) < RELAY.range).sort((a, b) => far(a) - far(b))[0] ?? null; this.due = RELAY.react;
      if (this.helper) { if (this.window?.kind !== 'call') this.window = { kind: 'open', by: this.helper.id, wolf: 0, left: k[1] - o, span: k[1] - k[0] }; this.events.push({ type: 'swap', word: 'open', by: this.helper.id, at: [...p.pos] }); }
    }
    const m = this.helper; if (!m) return; this.due -= dt; const foe = this.threat();
    if (this.want > 0) { this.want = 0; this.helper = null; if (this.window?.kind === 'open') this.window = null; p.relief(); this.score.relays++; if (foe && m.act !== 'cover') m.cover(foe); this.events.push({ type: 'swap', word: 'trade', by: m.id, ...(foe ? { id: foe.id } : {}), at: [...p.pos] }); } else if (this.due <= 0 && foe && m.act !== 'cover') { m.cover(foe); this.events.push({ type: 'swap', word: 'cover', by: m.id, id: foe.id, at: [...m.pos] }); }
  }
  /** 眼前最可能咬到你的那一隻。 */
  private threat(): Wolf | null { const p = this.player.pos, d = (w: Wolf): number => Math.hypot(w.pos[0] - p[0], w.pos[2] - p[2]) - (w.attacking ? 3 : 0) + (w.prey ? 4 : 0); return this.wolves.filter((w) => w.alive && Math.hypot(w.pos[0] - p[0], w.pos[2] - p[2]) < 7).sort((a, b) => d(a) - d(b))[0] ?? null; }
  /** 回枝的第一步：沒有人正要出手時，把最近那一隻引出來。 */
  private bait(): void { const p = this.player.pos; if (this.wolves.some((w) => w.attacking && !w.prey)) return; const d = (w: Wolf): number => Math.hypot(w.pos[0] - p[0], w.pos[2] - p[2]), w = this.wolves.filter((q) => q.alive && d(q) < 6.5).sort((a, b) => d(a) - d(b))[0]; if (w) { if (this.allies.length) w.turnOn(0, 2); w.provoke(); } }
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
    if (p.safe) { this.score.evades++; p.counter = 1.3; p.read(); if (p.skill === 'bough') p.lured = true; this.events.push({ type: 'evade', id: g.id, at }); return; }
    const sx = g.pos[0] - p.pos[0], sz = g.pos[2] - p.pos[2], sd = Math.hypot(sx, sz) || 1, facing = Math.max((-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d, (-Math.sin(p.yaw) * sx - Math.cos(p.yaw) * sz) / sd) > 0.3, back = b.kind === 'wave' ? 3 : b.kind === 'roll' ? 9 : 6;
    if (b.parry && facing && p.parrying(this.parryWindow + (p.quirks.has('catch') ? 0.03 : 0))) { g.shock(); p.read(); p.stamina = Math.min(100, p.stamina + 24); this.score.parries++; this.events.push({ type: 'parry', id: g.id, at }); return; }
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

  private dodge(w: Wolf, at: V3): void { const p = this.player; this.score.evades++; p.counter = 1.3; p.read(); if (p.skill === 'bough') p.lured = true; if (w.state === 'bite') w.reel(1.25); else w.slip = 0.6; this.events.push({ type: 'evade', id: w.id, at }); }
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
    if (p.safe || (p.under && w.state === 'leap')) { this.dodge(w, at); return; }
    if (p.under) damage *= 1.4;
    const dx = w.pos[0] - p.pos[0], dz = w.pos[2] - p.pos[2], d = Math.hypot(dx, dz) || 1;
    const facing = (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d > 0.35;
    // 劍正由下往上走，剛好把牠挑開
    if (facing && p.rising) { const n = Math.round(p.move!.damage * this.might); p.hits.add(w.id); if (w.hurt(n, true) === 'dead') { this.score.kills++; this.events.push({ type: 'hit', id: w.id, at, damage: n, stuff: 'fur', lift: true, dir: 'up' }, { type: 'kill', id: w.id, at: [...w.pos] }); return; } w.reel(1.1); w.shove(dx / d, dz / d, 3); p.read(); this.score.hits++; this.events.push({ type: 'hit', id: w.id, at, damage: n, stuff: 'fur', lift: true, dir: 'up' }); return; }
    if (facing && p.parrying(this.parryWindow + (p.quirks.has('catch') ? 0.03 : 0))) {
      w.reel(); p.read();
      w.shove(dx / d, dz / d, 7);
      p.stamina = Math.min(100, p.stamina + 18);
      this.score.parries++;
      this.events.push({ type: 'parry', id: w.id, at });
      return;
    }
    if (facing && p.blocking && p.stamina > 0) {
      const firm = p.quirks.has('steady') ? 0.6 : 1; p.spend(damage * 1.15 * firm);
      if (w.state === 'leap') w.to('land');
      w.shove(dx / d, dz / d, 3.5);
      p.vel[0] -= (dx / d) * 4 * firm; p.vel[2] -= (dz / d) * 4 * firm;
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
    if (p.act !== 'skill') p.stagger(p.quirks.has('grip') ? 0.18 : 0.28);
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

const drawOf = (m: Ally): number => TACTICS[m.style].draw + (m.hold > 0 ? 2 : 0);
/** 把重疊的兩者推開；share 為 a 承擔的比例。 */
function part(a: V3, b: V3, min: number, share: number): void {
  const dx = a[0] - b[0], dz = a[2] - b[2], d = Math.hypot(dx, dz);
  if (d >= min || d < 1e-6) return;
  const k = (min - d) / d;
  a[0] += dx * k * share; a[2] += dz * k * share;
  b[0] -= dx * k * (1 - share); b[2] -= dz * k * (1 - share);
}
