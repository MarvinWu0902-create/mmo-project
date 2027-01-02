import type { Citizen, Resident } from '@hengmu/core';
import { Crew, PACE, SOLO, stepAt, toWire, type Call, type Dial, type Link, type Mate, type Pose, type PoseMode, type Shown } from '@hengmu/net';
import * as THREE from 'three';
import { reach } from '../game/hero.ts';
import { shape } from '../town/gear.ts';
import type { V } from '../town/masonry.ts';
import type { Person } from '../town/person.ts';
import type { Greet, Guest, Live, Setting } from './choose.ts';
import type { Room } from './room.ts';
import { solo } from './solo.ts';
import { askName, dressUi, Self, Tag, Wheel, type Move } from './ui.ts';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { smoothstep, lerp } = THREE.MathUtils;
/** 名字多近才看得到、記號多遠還看得到、算不算「附近」（公尺）。 */
const NEAR = 13, FAR = 48, ABOUT = 120;
/** 一個招呼做多久（秒）。 */
const LAST: Record<Call, number> = { wave: 2, nod: 1.3, point: 2.6 };
/** 開始暫停多久之後，別人會看到你坐下來歇著（毫秒）。 */
const IDLE = 6000;

interface Rig { bone: Record<string, THREE.Object3D>; wing: THREE.Object3D | null }
const RIGS = new WeakMap<Person, Rig>();
const rig = (p: Person): Rig => { let r = RIGS.get(p); if (!r) { const bone: Rig['bone'] = {}; p.root.traverse((o) => { bone[o.name] ??= o; }); RIGS.set(p, (r = { bone, wing: null })); } return r; };
/** 撐在頭上的兩片葉翼。 */
const leaf = (): THREE.Object3D => shape((m) => { for (const s of [-1, 1]) { const top = (i: number, e: number): V => { const t = i / 5; return [s * (0.06 + t * 1.5), 2.06 + Math.sin(t * 2.6) * 0.16 - t * 0.14, e * Math.sin(Math.min(1, t * 1.1 + 0.12) * 2.9) * 0.46 - t * 0.2]; }; for (let i = 0; i < 5; i++) { const q = [top(i, -1), top(i + 1, -1), top(i + 1, 1), top(i, 1)], c = i % 2 ? '#8fb55a' : '#a5c468'; m.face(q, c); m.face([...q].reverse(), '#6f9446'); } m.tube([top(0, 0), top(2, 0), top(5, 0)], [0.022, 0.018, 0.008], '#6a5230', 5); } });

