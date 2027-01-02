import { mix, type Mason, type V } from './masonry.ts';

/** 五片地的輪廓靠樹認：這裡的樹都是用程式捏的。樹幹粗 0.38、高 2.7（乘上大小），和規則裡擋人的圓柱一致。 */
const TAU = Math.PI * 2;
const two = (m: Mason, q: V[], a: string, b = a, sway?: number[]): void => { m.face(q, a, 0.05, 'toon', sway); m.face([...q].reverse(), b, 0.05, 'toon', sway && [...sway].reverse()); };
/** 一團扁扁的葉：上面亮、下面暗。 */
const pad = (m: Mason, x: number, y: number, z: number, r: number, h: number, top: string, low: string, n = 8, sx = 1, sz = 1): void => m.at(x, y, z, () => { m.lathe([[0.001, -h * 0.35], [r * 0.72, -h * 0.28], [r, 0], [r * 0.78, h * 0.42], [0.001, h * 0.66]], (i, j) => (i < 2 ? mix(low, top, ((j * 7) % 3) * 0.12) : mix(top, low, ((j * 5 + i) % 3) * 0.13)), n, sx, sz); });

export interface Cut { full(m: Mason): void; far(m: Mason): void }
export const CUTS: Record<string, Cut> = {
  // 走樹：根全露在外面，像站著的腳；樹冠一層一層，深綠近黑
  walker: {
    full: (m) => {
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + m.r.range(-0.2, 0.2), c = Math.cos(a), s = Math.sin(a), o = m.r.range(0.85, 1.25); m.tube([[c * o, -0.3, s * o], [c * o * 0.86, 0.35, s * o * 0.86], [c * o * 0.45, 1.05, s * o * 0.45], [c * 0.1, 1.55, s * 0.1]], [0.07, 0.085, 0.11, 0.15], i % 2 ? '#4f3d30' : '#5f4a38', 5); }
      m.lathe([[0.26, 1.2], [0.3, 1.6], [0.2, 2.7], [0.13, 4.2], [0.001, 5.2]], (_, j) => (j % 2 ? '#4a3a30' : '#584436'), 7);
      for (const [x, y, z, r] of [[0.5, 3.0, 0.2, 1.25], [-0.55, 3.5, -0.3, 1.35], [0.25, 4.15, -0.45, 1.1], [-0.1, 4.8, 0.3, 0.9]] as const) pad(m, x, y, z, r, 0.72, '#3f6b3a', '#1f3c2c');
      for (let i = 0; i < 8; i++) { const a = i * 2.4, x = Math.cos(a) * 1.25, z = Math.sin(a) * 1.25, l = m.r.range(0.5, 1.2); two(m, [[x - 0.05, 3.1, z], [x + 0.05, 3.1, z], [x + 0.02, 3.1 - l, z]], '#5f8a3c', '#4a7034', [0, 0, 0.5]); }
    },
    far: (m) => { m.lathe([[0.5, -0.2], [0.18, 1.4], [0.16, 3.2]], '#4a3a30', 4); m.lathe([[0.9, 2.5], [1.9, 3.1], [1.5, 4.1], [0.7, 5.0], [0.001, 5.5]], (i, j) => ((i + j) % 2 ? '#3a6236' : '#24452e'), 7); },
  },
  // 踮腳樹：五條細腿站在水裡，平平的傘頂，垂著一串一串的珠
  stilt: {
    full: (m) => {
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3, c = Math.cos(a), s = Math.sin(a), o = 0.62; m.tube([[c * o, -0.9, s * o], [c * o * 0.8, 0.7, s * o * 0.8], [c * 0.12, 1.95, s * 0.12]], [0.045, 0.05, 0.07], i % 2 ? '#c8c0b0' : '#b0aa9c', 5); m.at(c * o * 0.92, 0.1, s * o * 0.92, () => m.lathe([[0.056, 0], [0.056, 0.16]], '#5f6a5c', 5)); }
      m.tube([[0, 1.85, 0], [0.06, 2.6, 0.03], [0, 3.3, 0]], [0.12, 0.1, 0.07], '#b8b0a0', 6);
      pad(m, 0, 3.35, 0, 1.75, 0.5, '#8fc8a8', '#3f7a72', 11); pad(m, 0.35, 3.72, -0.25, 1.0, 0.42, '#a8d8b0', '#4f8a7c', 9);
      for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.7 + (i % 4) * 0.28, x = Math.cos(a) * r, z = Math.sin(a) * r, l = m.r.range(0.5, 1.5); two(m, [[x - 0.018, 3.25, z], [x + 0.018, 3.25, z], [x + 0.008, 3.25 - l, z], [x - 0.008, 3.25 - l, z]], '#6fa898', '#5a9088', [0, 0, 0.45, 0.45]); m.at(x, 3.22 - l, z, () => m.lathe([[0.001, -0.07], [0.05, 0], [0.001, 0.06]], i % 3 ? '#d8f0c8' : '#f0b8b0', 5)); }
    },
    far: (m) => { for (let i = 0; i < 3; i++) { const a = i * 2.1, c = Math.cos(a), s = Math.sin(a); two(m, [[c * 0.62 - 0.06, -0.5, s * 0.62], [c * 0.62 + 0.06, -0.5, s * 0.62], [0.06, 2, 0], [-0.06, 2, 0]], '#b8b0a0'); } m.lathe([[0.1, 1.9], [0.08, 3.2]], '#b0a898', 4); m.lathe([[0.3, 2.9], [1.75, 3.25], [1.3, 3.75], [0.001, 4.05]], (i, j) => ((i + j) % 2 ? '#8fc8a8' : '#5a9a88'), 8); },
  },
  // 旗松：枝條只往背風的那一邊長，像一面被吹直的旗
  flag: {
    full: (m) => {
      m.tube([[0, -0.4, 0], [0.04, 0.9, 0], [-0.03, 1.9, 0], [0.16, 3.0, 0], [0.5, 3.9, 0]], [0.24, 0.17, 0.13, 0.08, 0.02], '#9a6a50', 6);
      for (let i = 0; i < 6; i++) { const y = 1.05 + i * 0.47, l = 2.15 - i * 0.24, w = 0.42 - i * 0.03, lift = 0.24 + i * 0.03, o = 0.02 + Math.max(0, i - 2) * 0.09; m.tube([[o, y - 0.05, 0], [o + l * 0.55, y + lift * 0.5, 0.05]], [0.045, 0.02], '#8a5c48', 4); for (let k = 0; k < 3; k++) { const a = o + l * (0.16 + k * 0.25), b = a + l * 0.44, h = y + lift * (0.16 + k * 0.28), t = 0.16 - k * 0.02; for (const s of [-1, 1]) two(m, [[a, h + t, 0], [b, h + 0.1, s * w * 0.3], [a + 0.1, h - 0.02, s * w]], k % 2 ? '#5f8a6a' : '#4a7460', '#2f5048', [0, 0.25, 0.1]); } }
      for (let i = 0; i < 4; i++) { const y = 0.8 + i * 0.55; two(m, [[-0.02, y, 0.03], [-0.02, y + 0.07, 0], [-0.42 + i * 0.05, y + 0.1, 0.02]], '#8a6450'); }
    },
    far: (m) => { m.lathe([[0.22, -0.3], [0.1, 2.4], [0.001, 3.7]], '#8a6250', 4); for (let i = 0; i < 4; i++) { const y = 1.1 + i * 0.7, l = 2.0 - i * 0.35; for (const s of [-1, 1]) two(m, [[0, y + 0.34, 0], [l, y + 0.36, s * 0.12], [0.35, y - 0.08, s * 0.42]], i % 2 ? '#56806a' : '#456e5c', '#35584e'); } },
  },
  // 空殼樹：斷頂、中空、灰白，只剩藤與果子
  husk: {
    full: (m) => {
      const n = 9, ring = (y: number, r: number): V[] => Array.from({ length: n }, (_, i): V => { const a = (i / n) * TAU; return [Math.cos(a) * r * (1 + 0.12 * Math.sin(a * 3)), y, Math.sin(a) * r * (1 + 0.1 * Math.cos(a * 2))]; });
      const R = [ring(-0.4, 0.52), ring(0.3, 0.36), ring(1.5, 0.3), ring(2.4, 0.32)], top = R[3]!.map((p, i): V => [p[0] * 1.04, p[1] + 0.15 + 0.75 * ((i * 5) % 7) / 7, p[2] * 1.04]);
      R.push(top); for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const e = (i + 1) % n, gone = k === 2 && i === 2; if (gone) continue; const q: V[] = [R[k]![e]!, R[k]![i]!, R[k + 1]![i]!, R[k + 1]![e]!]; m.face(q, (i + k) % 3 ? '#a8a8a0' : '#8f928e', 0.05); if (k > 0) m.face([...q].reverse(), '#4a4650', 0.05); }
      m.tube([[0.2, 1.8, 0], [0.75, 2.2, 0.1], [1.15, 2.85, 0.05], [1.5, 2.95, 0.2]], [0.13, 0.1, 0.06, 0.02], '#9a9c96', 5); m.tube([[-0.18, 1.3, 0.1], [-0.6, 1.75, 0.2], [-0.72, 2.3, 0.2]], [0.09, 0.06, 0.015], '#9a9c96', 5);
      for (let i = 0; i < 14; i++) { const a = i * 0.72, y = 0.1 + i * 0.17, c = Math.cos(a) * 0.4, s = Math.sin(a) * 0.4; two(m, [[c, y, s], [c * 1.3, y + 0.1, s * 1.3 + 0.1], [c * 1.35, y - 0.1, s * 1.35], [c * 1.1, y - 0.14, s * 1.1 - 0.08]], i % 2 ? '#6f9478' : '#587f6c'); }
      for (const [x, y, z] of [[1.15, 2.5, 0.05], [0.8, 1.85, 0.1], [1.45, 2.62, 0.2], [-0.7, 1.9, 0.2]] as const) m.at(x, y, z, () => { m.lathe([[0.07, 0], [0.095, 0.08], [0.06, 0.17], [0.001, 0.22]], '#b8a8d8', 7); m.lathe([[0.001, -0.02], [0.034, 0.01], [0.001, 0.05]], '#f0c8ff', 5, 1, 1, 'glow'); });
    },
    far: (m) => { m.lathe([[0.5, -0.3], [0.32, 0.6], [0.3, 2.6], [0.001, 2.9]], (_, j) => (j % 2 ? '#a0a09a' : '#8a8e8a'), 6); m.tube([[0.2, 1.8, 0], [1.1, 2.7, 0], [1.5, 2.9, 0.1]], [0.1, 0.05, 0.02], '#9a9c96', 3); },
  },
  // 倒生筍：長成樹那麼大的根尖，朝天彎著，裂縫裡透出琥珀色
  spur: {
    full: (m) => {
      const horn = (x: number, z: number, t: number, r: number, a: number, k: number) => { const c = Math.cos(a), s = Math.sin(a), n = 8, pts: V[] = [], rad: number[] = []; for (let i = 0; i <= n; i++) { const u = i / n, b = k * u * u * t; pts.push([x + c * b, -0.4 + (t + 0.4) * u, z + s * b]); rad.push(r * (1 - u) ** 0.8 * (1 + 0.09 * (i % 2)) + 0.012); } for (let i = 0; i < n; i++) m.tube([pts[i]!, pts[i + 1]!], [rad[i]!, rad[i + 1]!], i % 2 ? '#7a5268' : '#5c3c54', 7); for (let i = 1; i < 5; i++) { const p = pts[i]!, q = pts[i + 1]!, w = rad[i]! * 1.03, v = rad[i + 1]! * 1.03; for (const e of [0.4, 2.5, 4.4]) { const f = (y: number, o: V, g: number, d: number): V => [o[0] + Math.sin(e + d) * g, o[1] + y, o[2] + Math.cos(e + d) * g]; m.face([f(0.05, p, w, -0.07), f(0.05, p, w, 0.07), f(-0.06, q, v, 0.05), f(-0.06, q, v, -0.05)], '#ff9a38', 0.1, 'glow'); } } };
      horn(0, 0, 4.3, 0.42, 0.4, 0.3); horn(0.62, 0.3, 2.3, 0.24, 0.9, 0.34); horn(-0.5, 0.5, 1.7, 0.2, 2.4, 0.4); horn(-0.2, -0.66, 1.2, 0.17, 4.5, 0.35);
    },
    far: (m) => { m.tube([[0, -0.3, 0], [0.1, 1.5, 0.05], [0.5, 3.1, 0.2], [1.1, 4.3, 0.45]], [0.44, 0.34, 0.18, 0.01], '#664459', 5); m.tube([[0.6, -0.2, 0.3], [0.8, 1.2, 0.5], [1.1, 2.3, 0.9]], [0.25, 0.17, 0.01], '#5c3c54', 4); },
  },
  // 立著的皮捲：一張很大的樹皮自己捲起來，外白內紅
  scroll: {
    full: (m) => {
      const n = 22, rows = [-0.4, 0.8, 1.7, 2.6], q = (i: number, y: number, k: number): V => { const a = (i / n) * 10.6, r = (0.56 - 0.0135 * i) * (1 + 0.07 * k * k * 0.2); return [Math.cos(a) * r, k === 3 ? y + 0.5 * Math.sin(a * 0.55 + 0.6) + 0.14 * Math.sin(i * 1.9) : y, Math.sin(a) * r]; };
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const f: V[] = [q(i + 1, rows[k]!, k), q(i, rows[k]!, k), q(i, rows[k + 1]!, k + 1), q(i + 1, rows[k + 1]!, k + 1)]; m.face(f, (i * 5 + k * 3) % 7 === 0 ? '#d0b8a4' : i % 2 ? '#f0e4d6' : '#e6d6c6', 0.03); m.face([...f].reverse(), (i + k) % 2 ? '#b8705a' : '#a8624e', 0.05); }
      // 皮孔：一橫一橫的深色短線
      for (let i = 0; i < 16; i++) { const a = (i * 2.4) % TAU, y = 0.15 + i * 0.145, g = (i % 3 + 1) * 0.1, r = 0.585, P = (d: number, v: number): V => [Math.cos(a + d) * r, v, Math.sin(a + d) * r]; m.face([P(g, y), P(-g, y), P(-g, y + 0.045), P(g, y + 0.045)], '#6a4a44'); }
      // 外緣掀起來的一片
      const e: V = [0.56, 0, 0]; for (let i = 0; i < 4; i++) { const u = (v: number): [number, number] => [e[0] + 0.16 * v + 0.05 * Math.sin(v * 2), -0.1 * v * v]; const [a, b] = u(i * 0.5), [c, d] = u((i + 1) * 0.5), f: V[] = [[a, 0.2, b], [c, 0.35, d], [c, 2.0 - i * 0.2, d], [a, 2.3 - i * 0.1, b]]; two(m, f, '#eadccc', '#b87058'); }
    },
    far: (m) => { m.lathe([[0.6, -0.3], [0.55, 1.2], [0.6, 2.85]], (_, j) => (j % 3 ? '#ecdfd0' : '#cdb6a2'), 7); m.lathe([[0.6, 2.85], [0.3, 2.3], [0.001, 2.2]], '#9a5a48', 7); },
  },
  // 蜜燭：滴下來又凝住的樹脂，一層疊一層，裡面透光
  candle: {
    full: (m) => {
      const col = (x: number, z: number, t: number, r: number) => m.at(x, -0.3, z, () => { const k = t / 3.4; m.lathe([[r * 2.1, 0], [r * 1.05, 0.5 * k], [r * 1.3, 0.72 * k], [r * 0.88, 1.15 * k], [r * 1.12, 1.35 * k], [r * 0.72, 1.9 * k], [r * 0.95, 2.1 * k], [r * 0.5, 2.7 * k], [0.001, 3.4 * k]], (i, j) => (i % 2 ? '#ffc860' : (i + j) % 3 ? '#e89424' : '#d07a18'), r > 0.3 ? 9 : 6); });
      col(0, 0, 3.4, 0.34); col(0.72, 0.24, 1.8, 0.2); col(-0.5, 0.56, 1.3, 0.17); col(-0.3, -0.64, 2.2, 0.21);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.5 + i * 0.24, r = 0.36 - i * 0.02; m.at(Math.cos(a) * r, y, Math.sin(a) * r, () => m.lathe([[0.001, -0.2], [0.05, -0.1], [0.022, 0.1], [0.001, 0.14]], i % 3 ? '#ffd880' : '#ffe8a8', 5, 1, 1, i % 3 ? 'toon' : 'glow')); }
    },
    far: (m) => { m.lathe([[0.7, -0.3], [0.38, 0.4], [0.36, 1.4], [0.24, 2.4], [0.001, 3.1]], (i, j) => ((i + j) % 2 ? '#f0a430' : '#d88420'), 6); m.at(0.7, 0, 0.2, () => m.lathe([[0.3, -0.3], [0.16, 1], [0.001, 1.6]], '#e0902a', 4)); },
  },
};

