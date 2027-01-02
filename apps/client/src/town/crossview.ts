import { CROSSINGS, decks, footpath, noise, wild, type Crossing, type Deck } from '@hengmu/core';
import * as THREE from 'three';
import { shape } from './gear.ts';
import { mix, type Mason, type V } from './masonry.ts';

const TAU = Math.PI * 2;
/** 橋上的一點：沿著 along 公尺、往右 side 公尺、離橋面 up 公尺。 */
const on = (d: Deck, side: number, along: number, up: number): V => { const s = Math.sin(d.yaw), c = Math.cos(d.yaw); return [d.x + c * side + s * along, d.y + d.tilt * along + up, d.z - s * side + c * along]; };
/** 有粗細變化、表面不平的根。 */
const root = (m: Mason, pts: V[], rad: number[], n = 7): void => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), rows = Math.max(3, Math.round(c.getLength() / 0.55)), at = Array.from({ length: rows + 1 }, (_, i) => c.getPointAt(i / rows));
  const ring = at.map((o, i) => { const t = (i / rows) * (rad.length - 1), k = Math.min(rad.length - 2, Math.floor(t)), r = rad[k]! + (rad[k + 1]! - rad[k]!) * (t - k), d = at[Math.min(rows, i + 1)]!.clone().sub(at[Math.max(0, i - 1)]!).normalize(), u = new THREE.Vector3(0.13, 1, 0.21).cross(d).normalize(), w = d.clone().cross(u); return Array.from({ length: n }, (_, j): V => { const a = (j / n) * TAU + i * 0.13, q = r * (1 + 0.16 * noise(j * 1.7 + o.x, i * 0.6 + o.z)); return [o.x + (u.x * Math.cos(a) + w.x * Math.sin(a)) * q, o.y + (u.y * Math.cos(a) + w.y * Math.sin(a)) * q, o.z + (u.z * Math.cos(a) + w.z * Math.sin(a)) * q]; }); });
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n, a = ring[i]![j]!, b = ring[i]![e]!, top = (a[1] + b[1]) / 2 > at[i]!.y + 0.03; m.face([a, b, ring[i + 1]![e]!, ring[i + 1]![j]!], mix(mix('#8a674e', '#5f463a', m.r.next()), '#7f8a42', top && m.r.next() < 0.45 ? 0.5 : 0)); }
};

