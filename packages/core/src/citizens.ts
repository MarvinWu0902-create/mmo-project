import { GATES } from './wild.ts';
import type { City, Home, Room } from './city.ts';
import { Rng } from './rng.ts';
import { feastOf } from './day.ts';
import { SCENES } from './scenes.ts';
import type { Life, Plan, Task } from './town.ts';

/** 城裡的一般居民：名字、工作、住處、作息與人際關係，全部由種子決定。 */
export type Job = 'baker' | 'smith' | 'herbalist' | 'tailor' | 'scholar' | 'guard' | 'carrier' | 'fisher' | 'lampkeeper' | 'gardener' | 'vendor' | 'mason' | 'child' | 'climber' | 'elder';
export interface Citizen {
  id: string; name: string; job: Job; look: string; hair: number; color: string; tint: string; home: Home; work: string; district: string; life: Life;
  /** 衣服色相、帽子（0 為沒有）與體型。 */
  hue: number; hat: number; build: number;
  /** 平常的作息與工作；今天的安排寫在 life 與 work。 */
  usual: { plans: Plan[]; work: string; speed: number };
  /** 住在一起的人、朋友，以及個性。 */
  kin: string[]; friend: string; trait: 'warm' | 'grumpy' | 'shy' | 'chatty' | 'dreamy'; voice: number; keeper?: string;
}
const FIRST = ['禾', '柚', '杉', '榛', '石', '木', '燈', '葉', '苔', '松', '麥', '蘆', '槐', '栗', '棉', '竹', '椿', '梧', '蕨', '豆', '藍', '陶', '銅', '霧', '露', '岩', '楓', '櫟', '菱', '茶'];
const LAST = ['穗', '安', '丘', '朮', '川', '鈴', '芽', '燈', '尾', '枝', '舟', '針', '錘', '鹽', '雨', '根', '歌', '籃', '橋', '火', '灰', '蜜', '鐘', '窗', '線', '澤', '影', '圓', '暖', '遠'];
const LOOK: Record<Job, string[]> = { baker: ['heling', 'muchuan'], smith: ['shiqiu'], herbalist: ['youan'], tailor: ['heling', 'dengsui', 'shizhu'], scholar: ['shizhu'], guard: ['azhen'], carrier: ['zhudan'], fisher: ['muchuan'], lampkeeper: ['dengsui'], gardener: ['youan', 'zhudan'], vendor: ['heling', 'zhudan', 'youan', 'muchuan'], mason: ['shiqiu', 'zhudan'], child: ['yadou'], climber: ['climber'], elder: ['shizhu', 'dengsui', 'muchuan'] };
const TALL: Record<string, number> = { heling: 1.66, climber: 1.74, shiqiu: 1.82, azhen: 1.76, youan: 1.58, shizhu: 1.72, muchuan: 1.7, dengsui: 1.64, zhudan: 1.78, yadou: 1.16 };
const HAIR = ['#8a3f2c', '#4a4658', '#2f2630', '#b9793c', '#5c3a2c', '#8f8a94', '#3a3236', '#d9b98a', '#54352b', '#7a4a2c', '#a85a34', '#6a5a4a', '#c9a24a', '#46505c'];
const TINT = ['#ffffff', '#f3e4d4', '#dfe9ec', '#f0dccb', '#e2ead2', '#eadff0', '#ffe9c9', '#d8dde6'];
const SHOP_JOB: Record<string, Job> = { bakery: 'baker', smithy: 'smith', herbs: 'herbalist', tailor: 'tailor', books: 'scholar' };

