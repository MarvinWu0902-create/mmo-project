import type { City } from './city.ts';
import type { Citizen } from './citizens.ts';
import type { FellowMoment } from './daily/types.ts';
import { Rng } from './rng.ts';
import type { Nooks } from './routine.ts';
import type { Site } from './scenes.ts';
import type { Plan, Resident, Task, Town } from './town.ts';
import { GATES } from './wild.ts';

/** 別的登環者：二十四個人跟你過一樣的日子。六支小隊輪流出城，六個獨行的守著城裡的幾個地方。 */
export type Role = 'shield' | 'blade' | 'rope' | 'bow' | 'scout' | 'mender';
export interface FellowKit { body: string; /** 第幾支隊，獨行的是 null。 */ team: number | null; role: Role; /** 身上看得出來的舊傷，以及灰塵有多重（0–1）。 */ hurt: 'arm' | 'leg' | 'head' | null; dust: number }
const R = (body: string, team: number | null, role: Role, hurt: FellowKit['hurt'] = null, dust = 0.3): FellowKit => ({ body, team, role, hurt, dust });
/** 誰。由過多的守衛、送貨員、漁夫、石匠轉任；名字、住處、朋友都不變，所以舊存檔認識的人還是同一個人。 */
export const ROSTER: readonly FellowKit[] = [
  R('n193', 0, 'rope', null, 0.4), R('n26', 0, 'shield', 'arm'), R('n36', 0, 'scout'),
  R('n53', 1, 'blade'), R('n254', 1, 'shield', null, 0.6), R('n107', 1, 'mender'),
  R('n106', 2, 'blade', 'head', 0.7), R('n142', 2, 'rope'), R('n45', 2, 'bow'),
  R('n261', 3, 'shield', null, 0.5), R('n59', 3, 'scout'), R('n87', 3, 'blade', 'leg'),
  R('n293', 4, 'bow'), R('n56', 4, 'mender'), R('n295', 4, 'shield', null, 0.5),
  R('n197', 5, 'blade', 'arm', 0.8), R('n299', 5, 'scout', null, 0.5), R('n253', 5, 'rope'),
  R('n33', null, 'scout', null, 0.5), R('n75', null, 'bow'), R('n189', null, 'rope', null, 0.6), R('n317', null, 'mender'), R('n55', null, 'shield', 'head'), R('n238', null, 'blade', null, 0.7),
];
export const TEAMS = 6;
/** 操練場的教頭。 */
export const COACH = 'n277';
/** 操練場在西牆巷，離林門二十公尺：把那塊空地留下來，不再排街頭場景。 */
export interface Yard { x: number; y: number; z: number; yaw: number; r: number; node: string; /** 木樁的位置。 */ posts: [number, number][]; /** 練的人站的地方，跟木樁一一對應。 */ stands: [number, number][]; coach: [number, number] }
const YARDS = new WeakMap<City, Yard>();
export function yardOf(city: City): Yard {
  const old = YARDS.get(city); if (old) return old;
  const k = city.sites.findIndex((s) => Math.hypot(s.x + 7, s.z + 54) < 4), s: Site = k >= 0 ? city.sites.splice(k, 1)[0]! : city.sites.splice(0, 1)[0]!, a = (s.yaw * Math.PI) / 180, at = (x: number, z: number): [number, number] => [s.x + x * Math.cos(a) + z * Math.sin(a), s.z - x * Math.sin(a) + z * Math.cos(a)];
  const y: Yard = { x: s.x, y: s.y, z: s.z, yaw: a, r: s.r, node: s.node, posts: [at(-2.1, -2.1), at(0, -2.4), at(2.1, -2.1)], stands: [at(-2.1, -0.95), at(0, -1.25), at(2.1, -0.95)], coach: at(0.5, 1.3) };
  for (const [x, z] of y.posts) city.map.solids.push([x, s.y + 0.8, z, 0.16, 0.9, 0.16, 0]); YARDS.set(city, y); return y;
}

