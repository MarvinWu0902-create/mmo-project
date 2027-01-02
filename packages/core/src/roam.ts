import { clamp, type V3 } from './vec.ts';
import { TOWER, away, biome, DRAFTS, field, hollowOf, outward, shapesAt, soil, topOf, WATER, wild } from './wild.ts';
import { brook, draw, headroom, hollowNear } from './hollow.ts';
import { inShaft, isDeep, wellAt } from './deep.ts';
import { ERA, inOld } from './old.ts';
import { CROWN, gale, inSpire, SPIRE } from './spire.ts';

/** 城外的移動：走、爬、滑翔、彈跳與游水。 */
export type Gait = 'walk' | 'climb' | 'glide';
export interface Rover { pos: V3; vel: V3; ground: boolean; crouched: number; still: number; mode: Gait; /** 體力 0 到 1。 */ stamina: number; /** 體力上限，找到根粒會增加。 */ breath: number; /** 貼著的牆面朝外的方向。 */ wall: V3; /** 離地多久。 */ air: number; leap: number; tired: boolean; /** 葉翼沒有力氣撐著：還打得開，但會一直往下沉。 */ worn: boolean; /** 踩在水裡多深。 */ wade: number; wing: boolean; /** 葉翼長出風紋：1 時下沉得慢。 */ soar: number; /** 攀爬與滑翔的熟練階數。 */ grip: number; feather: number; /** 這次滑翔已經聚過幾次風。 */ puffs: number; /** 塔腹中央的風吹到多高。 */ lift: number; /** 俯衝存下來、拉起時能換回多少公尺。 */ rush: number; /** 腳下的坡對步伐的影響，1 為平地。 */ slant: number; /** 最近一次落地有多快（公尺／秒）；還沒算的摔傷；膝蓋還沒打直多久。 */ fell: number; harm: number; stoop: number }
export const rover = (pos: V3): Rover => ({ pos, vel: [0, 0, 0], ground: true, crouched: 0, still: 0, mode: 'walk', stamina: 1, breath: 1, wall: [0, 0, 1], air: 0, leap: 0, tired: false, worn: false, wade: 0, wing: true, soar: 0, grip: 0, feather: 0, puffs: 0, lift: 0, rush: 0, slant: 1, fell: 0, harm: 0, stoop: 0 });
export interface Steps { x: number; z: number; yaw: number; pitch: number; sprint: boolean; crouch: boolean; jump: boolean; /** 滑翔時聚一陣風。 */ gust?: boolean }
export interface Footing { /** 一般的障礙物（城牆、營地）。 */ push(x: number, z: number, y: number): [number, number]; /** 一般的平台高度。 */ deck(x: number, z: number, y: number): number; rain: number; wind: number; time: number; say(type: 'land' | 'climb' | 'leap' | 'glide' | 'fold' | 'bounce' | 'thud' | 'splash' | 'gust' | 'puff' | 'tired' | 'weary' | 'jump' | 'swoop', at: V3): void; /** 會動的東西的表面。 */ extra?(x: number, y: number, z: number): number; /** 會動的東西可以站的高度。 */ top?(x: number, z: number, y: number): number }

/** 走在斜坡上快慢差多少：往上越陡越吃力，往下會被推著快一點。grade 為每走一公尺升高幾公尺。 */
export const slog = (grade: number): number => (grade > 0.1 ? 1 / (1 + (grade - 0.1) * 1.25) : grade < -0.12 ? Math.min(1.13, 1 + (-grade - 0.12) * 0.5) : 1);
/** 摔多快會受傷：每秒 22 公尺大約是從十九公尺高掉下來。最重也不會要了人的命。 */
export const bruise = (speed: number): number => (speed > 22 ? Math.round((speed - 22) * 3) : 0);
/** 沿著 (ux,uz) 走，腳下的地有多斜。 */
export const gradeAt = (x: number, z: number, ux: number, uz: number): number => (wild(x + ux * 0.8, z + uz * 0.8) - wild(x - ux * 0.5, z - uz * 0.5)) / 1.3;
const CHEST = 0.95, HOLD = 0.4, STEP = 0.45, DEEP = 1.15, STEEP = 1.2, TALL = 1.9;
/** 洞裡的風。 */
const drawn = (p: V3, t: number): V3 | null => (hollowNear(p[0], p[2]) ? draw(...p, t, wild(p[0], p[2])) : null);

