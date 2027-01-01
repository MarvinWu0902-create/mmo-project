import { rise, Rng, type House } from '@hengmu/core';
import { Mason, mix, type V } from './masonry.ts';

/** 依照一棟房子的設計，把它蓋出來。每一區有自己的建材與工法，每棟的配色、窗型與細節都由種子決定。 */
type Wall = 'plaster' | 'stone' | 'brick' | 'planks' | 'boards' | 'logs' | 'cob' | 'ashlar';
type Win = 'square' | 'wide' | 'arch' | 'round' | 'tall' | 'slit';
const WOOD = ['#4a322c', '#5d4033', '#6f4c36', '#3c2f33', '#7a5a40', '#54463f'];
const BOOK: Record<House['style'], { base: Wall[]; up: Wall[]; paint: string[]; stone: string[]; roof: string[]; trim: string[]; accent: string[]; wins: Win[] }> = {
  gate: { base: ['stone', 'stone', 'brick', 'plaster'], up: ['plaster', 'plaster', 'plaster', 'boards'], paint: ['#ead9b4', '#dfae72', '#d98f6e', '#c9c08c', '#e6c8a8', '#a9b79a', '#cfa0a0', '#f0e6cc', '#c98a52'], stone: ['#9a8a78', '#8d8580', '#a8957a'], roof: ['#b9523a', '#a8452f', '#8a4a3a', '#c9703c', '#6a4a4a'], trim: WOOD, accent: ['#2f7f7a', '#8a2f3a', '#3f5a86', '#c98a2e', '#5b7a3c'], wins: ['square', 'wide', 'square', 'arch'] },
  craft: { base: ['brick', 'stone', 'brick'], up: ['brick', 'planks', 'planks'], paint: ['#8a5a48', '#6e4a42', '#7a6a62', '#9a6a4c', '#5a5258', '#a87850'], stone: ['#6e6468', '#7c7270', '#5c565e'], roof: ['#4a4650', '#5d4a48', '#6a5040', '#3f4650', '#7a4a38'], trim: ['#332a2e', '#40342f', '#54423a'], accent: ['#c9662e', '#d8a03a', '#7f8f96', '#a8452f'], wins: ['wide', 'slit', 'wide', 'square'] },
  river: { base: ['boards', 'stone', 'boards'], up: ['boards', 'boards', 'planks'], paint: ['#4f8f96', '#3f6f8a', '#d9785c', '#e9dfc8', '#e0b04c', '#7fa88a', '#b94f4a', '#8fb4bc', '#d8a08c', '#5a6a8a'], stone: ['#7c8280', '#8f8a80'], roof: ['#3f5660', '#54606a', '#6a4a42', '#2f6a6a', '#7a6a5a'], trim: ['#f0e8d4', '#e9dfc8', '#3c3a40', '#f4ecd8'], accent: ['#f0e8d4', '#d9584a', '#2f5f76', '#e0b04c'], wins: ['tall', 'round', 'square', 'tall'] },
  lamp: { base: ['ashlar', 'ashlar'], up: ['ashlar', 'cob'], paint: ['#f2ead8', '#ece0c8', '#e9e4da', '#f0dcc0', '#dfe2d8'], stone: ['#d8ccb4', '#e0d6c0', '#cfc6b8'], roof: ['#3f7f9a', '#4a6fa0', '#2f8a86', '#5b6aa8', '#c9a24c'], trim: ['#b9a67e', '#a8987c', '#8a7a66'], accent: ['#d8a83e', '#3f7f9a', '#8a5a86'], wins: ['arch', 'arch', 'tall', 'round'] },
  wheat: { base: ['cob', 'cob', 'stone'], up: ['cob', 'plaster'], paint: ['#f0e2bc', '#e9c98a', '#e8b890', '#f4ecd4', '#d8b47a', '#e0a87c', '#cfd0a0'], stone: ['#b09a78', '#a38f70'], roof: ['#c9a04a', '#b88f44', '#a8823c', '#d8b25c', '#9a7a42'], trim: ['#7a5a40', '#8a6a48', '#6a4a34'], accent: ['#4f7f5a', '#3f7a8a', '#b94a3a', '#8a5a9a', '#d88a2e'], wins: ['square', 'round', 'square', 'wide'] },
  root: { base: ['logs', 'stone', 'logs'], up: ['logs', 'planks', 'plaster'], paint: ['#7a5a48', '#8a6a50', '#a38a68', '#6a5048', '#93785a', '#b09a78'], stone: ['#6a6a5e', '#74705e'], roof: ['#5f7044', '#6f7a48', '#4f6048', '#7a7048', '#586a5a'], trim: ['#4a3830', '#5a4438', '#3c302c'], accent: ['#d8973a', '#8a4a6a', '#5a8a7a', '#b9603a'], wins: ['round', 'round', 'square', 'arch'] },
  tower: { base: ['stone', 'brick', 'plaster'], up: ['plaster', 'planks', 'brick', 'boards'], paint: ['#c9a884', '#b98a6a', '#a8a090', '#d8b88a', '#9a7a78', '#8f9a96', '#c97a5a', '#dcc8a0'], stone: ['#857c7c', '#94897a'], roof: ['#7a5a5a', '#8a5a48', '#5a5a68', '#a86a48', '#6a6a58'], trim: ['#4a3a38', '#5f4a40', '#3a3438'], accent: ['#b94a4a', '#3f7a76', '#d8a03a', '#6a5a9a', '#4a6a9a'], wins: ['square', 'slit', 'square', 'wide'] },
};
const FLOWERS = ['#e0623a', '#f0c04a', '#d87aa0', '#f4ead8', '#9a7ac8', '#e84f5a'], LEAF = ['#5f7a3a', '#7a8f42', '#4f6a3c'];
interface Hole { x0: number; x1: number; y0: number; y1: number }

