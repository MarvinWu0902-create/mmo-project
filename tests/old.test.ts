import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { at3, BELLS3, burrow, CIRCLES, DECK3, ERA, field, GRAINS, HATCH, HOUSES3, inOld, MOMENTS, OLD, oldFloor, oldGap, roam, rover, stairAt, STAIR3, stand, trail, wild, Yesterday, type Rover, type Steps } from '@hengmu/core';

const calm = { push: (x: number, z: number): [number, number] => [x, z], deck: () => -99, rain: 0, wind: 0.2, time: 0, say: () => {} };
const step = (p: Rover, y: Yesterday, i: Partial<Steps>) => { roam(p, { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false, ...i }, 1 / 60, calm); const m = burrow(p.pos); if (m) p.pos = [p.pos[0] + m[0], p.pos[1] + m[1], p.pos[2] + m[2]]; return y.step(1 / 60, p.pos); };
/** 一路走過幾個點；卡住就往旁邊讓。回傳有沒有走到。 */
function go(p: Rover, y: Yesterday, pts: [number, number][], secs = 40, fly = false): boolean {
  for (const [u, v] of pts) { let ok = false, stuck = 0, side = 1, last = 1e9; for (let i = 0; i < secs * 60; i++) { const dx = OLD.x + u - p.pos[0], dz = OLD.z + v - p.pos[2], d = Math.hypot(dx, dz); if (d < 0.9) { ok = true; break; } if (i % 30 === 0) { if (last - d < 0.3) { stuck = 50; side = -side; } last = d; } stuck--; if (p.mode === 'climb' && !fly) { step(p, y, { crouch: true }); continue; } step(p, y, { z: 1, x: stuck > 0 ? side * 1.4 : 0, yaw: Math.atan2(-dx, -dz) }); } if (!ok) { writeFileSync('/tmp/old.txt', `到不了 ${u},${v}，停在 ${(p.pos[0] - OLD.x).toFixed(1)},${p.pos[1].toFixed(1)},${(p.pos[2] - OLD.z).toFixed(1)} 時間 ${ERA.now} ${p.mode}\n`, { flag: 'a' }); return false; } }
  return true;
}
const uv = (q: readonly number[]): [number, number] => [q[0]! - OLD.x, q[2]! - OLD.z];

