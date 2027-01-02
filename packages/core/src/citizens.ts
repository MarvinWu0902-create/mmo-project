import type { City, Home } from './city.ts';
import { Rng } from './rng.ts';
import { feastOf } from './day.ts';
import { coachDay, COACH, enlist, fellowDay, type FellowKit, REGULAR, regularDay, yardOf } from './fellows.ts';
import { settleIn } from './household.ts';
import { LISTED, listed } from './roster.ts';
import { nooks, routine } from './routine.ts';
import { SCENES } from './scenes.ts';
import type { Life, Plan, Task } from './town.ts';

/** 城裡的一般居民：名字、工作、住處、作息與人際關係，全部由種子決定。 */
export type Job = 'baker' | 'smith' | 'herbalist' | 'tailor' | 'scholar' | 'guard' | 'carrier' | 'fisher' | 'lampkeeper' | 'gardener' | 'vendor' | 'mason' | 'child' | 'climber' | 'elder';
export interface Citizen {
  id: string; name: string; job: Job; look: string; hair: number; color: string; tint: string; home: Home; /** 平常在哪裡工作。 */ work: string; /** 今天湊熱鬧的場景或節日。 */ today: string | null; /** 幾點睡；超過 24 表示整夜不睡。 */ bed: number; /** 大家對他的稱呼，蓋過職業名稱。 */ calling?: string; district: string; life: Life;
  /** 衣服色相、帽子（0 為沒有）與體型。 */
  hue: number; hat: number; build: number;
  /** 平常的作息與工作；今天的安排寫在 life 與 work。 */
  usual: { plans: Plan[]; work: string; speed: number };
  /** 住在一起的人、朋友，以及個性。 */
  kin: string[]; friend: string; trait: 'warm' | 'grumpy' | 'shy' | 'chatty' | 'dreamy'; voice: number; keeper?: string;
  /** 二十四位登環者之一。 */
  fellow?: FellowKit;
}
const LOOK: Record<Job, string[]> = { baker: ['heling', 'muchuan'], smith: ['shiqiu'], herbalist: ['youan'], tailor: ['heling', 'dengsui', 'shizhu'], scholar: ['shizhu'], guard: ['azhen', 'azhen', 'shiqiu', 'zhudan', 'heling', 'shizhu'], carrier: ['zhudan'], fisher: ['muchuan'], lampkeeper: ['dengsui'], gardener: ['youan', 'zhudan'], vendor: ['heling', 'zhudan', 'youan', 'muchuan'], mason: ['shiqiu', 'zhudan'], child: ['yadou'], climber: ['climber'], elder: ['shizhu', 'dengsui', 'muchuan'] };
const TALL: Record<string, number> = { heling: 1.66, climber: 1.74, shiqiu: 1.82, azhen: 1.76, youan: 1.58, shizhu: 1.72, muchuan: 1.7, dengsui: 1.64, zhudan: 1.78, yadou: 1.16 };
const HAIR = ['#8a3f2c', '#4a4658', '#2f2630', '#b9793c', '#5c3a2c', '#8f8a94', '#3a3236', '#d9b98a', '#54352b', '#7a4a2c', '#a85a34', '#6a5a4a', '#c9a24a', '#46505c'];
const TINT = ['#ffffff', '#f3e4d4', '#dfe9ec', '#f0dccb', '#e2ead2', '#eadff0', '#ffe9c9', '#d8dde6'];
const SHOP_JOB: Record<string, Job> = { bakery: 'baker', smithy: 'smith', herbs: 'herbalist', tailor: 'tailor', books: 'scholar' };