export function populate(city: City, count: number, seed = 17): Citizen[] {
  const r = new Rng(seed), { map } = city, out: Citizen[] = [], taken = new Set(['禾鈴', '木川', '竹擔', '芽豆', '阿榛', '禾穗']);
  const house = city.homes.filter((h) => !h.room || city.rooms.find((q) => q.id === h.room)!.kind === 'home');
  const name = (): string => { for (;;) { const n = r.pick(FIRST) + r.pick(LAST); if (n[0] !== n[1] && !taken.has(n)) { taken.add(n); return n; } } };
  const pos = (n: string) => map.nodes[n]!;
  const sorted = new Map<string, Map<string[], string[]>>();
  const near = (from: string, list: string[], k: number): string => {
    const mine = sorted.get(from) ?? sorted.set(from, new Map()).get(from)!;
    let s = mine.get(list);
    if (!s) { const [x, z] = pos(from); s = list.map((n) => [Math.hypot(pos(n)[0] - x, pos(n)[1] - z), n] as const).sort((a, b) => a[0] - b[0]).slice(0, 60).map((q) => q[1]); mine.set(list, s); }
    return r.pick(s.slice(0, k));
  };
  const banks = city.banks.map((b) => b.node), bankOf = new Map(city.banks.map((b) => [b.node, b]));
  // 約一半的人和別人同住
  const lodging = (): Home => (out.length > 20 && r.next() < 0.5 ? r.pick(out).home : r.pick(house));
  const roads = Object.keys(map.nodes).filter((n) => /^r\d/.test(n)), plaza = Array.from({ length: 8 }, (_, k) => `p${k}`), park = ['k0', 'k1', 'k2', 'k3'], chapel = ['chapelN', 'chapelE', 'chapelW'];
  const seats = map.spots.filter((s) => s.kind === 'seat' && !city.rooms.some((q) => s.pos[0] > q.x0 && s.pos[0] < q.x1 && s.pos[2] > q.z0 && s.pos[2] < q.z1) && !city.sites.some((q) => Math.hypot(q.x - s.pos[0], q.z - s.pos[2]) < 3.4) && (s.pos[0] > 21 || s.pos[2] < -6));
  const shops = city.rooms.filter((q) => q.kind in SHOP_JOB), stalls = city.placed.filter((p) => p.kind === 'stall');
  const sit = (from: string): Task | null => {
    const [x, z] = pos(from), s = r.pick([...seats].sort((a, b) => Math.hypot(a.pos[0] - x, a.pos[2] - z) - Math.hypot(b.pos[0] - x, b.pos[2] - z)).slice(0, 8));
    if (!s) return null;
    const at = [...roads, ...plaza, ...park].reduce((a, b) => (Math.hypot(pos(a)[0] - s.pos[0], pos(a)[1] - s.pos[2]) <= Math.hypot(pos(b)[0] - s.pos[0], pos(b)[1] - s.pos[2]) ? a : b));
    // 太遠或隔著欄杆的椅子不去坐
    return Math.hypot(pos(at)[0] - s.pos[0], pos(at)[1] - s.pos[2]) < 5 ? { at, act: 'sit', time: r.range(25, 60), seat: [s.pos[0], s.pos[2]] } : null;
  };
  const spotTask = (at: string, act: Task['act'], time: number): Task => { const [x, z] = pos(at), a = r.range(0, 6.28), d = /^p\d/.test(at) ? 0.9 : 0.5; return { at, act, time, face: [x + Math.cos(a) * 3, z + Math.sin(a) * 3], ...(act === 'chat' || act === 'look' ? { stand: [[x + Math.cos(a) * d, z + Math.sin(a) * d]] as [number, number][] } : {}) }; };
  const shopTask = (s: Room, time: number): Task => ({ at: `t${s.id}`, act: 'buy', time, face: s.till ? [s.till[0], s.till[2]] : pos(`t${s.id}`) });
  const keeperTask = (s: Room, time: number): Task => {
return { at: `t${s.id}`, act: 'tend', time, stand: s.way, face: [s.till![0], s.till![2]] };
  };

  const add = (job: Job, home: Home, keeper?: Room): void => {
    const look = r.pick(LOOK[job]), d = home.node, pool: Task[] = [], near8 = (k = 10) => near(d, roads, k);
    const rest: Task = { at: home.node, act: 'home', time: 200 }, work: Task[] = [];
    let place = home.district; const { camps, trail, gates } = city.outland, camp = r.pick(camps), far = r.pick(trail), abroad = job === 'climber' || (r.next() < 0.3 && ['guard', 'carrier', 'gardener', 'mason', 'child'].includes(job));
    const campSeat = (time: number, act: Task['act'] = 'sit'): Task => ({ at: camp.node, act, time, seat: r.pick(camp.seats) }), beside = (n: string, act: Task['act'], time: number): Task => { const [x, z] = pos(n), a = r.range(0, 6.28), d = r.range(2, 3.4); return { at: n, act, time, face: [x + Math.cos(a) * 9, z + Math.sin(a) * 9], stand: [[x + Math.cos(a) * d, z + Math.sin(a) * d]] }; };
    if (keeper) { work.push(keeperTask(keeper, 150), keeperTask(keeper, 90)); place = keeper.name; }
    else if (abroad) {
      // 這些人的日子在城外：守門、跑遠路、採藥、修路、撒野，或是還沒找到住處的登環者
      if (job === 'guard') { const g = GATES[r.int(0, 3)]!, k = gates[GATES.indexOf(g)]!, s = r.pick([-1, 1]), [x, z] = pos(k); work.push({ at: k, act: 'guard', time: 240, stand: [[x + g.out[0] * 5 + g.out[1] * s * 3.1, z + g.out[1] * 5 + g.out[0] * s * 3.1]], face: [g.x + g.out[0] * 40, g.z + g.out[1] * 40] }); place = g.name; }
      else if (job === 'carrier') { const q = r.pick(shops), cart = r.next() < 0.7; work.push(cart ? { ...spotTask(near(`d${q.id}`, roads, 3), 'load', 9), cart } : { ...shopTask(q, 8), carry: true }, { ...spotTask(camp.node, 'load', 16), cart }, campSeat(30)); place = camp.name; }
      else if (job === 'gardener') { for (let k = 0; k < 3; k++) work.push(beside(r.pick(far), 'crouch', r.range(18, 34)), beside(r.pick(far), 'look', 9)); place = '城外的小路'; }
      else if (job === 'mason') { work.push(beside(r.pick(far), 'hammer', 30), beside(r.pick(far), 'look', 10), campSeat(24)); place = '城外的小路'; }
      else if (job === 'child') { for (let k = 0; k < 5; k++) work.push({ ...beside(r.pick(far.slice(0, 5)), r.pick(['play', 'play', 'look'] as const), r.range(6, 14)), run: true }); place = '城門外'; }
      else { work.push(beside(r.pick(far), 'look', 16), campSeat(50), beside(r.pick(far), 'chat', 14), { ...beside(camp.node, 'chop', 20) }, campSeat(40, 'drink')); place = camp.name; }
    }
    else switch (job) {
      case 'guard': { const c = near8(60), a = near(c, roads, 6), b = near(a, roads, 8); for (const n of [c, a, b, r.pick([...chapel, ...plaza])]) work.push(spotTask(n, 'guard', r.range(10, 24))); place = '巡邏路線'; break; }
      case 'carrier': { const s = [r.pick(shops), r.pick(shops), r.pick(shops)]; const cart = r.next() < 0.5; for (const q of s) work.push(cart ? { ...spotTask(near(`d${q.id}`, roads, 3), 'load', 7), cart } : { ...shopTask(q, 7), carry: true }, { ...spotTask(near(`t${q.id}`, roads, 4), 'load', 4), cart }); place = '全城的店'; break; }
      case 'vendor': { const s = stalls[out.filter((c) => c.job === 'vendor').length % Math.max(1, stalls.length)]; if (s) { const a = (s.yaw * Math.PI) / 180, x = s.x - Math.sin(a) * 1.15, z = s.z - Math.cos(a) * 1.15, n = plaza.reduce((p, q) => (Math.hypot(pos(p)[0] - s.x, pos(p)[1] - s.z) < Math.hypot(pos(q)[0] - s.x, pos(q)[1] - s.z) ? p : q)), e = [s.x + Math.cos(a) * 1.9, s.z - Math.sin(a) * 1.9] as [number, number]; work.push({ at: n, act: 'tend', time: 160, stand: [e, [e[0] - Math.sin(a) * 1.15, e[1] - Math.cos(a) * 1.15], [x, z]], face: [s.x + Math.sin(a) * 3, s.z + Math.cos(a) * 3] }); } place = '根心廣場'; break; }
      case 'fisher': { for (let k = 0; k < 2; k++) { const n = near(d, banks, 12), b = bankOf.get(n)!; work.push({ at: n, act: 'fish', time: r.range(60, 120), stand: [b.stand], face: b.face }); } place = '運河邊'; break; }
      case 'gardener': for (const n of [...park].slice(0, 3)) work.push(spotTask(n, 'sweep', 26)); place = '根鬚園'; break;
      case 'lampkeeper': for (const n of chapel) work.push(spotTask(n, r.next() < 0.5 ? 'pray' : 'sweep', 28)); place = '燈堂'; break;
      case 'mason': for (let k = 0; k < 3; k++) work.push(spotTask(near8(24), r.pick(['hammer', 'look', 'load'] as const), 22)); place = '城裡的石牆'; break;
      case 'child': for (let k = 0; k < 6; k++) work.push({ ...spotTask(r.next() < 0.4 ? r.pick([...plaza, ...park]) : near8(14), r.pick(['play', 'play', 'look', 'chat'] as const), r.range(5, 14)), run: true }); break;
      default: for (let k = 0; k < 2; k++) work.push(spotTask(near8(8), 'chat', 20)); work.push(spotTask(r.pick(chapel), 'pray', 30));
    }
    // 閒暇：逛店、聊天、坐著看人
    for (let k = 0; k < 3; k++) pool.push(r.next() < 0.4 ? shopTask(r.pick(shops), r.range(8, 16)) : spotTask(r.pick([near8(), near8(), r.pick(plaza), r.pick([...park, ...plaza])]), r.pick(['chat', 'chat', 'look'] as const), r.range(12, 30)));
    const s = sit(d);
    if (s) pool.push(s);
    // 住處走得進去的人，傍晚會坐在自己家裡
    const den = home.room ? city.rooms.find((q) => q.id === home.room)! : null;
    if (den) { const mine = map.spots.filter((q) => q.kind === 'seat' && q.id!.startsWith('c') && Math.hypot(q.pos[0] - den.turn[0], q.pos[2] - den.turn[1]) < 4.2 && q.pos[1] > den.y0 && q.pos[1] < den.top); for (const q of mine.slice(0, 2)) pool.unshift({ at: `t${den.id}`, act: 'sit', time: r.range(60, 120), seat: [q.pos[0], q.pos[2]] }); }
    const up = job === 'baker' ? r.range(4.2, 5) : r.range(5.6, 7.6), noon = r.range(11.2, 12.8), eve = r.range(16.6, 18.6), bed = job === 'guard' && r.next() < 0.5 ? 24 : job === 'child' ? r.range(18.4, 19.4) : r.range(20, 23.6);
    // 登環者在營火邊過夜
    if (job === 'climber' && !keeper) { const night: Task[] = [campSeat(90), campSeat(60, 'chat')]; pool.length = 0; pool.push(...night, beside(camp.node, 'look', 12)); rest.at = camp.node; rest.act = 'nap'; rest.seat = r.pick(camp.seats); }
    const plans: Plan[] = [{ from: 0, tasks: bed === 24 ? work : [rest] }, { from: up, tasks: work }, { from: noon, tasks: pool }, { from: noon + 1.4, tasks: work }, { from: eve, tasks: pool }];
    // 看店的人中午不離開櫃檯
    if (keeper) plans.splice(2, 2);
    if (bed < 24) plans.push({ from: bed, tasks: [rest] });
    // 夜裡守燈的人
    if (job === 'lampkeeper') plans[plans.length - 1]!.tasks = [spotTask('chapelN', 'pray', 60), rest];
    const id = `n${out.length}`, speed = r.range(0.95, 1.5) * (job === 'elder' ? 0.7 : 1);
    out.push({ id, usual: { plans, work: place, speed }, name: name(), job, look, hue: r.next(), hat: job === 'guard' || job === 'child' ? 0 : r.next() < 0.45 ? r.int(1, 6) : 0, build: r.range(0.9, 1.12), hair: job === 'child' ? r.pick([1, 4, 6, 8]) : r.int(0, 11), color: job === 'elder' ? r.pick(['#a8a4a8', '#c8c0b8', '#8f8a94']) : r.pick(HAIR), tint: r.pick(TINT), home, work: place, district: home.district, life: { home: home.node, speed, tall: TALL[look]!, plans }, kin: [], friend: '', trait: r.pick(['warm', 'grumpy', 'shy', 'chatty', 'dreamy']), voice: job === 'child' ? 1.35 : r.range(0.72, 1.15), ...(keeper ? { keeper: keeper.id } : {}) });
  };
  for (const s of shops) add(SHOP_JOB[s.kind]!, lodging(), s);
  for (let i = 0; i < Math.min(8, stalls.length); i++) add('vendor', r.pick(house));
  const mix: Job[] = ['guard', 'carrier', 'child', 'fisher', 'mason', 'gardener', 'child', 'climber', 'elder', 'lampkeeper', 'carrier', 'guard', 'elder', 'mason', 'fisher', 'child'];
  for (let i = 0; out.length < count; i++) add(mix[i % mix.length]!, lodging());
  // 同住一屋的是家人，另外每人有一位朋友
  const under = new Map<Home, string[]>();
  for (const c of out) (under.get(c.home) ?? under.set(c.home, []).get(c.home)!).push(c.id);
  for (const c of out) { c.kin = under.get(c.home)!.filter((o) => o !== c.id); let f = r.pick(out); while (f === c) f = r.pick(out); c.friend = f.id; }
  return out;
}

