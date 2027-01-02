import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { Arena, BANDS, buildCity, CROWN, crownTop, field, IDLE, Prowl, Rng, stand, terrain, TOWER, Town, turn, WARDEN, Warden, type Blow, type Dir, type GameEvent, type Input, type Mark } from '@hengmu/core';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')), city = buildCity(json('street'), json('city'));
const scene = (): { t: Town; p: Prowl } => { const t = new Town(city.map, 1, city.rooms), p = new Prowl(t); t.player.pos = [TOWER.x + 4, crownTop(8) + 0.05, TOWER.z - 6]; t.player.ground = true; return { t, p }; };
const at = (x: number, z: number, o: Partial<Mark> = {}): Mark => ({ pos: [TOWER.x + x, crownTop(Math.hypot(x, z)), TOWER.z + z], ground: true, crouched: 0, alive: true, ...o });

const writeLog = (s: string): void => writeFileSync('/tmp/warden.json', s);
test('斷冠站得穩：地面高度和規則算的一樣', () => { for (let a = 0; a < 6.28; a += 0.5) for (const r of [6, 10, 15, 20, 22.5]) { const x = TOWER.x + Math.cos(a) * r, z = TOWER.z + Math.sin(a) * r; expect(Math.abs(stand(x, z, CROWN.y + 2) - crownTop(r))).toBeLessThan(0.05); expect(field(x, crownTop(r) + 1.2, z)).toBeGreaterThan(0.9); } });
test('平常在數年輪；走近才站起來，走遠就坐回去從頭數', () => {
  const w = new Warden(new Rng(3)), b: Blow[] = []; for (let i = 0; i < 60 * 20; i++) w.step(1 / 60, at(0, 20), b); expect(w.state).toBe('count'); expect(w.tally).toBeGreaterThan(7); expect(b.length).toBe(0);
  w.wake(); for (let i = 0; i < 60 * 5; i++) w.step(1 / 60, at(0, 12), b); expect(w.fighting).toBe(true); w.hp = 300; let forgot = false; for (let i = 0; i < 60 * 16; i++) if (w.step(1 / 60, { ...at(0, 40), pos: [TOWER.x, 200, TOWER.z + 60] }, b).includes('forget')) forgot = true; expect(forgot).toBe(true); expect(w.hp).toBe(w.max);
});
test('每一招都有預告、都躲得掉，而且不會踩進中央的洞或走出塔頂', () => {
  const seen = new Set<string>(), first = new Map<string, number>(); const w = new Warden(new Rng(9)), b: Blow[] = []; w.wake(); let last = w.state, since = 0;
  for (let i = 0; i < 60 * 240; i++) { if (i === 60 * 60) w.hp = w.max * 0.5; if (i === 60 * 130) w.hp = w.max * 0.2; const a = i / 300, r = 10 + 6 * Math.sin(i / 411), n = b.length; w.step(1 / 60, at(Math.sin(a) * r, Math.cos(a) * r), b); since += 1 / 60; if (b.length > n && !first.has(b[n]!.kind)) first.set(b[n]!.kind, since); if (w.state !== last) { last = w.state; since = 0; seen.add(last); } const q = Math.hypot(w.pos[0] - TOWER.x, w.pos[2] - TOWER.z); expect(q).toBeGreaterThan(CROWN.hole + 2); expect(q).toBeLessThan(20); expect([...w.pos, ...w.hand(1), ...w.hand(-1)].every(Number.isFinite)).toBe(true); }
  for (const s of ['slam', 'sweep', 'rings', 'roll', 'broken']) expect([...seen], s).toContain(s); for (const k of ['slam', 'sweep', 'burst', 'roll']) expect(first.get(k) ?? 9, k).toBeGreaterThan(0.25);
});
test('跳得過震波、蹲得過橫掃、站對年輪就沒事', () => {
  const run = (set: (w: Warden) => void, m: (t: number, w: Warden) => Mark, secs: number): string[] => { const w = new Warden(new Rng(5)), b: Blow[] = [], out: string[] = []; w.wake(); set(w); for (let i = 0; i < secs * 60; i++) out.push(...w.step(1 / 60, m(i / 60, w), b)); return [...out, ...b.map((q) => q.kind)]; };
  const sweep = (w: Warden) => { w.state = 'sweep'; w.t = 0; w.pos = at(0, 12).pos; w.yaw = 0; }; expect(run(sweep, () => at(0, 15.5), 1.4)).toContain('sweep'); expect(run(sweep, () => at(0, 15.5, { crouched: 1 }), 1.4)).toContain('under'); expect(run(sweep, () => at(0, 15.5, { crouched: 1 }), 1.4)).not.toContain('sweep');
  const slam = (w: Warden) => { w.state = 'slam'; w.t = 0; w.pos = at(0, 12).pos; w.yaw = 0; }; expect(run(slam, () => at(0, 16.5), 1.3)).toContain('slam');
  const side = (jump: boolean) => run(slam, (_t, w) => { const q = w.waves[0], d = q ? Math.hypot(TOWER.x - 10 - q.x, TOWER.z + 16 - q.z) - q.r : 9, up = jump && Math.abs(d) < 1.6; const m = at(-10, 16, { ground: !up }); if (up) m.pos[1] += 0.6; return m; }, 2); expect(side(false)).toContain('wave'); expect(side(true)).not.toContain('wave');
  const ring = (w: Warden) => { w.hp = w.max * 0.5; w.state = 'rings'; w.t = 0; w.pos = at(0, 9).pos; w.lit = [2, 4]; }; expect(run(ring, () => at(0, 14), 2.6)).toContain('burst'); const safe = run(ring, () => at(0, 18), 2.6); expect(safe.filter((q) => q === 'burst').length).toBe(1); expect(BANDS.length).toBe(5);
});
/** 會看預告的玩家：跳、蹲、彈反、換年輪，破綻時才打。 */
function spar(seed: number, skill: number): { secs: number; won: boolean; taken: number; parries: number } {
  const { p } = scene(), g = p.warden, rng = new Rng(seed); let secs = 0, block = 0, n = 0; const dirs: Dir[] = ['left', 'right', 'down', 'up'];
  for (; secs < 420; secs += 1 / 60) {
    const q = p.arena.player, dx = g.pos[0] - q.pos[0], dz = g.pos[2] - q.pos[2], d = Math.hypot(dx, dz), yaw = Math.atan2(-dx, -dz), i: Input = { ...IDLE, yaw, pitch: g.state === 'broken' ? 0 : 0.12 }, r = Math.hypot(q.pos[0] - TOWER.x, q.pos[2] - TOWER.z); block = Math.max(0, block - 1 / 60);
    const notice = rng.next() < skill, out = (v: number) => { const ux = (q.pos[0] - TOWER.x) / (r || 1), uz = (q.pos[2] - TOWER.z) / (r || 1); i.x = (ux * Math.cos(yaw) - uz * Math.sin(yaw)) * v; i.z = (-ux * Math.sin(yaw) - uz * Math.cos(yaw)) * v; };
    const hit = (g.state === 'slam' && g.t > WARDEN.slam.tell + 0.06) || (g.state === 'sweep' && g.t > WARDEN.sweep.tell + 0.04 && g.t < WARDEN.sweep.tell + 0.44); if (hit && block <= 0 && rng.next() < skill * 0.24) block = 0.3; i.block = block > 0;
    const wave = g.waves.find((w) => { const e = Math.hypot(q.pos[0] - w.x, q.pos[2] - w.z) - w.r; return e > 0.4 && e < 2; }); if (wave && notice) i.jump = true;
    if (g.state === 'rings') { const b = BANDS.findIndex(([a, c]) => r >= a && r < c), to = BANDS.findIndex((_, k) => !g.lit.includes(k) && Math.abs(k - b) <= 1); if (g.lit.includes(b) && to >= 0 && notice) out(to > b ? 1 : -1); } else if (g.state === 'roll') { if (notice) out(r < Math.hypot(g.pos[0] - TOWER.x, g.pos[2] - TOWER.z) ? (r < 8.5 ? 0 : -1) : r > 21 ? 0 : 1); } else if (d > 2.5) i.z = 1; else if (d < 1.7) i.z = -0.4;
    const open = g.state === 'stuck' || g.state === 'broken' || (g.state === 'walk' && d < 3.2); if (g.state === 'broken' && d < 3.6 && q.cooldown.dawn <= 0 && q.stamina > 20 && q.act === 'none') { if (q.charged < 0.33) i.charge = 'dawn'; } else if (open && d < 3.6 && q.act === 'none' && q.stamina > 22) i.attack = dirs[n++ % 4]!;
    p.sight = yaw + Math.PI; const e: GameEvent[] = p.step(1 / 60, i); if (e.some((v) => v.type === 'dead')) return { secs, won: false, taken: p.arena.score.taken, parries: p.arena.score.parries }; if (g.state === 'kneel') return { secs, won: true, taken: p.arena.score.taken, parries: p.arena.score.parries };
  }
  return { secs, won: false, taken: p.arena.score.taken, parries: p.arena.score.parries };
}
test('會看預告的人打得贏，要打上幾分鐘；不看預告的人會倒下', () => {
  const good = [1, 2, 3, 4].map((s) => spar(s, 0.9)), bad = [5, 6, 7].map((s) => spar(s, 0.03)), log = JSON.stringify({ good, bad }); writeLog(log);
  expect(good.filter((g) => g.won).length, log).toBeGreaterThanOrEqual(3); for (const g of good.filter((q) => q.won)) { expect(g.secs, log).toBeGreaterThan(50); expect(g.secs, log).toBeLessThan(300); } expect(bad.filter((g) => !g.won).length, log).toBeGreaterThanOrEqual(2);
});
test('跪下之後可以陪他數完，之後就一直坐在那裡', () => {
  const w = new Warden(new Rng(2)), b: Blow[] = [], out: string[] = []; w.wake(); w.step(4, at(0, 12), b); w.hurt(9999, true); expect(w.state).toBe('kneel'); expect(w.fighting).toBe(false); expect(w.join()).toBe(true); for (let i = 0; i < 60 * 10; i++) out.push(...w.step(1 / 60, at(0, 12), b)); expect(out.filter((q) => q === 'number').length).toBe(5); expect(out).toContain('peace'); expect(w.state).toBe('calm'); void [Arena, terrain, turn, WARDEN];
});
test('被滾動撞到會往旁邊彈開，鏡頭不會進到他身體裡', () => {
  for (const r of [9, 12, 16]) for (const d of [5, 9]) { const { p } = scene(), g = p.warden, q = p.arena.player; g.wake(); p.draw(); g.state = 'roll'; g.t = 0; g.pos = at(0, r).pos; q.pos = [...at(Math.sin(d / r) * r, Math.cos(d / r) * r).pos]; g.yaw = Math.PI / 2; let near = 99, hurt = 0; for (let i = 0; i < 60 * 5 && g.state === 'roll'; i++) { const e = p.step(1 / 60, IDLE); hurt += e.filter((v) => v.type === 'hurt').length; if (g.speed > 0) near = Math.min(near, Math.hypot(q.pos[0] - g.pos[0], q.pos[2] - g.pos[2])); } expect(hurt, `${r} ${d}`).toBe(1); expect(near, `${r} ${d}`).toBeGreaterThan(2.55); }
});
test('繞圈亂砍贏不了：站著的時候樹皮很厚，手陷在地裡或趴下來才砍得進去', () => {
  for (const side of [-1, 1]) for (const seed of [1, 2, 3]) { const { p } = scene(), g = p.warden, q = p.arena.player, an = seed * 0.9; p.draw(); g.wake(); q.pos = [...at(Math.cos(an) * 9, Math.sin(an) * 9).pos]; let n = 0, won = false; for (let t = 0; t < 180 && !p.arena.over && !won; t += 1 / 60) { const dx = g.pos[0] - q.pos[0], dz = g.pos[2] - q.pos[2], d = Math.hypot(dx, dz); p.step(1 / 60, { ...IDLE, yaw: Math.atan2(-dx, -dz), pitch: 0.12, x: side, z: d > 2.3 ? 1 : 0, attack: d < 3.6 && q.act === 'none' ? (['left', 'right', 'down', 'up'] as const)[n++ % 4]! : null }); won = g.state === 'kneel'; } expect(won, `${side} ${seed}`).toBe(false); }
});
test('退到拳頭外面還不夠：貼著的時候震波也要跳', () => {
  const near = (jump: boolean): string[] => { const w = new Warden(new Rng(5)), b: Blow[] = []; w.wake(); w.state = 'slam'; w.t = 0; w.pos = at(0, 12).pos; w.yaw = 0; w.reach = 4; for (let i = 0; i < 100; i++) { const m = at(i / 60 < WARDEN.slam.tell - 0.15 ? 0 : 2.9, 16, { ground: !(jump && i / 60 > WARDEN.slam.tell + 0.25) }); if (!m.ground) m.pos[1] += 0.6; w.step(1 / 60, m, b); w.reach = 4; } return b.map((q) => q.kind); };
  expect(near(false)).toContain('wave'); expect(near(true)).not.toContain('wave'); expect(near(true)).not.toContain('slam');
});