/** 腳下的高度：地面、形狀頂面、水面。 */
export function stand(x: number, z: number, y: number): number {
  let h = soil(x, z, y); if (h < WATER - DEEP && h === wild(x, z) && !(wellAt(x, z, 1) && !isDeep(x))) h = WATER - DEEP;
  for (const s of shapesAt(x, z)) { const t = topOf(s, x, z); if (t !== null && t > h && t <= y + STEP) h = t; }
  return h;
}
const bouncy = (x: number, z: number, y: number): number => { for (const s of shapesAt(x, z)) if (s.bounce) { const t = topOf(s, x, z); if (t !== null && Math.abs(t - y) < 0.5) return s.bounce; } return 0; };
/** 在氣流裡的強度，0 表示不在。 */
export function draft(x: number, y: number, z: number, lift = 0): number {
  if (inSpire(x)) return gale(x, y, z, lift);
  if (lift > CROWN.y && y > CROWN.y - 3 && y < lift) { const d = Math.hypot(x - TOWER.x, z - TOWER.z); if (d < CROWN.hole + 1.4) return Math.min(1, (CROWN.hole + 1.4 - d) / 2) * Math.min(1, (lift - y) / 7); }
  for (const [a, b, r, top] of DRAFTS) { const d = Math.hypot(a - x, b - z); if (d < r && y < top) return Math.min(1, (r - d) / 2.2) * Math.min(1, (top - y) / 7); }
  return 0;
}