/** 一位別的登環者：把網路來的位置變成人群看得懂的樣子，再補上人群原本沒有的姿勢。 */
class Ghost implements Guest {
  readonly r: Resident; hide = true; dt = 0; far = 1e9; seen = true; tag: Tag | null = null; call: { kind: Call; t: number } | null = null;
  mode: PoseMode = 'walk'; private hi = -1; private blank = 0.25; private cycle = Math.random(); private look = 0; private low = 0; private fly = 0; private arm = 0;
  constructor(readonly mate: Mate, readonly c: Citizen, private readonly s: Setting) {
    this.r = { id: c.id, life: c.life, pos: [0, 0, 0], yaw: 0, speed: 0, act: 'idle', path: [], task: { at: '', act: 'idle', time: 0 }, seat: null, seated: false, talking: 0, hail: 0, asked: 0, notice: 0, away: false, hauling: false, carry: false, brolly: false } as unknown as Resident;
  }
  /** 依現在該播放的樣子更新。 */
  put(q: Shown, dt: number): void {
    const r = this.r as { -readonly [K in keyof Resident]: Resident[K] }, e = this.s.camera.position; this.dt = dt;
    if (q.jumped) this.blank = 0.25; this.blank = Math.max(0, this.blank - dt);
    r.pos = [q.x, q.y, q.z]; r.yaw = q.yaw + Math.PI; r.speed += (q.speed - r.speed) * (1 - Math.exp(-12 * dt)); if (q.speed === 0 && r.speed < 0.12) r.speed = 0;
    // 第一次看到時不補做他以前打過的招呼
    if (this.hi >= 0 && q.hi !== this.hi) { this.call = { kind: q.call, t: 0 }; } this.hi = q.hi;
    if (this.call && (this.call.t += dt) > LAST[this.call.kind]) this.call = null;
    if (q.mode !== this.mode || (q.mode === 'sit' && !r.seated)) { this.mode = q.mode; const seats = this.s.town.seats, i = q.mode === 'sit' ? seats.findIndex((k) => Math.hypot(k.pos[0] - q.x, k.pos[2] - q.z) < 0.35 && Math.abs(k.pos[1] - q.y) < 0.6) : -1; r.seat = i < 0 ? null : i; (r as { seated: boolean }).seated = i >= 0; r.task = { at: '', act: 'idle', time: 0, ...(i < 0 ? {} : { seat: [q.x, q.z] }) }; }
    const rest = q.mode === 'sit' || q.mode === 'rest'; r.act = r.seated ? 'sit' : rest ? 'listen' : r.speed > 0.2 ? 'walk' : this.call ? 'guard' : 'idle'; if (rest) r.speed = 0;
    const flat = Math.hypot(q.x - e.x, q.z - e.z); this.far = Math.hypot(flat, q.y + 1.5 - e.y);
    // 別人沒有實體，貼到臉上時就不畫，不讓人擋住你的視線
    this.hide = this.blank > 0 || this.mate.hidden || (flat < 0.75 && Math.abs(q.y + 0.8 - e.y) < 1.6);
  }
  after(p: Person, dt: number): void {
    const { bone: b } = rig(p), r = this.r, k = this.c.life.tall / 1.66, root = p.root, sp = r.speed, still = r.seated || this.mode === 'sit' || this.mode === 'rest', ease = (from: number, to: number, w: number) => from + (to - from) * (1 - Math.exp(-w * dt));
    this.low = ease(this.low, this.mode === 'crouch' ? 1 : 0, 10); this.fly = ease(this.fly, this.mode === 'glide' ? 1 : 0, 8);
    if (this.mode === 'down') { root.rotation.x = -Math.PI / 2; root.position.y = r.pos[1] + 0.16; }
    const gait = still || this.mode === 'down' || this.fly > 0.5 || this.mode === 'climb' ? 0 : Math.max(smoothstep(sp, 1.2, 1.9), this.low), run = smoothstep(sp, 2.6, 5);
    if (this.mode === 'rest') b.head!.rotateX(0.42);
    if (this.call?.kind === 'nod') b.head!.rotateX(0.5 * Math.sin(Math.min(1, this.call.t / 1.2) * Math.PI * 2) ** 2);
    // 走快了身體前傾、有騰空；蹲著走則是壓低身體
    const beat = this.cycle * Math.PI * 2; root.position.y += (Math.abs(Math.sin(beat)) * 0.05 * run - 0.045) * gait * (1 - this.low) - 0.36 * k * this.low;
    const lean = (0.05 + 0.2 * run) * gait * (1 - this.low) + 0.55 * this.low + 0.3 * this.fly; b.spine!.rotateX(lean * 0.6); b.chest!.rotateX(lean * 0.4); b.head!.rotateX(-lean * 0.75);
    root.updateMatrixWorld(true);
    const q = new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), r.yaw), local = (x: number, y: number, z: number) => v(x * k, y * k, z * k).applyQuaternion(q).add(v(...r.pos));
    const limb = (x: string, y: string, z: string, goal: THREE.Vector3, pole: THREE.Vector3, w: number) => { const a = b[x]!, c = b[y]!, e = b[z]!, was = [a.quaternion.clone(), c.quaternion.clone()] as const; reach(a, c, e, goal, pole.applyQuaternion(q), q); a.quaternion.copy(was[0].slerp(a.quaternion, w)); c.quaternion.copy(was[1].slerp(c.quaternion, w)); a.updateMatrixWorld(true); };
    const arm = (s: 'l' | 'r', x: number, y: number, z: number, w: number) => limb(`arm1_${s}`, `arm2_${s}`, `hand_${s}`, local(x, y, z), v(s === 'l' ? 0.7 : -0.7, -1, -0.35), w);
    const swing = Math.min(1, sp / 1.2);
    if (gait > 0.01) {
      const rate = 1.55 + sp * 0.28, stride = Math.min(0.46, (sp / rate) * 0.5) * (1 - 0.35 * this.low); this.cycle = (this.cycle + (sp > 0.15 ? (rate / 2) * dt : 0)) % 1;
      for (const [s, side, o] of [['l', 1, 0], ['r', -1, 0.5]] as const) {
        const c = (this.cycle + o) % 1, u = (c - 0.5) * 2, z = c < 0.5 ? stride * (1 - 4 * c) : lerp(-stride, stride, u * u * (3 - 2 * u)), up = c < 0.5 ? 0 : Math.sin(u * Math.PI) * (0.07 + 0.2 * run) * swing, f = b[`foot_${s}`]!, keep = f.quaternion.clone();
        limb(`leg1_${s}`, `leg2_${s}`, `foot_${s}`, local(side * (0.09 + 0.05 * this.low), 0.085 + up, z * swing + side * 0.1 * this.low * (1 - swing)), v(0, 0.1, 1), gait);
        f.quaternion.copy(keep.slerp(f.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q), gait)); f.updateMatrixWorld(true);
        const back = -Math.cos(c * Math.PI * 2) * swing; if (this.low > 0.5) arm(s, side * 0.19, 0.72, 0.3 + back * 0.08, this.low); else arm(s, side * (0.24 - 0.05 * run), 0.9 + 0.17 * run + Math.max(0, back) * 0.12 * run, 0.05 + back * (0.2 + 0.1 * run), gait);
      }
    }
    if (this.mode === 'climb') { const c = Math.sin((this.look += dt * (sp + Math.abs(r.pos[1] - this.high) / Math.max(dt, 0.01) > 0.1 ? 5 : 0))) * 0.16; for (const s of [1, -1]) arm(s > 0 ? 'l' : 'r', s * 0.2, 1.72 + c * s, 0.34, 1); } this.high = r.pos[1];
    const g = rig(p); if (this.fly > 0.05) { if (!g.wing) p.root.add((g.wing = leaf())); g.wing.scale.setScalar(k * this.fly); for (const s of [1, -1]) arm(s > 0 ? 'l' : 'r', s * 0.34, 1.9, 0.06, this.fly); } if (g.wing) g.wing.visible = this.fly > 0.05;
    const c = this.call, want = c && c.kind !== 'nod' && c.t < LAST[c.kind] - 0.3 ? 1 : 0; this.arm = ease(this.arm, want, 11);
    if (this.arm > 0.02) { if (c) this.kind = c.kind; if (this.kind === 'point') arm('r', -0.16, 1.38, 0.75, this.arm); else arm('r', -0.34 + Math.sin((c?.t ?? 0) * 11) * 0.13, still ? 1.25 : 1.74, 0.16, this.arm); }
  }
  private kind: Call = 'wave'; private high = 0;
  /** 頭頂有多高。 */
  get top(): number { return this.r.pos[1] + this.c.life.tall + 0.2 - (this.mode === 'down' ? 1.2 : this.r.seated ? 0.35 : this.mode === 'sit' || this.mode === 'rest' ? 0.72 : this.mode === 'crouch' ? 0.45 : this.mode === 'glide' ? -0.6 : 0); }
}

