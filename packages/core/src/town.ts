import { floorIn, hollowNear } from './hollow.ts';
import type { Citizen } from './citizens.ts';
import type { Room } from './city.ts';
import { roam, rover, stand } from './roam.ts';
import { Rng } from './rng.ts';
import { toTitan, newTitan, fromTitan, stepTitan, titanField, titanTop, type Titan } from './titan.ts';
import { beyond, field, outward } from './wild.ts';
import { isDeep, passage } from './deep.ts';
import { burrow, Yesterday, type Echo } from './old.ts';
import { barred, CROWN, DOOR, inSpire, Spire, threshold, type Stir } from './spire.ts';
import { stormAt, wetAt, type Storm } from './storm.ts';
import { clamp, turn, type V3 } from './vec.ts';

/** 街角的規則：走動、碰撞、門、座位、居民作息、時間與天氣。畫面只讀取結果。 */
export interface Spot { kind: string; pos: V3; yaw: number; id?: string; use?: string; model?: string; h?: number; w?: number; room?: string; indoor?: boolean; up?: boolean; tall?: boolean; sleep?: boolean }
export interface TownMap {
  /** 中心 x、y、z，半邊長 x、y、z，角度。 */
  solids: number[][];
  spots: Spot[];
  floors: { x0: number; x1: number; z0: number; z1: number; y: number; s: string; turn?: [number, number, number, number, number, number]; /** 沿著自己的前後方向，每公尺升高多少。 */ tilt?: number; /** 從低處也跨得上來的高度：水裡的人踩上步道。 */ lip?: number }[];
  /** 地勢；省略時為平地。 */
  land?: (x: number, z: number) => number;
  ramps: { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; s: string; axis?: 'x' }[];
  doors: { id: string; model: string; pos: V3; yaw: number; w: number; open: number }[];
  nodes: Record<string, [number, number]>;
  edges: [string, string][];
  plants: [string, number, number, number, number, number][];
  inside: { x0: number; x1: number; z0: number; z1: number; top: number };
  bounds: { x0: number; x1: number; z0: number; z1: number };
}
export type Weather = 'clear' | 'fog' | 'rain' | 'wind';
export const WEATHERS: Weather[] = ['clear', 'fog', 'rain', 'wind'];
export interface Stroll { x: number; z: number; yaw: number; pitch: number; sprint: boolean; crouch: boolean; jump: boolean; gust?: boolean }
export interface TownEvent { type: 'step-in' | 'step-out' | 'door' | 'greet' | 'excuse' | 'say' | 'weather' | 'lamp' | 'land' | 'sweep' | 'bell' | 'sit' | 'mug' | 'dawn' | 'climb' | 'leap' | 'glide' | 'fold' | 'bounce' | 'thud' | 'splash' | 'gust' | 'puff' | 'tired' | 'weary' | 'jump' | 'swoop'; id?: string; at?: V3; on?: boolean }

const STEP = 0.42, R = 0.27, RAD = Math.PI / 180;

const CELL = 5;
/** 依位置快速找出附近的東西。 */
class Grid<T> {
  private readonly cells = new Map<number, T[]>();
  add(item: T, x0: number, x1: number, z0: number, z1: number): void {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i * 4096 + j; const c = this.cells.get(k); if (c) c.push(item); else this.cells.set(k, [item]); }
  }
  at(x: number, z: number): readonly T[] { return this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? NONE; }
}
const NONE: never[] = [];

/** 平面可以轉向：先換到它自己的座標再比較。 */
function on(f: TownMap['floors'][number], x: number, z: number): boolean {
  if (!f.turn) return x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1;
  const [cx, cz, c, s, hw, hd] = f.turn, dx = x - cx, dz = z - cz;
  return Math.abs(c * dx - s * dz) <= hw && Math.abs(s * dx + c * dz) <= hd;
}

/** 斜的平面在這一點多高。 */
const lift = (f: TownMap['floors'][number], x: number, z: number): number => (f.tilt && f.turn ? f.y + f.tilt * (f.turn[3] * (x - f.turn[0]) + f.turn[2] * (z - f.turn[1])) : f.y);

interface Solid { x: number; y: number; z: number; hx: number; hy: number; hz: number; c: number; s: number }
const solid = ([x, y, z, hx, hy, hz, a]: number[]): Solid => ({ x: x!, y: y!, z: z!, hx: hx!, hy: hy!, hz: hz!, c: Math.cos(a! * RAD), s: Math.sin(a! * RAD) });
function enter(g: Grid<Solid>, s: Solid): void { const ex = Math.abs(s.c) * s.hx + Math.abs(s.s) * s.hz + 0.7, ez = Math.abs(s.s) * s.hx + Math.abs(s.c) * s.hz + 0.7; g.add(s, s.x - ex, s.x + ex, s.z - ez, s.z + ez); }
export class Ground {
  readonly solids: Solid[];
  private readonly near = new Grid<Solid>();
  /** 當天才擺出來的東西。 */
  private loose: Solid[] = [];
  private extra = new Grid<Solid>();
  private readonly decks = new Grid<TownMap['floors'][number]>();
  private readonly slopes = new Grid<TownMap['ramps'][number]>();
  private readonly links = new Map<string, [string, number][]>();
  constructor(readonly map: TownMap) {
    this.solids = map.solids.map(solid);
    for (const s of this.solids) enter(this.near, s);
    for (const f of map.floors) this.decks.add(f, f.x0 - 0.3, f.x1 + 0.3, f.z0 - 0.3, f.z1 + 0.3);
    for (const f of map.ramps) this.slopes.add(f, f.x0, f.x1, f.z0, f.z1);
    const join = (a: string, b: string) => { const p = map.nodes[a], q = map.nodes[b]; if (!p || !q) throw new Error(`路線缺少節點 ${a} 或 ${b}`); const d = Math.hypot(p[0] - q[0], p[1] - q[1]); (this.links.get(a) ?? this.links.set(a, []).get(a)!).push([b, d]); };
    for (const [a, b] of map.edges) { join(a, b); join(b, a); }
  }

