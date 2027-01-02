import { Rng } from '@hengmu/core';
import * as THREE from 'three';
import { many } from '../look.ts';
import { Mason, mix, type V } from './masonry.ts';

/** 用程式捏出來的手持道具、帽子與推車。 */
export function shape(make: (m: Mason) => void, seed = 1, outline = true): THREE.Group {
  const m = new Mason(new Rng(seed), true), g = new THREE.Group();
  make(m);
  for (const tag of ['toon', 'glow'] as const) { const geo = m.geometry(tag); if (!geo) continue; const o = new THREE.Mesh(geo, tag === 'toon' ? many.toon : many.glow); o.castShadow = tag === 'toon'; g.add(o); if (tag === 'toon' && outline) g.add(new THREE.Mesh(geo, many.line)); }
  return g;
}
const WOOD = '#8a6142', IRON = '#6f737c';
export const GEAR = {
  lute: () => shape((m) => { m.at(0, 0, 0, () => { m.lathe([[0.001, -0.17], [0.13, -0.1], [0.16, 0], [0.11, 0.12], [0.03, 0.2]], '#b9783c', 12, 1, 0.5); m.box(0, 0.42, 0.02, 0.045, 0.5, 0.03, '#4a322c', 0, 'fblrt'); m.box(0, 0.68, 0, 0.07, 0.1, 0.035, '#4a322c', 0, 'fblrt'); m.lathe([[0.045, 0.08], [0.001, 0.081]], '#3a2428', 8); for (const x of [-0.012, 0, 0.012]) m.box(x, 0.28, 0.085 - 0.02, 0.003, 0.78, 0.003, '#f0e2c0', 0, 'f'); }); }),
  axe: () => shape((m) => { m.tube([[0, 0, 0], [0, 0.72, 0.02]], 0.018, WOOD, 6); m.box(0, 0.66, 0.07, 0.03, 0.12, 0.17, IRON, 0, 'fblrtd'); m.box(0, 0.66, 0.17, 0.012, 0.18, 0.04, '#c9ccd2', 0, 'fblrtd'); }),
  brush: () => shape((m) => { m.tube([[0, 0, 0], [0, 0.1, 0.2]], 0.012, WOOD, 5); m.at(0, 0.1, 0.2, () => m.box(0, 0.02, 0.03, 0.05, 0.03, 0.08, '#d9584a', 0, 'fblrtd')); }),
  lantern: () => shape((m) => { m.tube([[0, -0.5, 0], [0, 0.5, 0], [0, 0.62, 0.12], [0, 0.6, 0.26]], 0.016, WOOD, 6); m.at(0, 0.38, 0.26, () => { m.lathe([[0.02, -0.12], [0.1, -0.07], [0.115, 0], [0.1, 0.08], [0.02, 0.12]], '#ffc060', 9, 1, 1, 'glow'); for (const y of [-0.13, 0.13]) m.lathe([[0.001, y - 0.015], [0.06, y - 0.015], [0.06, y + 0.015], [0.001, y + 0.015]], '#4a3a3c', 9); m.tube([[0, 0.13, 0], [0, 0.22, 0]], 0.008, '#4a3a3c', 4); }); }),
  umbrella: () => shape((m) => { m.tube([[0, -0.35, 0], [0, 0.95, 0]], 0.014, WOOD, 5); const c = m.r.pick(['#b9482f', '#2f7f7a', '#d8a03a', '#6b5a86', '#4f6f8a', '#8fa84a']), d = mix(c, '#f4e6c8', 0.55), n = 10; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, q = i % 2 ? c : d, P = (r: number, y: number, t: number): V => [Math.sin(t) * r, y, Math.cos(t) * r]; m.face([P(0.62, 0.68, a), P(0.62, 0.68, b), P(0.36, 0.86, b), P(0.36, 0.86, a)], q); m.face([P(0.36, 0.86, a), P(0.36, 0.86, b), [0, 0.95, 0]], q); m.face([P(0.62, 0.68, b), P(0.62, 0.68, a), [0, 0.9, 0]], mix(q, '#201820', 0.35)); } }, 1 + Math.floor(Math.random() * 40)),
  pail: () => shape((m) => { m.lathe([[0.001, -0.3], [0.1, -0.3], [0.135, -0.06], [0.12, -0.06], [0.001, -0.1]], (i) => (i > 2 ? '#6fa9a6' : i % 2 ? '#8a6142' : '#9a7150'), 10); m.tube([[-0.13, -0.07, 0], [-0.08, 0.02, 0], [0.08, 0.02, 0], [0.13, -0.07, 0]], 0.008, IRON, 4); }),
  bun: () => shape((m) => m.lathe([[0.001, -0.03], [0.055, -0.015], [0.05, 0.025], [0.001, 0.04]], '#c98a48', 9), 2),
  slate: () => shape((m) => { m.box(0, 0, 0, 0.3, 0.022, 0.24, WOOD, 0, 'fblrtd'); m.box(0, 0.013, 0, 0.25, 0.008, 0.19, '#f0e6cc', 0, 'ft'); m.tube([[-0.06, 0.022, 0.04], [0, 0.022, -0.05], [0.06, 0.022, 0.03]], 0.004, '#3a2a30', 4); }),
  cart: () => shape((m) => {
    const c = m.r.pick(['#a8703c', '#8a5a48', '#7f8a5a']);
    for (let i = 0; i < 5; i++) m.box((i - 2) * 0.17, 0.5, 0, 0.16, 0.05, 1.2, c, 0.1, 'fblrtd');
    for (const s of [-1, 1]) { m.box(s * 0.44, 0.66, 0, 0.05, 0.28, 1.2, c, 0.08, 'fblrt'); m.box(0, 0.66, s * 0.6, 0.9, 0.28, 0.05, c, 0.08, 'fblrt'); m.tube([[s * 0.36, 0.5, 0.5], [s * 0.3, 0.84, 1.42]], 0.026, WOOD, 6); m.at(s * 0.53, 0.36, -0.05, () => { const n = 14; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, P = (r: number, t: number, x: number): V => [x, Math.sin(t) * r, Math.cos(t) * r]; m.face([P(0.36, a, 0.035), P(0.36, b, 0.035), P(0.29, b, 0.035), P(0.29, a, 0.035)], '#4a3a3a'); m.face([P(0.29, a, -0.035), P(0.29, b, -0.035), P(0.36, b, -0.035), P(0.36, a, -0.035)], '#4a3a3a'); m.face([P(0.36, a, -0.035), P(0.36, b, -0.035), P(0.36, b, 0.035), P(0.36, a, 0.035)], '#5a4a4a'); m.face([P(0.29, a, 0.035), P(0.29, b, 0.035), P(0.29, b, -0.035), P(0.29, a, -0.035)], '#3a2a2c'); } for (let i = 0; i < 4; i++) { const a = (i / 4) * 3.1416; m.tube([[0, Math.sin(a) * 0.3, Math.cos(a) * 0.3], [0, -Math.sin(a) * 0.3, -Math.cos(a) * 0.3]], 0.02, WOOD, 4); } }); }
    const load = m.r.int(0, 2); for (let i = 0; i < 7; i++) { const x = m.r.range(-0.3, 0.3), z = m.r.range(-0.45, 0.45); if (load === 0) m.at(x, 0.52, z, () => m.lathe([[0.15, 0], [0.19, 0.14], [0.13, 0.3], [0.05, 0.34], [0.08, 0.4], [0.001, 0.4]], m.r.pick(['#c9b083', '#b89a6a', '#d8c496']), 8)); else if (load === 1) m.box(x, 0.72, z, 0.3, 0.34, 0.3, m.r.pick(['#a8703c', '#b98a5c', '#8a5a3c']), 0.1, 'fblrt'); else m.at(x, 0.72, z, () => m.lathe([[0.001, -0.12], [0.12, -0.02], [0.1, 0.1], [0.001, 0.13]], m.r.pick(['#d8702e', '#8fa84a', '#e0b04c']), 9)); }
  }, 3 + Math.floor(Math.random() * 9)),
};
/** 帽子：草帽、扁帽、頭巾、毛線帽、高氈帽、花圈。r 為頭的半徑。 */
export function hat(kind: number, r: number, hue: number): THREE.Group {
  const c = `#${new THREE.Color().setHSL(hue, 0.45, 0.42).getHexString()}`, c2 = mix(c, '#f4e6c8', 0.6);
  return shape((m) => {
    if (kind === 1) { m.lathe([[r * 2.1, -0.02], [r * 1.05, 0.02], [r * 1.0, r * 0.5], [r * 0.7, r * 0.72], [0.001, r * 0.78]], '#dcb868', 14); m.lathe([[r * 1.05, 0], [r * 2.1, -0.035]], '#a8803c', 14); m.lathe([[r * 1.07, 0.02], [r * 1.05, 0.055]], c, 14); }
    else if (kind === 2) { m.at(0, 0, 0.01, () => m.lathe([[r * 1.06, -0.03], [r * 1.3, r * 0.3], [r * 1.0, r * 0.55], [0.001, r * 0.6]], c, 12)); m.box(0, -0.005, r * 1.12, r * 1.3, 0.02, r * 0.55, mix(c, '#201820', 0.3), 0, 'flrtd'); }
    else if (kind === 3) { m.lathe([[r * 1.12, -r * 0.55], [r * 1.14, -r * 0.05], [r * 0.98, r * 0.45], [r * 0.55, r * 0.72], [0.001, r * 0.78]], (i, j) => ((i + j) % 3 ? c : c2), 12); m.face([[-r * 0.7, -r * 0.3, -r], [0, -r * 1.3, -r * 1.3], [r * 0.7, -r * 0.3, -r]], c); m.face([[r * 0.7, -r * 0.3, -r], [0, -r * 1.3, -r * 1.3], [-r * 0.7, -r * 0.3, -r]], c); }
    else if (kind === 4) { m.lathe([[r * 1.12, -0.03], [r * 1.14, 0.02], [r * 1.06, 0.022], [r * 1.0, r * 0.45], [r * 0.5, r * 0.8], [0.001, r * 0.86]], (i) => (i < 2 ? c2 : i % 2 ? c : mix(c, c2, 0.5)), 12); m.at(0, r * 0.95, 0, () => m.lathe([[0.001, -0.03], [0.034, 0], [0.001, 0.034]], c2, 7)); }
    else if (kind === 5) { m.lathe([[r * 1.55, 0.01], [r * 1.04, 0], [r * 0.95, r * 0.8], [r * 0.8, r * 1.0], [0.001, r * 0.92]], mix(c, '#201820', 0.35), 14); m.lathe([[r * 1.04, -0.008], [r * 1.55, 0]], '#201820', 14); m.lathe([[r * 1.05, 0.005], [r * 1.02, 0.05]], c2, 14); m.face([[r * 0.95, 0.03, 0], [r * 1.05, 0.2, -0.05], [r * 1.0, 0.24, 0.02]], '#e8c86a'); m.face([[r * 1.0, 0.24, 0.02], [r * 1.05, 0.2, -0.05], [r * 0.95, 0.03, 0]], '#e8c86a'); }
    else for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283; m.at(Math.sin(a) * r * 1.08, 0.0, Math.cos(a) * r * 1.08, () => m.lathe([[0.001, -0.018], [0.024, 0], [0.001, 0.02]], i % 2 ? '#7a9a4a' : ['#f0c04a', '#e0623a', '#f4ead8', '#d87aa0'][i % 4]!, 6)); }
  }, 1 + kind);
}
