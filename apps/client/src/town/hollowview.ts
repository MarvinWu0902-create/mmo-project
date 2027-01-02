import { BRACKETS, BREATH, BROOK, exhale, gap, grain3, HOLLOWS, hollowOf, inhale, isDeep, POOL, PUFF, Rng, shut, soil, SPIKES, wild, type Hollow, type HollowId, type V3 } from '@hengmu/core';
import * as THREE from 'three';
import { air, cave, furnishing, grotto, many } from '../look.ts';
import { carve, glow, type Carved, type Ember, type Paint } from './carve.ts';
import { hat } from './gear.ts';
import { Mason, mix, type V } from './masonry.ts';
import type { Moment, Part } from './parts.ts';
import { tint } from './wildview.ts';

const TAU = Math.PI * 2, ss = THREE.MathUtils.smoothstep, v3 = (p: V3 | V) => new THREE.Vector3(...p), C = (...l: string[]) => l.map((c) => new THREE.Color(c)), T = new THREE.Color();
/** 在洞裡這個位置的地板。 */
const floor = (x: number, z: number, y: number) => soil(x, z, y + 0.6);
/** 從這一點往上找到洞頂。 */
const roof = (x: number, y: number, z: number): number => { let t = y; while (t < y + 40 && gap(x, t, z) > 0) t += 0.3; return t; };

// ---- 三個洞的顏色與微光 ----
const MUD = C('#4a4038', '#5c5046'), WET = C('#54584c', '#3f4842', '#6a675a'), MOSS = C('#66723a', '#465a30'), COLD = C('#40505e', '#56707a', '#8a9c94');
const BAND = C('#c98a55', '#a4583a', '#e2bb8a', '#8a4636', '#d49c60', '#b87048', '#ecd0a4'), SAND = C('#dcb47c', '#c4945c');
const BONE = C('#cdb68e', '#a98a62', '#e4d3b0'), GUM = C('#a8602a', '#7c4424');
const LOOK: Record<HollowId, { paint: Paint; embers: Ember[] }> = {
  lone: {
    paint: (x, y, z, _a, b, _c, d, o) => {
      const q = 0.5 + 0.5 * grain3(x / 4, y / 3, z / 4), g = 0.5 + 0.5 * grain3(x / 1.4 + 9, y / 1.4, z / 1.4), low = ss(-y, -0.5, 4);
      o.copy(WET[0]!).lerp(WET[1]!, q).lerp(WET[2]!, g * 0.5); if (low > 0) o.lerp(T.copy(COLD[0]!).lerp(COLD[1]!, q).lerp(COLD[2]!, ss(Math.sin(y * 3 + q * 4), 0.5, 0.95) * 0.6), low);
      if (b > 0.5) o.lerp(T.copy(MUD[0]!).lerp(MUD[1]!, g), ss(b, 0.5, 0.85) * (1 - low * 0.6));
      // 有光的地方才長苔
      const m = ss(d * 0.8 + 0.9 * (q - 0.5) + 0.5 * (g - 0.5) + 0.3 * b, 0.5, 0.8) * (1 - low); if (m > 0) o.lerp(T.copy(MOSS[0]!).lerp(MOSS[1]!, g), m * 0.85);
    },
    embers: [[-186.6, 2.6, -185.9, 3.2], [-191.6, 1.5, -191.4, 3.6], [-214.6, 1.6, -209.2, 4], [-219.9, 5.6, -224.6, 4], [-224.8, 9, -234.6, 3.4], [-222.9, -9.3, -195.2, 7], [-213.6, -9.3, -189.6, 7.5], [-221.4, -9.3, -187.2, 6.5], [-211.9, -9.3, -196.2, 6], [-225.8, -9.1, -191, 5], [-230.9, -6, -182.2, 5], [-236.2, -3.2, -185.6, 4.5]].map(([x, y, z, r]): Ember => ({ at: [x!, y! + 0.5, z!], c: y! < -1 ? '#3fd0e8' : '#8fd070', r: r! * 1.35, k: y! < -1 ? 1.15 : 0.8 })),
  },
  throat: {
    paint: (x, y, z, _a, b, _c, _d, o) => {
      // 地層是斜的，走著走著就換了一層
      const k = (y + x * 0.07 - z * 0.04 + 1.1 * grain3(x / 11, 2, z / 11)) * 0.62, i = Math.floor(k), f = k - i, n = (j: number) => BAND[((j * 5) % 7 + 7) % 7]!; o.copy(n(i)).lerp(n(i + 1), ss(f, 0.82, 1)); o.multiplyScalar(0.9 + 0.14 * grain3(x / 1.2, y * 2, z / 1.2));
      if (b > 0.55) o.lerp(T.copy(SAND[0]!).lerp(SAND[1]!, 0.5 + 0.5 * grain3(x / 2, 4, z / 2)), ss(b, 0.55, 0.85) * 0.85);
    },
    embers: [[417.6, 10.6, 109.6, 4], [428.4, 16.2, 116, 4.4], [440.4, 20.8, 117.6, 4.6], [446.6, 24, 105.4, 4.4]].map(([x, y, z, r]): Ember => ({ at: [x!, y! + 1, z!], c: '#ff8a4a', r: r! * 1.5, k: 0.5 })),
  },
  tooth: {
    paint: (x, y, z, _a, b, _c, _d, o) => {
      const q = 0.5 + 0.5 * grain3(x / 1.6, y / 9, z / 1.6), h = 0.5 + 0.5 * grain3(x / 5, y / 4, z / 5); o.copy(BONE[1]!).lerp(BONE[0]!, q).lerp(BONE[2]!, ss(y, 12, 36) * 0.6 * h); o.lerp(T.copy(GUM[0]!).lerp(GUM[1]!, q), (1 - ss(y, 0, 9)) * 0.62);
      if (b > 0.6) o.lerp(GUM[1]!, 0.5);
    },
    embers: [{ at: [254.6, 1.9, 264.4], c: '#ff9a30', r: 11, k: 1.5 }, { at: [251, 6, 259], c: '#ff8a28', r: 9, k: 0.45 }, { at: [243.4, 13.6, 266.6], c: '#ffb04a', r: 6.5, k: 0.9 }, { at: [256.4, 25.4, 261.6], c: '#ffb04a', r: 6, k: 0.9 }, { at: [262.4, 1.7, 255.6], c: '#ff9a30', r: 6, k: 0.8 }, { at: [271.6, 0.6, 249.4], c: '#ffa23a', r: 4.5, k: 0.5 }],
  },
};

