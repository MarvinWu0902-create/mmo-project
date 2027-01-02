// 無畫面機器人：npm run bots -- --n 50 --min 5。在真的街道上走路、跑步、蹲下、坐下、打招呼，同時量別人的位置準不準。
// 可加 --delay 毫秒 --jitter 毫秒 --loss 比例 --cut 秒，把每一個機器人放進壞網路。
import { readFileSync } from 'node:fs';
import { buildCity, Ground, Rng, type Template, type TownMap } from '@hengmu/core';
import { bad, CALLS, Crew, PACE, stepAt, type Link, type Pose, type PoseMode } from '@hengmu/net';
import { dialServer } from '../../client/src/net/server.ts';

const arg = (k: string, or: number): number => { const i = process.argv.indexOf(`--${k}`), v = i < 0 ? NaN : Number(process.argv[i + 1]); return Number.isFinite(v) ? v : or; };
const N = Math.min(100, Math.max(1, Math.floor(arg('n', 50)))), MIN = arg('min', 5), URL_ = `ws://127.0.0.1:${arg('port', Number(process.env.PORT ?? 5372))}`, W = { delay: arg('delay', 0), jitter: arg('jitter', 0), loss: arg('loss', 0), cut: arg('cut', 0) }, rough = Object.values(W).some((v) => v > 0);
const asset = <T>(f: string): T => JSON.parse(readFileSync(new URL(`../../client/public/assets/${f}`, import.meta.url), 'utf8')) as T, city = buildCity(asset<TownMap>('street.json'), asset<Record<string, Template>>('city.json')), ground = new Ground(city.map);
const HOME = [20, 14] as const, REACH = arg('reach', 95), roads = new Map<string, string[]>();
const fine = (k: string): boolean => { const [x, z] = city.map.nodes[k]!; return Math.hypot(x - HOME[0], z - HOME[1]) < REACH && !city.rooms.some((r) => x > r.x0 - 0.5 && x < r.x1 + 0.5 && z > r.z0 - 0.5 && z < r.z1 + 0.5); };
for (const [a, b] of city.map.edges) if (fine(a) && fine(b)) { (roads.get(a) ?? roads.set(a, []).get(a)!).push(b); (roads.get(b) ?? roads.set(b, []).get(b)!).push(a); }
const spots = [...roads.keys()], now = (): number => performance.now(), wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const errors: string[] = []; for (const k of ['uncaughtException', 'unhandledRejection'] as const) process.on(k, (e: unknown) => errors.push(`${k} ${String((e as Error)?.stack ?? e).slice(0, 300)}`));

