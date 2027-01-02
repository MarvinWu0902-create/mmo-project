import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { FLORA, spotAt } from '../apps/client/src/town/flora.ts';
import { carve } from '../apps/client/src/town/carve.ts';
import { away, biome, buildCity, Ground, beyond, BRACKETS, BREATH, CAPS, DRAFTS, exhale, field, gap, GROVE, headroom, HOLLOWS, hollowOf, inhale, mouthAt, opened, PILLARS, PUFF, ready, roam, rover, SHAPES, shut, soil, soilAt, stand, terrain, Town, trail, wild, type Rover, type Steps, type V3 } from '@hengmu/core';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), city = buildCity(json('street'), json('city')), ground = new Ground(city.map);
const foot = { push: (x: number, z: number, y: number): [number, number] => ground.push(x, z, y, 1.62, 0.25), deck: (x: number, z: number, y: number) => ground.height(x, z, y), rain: 0, wind: 0.3, time: 0, say: () => {} };
const put = (q: V3): Rover => rover([q[0], soil(q[0], q[2], q[1] + 0.4), q[2]]);
const still: Steps = { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false };
const face = (p: Rover, g: V3): number => Math.atan2(-(g[0] - p.pos[0]), -(g[2] - p.pos[2]));
const H = (n: number): number => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
function follow(way: V3[], o: { run?: boolean; hop?: boolean; t0?: number } = {}): { ok: boolean; sec: number; climb: number; bad: number; under: number } {
  const p = put(way[0]!); let i = 1, k = 0, climb = 0, bad = 0, under = 0;
  for (; i < way.length && k < 60 * 90; k++) {
    const g = way[i]!; if (Math.hypot(g[0] - p.pos[0], g[2] - p.pos[2]) < 1.1) { i++; continue; }
    foot.time = (o.t0 ?? 0) + k / 60; roam(p, { ...still, z: 1, yaw: face(p, g), sprint: o.run ?? true, jump: !!o.hop && k % 50 === 0 }, 1 / 60, foot);
    if (p.mode === 'climb') climb++; if (field(p.pos[0], p.pos[1] + 0.95, p.pos[2]) < 0.05) bad++; if (hollowOf(p.pos[0], p.pos[1] + 0.9, p.pos[2])) under++;
  }
  return { ok: i === way.length, sec: k / 60, climb, bad, under };
}

