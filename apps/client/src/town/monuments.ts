import { Rng, type City, type Landmark, type Town } from '@hengmu/core';
import * as THREE from 'three';
import { many } from '../look.ts';
import { shape } from './gear.ts';
import { Mason, mix, type V } from './masonry.ts';

type Part = (m: Mason) => void;
const IRON = '#4a4850', STRAW = ['#d8b25c', '#c9a04a', '#e6c878', '#b88f44'];
const pane = (m: Mason, w: number, h: number, frame: string) => { m.face([[-w / 2, -h / 2, 0.03], [w / 2, -h / 2, 0.03], [w / 2, h / 2, 0.03], [-w / 2, h / 2, 0.03]], `#${Math.floor(m.r.range(40, 255)).toString(16).padStart(2, '0')}ff00`, 0, 'glass'); for (const s of [-1, 1]) { m.box((s * w) / 2, 0, 0.05, 0.09, h + 0.12, 0.08, frame, 0, 'flr'); m.box(0, (s * h) / 2, 0.05, w + 0.2, 0.09, 0.1, frame, 0, 'ftd'); } m.box(0, 0, 0.04, 0.045, h, 0.03, frame, 0, 'flr'); m.box(0, h * 0.1, 0.04, w, 0.045, 0.03, frame, 0, 'ftd'); };
const around = (m: Mason, n: number, run: (i: number) => void) => { for (let i = 0; i < n; i++) m.at(0, 0, 0, () => run(i), (i / n) * Math.PI * 2); };
const bricks = (m: Mason, w: number, h: number, c: string, rh: number, keep: number) => { for (let y = 0; y + rh <= h; y += rh) for (let x = -w / 2; x < w / 2 - 0.1;) { const e = Math.min(w / 2, x + m.r.range(rh * 1.3, rh * 2.6)); if (m.r.next() < keep) m.box((x + e) / 2, y + rh / 2, 0.02, e - x - 0.03, rh - 0.03, 0.06, mix(c, m.r.pick(['#5a4a5a', '#e0c8a0', '#8a4f3a']), m.r.range(0.05, 0.3)), 0, 'flrt'); x = e; } };