  /** 換掉當天的障礙物。 */
  swap(list: number[][]): void { this.loose = list.map(solid); this.extra = new Grid(); for (const s of this.loose) enter(this.extra, s); }
  private around(x: number, z: number): readonly Solid[] { const a = this.near.at(x, z), b = this.extra.at(x, z); return b.length ? [...a, ...b] : a; }
  private base(x: number, z: number): number { return this.map.land?.(x, z) ?? 0; }
  /** 腳下的高度：不超過一步的最高平面。 */
  height(x: number, z: number, y: number): number {
    let h = this.base(x, z); if (hollowNear(x, z)) h = floorIn(x, z, y, h);
    const top = y + STEP;
    for (const f of this.decks.at(x, z)) if (on(f, x, z)) { const v = lift(f, x, z); if (v <= top + (f.lip ?? 0)) h = Math.max(h, v); }
    for (const r of this.slopes.at(x, z)) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) {
      const v = r.y0 + (r.y1 - r.y0) * (r.axis === 'x' ? (x - r.x0) / (r.x1 - r.x0) : (z - r.z0) / (r.z1 - r.z0));
      if (v <= top) h = Math.max(h, v);
    }
    // 跳得上去的箱子與桶子也能站
    for (const s of this.around(x, z)) { const t = s.y + s.hy; if (t > h && t <= y + 0.12 && this.inside(s, x, z, 0.02)) h = t; }
    return h;
  }

  surface(x: number, z: number, y: number): 'wood' | 'stone' | 'grass' | 'dirt' {
    const g = this.base(x, z);
    for (const f of this.decks.at(x, z)) if (on(f, x, z) && Math.abs(y - lift(f, x, z)) < 0.3) return f.s as 'wood';
    for (const f of this.slopes.at(x, z)) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 && y > 0.1) return f.s as 'wood';
    if (y > g + 0.25) return 'wood';
    if (x > 13 || z < -6 || z > 24) return this.soil?.(x, z) ?? 'stone';
    if (z < 4.2 && !(x > 5.6 && x < 8.2)) return x < -5.6 ? 'grass' : 'dirt';
    return 'stone';
  }

  /** 城裡鋪面以外的地方：草地與泥土。 */
  soil?: (x: number, z: number) => 'grass' | 'dirt' | 'wood' | null;

  private inside(s: Solid, x: number, z: number, grow: number): boolean {
    const dx = x - s.x, dz = z - s.z;
    return Math.abs(s.c * dx - s.s * dz) < s.hx + grow && Math.abs(s.s * dx + s.c * dz) < s.hz + grow;
  }

  /** 把圓形的身體推出所有障礙物。 */
  push(x: number, z: number, y: number, tall: number, r: number, extra: readonly Solid[] = []): [number, number] {
    if (isDeep(x)) return [x, z];   // 根底沒有人蓋過東西
    const b = this.map.bounds;
    for (let k = 0; k < 3; k++) {
      let moved = false;
      const list = this.around(x, z);
      for (let n = 0; n < list.length + extra.length; n++) {
        const s = n < list.length ? list[n]! : extra[n - list.length]!;
        if (s.y + s.hy <= y + STEP * (s.hy * 2 > 0.5 ? 0.3 : 1) || s.y - s.hy >= y + tall) continue;
        const dx = x - s.x, dz = z - s.z, lx = s.c * dx - s.s * dz, lz = s.s * dx + s.c * dz;
        const qx = clamp(lx, -s.hx, s.hx), qz = clamp(lz, -s.hz, s.hz);
        let ox = lx - qx, oz = lz - qz;
        const d = Math.hypot(ox, oz);
        if (d >= r) continue;
        if (d > 1e-6) { ox *= (r - d) / d; oz *= (r - d) / d; }
        else {
          // 已經在裡面：走最短的出口
          const ax = s.hx - Math.abs(lx), az = s.hz - Math.abs(lz);
          if (ax < az) { ox = Math.sign(lx || 1) * (ax + r); oz = 0; } else { oz = Math.sign(lz || 1) * (az + r); ox = 0; }
        }
        x += s.c * ox + s.s * oz; z += -s.s * ox + s.c * oz;
        moved = true;
      }
      if (!moved) break;
    }
    return [clamp(x, b.x0 + r, b.x1 - r), clamp(z, b.z0 + r, b.z1 - r)];
  }

  /** 從 a 到 b 的直線是否沒有障礙物。 */
  clear(a: [number, number], b: [number, number], y: number, r: number): boolean {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15);
    let h = y;
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n;
      h = this.height(x, z, h);
      const [u, w] = this.push(x, z, h, 1.6, r);
      if (Math.hypot(u - x, w - z) > 0.06) return false;
    }
    return true;
  }

  /** 從某個節點沿路走得到的節點與距離，只算到 max 公尺。 */
  reach(from: string, max: number): Map<string, number> {
    const cost = new Map([[from, 0]]), rows: string[][] = [[from]];   // 以一公尺為一格排隊，不必排序
    for (let d = 0; d < rows.length; d++) for (const n of rows[d] ?? []) { const c = cost.get(n)!; if (Math.floor(c) !== d) continue; for (const [m, w] of this.links.get(n) ?? []) { const q = c + w; if (q <= max && q < (cost.get(m) ?? Infinity)) { cost.set(m, q); (rows[Math.floor(q)] ??= []).push(m); } } }
    return cost;
  }

  /** 最短路線。用二元堆積找下一個節點，整座城也只要一瞬間。 */
  route(from: string, to: string): string[] {
    const cost = new Map([[from, 0]]), back = new Map<string, string>(), heap: [number, string][] = [[0, from]], done = new Set<string>();
    while (heap.length) {
      const [c, n] = heap[0]!, last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) { const l = i * 2 + 1, m = l + 1 < heap.length && heap[l + 1]![0] < heap[l]![0] ? l + 1 : l; if (l >= heap.length || heap[m]![0] >= heap[i]![0]) break; [heap[i], heap[m]] = [heap[m]!, heap[i]!]; i = m; }
      }
      if (n === to) break;
      if (done.has(n)) continue;
      done.add(n);
      for (const [m, d] of this.links.get(n) ?? []) {
        if (c + d >= (cost.get(m) ?? Infinity)) continue;
        cost.set(m, c + d); back.set(m, n);
        heap.push([c + d, m]);
        for (let i = heap.length - 1; i > 0;) { const u = (i - 1) >> 1; if (heap[u]![0] <= heap[i]![0]) break; [heap[i], heap[u]] = [heap[u]!, heap[i]!]; i = u; }
      }
    }
    const out = [to];
    while (out[0] !== from) { const p = back.get(out[0]!); if (!p) return []; out.unshift(p); }
    return out;
  }
}

export type Doing = 'idle' | 'walk' | 'wipe' | 'sweep' | 'drink' | 'sit' | 'chat' | 'guard' | 'look' | 'play' | 'wave' | 'load' | 'nap' | 'home' | 'hammer' | 'pray' | 'fish' | 'read' | 'buy' | 'tend' | 'lute' | 'dance' | 'clap' | 'tell' | 'listen' | 'drill' | 'hang' | 'argue' | 'chop' | 'crouch' | 'feast' | 'paint' | 'cover' | 'doze' | 'write' | 'stretch' | 'lantern' | 'kite' | 'shelter' | 'lean' | 'snack' | 'stoop' | 'sleep' | 'draw';
/** 一段行程：走到某處、做某事、做多久。seat 為座位附近的座標；face 為面向的座標。 */
export interface Task { at: string; act: Doing; time: number; /** 做多久，以遊戲小時計；有寫就不看 time。一天變長或變短都成立。 */ span?: number; /** 提著水桶走路。 */ pail?: boolean; seat?: [number, number]; face?: [number, number]; carry?: boolean; run?: boolean; stand?: [number, number][]; cart?: boolean; /** 露天的事，下雨就散。 */ out?: boolean }
export interface Plan { from: number; tasks: Task[]; /** 到點之前就要到：依路程提早動身。 */ sure?: boolean }

