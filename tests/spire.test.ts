import { expect, test } from 'vitest';
import { CROWN, DOOR, barred, field, hull, inSpire, LEDGES, PAD, POSTS, roam, rover, SEED_TIME, SEEDS, SPIRE, Spire, stand, threshold, TIERS, TOWER, wild, type Rover, type Steps } from '@hengmu/core';

const calm = { push: (x: number, z: number): [number, number] => [x, z], deck: () => -99, rain: 0, wind: 0.2, time: 0, say: () => {} };
const step = (p: Rover, s: Spire, i: Partial<Steps>, open = true) => {
  if (inSpire(p.pos[0])) { p.lift = s.lift; s.step(1 / 60, p.pos, p.still); } else if (barred(p.pos, open)) p.pos[2] = DOOR.z + 0.5;
  roam(p, { x: 0, z: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false, ...i }, 1 / 60, calm);
  const was = inSpire(p.pos[0]), m = threshold(p.pos, p.vel[1], open); if (m) { if (was && p.pos[1] > 200) p.vel[1] = 19; p.pos = [p.pos[0] + m[0], p.pos[1] + m[1], p.pos[2] + m[2]]; } return m;
};
const face = (p: Rover, x: number, z: number) => Math.atan2(-(x - p.pos[0]), -(z - p.pos[2]));
/** 從中央的風飛到一個點。 */
function fly(p: Rover, s: Spire, to: readonly number[], secs = 40): boolean {
  for (let i = 0; i < secs * 60; i++) { const d = Math.hypot(to[0]! - p.pos[0], to[2]! - p.pos[2]); if (p.ground && d < 5 && Math.abs(p.pos[1] - to[1]!) < 3) return true; if (p.mode === 'climb') { step(p, s, { jump: true }); continue; } step(p, s, { yaw: face(p, to[0]!, to[2]!), z: d < 2 ? -1 : 1, jump: !p.ground && p.mode === 'walk' && i % 20 === 0, crouch: d < 2.5 && p.mode === 'glide' && p.pos[1] - to[1]! < 6 }); }
  return false;
}
const rise = (p: Rover, s: Spire) => { p.pos = [SPIRE.x + 1, p.pos[1], SPIRE.z]; p.mode = 'glide'; p.ground = false; p.stamina = 1; p.vel = [0, 2, 0]; for (let i = 0; i < 60 * 40 && p.pos[1] < s.lift - 2.5; i++) step(p, s, {}); };