/** 慢一刻鐘樓 */
const clock: Part = (m) => {
  const w = 3.7;
  m.box(0, 5.4, 0, w, 14, w, '#a8937c', 0, 'fblr'); m.box(0, 0.3, 0, w + 0.5, 3, w + 0.5, '#85767a', 0, 'fblrt');
  around(m, 4, (i) => m.at(0, 0, w / 2, () => {
    m.at(0, 1.8, 0, () => bricks(m, w - 0.5, 10.4, '#a8937c', 0.4, 0.34));
    for (const s of [-1, 1]) for (let y = 1.8; y < 12.2; y += 0.5) m.box(s * (w / 2 - (Math.round(y * 2) % 2 ? 0.2 : 0.28)), y + 0.25, 0.03, Math.round(y * 2) % 2 ? 0.4 : 0.56, 0.46, 0.1, mix('#cbb89a', '#8a7a6a', m.r.next() * 0.4), 0, 'flrt');
    for (const y of [3.4, 5.8]) m.at(0, y, 0, () => pane(m, 0.7, 1.3, '#4a322c'));
    m.box(0, 8.0, 0.1, w + 0.3, 0.3, 0.4, '#cbb89a', 0, 'flrtd'); m.box(0, 12.3, 0.16, w + 0.5, 0.35, 0.6, '#cbb89a', 0, 'flrtd');
    m.at(0, 10.1, 0.1, () => { m.at(0, 0, 0, () => m.lathe([[1.55, 0], [1.55, 0.12], [1.4, 0.14], [0.001, 0.14]], '#8a6a3a', 28), 0, Math.PI / 2); const Q = ['#f0c0a0', '#f6dc8a', '#e0935a', '#5b6aa0']; for (let k = 0; k < 24; k++) { const a = -(k / 24) * 6.2832 + Math.PI / 2, b = -((k + 1) / 24) * 6.2832 + Math.PI / 2, h = k + 0.5, q = h > 4.8 && h < 9.5 ? 0 : h >= 9.5 && h < 16 ? 1 : h >= 16 && h < 19.8 ? 2 : 3; m.face([[0, 0, 0.16], [Math.cos(b) * 1.35, Math.sin(b) * 1.35, 0.16], [Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0.16]], Q[q]!); if (k % 6 === 0) m.at(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0.17, () => m.box(0, 0, 0, 0.1, 0.1, 0.03, '#3a2a30', 0, 'flrtd'), 0, 0, a); } });
    if (i === 0) m.at(0, 0, 0.26, () => { m.box(0, 1.15, 0.02, 1.3, 2.3, 0.12, '#4a322c', 0, 'flrt'); m.box(0, 1.1, 0.1, 1.0, 2.1, 0.03, '#2f6f6a', 0, 'ft'); m.at(0.3, 1.1, 0.14, () => m.lathe([[0.001, -0.05], [0.05, 0], [0.001, 0.05]], '#d8a84a', 7)); });
  }));
  m.box(0, 13.0, 0, w - 0.5, 1.2, w - 0.5, '#6a5a58', 0, 'fblr');
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * (w / 2 - 0.15), 13.4, b * (w / 2 - 0.15), 0.35, 2, 0.35, '#cbb89a', 0, 'fblr');
  m.at(0, 14.3, 0, () => { around(m, 4, () => { for (let j = 0; j < 9; j++) { const t0 = j / 9, t1 = (j + 1.15) / 9, r0 = 2.35 * (1 - t0) ** 1.25, r1 = 2.35 * (1 - Math.min(1, t1)) ** 1.25; m.face([[-r0, t0 * 5.6, r0], [r0, t0 * 5.6, r0], [r1, t1 * 5.6, r1 - 0.04], [-r1, t1 * 5.6, r1 - 0.04]], mix('#b9523a', '#6a3038', (j % 3) * 0.2)); } m.face([[-2.35, 0, 2.35], [-2.0, -0.05, 2.0], [2.0, -0.05, 2.0], [2.35, 0, 2.35]], '#4a322c'); }); m.at(0, 5.5, 0, () => { m.tube([[0, 0, 0], [0, 1.6, 0]], 0.05, IRON, 5); m.face([[0, 1.1, 0], [0.9, 1.25, 0], [0.7, 1.45, 0], [0, 1.4, 0]], '#d8a84a'); m.face([[0, 1.4, 0], [0.7, 1.45, 0], [0.9, 1.25, 0], [0, 1.1, 0]], '#d8a84a'); }); });
  m.at(0, 13.2, 0, () => m.lathe([[0.75, 0], [0.62, 0.2], [0.45, 0.75], [0.2, 0.95], [0.001, 1]], '#c9963c', 14));
};
/** 老紅爐 */
const furnace: Part = (m) => {
  m.at(0, 0, -0.8, () => {
    m.lathe([[2.75, -1], [2.7, 1.2], [2.35, 4], [1.8, 7], [1.65, 9], [1.9, 9.2], [1.9, 9.6], [1.4, 9.6], [1.3, 8.5]], (i, j) => mix('#8a4438', j % 2 ? '#5a3038' : '#a85a40', 0.25 + ((i * 7 + j * 3) % 5) * 0.08), 22);
    for (const [y, r] of [[1.3, 2.74], [3.9, 2.42], [6.9, 1.88]] as const) m.lathe([[r, y], [r + 0.08, y + 0.02], [r + 0.08, y + 0.24], [r - 0.02, y + 0.26]], IRON, 22);
    around(m, 22, (i) => { for (let y = 0.3; y < 8.6; y += 0.52) { const r = y < 1.2 ? 2.72 : y < 4 ? 2.7 - ((y - 1.2) / 2.8) * 0.35 : y < 7 ? 2.35 - ((y - 4) / 3) * 0.55 : 1.8 - ((y - 7) / 2) * 0.15; if ((i * 5 + Math.round(y * 7)) % 3 === 0) m.box(0, y, r - 0.02, 0.5, 0.2, 0.08, mix('#a85a40', m.r.pick(['#e0a070', '#4a2a30']), 0.35), 0, 'flrt'); } });
    m.at(0, 0, 2.5, () => { m.box(0, 1.1, 0.1, 2.2, 2.2, 0.6, '#5a3a38', 0, 'flrt'); m.at(0, 0.9, 0.42, () => { const n = 9, p: V[] = [[-0.7, -0.9, 0], [0.7, -0.9, 0]]; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push([Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0]); } m.face(p, '#ff8a30', 0, 'glow'); }); m.box(0, 0.08, 1.2, 0.55, 0.2, 1.6, '#4a3a3c', 0, 'flrt'); m.box(0, 0.19, 1.2, 0.3, 0.02, 1.6, '#ffb040', 0, 't', 'glow'); });
    around(m, 6, () => m.at(0, 5.4, 2.12, () => m.box(0, 0, 0, 0.35, 0.45, 0.1, '#ff9a40', 0, 'f', 'glow')));
  });
  m.at(3.4, 0, -0.6, () => { for (let k = 0; k < 46; k++) { const a = m.r.range(0, 6.28), r = m.r.range(0, 1), y = (1 - r) * 1.3; m.at(Math.cos(a) * r * 0.9, y * 0.8 + 0.1, Math.sin(a) * r * 2.1, () => m.lathe([[0.001, -0.2], [0.24, -0.05], [0.18, 0.12], [0.001, 0.2]], m.r.pick(['#3a343c', '#2f2a32', '#4a444c']), 6)); } });
  m.at(-3.5, 0, 0.6, () => { m.box(0, 0.4, 0, 1.3, 0.8, 2.6, '#6a4a3a', 0, 'fblrt'); m.tube([[0.2, 1.0, -0.2], [1.0, 1.2, -0.7]], [0.2, 0.12], IRON, 8); });
  // 吊臂
  m.at(2.3, 0, 2.6, () => { m.tube([[0, 0, 0], [0, 5.4, 0]], 0.14, '#5a4038', 7); m.tube([[0, 5.1, 0], [-2.1, 6.2, 0]], 0.1, '#5a4038', 6); m.tube([[0, 3.6, 0], [-1.3, 5.7, 0]], 0.07, '#5a4038', 5); m.tube([[-2.05, 6.1, 0], [-2.05, 3.3, 0]], 0.02, '#c9b48a', 4); m.at(-2.05, 2.8, 0, () => m.lathe([[0.25, 0], [0.4, 0.45], [0.36, 0.5], [0.001, 0.4]], IRON, 10)); });
};
/** 歪樓 */
const crooked: Part = (m) => {
  const C = ['#c97a5a', '#dcc8a0', '#8f9a96', '#d8a06a', '#a87878', '#9ab0a0', '#e0b84a'], T = '#4a3a38'; let y = 0, x = 0, z = 0, a = 0;
  m.box(0, -0.4, 0, 5.6, 1.4, 5.6, '#85767a', 0, 'fblrt');
  C.forEach((c, f) => {
    const w = [5.2, 4.9, 5.1, 4.4, 4.6, 3.7, 3.0][f]!, h = [3, 2.7, 2.5, 2.7, 2.4, 2.5, 2.3][f]!;
    m.at(x, y, z, () => {
      m.box(0, h / 2, 0, w, h, w, c, 0, 'fblr'); m.box(0, h - 0.06, 0, w + 0.24, 0.16, w + 0.24, T, 0, 'fblrtd');
      around(m, 4, (s) => m.at(0, 0, w / 2, () => {
        for (const q of [-1, 1]) m.box(q * (w / 2 - 0.08), h / 2, 0.03, 0.16, h, 0.08, T, 0, 'flr');
        if (f % 2) { m.strip(-w / 2 + 0.1, 0.1, -w * 0.18, h - 0.2, 0.12, 0.05, T); m.strip(w / 2 - 0.1, 0.1, w * 0.18, h - 0.2, 0.12, 0.05, T); } else if (f) for (let b = -w / 2 + 0.2; b < w / 2; b += 0.34) m.box(b, h / 2, 0.015, 0.3, h - 0.1, 0.04, mix(c, '#2a2028', m.r.next() * 0.16), 0, 'flr');
        for (const q of f > 4 ? [0] : [-0.24, 0.26]) if (!(f === 0 && s === 0)) m.at(q * w, h * 0.55, 0.04, () => pane(m, 0.7, 0.95, f % 3 ? '#f0e6d0' : T));
        if (f === 0 && s === 0) { m.box(0, 1.15, 0.06, 1.3, 2.3, 0.12, T, 0, 'flrt'); m.box(0, 1.1, 0.14, 1.0, 2.1, 0.03, '#b94a4a', 0, 'ft'); m.at(-1.7, 1.5, 0.04, () => pane(m, 0.8, 1, T)); m.at(1.7, 1.5, 0.04, () => pane(m, 0.8, 1, T)); }
        if (f > 0 && f < 6 && (f + s) % 3 === 0) { m.box(0, 0.05, 0.5, w * 0.7, 0.1, 1, T, 0, 'fblrtd'); for (let i = 0; i <= 9; i++) m.box((i / 9 - 0.5) * w * 0.68, 0.45, 0.96, 0.04, 0.8, 0.04, T, 0, 'flr'); m.box(0, 0.86, 0.96, w * 0.7, 0.06, 0.07, T, 0, 'fbtd'); for (const q of [-1, 1]) m.tube([[q * w * 0.3, -0.7, 0], [q * w * 0.3, 0, 0.85]], 0.05, T, 4); }
        if (f > 1 && (f * 2 + s) % 4 === 1) { m.tube([[w * 0.3, h * 0.8, 0], [w * 0.3, h * 0.9, 1.8]], 0.03, '#8a6a48', 4); for (let i = 0; i < 4; i++) { const u = 0.35 + i * 0.36, l = m.r.range(0.4, 0.8), g = m.r.pick(['#f0e6d0', '#b94a4a', '#3f7a76', '#d8a03a']); for (const d of [0, 1]) m.face((d ? [[w * 0.3 + 0.01, h * 0.85, u], [w * 0.3 + 0.01, h * 0.85, u + 0.3], [w * 0.3 + 0.01, h * 0.85 - l, u + 0.3], [w * 0.3 + 0.01, h * 0.85 - l, u]] : [[w * 0.3, h * 0.85 - l, u], [w * 0.3, h * 0.85 - l, u + 0.3], [w * 0.3, h * 0.85, u + 0.3], [w * 0.3, h * 0.85, u]]) as V[], g, 0, 'toon', d ? [0, 0, 0.6, 0.6] : [0.6, 0.6, 0, 0]); } }
      }));
    }, a, f * 0.006, -f * 0.012);
    y += h; x += m.r.range(0.05, 0.42); z += m.r.range(-0.25, 0.25); a += m.r.range(-0.12, 0.16);
  });
  m.at(x, y, z, () => { m.lathe([[2.5, -0.1], [1.5, 1.2], [0.7, 2.9], [0.001, 4.2]], (i, j) => mix('#6a5a9a', '#3a3060', ((i + j) % 3) * 0.18), 8); m.tube([[1.0, 0.4, 0.8], [1.05, 2.2, 0.85]], 0.16, '#85767a', 7); }, a + 0.3, 0.05, -0.09);
  for (const [px, pz] of [[2.9, 1.4], [2.9, -1.4]] as const) m.tube([[px + 1.0, 0, pz], [px - 0.2, 7.6, pz * 0.9]], 0.13, '#5a4038', 6);
};
/** 麥先生：坐著的稻草巨人 */
const giant: Part = (m) => {
  const straw = (rows: [number, number][], n: number, sx = 1, sz = 1) => { m.lathe(rows, (i, j) => STRAW[(i * 3 + j * 5) % 4]!, n, sx, sz); };
  const tuft = (x: number, y: number, z: number, r: number, k: number) => { for (let i = 0; i < k; i++) { const a = (i / k) * 6.283 + m.r.next(), l = m.r.range(0.25, 0.6); m.tube([[x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(a) * (r + l * 0.7), y - l, z + Math.sin(a) * (r + l * 0.7)]], [0.05, 0.012], m.r.pick(STRAW), 4); } };
  m.at(0, 0, -1.2, () => {
    straw([[1.5, -0.3], [1.9, 0.5], [1.85, 1.6], [1.5, 2.9], [0.9, 3.7], [0.45, 3.9]], 16, 1, 0.85);
    for (const y of [0.9, 2.0, 3.0]) { const r = y < 1 ? 1.93 : y < 2.5 ? 1.8 : 1.5; m.lathe([[r, y], [r + 0.06, y + 0.04], [r, y + 0.1]], '#8a4a34', 16, 1, 0.85); tuft(0, y, 0, r * 0.88, 16); }
    for (const y of [1.5, 2.5]) m.at(0, y, 1.5 - (y - 1.5) * 0.18, () => m.lathe([[0.16, 0], [0.16, 0.06], [0.001, 0.08]], '#b9482f', 9), 0, Math.PI / 2);
    m.at(0, 4.55, 0.1, () => { straw([[0.35, -0.85], [0.85, -0.4], [0.95, 0.15], [0.7, 0.65], [0.001, 0.8]], 14); for (const s of [-1, 1]) m.at(s * 0.34, 0.12, 0.86, () => m.lathe([[0.15, 0], [0.15, 0.05], [0.001, 0.07]], '#3a2a30', 9), 0, Math.PI / 2); m.tube([[-0.4, -0.22, 0.86], [-0.15, -0.36, 0.95], [0.2, -0.34, 0.94], [0.42, -0.14, 0.84]], 0.035, '#8a3a34', 5); m.at(0, 0.5, 0, () => { m.lathe([[1.75, -0.12], [0.85, 0.05], [0.8, 0.85], [0.6, 1.05], [0.001, 1.0]], (i) => (i ? '#a85a3a' : '#c98a4a'), 16); m.lathe([[0.84, 0.05], [1.75, -0.14]], '#7a4a34', 16); m.lathe([[0.87, 0.08], [0.85, 0.3]], '#2f7f7a', 16); }, 0, 0, 0.1); });
    for (const s of [-1, 1]) { m.tube([[s * 1.2, 3.2, 0.1], [s * 2.1, 2.4, 0.5], [s * 1.75, 1.5, 1.7], [s * 1.1, 1.45, 2.4]], [0.45, 0.42, 0.38, 0.3], STRAW[1]!, 9); tuft(s * 1.1, 1.5, 2.4, 0.28, 12); m.tube([[s * 0.8, 0.6, 0.6], [s * 1.25, 1.15, 2.2], [s * 1.35, 0.55, 3.9]], [0.75, 0.65, 0.5], STRAW[0]!, 10); m.at(s * 1.35, 0.35, 4.1, () => { m.lathe([[0.3, -0.5], [0.62, -0.35], [0.6, 0.1], [0.45, 0.35], [0.001, 0.4]], '#6a4636', 11); tuft(0, 0.3, -0.1, 0.45, 12); }); }
  });
  m.at(1.1, 1.5, 1.35, () => { m.lathe([[0.12, 0.12], [0.3, 0.2], [0.34, 0.38], [0.26, 0.36], [0.2, 0.25], [0.001, 0.22]], '#7a5a3a', 11); for (let i = 0; i < 3; i++) m.at(Math.cos(i * 2.1) * 0.12, 0.36, Math.sin(i * 2.1) * 0.12, () => { m.lathe([[0.001, -0.08], [0.07, 0], [0.001, 0.09]], '#8a7a70', 7); m.at(0, 0.06, 0.05, () => m.lathe([[0.03, 0], [0.001, 0.07]], '#e8a83c', 5), 0, 0.9); }); });
};
/** 晾布場 */
const DYES = ['#d8402e', '#2f8a86', '#e8b23c', '#6b4a9a', '#e07aa0', '#4f7fc0'];
const dye: Part = (m) => {
  for (const s of [-1, 1]) { m.tube([[s * 4.6, 0, -2.2], [s * 4.5, 8.2, -2.2]], [0.2, 0.13], '#5a4038', 8); m.tube([[s * 4.6, 0, -3.6], [s * 4.52, 5.4, -2.25]], 0.09, '#5a4038', 6); m.at(s * 4.5, 8.3, -2.2, () => m.lathe([[0.001, -0.1], [0.2, 0.05], [0.001, 0.3]], '#d8a84a', 8)); }
  for (const y of [7.8, 4.2]) m.tube([[-4.7, y, -2.2], [4.7, y, -2.2]], 0.09, '#5a4038', 7);
  DYES.forEach((c, i) => { const w = 1.3, x = -3.75 + i * 1.5, L = m.r.range(5.2, 6.8), n = 9; for (let k = 0; k < n; k++) for (const d of [0, 1]) { const y0 = 7.75 - (k / n) * L, y1 = 7.75 - ((k + 1) / n) * L, b0 = Math.sin(k * 0.9 + i) * 0.12, b1 = Math.sin((k + 1) * 0.9 + i) * 0.12, s0 = (k / n) * 0.95, s1 = ((k + 1) / n) * 0.95, q = k % 3 === 2 ? mix(c, '#ffffff', 0.18) : c; m.face((d ? [[x + w / 2, y1, -2.21 + b1], [x - w / 2, y1, -2.21 + b1], [x - w / 2, y0, -2.21 + b0], [x + w / 2, y0, -2.21 + b0]] : [[x - w / 2, y1, -2.19 + b1], [x + w / 2, y1, -2.19 + b1], [x + w / 2, y0, -2.19 + b0], [x - w / 2, y0, -2.19 + b0]]) as V[], q, 0, 'toon', [s1, s1, s0, s0]); } });
  [-3.2, 0, 3.2].forEach((x, i) => m.at(x, 0, i === 1 ? 2.4 : 2.2, () => { m.lathe([[0.85, 0], [1.0, 0.5], [0.95, 1.1], [0.86, 1.1], [0.85, 0.9]], (_, j) => (j % 2 ? '#8a5a3c' : '#7a4a34'), 18); for (const y of [0.25, 0.85]) m.lathe([[0.99, y], [1.03, y + 0.02], [1.02, y + 0.1], [0.97, y + 0.12]], IRON, 18); m.lathe([[0.88, 0.95], [0.001, 0.95]], DYES[i * 2]!, 18); m.tube([[0.3, 0.9, 0], [-0.6, 2.1, 0.3]], 0.04, '#c9a878', 5); }));
};
/** 彎腰的根 */
const arch: Part = (m) => {
  const root = '#6a4c3e', main: V[] = [[-4.6, -1, 0], [-4.1, 1.5, 0], [-3.4, 4.4, 0.1], [-1.8, 6.9, 0.3], [0.4, 7.7, 0.4], [2.4, 6.7, 0.5], [3.7, 4.2, 0.4], [4.2, 1.5, 0.4], [4.5, -1, 0.5]];
  m.tube(main, [1.35, 1.0, 0.85, 0.78, 0.74, 0.76, 0.84, 1.0, 1.4], root, 11);
  m.tube(main.map(([x, y, z], i): V => [x * 1.02 + Math.sin(i) * 0.3, y + 0.5 - Math.abs(i - 4) * 0.05, z - 0.5 + Math.cos(i * 1.3) * 0.5]), [0.5, 0.42, 0.36, 0.34, 0.32, 0.34, 0.36, 0.42, 0.5], mix(root, '#3a2a28', 0.3), 7);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const a = k * 1.25; m.tube([[s * 4.2, 1.2, 0.2], [s * 4.2 + Math.cos(a) * 1.3, 0.35, 0.2 + Math.sin(a) * 1.3], [s * 4.2 + Math.cos(a) * 1.55, -0.5, 0.2 + Math.sin(a) * 1.55]], [0.4, 0.24, 0.1], root, 6); }
  for (let k = 0; k < 70; k++) { const t = m.r.range(1, 7), i = Math.floor(t), f = t - i, p = main[i]!, q = main[i + 1]!, x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f, z = p[2] + m.r.range(-0.6, 0.6); m.at(x, y + 0.72 - Math.abs(x) * 0.1, z, () => m.lathe([[0.3, -0.06], [0.24, 0.1], [0.001, 0.16]], m.r.pick(['#6f8a4a', '#8a9a4a', '#5a7a3a']), 6)); }
  for (let k = 0; k < 36; k++) { const u = (k / 35) * 5 - 2.5, y = 6.9 - Math.abs(u) * Math.abs(u) * 0.36, l = m.r.range(0.5, 2.0), z = m.r.range(-0.45, 0.8); m.tube([[u, y, z], [u, y - l, z]], 0.012, '#c9b48a', 3); m.at(u, y - l - 0.14, z, () => m.box(0, 0, 0, 0.17, 0.28, 0.025, m.r.pick(['#c98f5a', '#a8704a', '#e0b880', '#b94a3a', '#3f7a76']), 0, 'fblrtd'), m.r.range(-1.5, 1.5)); }
  for (const [x, y] of [[-3.3, 2.4], [-3.6, 1.6], [3.5, 3.0], [3.4, 1.9], [3.7, 1.2]] as const) m.at(x, y, 0.95, () => { m.lathe([[0.08, -0.16], [0.06, 0]], '#eadcc0', 7); m.lathe([[0.26, -0.02], [0.18, 0.11], [0.001, 0.16]], '#ffc860', 9, 1, 1, 'glow'); });
};
/** 汲水輪：固定的架子與會轉的輪子 */
const wheelStand: Part = (m) => { for (const s of [-1, 1]) { for (const d of [-1, 1]) m.tube([[s * 0.75, -2.4, d * 1.7], [s * 0.62, 2.1, 0]], 0.13, '#5a4038', 7); m.at(s * 0.68, 2.1, 0, () => m.lathe([[0.2, -0.1], [0.2, 0.1], [0.001, 0.1]], IRON, 9), 0, 0, Math.PI / 2); } m.box(1.7, 4.2, 0, 1.9, 0.12, 0.7, '#7a5a40', 0, 'fblrtd'); m.box(2.9, 2.2, 0, 0.5, 0.4, 0.8, '#7a5a40', 0, 'fblrt'); for (const d of [-1, 1]) m.tube([[2.7, 0, d * 0.3], [2.5, 4.2, d * 0.3]], 0.08, '#5a4038', 6); };
const wheel: Part = (m) => { const R = 3.0, n = 16, P = (r: number, a: number, x: number): V => [x, Math.sin(a) * r, Math.cos(a) * r]; m.at(0, 0, 0, () => m.lathe([[0.18, -0.85], [0.18, 0.85]], '#4a3a38', 9), 0, 0, Math.PI / 2); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; for (const s of [-1, 1]) { const x = s * 0.45; for (const [r0, r1] of [[R - 0.28, R], [1.3, 1.45]] as const) { m.face((s > 0 ? [P(r0, a, x), P(r1, a, x), P(r1, b, x), P(r0, b, x)] : [P(r0, b, x), P(r1, b, x), P(r1, a, x), P(r0, a, x)]), i % 2 ? '#8a6142' : '#7a5238'); m.face([P(r1, a, x - 0.05), P(r1, a, x + 0.05), P(r1, b, x + 0.05), P(r1, b, x - 0.05)], '#5a4038'); } if (i % 2 === 0) m.tube([P(0.15, a, x), P(R - 0.1, a, x)], 0.055, '#6a4c3a', 5); } const c = P(R - 0.02, a, 0); m.at(...c, () => { m.box(0, 0, 0, 0.95, 0.5, 0.07, i === 5 ? '#d8b88a' : '#8a6142', 0, 'fblrtd'); m.box(0, -0.2, 0.2, 0.9, 0.06, 0.4, '#7a5238', 0, 'fblrtd'); m.box(0, -0.12, 0.2, 0.8, 0.08, 0.3, '#8fc8d0', 0, 't'); }, 0, -a); } };
/** 石燈 */
const stone = (lit: boolean): Part => (m) => { const c = '#a8a094'; m.lathe([[0.2, -0.3], [0.2, 0.06], [0.09, 0.1], [0.08, 0.5], [0.2, 0.56], [0.2, 0.62]], c, 8); for (const s of [-1, 1]) for (const d of [-1, 1]) m.box(s * 0.12, 0.76, d * 0.12, 0.05, 0.28, 0.05, c, 0, 'fblr'); m.box(0, 0.74, 0, 0.16, 0.2, 0.16, lit ? '#ffc870' : '#3a343c', 0, 'fblrt', lit ? 'glow' : 'toon'); m.lathe([[0.3, 0.88], [0.14, 1.04], [0.05, 1.08], [0.06, 1.16], [0.001, 1.2]], mix(c, '#6a7a58', 0.3), 8); if (!lit) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; m.at(Math.sin(a) * 0.24, 0.6, Math.cos(a) * 0.24, () => m.lathe([[0.001, -0.04], [0.055, 0], [0.001, 0.045]], ['#f4ead8', '#7a9a4a', '#e07aa0'][i % 3]!, 6)); } };