class Others implements Live {
  link: Link = SOLO; readonly crew: Crew; readonly ghosts = new Map<string, Ghost>(); readonly self: Self; readonly wheel: Wheel;
  private readonly hud = document.getElementById('hud')!; private readonly line = document.createElement('span');
  private sent = ''; private sentAt = -1e9; private n = 0; private hi = 0; private call: Call = 'wave'; private sat = 0; private down = 0; private nod = 9; private liveAt = performance.now(); private turned = 0; private on = true; private told = false; private since = 0; private playing = false;
  private readonly was = v(); private readonly grown: number[];
  constructor(private readonly s: Setting, pace: { gap: number; delay: number }) {
    dressUi(); this.self = new Self(s.people.length); this.crew = new Crew(() => performance.now(), () => pace.gap, () => pace.delay);
    this.crew.onLost = () => { this.sync(); this.tell(); };
    this.grown = s.people.flatMap((c, i) => (c.job === 'child' ? [] : [i]));
    this.line.id = 'about'; document.getElementById('tally')!.append(this.line);
    this.wheel = new Wheel(this.hud, { ready: () => this.playing && !s.busy() && this.link.kind !== 'solo', taken: () => s.taken(), touch: () => s.input.touch, emote: () => s.emote(), name: () => this.self.name, pick: (m) => this.pick(m), rename: () => this.rename(), facing: () => { const g = this.facing(); return g && { name: g.mate.name, hidden: g.mate.hidden }; }, hiding: () => [...this.crew.mates.values()].some((m) => m.hidden), mute: () => this.mute() });
    // 分頁藏起來或回到主選單時，畫面不再更新；別人看到的是你坐下來歇著，不是一尊站著的像
    setInterval(() => { if (performance.now() - this.liveAt > IDLE && this.link.kind !== 'solo') this.send('rest', performance.now()); }, 1000);
  }
  start(link: Link): void { this.link = link; this.wheel.hail.hidden = false; link.card(this.self.name); }