test('塔門關著推不動，開了就走得進去，也走得出來', () => {
  const s = new Spire(), y = wild(DOOR.x, DOOR.z + 4); let p = rover([DOOR.x, y, DOOR.z + 4]);
  for (let i = 0; i < 240; i++) step(p, s, { z: 1 }, false); expect(inSpire(p.pos[0])).toBe(false); expect(p.pos[2]).toBeGreaterThan(DOOR.z - 0.2);
  p = rover([DOOR.x, y, DOOR.z + 4]); let fall = 0; for (let i = 0; i < 360; i++) { step(p, s, { z: 1 }); fall = Math.min(fall, p.vel[1]); } expect(fall, '進門不會往下掉').toBeGreaterThan(-4); expect(inSpire(p.pos[0])).toBe(true); expect(p.ground).toBe(true); expect(Math.abs(p.pos[1] - SPIRE.floor)).toBeLessThan(2.5);
  for (let i = 0; i < 900 && inSpire(p.pos[0]); i++) step(p, s, { z: 1, yaw: face(p, SPIRE.x, SPIRE.z + 60) }); expect(inSpire(p.pos[0])).toBe(false); expect(Math.abs(p.pos[1] - wild(p.pos[0], p.pos[2])), '出門也踩在地上').toBeLessThan(1); for (let i = 0; i < 60; i++) step(p, s, {}); expect(p.ground).toBe(true); expect(p.pos[2]).toBeGreaterThan(DOOR.z);
});
test('每一層都飛得到，醒了一層，風就吹得更高；最後從塔頂出去', () => {
  const s = new Spire(), p = rover([SPIRE.x + 1, SPIRE.floor, 0]);
  TIERS.forEach((t, n) => {
    rise(p, s); expect(p.pos[1], t.name).toBeGreaterThan(t.y + 4); expect(p.pos[1], t.name).toBeLessThan(t.y + 12);
    expect(fly(p, s, [t.x, t.y, t.z]), `飛到${t.name}`).toBe(true); expect(Math.abs(stand(t.heart[0], t.heart[2], t.heart[1] + 1) - t.heart[1]), `${t.name}的心結`).toBeLessThan(1.2); expect(field(t.heart[0], t.heart[1] + 1.4, t.heart[2])).toBeGreaterThan(0.5);
    if (n === 1) { rise(p, s); expect(fly(p, s, t.heart), '林架的心結在對面').toBe(true); } s.woken.add(t.land);
  });
  expect(s.whole).toBe(true); p.pos = [SPIRE.x + 1, 200, SPIRE.z]; p.mode = 'glide'; p.ground = false; let out = false; for (let i = 0; i < 1200 && !out; i++) out = !!step(p, s, {}); expect(out).toBe(true); let top = 0; for (let i = 0; i < 90; i++) { step(p, s, { z: 1, yaw: Math.PI }); top = Math.max(top, p.pos[1]); } expect(top).toBeGreaterThan(CROWN.y + 5);
  const c = rover([TOWER.x + 12, CROWN.y + 4, TOWER.z]); c.ground = false; for (let i = 0; i < 120; i++) step(c, s, {}); expect(c.ground).toBe(true); expect(c.pos[1]).toBeGreaterThan(CROWN.y - 3);
  for (let i = 0; i < 600 && !inSpire(c.pos[0]); i++) step(c, s, { z: 1, yaw: face(c, TOWER.x, TOWER.z) }); expect(inSpire(c.pos[0]), '跳回塔裡').toBe(true);
});
test('水架的睡蓮會把人彈到心結那麼高', () => {
  const s = new Spire(), t = TIERS[2]!, p = rover([PAD[0], PAD[1] + 2, PAD[2]]); p.ground = false; let top = 0; for (let i = 0; i < 240; i++) { step(p, s, {}); top = Math.max(top, p.pos[1]); } expect(top).toBeGreaterThan(t.heart[1] + 0.4); expect(Math.hypot(PAD[0] - t.heart[0], PAD[2] - t.heart[2])).toBeLessThan(9);
});
test('四顆風籽在時間內追得完，石柱四下轉得正，髓架要靜得下來', () => {
  const s = new Spire(), t = TIERS[3]!, p = rover([t.heart[0], t.y, t.heart[2]]); expect(s.touch(t)[0]?.type).toBe('scatter'); p.pos = [t.x, t.y, t.z];
  let n = 0; for (; n < SEED_TIME * 60 && !s.woken.has('high'); n++) { const k = s.got.findIndex((g) => !g), q = SEEDS[k]!, d = Math.hypot(q[0] - p.pos[0], q[2] - p.pos[2]), down = p.pos[1] + 0.9 - q[1]; step(p, s, { z: 1, sprint: true, yaw: face(p, q[0], q[2]), pitch: p.mode === 'glide' ? -Math.min(0.9, 0.28 + Math.max(0, down / Math.max(d, 1)) * 0.8) : 0, jump: !p.ground && p.mode === 'walk' && p.vel[1] < 0 }); }
  expect(s.woken.has('high'), `追了 ${(n / 60).toFixed(1)} 秒，拿到 ${s.got}`).toBe(true); expect(n / 60).toBeLessThan(SEED_TIME * 0.8);
  let found = false; for (let c = 0; c < 256 && !found; c++) { const q = new Spire(); for (let k = 0; k < 4; k++) q.turn([0, 1, 2][(c >> (k * 2)) % 3]!); found = q.woken.has('ruin'); } expect(found).toBe(true);
  const h = new Spire(), q = TIERS[5]!.heart; h.step(0.1, q, 0); for (let i = 0; i < 60 * 6; i++) h.step(1 / 60, q, i / 60); expect(h.woken.size).toBe(0); for (let i = 0; i < 60 * 3; i++) h.step(1 / 60, q, 9); expect(h.woken.has('pith')).toBe(true);
});
test('樹心是封閉的，歇腳的地方爬得到；亂走亂飛也不會穿牆', () => {
  for (const [x, y, z] of LEDGES) expect(field(x - (x - SPIRE.x) * 0.1, y + 1.2, z - (z - SPIRE.z) * 0.1)).toBeGreaterThan(0.4); for (const q of POSTS) expect(Math.abs(stand(q[0] + 1.5, q[2], q[1] + 1) - q[1])).toBeLessThan(1);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 30; n++) { const s = new Spire(); TIERS.slice(0, n % 6).forEach((t) => s.woken.add(t.land)); const t = TIERS[n % 6]!, p = rover([t.x, t.y, t.z]); for (let i = 0; i < 60 * 30; i++) { step(p, s, { z: 1, x: rnd() - 0.5, yaw: n + Math.sin(i / 180) * 2.4, sprint: n % 2 === 0, jump: rnd() < 0.02 }, false); } const [x, y, z] = p.pos; expect(inSpire(x)).toBe(true); expect(Math.hypot(x - SPIRE.x, z - SPIRE.z), `第 ${n} 次`).toBeLessThan(hull(Math.atan2(z - SPIRE.z, x - SPIRE.x), y) + 0.6); expect(y).toBeGreaterThan(SPIRE.floor - 4); }
});
