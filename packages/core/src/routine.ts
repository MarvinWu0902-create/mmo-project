import { into } from './boxes.ts';
import type { City, Home, Room } from './city.ts';
import type { Citizen, Job } from './citizens.ts';
import { Rng } from './rng.ts';
import { Ground, type Plan, type Spot, type Task } from './town.ts';
import { GATES } from './wild.ts';

/** 一天怎麼過。時間都以遊戲小時計，一天變長或變短，順序與比例都不變。 */
type P2 = [number, number];
/** 屋簷下可以站、靠、坐的地方：門的兩旁。 */
export interface Perch { home: Home; node: string; at: P2; face: P2 }
/** 店裡客人看東西的位置。 */
interface Shelf { at: P2; face: P2 }
export interface Nooks { ground: Ground; perches: Perch[]; shelves: Map<string, Shelf[]>; beds: Map<string, { side: P2; at: P2[]; face: P2[] }>; seats: Map<string, Spot[]>; benches: { spot: Spot; at: string }[]; walks: Map<string, Map<string, number>>; yards: string[]; roads: string[] }

const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
/** 量出城裡哪些地方可以停下來。每一處都確認站得下、走得到。 */
export function nooks(city: City): Nooks {
  const { map } = city, ground = new Ground(map), pos = (n: string) => map.nodes[n]!, land = (p: P2) => (map.land?.(...p) ?? 0) + 0.3, r = new Rng(71);
  const perches: Perch[] = [], doors = city.homes.map((h) => pos(h.node));
  for (const h of city.homes) for (const u of [-1.05, 1.05, -1.9, 1.9, 2.7, -2.7]) {
    const x = h.spec.door + u; if (Math.abs(x) > h.spec.w / 2 - 0.3 || perches.filter((q) => q.home === h).length >= 2) continue;
    const at = into({ ...h, s: 1 }, x, h.spec.d / 2 + 0.34), door = pos(h.node); if (doors.some((d) => d !== door && far(d, at) < 1)) continue;
    const y = ground.height(...at, land(at)); if (!ground.clear(door, at, y, 0.24)) continue;
    perches.push({ home: h, node: h.node, at, face: into({ ...h, s: 1 }, x, h.spec.d / 2 + 6) });
  }
  const shelves = new Map<string, Shelf[]>(), beds: Nooks['beds'] = new Map(), seats = new Map<string, Spot[]>(), chairs = map.spots.filter((s) => s.kind === 'seat');
  for (const q of city.rooms) {
    if (q.id === 'inn') continue;
    const [cx, cz, c, s] = q.turn, at = (a: number, b: number): P2 => [cx + a * c + b * s, cz - a * s + b * c], stand = pos(`t${q.id}`), list: Shelf[] = [], door = pos(`i${q.id}`), y = q.y0 + 0.1;
    for (let i = 0; i < 260 && list.length < 5; i++) {
      const a = r.range(-q.hw + 0.5, q.hw - 0.5), b = r.range(-q.hd + 0.5, q.hd - 0.5), p = at(a, b);
      if (far(p, stand) < 0.9 || far(p, door) < 1.1 || q.way.some((w) => far(w, p) < 0.9) || list.some((o) => far(o.at, p) < 1.1)) continue;
      const [u, w] = ground.push(...p, y, 1.6, 0.3); if (far([u, w], p) > 0.02 || !ground.clear(stand, p, y, 0.22)) continue;
      // 面對最近的那面牆，像在看架上的東西
      const wall: P2 = q.hw - Math.abs(a) < q.hd - Math.abs(b) ? [Math.sign(a) * q.hw * 2, b] : [a, Math.sign(b) * q.hd * 2]; list.push({ at: p, face: at(...wall) });
    }
    shelves.set(q.id, list);
    const mine = chairs.filter((p) => p.pos[1] > q.y0 - 0.2 && p.pos[1] < q.top && Math.abs(c * (p.pos[0] - cx) - s * (p.pos[2] - cz)) < q.hw && Math.abs(s * (p.pos[0] - cx) + c * (p.pos[2] - cz)) < q.hd);
    const bed = city.placed.find((p) => p.kind === 'bedset' && Math.hypot(p.x - cx, p.z - cz) < 5.5);
    if (bed) {
      const l = (a: number, b: number) => into(bed, a, b); let side = l(0.95, 1.3); for (const p of [l(0.95, 1.3), l(0.95, 0.7), l(-0.95, 1.3), l(-0.95, 0.7), l(0, 2.4)]) { const [u, w] = ground.push(...p, y, 1.6, 0.2); if (far([u, w], p) < 0.05) { side = p; break; } }
      beds.set(q.id, { side, at: [l(-0.26, 1.86), l(0.26, 1.86)], face: [l(-0.26, 9), l(0.26, 9)] });
    }
    seats.set(q.id, mine.filter((p) => !bed || Math.hypot(p.pos[0] - bed.x, p.pos[2] - bed.z) > 1.7));
  }
  const roads = Object.keys(map.nodes).filter((n) => /^r\d/.test(n)), public9 = [...roads, ...Array.from({ length: 8 }, (_, k) => `p${k}`), 'k0', 'k1', 'k2', 'k3'];
  const benches = chairs.filter((s) => !city.rooms.some((q) => s.pos[0] > q.x0 && s.pos[0] < q.x1 && s.pos[2] > q.z0 && s.pos[2] < q.z1) && !city.sites.some((q) => Math.hypot(q.x - s.pos[0], q.z - s.pos[2]) < 3.4) && !city.outland.camps.some((q) => Math.hypot(q.x - s.pos[0], q.z - s.pos[2]) < 6) && (s.pos[0] > 21 || s.pos[2] < -6)).flatMap((spot) => {
    const p: P2 = [spot.pos[0], spot.pos[2]], at = public9.reduce((a, b) => (far(pos(a), p) <= far(pos(b), p) ? a : b)); return far(pos(at), p) < 5 ? [{ spot, at }] : []; // 太遠或隔著欄杆的椅子不去坐
  });
  // 孩子玩的地方：每一區幾個路口，同一帶的孩子會玩在一起
  const yards: string[] = []; for (const n of [...roads].sort((a, b) => (Number(a.slice(1)) * 37) % 101 - (Number(b.slice(1)) * 37) % 101)) if (yards.length < 22 && yards.every((o) => far(pos(o), pos(n)) > 30)) yards.push(n);
  return { ground, perches, shelves, beds, seats, benches, yards, roads, walks: new Map() };
}