/** 根橋：兩岸的樹根被人牽著長，在河上纏成一座橋，踩的地方鋪了細根與土。 */
function rootBridge(m: Mason, c: Crossing): void {
  const D = decks(c), a = D[0]!, z = D[D.length - 1]!, W = c.half;
  // 橋底三條主根，互相繞著走
  for (let k = 0; k < 3; k++) { const ph = k * 2.1; root(m, [on(a, (k - 1) * 1.1, -3.4, -2.1), on(a, (k - 1) * 0.9, -1.2, -0.5), ...D.filter((_, i) => i % 2 === 0).map((d, i) => on(d, Math.sin(i * 1.1 + ph) * W * 0.72, 0, -0.42 - 0.14 * Math.cos(i * 1.3 + ph))), on(z, (k - 1) * 0.9, 1.2, -0.5), on(z, (k - 1) * 1.1, 3.4, -2.1)], [0.5, 0.34, 0.24, 0.2, 0.24, 0.34, 0.5], 7); }
  // 橋面：橫著編的細根，每一條長短粗細都不同
  for (const d of D) { const n = Math.round((d.long * 2) / 0.2); for (let i = 0; i < n; i++) { const t = -d.long + (i + 0.5) * ((d.long * 2) / n), e = W + m.r.range(-0.08, 0.16), f = W + m.r.range(-0.08, 0.16), sk = m.r.range(-0.05, 0.05), w = 0.095, y = m.r.range(-0.012, 0.006), p = [on(d, -e, t - sk, y), on(d, 0, t, y + 0.012), on(d, f, t + sk, y)], col = mix(mix('#9a7654', '#6e503c', m.r.next()), '#a88f5c', m.r.next() * 0.4), fw: [number, number] = [Math.sin(d.yaw) * w, Math.cos(d.yaw) * w]; for (let q = 0; q < 2; q++) { const A = p[q]!, B = p[q + 1]!, v = (o: V, s: number, dn = 0): V => [o[0] + fw[0] * s, o[1] - dn, o[2] + fw[1] * s]; m.face([v(A, 1), v(B, 1), v(B, -1), v(A, -1)], col, 0.05); m.face([v(A, -1, 0.1), v(B, -1, 0.1), v(B, 1, 0.1), v(A, 1, 0.1)], '#4f3a30'); m.face([v(A, -1), v(B, -1), v(B, -1, 0.1), v(A, -1, 0.1)], '#5a4234'); m.face([v(B, 1), v(A, 1), v(A, 1, 0.1), v(B, 1, 0.1)], '#5a4234'); } } }
  // 走了很多年，踩在中間的那幾條磨得發亮，縫裡卡著一塊一塊的土
  for (const d of D) for (let i = 0; i < 3; i++) { const o = m.r.range(-0.5, 0.5), t = m.r.range(-0.6, 0.6) * d.long, r = m.r.range(0.12, 0.34), a = m.r.range(0, 6); if (m.r.next() < 0.35) continue; m.face(Array.from({ length: 6 }, (_, k): V => { const q = a + (k / 6) * TAU, w = r * (0.7 + 0.5 * Math.abs(Math.sin(k * 2.3 + a))); return on(d, o + Math.sin(q) * w, t + Math.cos(q) * w * 1.3, 0.015); }), mix('#a8895a', '#8a7a48', m.r.next()), 0.05); }
  // 扶手：上下兩道，中間用細根編成不規則的網
  for (const s of [-1, 1]) {
    const e = s * (W + 0.1), rail = (up: number, r: number, wob: number) => root(m, [on(a, s * (W + 0.9), -2.4, -1.2), on(a, e, -0.9, up * 0.7), ...D.filter((_, i) => i % 2 === 1).map((d, i) => on(d, e + wob * Math.sin(i * 2.2 + s), 0, up + 0.07 * Math.sin(i * 1.7 + up * 5))), on(z, e, 0.9, up * 0.7), on(z, s * (W + 0.9), 2.4, -1.2)], [0.2, r, r * 0.85, r, 0.2], 6);
    rail(1.02, 0.095, 0.05); rail(0.5, 0.055, 0.07);
    D.forEach((d, i) => { for (const o of [-0.42, 0.25]) { const x = o + m.r.range(-0.12, 0.12), lean = m.r.range(-0.4, 0.4); m.tube([on(d, e * 0.97, x * d.long, -0.25), on(d, e * 1.03, x * d.long + lean * 0.5, 0.5), on(d, e, x * d.long + lean, 1.0)], [0.045, 0.03, 0.035], mix('#7f5f48', '#8f8a4c', m.r.next() * 0.6), 4); }
      // 垂到半空的氣根
      if (i % 2 === (s > 0 ? 0 : 1)) { const l = m.r.range(0.7, 2.4), x = m.r.range(-0.6, 0.6), p = on(d, e, x, -0.3), q = on(d, e + s * 0.15, x + 0.1, -0.3 - l), b: V[] = [[p[0] - 0.05, p[1], p[2]], [p[0] + 0.05, p[1], p[2]], q]; m.face(b, '#8a7a4c', 0.1, 'toon', [0, 0, 0.8]); m.face([...b].reverse(), '#8a7a4c', 0.1, 'toon', [0.8, 0, 0]); } });
  }
  // 兩岸的樹瘤：根從崖頂抓進土裡
  for (const [d, k] of [[a, -1], [z, 1]] as const) for (const s of [-1, 1]) {
    const o = on(d, s * (W + 0.55), k * 1.1, 0), y = wild(o[0], o[2]); m.at(o[0], y - 0.4, o[2], () => m.lathe([[0.75, 0], [0.62, 0.5], [0.42, 1.0], [0.3, 1.42], [0.001, 1.62]], (i, j) => mix('#7a5a46', i > 1 ? '#7f8a42' : '#5f463a', ((i * 5 + j * 3) % 7) / 9), 9, 1.1, 0.9), m.r.range(0, 6), 0, s * 0.08);
    for (let i = 0; i < 5; i++) { const t = d.yaw + (k > 0 ? 0 : Math.PI) + (i - 2) * 0.62 + s * 0.4, l = m.r.range(1.5, 3.1), g = (q: number): V => { const x = o[0] + Math.sin(t) * q, zz = o[2] + Math.cos(t) * q; return [x, wild(x, zz), zz]; }, b = g(l * 0.5), e = g(l); root(m, [[o[0], y + 0.5, o[2]], [b[0], b[1] + 0.12, b[2]], [e[0], e[1] - 0.25, e[2]]], [0.24, 0.17, 0.06], 6); }
  }
}