class Bot {
  readonly r: Rng; readonly name: string; readonly crew: Crew; link!: Link; lost = 0;
  x = 0; y = 0; z = 0; yaw = 0; private to: string; private speed = 2; private rest = 0; private mode: PoseMode = 'walk'; private hi = 0; private call: Pose['call'] = 'wave'; private n = 0; private at = 0; private side = 0;
  /** 真正走過的路：時間（毫秒）、x、z。 */
  readonly path: [number, number, number][] = [];
  constructor(i: number) { this.r = new Rng(1000 + i * 77); this.name = `試跑人偶${i + 1}`; this.crew = new Crew(now, () => PACE.server.gap, () => PACE.server.delay); this.crew.onLost = () => { this.lost++; }; this.to = this.r.pick(spots); [this.x, this.z] = city.map.nodes[this.to]!; this.y = ground.height(this.x, this.z, 3); this.at = now(); }
  async open(): Promise<void> { const d = dialServer(URL_, () => this.name), roll = new Rng(9 + this.r.int(0, 1e6)); this.link = (await (rough ? bad(d, W, { now, later: (f, ms) => { setTimeout(f, ms); }, roll: () => roll.next() }) : d)(this.crew))!; }
  step(): void {
    const t = now(), dt = Math.min(0.25, (t - this.at) / 1000), r = this.r; this.at = t;
    if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) this.mode = 'walk'; }
    else {
      const [nx, nz] = city.map.nodes[this.to]!, dx = nx + this.side - this.x, dz = nz + this.side - this.z, d = Math.hypot(dx, dz), go = this.speed * dt;
      if (d <= go + 0.05) {
        this.to = r.pick(roads.get(this.to)!); this.side = r.range(-0.9, 0.9); const k = r.next(); this.mode = k < 0.12 ? 'crouch' : 'walk'; this.speed = k < 0.12 ? 1.3 : k < 0.45 ? 5.6 : r.range(1.5, 3.2);
        if (r.next() < 0.3) { this.rest = r.range(2, 9); this.mode = r.next() < 0.35 ? 'sit' : 'walk'; if (this.mode === 'walk') { this.hi = (this.hi + 1) & 255; this.call = r.pick([...CALLS]); } }
      } else { this.x += (dx / d) * go; this.z += (dz / d) * go; this.yaw = Math.atan2(-dx, -dz); this.y = ground.height(this.x, this.z, this.y + 0.5); }
    }
    this.path.push([t, this.x, this.z]); if (this.path.length > 60) this.path.shift();
    this.n = Math.max(this.n + 1, stepAt(t)); this.link.pose({ n: this.n, x: this.x, y: this.y, z: this.z, yaw: this.yaw, mode: this.mode, look: (Number(this.name.slice(4)) * 37) % 495, hi: this.hi, call: this.call, group: 0 });
  }
  was(t: number): [number, number] { const p = this.path; let i = p.length - 1; while (i > 0 && p[i]![0] > t) i--; const a = p[i]!, b = p[i + 1]; if (!b || t <= a[0]) return [a[1], a[2]]; const k = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
}
const bots = Array.from({ length: N }, (_, i) => new Bot(i)), names = new Map(bots.map((b) => [b.name, b]));
for (const b of bots) { await b.open(); await wait(20); }
console.log(`${N} 個機器人都連進來了，走 ${MIN} 分鐘。${rough ? `壞網路 ${JSON.stringify(W)}` : ''}`);
/** 畫面誤差：看到的位置，和對方「該播放的那一刻」差多少；連同延遲：和對方此刻差多少。 */
const miss: number[] = [], behind: number[] = []; let seen = 0, looks = 0, unknown = 0; const t0 = now(), cpu = process.cpuUsage();
let turn = 0, rounds = 0; const end = t0 + MIN * 60000; let told = t0;
while (now() < end) {
  const s = now(); for (const b of bots) b.step(); rounds++;
  if (s - t0 > 2000) { const b = bots[turn++ % N]!; looks++; const t = now(); for (const m of b.crew.mates.values()) { const q = m.track.at(t / 1000), o = names.get(m.name); if (!q) continue; if (!o) { unknown++; continue; } seen++; const [x, z] = o.was(t - PACE.server.delay), [x1, z1] = o.was(t); miss.push(Math.hypot(q.x - x, q.z - z)); behind.push(Math.hypot(q.x - x1, q.z - z1)); } }
  if (s - told > 60000) { told = s; console.log(`過了 ${Math.round((s - t0) / 60000)} 分鐘，錯誤 ${errors.length}`); }
  await wait(Math.max(1, 50 - (now() - s)));
}
const c = process.cpuUsage(cpu), q = (l: number[], k: number): number => +(l.sort((a, b) => a - b)[Math.floor(l.length * k)] ?? NaN).toFixed(3), sum = (k: 'got' | 'bad' | 'flood') => bots.reduce((a, b) => a + b.crew.count[k], 0), lost = bots.reduce((a, b) => a + b.lost, 0), sec = (now() - t0) / 1000;
const out = { 機器人: N, 分鐘: +(sec / 60).toFixed(2), 平均看得到: +(seen / Math.max(1, looks)).toFixed(1), 收到: sum('got'), 壞資料: sum('bad'), 超量: sum('flood'), 斷線: lost, 每秒送幾輪: +(rounds / sec).toFixed(1), 樣本: miss.length, 畫面誤差公尺: { 中位: q(miss, 0.5), p95: q(miss, 0.95), p99: q(miss, 0.99) }, 連同延遲公尺: { 中位: q(behind, 0.5), p95: q(behind, 0.95) }, 認不得的人: unknown, 機器人程式處理器百分比: +((c.user + c.system) / 1e4 / sec).toFixed(1), 錯誤: errors.length };
console.log(JSON.stringify(out, null, 1)); for (const e of errors.slice(0, 5)) console.log(e);
for (const b of bots) b.link.close(); await wait(300);
process.exit(errors.length || lost || sum('bad') || !seen ? 1 : 0);