// ---- 擺設 ----
/** 一叢發光的小菇。 */
const caps = (m: Mason, x: number, z: number, y: number, c: string, n: number, k = 1): void => { for (let i = 0; i < n; i++) { const a = i * 2.4 + x, d = 0.12 + 0.2 * Math.sqrt(i), u = x + Math.cos(a) * d * k, w = z + Math.sin(a) * d * k, s = k * (0.5 + 0.9 * m.r.next()), t = (0.3 + 0.5 * m.r.next()) * s; m.at(u, floor(u, w, y) - 0.04, w, () => { m.lathe([[0.045 * s, 0], [0.03 * s, t]], '#cfc8b0', 6); m.lathe([[0.001, t - 0.03], [0.2 * s, t - 0.02], [0.15 * s, t + 0.08 * s], [0.001, t + 0.13 * s]], mix(c, '#ffffff', 0.12), 9, 1, 1, 'glow'); }, 0, m.r.range(-0.15, 0.15), m.r.range(-0.15, 0.15)); } };
/** 從洞頂垂下來的石錐或樹脂。 */
const icicle = (m: Mason, x: number, y: number, z: number, r: number, c: string, far = 0.5): void => { const t = roof(x, y + 1, z), l = Math.min((t - y) * far, r * m.r.range(3, 5.5)); if (t - y > 30) return; m.at(x, t + 0.3, z, () => m.lathe([[0.001, -l - 0.3], [r * 0.3, -l * 0.6 - 0.3], [r, 0.1]], (i, j) => mix(c, '#20242a', 0.08 * ((i + j) % 3)), 7)); };
const strand = (m: Mason, x: number, y: number, z: number, l: number, r: number, c: string): void => { const a = m.r.range(0, TAU), pts: V[] = Array.from({ length: 6 }, (_, i): V => { const t = i / 5; return [x + Math.cos(a + t * 3) * 0.35 * t, y - l * t, z + Math.sin(a + t * 3) * 0.35 * t]; }); m.tube(pts, pts.map((_, i) => r * (1 - i * 0.16)), c, 5); };
const frond = (m: Mason, x: number, y: number, z: number, s: number): void => { for (let i = 0; i < 8; i++) { const a = i * 0.785 + x * 3, l = s * m.r.range(0.7, 1.1), c = Math.cos(a), n = Math.sin(a), q: V[] = [[x, y, z], [x + c * l * 0.5 - n * 0.16 * s, y + 0.42 * s, z + n * l * 0.5 + c * 0.16 * s], [x + c * l, y + 0.2 * s, z + n * l], [x + c * l * 0.5 + n * 0.16 * s, y + 0.42 * s, z + n * l * 0.5 - c * 0.16 * s]]; m.face(q, mix('#8fb04a', '#4f7a38', m.r.next()), 0.08, 'toon', [0, 0.12, 0.3, 0.12]); } };
/** 洞口的門框：半埋的石頭圍著、根或樹脂從上緣垂下來，才不像用圓規挖的。 */
const gate = (m: Mason, w: HollowId, x: number, z: number, y: number, yaw: number, half: number, high: number, cs: string[]): void => {
  const sx = Math.cos(yaw), sz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
  for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, r = m.r.range(0.35, 1.05) * (i < 4 ? 1.25 : 0.8), o = half + r * 0.75 + (i > 5 ? m.r.range(0, 1.6) : 0), f = m.r.range(-0.6, 1.6) + (i > 5 ? 1 : 0), u = x + sx * o * s + fx * f, v = z + sz * o * s + fz * f, c = cs[i % cs.length]!; m.at(u, wild(u, v) > y + 2.4 ? y + m.r.range(0, 1.6) : wild(u, v) - r * 0.25, v, () => m.lathe([[0.001, -r * 0.7], [r * 0.86, -r * 0.4], [r, r * 0.06], [r * 0.74, r * 0.55], [r * 0.3, r * 0.8], [0.001, r * 0.82]], (a, b) => mix(c, a > 2 && w === 'lone' ? '#6b7f3c' : '#2c2622', 0.1 + 0.09 * ((a * 3 + b) % 4)), 7), m.r.range(0, TAU), m.r.range(-0.4, 0.4), m.r.range(-0.4, 0.4)); }
  void high;
};
/** 沿著洞口上緣垂下來的東西。 */
const fringe = (m: Mason, x: number, z: number, yaw: number, half: number, back: number, n: number, hang: (x: number, y: number, z: number, i: number) => void): void => { const sx = Math.cos(yaw), sz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw); for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n) * 2 - 1, u0 = x + sx * s * half, v0 = z + sz * s * half; let f = back; for (; f > -9; f -= 0.2) { const u = u0 + fx * f, v = v0 + fz * f, h = wild(u, v); if (gap(u, h - 0.5, v) < 0 && gap(u + fx * 0.5, wild(u + fx * 0.5, v + fz * 0.5) - 0.3, v + fz * 0.5) > 0) { hang(u + fx * 0.4, wild(u + fx * 0.4, v + fz * 0.4) + 0.05, v + fz * 0.4, i); break; } } } };
const DRESS: Record<HollowId, (m: Mason) => void> = {
  lone: (m) => {
    for (const [x, z, y, yaw] of [[-173.6, -181.4, 3.3, 1.35], [-225.4, -242.6, 10.3, 3.45], [-245, -189.5, 3.3, -1.57]] as const) { gate(m, 'lone', x, z, y, yaw, 2.5, 3.4, ['#7c7a68', '#6a6a5c', '#8a8470']); fringe(m, x, z, yaw, 2.4, 1, 15, (u, h, v, i) => { const l = Math.min(2.6, 0.5 + 1.9 * Math.abs(Math.sin(i * 2.3 + x))); strand(m, u, h, v, l, m.r.range(0.03, 0.08), mix('#6b5138', '#5f7236', m.r.next())); if (i % 3 === 0) for (let k = 0; k < 5; k++) { const a = k * 1.3, t = m.r.range(0.25, 0.5); m.face([[u, h, v], [u + Math.cos(a) * t, h - t * 0.3, v + Math.sin(a) * t], [u + Math.cos(a) * t * 1.3, h - t * 1.5, v + Math.sin(a) * t * 1.3]], mix('#7f9440', '#55702f', m.r.next()), 0, 'toon', [0, 0.1, 0.35]); } }); for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, o = 2.7 + m.r.range(0, 1.8), f = m.r.range(-0.2, 2.4), u = x + Math.cos(yaw) * o * s + Math.sin(yaw) * f, v = z - Math.sin(yaw) * o * s + Math.cos(yaw) * f; if (wild(u, v) < y + 1.6) frond(m, u, wild(u, v), v, m.r.range(0.5, 1)); } }
    for (const q of SPIKES) m.at(q.x, q.y - 0.2, q.z, () => m.lathe([[q.r * 1.25, 0], [q.r, 0.25], [q.r * 0.66, q.h * 0.4], [q.r * 0.34, q.h * 0.75], [0.001, q.h + 0.1]], (i, j) => mix(q.y < 0 ? '#5f7680' : '#77786a', '#39423f', 0.16 * ((i * 2 + j) % 4)), 9));
    for (const q of SPIKES) icicle(m, q.x + 0.1, q.y + q.h, q.z, q.r * 0.9, q.y < 0 ? '#5f7680' : '#77786a', 0.6);
    for (const [x, z, y] of [[-222, -190.6, -9.4], [-217, -187.8, -9.4], [-220.4, -198.4, -9.4], [-213.4, -192.8, -9.4], [-208, -213, 1.2], [-211.4, -208.6, 1.2], [-196, -203.6, 1.2], [-186, -188.4, 2.4], [-220, -228.4, 6]] as const) icicle(m, x, y, z, m.r.range(0.25, 0.5), y < 0 ? '#566c78' : '#6c6e62', 0.45);
    // 天井邊垂下來的根，細的跟著風擺
    for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU + m.r.range(-0.1, 0.1), d = m.r.range(3.1, 3.7), x = -203 + Math.cos(a) * d, z = -199 + Math.sin(a) * d; strand(m, x, wild(x, z) - 0.2, z, m.r.range(6, 21), m.r.range(0.05, 0.14), mix('#7a5c40', '#5c6a34', m.r.next())); }
    // 幾條粗根從洞頂穿下來，扎進地板
    for (const [x0, z0, x1, z1, r] of [[-212, -213.5, -214.6, -211.4, 0.42], [-197.5, -195.6, -195, -195.6, 0.34], [-213.6, -208.2, -216.4, -206.4, 0.3]] as const) { const y0 = floor(x1, z1, 1.2), y1 = roof(x0, 2, z0) + 0.6; m.tube(Array.from({ length: 9 }, (_, i): V => { const t = i / 8, e = (1 - t) ** 2; return [x0 + (x1 - x0) * e + 0.3 * Math.sin(t * 7), y1 + (y0 - 0.5 - y1) * (1 - t) + 0, z0 + (z1 - z0) * e + 0.3 * Math.cos(t * 6)]; }), Array.from({ length: 9 }, (_, i) => r * (1.5 - i * 0.07)), '#5e4a3a', 8); }
    // 天光底下的小島：蕨、草與白花
    for (let i = 0; i < 24; i++) { const a = i * 2.4, d = 0.7 * Math.sqrt(i) + 0.4, x = -203.4 + Math.cos(a) * d, z = -202.6 + Math.sin(a) * d * 0.8; if (Math.hypot(x + 202.6, z + 200.6) < 0.9) continue; const y = floor(x, z, 1.2); if (i % 3 === 2) { for (let k = 0; k < 7; k++) { const b = k * 0.9 + i, u = x + Math.cos(b) * 0.25, w = z + Math.sin(b) * 0.25, t = m.r.range(0.3, 0.75); m.face([[u - 0.03, y - 0.03, w], [u + 0.03, y - 0.03, w], [u + 0.1, y + t, w + 0.05]], mix('#a8c45a', '#6f943c', m.r.next()), 0, 'toon', [0, 0, 0.5]); } m.tube([[x, y, z], [x + 0.04, y + 0.55, z]], 0.012, '#7a9a4a', 3); m.at(x + 0.04, y + 0.55, z, () => m.lathe([[0.001, -0.03], [0.09, 0.03], [0.04, 0.05], [0.001, 0.04]], '#f4f2e0', 6)); } else frond(m, x, y, z, m.r.range(0.6, 1.25)); }
    for (const e of LOOK.lone.embers) caps(m, e.at[0], e.at[2], e.at[1] - 0.5, e.at[1] < -1 ? '#6fe8ff' : '#b8f08a', e.at[1] < -1 ? 9 : 6, e.at[1] < -1 ? 1.5 : 0.8);
    // 水落下來的地方有一朵大菇，會把人彈回上一層
    m.at(PUFF.x, PUFF.y - 0.1, PUFF.z, () => { m.lathe([[0.62, 0], [0.42, PUFF.t * 0.6], [0.36, PUFF.t + 0.3]], '#d8d4c0', 10); m.at(0, PUFF.t, 0, () => { m.lathe(Array.from({ length: 7 }, (_, i): [number, number] => { const a = (i / 6) * Math.PI * 0.5; return [Math.cos(a) * PUFF.r + 0.001, Math.sin(a) * PUFF.r * 0.42]; }), (i, j) => mix(j % 2 ? '#2f8fa8' : '#3fa8b8', '#8fe0e0', i * 0.12), 18); m.lathe([[0.4, -0.1], [PUFF.r, 0]], '#bfe8e0', 18); for (let k = 0; k < 9; k++) { const a = k * 2.4, q = 0.3 + (k % 3) * 0.24, h = Math.sqrt(1 - q * q) * PUFF.r * 0.42; m.at(Math.cos(a) * q * PUFF.r, h, Math.sin(a) * q * PUFF.r, () => m.lathe([[0.15, -0.03], [0.12, 0.05], [0.001, 0.07]], '#d8ffff', 7, 1, 1, 'glow')); } }); });
  },
  throat: (m) => {
    gate(m, 'throat', 377.4, 120.6, 5.8, -1.57, 2.4, 8, ['#b9805a', '#9a5f44', '#d0a070']); gate(m, 'throat', 435.6, 94.6, 27.2, -2.16, 2.7, 5, ['#b9805a', '#9a5f44', '#d0a070']);
    // 掛在廳壁上的石管，長短不一；風過的時候就是它們在響
    for (let i = 0; i < 15; i++) { const a = -0.5 + i * 0.235, d = 5.5, x = 408 + Math.sin(a) * d, z = 100 - Math.cos(a) * d; const t = roof(x, 11, z); if (t > 30 || t < 12) continue; const l = Math.min(t - 11.4, 2.2 + 5.2 * Math.abs(Math.sin(i * 1.7))), r = 0.16 + 0.15 * m.r.next(), c = mix('#e0b888', '#9a5a40', (i % 4) * 0.25); m.at(x, t - l, z, () => { m.lathe([[r, 0], [r * 1.15, l * 0.5], [r * 1.6, l + 0.5]], (q, j) => mix(c, '#5a3028', 0.1 * ((q + j) % 3)), 8); m.lathe([[r * 0.66, 0.5], [r * 0.7, 0.02], [r, 0]], '#4a2c28', 8); }, 0, m.r.range(-0.05, 0.05), m.r.range(-0.05, 0.05)); }
    // 壁縫裡的紅脂石，暗的那一段靠它認路
    for (const e of LOOK.throat.embers) for (let i = 0; i < 9; i++) { const a = m.r.range(0, TAU); const y = e.at[1] + m.r.range(-0.7, 1.6); let x = e.at[0], z = e.at[2]; for (let k = 0; k < 40 && gap(x, y, z) > 0.02; k++) { x += Math.cos(a) * 0.12; z += Math.sin(a) * 0.12; } const s = m.r.range(0.05, 0.16); m.at(x, y, z, () => m.lathe([[0.001, -s * 1.6], [s, -s * 0.3], [s * 0.7, s * 0.9], [0.001, s * 1.7]], '#ff9a5a', 5, 1, 1, 'glow'), a, m.r.range(-0.8, 0.8), m.r.range(-0.8, 0.8)); }
    // 風把東西都吹進那扇窗：幾封信、布條與枯葉
    const ear = (x: number, z: number, run: () => void, ry = 0, rx = 0, rz = 0, up = 0.03) => m.at(x, floor(x, z, 13.5) + up, z, run, ry, rx, rz);
    for (let i = 0; i < 8; i++) ear(389.2 + m.r.range(-0.9, 2.2), 86 + m.r.range(-0.8, 0.9), () => { m.face([[-0.12, 0, -0.085], [-0.12, 0.02, 0.085], [0.12, 0, 0.085], [0.12, 0.03, -0.085]], mix('#f4e8cc', '#d8c090', m.r.next())); if (i % 2) m.face([[-0.07, 0.016, -0.02], [-0.07, 0.016, 0.0], [0.06, 0.016, 0.0], [0.06, 0.016, -0.02]], '#6a5048'); }, m.r.range(0, TAU), m.r.range(-0.2, 0.2), m.r.range(-0.2, 0.2), 0.05);
    for (let i = 0; i < 34; i++) ear(389.8 + m.r.range(-1.7, 2.4), 86 + m.r.range(-1.2, 1.3), () => m.face([[0, 0, -0.07], [0.04, 0.012, 0], [0, 0, 0.07], [-0.04, 0.012, 0]], m.r.pick(['#c9803c', '#a85a30', '#d8a850', '#8a6a3a'])), m.r.range(0, TAU), m.r.range(-0.4, 0.4), 0, 0.04);
    ear(391.8, 86.4, () => { m.lathe([[0.5, -0.1], [0.56, 0.3], [0.42, 0.4], [0.001, 0.42]], '#b87a50', 9); }, 0, 0, 0.04, 0);
    // 有人一路綁了布條：布條指的就是風的方向
    for (const [x, z, y] of [[383.4, 117.6, 6.6], [396.4, 109.4, 8], [416.8, 109.2, 9.9], [431, 119.4, 16], [444.4, 107.6, 23.4]] as const) { const b = floor(x, z, y); m.tube([[x, b - 0.3, z], [x + 0.05, b + 1.5, z]], 0.035, '#6a4a38', 5); for (let k = 0; k < 2; k++) { const h = b + 1.42 - k * 0.16, c = ['#c8503c', '#e8c878'][k]!; for (let j = 0; j < 4; j++) m.face([[x + j * 0.17, h, z + 0.02 * j], [x + j * 0.17, h - 0.11, z + 0.02 * j], [x + (j + 1) * 0.17, h - 0.13, z + 0.05 * j], [x + (j + 1) * 0.17, h - 0.03, z + 0.05 * j]], mix(c, '#3a2028', j * 0.06), 0, 'toon', [j * 0.2, j * 0.2, (j + 1) * 0.2, (j + 1) * 0.2]); } }
  },
  tooth: (m) => {
    gate(m, 'tooth', 274.8, 244.9, -0.3, 2.17, 2.3, 3.2, ['#a88a68', '#c0a47c', '#8a6c50']); fringe(m, 274.8, 244.9, 2.17, 2.1, 1, 9, (u, h, v, i) => { const l = 0.35 + 0.8 * Math.abs(Math.sin(i * 1.9)); m.at(u, h, v, () => m.lathe([[0.001, -l], [0.05, -l * 0.86], [0.09, -l * 0.3], [0.16, 0.15]], i % 2 ? '#e0913a' : '#b9702c', 7, 1, 1, i % 3 === 1 ? 'glow' : 'toon')); });
    for (const [n, q] of BRACKETS.entries()) m.at(q.x, q.y, q.z, () => { const rows = Array.from({ length: 6 }, (_, i): [number, number] => { const a = (i / 5) * Math.PI * 0.5; return [Math.cos(a) * q.r + 0.001, Math.sin(a) * q.r * 0.22]; }); m.lathe(rows, (i) => ['#e8c890', '#b87a44', '#d8a868', '#9a5c38', '#c89058'][(i + n) % 5]!, 16); m.lathe([[0.001, -q.r * 0.3], [q.r * 0.6, -q.r * 0.24], [q.r, 0]], '#f0dcb0', 16); });
    // 底部的脂池，與牆上還沒落下來的那幾滴
    const y = floor(254.6, 264.4, 1.2); m.at(254.6, y + 0.05, 264.4, () => { m.lathe([[1.75, -0.05], [1.5, 0.035], [0.001, 0.05]], (i, j) => (i ? '#ffb84e' : j % 2 ? '#e88a2c' : '#f09a36'), 20, 1, 0.82, 'glow'); });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 1.9 + (i % 3) * 0.3; m.at(254.6 + Math.cos(a) * d, y, 264.4 + Math.sin(a) * d * 0.86, () => m.lathe([[0.3, -0.1], [0.24, 0.12], [0.001, 0.2]], mix('#a8713c', '#70432a', m.r.next()), 7)); }
    for (let i = 0; i < 30; i++) { const a = m.r.range(0, TAU), h = m.r.pick([m.r.range(3, 11), m.r.range(15, 25), m.r.range(26, 32)]); let x = h < 13 ? 253 : h < 25.5 ? 247.5 : 253, z = h < 13 ? 262 : h < 25.5 ? 265.5 : 260; if (gap(x, h, z) < 0.5) continue; for (let k = 0; k < 90 && gap(x, h, z) > 0.03; k++) { x += Math.cos(a) * 0.1; z += Math.sin(a) * 0.1; } const s = m.r.range(0.08, 0.2); m.at(x, h, z, () => { m.lathe([[0.001, -s * 1.3], [s, -s * 0.5], [s * 0.72, s * 0.5], [s * 0.22, s * 2], [0.001, s * 5]], '#ffb648', 8, 1, 1, 'glow'); }); }
    for (const [x, z, h] of [[270, 247.4, 0.2], [266.4, 251.6, 0.5], [256, 258.6, 1.3], [250, 266.6, 1.3], [249.6, 268, 12.6], [255, 263.4, 24.6]] as const) icicle(m, x, h, z, 0.2, '#c8843c', 0.35);
  },
};