/** 石頭的五種長相：圓石、一層一層的片岩、切過的方塊、滴成的脂塊、樹瘤。大小都貼著半徑 1 的球。 */
export const ROCKS: Record<'round' | 'slate' | 'block' | 'drop' | 'knot', (m: Mason) => void> = {
  round: () => {},
  slate: (m) => { const n = 8; for (let k = 0; k < 6; k++) { const y0 = -0.9 + k * 0.3, y1 = y0 + 0.285, mid = (y0 + y1) / 2, r = Math.sqrt(1 - mid * mid) * (1 + 0.1 * (k % 2)), o = ((k * 7) % 5 - 2) * 0.045; const P = (i: number, y: number, g: number): V => { const a = (i / n) * TAU + k * 0.3, e = r * g * (1 + 0.1 * Math.sin(i * 2.3 + k)); return [Math.cos(a) * e + o, y, Math.sin(a) * e - o]; }; for (let i = 0; i < n; i++) { m.face([P(i + 1, y0, 0.94), P(i, y0, 0.94), P(i, y1, 1), P(i + 1, y1, 1)], k % 2 ? '#ffffff' : '#dcd0cc', 0.06); m.face([P(i, y1, 1), [o, y1, -o], P(i + 1, y1, 1)], '#fff4ec', 0.03); } } },
  // 切過的石塊：三層疊著，側面各有一道沒刻完的線，角上掉了一塊
  block: (m) => {
    const slab = (y: number, w: number, h: number, d: number, ox: number, oz: number, ry: number, c: string) => m.at(ox, y, oz, () => { m.box(0, 0, 0, w * 2, h, d * 2, c, 0.03, 'fblr'); const k = 0.06, t = h / 2, a: V[] = [[-w, t, d], [w, t, d], [w, t, -d], [-w, t, -d]], b = a.map(([x, , z]): V => [x - Math.sign(x) * k, t + 0.05, z - Math.sign(z) * k]); for (let i = 0; i < 4; i++) { const e = (i + 1) % 4; m.face([a[i]!, a[e]!, b[e]!, b[i]!], '#ffffff', 0.03); } m.face([b[0]!, b[1]!, b[2]!, b[3]!], mix(c, '#a8b898', 0.35), 0.03); const g = h * 0.16, l = ox ? 0.5 : 0.82; m.box(w * (1 - l) * 0.6, g, d + 0.003, w * 2 * l, 0.035, 0.006, '#7a8084', 0, 'f'); m.box(-w * (1 - l) * 0.5, -g, -d - 0.003, w * 2 * l, 0.035, 0.006, '#7a8084', 0, 'b'); m.box(w + 0.003, g, d * 0.1, 0.006, 0.035, d * 2 * l, '#7a8084', 0, 'r'); m.box(-w - 0.003, -g, -d * 0.1, 0.006, 0.035, d * 2 * l, '#7a8084', 0, 'l'); }, ry);
    slab(-0.5, 0.76, 0.52, 0.66, 0, 0, 0, '#e8ece8'); slab(0.02, 0.7, 0.44, 0.62, 0.03, -0.02, 0.06, '#ffffff'); slab(0.46, 0.5, 0.36, 0.56, -0.16, 0.02, -0.05, '#f0f2ec'); m.at(0.66, -0.52, 0.66, () => slab(0, 0.24, 0.3, 0.2, 0, 0, 0.7, '#dfe4e0'), 0, 0.25);
  },
  // 樹瘤：一圈一圈的紋繞著幾個眼
  knot: (m) => { const eye = (rx: number, rz: number, k: number) => m.at(0, 0, 0, () => { for (let i = 0; i < 5; i++) { const a = i * 0.26 * k, b = (i + 1) * 0.26 * k, r = 1 + 0.05 * (i % 2); m.lathe([[Math.sin(b) * r, Math.cos(b) * r], [Math.max(0.001, Math.sin(a) * r), Math.cos(a) * r * 1.01]], i % 2 ? '#ffffff' : '#a07a68', 9); } }, 0, rx, rz); m.lathe([[0.7, -0.8], [0.98, -0.3], [0.99, 0.15], [0.76, 0.66], [0.001, 0.96]], (_, j) => (j % 2 ? '#f4ece4' : '#dccabc'), 10); eye(0.5, 0.3, 1); eye(1.5, 0.2, 0.7); eye(-0.3, 1.45, 0.8); eye(-1.35, -0.5, 0.85); },
  drop: (m) => { m.lathe([[0.9, -0.7], [1.0, -0.3], [0.86, 0.1], [0.94, 0.28], [0.62, 0.66], [0.66, 0.78], [0.001, 1]], (i) => (i % 2 ? '#fff0c8' : '#ffffff'), 11); for (let i = 0; i < 6; i++) { const a = i * 1.05; m.at(Math.cos(a) * 0.86, -0.1 + (i % 3) * 0.2, Math.sin(a) * 0.86, () => m.lathe([[0.001, -0.4], [0.12, -0.2], [0.07, 0.16], [0.001, 0.24]], '#fff4d8', 5)); } },
};
export type RockForm = keyof typeof ROCKS;