  // ---- 你 ----
  get greet(): Greet | null { return this.playing && this.link.kind !== 'solo' ? { pick: (m) => this.pick(m), extra: () => this.wheel.extra() } : null; }
  private mode(): PoseMode { const p = this.s.town.player, q = this.s.state(); return q ?? (this.sat || p.seat !== null ? 'sit' : p.mode === 'glide' ? 'glide' : p.mode === 'climb' ? 'climb' : p.crouched > 0.5 ? 'crouch' : 'walk'); }
  private send(mode: PoseMode, now: number): void {
    if (now - this.sentAt < this.link.gap) return;
    const p = this.s.town.player, at = this.s.at, yaw = mode === 'climb' ? Math.atan2(p.wall[0], p.wall[2]) : this.s.input.yaw, turn = Math.abs(Math.atan2(Math.sin(yaw - this.turned), Math.cos(yaw - this.turned))) > 0.03 ? yaw : this.turned;
    const pose: Pose = { n: 0, x: at.x, y: at.y, z: at.z, yaw: turn, mode, look: this.self.look, hi: this.hi, call: this.call, group: 0 }, sign = toWire(pose).join();
    // 站著不動就不送；本機伺服器隔一陣子報一次平安，斷線重進時別人才看得到你
    if (sign === this.sent && !(this.link.kind === 'server' && now - this.sentAt > 5000)) return;
    this.sent = sign; this.sentAt = now; this.turned = turn; pose.n = this.n = Math.max(this.n + 1, stepAt(now)); this.link.pose(pose);
  }
  private pick(m: Move): void {
    if (this.s.busy()) return; const p = this.s.town.player;
    if (m === 'sit') { if (p.mode === 'walk' && p.ground && p.seat === null && !this.s.state()) { this.sat = 1; this.was.copy(this.s.at); this.s.note('你就地坐了下來。走動就會站起來。'); } return; }
    this.hi = (this.hi + 1) & 255; this.call = m; this.sentAt = -1e9; if (m === 'nod') { this.nod = 0; return; }
    const cam = this.s.camera; this.s.hand(m === 'wave' ? 1.7 : 1.9, (t) => { const f = cam.getWorldDirection(v()), r = v(1, 0, 0).applyQuaternion(cam.quaternion), u = v(0, 1, 0).applyQuaternion(cam.quaternion); return m === 'wave' ? { r: cam.position.clone().addScaledVector(f, 0.5).addScaledVector(r, 0.3 + Math.sin(t * 11) * 0.06).addScaledVector(u, 0.02), curl: 0.05 } : { r: cam.position.clone().addScaledVector(f, 0.72).addScaledVector(r, 0.14).addScaledVector(u, -0.13), curl: 0.55 }; });
  }
  private rename(): void { const names = new Set(this.s.people.map((c) => c.name)); askName(this.self.name, (n) => names.has(n), (t, q) => this.s.sheet(t, q), (n) => { this.self.name = n; this.self.save(); this.link.card(n); this.s.note(`從現在起，別人會叫你「${n}」。`); }); }
  /** 正看著的人。 */
  private facing(): Ghost | null { let best: Ghost | null = null, k = 0.93; const f = this.s.camera.getWorldDirection(v()); for (const g of this.ghosts.values()) { if (g.mate.hidden || g.far > 14) continue; const d = v(...g.r.pos).add(v(0, 1.3, 0)).sub(this.s.camera.position).normalize().dot(f); if (d > k) { k = d; best = g; } } return best; }
  private mute(): void { const g = this.facing(); if (g) { g.mate.hidden = true; this.s.note(`這次不會再看到「${g.mate.name}」。`); } else { for (const m of this.crew.mates.values()) m.hidden = false; this.s.note('又看得見所有人了。'); } }