/** 蕈盤步道：把倒下的巨蕈鋸成圓盤，一片疊一片擱在樁子上。 */
function capWalk(m: Mason, c: Crossing): void {
  decks(c).forEach((d, i) => {
    const r = d.half / 0.84, hue = ['#b89f78', '#a88a62', '#b09470', '#9c8262'][i % 4]!, spin = m.r.range(0, 6), sx = m.r.range(0.95, 1.06);
    m.at(d.x, d.y, d.z, () => {
      // 盤面看得到一圈圈的菌紋，邊緣是咬過的紫褐皮
      m.lathe([[r * 0.98, 0], [r * 0.8, 0.012], [r * 0.52, 0], [r * 0.26, 0.012], [0.001, 0.016]], (k, j) => mix(hue, '#7a5c44', (k % 2) * 0.28 + (((j * 7 + i) % 5) / 5) * 0.16), 15, sx, 1);
      m.lathe([[r * 0.72, -0.24], [r * 1.0, -0.15], [r * 1.03, -0.05], [r * 0.98, 0]], (k, j) => mix(['#c8ac84', '#8a6a70', '#7a5866'][k]!, '#5f7a44', (j + i) % 6 === 0 ? 0.55 : 0), 15, sx, 1);
      m.lathe([[0.001, -0.25], [r * 0.72, -0.24]].reverse() as [number, number][], '#b89c78', 12);
    }, spin);
    for (let k = 0; k < 3; k++) { const a = spin + k * 2.09 + 0.5, x = d.x + Math.sin(a) * r * 0.62, z = d.z + Math.cos(a) * r * 0.62, b = wild(x, z) - 0.5; m.tube([[x + Math.sin(a) * 0.12, b, z + Math.cos(a) * 0.12], [x, d.y - 0.12, z]], [0.1, 0.085], k % 2 ? '#6a5240' : '#5a4a3a', 6); }
    // 隔幾片立一根柳枝綁的標，起霧時看得出路在哪裡
    if (i % 4 === 1) { const s = i % 8 === 1 ? 1 : -1, x = d.x + Math.cos(d.yaw) * s * r * 0.98, z = d.z - Math.sin(d.yaw) * s * r * 0.98; m.tube([[x, wild(x, z) - 0.4, z], [x + 0.03, d.y + 0.6, z], [x - 0.05, d.y + 1.35, z + 0.06]], [0.05, 0.04, 0.03], '#7a6248', 5); m.at(x, d.y + 1.05, z, () => m.lathe([[0.055, 0], [0.075, 0.06], [0.055, 0.12]], '#c07a4a', 7)); for (const o of [0.35, -0.3]) { const q: V[] = [[x, d.y + 1.1, z - 0.03], [x, d.y + 1.1, z + 0.03], [x + o, d.y + 0.62, z + o * 0.4]]; m.face(q, '#c8a05a', 0.1, 'toon', [0, 0, 0.8]); m.face([...q].reverse(), '#c8a05a', 0.1, 'toon', [0.8, 0, 0]); } }
  });
}

/** 斜路上的台階：舊環那一段是鋪了很久的石板，髓道山與丘上是嵌進土裡的根木。 */
function steps(m: Mason): void {
  let since = 9, last: { x: number; z: number } | null = null, n = 0;
  for (const p of footpath()) {
    since += last ? Math.min(1.5, Math.hypot(p.x - last.x, p.z - last.z)) : 0; last = p;
    const steep = Math.abs(p.rise); if (steep < 0.36 || since < 0.95) continue; since = 0; n++;
    const stone = p.trail === 2, w = (stone ? 1.15 : 0.95) * m.r.range(0.86, 1.1), off = m.r.range(-0.12, 0.12), up = Math.sign(p.rise), yaw = p.yaw + (up < 0 ? Math.PI : 0) + m.r.range(-0.07, 0.07), y = wild(p.x, p.z);
    if (stone && m.r.next() < 0.07) continue; // 缺了幾塊
    m.at(p.x, y, p.z, () => {
      if (stone) { const l = m.r.range(0.34, 0.44), c = mix(['#c4b6a0', '#b6a690', '#a89a88'][n % 3]!, '#8a9460', m.r.next() * 0.4); m.box(off, 0.03, 0, w * 2, 0.3, l * 2, c, 0.05, 'fblrt'); if (m.r.next() < 0.3) m.box(off + m.r.range(-0.6, 0.6), 0.19, -l * 0.7, 0.3, 0.03, 0.2, '#7f8f4c', 0.1, 'fblrt'); }
      else { m.at(off, 0.02, -0.18, () => { m.at(-w, 0, 0, () => m.lathe([[0.001, 0], [0.12, 0.02], [0.13, w], [0.115, w * 2 - 0.02], [0.001, w * 2]], (i, j) => (i === 0 || i === 3 ? '#c8a070' : mix('#7a5a42', '#5f4636', (j % 3) * 0.4)), 7), 0, 0, -Math.PI / 2); }); for (const s of [-1, 1]) m.box(off + s * w * 0.8, 0.02, -0.34, 0.08, 0.34, 0.08, '#5a4434', 0.08, 'fblrt'); }
    }, yaw, 0, m.r.range(-0.035, 0.035));
  }
}
export function crossings(low: boolean): THREE.Group {
  const g = shape((m) => { for (const c of CROSSINGS) (c.id === 'root' ? rootBridge : capWalk)(m, c); steps(m); }, 318, true);
  for (const o of g.children) { o.castShadow = o.castShadow && !low; o.receiveShadow = true; } return g;
}