test('閣樓的窗子開在平地上，不擋路，也不壓到別的東西', () => {
  const y = wild(HATCH.x, HATCH.z); for (const [a, b] of [[0, 2], [0, 4], [2, 3], [-2, 3], [3, -3], [-3, -3], [0, -6]] as const) expect(Math.abs(wild(HATCH.x + a, HATCH.z + b) - y), `${a},${b}`).toBeLessThan(0.9);
  expect(trail(HATCH.x, HATCH.z)).toBeGreaterThan(6); for (const c of CIRCLES) expect(Math.hypot(c.x - HATCH.x, c.z - HATCH.z)).toBeGreaterThan(c.r + 5); for (const g of GRAINS) expect(Math.hypot(g.at[0] - HATCH.x, g.at[2] - HATCH.z)).toBeGreaterThan(6);
  const s = new Yesterday(), p = rover([HATCH.x, wild(HATCH.x, HATCH.z + 4), HATCH.z + 4]); for (let i = 0; i < 300 && !inOld(p.pos[0]); i++) step(p, s, { z: 1 }); expect(inOld(p.pos[0])).toBe(true); for (let i = 0; i < 30; i++) step(p, s, {}); expect(p.ground).toBe(true);
  for (let i = 0; i < 300 && inOld(p.pos[0]); i++) step(p, s, { z: 1, yaw: Math.PI }); expect(inOld(p.pos[0])).toBe(false); for (let i = 0; i < 30; i++) step(p, s, {}); expect(p.ground).toBe(true); expect(Math.abs(p.pos[1] - wild(p.pos[0], p.pos[2]))).toBeLessThan(0.3);
});
test('要在兩個時間之間切換，才走得到觀天樓頂', () => {
  const s = new Yesterday(), p = rover(at3(0, 60)), bell = (k: number) => { const [u, v] = uv(BELLS3[k]!); return [u + 1, v + 1.4] as [number, number]; };
  expect(go(p, s, [[0, 44], bell(0)])).toBe(true); expect(go(p, s, [[-9, 11], [-15, 1]], 8), '現在：斜街塌了').toBe(false);
  expect(go(p, s, [[-6, 16], bell(0)])).toBe(true); s.ring(); expect(go(p, s, [[-8, 12], [-15, 1], [-21, -9], [-35, -21], [-32, -38], [-27, -44]])).toBe(true); expect(go(p, s, [[-16, -57.5], [-6, -59.4]], 8), '那一天：關了門').toBe(false);
  expect(go(p, s, [[-22, -52], bell(1)])).toBe(true); s.ring(); expect(go(p, s, [[-16, -57.5], [-6, -59.4], [8, -62], [30, -71], bell(2)])).toBe(true); s.ring();
  const a = stairAt(0), ring: [number, number][] = [[a.u - 0.6, a.v + 2.2]]; for (let i = 0; i < STAIR3.n; i += 2) { const q = stairAt(i); ring.push([q.u, q.v]); } expect(go(p, s, [...ring, [DECK3.u, DECK3.v]], 12), '那一天：樓梯還在').toBe(true); expect(p.pos[1]).toBeGreaterThan(DECK3.y - 0.3); expect(s.truth).toBe(true);
});
test('六段片刻：那一天走得近聽得到，現在碰得到他們留下的東西', () => {
  const s = new Yesterday(); for (const m of MOMENTS) { ERA.now = 1; const w = at3(m.who[0], m.who[1]); expect(oldGap(w[0], w[1] + 1, w[2], 1), m.id).toBeGreaterThan(0.5); for (let i = 0; i < 50; i++) s.step(1 / 60, [w[0] + 1, w[1], w[2] + 1]); expect(s.heard.has(m.id), m.id).toBe(true); ERA.now = 0; const t = at3(m.thing[0], m.thing[1]); let near = false; for (let a = 0; a < 6.28; a += 0.4) if (field(t[0] + Math.cos(a) * 1.9, t[1] + 1, t[2] + Math.sin(a) * 1.9) > 0.4) near = true; expect(near, `${m.id} 的東西旁邊站得下人`).toBe(true); }
  ERA.now = 1; expect(s.mend('baker')).toEqual([]); ERA.now = 0; const all = MOMENTS.flatMap((m) => s.mend(m.id)); expect(all.filter((q) => q.type === 'mended').length).toBe(6); expect(all.at(-1)?.type).toBe('whole'); expect(new Yesterday().mend('baker')).toEqual([]);
});
test('離開之後時間回到現在；亂走不會穿出去', () => {
  const s = new Yesterday(); ERA.now = 1; s.step(0.1, [0, 0, 0]); expect(ERA.now).toBe(0); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 24; n++) { ERA.now = (n % 2) as 0 | 1; const spot = [[0, 30], [-25, -14], [-24, -50], [20, -67], [50, -70]][n % 5]!, p = rover(at3(spot[0]!, spot[1]!)); for (let i = 0; i < 60 * 25; i++) { step(p, s, { z: 1, x: rnd() - 0.5, yaw: n + Math.sin(i / 150) * 2.6, sprint: n % 3 === 0, jump: rnd() < 0.03 }); if (!inOld(p.pos[0])) break; if (i === 700) ERA.now = ERA.now ? 0 : 1; } if (!inOld(p.pos[0])) continue; expect(oldGap(...p.pos, ERA.now), `第 ${n} 次`).toBeGreaterThan(-3); expect(p.pos[1]).toBeGreaterThan(oldFloor(p.pos[0], p.pos[2]) - 0.5); } ERA.now = 0;
  expect(HOUSES3.length).toBeGreaterThan(20); expect(stand(OLD.x, OLD.z + 60, 30)).toBeGreaterThan(OLD.y + 4);
});