  // ---- 別人 ----
  private sync(): void { for (const [id, g] of this.ghosts) if (this.crew.mates.get(id) !== g.mate) { g.tag?.root.remove(); this.ghosts.delete(id); } }
  private person(id: string, look: number): Citizen { const c = this.s.people[this.s.people[look]?.job === 'child' ? this.grown[look % this.grown.length]! : look] ?? this.s.people[0]!; return { ...c, id: `ring:${id}:${look}`, job: 'climber' }; }
  update(dt: number, live: boolean): void {
    const now = performance.now(), cam = this.s.camera, real = Math.min(0.1, (now - this.since) / 1000); this.since = now; this.playing = live; if (live) this.liveAt = now; else this.wheel.shut();
    // 坐下：視線慢慢低下來，一走動就站起來
    const p = this.s.town.player; if (this.sat && (this.s.at.distanceTo(this.was) > 0.12 || p.mode !== 'walk' || !p.ground || p.seat !== null)) this.sat = 0;
    this.down += (this.sat - this.down) * (1 - Math.exp(-6 * dt)); cam.position.y -= 0.66 * this.down; if (this.nod < 1.2) { this.nod += dt; cam.rotation.x -= 0.1 * Math.sin(Math.min(1, this.nod / 1.2) * Math.PI * 2) ** 2; } if (this.down > 0.001 || this.nod < 1.2) cam.updateMatrixWorld();
    this.send(now - this.liveAt > IDLE ? 'rest' : this.mode(), now);
    this.sync(); let about = 0; const list: Ghost[] = [];
    for (const [id, m] of this.crew.mates) {
      const q = m.track.at(now / 1000); if (!q) continue;
      let g = this.ghosts.get(id); if (!g || g.c.id !== `ring:${id}:${q.look}`) { g?.tag?.root.remove(); g = new Ghost(m, this.person(id, q.look), this.s); this.ghosts.set(id, g); }
      g.put(q, real); if (m.hidden) { g.tag?.hide(); continue; } list.push(g); if (g.far < ABOUT) about++;
    }
    this.tags(list, now); this.tell(about); this.s.guests(list.filter((g) => !g.hide));
    if (about && !this.told && live) { this.told = true; this.s.note(`附近有別的登環者。${this.wheel.label}，可以打招呼，也可以取名字。`); }
  }
  /** 頭上的記號與名字；隔著牆就看不到。 */
  private tags(list: Ghost[], now: number): void {
    list.sort((a, b) => a.far - b.far); const me = this.s.town.player.pos, P = v();
    list.forEach((g, i) => {
      const at = g.far < FAR && i < 24 && !g.hide && P.set(g.r.pos[0], g.top, g.r.pos[2]).project(this.s.camera).z < 1 && Math.abs(P.x) < 1.05 && Math.abs(P.y) < 1.1;
      if (at && (i + Math.floor(now / 50)) % 5 === 0) g.seen = !this.s.town.walled(me, g.r.pos);
      if (!at || !g.seen) { g.tag?.hide(); return; }
      g.tag ??= new Tag(this.hud); g.tag.set(g.mate.mine ? `${g.mate.name}（你的另一頁）` : g.mate.name, ((P.x + 1) / 2) * innerWidth, ((1 - P.y) / 2) * innerHeight, g.far < NEAR, Math.min(1, (FAR - g.far) / 14));
    });
  }
  /** 沒有別人時整行不見，不寫 0 也不寫假的。 */
  private tell(n = 0): void { const s = n ? `附近有 ${n} 位登環者` : ''; if (this.line.textContent !== s) this.line.textContent = s; }
  show(on: boolean): void { if (on === this.on) return; this.on = on; if (!on) { this.wheel.shut(); this.playing = false; for (const g of this.ghosts.values()) g.tag?.hide(); this.tell(); } this.wheel.hail.hidden = !on; }
  /** 自動測試用。 */
  peek(): unknown { return { kind: this.link.kind, me: this.self.name, n: this.n, count: this.crew.count, about: this.line.textContent, list: [...this.ghosts.values()].map((g) => ({ name: g.mate.name, pos: g.r.pos, far: g.far, speed: g.r.speed, mode: g.mode, call: g.call?.kind ?? null, hide: g.hide, tag: !!g.tag && !g.tag.root.hidden, close: !!g.tag?.root.classList.contains('close') })) }; }
}

export async function join(s: Setting, server: string | null, room: unknown): Promise<Live> {
  const o = new Others(s, server ? PACE.server : PACE.room); let dial: Dial = solo;
  if (server) { const { dialServer } = await import('./server.ts'); dial = dialServer(server, () => o.self.name); } else if (room) { const { dialRoom } = await import('./room.ts'); dial = dialRoom(room as Room); }
  try { o.start((await dial(o.crew)) ?? SOLO); } catch (e) { console.info('沒有連上別人，繼續單機。', e); }
  return o;
}