/** 把名單上的人換成登環者。要在分好住處之後、排作息之前做，其他人的一天才不會跟著變。 */
export function enlist(people: readonly Citizen[]): void {
  for (const s of ROSTER) { const c = people.find((p) => p.id === s.body); if (!c || c.keeper || c.calling) continue; c.job = 'climber'; c.fellow = s; c.hat = s.hurt === 'head' ? 0 : c.hat; }
  const t = people.find((p) => p.id === COACH); if (t && !t.keeper && !t.calling) t.calling = '教頭';
}

type Where = 'inn' | 'board' | 'square' | 'gate' | 'yard' | 'forge';
/** 一天的安排：幾點以前要到哪裡；out 是出城。時刻彼此錯開，所以一隊要走時，接手的人已經到了。 */
type Row = [number, Where] | [number, 'out', { gate: number; to: 'camp5' | 'camp4' | 'camp6' | 'woods'; back: number }];
const DAYS: Row[][] = [
  [[5.4, 'inn'], [6.4, 'gate'], [6.9, 'out', { gate: 3, to: 'camp5', back: 9.2 }], [11.3, 'inn'], [14.9, 'square'], [18.9, 'inn']],
  [[6, 'inn'], [8.6, 'out', { gate: 1, to: 'camp6', back: 10.3 }], [12.8, 'square'], [16, 'yard'], [18.4, 'inn']],
  [[6.4, 'board'], [9, 'gate'], [9.9, 'out', { gate: 3, to: 'woods', back: 11.7 }], [13.3, 'board'], [15.8, 'inn']],
  [[6.9, 'square'], [12, 'gate'], [12.7, 'out', { gate: 3, to: 'camp5', back: 14.9 }], [16.5, 'gate'], [18.9, 'inn']],
  [[7.2, 'yard'], [9.1, 'board'], [13.9, 'out', { gate: 2, to: 'camp4', back: 15.9 }], [18.3, 'square'], [20, 'inn']],
  [[7, 'gate'], [9.7, 'yard'], [11.4, 'forge'], [12.9, 'gate'], [16.1, 'out', { gate: 3, to: 'woods', back: 17.8 }], [19.3, 'inn']],
];
const LONE: Row[][] = [
  [[6.8, 'inn'], [12.3, 'board'], [14.3, 'yard'], [15.2, 'board'], [19, 'inn']],
  [[7, 'forge'], [10.2, 'square'], [13.5, 'inn'], [17, 'square'], [19.6, 'inn']],
  [[7.7, 'board'], [9.9, 'gate'], [13.2, 'yard'], [15.6, 'gate'], [19, 'inn']],
];
/** 獨行的六個，兩個兩個同一種作息。 */
const SHIFT: Record<string, number> = { n75: 0, n238: 0, n189: 1, n317: 1, n33: 2, n55: 2 };
/** 餘燈裡留給他們的位子：座標與最近的節點。街角五位常坐的不用。 */
const CHAIRS: [string, number, number][] = [['hall', 1.09, -1.11], ['t2', 2.75, 1.42], ['barOut', -3.1, -0.32], ['t2', 3.53, 2.2], ['hall', 2.45, -1.11], ['barOut', -2.2, -0.32], ['hall', 1.09, -1.89], ['barOut', -4, -0.32], ['hall', 2.45, -1.89]];
/** 看這支隊現在該在城外還是城裡；給登記簿與布告欄用。 */
export const trips = (): { team: number; gate: number; leave: number; back: number }[] => DAYS.flatMap((d, team) => d.flatMap((r, i) => (r[1] === 'out' ? [{ team, gate: r[2].gate, leave: r[0], back: d[i + 1]?.[0] ?? 24 }] : [])));