const BAR: Task[] = [
  { at: 'bar', act: 'wipe', time: 14, face: [-2.4, 0] }, { at: 't1', act: 'chat', time: 8, face: [-2.5, 1.75] }, { at: 'bar', act: 'wipe', time: 10, face: [-2.0, 0] },
  { at: 't2', act: 'chat', time: 7, face: [2.75, 2.2] }, { at: 'bar', act: 'chat', time: 9, face: [-3.1, -0.3] },
];
const ROUND: Task[] = [
  { at: 'cart', act: 'load', time: 3, face: [-3.4, 13.9] }, { at: 'barOut', act: 'chat', time: 6, carry: true, face: [-2.2, -1.2] },
  { at: 'cart', act: 'load', time: 3, face: [-3.4, 13.9] }, { at: 'stall', act: 'chat', time: 5, carry: true, face: [9.3, 11.3] },
  { at: 'cart', act: 'load', time: 3, face: [-3.4, 13.9] }, { at: 'bakery', act: 'look', time: 5, carry: true, face: [-8.6, 17] },
  { at: 'bench', act: 'sit', time: 14, seat: [-2.4, 4.75] },
];
const PATROL: Task[] = [
  { at: 'gate', act: 'guard', time: 15, face: [-5, 9] }, { at: 'notice', act: 'look', time: 6, face: [-8.9, 5.1] }, { at: 'plaza', act: 'guard', time: 9, face: [1.6, 10.6] },
  { at: 'stall', act: 'chat', time: 6, face: [9.3, 11.3] }, { at: 'h3', act: 'guard', time: 7, face: [0, 10] }, { at: 'well', act: 'guard', time: 7, face: [0, 8] },
];
const PLAY: Task[] = [
  { at: 'well', act: 'look', time: 5, face: [-6.6, 10.4], run: true }, { at: 'bell', act: 'play', time: 7, face: [1.6, 10.6], run: true }, { at: 'tablet', act: 'look', time: 5, face: [5, 11.9], run: true },
  { at: 'gate', act: 'play', time: 4, face: [-13, 9], run: true }, { at: 'plaza', act: 'play', time: 8, face: [0.6, 3], run: true }, { at: 'bench', act: 'sit', time: 9, seat: [-3.4, 4.75] }, { at: 'garden', act: 'look', time: 7, face: [-9.5, 0], run: true },
];
/** 五名居民的一天。凝時街上人少，但餘燈一直有人。 */
export interface Life { home: string; speed: number; tall: number; plans: Plan[]; indoors?: string }
export const LIVES: Record<string, Life> = {
  heling: { home: 'bar', speed: 1.25, tall: 1.66, plans: [{ from: 0, tasks: [{ at: 'bar', act: 'wipe', time: 20, face: [-2.4, 0] }, { at: 't1', act: 'sit', time: 24, seat: [-1.7, 1.3] }] }, { from: 5, tasks: [{ at: 'sweep', act: 'sweep', time: 22, face: [-1.5, 8] }, { at: 'bar', act: 'wipe', time: 12, face: [-2.4, 0] }] }, { from: 8, tasks: BAR }, { from: 17.5, tasks: [{ at: 'doorOut', act: 'look', time: 7, face: [0.6, 3] }, ...BAR, ...BAR] }] },
  muchuan: { home: 'bar', speed: 1.1, tall: 1.7, plans: [{ from: 0, tasks: [{ at: 't1', act: 'nap', time: 60, seat: [-3.3, 1.3] }] }, { from: 6, tasks: [{ at: 'bench', act: 'sit', time: 30, seat: [-2.4, 4.75] }, { at: 'well', act: 'look', time: 7, face: [-6.6, 10.4] }] }, { from: 11, tasks: [{ at: 't1', act: 'drink', time: 60, seat: [-3.3, 1.3] }, { at: 'barOut', act: 'chat', time: 6, face: [-2.2, -1.5] }] }, { from: 15, tasks: [{ at: 'middle', act: 'look', time: 8, face: [1, 20] }, { at: 'bench', act: 'chat', time: 26, seat: [-3.4, 4.75] }] }, { from: 18, tasks: [{ at: 't1', act: 'drink', time: 90, seat: [-3.3, 1.3] }] }] },
  zhudan: { home: 'cart', speed: 1.45, tall: 1.78, plans: [{ from: 0, tasks: [{ at: 't2', act: 'nap', time: 60, seat: [2.0, 2.2] }] }, { from: 6, tasks: ROUND }, { from: 18.5, tasks: [{ at: 't2', act: 'drink', time: 60, seat: [2.0, 2.2] }, { at: 'barOut', act: 'chat', time: 7, face: [-2.2, -1.5] }] }] },
  yadou: { home: 'well', speed: 1.5, tall: 1.16, plans: [{ from: 0, tasks: [{ at: 't1', act: 'nap', time: 90, seat: [-2.5, 2.6] }] }, { from: 6.5, tasks: PLAY }, { from: 19, tasks: [{ at: 't1', act: 'sit', time: 60, seat: [-2.5, 2.6] }] }] },
  azhen: { home: 'gate', speed: 1.3, tall: 1.76, plans: [{ from: 0, tasks: PATROL }, { from: 12, tasks: [{ at: 'barOut', act: 'drink', time: 40, seat: [-1.3, -0.3] }] }, { from: 13.5, tasks: PATROL }, { from: 20, tasks: [...PATROL.slice(0, 3), { at: 'doorOut', act: 'guard', time: 12, face: [0, 9] }] }] },
};

export class Resident {
  pos: V3; yaw = 0; speed = 0;
  act: Doing = 'idle'; t = 0;
  path: [number, number][] = [];
  task!: Task; seat: number | null = null;
  /** 尚未計算的時間。 */
  owed = 0;
  talking = 0; hail = 0; asked = 0;
  /** 正在跟誰聊天；cool 為聊完後多久才會再找人聊。 */
  mate: Resident | null = null; cool = 0; private before: Doing = 'idle';
  /** 打算站著的位置。 */
  claim: [number, number] | null = null;
  /** 正在看玩家的程度，0 到 1。 */
  notice = 0;
  private node: string; private index = -1; private plan = -1; private stuck = 0; private wait = 0; private aside = 0; private voice = 0; private crowd = 0;

  /** 走路時偏離路中央的距離，避免所有人走同一條線。 */
  private readonly lane: number;
  private from: [number, number][] = [];

  constructor(readonly id: string, private readonly town: Town, readonly life: Life = LIVES[id]!) {
    this.node = life.home;
    this.lane = id in LIVES ? 0 : town.rng.range(-0.62, 0.62);
    const [x, z] = town.ground.map.nodes[this.node]!;
    this.pos = [x, town.ground.height(x, z, 0.4), z];
  }
  /** 被路上的事叫走：站在某處做某個動作，或直接走向某一點。 */
  private spun: number | null = null; private check = 0; private stops = new Map<[number, number], string>();
  /** 照時刻與路程，現在該做哪一段。 */
  private due(): number {
    const plans = this.life.plans, h = this.town.hour, n = plans.length; let p = plans.findLastIndex((q) => h >= q.from); if (p < 0) p = n - 1;
    const k = (p + 1) % n, next = plans[k]!; if (k === p || !next.sure) return p;
    const left = (next.from - h + 24) % 24, [x, z] = this.town.ground.map.nodes[next.tasks[0]!.at]!, trip = Math.min(4, ((Math.hypot(x - this.pos[0], z - this.pos[2]) * 1.5) / this.life.speed) * this.town.rate);
    return left < trip || (this.plan === k && left < 5) ? k : p;
  }
  /** 走到一半改變主意：從下一個路口轉出去。最後幾步不改。 */
  private halt(): boolean {
    if (!this.path.length) return true; const i = this.path.findIndex((p) => this.stops.has(p)); if (i < 0) return false;
    this.node = this.stops.get(this.path[i]!)!; this.from = this.path.slice(0, i + 1); return true;
  }
  /** 有人敲門：到門口站一會兒。 */
  answer(at: [number, number], face: [number, number], time: number): void { if (!this.away) return; this.task = { at: this.node, act: 'chat', time, face }; this.act = 'chat'; this.t = 0; this.yaw = Math.atan2(face[0] - at[0], face[1] - at[1]); this.pos = [at[0], this.town.ground.height(at[0], at[1], this.pos[1] + 0.3), at[1]]; }
  /** 退回屋裡。 */
  retire(): void { const [x, z] = this.town.ground.map.nodes[this.node]!; this.task = { at: this.node, act: 'home', time: 200 }; this.act = 'home'; this.pos = [x, this.town.ground.height(x, z, this.pos[1] + 0.3), z]; this.path = []; this.talking = this.asked = 0; }
  /** 被撞得退開一步。 */
  shove(dx: number, dz: number): void { if (this.seat !== null || this.cast || this.away) return; const [x, z] = this.town.ground.push(this.pos[0] + dx, this.pos[2] + dz, this.pos[1], 1.5, 0.22); this.pos = [x, this.town.ground.height(x, z, this.pos[1]), z]; }
  /** 半夜被吵醒：下床，或從樓上下來看看。 */
  wake(node: string, at: [number, number], time: number): void {
    if (this.cast || this.path.length) return; const p: [number, number] = this.away ? at : [this.pos[0], this.pos[2]]; this.node = node; this.from = []; this.task = { at: node, act: 'look', time, stand: [at] }; this.act = 'look'; this.t = 0;
    this.pos = [p[0], this.town.ground.height(p[0], p[1], this.pos[1] + 0.3), p[1]]; this.path = Math.hypot(p[0] - at[0], p[1] - at[1]) > 0.1 ? [at] : []; if (this.path.length) this.act = 'walk';
  }
  cast: { goal: [number, number]; act: Doing; face: [number, number] | null; pace: number; /** 在馱山獸身上的位置。 */ ride?: [number, number] } | null = null;
  borrow(at: [number, number], act: Doing, face: [number, number]): void {
    this.part(); if (this.seat !== null) { const s = this.town.seats[this.seat]!; if (s.by === this.id) s.by = null; this.seat = null; }
    this.path = []; this.from = []; this.stops.clear(); this.claim = null; this.asked = 0; this.owed = 0; this.task = { at: this.node, act, time: 9e9 }; this.act = act; this.pos = [at[0], stand(at[0], at[1], 400), at[1]]; this.cast = { goal: at, act, face, pace: 0 };
  }
  release(near: (x: number, z: number) => string): void { if (!this.cast) return; this.cast = null; this.node = near(this.pos[0], this.pos[2]); this.plan = -1; this.choose(); }
  private play(dt: number): void {
    const ride = this.cast!.ride;
    if (ride) {
      // 跟著馱山獸走；一天裡會換位置、換事情做
      const t = this.town, hour = t.hour, k = Math.floor((hour * 1.5) % 5), spot = ([[-1.6, 1.6], [0.4, 5.6], [-3.9, -1.4], [3.4, -2.2], [-0.4, -5]] as const)[k]!, dx = spot[0] - ride[0], dz = spot[1] - ride[1], l = Math.hypot(dx, dz), go = l > 0.12 && this.asked <= 0 ? Math.min(0.9, l * 2) : 0;
      if (go) { ride[0] += (dx / l) * go * dt; ride[1] += (dz / l) * go * dt; }
      const p = fromTitan(t.titan, [ride[0], 40, ride[1]]), y = titanTop(t.titan, p[0], p[2], 400), me = t.player.pos; this.t += dt; this.speed = go; this.pos = [p[0], y, p[2]]; this.yaw += t.titan.yaw - (this.spun ?? t.titan.yaw); this.spun = t.titan.yaw;
      this.act = go ? 'walk' : this.asked > 0 ? 'chat' : (['idle', 'look', 'sweep', 'crouch', 'stretch'] as const)[k]!;
      this.face(go ? t.titan.yaw + Math.atan2(dx, dz) : this.asked > 0 || Math.hypot(me[0] - p[0], me[2] - p[2]) < 4 ? Math.atan2(me[0] - p[0], me[2] - p[2]) : t.titan.yaw + k, dt, 4); return;
    }
    const c = this.cast!, gx = c.goal[0] - this.pos[0], gz = c.goal[1] - this.pos[2], g = Math.hypot(gx, gz); this.t += dt;
    const want = c.pace > 0 && g > 0.25 ? Math.min(c.pace, g * 3) : 0; this.speed += (want - this.speed) * Math.min(1, dt * 6);
    if (want > 0) {
      this.act = 'walk'; this.face(Math.atan2(gx, gz), dt, 7); let x = this.pos[0] + Math.sin(this.yaw) * this.speed * dt, z = this.pos[2] + Math.cos(this.yaw) * this.speed * dt;
      const y = this.pos[1], d = field(x, y + 0.9, z); if (d < 0.35) { const n = outward(x, y + 0.9, z), l = Math.hypot(n[0], n[2]); if (l > 0.2) { x += (n[0] / l) * (0.35 - d); z += (n[2] / l) * (0.35 - d); } }
      [x, z] = this.town.ground.push(x, z, y, 1.5, 0.22); this.pos = [x, Math.max(stand(x, z, y + 0.6), this.town.ground.height(x, z, y)), z];
    } else { this.speed = 0; this.act = this.asked > 0 ? 'chat' : c.act; const p = this.town.player.pos; if (this.asked > 0) this.face(Math.atan2(p[0] - this.pos[0], p[2] - this.pos[2]), dt, 5); else if (c.face) this.face(Math.atan2(c.face[0] - this.pos[0], c.face[1] - this.pos[2]), dt, 4); }
  }
  /** 在家裡，看不到也碰不到。 */
  get away(): boolean { return !this.cast && this.act === 'home' && this.path.length === 0; }
  /** 正在拉推車。 */
  get hauling(): boolean { return this.task?.cart === true && this.act === 'walk' && this.path.length > 0; }
  get carry(): boolean { return this.task.carry === true && this.act === 'walk'; }
  /** 手邊這件事做幾秒。 */
  private get length(): number { return this.task.span ? this.task.span / Math.max(1e-4, this.town.rate) : this.task.time; }
  get seated(): boolean { return this.seat !== null && this.path.length === 0; }