/** 沿著線流動的細線：滴水、風、往上的暖氣，都是同一種東西。 */
const streaks = (segs: [V3, V3][], color: string, speed: number, len: number, fall: boolean, w: number): THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial> => {
  const p: number[] = [], to: number[] = [], k: number[] = []; segs.forEach(([a, b], i) => { for (const t of [0, 1]) { p.push(...a); to.push(...b); k.push(t, ((i * 0.618) % 1) + 0.001); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('to', new THREE.Float32BufferAttribute(to, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 2));
  const o = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: air.time, uPower: { value: 1 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: `attribute vec3 to; attribute vec2 k; uniform float uTime; varying float vA; void main(){ float t = fract(uTime * ${speed.toFixed(3)} * (0.75 + 0.5 * fract(k.y * 7.3)) + k.y * 13.7), q = clamp(t - k.x * ${len.toFixed(3)}, 0.0, 1.0); vA = sin(t * 3.1416) * (1.0 - k.x * 0.9); ${fall ? 'q *= q; vA = 1.0 - k.x;' : ''} vec3 p = mix(position, to, q); p += ${w.toFixed(2)} * vec3(sin(q * 5.0 + k.y * 40.0 + uTime * 0.7), sin(q * 4.0 + k.y * 70.0) * 0.6, cos(q * 6.0 + k.y * 55.0)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform vec3 uColor; uniform float uPower; varying float vA; void main(){ gl_FragColor = vec4(uColor * vA * uPower, 1.0);\n#include <colorspace_fragment>\n }' }));
  o.frustumCulled = false; o.renderOrder = 6; return o;
};
/** 一片一片的光：從裂口落到地上。 */
const beams = (list: { a: V3; b: V3; w0: number; w1: number }[], color: string): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> => {
  const p: number[] = [], u: number[] = [], ix: number[] = []; for (const q of list) for (let n = 0; n < 3; n++) { const t = (n / 3) * Math.PI + q.a[0], c = Math.cos(t), s = Math.sin(t), b = p.length / 3; p.push(q.a[0] - c * q.w0, q.a[1], q.a[2] - s * q.w0, q.a[0] + c * q.w0, q.a[1], q.a[2] + s * q.w0, q.b[0] + c * q.w1, q.b[1], q.b[2] + s * q.w1, q.b[0] - c * q.w1, q.b[1], q.b[2] - s * q.w1); u.push(0, 1, 1, 1, 1, 0, 0, 0); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: air.time, uPower: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uColor; uniform float uPower, uTime; varying vec2 vUv; varying vec3 vP; void main(){ vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), e = normalize(cameraPosition - vP); float face = smoothstep(0.12, 0.7, abs(dot(n, e))); float side = smoothstep(0.0, 0.42, vUv.x) * smoothstep(1.0, 0.58, vUv.x), ray = 0.72 + 0.28 * sin(vUv.x * 19.0 + sin(uTime * 0.11) * 3.0 + vP.x); float near = smoothstep(0.8, 4.0, distance(vP, cameraPosition));
      gl_FragColor = vec4(uColor * uPower * face * side * ray * near * smoothstep(0.0, 0.3, vUv.y) * (0.45 + 0.55 * vUv.y), 1.0);\n#include <colorspace_fragment>\n }` }));
  o.renderOrder = 5; return o;
};
/** 溪、瀑與池。 */
function stream(day: (x: number, y: number, z: number) => number): THREE.Mesh {
  const p: number[] = [], u: number[] = [], d: number[] = [], ix: number[] = [], put = (x: number, y: number, z: number, s: number, t: number, e: number) => { p.push(x, y, z); u.push(s, t); const inside = y < wild(x, z) - 1.2; d.push(inside ? day(x, y + 1, z) : 1, e); };
  const curve = new THREE.CatmullRomCurve3(BROOK.map(v3)), len = curve.getLength(), n = Math.round(len / 0.7); let last: V3 = [0, 99, 0];
  for (let i = 0; i <= n; i++) { const c = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), w = 0.62 + 0.16 * Math.sin(i * 0.9) + (i === 0 ? 0.25 : 0), l = Math.hypot(t.x, t.z) || 1, y = Math.min(last[1] + 0.02, Math.max(...[-1, -0.5, 0, 0.5, 1].map((s) => floor(c.x - (t.z / l) * w * s, c.z + (t.x / l) * w * s, c.y))) + 0.1); last = [c.x, y, c.z]; for (const s of [-1, 1]) put(c.x - (t.z / l) * w * s, y, c.z + (t.x / l) * w * s, s, (i / n) * len, 0); if (i) { const b = p.length / 3 - 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  // 落下去的那一段
  const lip = curve.getPointAt(1); for (let i = 0; i <= 8; i++) { const t = i / 8, y = last[1] - t * t * (last[1] - POOL.y), x = lip.x - 0.9 * t, z = lip.z + 0.2 * t; for (const s of [-1, 1]) put(x + 0.1 * s, y, z + (0.7 + t * 0.6) * s, s, len + t * 4, 1); if (i) { const b = p.length / 3 - 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  const c0 = p.length / 3; put(POOL.x, POOL.y + 0.05, POOL.z, 0, 0, 2); for (let i = 0; i <= 26; i++) { const a = (i / 26) * TAU, r = POOL.r * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5)) + Math.max(0, Math.cos(a - 0.1)) * 3.6; put(POOL.x + Math.cos(a) * r, POOL.y + 0.05, POOL.z - Math.sin(a) * r, 1, a, 2); if (i) ix.push(c0, c0 + i, c0 + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('d', new THREE.Float32BufferAttribute(d, 2)); g.setIndex(ix);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: air.time, uSky: air.sky, uAdapt: cave.adapt },
    vertexShader: 'attribute vec2 d; varying vec2 vUv, vD; varying vec3 vP; void main(){ vUv = uv; vD = d; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uAdapt; uniform vec3 uSky; varying vec2 vUv, vD; varying vec3 vP; float h9(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float s9(vec2 p){ vec2 c = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h9(c), h9(c + vec2(1.0, 0.0)), f.x), mix(h9(c + vec2(0.0, 1.0)), h9(c + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){ float sky = vD.x * vD.x, gr = pow(1.0 - clamp(normalize(cameraPosition - vP).y, 0.0, 1.0), 2.0); vec3 c; if (vD.y > 1.5) { float w = s9(vP.xz * 1.1 + uTime * 0.12) * 0.6 + s9(vP.zx * 2.7 - uTime * 0.2) * 0.4, ring = smoothstep(0.06, 0.0, abs(fract(distance(vP.xz, vec2(-212.4, -196.6)) * 0.7 - uTime * 0.5) - 0.5)) * smoothstep(5.0, 0.0, distance(vP.xz, vec2(-212.4, -196.6)));
          c = mix(vec3(0.02, 0.2, 0.27), vec3(0.12, 0.62, 0.72), w * w) * mix(0.5, 1.1, uAdapt) + vec3(0.3, 0.8, 0.85) * smoothstep(0.62, 0.72, w) * 0.35 + vec3(0.4, 0.8, 0.85) * ring * 0.5; c = mix(c, c * 1.5, smoothstep(0.82, 1.0, vUv.x)); }
        else { float f = s9(vec2(vUv.x * 2.2, vUv.y * (vD.y > 0.5 ? 0.9 : 1.5) - uTime * (vD.y > 0.5 ? 4.0 : 2.2))), foam = smoothstep(0.62, 0.74, f + (vD.y > 0.5 ? 0.16 : 0.0) + 0.1 * abs(vUv.x)); if (vD.y > 0.5 && f + 0.2 * (1.0 - abs(vUv.x)) < 0.34) discard; vec3 deep = vec3(0.07, 0.22, 0.22); c = mix(deep, uSky, 0.18 + 0.55 * gr) ; c = mix(c, uSky * 1.05, foam * 0.75); c *= mix(mix(0.12, 0.42, uAdapt), 1.0, sky); }
        gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n }` }));
}

interface Den { w: Hollow; root: THREE.Group; job: Generator<void, Carved> | null; got: Carved | null; flow: ReturnType<typeof streaks> | null; puff: ReturnType<typeof streaks> | null; beam: ReturnType<typeof beams> | null; loop: ((g: number) => void) | null; asked: boolean }
/** 告示板上在找的那頂草帽，被風帶到了這裡。 */
export const HAT: [number, number] = [390.9, 87];
/** 山裡的三個洞：走近才蓋，走遠就收。 */
export class HollowView implements Part {
  readonly root = new THREE.Group();
  readonly dens: Den[] = HOLLOWS.map((w) => ({ w, root: new THREE.Group(), job: null, got: null, flow: null, puff: null, beam: null, loop: null, asked: false }));
  private readonly rocks = new Map<HollowId, THREE.Material>(); private readonly stuff = new Map<HollowId, THREE.Material>();
  /** 眼睛所在的地方有多少天光；身在哪個洞。 */
  light = 1; inside: Hollow | null = null;
  private hat: THREE.Object3D | null = null; private drip = 2; private puffed = -1;
  constructor(parent: THREE.Object3D, private readonly low: boolean) { parent.add(this.root); for (const d of this.dens) { d.root.visible = false; this.root.add(d.root); } }
  private away(w: Hollow, p: THREE.Vector3): number { return Math.min(...w.mouths.map((m) => Math.hypot(m.x - p.x, m.z - p.z, (m.y - p.y) * 0.5))); }
  private dig(d: Den, all: boolean): void {
    const L = LOOK[d.w.id]; d.job ??= carve(d.w, this.low ? 0.85 : 0.6, L.embers, L.paint, tint, d.w.id === 'tooth' ? 5.2 : d.w.id === 'throat' ? 6 : 8.5); const t0 = performance.now(); let r = d.job.next(); while (!r.done && (all || performance.now() - t0 < (this.low ? 3.5 : 5))) r = d.job.next(); if (!r.done) return;
    d.job = null; d.got = r.value; if (!this.rocks.has(d.w.id)) { this.rocks.set(d.w.id, grotto(d.w.id)); this.stuff.set(d.w.id, furnishing(d.w.id)); } const rock = new THREE.Mesh(r.value.geo, this.rocks.get(d.w.id)!); rock.name = `rock-${d.w.id}`; d.root.add(rock);
    const m = new Mason(new Rng(d.w.id.length * 31 + 7), true); DRESS[d.w.id](m);
    const toon = m.geometry('toon'), lamp = m.geometry('glow'); if (toon) { const p = toon.getAttribute('position'), n = toon.getAttribute('normal'), day = new Float32Array(p.count * 2), lit = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = y > wild(x, z) - 0.3; day.set([q ? 1 : r.value.day(x, y + 0.5, z), q ? 1 : 0], i * 2); lit.set(glow(L.embers, x, y, z, n.getX(i), n.getY(i), n.getZ(i)), i * 3); } toon.setAttribute('day', new THREE.BufferAttribute(day, 2)); toon.setAttribute('lit', new THREE.BufferAttribute(lit, 3)); toon.computeBoundingSphere(); const o = new THREE.Mesh(toon, this.stuff.get(d.w.id)!); o.name = `dress-${d.w.id}`; d.root.add(o); }
    if (lamp) { lamp.computeBoundingSphere(); const o = new THREE.Mesh(lamp, many.glow); o.name = `lamp-${d.w.id}`; d.root.add(o); }
    const rng = new Rng(5), k = this.low ? 0.5 : 1;
    if (d.w.id === 'lone') {
      const s: [V3, V3][] = []; for (let i = 0; i < 46 * k; i++) { const lo = i % 3 === 0, a = rng.range(0, TAU), q = Math.sqrt(rng.next()) * (lo ? 6.5 : 10), x = (lo ? -218 : -205) + Math.cos(a) * q, z = (lo ? -193 : -204) + Math.sin(a) * q, y = lo ? -9.4 : 1.2, t = roof(x, y + 1, z); if (t - y < 30) s.push([[x, t, z], [x, floor(x, z, y), z]]); else { const e = rng.range(0, TAU); s.push([[-203 + Math.cos(e) * 3.4, 30, -199 + Math.sin(e) * 3.4], [-203 + Math.cos(e) * 3.4, 1.2, -199 + Math.sin(e) * 3.4]]); } } d.root.add((d.flow = streaks(s, '#9fd8d8', 0.34, 0.035, true, 0)));
      const water = stream(r.value.day); water.name = 'brook-lone'; d.root.add(water); d.root.add((d.beam = beams([{ a: [-203, 37.5, -199], b: [-204, 1.1, -201.6], w0: 3.1, w1: 4.6 }, { a: [-204.4, 37, -200], b: [-206.4, 1.1, -203.6], w0: 1.2, w1: 2.1 }, { a: [-201.4, 37, -198], b: [-201.6, 1.1, -199.4], w0: 1, w1: 1.9 }], '#fff0c8')));
    } else if (d.w.id === 'throat') {
      this.hat = hat(1, 0.16, 0.03); this.hat.name = 'hat'; this.hat.position.set(HAT[0], floor(HAT[0], HAT[1], 13.4) + 0.06, HAT[1]); this.hat.rotation.set(0.16, 0.4, 0.1); d.root.add(this.hat);
      const way = [[362, 6.4, 122.6] as V3, ...d.w.ways[0]!], s: [V3, V3][] = []; for (let i = 0; i < 90 * k; i++) { const q = 1 + Math.floor(rng.next() * (way.length - 2)), a = way[q - 1]!, b = way[Math.min(way.length - 1, q + 1)]!, u = rng.range(-1, 1), v = rng.range(-1, 1), h = rng.range(0.3, 3.4); s.push([[a[0] + u, a[1] + h, a[2] + v], [b[0] + u, b[1] + h, b[2] + v]]); } d.root.add((d.flow = streaks(s, '#ffe2b0', 0.42, 0.13, false, 0.35)));
      d.root.add((d.beam = beams(Array.from({ length: 6 }, (_, i) => { const t = (i + 0.5) / 6, x = 403 + 11 * t, z = 95 + 10 * t; return { a: [x, 29.5, z] as V3, b: [x - 0.8, 9.8, z + 0.9] as V3, w0: 0.9 + (i % 2) * 0.35, w1: 1.3 + (i % 3) * 0.35 }; }), '#ffe0a8')));
    } else {
      const s: [V3, V3][] = []; for (let i = 0; i < 80 * k; i++) { const a = rng.range(0, TAU), q = rng.range(0.3, 2.6), y = rng.range(1.5, 30); s.push([[250.5 + Math.cos(a) * q, y, 261.5 + Math.sin(a) * q], [249.6 + Math.cos(a) * q * 0.6, y + 11, 259.6 + Math.sin(a) * q * 0.6]]); } d.root.add((d.flow = streaks(s, '#ffbe6a', 0.3, 0.1, false, 0.3)));
      // 牙尖吐出來的氣，遠遠就看得到
      d.puff = streaks(Array.from({ length: 70 * k }, (): [V3, V3] => { const a = rng.range(0, TAU), q = rng.range(0, 2.4); return [[248 + Math.cos(a) * q, 36, 257.5 + Math.sin(a) * q], [248 + Math.cos(a) * q * 2.4 + 2, 62, 257.5 + Math.sin(a) * q * 2.4]]; }), '#ffc880', 0.4, 0.22, false, 0.6); d.root.add(d.puff); d.root.add((d.beam = beams([{ a: [248, 39, 257.5], b: [249, 24.8, 259.4], w0: 2.6, w1: 3.2 }], '#ffe8c0')));
    }
  }
  private drop(d: Den): void { d.root.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); d.root.clear(); d.got = null; d.job = null; d.flow = d.puff = d.beam = null; }
  update(dt: number, s: Moment): void {
    const t = s.town, e = s.eye, gone = isDeep(e.x), time = air.time.value, far = this.low ? 115 : 185, holes: { m: Hollow['mouths'][number]; d: number }[] = [];
    this.root.visible = !gone; this.inside = gone ? null : hollowOf(e.x, e.y, e.z); let busy = false;
    for (const d of this.dens) {
      const q = gone ? 999 : this.inside === d.w ? 0 : this.away(d.w, e); d.root.visible = !!d.got && q < far;
      if (q > far + 70) { if (d.got || d.job) this.drop(d); if (q > 260) d.loop?.(0); continue; }
      if (!d.got && !busy && q < far + 20) { busy = true; this.dig(d, q < 14 || dt > 0.5); }
      if (!d.root.visible || !d.got) continue;
      for (const m of d.w.mouths) holes.push({ m, d: Math.hypot(m.x - e.x, m.z - e.z) });
      const clear = (1 - t.rain * 0.8) * (1 - s.night * 0.72), breath = d.w.id === 'tooth' ? exhale(t.time) : inhale(t.time);
      if (d.beam) d.beam.material.uniforms.uPower!.value = (d.w.id === 'throat' ? 0.11 : d.w.id === 'lone' ? 0.1 : 0.05) * clear * (0.7 + t.fog * 0.6) * (this.inside === d.w ? 1 : 0.12);
      if (d.flow) d.flow.material.uniforms.uPower!.value = d.w.id === 'lone' ? 0.55 : d.w.id === 'throat' ? 0.05 + 0.34 * breath ** 2 : breath * 0.5;
      if (d.puff) d.puff.material.uniforms.uPower!.value = breath * (0.35 + 0.4 * s.night);
    }
    holes.sort((a, b) => a.d - b.d); cave.hole.value.forEach((h, i) => { const q = holes[i]; if (q) h.set(q.m.x, q.m.z, q.m.r, 1); else h.set(0, 0, -1, 0); });
    // 眼睛要一點時間才看得見暗處；剛走進去的那幾秒是黑的
    const den = this.inside && this.dens.find((d) => d.w === this.inside), day = den?.got ? Math.min(1, den.got.day(e.x, e.y, e.z)) : 1; this.light += (day - this.light) * Math.min(1, dt * 5);
    const want = 1 - day * day; cave.adapt.value += (want - cave.adapt.value) * Math.min(1, dt * (want > cave.adapt.value ? 0.9 : 2.2)); cave.pulse.value = this.inside?.id === 'tooth' ? 0.72 + 0.5 * exhale(t.time) + 0.08 * Math.sin(time * 1.7) : 0.94 + 0.08 * Math.sin(time * 1.3);
    const sky = this.light * this.light, near: [number, number, number] = den ? glow(LOOK[den.w.id].embers, e.x, e.y - 0.4, e.z, 0, 0, 0) : [0, 0, 0], k = cave.adapt.value * 0.16 + 0.07; air.shade.value.set(sky + (1 - sky) * (k + near[0] * 1.3), sky + (1 - sky) * (k * 1.05 + near[1] * 1.3), sky + (1 - sky) * (k * 1.2 + near[2] * 1.3), den ? 1 : 0);
    if (this.hat) this.hat.visible = !s.did('hat'); if (!gone) this.noise(dt, s);
  }
  /** 洞的聲音：風喉在唱、溪往山裡流、空牙在呼吸；走進去之後每個聲音都會多一個尾巴。 */
  private noise(dt: number, s: Moment): void {
    const e = s.eye, t = s.town, deep = this.inside ? shut(e.x, e.y - 1, e.z, wild(e.x, e.z)) : 0; s.sound.cavern(deep, this.inside?.id ?? null);
    for (const d of this.dens) {
      const q = this.away(d.w, e), p: V3 = d.w.id === 'lone' ? [-211, 0, -197] : d.w.id === 'throat' ? [376, 8, 121] : [272, 1.5, 247]; if (q < 90 && !d.asked) { d.asked = true; s.sound.ambient(d.w.id === 'lone' ? 'brook' : 'wind', 9, false, p, d.w.id === 'throat' ? 1.7 : d.w.id === 'tooth' ? 0.5 : 0.9).then((f) => { d.loop = f; }).catch(() => { d.asked = false; }); }
      d.loop?.(q > 130 ? 0 : d.w.id === 'lone' ? 2.4 : d.w.id === 'throat' ? 2 + 7 * inhale(t.time) : 0.6 + 9 * exhale(t.time));
    }
    const beat = Math.floor(t.time / BREATH.every); if (beat !== this.puffed) { this.puffed = beat; if (this.away(HOLLOWS[2]!, e) < 70) s.hear('growl', 1.3, new THREE.Vector3(252, Math.min(30, Math.max(2, e.y)), 260), 0.32); }
    if (!this.inside) return; this.drip -= dt; if (this.drip > 0) return;
    const a = Math.random() * TAU, r = 3 + Math.random() * 9, at = e.clone().add(new THREE.Vector3(Math.cos(a) * r, -1, Math.sin(a) * r));
    if (this.inside.id === 'lone') { this.drip = 0.7 + Math.random() * 2.6; s.hear('splash', 0.2, at, 2 + Math.random()); } else if (this.inside.id === 'throat') { this.drip = 2.6 + Math.random() * 4; s.hear('note-flute', 0.26 + 0.5 * inhale(t.time), new THREE.Vector3(408, 18, 96), [0.5, 0.56, 0.667, 0.75, 0.84][Math.floor(Math.random() * 5)]!); } else { this.drip = 2.4 + Math.random() * 4; s.hear('step-wood-1', 0.16, at, 0.5 + Math.random() * 0.2); }
  }
}