/** 排出一位登環者的一天。asks 是寫手替獨行的人寫的行程（幾點、哪裡），有就照他的。 */
export function fellowDay(city: City, nook: Nooks, c: Citizen, asks?: readonly { from: number; x: number; z: number }[]): { plans: Plan[]; work: string; bed: number } {
  const s = c.fellow!, n9 = Number(c.id.slice(1)), r = new Rng(n9 * 6151 + 29), nodes = city.map.nodes, mates = ROSTER.filter((q) => q.team === s.team), me = s.team === null ? ROSTER.filter((q) => SHIFT[q.body] === SHIFT[s.body]).findIndex((q) => q.body === s.body) : mates.findIndex((q) => q.body === s.body), i24 = ROSTER.findIndex((q) => q.body === s.body);
  const yard = yardOf(city), { outland } = city, span = (a: number, b: number) => r.range(a, b), ring = (x: number, z: number, d: number, a: number): [number, number] => [x + Math.sin(a) * d, z + Math.cos(a) * d], a0 = i24 * 2.4;
  const free = (x: number, z: number, d: number, a: number, from: [number, number]): [number, number] => { for (let k = 0; k < 9; k++) { const p = ring(x, z, d * (1 - k * 0.06), a + k * 0.7), y = city.map.land!(...p), q = nook.ground.push(...p, y, 1.5, 0.28); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.03 && nook.ground.clear(from, p, city.map.land!(...from), 0.2)) return p; } return from; };
  const at = (w: Where): Task[] => {
    switch (w) {
      case 'inn': { const [node, x, z] = CHAIRS[(i24 * 4 + me) % CHAIRS.length]!, [n2, u, v] = CHAIRS[(i24 * 4 + me + 5) % CHAIRS.length]!; return [{ at: node, act: 'feast', time: 30, span: span(0.7, 1.1), seat: [x, z] }, { at: node, act: s.role === 'scout' ? 'read' : 'drink', time: 30, span: span(0.8, 1.4), seat: [x, z] }, { at: n2, act: 'drink', time: 30, span: span(0.6, 1.1), seat: [u, v] }, { at: ['hall', 'barOut', 't2', 'doorIn'][i24 % 4]!, act: 'chat', time: 30, span: span(0.4, 0.8), stand: [[nodes.hall![0] + Math.sin(a0) * 0.9, nodes.hall![1] + 0.2 + Math.cos(a0) * 0.7]], face: [nodes.hall![0], nodes.hall![1]] }]; }
      case 'board': { const f: [number, number] = [-8.86, 5.19], p = nodes.notice!; return [{ at: 'notice', act: 'look', time: 20, span: span(0.35, 0.7), stand: [[p[0] + [-1.15, 1.35, -0.7][me % 3]!, p[1] + [0.35, 0.1, 1.5][me % 3]!]], face: f }, { at: 'notice', act: 'chat', time: 20, span: span(0.4, 0.8), stand: [[p[0] + [1.7, -1.5, 2.3][me % 3]!, p[1] + [0.9, 1.3, 2.1][me % 3]!]], face: [p[0] + 0.3, p[1] + 1.2] }, { at: 'notice', act: 'hang', time: 5, span: 0.09, stand: [[p[0] - 0.15, p[1] - 0.25]], face: f }, { at: 'turnoff', act: 'lean', time: 20, span: span(0.3, 0.6), face: [nodes.turnoff![0] - 1, nodes.turnoff![1] + 4] }]; }
      case 'square': { const p = (k: number): Task => { const n = `p${(k + (s.team ?? 7) * 3) % 8}`, [x, z] = nodes[n]!; return { at: n, act: 'chat', time: 20, span: span(0.5, 0.9), stand: [free(x, z, 0.85, a0 + me * 2.1, [x, z])], face: [x, z] }; }, stall = [...city.placed].filter((q) => q.kind === 'stall')[(i24 * 5) % 7]!, a = (stall.yaw * Math.PI) / 180, [sx, sz] = [stall.x + Math.sin(a) * 1.5 + Math.cos(a) * (me - 1) * 0.6, stall.z + Math.cos(a) * 1.5 - Math.sin(a) * (me - 1) * 0.6], near = Array.from({ length: 8 }, (_, k) => `p${k}`).reduce((u, v) => (Math.hypot(nodes[u]![0] - sx, nodes[u]![1] - sz) < Math.hypot(nodes[v]![0] - sx, nodes[v]![1] - sz) ? u : v)); return [p(0), { at: near, act: 'buy', time: 20, span: span(0.3, 0.6), stand: [[sx, sz]], face: [stall.x, stall.z] }, { ...p(me + 1), act: r.pick(['snack', 'look', 'stretch'] as const) }]; }
      case 'gate': { const [x, z] = nodes.g3!, g = GATES[3]!, p = free(x + 3, z + (me - 1) * 0.4, 0.9 + 0.5 * me, a0, [x + 2, z]); return [{ at: 'g3', act: s.role === 'shield' ? 'guard' : 'look', time: 20, span: span(0.4, 0.7), stand: [p], face: [g.x + g.out[0] * 12, g.z] }, { at: 'g3', act: 'chat', time: 20, span: span(0.5, 0.9), stand: [p], face: [x + 3, z] }, { at: 'g3', act: r.pick(['crouch', 'stretch'] as const), time: 20, span: span(0.2, 0.35), stand: [p], face: [x + 3, z] }]; }
      case 'yard': { const k = me % 3; return [{ at: yard.node, act: 'drill', time: 20, span: span(0.5, 0.9), stand: [yard.stands[k]!], face: yard.posts[k]! }, { at: yard.node, act: r.pick(['look', 'stretch', 'snack'] as const), time: 20, span: span(0.2, 0.4), stand: [free(yard.x, yard.z, 1.9, yard.yaw + 1.9 - k * 1.5, [yard.x, yard.z])], face: yard.posts[(k + 1) % 3]! }]; }
      case 'forge': { const q = city.rooms.find((o) => o.name === '三聲鐵砧')!, l = nook.shelves.get(q.id) ?? [], f = l[me % Math.max(1, l.length)]; return [{ at: `t${q.id}`, act: 'buy', time: 20, span: span(0.5, 0.8), ...(f ? { stand: [f.at], face: f.face } : { face: [q.till![0], q.till![2]] }) }]; }
    }
  };
  const rows = s.team === null ? LONE[SHIFT[s.body] ?? 2]! : DAYS[s.team]!, plans: Plan[] = [], home: Task = { at: c.home.node, act: 'home', time: 200 }, bed = 21.6 + (i24 % 5) * 0.25;
  plans.push({ from: 0, tasks: [home] });
  for (const q of rows) {
    if (q[1] !== 'out') { plans.push({ from: q[0], tasks: at(q[1]), sure: true }); continue; }
    const { gate, to, back } = q[2], g = outland.gates[gate]!, [x, z] = nodes[g]!, o = GATES[gate]!, camp = outland.camps.find((p) => p.id === to);
    // 先在門邊等齊，再一起走；回來也先在門口停一下
    plans.push({ from: q[0] - 0.35, tasks: [{ at: g, act: 'look', time: 20, stand: [[x - o.out[0] * 1.2 + o.out[1] * (me - 1) * 0.8, z - o.out[1] * 1.2 + o.out[0] * (me - 1) * 0.8]], face: [x + o.out[0] * 9, z + o.out[1] * 9] }], sure: true });
    const row = outland.trail.find((t) => t.some((n) => Math.hypot(nodes[n]![0] - -120, nodes[n]![1] - 6) < 8)) ?? outland.trail[0]!, far = camp ? camp.node : row.reduce((a, b) => (Math.hypot(nodes[a]![0] + 120, nodes[a]![1] - 6) < Math.hypot(nodes[b]![0] + 120, nodes[b]![1] - 6) ? a : b)), [u, v] = nodes[far]!;
    plans.push({ from: q[0], tasks: [...(camp && camp.seats[me] ? [{ at: far, act: 'sit' as const, time: 20, span: 0.6, seat: camp.seats[me]! }] : []), { at: far, act: (['look', 'crouch', 'chop'] as const)[me % 3]!, time: 20, span: 0.7, stand: [ring(u, v, 2.4, me * 2.1 + 0.5)], face: ring(u, v, 9, me * 2.1 + 0.5) }] });
    plans.push({ from: back, tasks: [{ at: g, act: 'chat', time: 20, span: 0.25, stand: [[x - o.out[0] * 2 + o.out[1] * (me - 1) * 0.8, z - o.out[1] * 2 + o.out[0] * (me - 1) * 0.8]], face: [x, z] }, ...(gate === 3 ? at('gate') : at('square'))] });
  }
  plans.push({ from: bed, tasks: [home], sure: true });
  if (asks?.length && s.team === null) {
    const roads = Object.keys(nodes).filter((n) => !/^(d|i|t[a-z]|o)/.test(n) || n === 't1' || n === 't2');
    const mine = asks.filter((q) => q.from >= 4 && q.from < bed).map((q): Plan => { const inn = Math.hypot(q.x, q.z) < 6; if (inn) return { from: q.from, tasks: at('inn'), sure: true }; if (Math.hypot(q.x + 8, q.z - 6) < 4) return { from: q.from, tasks: at('board'), sure: true }; if (Math.hypot(q.x - 11, q.z + 62) < 5) return { from: q.from, tasks: at('yard'), sure: true }; if (Math.hypot(q.x - 78, q.z - 33) < 18) return { from: q.from, tasks: at('square'), sure: true }; const room = city.rooms.find((o) => q.x > o.x0 && q.x < o.x1 && q.z > o.z0 && q.z < o.z1); if (room && nodes[`t${room.id}`]) return { from: q.from, tasks: [{ at: `t${room.id}`, act: 'buy', time: 20, span: 0.8 }], sure: true }; const n = roads.reduce((a, b) => (Math.hypot(nodes[a]![0] - q.x, nodes[a]![1] - q.z) < Math.hypot(nodes[b]![0] - q.x, nodes[b]![1] - q.z) ? a : b)), [x, z] = nodes[n]!; return { from: q.from, tasks: [{ at: n, act: 'look', time: 20, span: 0.6, stand: [free(x, z, 0.9, a0, [x, z])], face: [q.x, q.z] }, { at: n, act: 'chat', time: 20, span: 0.6, stand: [free(x, z, 1.2, a0 + 2, [x, z])], face: [x, z] }], sure: true }; });
    if (mine.length) return { plans: [{ from: 0, tasks: [home] }, ...mine, { from: bed, tasks: [home], sure: true }], work: '城裡城外', bed };
  }
  return { plans: plans.sort((a, b) => a.from - b.from), work: s.team === null ? '城裡城外' : '跟著小隊出城', bed };
}
/** 教頭的一天：初流就站在場邊，中午吃點東西，天暗了才走。 */
export function coachDay(city: City, c: Citizen): { plans: Plan[]; work: string; bed: number } {
  const y = yardOf(city), home: Task = { at: c.home.node, act: 'home', time: 200 }, face = y.posts[1]!, stand = [y.coach];
  return { plans: [{ from: 0, tasks: [home] }, { from: 6.3, tasks: [{ at: y.node, act: 'guard', time: 20, span: 0.7, stand, face }, { at: y.node, act: 'tell', time: 20, span: 0.4, stand, face }, { at: y.node, act: 'drill', time: 20, span: 0.3, stand, face }], sure: true }, { from: 18.6, tasks: [home], sure: true }], work: '操練場', bed: 22 };
}