/** mid：走近前的中級，瓦片較大、石塊較少，其他全部相同。 */
export function raise(h: House, fine: boolean, mid = false): Mason {
  const r = new Rng(h.seed), m = new Mason(new Rng(h.seed + 7), fine), B = BOOK[h.style];
  m.lean = h.lean;
  const paint = r.pick(B.paint), paint2 = r.next() < 0.45 ? r.pick(B.paint) : paint, stone = r.pick(B.stone), roofC = mix(r.pick(B.roof), r.pick(B.roof), 0.3), trim = r.pick(B.trim), accent = r.pick(B.accent), dark = mix(trim, '#1c1418', 0.4);
  const baseW = h.shop && h.style !== 'craft' ? 'plaster' : r.pick(B.base), upW = r.pick(B.up), mainWin = r.pick(B.wins), otherWin = r.pick(B.wins), brace = r.int(0, 4), shutter = r.next() < (h.style === 'craft' ? 0.1 : 0.5), H = h.floors.reduce((a, b) => a + b, 0);
  const g = h.wing, bw = h.w - (g?.w ?? 0), bx = g ? (-g.s * g.w) / 2 : 0, top = rise(h), flowers = h.style === 'craft' ? 0.05 : h.style === 'wheat' || h.style === 'gate' ? 0.5 : 0.25;
  const grime = h.style === 'craft' ? 0.18 : h.style === 'tower' ? 0.1 : 0.03;

  // ---- 零件 ----
  const hit = (q: Hole[], x0: number, x1: number, y0: number, y1: number) => q.some((o) => x1 > o.x0 && x0 < o.x1 && y1 > o.y0 && y0 < o.y1);
  /** 一面牆。座標：x 橫、y 由牆腳往上、z 朝外。 */
  const wall = (...a: Parameters<typeof wall0>): void => m.fork(() => wall0(...a));
  const wall0 = (w: number, hh: number, kind: Wall, color: string, holes: Hole[], front: boolean, gable = 0): void => {
    const c = kind === 'stone' ? stone : kind === 'logs' ? mix(color, trim, 0.25) : color, lo = mix(c, '#3a2a2c', grime + 0.1);
    const pts: V[] = gable ? [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, hh, 0], [0, hh + gable, 0], [-w / 2, hh, 0]] : [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, hh, 0], [-w / 2, hh, 0]];
    const big = holes.find((o) => o.y0 < 0);
    if (!big) m.face(pts, c);
    if (!fine) {
      if (kind === 'plaster' && front) { for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) m.strip(x, 0, x, hh, 0.15, 0.03, trim); m.strip(-w / 2, 0.08, w / 2, 0.08, 0.16, 0.03, trim); m.strip(-w / 2, hh - 0.08, w / 2, hh - 0.08, 0.16, 0.03, trim); }
      return;
    }
    const wide = (y: number) => (y <= hh ? w : w * Math.max(0, 1 - (y - hh) / (gable || 1))), R = m.r, tall = hh + gable;
    if (kind === 'stone' || kind === 'brick' || kind === 'ashlar') {
      const rh = kind === 'stone' ? 0.3 : kind === 'brick' ? 0.13 : 0.42, keep = (kind === 'stone' ? 0.62 : kind === 'brick' ? (front ? 0.3 : 0.12) : 0.16) * (mid ? 0.4 : 1);
      for (let y = 0.04; y + rh < tall; y += rh) { const W = wide(y + rh); for (let x = -W / 2 + 0.02 + R.range(0, 0.15); x < W / 2 - 0.2;) { const l = kind === 'stone' ? R.range(0.3, 0.72) : kind === 'brick' ? 0.27 : R.range(0.6, 1), e = Math.min(x + l, W / 2); if (R.next() < keep && !hit(holes, x, e, y, y + rh)) m.box((x + e) / 2, y + rh / 2, 0.016, e - x - 0.025, rh - 0.025, 0.05, mix(c, R.pick(['#6a5a66', '#e0c8a0', '#7a8078', '#8a4f3a']), R.range(0.05, 0.3)), 0.04, 'flrt'); x = e; } }
    } else if (kind === 'planks') {
      for (let x = -w / 2; x < w / 2 - 0.05;) { const l = R.range(0.16, 0.3), e = Math.min(x + l, w / 2), y1 = gable ? hh + gable * (1 - Math.abs((x + e) / 2) / (w / 2)) : hh, cut = holes.filter((o) => e > o.x0 && x < o.x1).sort((a, b) => a.y0 - b.y0); let y = 0; for (const o of [...cut, { y0: y1, y1: y1 }]) { if (o.y0 - y > 0.1) m.box((x + e) / 2, (y + o.y0) / 2, 0.01, e - x - 0.02, o.y0 - y, 0.03 + R.range(0, 0.02), c, 0.12, 'flr'); y = Math.max(y, o.y1); } x = e; }
    } else if (kind === 'boards' || kind === 'logs') {
      const rh = kind === 'logs' ? 0.27 : 0.2;
      for (let y = 0; y < tall - 0.06; y += rh) {
        const W = wide(y + rh / 2) + (kind === 'logs' && y < hh ? 0.3 : 0); let x = -W / 2;
        const cut = holes.filter((o) => y + rh > o.y0 + 0.04 && y < o.y1 - 0.04).sort((a, b) => a.x0 - b.x0);
        for (const o of [...cut, { x0: W / 2, x1: W / 2 }]) {
          const e = o.x0;
          if (e - x > 0.08) {
            if (kind === 'boards') { const q = mix(c, R.next() < 0.5 ? '#ffffff' : '#201820', R.range(0, 0.09)); m.face([[x, y, 0.045], [e, y, 0.045], [e, y + rh, 0.008], [x, y + rh, 0.008]], q); m.face([[x, y, 0], [e, y, 0], [e, y, 0.045], [x, y, 0.045]], lo); }
            else { const q = mix(c, R.next() < 0.5 ? '#d8b088' : '#201820', R.range(0, 0.22)), d = 0.1; for (let k = 0; k < 3; k++) { const a = (k / 3 - 0.0) * Math.PI - Math.PI / 2, b = ((k + 1) / 3) * Math.PI - Math.PI / 2; m.face([[x, y + rh / 2 + Math.sin(a) * rh / 2, Math.cos(a) * d], [e, y + rh / 2 + Math.sin(a) * rh / 2, Math.cos(a) * d], [e, y + rh / 2 + Math.sin(b) * rh / 2, Math.cos(b) * d], [x, y + rh / 2 + Math.sin(b) * rh / 2, Math.cos(b) * d]], k === 0 ? mix(q, '#201820', 0.3) : q); } for (const [u, s] of [[x, -1], [e, 1]] as const) m.face((s > 0 ? [[u, y, 0], [u, y + rh / 2, d], [u, y + rh, 0]] : [[u, y + rh, 0], [u, y + rh / 2, d], [u, y, 0]]).map((v) => v as V), '#c9a878'); }
          }
          x = Math.max(x, o.x1);
        }
      }
    } else if (kind === 'plaster') {
      const xs = [-w / 2 + 0.08]; for (const o of holes) for (const x of [o.x0 - 0.08, o.x1 + 0.08]) if (Math.abs(x) < w / 2 - 0.3) xs.push(x); xs.push(w / 2 - 0.08); xs.sort((a, b) => a - b);
      const posts = xs.filter((x, i) => i === 0 || x - xs[i - 1]! > 0.18);
      m.strip(-w / 2, 0.08, w / 2, 0.08, 0.17, 0.05, trim); m.strip(-w / 2, hh - 0.08, w / 2, hh - 0.08, 0.17, 0.05, trim);
      for (const x of posts) { const o = holes.find((q) => q.y0 < 0.1 && x > q.x0 && x < q.x1); if (!o) m.strip(x, 0.14, x, hh - 0.14, 0.14, 0.06, trim); }
      for (let i = 0; i + 1 < posts.length; i++) {
        const a = posts[i]! + 0.07, b = posts[i + 1]! - 0.07, L = b - a; if (L < 0.3) continue;
        const o = holes.find((q) => q.x0 < (a + b) / 2 && q.x1 > (a + b) / 2), y0 = 0.16, y1 = hh - 0.16;
        if (o) { if (o.y0 > 0.5) { if (brace === 1) { m.strip(a, y0, b, o.y0 - 0.06, 0.09, 0.045, trim); m.strip(a, o.y0 - 0.06, b, y0, 0.09, 0.045, trim); } else if (brace === 2) m.strip((a + b) / 2, y0, (a + b) / 2, o.y0 - 0.06, 0.1, 0.045, trim); } continue; }
        if (brace === 0) m.strip(a, y0, b, y1, 0.12, 0.05, trim); else if (brace === 1) { m.strip(a, y0, b, (y0 + y1) / 2, 0.11, 0.05, trim); m.strip(a, y1, b, (y0 + y1) / 2, 0.11, 0.05, trim); } else if (brace === 2) { m.strip(a, (y0 + y1) / 2, b, (y0 + y1) / 2, 0.12, 0.05, trim); } else if (brace === 3) { m.strip(a, y0, (a + b) / 2, y1, 0.11, 0.05, trim); m.strip(b, y0, (a + b) / 2, y1, 0.11, 0.05, trim); }
      }
      if (gable > 0.7) { m.strip(0, hh, 0, hh + gable - 0.15, 0.13, 0.05, trim); if (gable > 1.3) m.strip(-w * 0.24, hh + gable * 0.45, w * 0.24, hh + gable * 0.45, 0.12, 0.05, trim); }
    }
    if (kind === 'plaster' || kind === 'cob') for (let k = 0; k < (front ? 3 : 1); k++) { // 剝落的灰泥與補丁
      const x = R.range(-w / 2 + 0.5, w / 2 - 0.5), y = R.range(0.2, hh - 0.5); if (hit(holes, x - 0.4, x + 0.4, y - 0.3, y + 0.3) || R.next() < 0.45) continue;
      const n = 7, s = R.range(0.14, 0.34); m.face(Array.from({ length: n }, (_, i): V => { const a = (i / n) * 6.283, q = s * R.range(0.65, 1.15); return [x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q, 0.008]; }), R.next() < 0.5 ? mix(c, stone, 0.6) : mix(c, '#fff6e0', 0.35)); }
    if (kind === 'ashlar') { m.strip(-w / 2 - 0.05, hh - 0.1, w / 2 + 0.05, hh - 0.1, 0.16, 0.13, mix(c, '#ffffff', 0.25)); m.strip(-w / 2, 0.1, w / 2, 0.1, 0.2, 0.07, mix(c, trim, 0.25)); if (front) for (const s of [-1, 1]) m.box(s * (w / 2 - 0.14), hh / 2, 0.05, 0.26, hh - 0.2, 0.1, mix(c, '#ffffff', 0.18), 0, 'flr'); }
  };
  const size = (k: Win): [number, number] => ({ square: [0.82, 0.98], wide: [1.3, 0.8], arch: [0.76, 1.25], round: [0.82, 0.82], tall: [0.62, 1.4], slit: [0.44, 0.8] })[k] as [number, number];
  /** 窗戶，中心在原點。 */
  const window = (k: Win, w: number, hh: number, deco: number, clear = false): void => {
    const f = h.style === 'river' || h.style === 'lamp' ? mix(trim, '#ffffff', 0.15) : trim, t = clear ? 'clear' as const : 'glass' as const, n = fine ? 12 : 7;
    const ring = k === 'round' ? Array.from({ length: n }, (_, i): V => [Math.cos((i / n) * 6.283) * w / 2, Math.sin((i / n) * 6.283) * hh / 2, 0]) : k === 'arch' ? [[-w / 2, -hh / 2, 0], [w / 2, -hh / 2, 0], ...Array.from({ length: fine ? 7 : 4 }, (_, i, ) => { const a = (i / (fine ? 6 : 3)) * Math.PI; return [Math.cos(a) * w / 2, hh / 2 - w / 2 + Math.sin(a) * w / 2, 0] as V; })] as V[] : [[-w / 2, -hh / 2, 0], [w / 2, -hh / 2, 0], [w / 2, hh / 2, 0], [-w / 2, hh / 2, 0]] as V[];
    m.face(ring.map(([x, y]) => [x, y, 0.035]), `#${Math.floor(m.r.range(40, 255)).toString(16).padStart(2, '0')}ff00`, 0, t);
    if (!fine) { m.box(0, -hh / 2 - 0.05, 0.05, w + 0.16, 0.1, 0.08, f, 0, 'ft'); if (shutter && k === 'square') for (const s of [-1, 1]) m.box(s * (w / 2 + 0.2), 0, 0.04, 0.34, hh, 0.04, accent, 0, 'f'); return; }
    for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!, q = (v: V, s: number, z: number): V => [v[0] * s, v[1] * s, z], o = 1 + 0.16 / Math.min(w, hh); m.face([q(a, o, 0.09), q(b, o, 0.09), q(b, 0.96, 0.09), q(a, 0.96, 0.09)], f); m.face([q(a, o, 0), q(b, o, 0), q(b, o, 0.09), q(a, o, 0.09)], mix(f, '#201820', 0.25)); m.face([q(a, 0.96, 0.09), q(b, 0.96, 0.09), q(b, 0.96, 0.03), q(a, 0.96, 0.03)], mix(f, '#201820', 0.35)); }
    const bar = (x: number, y: number, a: number, b: number) => m.box(x, y, 0.055, a, b, 0.035, f, 0, 'flrtd');
    if (k === 'wide') { for (const s of [-1, 1]) bar((s * w) / 6, 0, 0.045, hh); } else if (k !== 'slit') { bar(0, 0, 0.045, hh); }
    if (k === 'tall') { bar(0, hh / 6, w, 0.04); bar(0, -hh / 6, w, 0.04); } else if (k !== 'slit') bar(0, k === 'arch' ? hh * 0.12 : 0, w, 0.04);
    m.box(0, -hh / 2 - 0.1, 0.1, w + 0.26, 0.07, 0.2, f, 0.05);
    if (k === 'square' || k === 'tall') { if (deco < 0.5 && h.style !== 'river') m.box(0, hh / 2 + 0.11, 0.07, w + 0.24, 0.08, 0.15, f, 0.05); else if (h.style === 'river') m.face([[-w / 2 - 0.12, hh / 2 + 0.08, 0.1], [w / 2 + 0.12, hh / 2 + 0.08, 0.1], [0, hh / 2 + 0.34, 0.06]], f); }
    if (shutter && (k === 'square' || k === 'tall')) for (const s of [-1, 1]) { const a = m.r.next() < 0.25 ? 0.9 : 0.12, sw = w * 0.48; m.at(s * (w / 2 + 0.08), 0, 0.06, () => { m.box((s * sw) / 2, 0, 0, sw, hh, 0.035, accent, 0.03, 'fblrtd'); for (const y of [-0.3, 0.3]) m.box((s * sw) / 2, y * hh, 0.025, sw * 0.9, 0.06, 0.02, mix(accent, '#201820', 0.3), 0, 'ft'); }, -s * a); }
    if (deco > 1 - flowers) { m.box(0, -hh / 2 - 0.16, 0.2, w + 0.1, 0.17, 0.2, mix(trim, '#a8703c', 0.3), 0.04); const c = m.r.pick(FLOWERS), c2 = m.r.pick(FLOWERS); for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * w * 0.95, y = -hh / 2 - 0.02 + m.r.range(-0.03, 0.06), s = m.r.range(0.05, 0.085); m.at(x, y, 0.2 + m.r.range(-0.05, 0.08), () => m.lathe([[0.001, -s], [s, 0], [0.001, s]], i % 3 ? (i % 2 ? c : c2) : LEAF[i % 3]!, 5)); } for (let i = 0; i < 4; i++) { const x = m.r.range(-0.5, 0.5) * w; m.face([[x - 0.05, -hh / 2 - 0.1, 0.31], [x + 0.05, -hh / 2 - 0.1, 0.31], [x + m.r.range(-0.04, 0.04), -hh / 2 - m.r.range(0.3, 0.55), 0.33]], LEAF[i % 3]!, 0.1, 'toon', [0, 0, 0.5]); } }
  };
  const door = (kind: number, w: number, hh: number): void => {
    const c = mix(accent, trim, kind === 1 ? 0.7 : 0.25), round = h.style === 'root' && !h.shop, arch = h.style === 'lamp' || h.style === 'wheat';
    const n = fine ? 9 : 4, pts: V[] = round ? Array.from({ length: n + 3 }, (_, i): V => { const a = -0.62 + (i / (n + 2)) * (Math.PI + 1.24); return [Math.cos(a) * w * 0.62, hh * 0.52 + Math.sin(a) * hh * 0.52, 0]; }) : arch ? [[-w / 2, 0, 0], [w / 2, 0, 0], ...Array.from({ length: n }, (_, i): V => { const a = (i / (n - 1)) * Math.PI; return [Math.cos(a) * w / 2, hh - w * 0.3 + Math.sin(a) * w * 0.4, 0]; })] : [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, hh, 0], [-w / 2, hh, 0]];
    m.face(pts.map(([x, y]) => [x, y, 0.05]), c);
    if (!fine) return;
    const cx = 0, cy = hh * 0.5; for (let i = 0; i < pts.length; i++) { const a = pts[i]!, b = pts[(i + 1) % pts.length]!; if (a[1] < 0.02 && b[1] < 0.02) continue; const q = (v: V, s: number): V => [cx + (v[0] - cx) * (1 + s / (w / 2)), v[1] < 0.02 ? 0 : cy + (v[1] - cy) * (1 + s / (hh / 2)), 0.13]; m.face([q(a, 0.14), q(b, 0.14), q(b, 0), q(a, 0)], h.style === 'lamp' ? mix(stone, '#ffffff', 0.2) : trim); m.face([[q(a, 0.14)[0], q(a, 0.14)[1], 0], [q(b, 0.14)[0], q(b, 0.14)[1], 0], q(b, 0.14), q(a, 0.14)], dark); m.face([q(a, 0), q(b, 0), [q(b, 0)[0], q(b, 0)[1], 0.05], [q(a, 0)[0], q(a, 0)[1], 0.05]], dark); }
    for (let i = 1; i < 5; i++) m.box((i / 5 - 0.5) * w, hh * 0.47, 0.055, 0.014, hh * 0.9, 0.012, dark, 0, 'f');
    if (kind % 2 === 0) for (const y of [0.24, 0.74]) m.box(-0.02, hh * y, 0.065, w * 0.86, 0.06, 0.03, '#3c3a42', 0, 'ftd'); else { m.box(0, hh * 0.72, 0.06, w * 0.5, hh * 0.24, 0.02, dark, 0, 'f'); m.face([[-w * 0.2, hh * 0.63, 0.075], [w * 0.2, hh * 0.63, 0.075], [w * 0.2, hh * 0.81, 0.075], [-w * 0.2, hh * 0.81, 0.075]], '#e0ff00', 0, 'glass'); }
    m.at(w * 0.33, hh * 0.46, 0.1, () => m.lathe([[0.001, -0.04], [0.04, 0], [0.001, 0.04]], '#d8a84a', 6));
  };
  const steps = (w: number, y: number): void => { const n = Math.max(1, Math.round(y / 0.17)); for (let i = 0; i < n; i++) m.box(0, (y * (i + 0.5)) / n, 0.2 + (n - i - 1) * 0.22, w + (n - i) * 0.1, y / n, 0.5, stone, 0.06); };

  // ---- 屋頂 ----
  /** 在四個角之間鋪瓦；a、b 為簷口，c、d 為屋脊。 */
  const slope = (...a: Parameters<typeof slope0>): void => m.fork(() => slope0(...a));
  const slope0 = (a: V, b: V, c: V, d: V, color: string, kind: 'tile' | 'thatch' | 'slate' | 'plank'): void => {
    const sag = h.style === 'root' ? 0.22 : h.style === 'gate' || h.style === 'tower' ? 0.07 : 0, P = (u: number, t: number, up: number): V => { const q = (i: 0 | 1 | 2) => (a[i] + (b[i] - a[i]) * u) * (1 - t) + (d[i] + (c[i] - d[i]) * u) * t; return [q(0) + nn[0] * up, q(1) + nn[1] * up - sag * Math.sin(Math.PI * u) * (0.3 + 0.7 * t), q(2) + nn[2] * up]; };
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] + c[0] - a[0] - b[0], d[1] + c[1] - a[1] - b[1], d[2] + c[2] - a[2] - b[2]], cr: V = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!], ln = Math.hypot(...cr) || 1, nn: V = [cr[0] / ln, cr[1] / ln, cr[2] / ln];
    const L = Math.hypot(...(e1 as V)), S = Math.hypot(...(e2 as V)) / 2, R = m.r;
    if (!fine) { const k = kind === 'thatch' ? 0.2 : 0.06; for (let i = 0; i < 2; i++) m.face([P(i / 2, 0, k), P((i + 1) / 2, 0, k), P((i + 1) / 2, 1, k), P(i / 2, 1, k)], color, 0.04); m.face([P(0, 0, 0), P(1, 0, 0), P(1, 0, k), P(0, 0, k)], mix(color, '#201820', 0.35)); return; }
    m.face([P(0, 0, 0), P(0.5, 0, 0), P(0.5, 1, 0), P(0, 1, 0)], mix(color, '#201820', 0.45)); m.face([P(0.5, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0.5, 1, 0)], mix(color, '#201820', 0.45));
    m.face([P(0, 1, -0.03), P(1, 1, -0.03), P(1, 0, -0.03), P(0, 0, -0.03)], mix(trim, '#201820', 0.3));
    if (kind === 'thatch') {
      const rows = Math.max(3, Math.round(S / 0.55)), cols = Math.max(6, Math.round(L / (mid ? 0.6 : 0.3)));
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const u0 = i / cols, u1 = (i + 1) / cols, t0 = Math.max(-0.03, j / rows - R.range(0, 0.06)), t1 = Math.min(1, (j + 1) / rows + 0.03), q = mix(color, R.pick(['#f0d890', '#6a4a2c', '#a8823c']), R.range(0, 0.24)), up = 0.27 - j * 0.012; m.face([P(u0, t0, up), P(u1, t0, up), P(u1, t1, up - 0.1), P(u0, t1, up - 0.1)], q); m.face([P(u0, t0 + 0.012, j ? 0.1 : 0), P(u1, t0 + 0.012, j ? 0.1 : 0), P(u1, t0, up), P(u0, t0, up)], mix(q, '#4a3220', 0.45)); }
      for (const u of [0, 1]) m.face((u ? [P(1, 0, 0), P(1, 1, 0), P(1, 1, 0.2), P(1, 0, 0.27)] : [P(0, 0, 0.27), P(0, 1, 0.2), P(0, 1, 0), P(0, 0, 0)]) as V[], mix(color, '#4a3220', 0.3));
      return;
    }
    if (kind === 'plank') { const n = Math.round(L / 0.3); for (let i = 0; i < n; i++) m.face([P(i / n + 0.004, -0.02, 0.05 + (i % 2) * 0.03), P((i + 1) / n - 0.004, -0.02, 0.05 + (i % 2) * 0.03), P((i + 1) / n - 0.004, 1, 0.05 + (i % 2) * 0.03), P(i / n + 0.004, 1, 0.05 + (i % 2) * 0.03)], mix(color, R.pick(['#a8703c', '#8a8a92', '#2a2228']), R.range(0, 0.3))); return; }
    const rh = kind === 'slate' ? 0.36 : 0.42, tw = (kind === 'slate' ? 0.36 : 0.32) * (mid ? 2.2 : 1), rows = Math.max(3, Math.round(S / rh)), cols = Math.max(5, Math.round(L / tw)), moss = h.roof === 'moss', hue = [mix(color, '#f0c890', 0.22), mix(color, '#201820', 0.16), color, mix(color, h.style === 'lamp' ? '#c0e0e8' : '#a8603c', 0.25)];
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
      const o = j % 2 ? 0.5 : 0, u0 = Math.max(0, (i + o) / cols), u1 = Math.min(1, (i + 1 + o) / cols); if (u1 - u0 < 0.004 || R.next() < 0.006) continue;
      const t0 = j / rows - 0.02 - R.range(0, 0.012), t1 = Math.min(1, (j + 1) / rows + 0.01), q = mix(R.pick(hue), '#7a8f4a', moss ? R.range(0.1, 0.5) : 0), up = 0.075 + R.range(0, 0.02); m.face([P(u0, t0, up), P(u1, t0, up), P(u1, t1, up - 0.045), P(u0, t1, up - 0.045)], q); if (!mid) m.face([P(u0 + 0.002, t0, 0.01), P(u1 - 0.002, t0, 0.01), P(u1, t0, up), P(u0, t0, up)], mix(q, '#201820', 0.4));
    }
    if (moss) for (let i = 0; i < 16; i++) { const u = R.next(), t = R.next() * 0.9, p = P(u, t, 0.07), s = R.range(0.1, 0.26); m.at(...p, () => m.lathe([[s, 0], [s * 0.7, s * 0.3], [0.001, s * 0.4]], R.pick(['#7f9a4a', '#5f7a3a', '#9aa850']), 6)); if (i < 7) m.face([[p[0] - 0.03, p[1], p[2]], [p[0] + 0.03, p[1], p[2]], [p[0], p[1] + R.range(0.2, 0.45), p[2]]], '#8fa850', 0, 'toon', [0, 0, 0.6]); }
  };
  const cap = (a: V, b: V, color: string, w = 0.16): void => { if (!fine) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / 0.4)), sag = h.style === 'root' ? 0.22 : h.style === 'gate' || h.style === 'tower' ? 0.07 : 0; const pt = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.03 - sag * Math.sin(Math.PI * t) * (a[1] === b[1] ? 1 : 0.4), a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < n; i++) m.tube([pt(i / n), pt((i + 1.08) / n)], [w * 0.62, w * 0.52], mix(color, '#201820', 0.12), 6); };
  const roof = (kind: House['roof'], w: number, d: number, along: boolean, rh: number, color: string, wk: Wall, wc: string): void => {
    // along：屋脊沿 X
    const tile = kind === 'thatch' ? 'thatch' as const : kind === 'shed' && h.style === 'craft' ? 'plank' as const : h.style === 'lamp' || h.style === 'river' ? 'slate' as const : 'tile' as const, oh = kind === 'thatch' ? 0.5 : 0.34, og = kind === 'thatch' ? 0.34 : 0.26;
    if (kind === 'flat') {
      const c = mix(wc, '#ffffff', 0.1); m.box(0, 0.05, 0, w + 0.2, 0.12, d + 0.2, trim, 0, 'fblrtd'); m.face([[-w / 2, 0.14, d / 2], [w / 2, 0.14, d / 2], [w / 2, 0.14, -d / 2], [-w / 2, 0.14, -d / 2]], mix(stone, '#c9a070', 0.4));
      for (const [x, z, a, b] of [[0, d / 2, w, 0.18], [0, -d / 2, w, 0.18], [w / 2, 0, 0.18, d], [-w / 2, 0, 0.18, d]] as const) { m.box(x, 0.38, z, a + 0.1, 0.6, b, c, 0, 'fblrt'); if (fine) m.box(x, 0.72, z, a + 0.22, 0.1, b + 0.12, mix(c, trim, 0.3), 0.03, 'fblrtd'); }
      if (!fine) return;
      const R = m.r; for (let i = 0; i < 4; i++) { const x = R.range(-0.38, 0.38) * w, z = R.range(-0.38, 0.38) * d; if (R.next() < 0.6) m.at(x, 0.14, z, () => { m.lathe([[0.16, 0], [0.22, 0.32], [0.001, 0.32]], '#b9603a', 8); for (let k = 0; k < 7; k++) { const a = k * 0.9; m.face([[Math.cos(a) * 0.05, 0.3, Math.sin(a) * 0.05], [Math.cos(a + 0.5) * 0.08, 0.3, Math.sin(a + 0.5) * 0.08], [Math.cos(a) * 0.4, R.range(0.6, 1.1), Math.sin(a) * 0.4]], R.pick(LEAF), 0.1, 'toon', [0, 0, 0.4]); } }); else m.box(x, 0.4, z, 0.5, 0.5, 0.5, R.pick(WOOD), 0.05, 'fblrt'); }
      if (R.next() < 0.6) { const x = w * 0.42, c0 = R.pick(['#e9dfc8', accent, '#d98a6a']); for (const s of [-1, 1]) m.box(s * x, 1.05, 0, 0.07, 1.9, 0.07, trim, 0, 'fblrt'); for (let i = 0; i < 5; i++) { const u = (i / 5 - 0.4) * w * 0.8, l = R.range(0.4, 0.8); m.face([[u, 1.86 - l, 0], [u + w * 0.13, 1.86 - l, 0], [u + w * 0.13, 1.86, 0], [u, 1.86, 0]], i % 2 ? c0 : '#f0e6d0', 0.05, 'toon', [0.5, 0.5, 0, 0]); m.face([[u, 1.86, 0], [u + w * 0.13, 1.86, 0], [u + w * 0.13, 1.86 - l, 0], [u, 1.86 - l, 0]], i % 2 ? c0 : '#f0e6d0', 0.05, 'toon', [0, 0, 0.5, 0.5]); } }
      return;
    }
    if (kind === 'dome') {
      const c = mix(wc, '#ffffff', 0.1), R0 = Math.min(w, d) / 2 - 0.1; roof('flat', w, d, along, 0.7, color, wk, wc);
      m.at(0, 0.5, 0, () => { m.lathe([[R0, -0.3], [R0, 0.35]], c, fine ? 20 : 9); const n = fine ? 8 : 4; m.lathe(Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = (i / n) * Math.PI * 0.5; return [Math.cos(a) * R0 * 1.04 + 0.0005, 0.35 + Math.sin(a) * R0 * 1.02]; }), (i, j) => (j % 4 === 0 ? mix(color, '#f0d890', 0.5) : mix(color, '#ffffff', i * 0.03)), fine ? 20 : 9); m.at(0, 0.35 + R0, 0, () => { m.lathe([[0.16, 0], [0.1, 0.2], [0.05, 0.3], [0.001, 0.8]], '#d8a84a', 7); m.at(0, 0.4, 0, () => m.lathe([[0.001, -0.13], [0.13, 0], [0.001, 0.13]], '#ffc860', 8, 1, 1, 'glow')); }); });
      return;
    }
    if (kind === 'hip') {
      const a = w / 2 + oh, b = d / 2 + oh, k = -0.1, L = Math.min(a, b) * 0.86, rx = Math.max(0.05, a - L), rz = Math.max(0.05, b - L);
      slope([-a, k, b], [a, k, b], [rx, rh, rz], [-rx, rh, rz], color, tile); slope([a, k, -b], [-a, k, -b], [-rx, rh, -rz], [rx, rh, -rz], color, tile); slope([a, k, b], [a, k, -b], [rx, rh, -rz], [rx, rh, rz], color, tile); slope([-a, k, -b], [-a, k, b], [-rx, rh, rz], [-rx, rh, -rz], color, tile);
      m.face([[-rx, rh + 0.03, rz], [rx, rh + 0.03, rz], [rx, rh + 0.03, -rz], [-rx, rh + 0.03, -rz]], color);
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) cap([x * a, k, z * b], [x * rx, rh, z * rz], color, 0.14);
      return;
    }
    if (kind === 'shed') {
      const a = w / 2 + 0.24, z0 = d / 2 + 0.4, z1 = -d / 2 - 0.2, y = (z: number) => (rh * (d / 2 - z)) / d; slope([-a, y(z0), z0], [a, y(z0), z0], [a, y(z1), z1], [-a, y(z1), z1], color, tile);
      for (const s of [-1, 1]) m.face((s > 0 ? [[w / 2, 0, d / 2], [w / 2, 0, -d / 2], [w / 2, rh, -d / 2]] : [[-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [-w / 2, rh, -d / 2]]) as V[], wc); m.face([[w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [-w / 2, rh, -d / 2], [w / 2, rh, -d / 2]], wc);
      return;
    }
    const inner = (): void => {
      const W = along ? w : d, D = along ? d : w, a = W / 2 + og, e = D / 2 + oh, lo = (-rh * oh) / (D / 2);
      slope([-a, lo, e], [a, lo, e], [a, rh, 0], [-a, rh, 0], color, tile); slope([a, lo, -e], [-a, lo, -e], [-a, rh, 0], [a, rh, 0], color, tile);
      cap([-a, rh + (tile === 'thatch' ? 0.16 : 0.03), 0], [a, rh + (tile === 'thatch' ? 0.16 : 0.03), 0], color, tile === 'thatch' ? 0.34 : 0.17);
      for (const s of [-1, 1]) m.at((s * W) / 2, 0, 0, () => {
        const attic = rh > 1.5, ak = h.style === 'root' ? 'round' as Win : otherWin, [aw, ah] = size(ak), k = Math.min(1, (rh * 0.42) / ah, (D * 0.3) / aw), hole: Hole[] = attic ? [{ x0: -aw * k / 2 - 0.1, x1: aw * k / 2 + 0.1, y0: rh * 0.34 - ah * k / 2 - 0.1, y1: rh * 0.34 + ah * k / 2 + 0.1 }] : [];
        wall(D - 0.02, 0.001, wk, wc, hole, true, rh - 0.02); if (attic) m.at(0, rh * 0.34, 0.02, () => window(ak, aw * k, ah * k, 0.2));
        if (fine && tile !== 'thatch') for (const q of [-1, 1]) m.strip(q * (D / 2 + 0.3), lo + 0.02, 0, rh + 0.06, 0.2, 0.06, h.style === 'river' ? mix(trim, '#ffffff', 0.1) : dark, og - 0.04);
        if (fine && h.style === 'river' && rh > 2) { m.box(0, rh * 0.72, 0.45, 0.14, 0.14, 0.9, dark, 0, 'flrtd'); m.tube([[0, rh * 0.7, 0.8], [0, rh * 0.7 - 0.9, 0.8]], 0.018, '#c9a878', 4); m.at(0, rh * 0.7 - 1, 0.8, () => m.lathe([[0.001, -0.08], [0.08, 0], [0.001, 0.08]], '#4a4650', 6)); }
      }, (s * Math.PI) / 2);
    };
    if (along) inner(); else m.at(0, 0, 0, inner, Math.PI / 2);
  };
  const chimney = (x: number, y: number, z: number, hh: number): void => m.at(x, y, z, () => {
    const c = h.style === 'craft' || h.style === 'gate' ? mix(stone, '#8a4a38', 0.6) : h.style === 'lamp' ? mix(stone, '#ffffff', 0.2) : stone, k = m.r.int(0, 2), w = h.style === 'craft' ? m.r.range(0.7, 1) : m.r.range(0.42, 0.62);
    if (k === 2) m.lathe([[w * 0.62, 0], [w * 0.5, hh]], c, fine ? 9 : 5); else m.box(0, hh / 2, 0, w, hh, w * 0.9, c, 0, 'fblr');
    m.box(0, hh + 0.05, 0, w + 0.14, 0.12, w * 0.9 + 0.14, mix(c, '#201820', 0.25), 0, 'fblrtd');
    if (!fine) return;
    for (let i = 0; i < 16; i++) { const f = i % 4; m.at(0, 0, 0, () => m.box(m.r.range(-0.3, 0.3) * w, m.r.range(0.1, 0.95) * hh, w / 2 - (k === 2 ? 0.02 : 0), 0.2, 0.1, 0.04, mix(c, m.r.pick(['#e0b890', '#4a3a40']), 0.25), 0, 'flrt'), (f * Math.PI) / 2); }
    const n = m.r.int(1, 2); for (let i = 0; i < n; i++) m.at((i - (n - 1) / 2) * w * 0.5, hh + 0.1, 0, () => m.lathe([[0.1, 0], [0.085, 0.3], [0.12, 0.34], [0.001, 0.3]], '#b9603a', 7));
  });

  // ---- 組合：牆腳、各層、側翼、屋頂 ----
  /** 依寬度排窗。 */
  const layout = (w: number, hh: number, avoid: [number, number] | null, k: Win, seed: number): { x: number; y: number; w: number; h: number; k: Win; deco: number }[] => {
    const q = new Rng(h.seed + seed), [a, b0] = size(k), b = Math.min(b0, hh - 1.15), n = Math.max(1, Math.min(4, Math.floor((w - 0.5) / (a + (shutter ? 1.25 : 0.75))))), out = [] as { x: number; y: number; w: number; h: number; k: Win; deco: number }[];
    for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (w - 0.3) + q.range(-0.1, 0.1); if ((avoid && x + a / 2 > avoid[0] - 0.15 && x - a / 2 < avoid[1] + 0.15) || q.next() < (h.style === 'tower' || h.style === 'craft' ? 0.18 : 0.07)) continue; const odd = h.style === 'root' || h.style === 'tower' ? q.range(0.78, 1.1) : 1; out.push({ x, y: hh * 0.54 + (h.style === 'root' ? q.range(-0.12, 0.12) : 0), w: a * odd, h: b * odd, k, deco: q.next() }); }
    return out;
  };
  const dw = h.shop ? 1.16 : h.style === 'craft' && r.next() < 0.5 ? 1.7 : r.range(0.92, 1.12), dh = r.range(1.95, 2.15), dx = h.door, feet = 0.18, kind = r.int(0, 5);
  /** 店裡的地板、天花板與地毯。 */
  const parlour = (w: number, d: number): void => {
    const { recipe } = h.front!, [paper, ground, wood, rug] = recipe.tone, W = w - 0.36, D = d - 0.36, y = feet, R = m.r, q = (x0: number, z0: number, x1: number, z1: number, c: string, j = 0.07, up = 0) => m.face([[x0, y + up, z1], [x1, y + up, z1], [x1, y + up, z0], [x0, y + up, z0]], c, j);
    q(-w / 2 + 0.1, -d / 2 + 0.1, w / 2 - 0.1, d / 2, mix(ground, '#201820', 0.45), 0, -0.006);
    if (recipe.floor === 'plank') { const n = Math.round(D / 0.24); for (let i = 0; i < n; i++) { const z = -D / 2 + (i * D) / n, cut = R.range(-0.3, 0.3) * W; q(-W / 2, z + 0.006, cut, z + D / n - 0.006, ground, 0.12); q(cut + 0.01, z + 0.006, W / 2, z + D / n - 0.006, ground, 0.12); } }
    else if (recipe.floor === 'tile') { const n = Math.round(W / 0.46), k = Math.round(D / 0.46), two = mix(ground, paper, 0.6); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) q(-W / 2 + (i * W) / n + 0.008, -D / 2 + (j * D) / k + 0.008, -W / 2 + ((i + 1) * W) / n - 0.008, -D / 2 + ((j + 1) * D) / k - 0.008, (i + j) % 2 ? ground : two, 0.04); }
    else if (recipe.floor === 'stone') { const k = Math.round(D / 0.6); for (let j = 0; j < k; j++) for (let x = -W / 2; x < W / 2 - 0.05;) { const e = Math.min(W / 2, x + R.range(0.45, 0.95)); q(x + 0.012, -D / 2 + (j * D) / k + 0.012, e - 0.012, -D / 2 + ((j + 1) * D) / k - 0.012, ground, 0.1); x = e; } }
    else if (recipe.floor === 'herring') { const L = 0.56, b = 0.14; for (let i = -Math.ceil(W / b); i < W / b + 4; i++) for (let j = 0; j < D / (L * 0.7) + 2; j++) for (const s of [-1, 1]) { const x = -W / 2 + j * 0, cx = -W / 2 + i * b * 1.42 + (s > 0 ? L * 0.35 : 0) + x * 0, cz = -D / 2 + j * L * 0.71 * 2 * 0.5 + (s > 0 ? L * 0.35 : 0); if (Math.abs(cx) > W / 2 - 0.2 || Math.abs(cz) > D / 2 - 0.2) continue; m.at(cx, y + (s > 0 ? 0.0006 : 0), cz, () => m.face([[-L / 2, 0, b / 2 - 0.006], [L / 2, 0, b / 2 - 0.006], [L / 2, 0, -b / 2 + 0.006], [-L / 2, 0, -b / 2 + 0.006]], ground, 0.12), (s * Math.PI) / 4); } }
    else { q(-W / 2, -D / 2, W / 2, D / 2, ground, 0, -0.002); for (let i = 0; i < 150; i++) { const x = R.range(-0.49, 0.49) * W, z = R.range(-0.49, 0.49) * D, l = R.range(0.2, 0.5); m.at(x, y + R.range(0.001, 0.006), z, () => m.face([[-l / 2, 0, 0.012], [l / 2, 0, 0.012], [l / 2, 0, -0.012], [-l / 2, 0, -0.012]], mix(ground, R.pick(['#f0d890', '#8a7a40', '#c9b060']), 0.5), 0.1), R.range(0, 3.14)); } }
    if (rug) { const s = -Math.sign(h.door), cx = s * 0.1, cz = D * 0.16, round = h.seed % 2 === 0, sizes: [number, string][] = [[1, rug], [0.86, mix(rug, '#f6e6c0', 0.7)], [0.76, rug], [0.4, mix(rug, '#201820', 0.35)], [0.3, mix(rug, '#f6e6c0', 0.5)]]; sizes.forEach(([k, c], i) => { if (round) m.at(cx, y + 0.006 + i * 0.002, cz, () => m.lathe([[1.15 * k, 0], [0.001, 0]], c, 22)); else q(cx - 1.25 * k, cz - 0.85 * k, cx + 1.25 * k, cz + 0.85 * k, c, 0, 0.006 + i * 0.002); }); }
    m.box(0, 2.98, 0, w - 0.3, 0.06, d - 0.3, mix(paper, '#fff6e4', 0.35), 0, 'd');
    const n = 2 + (h.seed % 3); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * W; if (h.seed % 2) m.box(x, 2.86, 0, 0.16, 0.18, D, wood, 0.05, 'lrd'); else m.box(0, 2.86, ((i + 0.5) / n - 0.5) * D, W, 0.18, 0.16, wood, 0.05, 'fbd'); }
  };
  /** 側牆與背牆：在最大的空白處放一件事，讓它看起來有人住過。 */
  const dress = (w: number, hh: number, c: string, holes: Hole[], f: number, s: number): void => m.fork(() => {
    const R = new Rng(h.seed * 7 + f * 31 + s * 101), edge = [...holes].sort((a, b) => a.x0 - b.x0); let x0 = 0, x1 = 0, from = -w / 2 + 0.2;
    for (const o of [...edge, { x0: w / 2 - 0.2, x1: w / 2 }]) { if (o.x0 - from > x1 - x0) { x0 = from; x1 = o.x0; } from = Math.max(from, o.x1); }
    const W = x1 - x0, cx = (x0 + x1) / 2; if (W < 1.1 || R.next() < (f ? 0.45 : 0.1)) return;
    const k = f ? R.pick([0, 0, 1, 2]) : R.pick([0, 0, 1, 2, 3, 3, 4, 5, 6]), q = mix(c, accent, 0.6), pale = mix(c, '#fff2d8', 0.5), flat = (pts: [number, number][], col: string, z = 0.06) => m.face(pts.map(([x, y]): V => [x, y, z]), col);
    const disc = (x: number, y: number, a: number, b: number, col: string, z = 0.06, n = 14) => flat(Array.from({ length: n }, (_, i): [number, number] => [x + Math.cos((i / n) * 6.283) * a, y + Math.sin((i / n) * 6.283) * b]), col, z);
    if (k === 0) { // 褪色的壁畫，遠處也看得見
      const a = Math.min(W * 0.42, hh * 0.36, 1.25), y = hh * 0.52, kind = { gate: 0, craft: 3, river: 1, lamp: 4, wheat: 2, root: 0, tower: R.int(0, 4) }[h.style];
      if (kind === 1) { disc(cx, y + a * 0.2, a * 0.8, a * 0.42, q); flat([[cx + a * 0.6, y + a * 0.2], [cx + a * 1.1, y - a * 0.15], [cx + a * 1.1, y + a * 0.55]], q); disc(cx - a * 0.45, y + a * 0.28, a * 0.09, a * 0.09, pale, 0.066, 8); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) m.strip(cx + (i / 3 - 1) * a, y - a * (0.55 + j * 0.22) + (i % 2) * 0.1 * a, cx + ((i + 1) / 3 - 1) * a, y - a * (0.55 + j * 0.22) + ((i + 1) % 2) * 0.1 * a, 0.07, 0.06, pale); }
      else if (kind === 2) for (const t of [-0.45, 0, 0.45]) { m.strip(cx, y - a, cx + t * a, y + a * 0.5, 0.06, 0.06, q); for (let i = 0; i < 4; i++) for (const u of [-1, 1]) disc(cx + t * a * (0.7 + i * 0.13) + u * 0.1 * a, y + a * (0.1 + i * 0.22), a * 0.09, a * 0.14, mix(c, '#e0a83c', 0.75), 0.064, 7); }
      else if (kind === 3) { disc(cx, y, a * 0.72, a * 0.72, q); disc(cx, y, a * 0.45, a * 0.45, mix(c, '#201820', 0.2), 0.064); for (let i = 0; i < 8; i++) { const t = i * 0.785; flat([[-0.15, 0.68], [0.15, 0.68], [0.1, 0.95], [-0.1, 0.95]].map(([u, v]): [number, number] => [cx + (u! * Math.cos(t) - v! * Math.sin(t)) * a, y + (u! * Math.sin(t) + v! * Math.cos(t)) * a]), q); } }
      else if (kind === 4) { for (let i = 0; i < 8; i++) { const t = i * 0.785; disc(cx + Math.cos(t) * a * 0.55, y + Math.sin(t) * a * 0.55, a * 0.24, a * 0.24, i % 2 ? q : pale, 0.06, 9); } disc(cx, y, a * 0.3, a * 0.3, mix(c, '#e0a83c', 0.7), 0.066, 10); }
      else { m.strip(cx, y - a, cx, y + a * 0.2, 0.16 * a, 0.06, q); for (const [u, v, b] of [[-0.45, 0.25, 0.42], [0.45, 0.3, 0.42], [0, 0.65, 0.46]] as const) { m.strip(cx, y - a * 0.2, cx + u * a, y + v * a, 0.08, 0.06, q); disc(cx + u * a, y + v * a, b * a, b * a, mix(c, LEAF[u > 0 ? 1 : 0]!, 0.55), 0.064, 11); } }
      return;
    }
    if (k === 1) { // 封起來的舊窗
      const a = 0.42, b = Math.min(0.6, hh * 0.24), y = hh * 0.54; m.box(cx, y, 0.02, a * 2, b * 2, 0.04, mix(stone, '#8a5a48', 0.5), 0, 'flrt'); if (!fine) return;
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (R.next() < 0.7) m.box(cx + (i - 1 + (j % 2) * 0.3) * 0.25, y + (j / 5 - 0.4) * b * 2, 0.045, 0.22, b * 0.34, 0.03, mix(stone, '#a8603c', R.range(0.2, 0.8)), 0.05, 'flrt');
      for (const u of [-1, 1]) m.box(cx + u * (a + 0.05), y, 0.04, 0.11, b * 2 + 0.2, 0.08, trim, 0, 'flrtd'); m.box(cx, y + b + 0.06, 0.04, a * 2 + 0.3, 0.12, 0.1, trim, 0, 'flrtd'); m.box(cx, y - b - 0.05, 0.06, a * 2 + 0.24, 0.08, 0.16, trim, 0, 'flrtd'); return;
    }
    if (!fine) return;
    if (k === 2) { // 爬牆藤，順著枝條長
      const x = cx + R.range(-0.2, 0.2) * W, top = hh * R.range(0.8, 1), n = mid ? 45 : 90, autumn = R.next() < 0.4;
      for (let i = 0; i < n; i++) { const t = Math.sqrt(R.next()), u = x + Math.sin(t * 5 + (i % 3) * 2.1) * W * 0.22 * (0.4 + t) + R.range(-0.16, 0.16), y = t * top, z = R.range(0.05, 0.13), l = R.range(0.1, 0.19) * (mid ? 1.35 : 1); m.face([[u - l, y, z], [u, y - l * 0.9, z + 0.03], [u + l, y, z], [u, y + l * 0.6, z]], autumn ? R.pick(['#c98a3a', '#b9562e', '#a8a04a']) : R.pick(LEAF), 0.12, 'toon', [0.1, 0.2, 0.1, 0]); } return;
    }
    if (k === 3) { // 靠牆的梯子與掛起來的水桶
      const x = cx, t = Math.min(hh * 0.95, 2.9), lean = 0.55; for (const u of [-0.22, 0.22]) m.tube([[x + u, 0, lean], [x + u * 0.85, t, 0.06]], 0.035, WOOD[0]!, 4); for (let y = 0.3; y < t - 0.1; y += 0.34) m.tube([[x - 0.22, y, lean * (1 - y / t) + 0.03], [x + 0.22, y, lean * (1 - y / t) + 0.03]], 0.025, WOOD[1]!, 4); return;
    }
    if (k === 4) { // 一排晾著的香草、蒜頭與魚
      const y = Math.min(hh - 0.5, 1.95), L = Math.min(W - 0.2, 2.4), n = Math.round(L / 0.3); m.tube([[cx - L / 2, y, 0.16], [cx + L / 2, y, 0.16]], 0.025, trim, 4); for (const u of [-1, 1]) m.box(cx + (u * L) / 2, y, 0.08, 0.05, 0.05, 0.16, trim, 0, 'flrtd');
      for (let i = 0; i < n; i++) { const u = cx + ((i + 0.5) / n - 0.5) * L, l = R.range(0.3, 0.5), col = h.style === 'river' ? R.pick(['#a8b8c0', '#c9a890']) : R.pick(['#8fa04a', '#b98ac0', '#e8dcc0', '#c9482a', '#d8a84a']); m.at(u, y, 0.17, () => m.lathe([[0.012, 0], [0.03, -0.1], [0.085, -l * 0.75], [0.001, -l]], col, 5)); } return;
    }
    if (k === 5) { // 柴棚：屋簷下整齊碼好的柴
      const L = Math.min(W - 0.2, 1.9), rows = 4; slope([cx - L / 2 - 0.1, 1.22, 0.62], [cx + L / 2 + 0.1, 1.22, 0.62], [cx + L / 2 + 0.1, 1.5, 0], [cx - L / 2 - 0.1, 1.5, 0], WOOD[0]!, 'plank'); for (const u of [-1, 1]) m.box(cx + (u * L) / 2, 0.62, 0.5, 0.09, 1.24, 0.09, trim, 0, 'fblr');
      for (let j = 0; j < rows; j++) for (let i = 0; i < L / 0.24 - 1; i++) { const a = 0.1, x = cx - L / 2 + 0.2 + i * 0.24 + (j % 2) * 0.1, y = 0.13 + j * 0.2; if (x > cx + L / 2 - 0.12) continue; m.at(x, y, 0, () => m.lathe([[a, 0], [a, 0.5], [a * 0.82, 0.5], [0.001, 0.505]], (e) => (e < 1 ? WOOD[i % 3]! : '#e0b880'), 6), 0, Math.PI / 2); } return;
    }
    // 雨水管與接水的桶子
    m.tube([[cx, hh, 0.1], [cx, 1.0, 0.1], [cx, 0.9, 0.24]], 0.055, '#7a6a5a', 6); for (const y of [1.3, hh - 0.3]) m.box(cx, y, 0.07, 0.17, 0.05, 0.14, '#3c3a42', 0, 'flrtd');
    m.at(cx, 0, 0.42, () => { m.lathe([[0.25, 0], [0.31, 0.35], [0.27, 0.72], [0.23, 0.72], [0.23, 0.64], [0.001, 0.64]], (e) => (e === 4 ? '#5f8f9a' : WOOD[0]!), 10); for (const y of [0.15, 0.55]) m.lathe([[0.285, y], [0.315, y + 0.03], [0.285, y + 0.07]], '#3c3a42', 10); });
  });
  const block = (x: number, z: number, w: number, d: number, floors: number[], jut: number[], main: boolean): number => {
    let y = 0, out = 0;
    m.at(x, 0, z, () => {
      // 牆腳往下延伸到坡面
      const fc = h.style === 'lamp' ? mix(stone, '#ffffff', 0.1) : mix(stone, '#4a3c40', 0.2); { const t = h.shop && main ? 0.1 : 0.3; m.box(0, (t - h.base) / 2, 0, w + 0.14, t + h.base, d + 0.14, fc, 0, 'fblrt'); }
      if (fine && !mid) m.fork(() => { for (let s = 0; s < 4; s++) { const L = s % 2 ? d : w, o = (s % 2 ? w : d) / 2 + 0.07; m.at(0, 0, 0, () => { for (let yy = 0.3; yy > -h.base; yy -= 0.3) for (let u = -L / 2; u < L / 2 - 0.1;) { const l = m.r.range(0.3, 0.7), e = Math.min(u + l, L / 2); if (m.r.next() < 0.6 && !(h.shop && s === 0 && main)) m.box((u + e) / 2, yy - 0.15, o, e - u - 0.03, 0.26, 0.06, mix(fc, m.r.pick(['#8a7a6a', '#5a5258', '#a89878']), 0.3), 0.04, 'flrt'); u = e; } }, (s * Math.PI) / 2); } });
      floors.forEach((hh, f) => {
        out += jut[f] ?? 0;
        const D = d + out, zc = out / 2, wk = f ? upW : baseW, wc = wk === 'stone' ? stone : f ? (f === floors.length - 1 && floors.length > 2 ? paint2 : paint) : wk === 'plaster' || wk === 'cob' ? paint : mix(paint, stone, 0.2), hollow = h.shop && f === 0 && main;
        if (f && fine && out > 0.1 && (jut[f] ?? 0) > 0.05) { m.box(0, y - 0.05, d / 2 + out - 0.1, w + 0.06, 0.16, 0.24, dark, 0.03); for (let i = 0; i < 6; i++) m.box((i / 5 - 0.5) * (w - 0.3), y - 0.12, d / 2 + out - (jut[f] ?? 0) / 2, 0.13, 0.15, (jut[f] ?? 0) + 0.24, trim, 0.05); }
        for (let s = 0; s < 4; s++) {
          const W = s % 2 ? D : w, o = s === 0 ? D / 2 + zc : s === 2 ? D / 2 - zc : w / 2, front = s === 0;
          m.at(s % 2 ? (s === 1 ? o : -o) : 0, y, s === 0 ? o : s === 2 ? -o : zc, () => {
            if (hollow) {
              // 可以走進去的一樓：留門洞與大窗
              const t = 0.2, c = wc, pan = (x0: number, x1: number, y0: number, y1: number) => m.box((x0 + x1) / 2, (y0 + y1) / 2, -t / 2, x1 - x0, y1 - y0, t, c, 0, 'fblrtd');
              const { door: dc, win: [e, g1], recipe } = h.front!, [paper, , wood] = recipe.tone, a = dc - 0.58, b = dc + 0.58;
              // 內側貼上這間店自己的牆面，下半截是護牆板
              const line = (x0: number, x1: number, y0: number, y1: number) => { if (!fine || x1 - x0 < 0.02) return; m.face([[x1, y0, -t - 0.004], [x0, y0, -t - 0.004], [x0, y1, -t - 0.004], [x1, y1, -t - 0.004]], paper); const top = Math.min(y1, 1.05); if (y0 < 0.2) { const n = Math.max(1, Math.round((x1 - x0) / 0.3)); for (let i = 0; i < n; i++) m.box(x0 + ((i + 0.5) * (x1 - x0)) / n, (y0 + top) / 2, -t - 0.014, (x1 - x0) / n - 0.016, top - y0, 0.02, mix(wood, paper, 0.25), 0.06, 'bt'); m.box((x0 + x1) / 2, top, -t - 0.03, x1 - x0, 0.05, 0.05, wood, 0, 'btd'); } };
              if (!front) { pan(-W / 2, W / 2, 0, hh); wall(W, hh, wk, c, [], false); dress(W, hh, c, [], f, s); line(-W / 2, W / 2, 0, hh); return; }
              const part = (x0: number, x1: number, y0: number, y1: number) => { pan(x0, x1, y0, y1); line(x0, x1, y0, y1); }, left = dc < 0;
              part(a, b, 2.38, hh); part(e, g1, 0, 1.13); part(e, g1, 2.28, hh);
              if (left) { part(-W / 2, a, 0, hh); part(b, e, 0, hh); part(g1, W / 2, 0, hh); } else { part(-W / 2, e, 0, hh); part(g1, a, 0, hh); part(b, W / 2, 0, hh); }
              wall(W, hh, wk, c, [{ x0: a, x1: b, y0: -1, y1: 2.45 }, { x0: e, x1: g1, y0: 1.05, y1: 2.35 }], true);
              m.at((e + g1) / 2, 1.705, 0, () => window('wide', g1 - e, 1.15, 0.2, fine)); m.box((a + b) / 2, 2.42, 0.04, b - a + 0.3, 0.16, 0.2, trim); for (const x of [a - 0.07, b + 0.07]) m.box(x, 1.2, 0.03, 0.14, 2.4, 0.14, trim, 0, 'fblr');
              m.at((a + b) / 2, 0, 0, () => steps(1.4, feet)); return;
            }
            const isDoor = front && main && f === 0, av: [number, number] | null = isDoor ? [dx - x - dw / 2 - (h.style === 'root' ? 0.25 : 0.05), dx - x + dw / 2 + (h.style === 'root' ? 0.25 : 0.05)] : null;
            const ws = s === 2 && !fine ? [] : layout(W, hh, av, f === 0 ? (h.style === 'craft' ? 'wide' : otherWin) : mainWin, f * 10 + s * 3 + (main ? 0 : 50)).filter((_, i) => front || (f > 0 && s !== 2) || i % 2 === 0);
            const holes: Hole[] = ws.map((q) => ({ x0: q.x - q.w / 2 - 0.08, x1: q.x + q.w / 2 + 0.08, y0: q.y - q.h / 2 - 0.1, y1: q.y + q.h / 2 + 0.08 })); if (av) holes.push({ x0: av[0], x1: av[1], y0: 0, y1: dh + 0.3 });
            wall(W, hh, wk, wc, holes, front); if (!front) dress(W, hh, wc, holes, f, s);
            for (const q of ws) m.at(q.x, q.y, 0, () => window(q.k, q.w, q.h, front ? q.deco : 0.3));
            if (isDoor) m.at(dx - x, 0, 0.0, () => { m.at(0, feet, 0, () => door(kind, dw, dh)); steps(dw + 0.3, feet); });
          }, (s * Math.PI) / 2);
        }
        y += hh;
        if (hollow && fine) parlour(w, d);
      });
    });
    return y;
  };
  block(bx, 0, bw, h.d, h.floors, h.jut, true);
  const jut = h.jut.reduce((a, b) => a + b, 0), D = h.d + jut;
  m.at(bx, H, jut / 2, () => roof(h.roof, bw, D, !h.side, top, roofC, upW === 'logs' ? 'planks' : upW, h.floors.length > 2 ? paint2 : paint));
  if (g) { const gz = -(h.d - g.d) / 2, gx = (g.s * bw) / 2, gt = block(gx, gz, g.w, g.d, [g.h], [0], false); m.at(gx, gt, gz, () => roof(h.roof === 'thatch' || h.roof === 'moss' ? h.roof : h.style === 'lamp' ? 'flat' : r.next() < 0.5 ? 'shed' : 'gable', g.w, g.d, h.side, g.w * 0.34, mix(roofC, '#201820', 0.08), 'planks', paint2)); }
  if (h.chimney) chimney(h.chimney[0], H - 0.1, h.chimney[1], top + 0.6);
  // 正面的小山牆或閣樓窗
  const eave = (run: () => void, x: number) => m.at(bx + x, H, jut + h.d / 2, run);
  if (!h.side && ['cross', 'gable', 'moss', 'steep', 'thatch'].includes(h.roof) && (h.roof === 'cross' || r.next() < 0.45)) { const w = h.roof === 'cross' ? bw * r.range(0.4, 0.56) : 1.3, x = r.range(-0.5, 0.5) * (bw - w) * 0.8, dd = h.roof === 'cross' ? D * 0.5 : 1.4, hh = h.roof === 'cross' ? 0.25 : 0.95; eave(() => m.at(0, 0, -dd / 2 - (h.roof === 'cross' ? 0 : 0.6), () => { for (const s of [0, 1, 3]) m.at(s === 0 ? 0 : (s === 1 ? 1 : -1) * (w / 2), 0, s === 0 ? dd / 2 : 0, () => wall(s ? dd : w, hh, upW === 'logs' ? 'planks' : upW, paint, [], false), (s * Math.PI) / 2); if (h.roof !== 'cross') m.at(0, 0.62, dd / 2, () => window('square', 0.62, 0.66, 0.2)); m.at(0, hh, 0, () => roof(h.roof === 'thatch' ? 'thatch' : 'gable', w, dd, false, w * 0.55, roofC, upW === 'logs' ? 'planks' : upW, paint)); }), x); }
  // 角塔
  if (h.turret) { const R = Math.min(1.15, bw * 0.22), x = bx + h.turret * (bw / 2 - 0.1), z = h.d / 2 + jut - 0.1, y0 = h.floors[0]! + 0.1, y1 = H + r.range(0.6, 1.6), n = fine ? 12 : 7; m.at(x, 0, z, () => { const c = h.style === 'lamp' ? mix(paint, '#ffffff', 0.2) : paint2; m.lathe([[0.12, y0 - 0.9], [R * 0.7, y0 - 0.3], [R, y0], [R, y1]], c, n); m.lathe([[R + 0.3, y1 - 0.1], [R * 0.55, y1 + R * 0.9], [0.001, y1 + R * 2.5]], mix(roofC, accent, 0.25), n); if (fine) { m.lathe([[R + 0.06, y0 - 0.06], [R + 0.06, y0 + 0.1]], trim, n); m.lathe([[R + 0.05, y1 - 0.25], [R + 0.05, y1 - 0.08]], trim, n); } for (const a of [-0.7, 0, 0.7]) m.at(Math.sin(a) * (R - 0.02), (y0 + y1) / 2 + 0.1, Math.cos(a) * (R - 0.02), () => window('arch', 0.42, 0.95, 0.2), a); m.at(0, y1 + R * 2.4, 0, () => m.lathe([[0.05, 0], [0.02, 0.5], [0.001, 0.6]], '#d8a84a', 5)); }); }
  if (!fine) { if (h.shop) m.at((h.front!.win[0] + h.front!.win[1]) / 2, 2.75, h.d / 2 + 0.5, () => m.box(0, 0, 0, h.front!.win[1] - h.front!.win[0] + 0.4, 0.06, 1, accent, 0, 'fblrtd'), 0, 0.35); return m; }

  // ---- 只有走近才看得見的東西 ----
  const F = h.d / 2, R = new Rng(h.seed + 99), side = dx > bx ? -1 : 1;
  // 門燈與門上的東西
  if (h.lamp || h.shop) m.at(h.front ? h.front.door - Math.sign(h.front.door) * 1.02 : dx + 0.85, h.shop ? 1.9 : 2.0, F + 0.06, () => { m.box(0, 0.24, 0.12, 0.04, 0.04, 0.28, '#3c3a42'); m.box(0, 0.05, 0.24, 0.17, 0.25, 0.17, '#ffc46a', 0, 'fblrtd', 'glow'); m.box(0, 0.2, 0.24, 0.23, 0.05, 0.23, '#3c3a42', 0, 'fblrtd'); m.box(0, -0.09, 0.24, 0.2, 0.04, 0.2, '#3c3a42', 0, 'fblrtd'); });
  if (!h.shop && R.next() < 0.5) m.at(dx, feet + dh + 0.32, F, () => { const w = dw + 0.7, d = 0.8; if (h.style === 'wheat') slope([-w / 2, -0.2, d], [w / 2, -0.2, d], [w / 2, 0.25, 0], [-w / 2, 0.25, 0], roofC, 'thatch'); else if (h.style === 'lamp') { m.box(0, 0.1, d / 2, w, 0.16, d, mix(stone, '#ffffff', 0.2)); for (const s of [-1, 1]) m.at(s * (w / 2 - 0.12), -dh - 0.4, d - 0.14, () => m.lathe([[0.13, 0], [0.1, 0.2], [0.085, dh + 0.3], [0.14, dh + 0.42]], mix(stone, '#ffffff', 0.3), 9)); } else { slope([-w / 2, -0.15, d], [w / 2, -0.15, d], [w / 2, 0.35, 0], [-w / 2, 0.35, 0], roofC, 'tile'); for (const s of [-1, 1]) m.tube([[s * (w / 2 - 0.1), -0.5, 0.03], [s * (w / 2 - 0.1), -0.1, d - 0.2]], 0.045, trim, 4); } });
  // 店招與遮雨棚
  if (h.shop) {
    const c = accent, n = 7, aw = R.next(), A = (run: () => void) => m.at((h.front!.win[0] + h.front!.win[1]) / 2, 2.72, F + 0.06, run), W = h.front!.win[1] - h.front!.win[0] + 0.4, dd = R.range(0.8, 1.1);
    A(() => { if (aw < 0.6) for (let i = 0; i < n; i++) { const x0 = (i / n - 0.5) * W, x1 = ((i + 1) / n - 0.5) * W, q = i % 2 ? '#f0e6d0' : c; m.face([[x0, -0.35, dd], [x1, -0.35, dd], [x1, 0.15, 0], [x0, 0.15, 0]], q); m.face([[x0, 0.14, 0], [x1, 0.14, 0], [x1, -0.36, dd], [x0, -0.36, dd]], mix(q, '#201820', 0.3)); m.face([[x0, -0.35, dd], [(x0 + x1) / 2, -0.58, dd + 0.01], [x1, -0.35, dd]], q, 0, 'toon', [0, 0.3, 0]); } else slope([-W / 2, -0.3, dd], [W / 2, -0.3, dd], [W / 2, 0.2, 0], [-W / 2, 0.2, 0], roofC, h.roof === 'thatch' ? 'thatch' : 'plank'); });
    m.at(h.front!.door - Math.sign(h.front!.door) * 0.72, 2.95, F + 0.05, () => { m.box(0, 0.32, 0.5, 0.05, 0.05, 1.0, '#3c3a42'); m.tube([[0, 0.05, 0.03], [0, 0.3, 0.4]], 0.02, '#3c3a42', 4); m.at(0, -0.12, 0.62, () => { const b = mix(c, '#3a2a2c', 0.35), shape = R.int(0, 2); if (shape === 0) m.box(0, 0, 0, 0.06, 0.62, 0.66, b, 0, 'fblrtd'); else m.at(0, 0, 0, () => m.lathe([[0.001, -0.03], [0.34, -0.03], [0.34, 0.03], [0.001, 0.03]], b, shape === 1 ? 14 : 6), 0, 0, Math.PI / 2); for (const s of [-1, 1]) m.at(s * 0.04, 0, 0, () => emblem(h.shop!), (s * Math.PI) / 2); for (const z of [-0.2, 0.2]) m.tube([[0, 0.28, z], [0, 0.44, z]], 0.012, '#3c3a42', 4); }); });
  }
  function emblem(k: string): void { // 用圖形說明賣什麼，不寫字
    const c = '#f4e0a8', dot = (x: number, y: number, s: number, q = c) => m.face(Array.from({ length: 9 }, (_, i): V => [x + Math.cos((i / 9) * 6.283) * s, y + Math.sin((i / 9) * 6.283) * s, 0.01]), q);
    if (k === 'bakery') { dot(0, 0, 0.2); for (const x of [-0.08, 0, 0.08]) m.strip(x - 0.03, -0.09, x + 0.04, 0.1, 0.025, 0.004, '#a8602e', 0.012); } else if (k === 'smithy') { m.face([[-0.2, 0.08, 0.01], [-0.1, -0.02, 0.01], [-0.12, -0.16, 0.01], [0.12, -0.16, 0.01], [0.1, -0.02, 0.01], [0.2, 0.08, 0.01], [0.2, 0.14, 0.01], [-0.2, 0.14, 0.01]], c); } else if (k === 'herbs') { m.face([[0, -0.2, 0.01], [0.14, 0, 0.01], [0, 0.22, 0.01], [-0.14, 0, 0.01]], '#a8c86a'); m.strip(0, -0.24, 0, 0.16, 0.02, 0.004, '#4f6a3c', 0.012); } else if (k === 'tailor') { m.strip(-0.17, -0.17, 0.17, 0.17, 0.035, 0.004, c, 0.01); dot(0.13, 0.13, 0.035, '#3a2a2c'); m.strip(-0.15, 0.12, 0.05, -0.15, 0.015, 0.004, '#d96a5a', 0.012); } else if (k === 'books') { m.face([[-0.2, -0.13, 0.01], [0, -0.17, 0.01], [0, 0.12, 0.01], [-0.2, 0.16, 0.01]], c); m.face([[0, -0.17, 0.01], [0.2, -0.13, 0.01], [0.2, 0.16, 0.01], [0, 0.12, 0.01]], mix(c, '#a8804a', 0.25)); } else { m.face([[-0.15, -0.16, 0.01], [0.15, -0.16, 0.01], [0.15, 0.04, 0.01], [0, 0.2, 0.01], [-0.15, 0.04, 0.01]], c); }
  }
  // 陽台
  if (h.floors.length > 1 && R.next() < (h.style === 'river' ? 0.55 : h.style === 'lamp' ? 0.45 : 0.18)) { const y = h.floors[0]! + 0.12, w = Math.min(bw * 0.6, 2.8), x = bx + R.range(-0.15, 0.15) * bw, z = F + (h.jut[1] ?? 0), d = 0.75; m.at(x, y, z, () => { m.box(0, 0, d / 2, w, 0.1, d, trim, 0.04); const n = Math.round(w / 0.16); for (let i = 0; i <= n; i++) m.box((i / n - 0.5) * (w - 0.06), 0.42, d - 0.05, 0.035, 0.76, 0.035, h.style === 'lamp' ? '#3c3a42' : trim, 0, 'flr'); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) m.box(s * (w / 2 - 0.04), 0.42, (i * d) / 4 + 0.08, 0.035, 0.76, 0.035, trim, 0, 'fblr'); m.box(s * (w / 2 - 0.04), 0.82, d / 2, 0.07, 0.06, d, trim); m.tube([[s * (w / 2 - 0.2), -0.6, 0.02], [s * (w / 2 - 0.2), -0.05, d - 0.15]], 0.05, trim, 4); } m.box(0, 0.82, d - 0.05, w, 0.06, 0.08, trim); if (R.next() < 0.5) m.face([[-w * 0.3, 0.1, d + 0.01], [w * 0.1, 0.1, d + 0.01], [w * 0.1, 0.84, d + 0.01], [-w * 0.3, 0.84, d + 0.01]], R.pick([accent, '#e9dfc8', '#c9703c']), 0, 'toon', [0.4, 0.4, 0, 0]); }); }
  // 凸窗
  else if (h.floors.length > 1 && R.next() < 0.3) { const y = h.floors[0]! + 0.35, w = 1.5, d = 0.55, hh = 1.7, x = bx + R.range(-0.22, 0.22) * bw, z = F + (h.jut[1] ?? 0); m.at(x, y, z, () => { m.face([[-w / 2, 0, 0.0], [0, -0.55, 0], [-w * 0.3, 0, d]], trim); m.face([[0, -0.55, 0], [w / 2, 0, 0], [w * 0.3, 0, d]], trim); m.face([[-w * 0.3, 0, d], [0, -0.55, 0], [w * 0.3, 0, d]], trim); for (const [a, b] of [[[-w / 2, 0], [-w * 0.3, d]], [[-w * 0.3, d], [w * 0.3, d]], [[w * 0.3, d], [w / 2, 0]]] as [[number, number], [number, number]][]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); m.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, () => { m.face([[-L / 2, 0, 0], [L / 2, 0, 0], [L / 2, hh, 0], [-L / 2, hh, 0]], mix(accent, trim, 0.3)); m.at(0, hh * 0.58, 0, () => window('square', L * 0.66, hh * 0.62, 0.2)); }, t); } slope([-w * 0.42, hh, d + 0.15], [w * 0.42, hh, d + 0.15], [w * 0.3, hh + 0.6, 0], [-w * 0.3, hh + 0.6, 0], roofC, 'tile'); }); }
  // 爬牆的藤或樹根
  const climb = h.style === 'root' ? 0.9 : h.style === 'craft' ? 0.08 : h.style === 'river' ? 0.2 : 0.38;
  if (R.next() < climb) { const s = R.pick([-1, 1]), n = h.style === 'root' ? 4 : 3, rc = h.style === 'root' ? '#5a4238' : '#6a5038'; for (let k = 0; k < n; k++) { let x = bx + s * (bw / 2 - 0.15 - k * 0.28), y = -0.1; const pts: V[] = [[x, y, F + 0.2]], Y = H * R.range(0.55, 0.98); while (y < Y) { y += 0.45; x += R.range(-0.28, 0.2) * s; x = Math.max(bx - bw / 2 + 0.1, Math.min(bx + bw / 2 - 0.1, x)); let o = 0, yy = 0; h.floors.forEach((f, i) => { if (y > yy) o += h.jut[i] ?? 0; yy += f; }); pts.push([x, y, F + o + 0.09]); } const t0 = h.style === 'root' ? R.range(0.1, 0.2) : 0.035; m.tube(pts, pts.map((_, i) => t0 * (1 - (i / pts.length) * 0.75)), rc, 5); const q = R.pick(h.style === 'root' ? ['#6f8a4a', '#8a9a4a'] : ['#5f7a3a', '#a8502e', '#c98a3a', '#6a8a48']); for (const p of pts) for (let i = 0; i < (h.style === 'root' ? 3 : 7); i++) { const u = p[0] + R.range(-0.32, 0.32), v = p[1] + R.range(-0.25, 0.25), w = R.range(0.07, 0.15); if (Math.abs(u - dx) < dw / 2 + 0.1 && v < 2.4) continue; m.face([[u, v - w, p[2] + 0.07], [u + w, v, p[2] + 0.02], [u, v + w, p[2] + 0.01], [u - w, v, p[2] + 0.02]], mix(q, '#d8c860', R.range(0, 0.35)), 0.1, 'toon', [0.25, 0.1, 0, 0.1]); } } }
  // 各區自己的東西
  const gx = bx + side * bw * 0.33;
  if (h.style === 'craft') { m.tube([[bx - side * (bw / 2 - 0.1), 0, F + 0.14], [bx - side * (bw / 2 - 0.1), H - 0.4, F + 0.14], [bx - side * (bw / 2 - 0.5), H + 0.1, F + 0.14]], 0.09, '#6a5a58', 7); for (let y = 0.6; y < H; y += 1.1) m.at(bx - side * (bw / 2 - 0.1), y, F + 0.14, () => m.lathe([[0.12, -0.04], [0.12, 0.04]], '#8a6a4a', 7)); if (!h.shop && R.next() < 0.6) { m.at(gx, 0, F + 0.2, () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) m.at((i - 2.5) * 0.17, 0.1 + j * 0.16, 0, () => m.lathe([[0.08, -0.25], [0.08, 0.25], [0.001, 0.25]], R.pick(['#8a6a4a', '#7a5a3c', '#a8845a']), 6), 0, Math.PI / 2); }); } }
  if (h.style === 'river') { m.at(bx + side * (bw / 2 - 0.3), 1.6, F + 0.08, () => { m.at(0, 0, 0.02, () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = ((i + 1) / 12) * 6.283; m.face([[Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.04], [Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.04], [Math.cos(b) * 0.32, Math.sin(b) * 0.32, 0.04], [Math.cos(b) * 0.19, Math.sin(b) * 0.19, 0.04]], i % 6 < 3 ? '#d9584a' : '#f0e8d4'); } }); }); }
  if (h.style === 'tower' && h.floors.length > 2) { const y = h.floors[0]! + h.floors[1]!, w = R.range(1.4, 2.1), s = -side; m.at(bx + s * bw * 0.18, y, F + 0.05, () => { const d = 0.8, c = R.pick(B.paint); for (const q of [-1, 1]) m.tube([[q * w * 0.4, -1, 0], [q * w * 0.4, -0.05, d - 0.1]], 0.05, trim, 4); m.box(0, -0.02, d / 2, w + 0.1, 0.1, d + 0.1, trim); for (const [a, x, z, L] of [[0, 0, d, w], [1, w / 2, d / 2, d], [3, -w / 2, d / 2, d]] as const) m.at(x, 0.03, z, () => wall(L, 1.9, 'planks', c, a ? [] : [{ x0: -0.4, x1: 0.4, y0: 0.6, y1: 1.5 }], false), (a * Math.PI) / 2); m.at(0, 1.05, d, () => window('square', 0.7, 0.76, 0.9)); slope([-w / 2 - 0.15, 1.85, d + 0.2], [w / 2 + 0.15, 1.85, d + 0.2], [w / 2 + 0.15, 2.35, 0], [-w / 2 - 0.15, 2.35, 0], roofC, 'plank'); }); }
  if (h.style === 'tower' || (h.style === 'gate' && R.next() < 0.3)) m.at(bx + side * bw * 0.25, H - 1.1, F + jut, () => { m.tube([[0, 0.5, 0], [0, 0.75, 1.5]], 0.025, '#8a6a48', 4); for (let i = 0; i < 4; i++) { const z = 0.3 + i * 0.3, y = 0.55 + z * 0.16, l = R.range(0.35, 0.7), q = R.pick(['#e9dfc8', accent, '#8fb4bc', '#d98a6a', '#c9a24c']); m.face([[0, y - l, z], [0, y - l, z + 0.25], [0, y, z + 0.25], [0, y, z]], q, 0, 'toon', [0.6, 0.6, 0, 0]); m.face([[0.01, y, z], [0.01, y, z + 0.25], [0.01, y - l, z + 0.25], [0.01, y - l, z]], q, 0, 'toon', [0, 0, 0.6, 0.6]); } });
  if (h.style === 'wheat' && !h.shop && R.next() < 0.6) m.at(gx, 1.7, F + 0.1, () => { for (let i = 0; i < 5; i++) m.at((i - 2) * 0.16, 0, 0, () => { m.lathe([[0.02, 0.16], [0.07, 0], [0.05, -0.1], [0.001, -0.2]], i % 2 ? '#d8642e' : '#e0b04c', 6); }); m.tube([[-0.45, 0.17, 0], [0.45, 0.17, 0]], 0.015, '#8a6a48', 4); });
  if (h.style === 'gate' && h.floors.length > 1 && R.next() < 0.4) m.at(bx - side * bw * 0.36, h.floors[0]! + 1.3, F + jut, () => { m.tube([[0, 0, 0], [0, 0.35, 0.9]], 0.025, '#3c3a42', 4); m.face([[0, 0.25, 0.3], [0, 0.35, 0.88], [0, -0.75, 0.88], [0, -0.5, 0.59], [0, -0.85, 0.3]], accent, 0, 'toon', [0, 0, 0.5, 0.5, 0.5]); m.face([[0.01, -0.85, 0.3], [0.01, -0.5, 0.59], [0.01, -0.75, 0.88], [0.01, 0.35, 0.88], [0.01, 0.25, 0.3]], accent, 0, 'toon', [0.5, 0.5, 0.5, 0, 0]); });
  return m;
}