  /** 可以停下來聊天：站著閒聊，或是空著手慢慢走。 */
  get idleTalk(): 'stand' | 'pass' | null {
    if (this.cast || !this.lane || this.mate || this.cool > 0 || this.asked > 0 || !this.task || this.task.out || this.seated) return null;
    return this.act === 'chat' ? 'stand' : this.act === 'walk' && this.path.length > 1 && !this.task.run && !this.task.carry && !this.task.cart && this.speed > 0.4 ? 'pass' : null;
  }
  meet(o: Resident): void { this.mate = o; this.before = this.act; this.act = 'chat'; }
  part(): void { if (!this.mate) return; this.mate = null; this.cool = 45 + this.town.rng.next() * 40; this.act = this.before; }
  /** 帶傘出門的人。 */
  get brolly(): boolean { return this.lane !== 0 && Math.abs(this.lane * 1000) % 10 < 5; }
  /** 新的一天：重新挑行程。昨天的座位可能已經收走。 */
  renew(fixed: number): void { if (this.cast) return; this.part(); if (this.seat !== null && this.seat >= fixed) { this.seat = null; this.path = []; } this.plan = -1; if (this.task?.out) { this.from = []; this.choose(); } }
  private at(h: number): number { const p = this.life.plans.findLastIndex((q) => h >= q.from); return p < 0 ? this.life.plans.length - 1 : p; }
  /** 依時間挑選行程；天氣不好時，戶外閒坐的人會進屋。 */
  private choose(): void {
    const p = this.lane ? this.due() : this.at(this.town.hour);
    if (p !== this.plan) { this.plan = p; this.index = -1; }
    const list = this.life.plans[p]!.tasks;
    // 下雨時，露天的事先散了，找最近的屋簷躲
    if (this.lane && this.town.rain > 0.35 && (list[(this.index + 1) % list.length]!.out || (!this.brolly && !/^t/.test(list[(this.index + 1) % list.length]!.at) && ['chat', 'look', 'play', 'lean', 'snack', 'stoop'].includes(list[(this.index + 1) % list.length]!.act)))) { this.go({ at: this.town.eaves(this.pos), act: 'shelter', time: 14, run: true }); return; }
    for (let k = 0; k < list.length; k++) {
      this.index = (this.index + 1) % list.length;
      const q = list[this.index]!;
      if (this.town.rain > 0.3 && (q.at === 'bench' || (this.lane !== 0 && q.act === 'sit' && !/^t/.test(q.at)))) continue;
      if (q.seat && this.town.seatAt(q.seat) === null) continue;
      break;
    }
    this.go(list[this.index]!);
  }
  go(task: Task): void {
    // 接著做同一件事，就留在原地
    if (this.task && !this.path.length && task.at === this.task.at && task.act === this.task.act && JSON.stringify(task.stand) === JSON.stringify(this.task.stand) && !task.seat) { this.task = task; this.t = 0; return; }
    if (this.seat !== null) { const s = this.town.seats[this.seat]!; s.by = null; this.seat = null; }
    this.task = task;
    const nodes = this.town.ground.map.nodes, way = this.town.ground.route(this.node, task.at);
    this.path = way.map((n): [number, number] => [nodes[n]![0], nodes[n]![1]]);
    if (this.lane) this.path = this.path.map((p, i) => {
      const n = way[i]!, a = this.path[i - 1], b = this.path[i + 1];
      if (!/^[ro]\d/.test(n) || !a || !b) return p;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / d) * this.lane, p[1] + ((b[0] - a[0]) / d) * this.lane];
    });
    this.stops.clear(); if (this.lane) this.path.forEach((p, i) => this.stops.set(p, way[i]!));
    // 同一個地方已經有人，就站到旁邊
    const spot = this.lane && !task.seat && !task.out && task.act !== 'tend' && task.act !== 'home' && task.act !== 'sleep' ? this.town.spare(this, task.stand?.at(-1) ?? nodes[task.at]!, task.face) : null;
    this.claim = spot ?? task.stand?.at(-1) ?? nodes[task.at]!;
    // 從櫃檯後面走出來，要照原路
    if (this.from.length) { this.path.unshift(...this.from); this.from = []; }
    if (task.stand) { this.path.push(...task.stand); this.from = task.stand.slice(0, -1).reverse(); }
    if (spot) { if (task.stand || this.path.length > 1) this.path.pop(); this.path.push(spot); }
    if (this.path.length > 1 && Math.hypot(this.pos[0] - this.path[0]![0], this.pos[2] - this.path[0]![1]) < 0.4) this.path.shift();
    if (task.seat) {
      const i = this.town.seatAt(task.seat);
      if (i !== null) { this.seat = i; this.town.seats[i]!.by = this.id; const s = this.town.seats[i]!; this.path.push([s.pos[0], s.pos[2]]); }
    }
    this.node = task.at;
    this.act = 'walk'; this.t = 0;
  }

  step(dt: number): void {
    const town = this.town, p = town.player;
    if (!this.task) this.choose();
    // 到了下一段的時間就動身，不用等手邊的事做完
    if (this.lane && !this.cast && !this.mate && this.asked <= 0 && (this.check -= dt) < 0) { this.check = 1 + Math.abs(this.lane); if (this.due() !== this.plan && this.halt()) this.choose(); }
    if (this.away) { this.t += dt; if (this.t > this.length) this.choose(); return; }
    this.t += dt; this.talking = Math.max(0, this.talking - dt); this.hail = Math.max(0, this.hail - dt); this.asked = Math.max(0, this.asked - dt); this.cool -= dt; this.voice -= dt;
    if (this.cast) { this.play(dt); return; }
    const dx = p.pos[0] - this.pos[0], dz = p.pos[2] - this.pos[2], d = Math.hypot(dx, dz), same = Math.abs(p.pos[1] - this.pos[1]) < 1.2;
    const toward = Math.atan2(dx, dz), off = Math.abs(turn(this.yaw, toward));
    const sees = same && d < 4.2 && off < 1.9 && this.act !== 'nap' && this.act !== 'sleep' && !town.walled(this.pos, p.pos);
    this.notice += ((sees ? 1 : 0) - this.notice) * Math.min(1, dt * 4);
    if (sees && d < 2.7 && this.hail <= 0) { this.hail = this.lane ? 240 : 75; town.say('greet', this.id, this.pos); }
    if (this.asked > 0) {
      // 被搭話時停下來，轉身面對玩家
      this.speed += (0 - this.speed) * Math.min(1, dt * 8);
      if (!this.seated) this.face(toward, dt, 5);
      this.t -= dt;
      return;
    }
    if (this.mate) {
      // 聊天：站到伸手可及的距離，看著對方
      const o = this.mate.pos, gx = o[0] - this.pos[0], gz = o[2] - this.pos[2], g = Math.hypot(gx, gz) || 1, want = g > 1.25 ? 0.7 : g < 0.72 ? -0.4 : 0;
      this.t -= dt; this.speed += (Math.abs(want) - this.speed) * Math.min(1, dt * 6); this.face(Math.atan2(gx, gz), dt, 5);
      if (want) { const [x, z] = town.ground.push(this.pos[0] + (gx / g) * want * dt, this.pos[2] + (gz / g) * want * dt, this.pos[1], 1.5, 0.22); this.pos = [x, town.ground.height(x, z, this.pos[1]), z]; }
      return;
    }
    const next = this.path[0];
    if (next) {
      const last = this.path.length === 1, gx = next[0] - this.pos[0], gz = next[1] - this.pos[2], g = Math.hypot(gx, gz);
      // 兩個人要去同一個點：後到的站在旁邊就算到了，不會一直擠
      this.crowd = last && !this.task.seat && g < 0.8 ? this.crowd + dt : 0;
      if (g < (last ? 0.06 : 0.25) || this.crowd > 4) { this.crowd = 0; this.path.shift(); this.stuck = 0; if (!this.path.length) this.arrive(); return; }
      let want = this.life.speed * (this.task.run && (town.rain < 0.3 || this.task.act === 'shelter') ? 1.7 : 1) * (last ? clamp(g * 2.2, 0.35, 1) : 1);
      let a = Math.atan2(gx, gz);
      // 玩家擋在前面：先側身讓路，真的過不去就停下來
      const ahead = same && d < 1.25 && Math.abs(turn(a, toward)) < 1.0;
      if (ahead && !this.seatNear()) {
        this.aside ||= turn(a, toward) >= 0 ? -1 : 1;
        a += this.aside * 1.05 * (1.35 - d);
        if (d < 0.62) {
          want = 0; this.stuck += dt; this.wait += dt;
          if (this.stuck > 1.2) { this.stuck = -6; town.say('excuse', this.id, this.pos); }
          // 玩家就站在他要去的地方：等一下之後改停在旁邊
          if (this.wait > 4) { this.wait = 0; this.path.shift(); if (!this.path.length) this.arrive(); return; }
        } else this.wait = 0;
      } else this.aside = 0;
      this.speed += (want - this.speed) * Math.min(1, dt * 7);
      this.face(a, dt, last ? 7 : 5.5);
      const k = this.speed * dt * (Math.abs(turn(this.yaw, a)) > 1.2 ? 0.25 : 1);
      let x = this.pos[0] + Math.sin(a) * Math.min(k, g), z = this.pos[2] + Math.cos(a) * Math.min(k, g);
      if (this.aside) [x, z] = town.ground.push(x, z, this.pos[1], 1.5, 0.22);
      this.pos = [x, town.ground.height(x, z, this.pos[1]), z];
      for (const o of town.doorsNear(x, z)) if (Math.hypot(o.mid[0] - x, o.mid[2] - z) < 1.15 && Math.abs(o.mid[1] - this.pos[1]) < 1.5) town.openFor(o.id);
      return;
    }
    this.speed = 0;
    if (this.seat !== null) { const s = town.seats[this.seat]!; this.face(s.yaw * RAD, dt, 9); }
    else if (this.task.face && this.act !== 'walk') this.face(Math.atan2(this.task.face[0] - this.pos[0], this.task.face[1] - this.pos[2]), dt, 4);
    if (this.voice <= 0 && this.act === 'chat') { this.voice = 2.2 + town.rng.next() * 3; this.talking = 1.5; town.say('say', this.id, this.pos); }
    if (this.voice <= 0 && this.act === 'sweep') { this.voice = 0.95; town.say('sweep', this.id, this.pos); }
    if (this.t > this.length || (this.task.out && town.rain > 0.5)) this.choose();
  }
  private seatNear(): boolean { return this.seat !== null && this.path.length === 1; }
  private arrive(): void {
    this.act = this.task.act; this.t = 0; this.speed = 0; this.voice = 0.6;
    if (this.seat !== null) { const s = this.town.seats[this.seat]!; this.pos = [s.pos[0], this.town.ground.height(s.pos[0], s.pos[2], s.pos[1] - s.h), s.pos[2]]; this.pos[1] = s.pos[1] - s.h; }
    if (this.id === 'heling' && this.task.at === 'doorOut') this.town.light(true);
  }
  private face(a: number, dt: number, k: number): void { this.yaw += clamp(turn(this.yaw, a), -k * dt, k * dt); }
}