test('每條路兩個方向都走得通，用走的、用跑的都不會誤抓牆壁', () => {
  for (const w of HOLLOWS) for (const way of w.ways) for (const path of [way, [...way].reverse()]) for (const o of [{ run: true }, { run: false, t0: 7 }]) {
    const q = follow(path, o); expect(q.ok, `${w.name} ${path[0]} ${JSON.stringify(q)}`).toBe(true); expect(q.climb, `${w.name} 誤抓`).toBe(0); expect(q.bad).toBe(0); expect(q.under).toBeGreaterThan(60);
  }
}, 120000);
test('在洞裡亂走三百段，不穿地也不卡住', () => {
  for (const w of HOLLOWS) {
    const pts = w.ways.flat(); let stuck = 0, out = 0;
    for (let n = 0; n < 300; n++) {
      const p = put(pts[Math.floor(H(n) * pts.length)]!), from = [...p.pos]; let far = 0;
      for (let j = 0; j < 240; j++) { foot.time = n * 7 + j / 60; roam(p, { ...still, z: 1, yaw: H(n * 7 + Math.floor(j / 60)) * 6.28, sprint: j % 2 === 0, jump: H(n + j * 3) > 0.98 }, 1 / 60, foot); far = Math.max(far, Math.hypot(p.pos[0] - from[0]!, p.pos[1] - from[1]!, p.pos[2] - from[2]!)); if (!Number.isFinite(p.pos[0]) || p.pos[1] < -12 || field(p.pos[0], p.pos[1] + 0.95, p.pos[2]) < -0.3) { out++; break; } }
      if (far < 0.8) stuck++;
    }
    expect({ stuck, out }, w.name).toEqual({ stuck: 0, out: 0 });
  }
}, 120000);
test('開口都在洞口的圓裡，門檻接得上外面的地', () => {
  for (const w of HOLLOWS) {
    const seen = new Set<string>();
    for (let x = w.at[0] - w.reach - 8; x < w.at[0] + w.reach + 8; x += 0.7) for (let z = w.at[2] - w.reach - 8; z < w.at[2] + w.reach + 8; z += 0.7) if (gap(x, wild(x, z) - 0.02, z) > 0) { const m = mouthAt(x, z, -0.7); expect(m, `${w.name} ${x.toFixed(1)},${z.toFixed(1)} 破了一個不該有的洞`).not.toBeNull(); seen.add(m!.id); }
    expect([...seen].sort()).toEqual(w.mouths.map((m) => m.id).sort());
    for (const way of w.ways) for (let i = 0; i + 1 < way.length; i++) for (let k = 0, last = 1e9; k <= 20; k++) { const a = way[i]!, b = way[i + 1]!, t = k / 20, y = soil(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, a[1] + (b[1] - a[1]) * t + 0.3); if (last < 1e8) expect(Math.abs(y - last), `${w.name} 第 ${i} 段有台階`).toBeLessThan(0.45); last = y; }
  }
}, 60000);
test('地表、樹頂、洞底是三層：站在上面不會掉下去，從天井跳得進去', () => {
  for (const w of HOLLOWS) { const [x, y, z] = w.at; void y; if (w.id !== 'throat') { expect(wild(x, z)).toBeGreaterThan(20); } }
  expect(stand(-214, -206, 400)).toBeCloseTo(wild(-214, -206), 5); expect(soil(-214, -206, 2)).toBeLessThan(2); expect(soil(-218, -193, -9)).toBeLessThan(-9);
  // 大廳的地板和它底下那一層是分開的兩層
  expect(soil(-210.6, -201, 1.6)).toBeGreaterThan(1); expect(soil(-216, -194, -8)).toBeLessThan(-9);
  const p = rover([-203, wild(-203, -199) + 1, -199]); p.ground = false; for (let k = 0; k < 420; k++) roam(p, still, 1 / 60, foot); expect(p.ground).toBe(true); expect(p.pos[1]).toBeLessThan(2.2); expect(hollowOf(...p.pos)?.id ?? hollowOf(p.pos[0], p.pos[1] + 1, p.pos[2])?.id).toBe('lone');
});
test('頭不會穿過洞頂：跳起來會頂到，太低的地方會彎腰', () => {
  for (const w of HOLLOWS) for (const way of w.ways) for (let i = 1; i + 1 < way.length; i++) { const p = put(way[i]!); let top = 99; for (let k = 0; k < 90; k++) { roam(p, { ...still, jump: k % 40 === 0 }, 1 / 60, foot); top = Math.min(top, headroom(p.pos[0], p.pos[2], p.pos[1], wild(p.pos[0], p.pos[2]))); } expect(top, `${w.name} ${way[i]}`).toBeGreaterThan(1.7); expect(p.crouched).toBeLessThan(0.5); }
});
test('空牙爬得上去，也可以等它吐氣的時候乘上去；平常不吹', () => {
  const ride = (t0: number): number => { const p = rover([245.6, 15, 265.6]); p.ground = false; p.mode = 'glide'; let top = 0; for (let k = 0; k < 60 * 11; k++) { foot.time = t0 + k / 60; roam(p, still, 1 / 60, foot); top = Math.max(top, p.pos[1]); } return top; };
  expect(ride(0.8)).toBeGreaterThan(wild(248, 257.5) + 8); expect(ride(BREATH.last + 2)).toBeLessThan(16);
  // 貼著西壁爬到第二層上面，往左橫移就是第三層
  const p = put([244, 12.6, 266]); foot.time = BREATH.last + 2; let up = false; for (let k = 0; k < 60 * 40 && !up; k++) { const yaw = p.mode === 'climb' ? Math.atan2(p.wall[0], p.wall[2]) : Math.PI / 2, high = p.pos[1] > 22.5; roam(p, { ...still, x: high ? -1 : 0, z: high ? 0.25 : 1, yaw }, 1 / 60, foot); up = p.mode === 'walk' && p.ground && p.pos[1] > 23.5; } expect(up, `停在 ${p.pos}`).toBe(true);
  for (const b of BRACKETS) { const q = rover([b.x, b.y + 2.4, b.z]); q.ground = false; for (let k = 0; k < 120; k++) roam(q, still, 1 / 60, foot); expect(q.ground && Math.abs(q.pos[1] - b.y) < 0.7, `蕈架 ${b.y} 站不住`).toBe(true); }
});
test('風喉有陣風：順風跑得快，蹲下就不受影響；同一時刻永遠一樣', () => {
  const [a, b] = [HOLLOWS[1]!.ways[0]!, [...HOLLOWS[1]!.ways[0]!].reverse()]; expect(follow(a, { t0: 1 }).sec).toBeLessThan(follow(b, { t0: 1 }).sec - 1);
  expect(follow(a, { t0: 3 })).toEqual(follow(a, { t0: 3 })); expect(Math.max(...Array.from({ length: 40 }, (_, i) => inhale(i)))).toBeGreaterThan(0.95); expect(exhale(BREATH.last + 1)).toBe(0);
});
test('下面那一層回得來：大菇把人彈回大廳', () => {
  const p = rover([PUFF.x, PUFF.y + 4, PUFF.z]); p.ground = false; let top = -99; for (let k = 0; k < 240; k++) { roam(p, still, 1 / 60, foot); top = Math.max(top, p.pos[1]); } expect(top).toBeGreaterThan(-9.4 + 6);
});
test('樹、石頭、氣流、彈傘菇與石柱都不擋在洞口；草與驚鳥不長進去', () => {
  for (const w of HOLLOWS) for (const m of w.mouths) {
    expect(beyond(m.x, m.z)).toBeGreaterThan(20); if (m.kind === 'door') expect(trail(m.x + Math.sin(m.yaw) * 4, m.z + Math.cos(m.yaw) * 4), m.id).toBeLessThan(0.5);
    for (const s of SHAPES) if (s.kind === 'rock') expect(Math.hypot(s.a[0] - m.x, s.a[2] - m.z), m.id).toBeGreaterThan(m.r + s.ra);
    for (const [x, z, r] of DRAFTS) expect(Math.hypot(x - m.x, z - m.z)).toBeGreaterThan(r + 4); for (const [x, z, r] of CAPS) expect(Math.hypot(x - m.x, z - m.z), m.id).toBeGreaterThan(r + 2); for (const q of PILLARS) expect(Math.hypot(q[0] - m.x, q[1] - m.z)).toBeGreaterThan(m.r);
  }
  for (const t of GROVE) expect(gap(t.x, wild(t.x, t.z) - 0.1, t.z), `${t.x},${t.z} 的樹懸空`).toBeLessThan(0);
  for (const w of HOLLOWS) for (let i = 0; i < 400; i++) { const x = w.at[0] + (H(i) - 0.5) * 2 * w.reach, z = w.at[2] + (H(i + 900) - 0.5) * 2 * w.reach; if (gap(x, wild(x, z) - 0.05, z) > 0 && Math.hypot(wild(x + 0.8, z) - wild(x, z), wild(x, z + 0.8) - wild(x, z)) < 0.72) { expect(opened(x, z)).toBe(true); expect(trail(x, z), `${x},${z} 會長草`).toBeLessThan(1.9); }; }
});
test('從門口外面到洞的另一頭，沒有樹、石頭、柱子或植物擋路；換了樹種、加了新植物也一樣', () => {
  for (const w of HOLLOWS) {
    const walk: V3[] = w.ways.flatMap((way) => way.slice(0, -1).flatMap((a, i) => { const b = way[i + 1]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.5); return Array.from({ length: n }, (_, k): V3 => { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; return [x, soil(x, z, a[1] + (b[1] - a[1]) * t + 0.4), z]; }); }));
    // 從門外五公尺走到門檻的那一段也算
    for (const m of w.mouths) if (m.kind === 'door') for (let d = 2.4; d < 8; d += 0.5) { const x = m.x + Math.sin(m.yaw) * d, z = m.z + Math.cos(m.yaw) * d; walk.push([x, soil(x, z, m.y + 0.6), z]); }
    for (const [x, y, z] of walk) {
      for (const h of [0.5, 1, 1.6]) for (const s of SHAPES) if (Math.abs(s.a[0] - x) < 12 && Math.abs(s.a[2] - z) < 12) expect(away(s, x, y + h, z), `${w.name} ${x.toFixed(1)},${z.toFixed(1)} 被 ${s.kind} 擋住`).toBeGreaterThan(0.35);
      if (y < wild(x, z) - 0.5) continue; const b = biome(x, z);
      for (const t of GROVE) expect(Math.hypot(t.x - x, t.z - z), `${w.name} 門口有 ${t.kind}`).toBeGreaterThan(0.38 * t.s + 0.6);
      for (const f of FLORA) expect(f.grow(x, z, () => 0, spotAt(x, z, b, 1)), `${w.name} 門口 ${x.toFixed(1)},${z.toFixed(1)} 長了 ${f.kind}`).toBeNull();
    }
  }
}, 60000);
test('拔劍之後由戰鬥規則帶著走，在洞裡一樣走得通', () => {
  const g = terrain(new Town(city.map, 1, city.rooms));
  for (const w of HOLLOWS) for (const way of w.ways) { let [x, y, z] = put(way[0]!).pos, i = 1, k = 0; for (; i < way.length && k < 60 * 60; k++) { const q = way[i]!, dx = q[0] - x, dz = q[2] - z, l = Math.hypot(dx, dz); if (l < 1.1) { i++; continue; } [x, z] = g.walk(x, z, (dx / l) * 0.07, (dz / l) * 0.07, 0.35, y); y = g.height(x, z, y); } expect(i, `${w.name} 停在 ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`).toBe(way.length); }
}, 60000);
test('包住的程度：洞口是 0，越走越深；腳步聲認得洞裡的地', () => {
  for (const w of HOLLOWS) { const way = w.ways[0]!, at = (q: V3) => shut(q[0], q[1] + 1.2, q[2], wild(q[0], q[2])); expect(at(way[0]!)).toBe(0); expect(Math.max(...way.map(at)), w.name).toBeGreaterThan(0.7); }
  expect(soilAt(-189.5, 1.9, -191.6)).toBe('stone'); expect(soilAt(-196.6, 1.3, -201.4)).toBe('water'); expect(soilAt(422, 12.7, 113)).toBe('dirt'); expect(soilAt(253, 1.3, 262)).toBe('wood'); expect(soilAt(-165, 3, -176)).toBe('grass');
});
test('洞壁的網格沒有破洞：破邊只出現在洞口那一圈地表的邊上；電腦與手機的粗細都一樣', () => {
  for (const size of [0.6, 0.85]) for (const w of HOLLOWS) {
    const job = carve(w, size, [], (_x, _y, _z, _a, _b, _c, _d, o) => { o.set('#888888'); }, (_x, _z, _h, _s, o) => { o.set('#888888'); }); let r = job.next(); while (!r.done) r = job.next();
    const { geo, day } = r.value, ix = geo.index!.array, p = geo.getAttribute('position'), edge = new Map<number, number>(); expect(ix.length / 3).toBeLessThan(size < 0.7 ? 60000 : 30000);
    for (let i = 0; i < ix.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) { const u = ix[i + a]!, v = ix[i + b]!, k = Math.min(u, v) * 1e6 + Math.max(u, v); edge.set(k, (edge.get(k) ?? 0) + 1); }
    for (const [k, n] of edge) { if (n !== 1) continue; const v = Math.floor(k / 1e6), x = p.getX(v), y = p.getY(v), z = p.getZ(v), m = mouthAt(x, z, 4)!; expect(m, `${w.name} ${size} 破在 ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`).not.toBeNull(); expect(Math.hypot(m.x - x, m.z - z)).toBeGreaterThan(m.r); expect(gap(x, y, z), `${w.name} ${size} 洞壁破了 ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}，地表 ${wild(x, z).toFixed(1)}`).toBeLessThan(y > wild(x, z) - 0.9 ? 9 : -0.15); }
    const a = w.ways[0]![1]!; expect(day(a[0], a[1] + 1.5, a[2])).toBeGreaterThan(0.9); expect(Math.min(...w.ways[0]!.map((q) => day(q[0], q[1] + 1, q[2]))), w.name).toBeLessThan(0.75);
  }
}, 120000);
test('算距離不會因為有洞而變慢', () => {
  const time = (x: number, z: number): number => { let best = 1e9, s = 0; for (let r = 0; r < 5; r++) { const t = performance.now(); for (let i = 0; i < 30000; i++) s += field(x + (i % 40) - 20, 6, z + ((i * 7) % 40) - 20); best = Math.min(best, performance.now() - t); } expect(Number.isFinite(s)).toBe(true); return best; };
  time(-60, 60); const far = time(-100, -60); expect(time(-205, -205)).toBeLessThan(far * 1.6);
}, 60000);
test('什麼時候成立：跨夜、天氣、每幾天、雨剛停', () => {
  const k = { day: 5, hour: 22, weather: 'clear' as const, since: { rain: 100 } };
  expect(ready({}, k)).toBe(true); expect(ready({ hour: [20, 5] }, k)).toBe(true); expect(ready({ hour: [5, 20] }, k)).toBe(false); expect(ready({ hour: [20, 5] }, { ...k, hour: 3 })).toBe(true); expect(ready({ weather: ['rain'] }, k)).toBe(false); expect(ready({ every: [4, 1] }, k)).toBe(true); expect(ready({ every: [4, 2] }, k)).toBe(false); expect(ready({ after: 'rain' }, k)).toBe(true); expect(ready({ after: 'rain', within: 60 }, k)).toBe(false); expect(ready({ after: 'fog' }, k)).toBe(false);
});