/** 分派今天的角色：先恢復平常的作息，再把場景與節日排進去。 */
export function cast(city: City, people: Citizen[], day: number): void {
  const r = new Rng(day * 104729 + 5), feast = feastOf(day), nodes = city.map.nodes, pos = (n: string) => nodes[n]!, roads = Object.keys(nodes).filter((n) => /^r\d/.test(n));
  const nearestRoad = (x: number, z: number): string => roads.reduce((a, b) => (Math.hypot(pos(a)[0] - x, pos(a)[1] - z) <= Math.hypot(pos(b)[0] - x, pos(b)[1] - z) ? a : b));
  for (const o of people) { o.life.plans = o.usual.plans; o.life.speed = o.usual.speed; o.work = o.usual.work; }
  // 街頭場景：從附近挑合適的人，到了時間就聚過來
  const busy = new Set<string>();
  for (const s of city.scenes) {
    const kind = SCENES.find((k) => k.kind === s.kind)!, c = Math.cos((s.yaw * Math.PI) / 180), q = Math.sin((s.yaw * Math.PI) / 180), at = (x: number, z: number): [number, number] => [s.x + x * c + z * q, s.z - x * q + z * c];
    const crowd = people.filter((o) => !o.keeper && o.job !== 'vendor' && !busy.has(o.id)).map((o) => ({ o, d: Math.hypot(o.home.x - s.x, o.home.z - s.z) })).sort((a, b) => a.d - b.d);
    // 每天輪到的人不同
    const skip = r.int(0, 9); crowd.push(...crowd.splice(0, skip));
    for (const p of kind.parts) {
      const pick = crowd.find(({ o }) => !busy.has(o.id) && (p.look ? p.look.includes(o.look) : o.look !== 'yadou')) ?? crowd.find(({ o }) => !busy.has(o.id) && o.look !== 'yadou');
      if (!pick) break;
      const o = pick.o, spot = at(p.x, p.z), task: Task = { at: s.node, act: p.act, time: 90, out: true, face: at(...p.face), ...(p.seat ? { seat: spot } : { stand: [spot] }) };
      busy.add(o.id); s.cast.push(o.id);
      const mine = o.life.plans, before = mine.filter((q) => q.from < s.from), later = mine.filter((q) => q.from >= s.to), resume = mine.findLast((q) => q.from <= s.to) ?? mine[0]!;
      o.life.plans = [...before, { from: s.from, tasks: [task] }, ...(s.to < 24 ? [{ from: s.to, tasks: resume.tasks }] : []), ...later.filter((q) => q.from > s.to)];
      o.work = s.kind;
    }
  }
  // 入夜前，燈堂的人提燈下山，走遍大路
  const lamps = people.filter((o) => o.job === 'lampkeeper' && !busy.has(o.id)).slice(0, feast === '提燈節' ? 24 : 9), tour = ['chapelN', nearestRoad(165, -18), nearestRoad(149, 11), nearestRoad(122, 24), nearestRoad(111, 22), 'p0', 'p3', nearestRoad(50, 12), nearestRoad(24, 13.6)];
  lamps.forEach((o, i) => { const mine = o.life.plans; o.life.speed = 1.12; const walk: Task[] = tour.map((n, k) => ({ at: n, act: 'lantern', time: k ? 0.1 : 1 + i * 1.5 })); o.life.plans = [...mine.filter((q) => q.from < 16.6), { from: 16.6, tasks: [{ at: 'chapelN', act: 'lantern', time: 60 }] }, { from: 17.3, tasks: [...walk, { at: nearestRoad(24, 13.6), act: 'lantern', time: 30 }, ...[...walk].reverse()] }, { from: 21, tasks: [{ at: o.home.node, act: 'home', time: 200 }] }]; });
  if (!feast) return;
  // 節日：大家放下手邊的事，到廣場、公園和大路上
  const spots = feast === '風箏日' ? ['k0', 'k1', 'k2', 'k3', 'chapelE', 'chapelW', 'p1', 'p4'] : Array.from({ length: 8 }, (_, k) => `p${k}`), [from, to] = feast === '提燈節' ? [18.2, 22.5] : [9.5, 17.5];
  const idle = people.filter((o) => !busy.has(o.id) && !lamps.includes(o) && !o.keeper && o.job !== 'vendor' && o.job !== 'guard' && (feast !== '風箏日' || o.look === 'yadou' || o.job === 'climber' || o.job === 'elder'));
  for (let i = 0; i < Math.min(feast === '風箏日' ? 22 : 46, idle.length); i++) {
    const o = idle[(i * 7) % idle.length]!, n = spots[i % spots.length]!, [x, z] = pos(n), a = r.range(0, 6.283), d = r.range(0.5, 1.25), act = feast === '風箏日' ? 'kite' as const : feast === '提燈節' ? 'lantern' as const : r.pick(['dance', 'clap', 'dance', 'chat'] as const);
    if (busy.has(o.id)) continue;
    busy.add(o.id);
    const mine = o.life.plans, resume = mine.findLast((q) => q.from <= to) ?? mine[0]!;
    o.life.plans = [...mine.filter((q) => q.from < from), { from, tasks: [{ at: n, act, time: 90, out: true, stand: [[x + Math.cos(a) * d, z + Math.sin(a) * d]], face: [x + r.range(-4, 4), z + r.range(-4, 4)] }] }, { from: to, tasks: resume.tasks }, ...mine.filter((q) => q.from > to)];
    o.work = feast;
  }
}