/** 兩位居民的一段閒聊。turn 為目前說到第幾句，偶數由 a 說。 */
export interface Chat { a: Resident; b: Resident; seed: number; turn: number; t: number }
export const TURNS = 4;

export interface Seat { id: string; pos: V3; yaw: number; h: number; by: string | null }
export interface Door { id: string; pos: V3; mid: V3; yaw: number; w: number; max: number; open: boolean; k: number; hold: number }

const chair = (s: Spot): Seat => ({ id: s.id!, pos: s.pos, yaw: s.yaw, h: s.h!, by: null });
/** 一天有多長。以現實分鐘計：全天 42 分鐘，其中「凝」只占四分之一，走得比白天快。店家與作息都照時刻走，所以改這裡不影響他們的順序。 */
export const DAY = { real: 42, night: 10.5, dusk: 19.8, dawn: 4.8, /** 第一次來的人，從早上開始。 */ first: 7.8 };
/** 這個時刻，現實一分鐘等於遊戲幾小時。 */
export const flow = (hour: number): number => (hour >= DAY.dusk || hour < DAY.dawn ? (24 - DAY.dusk + DAY.dawn) / DAY.night : (DAY.dusk - DAY.dawn) / (DAY.real - DAY.night));
/** 可以存下來再接續的時刻與天氣。 */
export interface Skies { hour: number; weather: Weather; /** 這種天氣還會持續幾小時。 */ left: number; rain: number; fog: number; wind: number; wet: number }