/** 住在城裡的人。名字與個性看名冊，其餘由種子決定：先有人，再湊成一戶戶人家，最後排出每個人的一天。 */
export function populate(city: City, count: number, seed = 17, asks?: (body: string) => { from: number; x: number; z: number }[] | undefined): Citizen[] {
  const out: Citizen[] = [], shops = city.rooms.filter((q) => q.kind in SHOP_JOB), stalls = city.placed.filter((p) => p.kind === 'stall').length, mix: Job[] = ['guard', 'carrier', 'child', 'fisher', 'mason', 'gardener', 'child', 'climber', 'elder', 'lampkeeper', 'carrier', 'guard', 'elder', 'mason', 'fisher', 'child'];
  const jobs: Job[] = [...shops.map((s) => SHOP_JOB[s.kind]!), ...Array.from({ length: Math.min(8, stalls) }, (): Job => 'vendor')]; for (let i = 0; jobs.length < count; i++) jobs.push(mix[i % mix.length]!);
  jobs.slice(0, count).forEach((job, i) => {
    const r = new Rng(seed * 1009 + i * 7919), who = listed(i % LISTED)!, look = r.pick(LOOK[job]), keeper = shops[i];
    out.push({ id: `n${i}`, usual: { plans: [], work: '', speed: 1 }, name: i < LISTED ? who.name : `${who.name}兒`, job, look, hue: r.next(), hat: job === 'guard' || job === 'child' ? 0 : r.next() < 0.45 ? r.int(1, 6) : 0, build: r.range(0.88, 1.14), hair: job === 'child' ? r.pick([1, 4, 6, 8]) : r.int(0, 11), color: job === 'elder' ? r.pick(['#a8a4a8', '#c8c0b8', '#8f8a94']) : r.pick(HAIR), tint: r.pick(TINT), home: city.homes[0]!, work: '', today: null, bed: 22, district: '', life: { home: 'plaza', speed: r.range(1, 1.5) * (job === 'elder' ? 0.7 : 1), tall: TALL[look]! * r.range(0.96, 1.05), plans: [] }, kin: [], friend: '', trait: who.trait, voice: job === 'child' ? r.range(1.25, 1.45) : r.range(0.72, 1.15), ...(keeper ? { keeper: keeper.id } : {}) });
  });
  settleIn(city, out, new Rng(seed * 31 + 7));
  enlist(out); yardOf(city);
  const nook = nooks(city);
  for (const c of out) { const d: ReturnType<typeof routine> = c.fellow ? fellowDay(city, nook, c, asks?.(c.id)) : c.id === COACH && c.calling ? coachDay(city, c) : c.id === REGULAR.body && c.job === 'climber' ? regularDay(routine(city, nook, c, out)) : routine(city, nook, c, out); if (c.fellow) c.life.speed = 1.3 + (c.fellow.team ?? 1) * 0.03; c.work = d.work; c.bed = d.bed; c.life.home = d.home ?? c.home.node; c.life.plans = d.plans; c.usual = { plans: d.plans, work: d.work, speed: c.life.speed }; }
  return out;
}

