import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { buildCity, Town, away, DEEP, depth, draft, field, floorAt, GROVE, isDeep, OLD_LAMPS, passage, PITH_GATE, roam, roofAt, rover, SHAFT, SHAPES, stand, trail, WATER, WELLS, wild, type Rover, type Steps } from '@hengmu/core';

const calm = { push: (x: number, z: number): [number, number] => [x, z], deck: () => -99, rain: 0, wind: 0.2, time: 0, say: () => {} };
const step = (p: Rover, i: Partial<Steps>) => { roam(p, { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false, ...i }, 1 / 60, calm); const m = passage(p.pos, p.vel[1]); if (m) p.pos = [p.pos[0] + m[0], p.pos[1] + m[1], p.pos[2] + m[2]]; };

test('井口在平地上，離小路不近不遠，樹與石頭都避開', () => {
  for (const q of WELLS) {
    expect(wild(q.x, q.z), q.name).toBeLessThan(q.y - 55); expect(depth(q.x, q.y - 30, q.z)).toBe(1); expect(depth(q.x, q.y + 3, q.z)).toBe(0);
    for (let a = 0; a < 6.28; a += 0.4) { const h = wild(q.x + Math.cos(a) * 8.5, q.z + Math.sin(a) * 8.5); expect(Math.abs(h - q.y), q.name).toBeLessThan(0.6); }
    expect(trail(q.x, q.z)).toBeGreaterThan(12); expect(GROVE.every((t) => Math.hypot(t.x - q.x, t.z - q.z) > 10)).toBe(true);
  }
});
test('走進井裡會掉到根底，張開葉翼順著風能回到地面', () => {
  for (const q of WELLS) {
    const p = rover([q.x + 9, wild(q.x + 9, q.z), q.z]); let crossed = 0, t = 0;
    for (; t < 60 * 20 && !(isDeep(p.pos[0]) && p.ground); t++) { const was = isDeep(p.pos[0]); step(p, was ? {} : { z: 1, yaw: Math.PI / 2 }); if (!was && isDeep(p.pos[0])) crossed = p.vel[1]; expect(p.pos.every(Number.isFinite)).toBe(true); }
    expect(crossed, q.name).toBeLessThan(-15); expect(p.ground, q.name).toBe(true); expect(p.pos[1], q.name).toBeLessThan(40);
    // 從井下的風往上：繞著中心轉
    p.pos = [q.u + 2, 60, q.w]; p.mode = 'glide'; p.ground = false; p.vel = [0, 0, 0]; p.stamina = 1; let top = -99;
    for (let i = 0; i < 60 * 70 && !(top > q.y + 4 && !isDeep(p.pos[0])); i++) { const c = isDeep(p.pos[0]) ? [q.u, q.w] : [q.x, q.z], dx = p.pos[0] - c[0]!, dz = p.pos[2] - c[1]!, a = Math.atan2(dx, dz); step(p, { yaw: a }); if (p.mode !== 'glide') { if (p.mode === 'climb') step(p, { jump: true }); else step(p, { jump: true }); } if (!isDeep(p.pos[0])) top = Math.max(top, p.pos[1]); }
    expect(top, `${q.name} 回到地面`).toBeGreaterThan(q.y + 3);
  }
});
test('根底是封閉的：四周是岩壁，走不出去，穹頂到處都夠高', () => {
  for (let a = 0; a < 6.28; a += 0.1) { const r = DEEP.r + 2, x = DEEP.x + Math.cos(a) * r, z = DEEP.z + Math.sin(a) * r; expect(floorAt(x, z)).toBeGreaterThan(roofAt(x, z) - 6); }
  for (let x = -130; x < 130; x += 9) for (let z = -130; z < 130; z += 9) if (Math.hypot(x, z) < 130) expect(roofAt(DEEP.x + x, z) - floorAt(DEEP.x + x, z)).toBeGreaterThan(25);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 40; n++) { const x = DEEP.x + (rnd() - 0.5) * 220, z = (rnd() - 0.5) * 220, p = rover([x, stand(x, z, 400), z]); for (let i = 0; i < 60 * 25; i++) { step(p, { z: 1, x: rnd() - 0.5, yaw: n + Math.sin(i / 200) * 2, sprint: n % 2 === 0, jump: rnd() < 0.01 }); } if (isDeep(p.pos[0])) { expect(Math.hypot(p.pos[0] - DEEP.x, p.pos[2])).toBeLessThan(DEEP.r + 12); expect(p.pos[1]).toBeGreaterThan(floorAt(p.pos[0], p.pos[2]) - 0.6); } }
});
test('在真正的城裡也走得通：從草地走進井口，一路掉到根底', () => {
  const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), city = buildCity(json('street'), json('city')), t = new Town(city.map, 1, city.rooms), q = WELLS[2]!; let shifts = 0;
  t.player.pos = [q.x + 10, wild(q.x + 10, q.z), q.z]; for (let i = 0; i < 60 * 14 && !(isDeep(t.player.pos[0]) && t.player.ground); i++) { t.step(1 / 60, { x: 0, z: isDeep(t.player.pos[0]) ? 0 : 1, yaw: Math.PI / 2, pitch: 0, sprint: false, crouch: false, jump: false }); if (t.shifted) shifts++; }
  expect(shifts).toBe(1); expect(isDeep(t.player.pos[0])).toBe(true); expect(t.player.ground).toBe(true); expect(t.outside).toBe(true);
});
test('五盞舊燈與門前都站得上去', () => {
  for (const l of OLD_LAMPS) { const y = floorAt(l.x, l.z); expect(y, l.name).toBeGreaterThan(WATER + 0.3); }
  expect(Math.abs(floorAt(PITH_GATE.x, PITH_GATE.z + 10) - 9)).toBeLessThan(0.8); expect(field(PITH_GATE.x, 11.5, PITH_GATE.z + 9)).toBeGreaterThan(1.5); void [away, draft, SHAFT, SHAPES];
});