export class Town {
  readonly ground: Ground;
  readonly rng: Rng;
  hour = DAY.first;
  /** 時間的快慢，1 為照 DAY 的長度走；測試用來停住或加快。 */
  pace = 1;
  /** 現在每秒過幾個遊戲小時。由前一步量出來，換算「還有多久」時用。 */
  rate = 1 / 60;
  weather: Weather = 'clear';
  rain = 0; fog = 0; wind = 0.25; wet = 0;
  private next = 5;
  lamp = false;
  readonly player = { ...rover([-0.4, 0, 8.6]), seat: null as number | null };
  /** 玩家是否在城牆外。 */
  get outside(): boolean { return beyond(this.player.pos[0], this.player.pos[2]) > 0; }
  /** 馱山獸。 */
  readonly titan: Titan = newTitan();
  /** 玩家是否站在或抓在馱山獸身上，以及這一步被帶著轉了多少。 */
  riding = false; turned = 0;
  readonly seats: Seat[];
  readonly doors: Door[];
  readonly residents: Resident[];
  time = 0;
  private events: TownEvent[] = [];
  private lean = 0;
  private beat = 0;
  private readonly fixed: number;
  private readonly porches: [string, number, number][];
  /** 第幾天。 */
  day = 1;
  /** 最近的門口。 */
  eaves(p: V3): string { let best = 1e9, out = 'plaza'; for (const [k, x, z] of this.porches) { const d = Math.hypot(x - p[0], z - p[2]); if (d < best) { best = d; out = k; } } return out; }
  /** 換上今天的障礙物與座位。 */
  renew(solids: number[][], spots: Spot[]): void {
    if (this.player.seat !== null && this.player.seat >= this.fixed) this.sit(null);
    this.ground.swap(solids);
    this.seats.length = this.fixed; this.seats.push(...spots.filter((s) => s.kind === 'seat').map(chair));
    for (const r of this.residents) r.renew(this.fixed);
    for (const s of this.seats) if (s.by && s.by !== 'player' && !this.residents.some((r) => r.id === s.by && r.seat !== null && this.seats[r.seat] === s)) s.by = null;
    const [x, z] = this.ground.push(this.player.pos[0], this.player.pos[2], this.player.pos[1], 1.6, R); this.player.pos[0] = x; this.player.pos[2] = z;
  }

  constructor(map: TownMap, seed = 1, rooms?: Room[], readonly people: readonly Citizen[] = []) {
    const m = map.inside;
    this.rooms = rooms ?? [{ id: 'inn', kind: 'inn', name: '餘燈', ...m, y0: 0.2, top: 6.1, turn: [(m.x0 + m.x1) / 2, (m.z0 + m.z1) / 2, 1, 0], hw: (m.x1 - m.x0) / 2, hd: (m.z1 - m.z0) / 2, way: [], recipe: null }];
    this.ground = new Ground(map);
    this.rng = new Rng(seed);
    this.seats = map.spots.filter((s) => s.kind === 'seat').map(chair);
    this.fixed = this.seats.length;
    this.porches = Object.entries(map.nodes).filter(([k]) => /^db\d/.test(k)).map(([k, p]) => [k, p[0], p[1]]);
    this.doors = map.doors.map((d) => {
      const a = d.yaw * RAD;
      return { id: d.id, pos: d.pos, yaw: d.yaw, w: d.w, max: d.open, mid: [d.pos[0] + (Math.cos(a) * d.w) / 2, d.pos[1], d.pos[2] - (Math.sin(a) * d.w) / 2], open: false, k: 0, hold: 0 };
    });
    for (const d of this.doors) this.doorGrid.add(d, d.mid[0] - 2, d.mid[0] + 2, d.mid[2] - 2, d.mid[2] + 2);
    this.residents = [...Object.keys(LIVES).map((id) => new Resident(id, this)), ...people.map((c) => new Resident(c.id, this, c.life))];
  }

  /** 可以走進去的室內。 */
  readonly rooms: Room[];
  roomAt(x: number, z: number, y = 0): Room | null {
    for (const r of this.rooms) {
      if (x < r.x0 - 0.5 || x > r.x1 + 0.5 || z < r.z0 - 0.5 || z > r.z1 + 0.5 || y < r.y0 - 0.5 || y > r.top) continue;
      const [cx, cz, c, s] = r.turn, dx = x - cx, dz = z - cz, u = c * dx - s * dz, v = s * dx + c * dz;
      if (Math.abs(u) < r.hw && v > -r.hd && v < r.hd + (r.id === 'inn' && y > 3 ? 0.5 : 0)) return r;
    }
    return null;
  }
  get room(): Room | null { const p = this.player.pos; return this.roomAt(p[0], p[2], p[1]); }
  get indoors(): boolean { return this.room !== null; }
  private readonly doorGrid = new Grid<Door>();
  doorsNear(x: number, z: number): readonly Door[] { return this.doorGrid.at(x, z); }
  say(type: TownEvent['type'], id?: string, at?: V3, on?: boolean): void { this.events.push({ type, ...(id ? { id } : {}), ...(at ? { at: [...at] as V3 } : {}), ...(on === undefined ? {} : { on }) }); }
  light(on: boolean): void { if (this.lamp !== on) { this.lamp = on; this.say('lamp', undefined, [-0.55, 2, 4], on); } }
  seatAt(p: [number, number]): number | null {
    let best = 0.7, out: number | null = null;
    this.seats.forEach((s, i) => { const d = Math.hypot(s.pos[0] - p[0], s.pos[2] - p[1]); if (s.pos[1] - (this.ground.map.land?.(s.pos[0], s.pos[2]) ?? 0) < 2 && d < best && !s.by && this.player.seat !== i) { best = d; out = i; } });
    return out;
  }
  /** 目的地附近沒人要站的位置；原位沒人就回傳 null。 */
  spare(me: Resident, at: [number, number], face?: [number, number]): [number, number] | null {
    const near = this.residents.filter((r) => r !== me && r.claim && Math.hypot(r.claim[0] - at[0], r.claim[1] - at[1]) < 4).map((r) => r.claim!), p = this.player.pos; if (Math.hypot(p[0] - at[0], p[2] - at[1]) < 5) near.push([p[0], p[2]]);
    const free = (x: number, z: number) => near.every((c) => Math.hypot(c[0] - x, c[1] - z) > 0.68);
    if (free(...at)) return null;
    const y = this.ground.height(at[0], at[1], (this.ground.map.land?.(at[0], at[1]) ?? 0) + 0.3), a0 = face ? Math.atan2(face[1] - at[1], face[0] - at[0]) + Math.PI / 2 : 0, room = this.roomAt(at[0], at[1], y);
    for (const d of [0.75, 1.3, 1.9, 2.5, 3.1]) for (const a of [0, Math.PI, 0.6, Math.PI - 0.6, -0.6, Math.PI + 0.6, 1.25, -1.25, Math.PI / 2 + 0.3]) {
      const x = at[0] + Math.cos(a0 + a) * d, z = at[1] + Math.sin(a0 + a) * d;
      if (!free(x, z) || this.roomAt(x, z, y) !== room) continue;
      const [u, w] = this.ground.push(x, z, y, 1.5, 0.28);
      if (Math.hypot(u - x, w - z) < 0.02 && Math.abs(this.ground.height(x, z, y) - y) < 0.35 && !this.blocked(at, [x, z], y)) return [x, z];
    }
    return null;
  }
  private blocked(a: [number, number], b: [number, number], y: number): boolean {
    for (let k = 1; k < 5; k++) { const x = a[0] + ((b[0] - a[0]) * k) / 5, z = a[1] + ((b[1] - a[1]) * k) / 5, [u, w] = this.ground.push(x, z, y, 1.5, 0.12); if (Math.hypot(u - x, w - z) > 0.05) return true; }
    return false;
  }
  /** 走在附近的人彼此讓開，不會穿過對方。 */
  private part(dt: number): void {
    const list = this.residents.filter((r) => !r.away && !r.seated && Math.hypot(r.pos[0] - this.player.pos[0], r.pos[2] - this.player.pos[2]) < 24);
    for (const a of list) {
      if (a.speed < 0.2 || a.path.length === 0) continue;
      for (const b of list) {
        if (a === b) continue;
        const dx = a.pos[0] - b.pos[0], dz = a.pos[2] - b.pos[2], d = Math.hypot(dx, dz);
        if (d > 0.62 || Math.abs(a.pos[1] - b.pos[1]) > 0.8) continue;
        // 往自己的右手邊閃，兩人迎面時自然錯開
        const side = -Math.cos(a.yaw) * dx + Math.sin(a.yaw) * dz < -0.05 ? -1 : 1, k = (0.62 - d) * 3.2 * dt, rx = -Math.cos(a.yaw) * side, rz = Math.sin(a.yaw) * side;
        const [x, z] = this.ground.push(a.pos[0] + rx * k, a.pos[2] + rz * k, a.pos[1], 1.5, 0.2);
        a.pos = [x, this.ground.height(x, z, a.pos[1]), z];
      }
    }
  }
  /** 兩點之間隔著酒館的牆，而且門關著。 */
  walled(a: V3, b: V3): boolean {
    const q = this.roomAt(a[0], a[2], a[1]), r = this.roomAt(b[0], b[2], b[1]);
    if (q === r) return false;
    const d = this.doors.find((o) => o.id === ((q ?? r)!.id === 'inn' ? 'front' : (q ?? r)!.id));
    return !d || d.k < 0.5 || Math.hypot(a[0] - d.mid[0], a[2] - d.mid[2]) + Math.hypot(b[0] - d.mid[0], b[2] - d.mid[2]) > Math.hypot(a[0] - b[0], a[2] - b[2]) + 0.8;
  }
  openFor(id: string): void { const d = this.doors.find((q) => q.id === id)!; if (!d.open) { d.open = true; this.say('door', id, d.mid, true); d.hold = 1.6; } else if (d.hold > 0) d.hold = 1.6; }
  toggle(id: string): void { const d = this.doors.find((q) => q.id === id)!; d.open = !d.open; d.hold = 0; this.say('door', id, d.mid, d.open); }
  sit(i: number | null): void {
    const p = this.player;
    if (i === null) {
      if (p.seat === null) return;
      const s = this.seats[p.seat]!, a = s.yaw * RAD;
      s.by = null; p.seat = null;
      // 從前方起身；前方是桌子時改從旁邊
      for (const [f, r] of [[0.5, 0], [0, 0.6], [0, -0.6], [-0.6, 0]] as const) {
        const x = s.pos[0] + Math.sin(a) * f + Math.cos(a) * r, z = s.pos[2] + Math.cos(a) * f - Math.sin(a) * r, y = s.pos[1] - s.h;
        const [u, w] = this.ground.push(x, z, y, 1.6, R);
        p.pos = [u, this.ground.height(u, w, y), w];
        if (Math.hypot(u - x, w - z) < 0.12) break;
      }
      return;
    }
    const s = this.seats[i]!;
    if (s.by) return;
    if (p.seat !== null) this.seats[p.seat]!.by = null;
    s.by = 'player'; p.seat = i; p.vel = [0, 0, 0]; p.crouched = 0;
    p.pos = [s.pos[0], s.pos[1] - s.h, s.pos[2]];
    this.say('sit', s.id, s.pos);
  }
  get skies(): Skies { return { hour: this.hour, weather: this.weather, left: this.next, rain: this.rain, fog: this.fog, wind: this.wind, wet: this.wet }; }
  resume(m: Skies): void { this.hour = m.hour; this.weather = m.weather; this.next = m.left; this.rain = m.rain; this.fog = m.fog; this.wind = m.wind; this.wet = m.wet; this.lamp = m.hour >= 18 || m.hour < 6.2; }
  setWeather(w: Weather): void { this.weather = w; this.next = 2 + this.rng.next() * 2.5; this.say('weather', w); }