export function roam(p: Rover, i: Steps, dt: number, w: Footing): void {
  const s = Math.min(1, Math.hypot(i.x, i.z)), k = s > 0 ? s / Math.hypot(i.x, i.z) : 0, sin = Math.sin(i.yaw), cos = Math.cos(i.yaw);
  const wx = (i.x * cos - i.z * sin) * k, wz = (-i.x * sin - i.z * cos) * k;
  const deck = (x: number, z: number, y: number) => Math.max(w.deck(x, z, y), w.top?.(x, z, y) ?? -999);
  // 那一天的東西摸得到，但抓不住
  const slick = ERA.now === 1 && inOld(p.pos[0]);
  const near = (x: number, y: number, z: number) => Math.min(field(x, y, z), w.extra?.(x, y, z) ?? 99);
  p.still = s > 0.1 || p.mode !== 'walk' ? 0 : p.still + dt;
  const spend = (v: number) => { p.stamina = Math.max(0, p.stamina - (v * dt) / p.breath); if (p.stamina <= 0 && !p.tired) { p.tired = true; w.say('tired', p.pos); } };
  const drop = () => { p.mode = 'walk'; p.ground = false; p.air = 0; };
  p.leap = Math.max(0, p.leap - dt);

  if (p.mode === 'climb') {
    const c: V3 = [p.pos[0], p.pos[1] + CHEST, p.pos[2]], d = near(...c), n = outward(...c, near);
    p.wall = n;
    if (d > 1.1 || i.crouch || p.stamina <= 0) { drop(); p.vel = [n[0] * 1.2, 0, n[2] * 1.2]; return; }
    if (i.jump) {
      if (i.z > 0.2 && p.stamina > 0.12) { p.leap = 0.32; p.stamina = Math.max(0, p.stamina - (p.grip >= 2 ? 0.07 : 0.11) / p.breath); w.say('leap', p.pos); }
      else { drop(); p.vel = [n[0] * 4.2, 3.6, n[2] * 4.2]; w.say('leap', p.pos); return; }
    }
    const up: V3 = [-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]], ul = Math.hypot(...up) || 1, U: V3 = [up[0] / ul, up[1] / ul, up[2] / ul];
    // 面向牆時的右手邊
    const R: V3 = [n[2] * U[1] - n[1] * U[2], n[0] * U[2] - n[2] * U[0], n[1] * U[0] - n[0] * U[1]], rf = Math.hypot(R[0], R[2]) > 0.01 ? 1 : 0, face = -(n[0] * -sin + n[2] * -cos);
    const side = (face >= 0 ? -1 : 1) * i.x * rf, slip = w.rain > 0.3 && p.grip < 3 ? 0.55 : 1, v = p.leap > 0 ? 6.4 : (i.sprint ? 2.9 : 1.75) * slip;
    const a = (p.leap > 0 ? 1 : clamp(i.z, -1, 1)) * v, b = side * v * 0.8;
    const move: V3 = [(U[0] * a + R[0] * b) * dt, (U[1] * a + R[1] * b) * dt, (U[2] * a + R[2] * b) * dt];
    spend(s > 0.1 ? (i.sprint ? 0.12 : 0.052) * (w.rain > 0.3 && p.grip < 3 ? 1.5 : 1) * (p.grip >= 1 ? 0.78 : 1) : 0.008);
    const q: V3 = [c[0] + move[0], c[1] + move[1], c[2] + move[2]], e = near(...q), m = outward(...q, near), fix = clamp(e - HOLD, -0.3, 0.3);
    p.pos = [q[0] - m[0] * fix, q[1] - m[1] * fix - CHEST, q[2] - m[2] * fix];
    p.vel = [move[0] / dt, move[1] / dt, move[2] / dt];
    // 爬到頂或退到地面就站起來
    const h = Math.max(stand(...flat(p.pos), p.pos[1] + 1.0), deck(p.pos[0], p.pos[2], p.pos[1] + 0.8));
    if ((m[1] > 0.74 && h > p.pos[1] - 0.9) || (a < 0 && p.pos[1] <= h + 0.06)) { p.mode = 'walk'; p.pos[1] = Math.max(h, p.pos[1] - 0.2); p.ground = p.pos[1] <= h + 0.3; if (p.ground) p.pos[1] = h; p.air = 0; p.vel = [p.vel[0], 0, p.vel[2]]; }
    return;
  }

  if (p.mode === 'glide') {
    const look = clamp(-i.pitch - 0.28, 0, 1), fast = p.worn ? 5.4 + look * 5 : (i.z < -0.2 ? 5.2 : 8.4) + look * 11, turn = 1 - Math.exp(-2.1 * dt);
    const blow = drawn(p.pos, w.time), lift = Math.max(draft(...p.pos, p.lift), blow?.[1] ?? 0), gust = w.wind > 0.7 ? 2.2 : 0, rest = lift > 0 && i.z < 0.3 ? 0.06 : 1;
    p.vel[0] += (-sin * fast * rest + i.x * cos * 2.4 + gust * 0.8 + (blow?.[0] ?? 0) * 6 - p.vel[0]) * turn; p.vel[2] += (-cos * fast * rest - i.x * sin * 2.4 + gust * 0.5 + (blow?.[2] ?? 0) * 6 - p.vel[2]) * turn;
    // 氣流會把人輕輕往中間帶，不用一直轉圈；往前推搖桿就能離開
    if (lift > 0 && i.z < 0.3) for (const [a, b, r, t] of inSpire(p.pos[0]) ? [[SPIRE.x, SPIRE.z, SPIRE.wind, p.lift] as const] : p.pos[1] > CROWN.y - 3 && p.lift > CROWN.y ? [[TOWER.x, TOWER.z, CROWN.hole + 1.4, p.lift] as const] : DRAFTS) if (p.pos[1] < t && Math.hypot(a - p.pos[0], b - p.pos[2]) < r) { const ease = 1 - Math.exp(-3.2 * dt); p.vel[0] += ((a - p.pos[0]) * 0.8 - p.vel[0]) * ease; p.vel[2] += ((b - p.pos[2]) * 0.8 - p.vel[2]) * ease; }
    const sink = lift > 0 ? 7.2 * lift : p.worn ? -4.4 - look * 5 : -(i.z < -0.2 ? 1.15 : 1.5) * (1 - 0.35 * p.soar) - look * 8;
    p.vel[1] += (sink - p.vel[1]) * (1 - Math.exp(-(lift > 0 ? 2.6 : 3.4) * dt));
    // 俯衝的力氣先存著，抬頭就把它換回高度；換回來的一定比掉下去的少
    p.rush = Math.min(16, p.rush * Math.exp(-0.1 * dt) + Math.max(0, -p.vel[1] - 1.8) * dt * (p.worn ? 0 : 0.64));
    const pull = clamp((i.pitch + 0.08) / 0.4, 0, 1); if (pull > 0 && p.rush > 0.05 && lift <= 0) { const up = 10 * pull * Math.min(1, 0.12 + p.rush / 3); if (p.rush > 2 && p.vel[1] < 0 && p.leap <= 0) { p.leap = 1; w.say('swoop', p.pos); } p.vel[1] += (up - p.vel[1]) * (1 - Math.exp(-7 * dt)); p.rush = Math.max(0, p.rush - Math.max(0, p.vel[1]) * dt); }
    // 聚風：翔的第二階起，一次滑翔可以自己往上躍一段
    if (i.gust && !p.worn && p.feather >= 2 && p.puffs < p.feather - 1 && p.stamina > 0.12) { p.puffs++; p.vel[1] = 11; p.stamina = Math.max(0.01, p.stamina - 0.12 / p.breath); p.leap = 0.8; w.say('puff', p.pos); }
    if (lift > 0.2 && p.leap <= 0) { p.leap = 1.4; w.say('gust', p.pos); }
    // 氣力用完時不會把人丟下去：葉翼垂下來，帶著人快快落地
    if (p.stamina > 0) { spend(lift > 0 ? 0 : (0.026 - 0.009 * p.soar) * (p.feather >= 1 ? 0.78 : 1)); if (p.stamina <= 0 && !p.worn) { p.worn = true; w.say('weary', p.pos); } }
    const q: V3 = [p.pos[0] + p.vel[0] * dt, p.pos[1] + p.vel[1] * dt, p.pos[2] + p.vel[2] * dt], d = near(q[0], q[1] + CHEST, q[2]), h = Math.max(stand(...flat(q), q[1]), deck(q[0], q[2], q[1]));
    if (i.jump || i.crouch) { w.say('fold', p.pos); p.air = 0; p.mode = 'walk'; p.ground = false; return; }
    if (q[1] <= h) { p.fell = -p.vel[1]; p.rush = 0; p.mode = 'walk'; p.pos = [q[0], h, q[2]]; p.ground = true; p.air = 0; p.vel[1] = 0; w.say('fold', p.pos); w.say(p.pos[1] < WATER - 0.5 ? 'splash' : 'land', p.pos); return; }
    if (d < 0.5) { // 撞上崖壁就直接抓住
      const n = outward(q[0], q[1] + CHEST, q[2], near);
      if (!slick && !p.worn && n[1] < 0.72 && n[1] > -0.5) { p.mode = 'climb'; p.wall = n; p.vel = [0, 0, 0]; w.say('fold', p.pos); w.say('climb', p.pos); return; }
      const j = 0.5 - d; q[0] += n[0] * j; q[1] += n[1] * j; q[2] += n[2] * j;
    }
    const [x, z] = w.push(q[0], q[2], q[1]); p.pos = [x, q[1], z];
    return;
  }

  // ---- 走路與空中 ----
  // 洞裡：頂太低就自己彎腰；順風走得快，逆風走得慢
  const cave = hollowNear(p.pos[0], p.pos[2]), blow = cave && s > 0.1 && p.crouched < 0.5 ? drawn(p.pos, w.time) : null;
  const stoop = cave && headroom(p.pos[0], p.pos[2], p.pos[1], wild(p.pos[0], p.pos[2])) < TALL;
  p.crouched += clamp((i.crouch || stoop ? 1 : 0) - p.crouched, -dt * 6, dt * 6);
  const depth = WATER - p.pos[1]; p.wade = depth > 0 && wild(p.pos[0], p.pos[2]) < WATER && !wellAt(p.pos[0], p.pos[2], 1) ? depth : 0;
  const pace = (i.sprint && i.z > 0.3 ? 6.4 : 3.1) * (1 - p.crouched * 0.5) * (i.z < -0.2 ? 0.75 : 1) * (p.wade > 0.9 ? 0.5 : p.wade > 0.3 ? 0.72 : 1);
  // 坡度與摔下來之後還沒打直的膝蓋
  { const l = Math.hypot(wx, wz), on = p.ground && l > 0.1 && Math.abs(p.pos[1] - wild(p.pos[0], p.pos[2])) < 0.06; p.slant += ((on ? slog(gradeAt(p.pos[0], p.pos[2], wx / l, wz / l)) : 1) - p.slant) * (1 - Math.exp(-7 * dt)); p.stoop = Math.max(0, p.stoop - dt); }
  const grip = 1 - Math.exp(-(p.ground ? 11 : 1.6) * dt), gait = pace * (p.ground ? p.slant * (p.stoop > 0 ? 0.35 : 1) : 1);
  p.vel[0] += (wx * gait + (blow?.[0] ?? 0) * 1.3 - p.vel[0]) * grip; p.vel[2] += (wz * gait + (blow?.[2] ?? 0) * 1.3 - p.vel[2]) * grip;
  if (p.ground) { p.stamina = Math.min(1, p.stamina + dt / 2.6); if (p.stamina >= 1) p.tired = false; p.air = 0; p.puffs = 0; } else p.air += dt;
  if (i.jump) {
    if (p.ground && p.wade < 0.9) { p.vel[1] = 4.6; p.ground = false; p.air = 0; w.say('jump', p.pos); }
    else if (!p.ground && p.wing && p.air > 0.12 && p.pos[1] - stand(...flat(p.pos), p.pos[1]) > 1.1) { p.mode = 'glide'; p.vel[1] = Math.max(p.vel[1], -3); p.leap = 0; p.worn = p.tired; w.say(p.worn ? 'weary' : 'glide', p.pos); return; }
  }
  let x = p.pos[0] + p.vel[0] * dt, z = p.pos[2] + p.vel[2] * dt, y = p.pos[1];
  // 陡坡與巨根：推得進去就爬，推不動就擋下
  const go = Math.hypot(wx, wz);
  const cling = (): boolean => {
    if (slick || go < 0.35 || p.tired || p.stamina < 0.06 || p.crouched > 0.4) return false;
    if (p.vel[1] < -3 && inShaft(p.pos[0], p.pos[1], p.pos[2])) return false;   // 往風井裡跳的時候不去抓井壁
    const c: V3 = [p.pos[0] + (wx / go) * 0.35, y + CHEST, p.pos[2] + (wz / go) * 0.35], n = outward(...c, near);
    if (near(...c) > 0.75 || n[1] > 0.68 || n[1] < -0.6 || -(n[0] * wx + n[2] * wz) / go < 0.3) return false;
    p.mode = 'climb'; p.wall = n; p.vel = [0, 0, 0]; p.pos = [p.pos[0], y + 0.12, p.pos[2]]; w.say('climb', p.pos); return true;
  };
  /** 及腰的東西直接翻上去。 */
  const vault = (): boolean => {
    if (!p.ground || go < 0.35 || p.crouched > 0.4) return false;
    const a = p.pos[0] + (wx / go) * 0.7, b = p.pos[2] + (wz / go) * 0.7, t = Math.max(stand(a, b, y + 0.9), deck(a, b, y + 0.9));
    if (t < y + STEP * 0.6 || t > y + 1.4) return false;
    p.vel[1] = Math.sqrt(26 * (t - y + 0.22)); p.ground = false; p.air = 0; p.pos = [p.pos[0], y + 0.03, p.pos[2]]; return true;
  };
  const d0 = near(x, y + CHEST, z);
  if (d0 < 0.34) {
    const n = outward(x, y + CHEST, z, near), l = Math.hypot(n[0], n[2]);
    if (l > 0.25) { if (cling()) return; if (vault()) return; const j = Math.min(0.5, 0.34 - d0); x += (n[0] / l) * j; z += (n[2] / l) * j; }
  }
  // 往上收窄的縫：頭也要離開洞壁
  if (cave && p.crouched < 0.5) { const e = near(x, y + 1.6, z); if (e < 0.26) { const n = outward(x, y + 1.6, z, near), l = Math.hypot(n[0], n[2]); if (l > 0.25) { const j = Math.min(0.2, 0.26 - e); x += (n[0] / l) * j; z += (n[2] / l) * j; } } }
  [x, z] = w.push(x, z, y);
  const h0 = Math.max(stand(x, z, y), deck(x, z, y)), run = Math.hypot(x - p.pos[0], z - p.pos[2]);
  if (p.ground && run > 1e-4 && h0 - y > run * STEEP) {
    const a = 0.7 / run, ahead = soil(p.pos[0] + (x - p.pos[0]) * a, p.pos[2] + (z - p.pos[2]) * a, y);
    if (ahead - y > 0.75 && h0 > WATER - 0.2) { if (cling()) return; x = p.pos[0]; z = p.pos[2]; p.vel[0] *= 0.3; p.vel[2] *= 0.3; }
  }
  const h = Math.max(stand(x, z, y), deck(x, z, y)), moved = Math.hypot(x - p.pos[0], z - p.pos[2]) / dt, fast = Math.hypot(p.vel[0], p.vel[2]);
  if (moved < fast * 0.9 && fast > 0.01) { const q = Math.max(moved / fast, 0.1); p.vel[0] *= q; p.vel[2] *= q; }
  if (p.ground) { if (y - h > (p.crouched > 0.5 ? 0.5 : 0.012) + run * (p.crouched > 0.5 ? 2 : 1.12)) { p.ground = false; p.vel[1] = 0; p.air = 0; } else y = h; }
  if (!p.ground) {
    p.vel[1] = Math.max(-34, p.vel[1] - 13 * dt); if (cave && p.vel[1] > 0 && headroom(x, z, y, wild(x, z)) < TALL) p.vel[1] = 0; y += p.vel[1] * dt;
    if (p.air > 0.25 && cling()) return;
    if (y <= h && p.vel[1] <= 0) {
      const hit = p.vel[1], b = bouncy(x, z, h); y = h;
      if (b && hit < -1) { p.vel[1] = b; p.air = 0.1; w.say('bounce', [x, y, z]); }
      else { p.ground = true; p.vel[1] = 0; p.fell = -hit; p.rush = 0; if (h < WATER - 0.5) w.say('splash', [x, y, z]); else if (hit < -17) { p.stamina = Math.min(p.stamina, 0.15); p.vel[0] *= 0.2; p.vel[2] *= 0.2; p.stoop = 0.75; p.harm += bruise(-hit); w.say('thud', [x, y, z]); } else if (hit < -3) w.say('land', [x, y, z]); }
    }
  } else { const b = bouncy(x, z, h); if (b) { p.ground = false; p.vel[1] = b; p.air = 0.1; w.say('bounce', [x, y, z]); } }
  p.pos = [x, y, z];
}
const flat = (p: V3): [number, number] => [p[0], p[2]];
/** 野外腳下的材質。 */
export function soilAt(x: number, y: number, z: number): 'grass' | 'dirt' | 'wood' | 'water' | 'stone' {
  const cave = hollowOf(x, y + 0.6, z); if (cave) return cave.id === 'lone' ? (brook(x, y, z) < 1 ? 'water' : 'stone') : cave.id === 'throat' ? 'dirt' : 'wood';
  for (const s of shapesAt(x, z)) if (s.kind !== 'rock' && away(s, x, y, z) < 0.3) return 'wood';
  if (wild(x, z) < WATER - 0.02) return 'water';
  return biome(x, z).high > 0.5 ? 'dirt' : 'grass';
}