/** 分派今天的角色：先恢復平常的作息，再把場景與節日排進去。 */
export function cast(city: City, people: Citizen[], day: number): void {
  const r = new Rng(day * 104729 + 5), feast = feastOf(day), nodes = city.map.nodes, pos = (n: string) => nodes[n]!, roads = Object.keys(nodes).filter((n) => /^r\d/.test(n));
  const nearestRoad = (x: number, z: number): string => roads.reduce((a, b) => (Math.hypot(pos(a)[0] - x, pos(a)[1] - z) <= Math.hypot(pos(b)[0] - x, pos(b)[1] - z) ? a : b));
  for (const o of people) { o.life.plans = o.usual.plans; o.life.speed = o.usual.speed; o.work = o.usual.work; o.today = null; }
  // 街頭場景：從附近挑合適的人，到了時間就聚過來
  const busy = new Set<string>();
  for (const s of city.scenes) {
    const kind = SCENES.find((k) => k.kind === s.kind)!, c = Math.cos((s.yaw * Math.PI) / 180), q = Math.sin((s.yaw * Math.PI) / 180), at = (x: number, z: number): [number, number] => [s.x + x * c + z * q, s.z - x * q + z * c];
    const crowd = people.filter((o) => !o.keeper && !o.fellow && o.job !== 'vendor' && o.bed < 24 && o.calling !== '教書人' && o.calling !== '教頭' && !o.usual.plans.some((q) => q.sure && q.tasks[0]!.act === 'write') && !busy.has(o.id)).map((o) => ({ o, d: Math.hypot(o.home.x - s.x, o.home.z - s.z) })).sort((a, b) => a.d - b.d);
    // 每天輪到的人不同
    const skip = r.int(0, 9); crowd.push(...crowd.splice(0, skip));
    for (const p of kind.parts) {
      const pick = crowd.find(({ o }) => !busy.has(o.id) && (p.act === 'drill' || p.act === 'guard' ? o.job === 'guard' : p.look ? p.look.includes(o.look) : o.look !== 'yadou')) ?? crowd.find(({ o }) => !busy.has(o.id) && o.look !== 'yadou');
      if (!pick) break;
      const o = pick.o, spot = at(p.x, p.z), task: Task = { at: s.node, act: p.act, time: 90, out: true, face: at(...p.face), ...(p.seat ? { seat: spot } : { stand: [spot] }) };
      busy.add(o.id); s.cast.push(o.id);
      const mine = o.life.plans, end = s.kind === '打瞌睡的人' ? 23.6 : Math.min(s.to, Math.max(s.from + 1, o.bed)), before = mine.filter((q) => q.from < s.from), later = mine.filter((q) => q.from >= end), resume = mine.findLast((q) => q.from <= end) ?? mine[0]!;
      o.life.plans = [...before, { from: s.from, tasks: [task] }, { from: end, tasks: resume.tasks }, ...later.filter((q) => q.from > end)];
      o.today = s.kind;
    }
  }
  // 入夜前，燈堂的人提燈下山，走遍大路
  const lamps = people.filter((o) => o.job === 'lampkeeper' && !busy.has(o.id)).slice(0, feast === '提燈節' ? 24 : 9), tour = ['chapelN', nearestRoad(165, -18), nearestRoad(149, 11), nearestRoad(122, 24), nearestRoad(111, 22), 'p0', 'p3', nearestRoad(50, 12), nearestRoad(24, 13.6)];
  lamps.forEach((o, i) => { const mine = o.life.plans; o.life.speed = 1.12; const walk: Task[] = tour.map((n, k) => ({ at: n, act: 'lantern', time: k ? 0.1 : 1 + i * 1.5 })); o.life.plans = [...mine.filter((q) => q.from < 16.6), { from: 16.6, tasks: [{ at: 'chapelN', act: 'lantern', time: 60 }] }, { from: 17.3, tasks: [...walk, { at: nearestRoad(24, 13.6), act: 'lantern', time: 30 }, ...[...walk].reverse()] }, { from: 21, tasks: [{ at: o.home.node, act: 'home', time: 200 }] }]; o.today = '提燈隊伍'; });
  if (!feast) return;
  // 節日：大家放下手邊的事，到廣場、公園和大路上
  const spots = feast === '風箏日' ? ['k0', 'k1', 'k2', 'k3', 'chapelE', 'chapelW', 'p1', 'p4'] : Array.from({ length: 8 }, (_, k) => `p${k}`), [from, to] = feast === '提燈節' ? [18.2, 22.5] : [9.5, 17.5];
  const idle = people.filter((o) => !busy.has(o.id) && !lamps.includes(o) && !o.keeper && !o.fellow && o.job !== 'vendor' && o.job !== 'guard' && (feast !== '風箏日' || o.look === 'yadou' || o.job === 'climber' || o.job === 'elder'));
  for (let i = 0; i < Math.min(feast === '風箏日' ? 22 : 46, idle.length); i++) {
    const o = idle[(i * 7) % idle.length]!, n = spots[i % spots.length]!, [x, z] = pos(n), a = r.range(0, 6.283), d = r.range(0.5, 1.25), act = feast === '風箏日' ? 'kite' as const : feast === '提燈節' ? 'lantern' as const : r.pick(['dance', 'clap', 'dance', 'chat'] as const);
    if (busy.has(o.id)) continue;
    busy.add(o.id);
    const mine = o.life.plans, resume = mine.findLast((q) => q.from <= to) ?? mine[0]!;
    o.life.plans = [...mine.filter((q) => q.from < from), { from, tasks: [{ at: n, act, time: 90, out: true, stand: [[x + Math.cos(a) * d, z + Math.sin(a) * d]], face: [x + r.range(-4, 4), z + r.range(-4, 4)] }] }, { from: to, tasks: resume.tasks }, ...mine.filter((q) => q.from > to)];
    o.today = feast;
  }
}