  /** 時間跳動之後，讓所有人先走到該在的地方。 */
  settle(seconds: number): void {
    for (const r of this.residents) r.owed = 0;
    for (let t = 0; t < seconds; t += 0.4) { for (const r of this.residents) r.step(0.4); for (const d of this.doors) { d.hold = 0; d.open = false; } }
    this.events = [];
  }

  step(dt: number, i: Stroll): TownEvent[] {
    this.events = [];
    this.time += dt;
    const before = this.hour;
    const pass = (dt / 60) * this.pace * flow(this.hour);
    this.hour = (this.hour + pass) % 24;
    if (before < 4 && this.hour >= 4) { this.day++; this.say('dawn'); }
    if (before < 18 && this.hour >= 18) this.light(true);
    if (this.hour !== before && dt > 0) this.rate = ((this.hour - before + 24) % 24) / dt;
    if (before < 6.2 && this.hour >= 6.2) this.light(false);
    this.next -= pass;
    if (this.next < 0) this.setWeather(this.rng.pick(this.weather === 'clear' ? ['rain', 'fog', 'wind'] as Weather[] : ['clear', 'clear', this.weather === 'rain' ? 'fog' : 'rain'] as Weather[]));
    const ease = (v: number, to: number, s: number) => v + clamp(to - v, -dt / s, dt / s);
    this.storm = stormAt(this.day, this.hour); this.squall = this.outside && !isDeep(this.player.pos[0]) ? wetAt(this.storm, this.player.pos[0], this.player.pos[2]) : 0;
    this.rain = ease(this.rain, Math.max(this.weather === 'rain' ? 1 : 0, this.squall), this.squall > this.rain ? 3 : 9);
    this.fog = ease(this.fog, this.weather === 'fog' ? 1 : this.weather === 'rain' ? 0.3 : 0, 14);
    this.wind = ease(this.wind, { clear: 0.28, fog: 0.1, rain: 0.45, wind: 1 }[this.weather], 7);
    this.wet = ease(this.wet, this.rain > 0.15 ? 1 : 0, this.rain > 0.15 ? 20 : 75);

    for (const d of this.doors) {
      d.k = ease(d.k, d.open ? 1 : 0, d.open ? 0.55 : 0.7);
      if (d.hold > 0) {
        d.hold -= dt;
        const near = Math.hypot(this.player.pos[0] - d.mid[0], this.player.pos[2] - d.mid[2]) < 1.1;
        if (d.hold <= 0) { if (near) d.hold = 0.5; else { d.open = false; this.say('door', d.id, d.mid, false); } }
      }
    }
    this.carry(dt); this.shifted = null;
    this.walk(dt, i);
    // 遠處的人用較長的間隔計算，走到附近前位置依然正確
    this.beat++;
    this.residents.forEach((r, n) => {
      const far = Math.hypot(r.pos[0] - this.player.pos[0], r.pos[2] - this.player.pos[2]);
      if (far < 42) r.step(dt + r.owed); else if ((this.beat + n) % 12 === 0) r.step(dt + r.owed); else { r.owed += dt; return; }
      r.owed = 0;
    });
    this.part(dt); this.mingle(dt);
    return this.events;
  }

  /** 附近正在進行的閒聊。 */
  readonly chats: Chat[] = [];
  /** 讓站著閒聊的人找到對象，也讓路過的人偶爾停下來。 */
  private mingle(dt: number): void {
    const near = (r: Resident) => Math.hypot(r.pos[0] - this.player.pos[0], r.pos[2] - this.player.pos[2]);
    for (let n = this.chats.length - 1; n >= 0; n--) {
      const c = this.chats[n]!, gone = !c.a.mate || !c.b.mate || near(c.a) > 40 || (this.rain > 0.5 && !(c.a.brolly && c.b.brolly));
      if (c.a.asked > 0 || c.b.asked > 0) continue;
      c.t += dt;
      const apart = Math.hypot(c.a.pos[0] - c.b.pos[0], c.a.pos[2] - c.b.pos[2]);
      if (c.turn < 0 ? apart < 1.4 || c.t > 4 : c.t > 3.3) { c.turn++; c.t = 0; if (c.turn < TURNS) { const r = c.turn % 2 ? c.b : c.a; r.talking = 2.1; this.say('say', r.id, r.pos); } }
      if (gone || c.turn >= TURNS) { c.a.part(); c.b.part(); this.chats.splice(n, 1); }
    }
    if (this.beat % 30) return;
    const free = this.residents.filter((r) => r.idleTalk && near(r) < 26);
    for (const a of free) {
      if (a.idleTalk === null || (a.idleTalk === 'pass' && this.rng.next() > 0.05)) continue;
      let best = 3, b: Resident | null = null;
      for (const q of free) { const d = Math.hypot(q.pos[0] - a.pos[0], q.pos[2] - a.pos[2]); if (q !== a && q.idleTalk && d < best && Math.abs(q.pos[1] - a.pos[1]) < 0.5 && !this.walled(a.pos, q.pos)) { best = d; b = q; } }
      if (!b || (this.rain > 0.4 && !(a.brolly && b.brolly))) continue;
      a.meet(b); b.meet(a); this.chats.push({ a, b, seed: this.rng.int(0, 1e6), turn: -1, t: 0 });
    }
  }