const EARLY: Partial<Record<Job, [number, number]>> = { baker: [3.6, 4], vendor: [4.7, 5.3], carrier: [4.7, 5.8], fisher: [4.6, 5.9], elder: [4.9, 6.6], lampkeeper: [5.2, 6.4], guard: [5, 6.6], smith: [5.6, 6.3], herbalist: [5.6, 6.5], tailor: [5.9, 6.7], scholar: [6.1, 7], child: [6.6, 7.8], mason: [5.3, 6.6], gardener: [5.1, 6.5] };
/** 排出一個人平常的一天。 */
export function routine(city: City, nook: Nooks, c: Citizen, all: readonly Citizen[]): { plans: Plan[]; work: string; home?: string; /** 幾點睡。 */ bed: number } {
  const n9 = Number(c.id.slice(1)), r = new Rng(n9 * 7919 + 331), { map } = city, { job } = c, door = c.home.node, pos = (n: string) => map.nodes[n]!, here = pos(door), plaza = Array.from({ length: 8 }, (_, k) => `p${k}`), park = ['k0', 'k1', 'k2', 'k3'], chapel = ['chapelN', 'chapelE', 'chapelW'];
  /** 沿著路走最近的幾個；太遠的用直線距離墊在後面。 */
  const walk = (from: string) => nook.walks.get(from) ?? nook.walks.set(from, nook.ground.reach(from, 90)).get(from)!;
  const by = <T,>(l: readonly T[], at: (t: T) => string, k: number, from = door): T[] => { const w = walk(from), o = pos(from); return l.map((t) => [w.get(at(t)) ?? 200 + far(pos(at(t)), o), t] as const).sort((a, b) => a[0] - b[0]).slice(0, k).map((q) => q[1]); };
  const self = (n: string) => n, node = (q: { node: string }) => q.node, till = (q: Room) => `t${q.id}`, roads = (k: number, from?: string) => by(nook.roads, self, k, from), shops = city.rooms.filter((q) => q.till), center = (q: Room) => [q.turn[0], q.turn[1]], rest: Task = { at: door, act: 'home', time: 200 }, home = (span: number): Task => ({ at: door, act: 'home', time: 60, span });
  const spot = (at: string, act: Task['act'], span: number, d = 0.5): Task => { const [x, z] = pos(at), a = r.range(0, 6.28); return { at, act, time: 20, span, face: [x + Math.cos(a) * 3, z + Math.sin(a) * 3], ...(act === 'chat' || act === 'look' ? { stand: [[x + Math.cos(a) * d, z + Math.sin(a) * d]] as P2[] } : {}) }; };
  const perch = (q: Perch, act: Task['act'], span: number): Task => ({ at: q.node, act, time: 20, span, stand: [q.at], face: act === 'chat' ? [q.at[0] * 0.5 + q.face[0] * 0.5, q.at[1] * 0.5 + q.face[1] * 0.5] : q.face });
  const porch = (k = 7) => r.pick(by(nook.perches, node, k)), own = nook.perches.filter((q) => q.home === c.home);
  const shop = (q: Room, span: number): Task => { const l = nook.shelves.get(q.id)!, chair = nook.seats.get(q.id)!, s = l.length ? r.pick(l) : null; if (chair.length && r.next() < 0.5) { const p = r.pick(chair); return { at: `t${q.id}`, act: q.kind === 'bakery' ? 'feast' : 'read', time: 30, span, seat: [p.pos[0], p.pos[2]] }; } return s ? { at: `t${q.id}`, act: 'buy', time: 20, span, stand: [s.at], face: s.face } : { at: `t${q.id}`, act: 'buy', time: 20, span, face: [q.till![0], q.till![2]] }; };
  const bench = (act: Task['act'], span: number): Task | null => { const l = by(nook.benches, (q) => q.at, 8), q = l.length ? r.pick(l) : null; return q && walk(door).has(q.at) ? { at: q.at, act, time: 30, span, seat: [q.spot.pos[0], q.spot.pos[2]] } : null; };
  const stalls = city.placed.filter((p) => p.kind === 'stall'), market = (span: number): Task => { const s = r.pick(stalls), a = (s.yaw * Math.PI) / 180, k = r.range(-0.7, 0.7), at: P2 = [s.x + Math.sin(a) * 1.5 + Math.cos(a) * k, s.z + Math.cos(a) * 1.5 - Math.sin(a) * k]; return { at: plaza.reduce((p, q) => (far(pos(p), at) < far(pos(q), at) ? p : q)), act: 'buy', time: 20, span, stand: [at], face: [s.x, s.z] }; };

  // ---- 早上出門前的事：挑水、買麵包、掃門口、坐在門邊醒一醒 ----
  const morning = (): Task[] => {
    const q = r.next(), bank = by([...city.banks.map((b) => ({ at: b.node, stand: b.stand, face: b.face })), { at: 'k1', stand: pos('k1'), face: [165, 72] as P2 }, { at: 'p0', stand: [87.2, 32] as P2, face: [90, 32] as P2 }, { at: 'well', stand: [-6.2, 9.4] as P2, face: [-6.6, 10.4] as P2 }], (b) => b.at, 1)[0]!;
    if (q < 0.34 && far(bank.stand, here) < 70) return [{ at: bank.at, act: 'draw', time: 10, span: 0.14, stand: [bank.stand], face: bank.face }, { ...home(0.4), pail: true }];
    if (q < 0.56) { const b = by(shops.filter((s) => s.kind === 'bakery'), till, 1)[0]!; return [{ ...shop(b, 0.2), act: 'buy', seat: undefined } as Task, { ...home(0.5), carry: true }]; }
    if (q < 0.76 && own.length) return [perch(r.pick(own), 'sweep', 0.45), home(0.4)];
    if (own.length) return [perch(r.pick(own), r.pick(['stoop', 'snack', 'stretch', 'lean'] as const), 0.5), home(0.35)];
    return [home(0.6)];
  };
  // ---- 閒下來：靠牆、坐著、吃東西、找朋友、逛店、等人 ----
  const pal = all.find((o) => o.id === c.friend), meet = pal && by(nook.perches, node, 3, (Number(pal.id.slice(1)) < n9 ? pal : c).home.node)[0];
  const ease = (n: number): Task[] => Array.from({ length: n }, (): Task[] => {
    const q = r.next(), span = r.range(0.7, 1.4), stay = (k: number, a: Task['act'][]): Task[] => { const p = porch(k); return a.map((act) => perch(p, act, span / a.length + 0.2)); };
    if (q < 0.15) return stay(6, ['chat', 'lean']); if (q < 0.24) return stay(6, ['lean']); if (q < 0.33) return stay(3, ['stoop', 'chat']); if (q < 0.4) return stay(5, ['snack', 'look']);
    if (q < 0.74) return [shop(r.pick(by(shops, till, 4)), span)]; if (q < 0.78) return [market(span * 0.6)]; if (q < 0.9) { const b = bench(r.pick(['sit', 'sit', 'snack'] as const), span * 1.3); return b ? [b] : stay(5, ['look']); }
    return [spot(r.next() < 0.75 ? r.pick(roads(7)) : r.pick(by([...park, ...plaza], self, 3)), 'chat', span, 1)];
  }).flat();
  const noonish = (): Task[] => { const q = r.next(); return q < 0.3 ? [home(1.2)] : q < 0.5 && own.length ? [perch(r.pick(own), 'snack', 0.7), perch(r.pick(own), 'chat', 0.6)] : q < 0.72 ? [bench('snack', 0.8) ?? perch(porch(), 'snack', 0.8), ...ease(1)] : [shop(r.pick(by(shops.filter((s) => s.kind === 'bakery'), till, 2)), 0.8), ...ease(1)]; };

  // 教書人帶著幾個孩子上課；座位就在他家裡
  const school = city.rooms.find((q) => q.name === '教書人的家'), teacher = all.find((o) => o.calling === '教書人'), desks = school ? nook.seats.get(school.id)! : [], row = school && teacher && job === 'child' ? by(all.filter((o) => o.job === 'child'), (o) => o.home.node, desks.length, teacher.home.node).indexOf(c) : -1;

  // ---- 工作 ----
  const keeper = c.keeper ? city.rooms.find((q) => q.id === c.keeper)! : null, { camps, trail, gates } = city.outland, abroad = !keeper && !c.calling && row < 0 && (job === 'climber' ? r.next() < 0.62 : r.next() < 0.26 && ['guard', 'carrier', 'gardener', 'mason', 'child'].includes(job));
  // 城外的去處要當天來回走得到：沿路量，挑最近的兩個營地和附近的小路。住營地的登環者從營地算起
  const tent = job === 'climber' ? r.pick(camps) : null, out = abroad ? nook.ground.reach(tent?.node ?? door, tent ? 150 : 420) : new Map<string, number>(), dist = (n: string) => out.get(n) ?? 1e9, camp = tent ?? r.pick([...camps].sort((a, b) => dist(a.node) - dist(b.node)).slice(0, 2).filter((q, i) => !i || out.has(q.node))), road = [...new Set(trail.flat())].filter((n) => out.has(n)).sort((a, b) => dist(a) - dist(b)).slice(0, 26); if (!road.length) road.push(camp.node);
  const campSeat = (span: number, act: Task['act'] = 'sit'): Task => ({ at: camp.node, act, time: 60, span, seat: r.pick(camp.seats) }), beside = (n: string, act: Task['act'], span: number): Task => { const [x, z] = pos(n), a = r.range(0, 6.28), d = r.range(2, 3.4); return { at: n, act, time: 20, span, face: [x + Math.cos(a) * 9, z + Math.sin(a) * 9], stand: [[x + Math.cos(a) * d, z + Math.sin(a) * d]] }; };
  let work: Task[] = [], place = '';
  const e = EARLY[job] ?? [5.6, 7.2], up = r.range(...e);
  if (keeper) { work = [{ at: `t${keeper.id}`, act: 'tend', time: 150, span: 3, stand: keeper.way, face: [keeper.till![0], keeper.till![2]] }]; place = keeper.name; }
  else if (abroad) {
    // 這些人的日子在城外：守門、跑遠路、採藥、修路、撒野，或是還沒找到住處的登環者
    if (job === 'guard') { const i = [0, 1, 2, 3].reduce((a, b) => (dist(gates[a]!) <= dist(gates[b]!) ? a : b)), g = GATES[i]!, k = gates[i]!, s = r.pick([-1, 1]), [x, z] = pos(k); work.push({ at: k, act: 'guard', time: 240, span: 4, stand: [[x + g.out[0] * 5 + g.out[1] * s * 3.1, z + g.out[1] * 5 + g.out[0] * s * 3.1]], face: [g.x + g.out[0] * 40, g.z + g.out[1] * 40] }); place = g.name; }
    else if (job === 'carrier') { const q = r.pick(by(shops, till, 5)), cart = r.next() < 0.7; work.push(cart ? { ...spot(roads(3, till(q))[r.int(0, 2)]!, 'load', 0.3), cart } : { ...shop(q, 0.3), carry: true }, { ...spot(camp.node, 'load', 0.4), cart }, campSeat(0.8)); place = camp.name; }
    else if (job === 'gardener') { for (let k = 0; k < 3; k++) work.push(beside(r.pick(road), 'crouch', r.range(0.6, 1.2)), beside(r.pick(road), 'look', 0.3)); place = '城外的小路'; }
    else if (job === 'mason') { work.push(beside(r.pick(road), 'hammer', 1), beside(r.pick(road), 'look', 0.3), campSeat(0.8)); place = '城外的小路'; }
    else if (job === 'child') { for (let k = 0; k < 5; k++) work.push({ ...beside(r.pick(road.slice(0, 9)), r.pick(['play', 'play', 'look', 'crouch'] as const), r.range(0.25, 0.6)), run: true }); place = '城門外'; }
    else { work.push(beside(r.pick(road), 'look', 0.4), campSeat(1.4), beside(r.pick(road), 'chat', 0.5), beside(camp.node, 'chop', 0.6), campSeat(1.1, 'drink')); place = camp.name; }
  }
  else switch (job) {
    case 'guard': { const a = roads(26), from = r.pick(a), b = r.pick(roads(6, from)), d = r.pick(roads(6, b)); for (const n of [from, b, d, r.next() < 0.3 ? r.pick([...chapel, ...plaza]) : b]) work.push(spot(n, 'guard', r.range(0.9, 1.6))); place = '巡邏路線'; break; }
    case 'carrier': { const cart = r.next() < 0.5, from = r.pick(by(shops, till, 6)); for (const q of [from, by(shops, till, 2, till(from))[1]!]) work.push(cart ? { ...spot(roads(3, till(q))[r.int(0, 2)]!, 'load', 0.6), cart } : { ...shop(q, 0.5), act: 'buy', carry: true, seat: undefined } as Task, { ...spot(roads(4, till(q))[r.int(0, 3)]!, 'load', 0.4), cart }); { const q = r.pick(by(nook.perches, node, 6, till(from))); work.push(perch(q, r.pick(['lean', 'stoop'] as const), 0.9), perch(q, 'chat', 0.6)); } place = '全城的店'; break; }
    case 'vendor': { const s = stalls[all.filter((o) => o.job === 'vendor').indexOf(c) % Math.max(1, stalls.length)]; if (s) { const a = (s.yaw * Math.PI) / 180, x = s.x - Math.sin(a) * 1.15, z = s.z - Math.cos(a) * 1.15, e9: P2 = [s.x + Math.cos(a) * 1.9, s.z - Math.sin(a) * 1.9]; work.push({ at: plaza.reduce((p, q) => (far(pos(p), [s.x, s.z]) < far(pos(q), [s.x, s.z]) ? p : q)), act: 'tend', time: 160, span: 3, stand: [e9, [e9[0] - Math.sin(a) * 1.15, e9[1] - Math.cos(a) * 1.15], [x, z]], face: [s.x + Math.sin(a) * 3, s.z + Math.cos(a) * 3] }); } place = '根心廣場'; break; }
    case 'fisher': for (const b of [r.pick(by(city.banks, node, 8)), r.pick(by(city.banks, node, 8))]) work.push({ at: b.node, act: 'fish', time: 90, span: r.range(1.6, 2.6), stand: [b.stand], face: b.face }); work.push(...(r.next() < 0.5 ? [perch(porch(), 'stoop', 0.6)] : [])); place = '運河邊'; break;
    case 'gardener': for (const n of [r.pick(park), r.pick(park), r.pick(roads(10))]) work.push(spot(n, r.pick(['sweep', 'crouch'] as const), r.range(1.2, 2), 1)); place = '根鬚園'; break;
    case 'lampkeeper': for (const n of chapel) work.push(spot(n, r.next() < 0.5 ? 'pray' : 'sweep', r.range(1.2, 1.9))); place = '燈堂'; break;
    case 'mason': { const at = r.pick(by(nook.perches, node, 20)); for (const q of r.next() < 0.5 ? [at] : [at, by(nook.perches, node, 4, at.node)[3]!]) work.push(...(['hammer', 'look', 'hammer', 'load'] as const).slice(0, r.int(2, 4)).map((act) => ({ ...perch(q, act, act === 'look' ? 0.4 : r.range(0.7, 1.3)), face: [q.home.x, q.home.z] as P2 }))); work.push(perch(at, r.pick(['snack', 'chat', 'lean'] as const), 0.6)); } place = '城裡的石牆'; break;
    case 'child': { const yard = by(nook.yards, self, 2); for (let k = 0; k < 5; k++) work.push({ ...spot(k === 4 ? r.pick(roads(7)) : yard[k > 2 ? 1 : 0] ?? door, r.pick(['play', 'play', 'crouch', 'chat', 'listen'] as const), r.range(0.5, 1.1), r.range(0.7, 1.9)), run: true }); break; }
    default: work.push(...ease(3)); if (walk(door).has('chapelN')) work.push(spot(r.pick(chapel), 'pray', 0.8));
  }
  // ---- 屋裡看得到的人：吃飯、看書、睡覺 ----
  const den = !keeper && c.home.room ? city.rooms.find((q) => q.id === c.home.room)! : null, order = den ? all.filter((o) => o.home === c.home).indexOf(c) : 0, chairs = den ? nook.seats.get(den.id)! : [], bedAt = den ? nook.beds.get(den.id) : undefined, chair = chairs.length ? chairs[order % chairs.length]! : null;
  const indoors = (act: Task['act'], span: number): Task => (den && chair ? { at: `t${den.id}`, act, time: 60, span, seat: [chair.pos[0], chair.pos[2]] } : home(span)), sleep: Task = den && bedAt && order < 2 ? { at: `t${den.id}`, act: 'sleep', time: 9e9, stand: [bedAt.side, bedAt.at[order]!], face: bedAt.face[order]! } : rest;

  // ---- 串成一天 ----
  const noon = r.range(11.2, 12.7), night = job === 'guard' && !abroad && r.next() < 0.24, bed = job === 'child' ? r.range(19, 20) : job === 'baker' ? r.range(19.4, 20) : r.range(20.3, 22.3), supper = Math.min(bed - 0.9, r.range(17.4, 19.2));
  if (night) { const beat9 = work.map((t): Task => ({ ...t, span: r.range(0.9, 1.6) })); return { plans: [{ from: 0, tasks: beat9 }, { from: 5.4, tasks: [rest], sure: true }, { from: 12.6 + r.next(), tasks: ease(3) }, { from: 17.4, tasks: [rest], sure: true }, { from: 19.6, tasks: beat9 }], work: '夜裡的街道', bed: 30 }; }
  if (job === 'climber' && abroad) { const fire = [campSeat(2), campSeat(1.5, 'chat')]; return { plans: [{ from: 0, tasks: [{ at: camp.node, act: 'nap', time: 200, seat: r.pick(camp.seats) }] }, { from: 6 + r.next(), tasks: work }, { from: 17.5, tasks: fire }], work: place, home: camp.node, bed: 30 }; }
  const plans: Plan[] = [{ from: 0, tasks: [sleep] }], start = up + r.range(0.7, 1.3);
  if (keeper) {
    const s: Task = own.length ? perch(r.pick(own), 'sweep', 0.5) : home(0.4);
    plans.push({ from: up, tasks: job === 'baker' ? work : [s, home(0.2)] }); if (job !== 'baker') plans.push({ from: up + 0.6, tasks: work });
    const shut = r.range(18, 19.2); plans.push({ from: shut, tasks: own.length ? [{ ...perch(r.pick(own), r.pick(['stoop', 'lean', 'chat', 'snack'] as const), 0.8) }, { at: `t${keeper.id}`, act: 'sweep', time: 30, span: 0.6 }] : [rest] });
  } else {
    plans.push({ from: up, tasks: job === 'vendor' ? work : den ? [indoors('feast', 0.5), ...morning()] : morning() });
    if (job !== 'vendor') plans.push({ from: start, tasks: work }, ...(abroad ? [] : [{ from: noon, tasks: den && r.next() < 0.5 ? [indoors('feast', 1)] : noonish() }, { from: noon + 1.4, tasks: work }]));   // 出城的人在外面吃，不為了午飯走回來
    if (row >= 0 || (c === teacher && desks.length)) { const q = desks[Math.max(0, row)]!; plans.splice(-2, 0, { from: 8.8, sure: true, tasks: [row >= 0 ? { at: `t${school!.id}`, act: 'write', time: 60, span: 3, seat: [q.pos[0], q.pos[2]] } : { at: `t${school!.id}`, act: 'tell', time: 60, span: 3, face: center(school!) as P2 }] }); const keep = plans.at(-2)!; if (keep.from < 11.4) keep.from = 11.4; }
    const eve = Math.min(supper - 1.2, r.range(15.6, 17.4)); plans.push({ from: job === 'vendor' ? Math.max(17, eve) : eve, tasks: job === 'child' ? work : ease(3) });
  }
  // 大多數人入夜前就回家；有些人吃過飯再出來坐坐，一定趕在睡前回去
  if (!keeper) plans.push({ from: supper, tasks: [indoors('feast', 0.9), indoors(r.next() < 0.5 ? 'read' : 'sit', 1.4)], sure: true });
  if (job !== 'child' && r.next() < 0.34 && bed - supper > 1.6) { const q = pal && meet && r.next() < 0.6 ? [perch(meet, 'chat', 2)] : r.next() < 0.5 ? [perch(porch(5), r.pick(['stoop', 'chat', 'lean'] as const), 2)] : [spot(r.pick(r.next() < 0.3 ? plaza : roads(6)), 'chat', 1, 1.2)]; plans.push({ from: Math.max(supper + 0.9, 19.2), tasks: q }); }
  plans.push({ from: bed, tasks: [sleep], sure: true });
  // 停下來的時間拉長：走一段路，就待上一陣子
  for (const p of plans) if (!p.sure) p.tasks = p.tasks.map((t) => (t.span && t.span >= 0.5 && !['home', 'tend'].includes(t.act) ? { ...t, span: t.span * 1.55 } : t));
  return { plans: plans.sort((a, b) => a.from - b.from), work: place || c.home.district, bed };
}