/** 每天都坐同一個位子的人：木枝跟你同一天醒來，只有餘燈窗邊那張椅子像是在等他。 */
export const REGULAR = { body: 'n401', seat: [-2.5, 2.61] as [number, number] };
export function regularDay(d: { plans: Plan[]; work: string; bed: number }): { plans: Plan[]; work: string; bed: number } { const sit: Task = { at: 't1', act: 'sit', time: 60, span: 2, seat: REGULAR.seat }; return { ...d, work: '餘燈', plans: [...d.plans.filter((p) => p.from < 5.8), { from: 6.6, tasks: [sit, { ...sit, act: 'feast' }], sure: true }, ...d.plans.filter((p) => p.from > 18.4)] }; }

// ---------------------------------------------------------------- 同行
/** 跟你一起走的人。fight 之後由戰鬥接手，這裡只管走路、等待與閒話。 */
export interface Mate { id: string; r: Resident; mode: 'follow' | 'wait'; /** 離你多遠、偏哪一邊、走多快：每個人不同。 */ gap: number; side: number; pace: number; /** 走到你的第幾個腳印。 */ at: number; /** 多久後想說話。 */ hush: number; lost: number; /** 0–100，戰鬥用。 */ hp: number }
/** 閒話的時機：畫面依這個去翻他的台詞。 */
export interface Aside { id: string; k: FellowMoment }
const STRIDE = 0.8;
export class Company {
  readonly mates: Mate[] = []; readonly said: Aside[] = [];
  /** 戰鬥的接點：回傳 true 表示這一步他正在打，不要帶他走。位置寫在 `mate.r.pos`、面向 `mate.r.yaw`，血量 `mate.hp`。 */
  fight: ((m: Mate, dt: number) => boolean) | null = null;
  /** 他不肯去的地方（圓）。由畫面依內容填。 */
  shuns = new Map<string, { x: number; z: number; r: number }[]>();
  private steps: [number, number, number][] = []; private base = 0; private still = 0; private out = false; private quiet = 20;
  constructor(private readonly town: Town) { this.out = town.outside; }
  get(id: string): Mate | undefined { return this.mates.find((m) => m.id === id); }
  join(id: string): boolean {
    const r = this.town.residents.find((q) => q.id === id); if (!r || this.get(id) || this.mates.length >= 3) return false;
    const y = r.pos[1], n = Number(id.slice(1)) || 0, p = this.town.player.pos; r.borrow([r.pos[0], r.pos[2]], 'idle', [p[0], p[2]]); r.pos[1] = y;
    this.mates.push({ id, r, mode: 'follow', gap: 1.9 + this.mates.length * 1.15 + (n % 4) * 0.12, side: (n % 2 ? 1 : -1) * (0.45 + (n % 5) * 0.08), pace: 0.94 + (n % 7) * 0.02, at: this.base + this.steps.length, hush: 9 + (n % 6) * 3, lost: 0, hp: 100 }); this.said.push({ id, k: 'ready' }); return true;
  }
  leave(id: string): void { const i = this.mates.findIndex((m) => m.id === id); if (i < 0) return; const m = this.mates.splice(i, 1)[0]!; m.r.release((x, z) => this.near(x, z)); }
  halt(id: string, on: boolean): void { const m = this.get(id); if (!m) return; m.mode = on ? 'wait' : 'follow'; if (on) m.r.cast!.pace = 0; else m.at = this.base + this.steps.length; }
  private near(x: number, z: number): string { const n = this.town.ground.map.nodes, l = Object.keys(n).filter((k) => /^[rogpk]\d/.test(k) || ['plaza', 'middle', 'well', 'notice', 'hall'].includes(k)); return l.reduce((a, b) => (Math.hypot(n[a]![0] - x, n[a]![1] - z) < Math.hypot(n[b]![0] - x, n[b]![1] - z) ? a : b)); }
  /** 腳印：你走過的地方，他們一定走得過去。 */
  private tread(): void {
    const p = this.town.player; if (p.mode !== 'walk' || !p.ground) return; const l = this.steps.at(-1); if (l && Math.hypot(l[0] - p.pos[0], l[1] - p.pos[2]) < STRIDE) return;
    // 一下子換了地方：舊腳印接不上，全部丟掉
    if (l && Math.hypot(l[0] - p.pos[0], l[1] - p.pos[2]) > 9) { this.base += this.steps.length; this.steps.length = 0; for (const m of this.mates) if (m.mode === 'follow') { m.at = this.base; m.lost = 99; } }
    this.steps.push([p.pos[0], p.pos[2], p.pos[1]]); if (this.steps.length > 160) { this.steps.shift(); this.base++; }
  }
  step(dt: number): void {
    const t = this.town, p = t.player, fast = Math.hypot(p.vel[0], p.vel[2]); this.tread(); this.still = fast > 0.3 ? 0 : this.still + dt; this.quiet -= dt;
    if (t.outside !== this.out) { this.out = t.outside; if (!this.out && this.mates[0]) this.say(this.mates[Math.floor(t.rng.next() * this.mates.length)]!, 'home'); }
    for (const [i, m] of this.mates.entries()) {
      const r = m.r, c = r.cast; if (!c) { m.r.borrow([r.pos[0], r.pos[2]], 'idle', [p.pos[0], p.pos[2]]); continue; } if (this.fight?.(m, dt)) continue;
      const far = Math.hypot(r.pos[0] - p.pos[0], r.pos[2] - p.pos[2]); c.face = [p.pos[0], p.pos[2]];
      if (m.mode === 'wait') { c.pace = 0; c.act = this.still > 6 ? 'lean' : 'look'; continue; }
      // 不肯去的地方：在邊上停下來，說一句，等你出來
      const no = this.shuns.get(m.id)?.some((s) => Math.hypot(s.x - p.pos[0], s.z - p.pos[2]) < s.r); if (no) { if (c.pace || c.act !== 'guard') this.say(m, 'refuse', true); c.pace = 0; c.act = 'guard'; m.at = this.base + this.steps.length; continue; }
      const end = this.base + this.steps.length - 1, need = Math.round(m.gap / STRIDE); m.at = Math.max(m.at, this.base);
      while (m.at < end - 1) { const s = this.steps[m.at - this.base]!; if (Math.hypot(s[0] - r.pos[0], s[1] - r.pos[2]) > 1.1) break; m.at++; }
      const left = end - m.at - need, k = Math.min(Math.max(m.at, end - need), m.at + 3) - this.base, s = this.steps[Math.max(0, k)], q = this.steps[Math.max(0, k - 1)];
      if (s && (left > 0 || far > m.gap + 1.2)) {
        const dx = q ? s[0] - q[0] : 0, dz = q ? s[1] - q[1] : 0, l = Math.hypot(dx, dz) || 1, o = left > 6 ? 0 : m.side, goal: [number, number] = [s[0] + (dz / l) * o, s[1] - (dx / l) * o], [u, w] = t.ground.push(...goal, s[2], 1.5, 0.3); c.goal = Math.hypot(u - goal[0], w - goal[1]) > 0.1 ? [s[0], s[1]] : goal;
        c.pace = Math.min(7.2, Math.max(1.1, fast * m.pace * 0.96) + Math.max(0, left) * 0.55); c.act = 'idle';
      } else { c.pace = 0; c.act = this.still > 9 ? (['stoop', 'look', 'snack'] as const)[i % 3]! : 'idle'; }
      // 你爬上牆、飛走、或他卡住了：等你離得夠遠，或看不見他的時候，從後面趕上來
      const ahead = -Math.sin(this.yaw) * (r.pos[0] - p.pos[0]) - Math.cos(this.yaw) * (r.pos[2] - p.pos[2]); m.lost = far > 14 || Math.abs(r.pos[1] - p.pos[1]) > 6 ? m.lost + dt : 0;
      if (m.lost > 3.5 && p.ground && this.steps.length > 3 && (ahead < 0 || far > 40)) { const b = this.steps[Math.max(0, this.steps.length - 1 - need - 3)]!; r.pos = [b[0], b[2], b[1]]; m.at = end - need - 2; m.lost = 0; }
      if (fast > 0.6) m.hush -= dt; if (m.hush < 0) { m.hush = 42 + t.rng.next() * 40; this.say(m, 'road'); }
    }
    if (this.still > 22 && this.still - dt <= 22 && this.mates[0]) this.say(this.mates[Math.floor(t.rng.next() * this.mates.length)]!, 'rest');
  }
  /** 你看著哪裡。由畫面填。 */
  yaw = 0;
  /** 兩個人不搶話。 */
  private say(m: Mate, k: FellowMoment, now = false): void { if (!now && this.quiet > 0) return; this.quiet = 14; this.said.push({ id: m.id, k }); }
}