  /** 馱山獸走一步，身上的人跟著走。 */
  private carry(dt: number): void {
    const t = this.titan, p = this.player, on = this.riding ? toTitan(t, ...p.pos) : null, yaw = t.yaw, h = toTitan(t, ...p.pos);
    // 站在牠面前，牠會停下來等
    stepTitan(t, dt, Math.abs(h[0]) < 5 && h[2] > 18 && h[2] < 34 && h[1] < 6 || this.residents.some((r) => { if (Math.abs(r.pos[0] - t.x) > 32 || Math.abs(r.pos[2] - t.z) > 32) return false; const q = toTitan(t, ...r.pos); return Math.abs(q[0]) < 8.5 && q[2] > 9 && q[2] < 27; }));
    this.turned = 0;
    if (on) { p.pos = fromTitan(t, on); this.turned = Math.atan2(Math.sin(t.yaw - yaw), Math.cos(t.yaw - yaw)); }
  }

  /** 拔劍之後，玩家的移動交給戰鬥規則。 */
  held = false;
  /** 住在馱山獸背上的人。 */
  keeper: Resident | null = null;
  /** 請一位居民搬到馱山獸背上。 */
  lodge(r: Resident): void { const p = fromTitan(this.titan, [-1.6, 20, 1.6]); r.borrow([p[0], p[2]], 'idle', [p[0], p[2] + 1]); r.cast!.ride = [-1.6, 1.6]; this.keeper = r; }
  /** 正在橫越野外的樹脂雲，以及玩家身處其中的程度。 */
  storm: Storm = stormAt(1, 0); squall = 0;
  /** 塔門開了沒、塔腹裡的進度、剛剛發生的事。 */
  ajar = false; /** 數完年輪之後，塔頂的風一直吹上去。 */ aloft = false; readonly spire = new Spire(); readonly stirs: Stir[] = []; readonly yesterday = new Yesterday(); readonly echoes: Echo[] = [];
  /** 這一步穿過風井時的移動量，畫面要跟著平移。 */
  shifted: V3 | null = null;
  /** 城外的營地與最近的路口，由城市提供。 */
  havens: { x: number; z: number; name: string }[] = []; nearNode: (x: number, z: number) => string = (x, z) => { let best = 9e9, id = ''; for (const [k, n] of Object.entries(this.ground.map.nodes)) { const d = Math.hypot(n[0] - x, n[1] - z); if (d < best && /^[rog]\d/.test(k)) { best = d; id = k; } } return id; };
  private walk(dt: number, i: Stroll): void {
    const p = this.player, s = Math.hypot(i.x, i.z);
    if (this.held) { const [a, b, c] = p.pos; p.mode = 'walk'; p.stamina = Math.min(1, p.stamina + dt / 2.6); this.riding = p.ground && Math.abs(titanTop(this.titan, a, c, b) - b) < 0.12; return; }
    if (this.outside || p.mode !== 'walk') {
      // 城牆外：爬得上去、飛得起來
      roam(p, i, dt, { rain: this.rain, wind: this.wind, time: this.time, push: (x, z, y) => this.ground.push(x, z, y, 1.62, R), deck: (x, z, y) => this.ground.height(x, z, y), say: (t, at) => this.say(t, undefined, at), extra: (x, y, z) => titanField(this.titan, x, y, z), top: (x, z, y) => titanTop(this.titan, x, z, y) });
      p.lift = this.aloft ? CROWN.y + 74 : 0; if (inSpire(p.pos[0])) { p.lift = this.spire.lift; this.stirs.push(...this.spire.step(dt, p.pos, p.still)); } else if (barred(p.pos, this.ajar)) { p.pos[2] = DOOR.z + 0.5; p.vel[2] = Math.max(0, p.vel[2]); }
      const gone = inSpire(p.pos[0]), m = passage(p.pos, p.vel[1]) ?? threshold(p.pos, p.vel[1], this.ajar) ?? burrow(p.pos); this.echoes.push(...this.yesterday.step(dt, p.pos)); if (m && gone && p.pos[1] > CROWN.y / 2) p.vel[1] = 19; if (m) { p.pos = [p.pos[0] + m[0], p.pos[1] + m[1], p.pos[2] + m[2]]; this.shifted = m; }
      const [a, b, c] = p.pos; this.riding = p.mode === 'climb' ? titanField(this.titan, a, b + 0.95, c) < field(a, b + 0.95, c) - 0.01 : p.mode === 'walk' && p.ground && Math.abs(titanTop(this.titan, a, c, b) - b) < 0.12;
      for (const r of this.residents) { const dx = p.pos[0] - r.pos[0], dz = p.pos[2] - r.pos[2], d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-5 && p.mode === 'walk' && Math.abs(r.pos[1] - p.pos[1]) < 1.2 && !r.away) { p.pos[0] = r.pos[0] + (dx / d) * 0.5; p.pos[2] = r.pos[2] + (dz / d) * 0.5; } }
      return;
    }
    p.stamina = Math.min(1, p.stamina + dt / 2.6); if (p.stamina >= 1) p.tired = false;
    if (p.seat !== null) { if (s > 0.35 || i.jump) this.sit(null); return; }
    p.crouched += clamp((i.crouch ? 1 : 0) - p.crouched, -dt * 6, dt * 6);
    const k = s > 1 ? 1 / s : 1, sin = Math.sin(i.yaw), cos = Math.cos(i.yaw);
    const pace = (i.sprint && i.z > 0.3 ? 4.9 : 2.9) * (1 - p.crouched * 0.5) * (i.z < -0.2 ? 0.75 : 1);
    const vx = (i.x * cos - i.z * sin) * k * pace, vz = (-i.x * sin - i.z * cos) * k * pace;
    const grip = 1 - Math.exp(-(p.ground ? 13 : 3) * dt);
    p.vel[0] += (vx - p.vel[0]) * grip; p.vel[2] += (vz - p.vel[2]) * grip;
    if (i.jump && p.ground) { p.vel[1] = 3.9; p.ground = false; }
    const shut: Solid[] = this.doors.filter((d) => d.k < 0.45).map((d) => ({ x: d.mid[0], y: d.mid[1] + 1.1, z: d.mid[2], hx: d.w / 2, hy: 1.1, hz: 0.05, c: Math.cos(d.yaw * RAD), s: Math.sin(d.yaw * RAD) }));
    const x = p.pos[0] + p.vel[0] * dt, z = p.pos[2] + p.vel[2] * dt;
    let [u, w] = this.ground.push(x, z, p.pos[1], 1.62 - p.crouched * 0.5, R, shut);
    for (const r of this.residents) {
      if (Math.abs(r.pos[0] - u) > 1 || Math.abs(r.pos[2] - w) > 1) continue;
      if (r.seated || r.away || Math.abs(r.pos[1] - p.pos[1]) > 1.2) continue;
      const dx = u - r.pos[0], dz = w - r.pos[2], d = Math.hypot(dx, dz);
      if (d < 0.5 && d > 1e-5) { u = r.pos[0] + (dx / d) * 0.5; w = r.pos[2] + (dz / d) * 0.5; }
    }
    // 朝關著的門走，就會把門推開
    const near = this.doors.find((d) => !d.open && Math.hypot(d.mid[0] - u, d.mid[2] - w) < 0.62 && Math.abs(d.mid[1] - p.pos[1]) < 0.6);
    this.lean = near && s > 0.4 && Math.hypot(u - p.pos[0], w - p.pos[2]) < pace * dt * 0.5 ? this.lean + dt : 0;
    if (near && this.lean > 0.16) { this.toggle(near.id); this.lean = 0; }
    const moved = Math.hypot(u - p.pos[0], w - p.pos[2]) / dt;
    const fast = Math.hypot(p.vel[0], p.vel[2]);
    if (moved < fast * 0.9 && fast > 0.01) { p.vel[0] *= Math.max(moved / fast, 0.1); p.vel[2] *= Math.max(moved / fast, 0.1); }
    let y = p.pos[1];
    const h = this.ground.height(u, w, y);
    if (p.ground) { if (y - h > 0.45) { p.ground = false; p.vel[1] = 0; } else y = h; }
    if (!p.ground) {
      p.vel[1] -= 12.5 * dt;
      y += p.vel[1] * dt;
      if (y <= h && p.vel[1] <= 0) { y = h; if (p.vel[1] < -3) this.say('land', undefined, [u, y, w]); p.ground = true; p.vel[1] = 0; }
    }
    const was = this.indoors;
    p.pos = [u, y, w];
    if (this.indoors !== was) this.say(was ? 'step-out' : 'step-in');
    p.still = s > 0.1 ? 0 : p.still + dt;
  }
}