const MAKE: Record<string, Part> = { clock, furnace, crooked, giant, dye, arch, wheel: wheelStand };
/** 各區的地標。 */
export class Monuments {
  private readonly list: { o: THREE.Object3D; k: Landmark }[] = [];
  private readonly hands: THREE.Object3D[] = [];
  private wheel!: THREE.Object3D; private bellows!: THREE.Object3D;
  private readonly sparks: THREE.InstancedMesh;
  private readonly fire = new THREE.Vector3();
  private t = 0;
  constructor(root: THREE.Object3D, city: City, private readonly low: boolean) {
    for (const k of city.landmarks) {
      const o = shape(MAKE[k.id]!, 7); o.position.set(k.x, k.y, k.z); o.rotation.y = (k.yaw * Math.PI) / 180; root.add(o); this.list.push({ o, k });
      if (k.id === 'clock') for (let i = 0; i < 4; i++) { const h = shape((m) => { m.face([[-0.09, -0.3, 0], [0.09, -0.3, 0], [0.03, 1.2, 0], [-0.03, 1.2, 0]], '#3a2a30'); }, 1, false), g = new THREE.Group(); g.rotation.y = (i * Math.PI) / 2; h.position.set(0, 10.1, 3.7 / 2 + 0.3); g.add(h); o.add(g); this.hands.push(h); }
      if (k.id === 'wheel') { this.wheel = shape(wheel, 3); this.wheel.position.set(0, 2.1, 0); o.add(this.wheel); }
      if (k.id === 'furnace') { this.bellows = shape((m) => { m.face([[-0.6, 0, 1.2], [0.6, 0, 1.2], [0.6, 0.9, -0.9], [-0.6, 0.9, -0.9]], '#8a5a3c'); for (const s of [-1, 1]) m.face((s > 0 ? [[0.6, 0, 1.2], [0.6, 0, -0.9], [0.6, 0.9, -0.9]] : [[-0.6, 0.9, -0.9], [-0.6, 0, -0.9], [-0.6, 0, 1.2]]) as V[], '#a8704a'); m.face([[0.6, 0, -0.9], [-0.6, 0, -0.9], [-0.6, 0.9, -0.9], [0.6, 0.9, -0.9]], '#a8704a'); }, 2); this.bellows.position.set(-3.5, 0.8, 0.6); o.add(this.bellows); this.fire.set(0, 1, 2.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.rotation.y).add(o.position); }
    }
    for (const lit of [true, false]) {
      const at = city.stones.filter((_, i) => (i === 30) !== lit), src = shape(stone(lit), 4);
      for (const c of src.children as THREE.Mesh[]) { const q = new THREE.InstancedMesh(c.geometry, c.material, at.length); at.forEach((p, i) => q.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...p))); q.castShadow = c.castShadow; q.computeBoundingSphere(); root.add(q); }
    }
    const g = new Mason(new Rng(2), true); g.lathe([[0.001, -0.03], [0.025, 0], [0.001, 0.03]], '#ffb050', 5, 1, 1, 'glow');
    this.sparks = new THREE.InstancedMesh(g.geometry('glow')!, many.glow, 40); this.sparks.frustumCulled = false; root.add(this.sparks);
  }
  update(dt: number, town: Town, eye: THREE.Vector3): void {
    this.t += dt;
    for (const { o, k } of this.list) { const d = Math.hypot(k.x - eye.x, k.z - eye.z); o.visible = d < (this.low ? 120 : 210); for (const c of o.children) { const q = c as THREE.Mesh; if (q.isMesh) { if (q.castShadow || q.userData.cast) { q.userData.cast = true; q.castShadow = !this.low && d < 34; } if (q.material === many.line) q.visible = d < (this.low ? 16 : 60); } } }
    // 鐘永遠慢一刻
    const a = -(((town.hour - 0.25) / 24) * Math.PI * 2);
    for (const h of this.hands) h.rotation.z = a;
    this.wheel.rotation.x -= dt * 0.32;
    this.bellows.scale.y = 0.55 + 0.45 * Math.sin(this.t * 1.3) ** 2;
    const M = new THREE.Matrix4(), near = this.fire.distanceTo(eye) < 50; this.sparks.visible = near;
    if (near) { for (let i = 0; i < 40; i++) { const t = (this.t * 0.55 + i * 0.137) % 1, b = i * 2.4; this.sparks.setMatrixAt(i, M.makeTranslation(this.fire.x + Math.cos(b) * t * 0.9, this.fire.y + t * 3.2 - t * t * 1.2, this.fire.z + Math.sin(b) * t * 0.9 + 0.2).scale(new THREE.Vector3().setScalar(1 - t))); } this.sparks.instanceMatrix.needsUpdate = true; }
  }
}
