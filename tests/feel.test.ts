import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { bruise, gradeAt, roam, rover, slog, wild, WATER, beyond, type Footing, type Rover, type Steps } from '@hengmu/core';

const DT = 1 / 60, said: string[] = [], calm: Footing = { push: (x, z) => [x, z], deck: () => -99, rain: 0, wind: 0, time: 0, say: (t) => { said.push(t); } };
const go = (p: Rover, secs: number, i: Partial<Steps>, each?: () => void): void => { for (let t = 0; t < secs; t += DT) { roam(p, { x: 0, z: 1, yaw: 0, pitch: 0, sprint: false, crouch: false, jump: false, ...i }, DT, calm); each?.(); } };
const wing = (): Rover => { const p = rover([290, 900, 60]); p.mode = 'glide'; p.ground = false; return p; };

test('俯衝的速度換得回高度，但一定比掉下去的少', () => {
  const p = wing(); go(p, 2, {}); const y0 = p.pos[1]; go(p, 2, { pitch: -1 }); const y1 = p.pos[1], v = Math.hypot(p.vel[0], p.vel[2]); let top = y1; said.length = 0; go(p, 4, { pitch: 0.5 }, () => { top = Math.max(top, p.pos[1]); });
  expect(v).toBeGreaterThan(15); expect(top - y1).toBeGreaterThan(4.5); expect(top - y1).toBeLessThan((y0 - y1) * 0.7); expect(said).toContain('swoop');
  // 一直抬頭不會憑空變高；一波一波地飛也飛不上去
  const a = wing(), b = wing(); go(a, 20, { pitch: 0.6 }); for (let k = 0; k < 6; k++) { go(b, 1.6, { pitch: -1 }); go(b, 2.6, { pitch: 0.5 }); } expect(a.pos[1]).toBeLessThan(880); expect(b.pos[1]).toBeLessThan(880);
});
test('上坡吃力、下坡輕快，越陡差越多', () => {
  const v = [0, 10, 20, 30, 40, 50].map((d) => slog(Math.tan((d * Math.PI) / 180))); for (let i = 2; i < v.length; i++) expect(v[i]!).toBeLessThan(v[i - 1]!); expect(v[1]).toBeGreaterThan(0.85); expect(v[5]).toBeLessThan(0.5); expect(slog(-0.5)).toBeGreaterThan(1); expect(slog(-3)).toBeLessThan(1.2);
  // 真的地形上：同一面坡，往上跑比往下跑慢
  let up = 0, down = 0, n = 0; for (let x = 200; x < 420 && n < 12; x += 9) for (let z = -120; z < 260 && n < 12; z += 9) { const gx = gradeAt(x, z, 1, 0), gz = gradeAt(x, z, 0, 1), g = Math.hypot(gx, gz); if (g < 0.35 || g > 0.6 || beyond(x, z) < 20 || wild(x, z) < WATER + 1) continue; n++; for (const s of [1, -1]) { const p = rover([x, wild(x, z), z]), yaw = Math.atan2((-gx * s) / g, (-gz * s) / g); go(p, 0.5, { yaw, sprint: true }); const d = Math.hypot(p.pos[0] - x, p.pos[2] - z); if (s > 0) up += d; else down += d; } } expect(n).toBeGreaterThan(5); expect(up).toBeLessThan(down * 0.92);
});
test('很高摔下來會痛、會蹲一下，但不會因此歸根；跳一下完全沒事', () => {
  const drop = (h: number): Rover => { const p = rover([300, wild(300, -44) + h, -44]); p.ground = false; for (let t = 0; t < 12 && !p.ground; t += DT) go(p, DT / 2, { z: 0 }); return p; };
  expect(drop(1).harm).toBe(0); expect(drop(10).harm).toBe(0); const a = drop(30), b = drop(90); expect(a.harm).toBeGreaterThan(0); expect(b.harm).toBeGreaterThan(a.harm); expect(b.harm).toBeLessThan(45); expect(b.stoop).toBeGreaterThan(0.4); expect(bruise(22)).toBe(0);
});
test('畫面會用到的聲音都在', () => {
  const dir = new URL('../apps/client/', import.meta.url), src = ['src/game/main.ts', 'src/town/town.ts', 'src/town/outing.ts'].map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n'), names = new Set([...src.matchAll(/(?:(?:hear|play)\(|\bs\((?='[a-z0-9-]+', [\d.]))'([a-z][a-z0-9-]+)'/g)].map((m) => m[1]!)); for (const [, list] of src.matchAll(/(?:warm\(|FEEL = )\[([^\]]+)\]/g)) for (const [, n] of list!.matchAll(/'([a-z0-9-]+)'/g)) names.add(n!);
  expect(names.size).toBeGreaterThan(60); expect([...names].filter((n) => !existsSync(new URL(`public/audio/${n}.mp3`, dir)))).toEqual([]);
});
