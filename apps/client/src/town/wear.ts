import { Rng, type Citizen } from '@hengmu/core';
import * as THREE from 'three';
import { rig } from './crew.ts';
import { shape } from './gear.ts';
import { mix, type Mason, type V } from './masonry.ts';

const MEN = ['shiqiu', 'azhen', 'shizhu', 'muchuan', 'zhudan'], CLOTH = ['#a8452f', '#2f6a70', '#c98a2c', '#5a6a3a', '#6a4a6a', '#3f4f7a', '#8a5a3a', '#d8c8a0'], LEATHER = ['#6a4630', '#8a5a38', '#4a3428'], IRON = '#6f737c';
type Ring = { f: number; b: number; h: number };

/** 依這個人的身體量出尺寸，配上鬍子、眼鏡、背包、披風、圍裙等。全部由身分與種子決定，同一個人每天都一樣。 */
export function wear(c: Citizen, body: THREE.Object3D): void {
  const r = new Rng(Math.floor(c.hue * 1e6) + 11), bone: Record<string, THREE.Object3D> = {}, verts: V[] = [], eyes = new THREE.Box3(), mouth = new THREE.Box3();
  body.updateMatrixWorld(true);
  body.traverse((o) => {
    bone[o.name] = o;
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const p = m.geometry.getAttribute('position'), n = m.userData.tag as string;
    if (n === 'eyes' || n === 'mouth') (n === 'eyes' ? eyes : mouth).setFromBufferAttribute(p as THREE.BufferAttribute);
    else if (n === 'toon') for (let i = 0; i < p.count; i++) verts.push([p.getX(i), p.getY(i), p.getZ(i)]);
  });
  if (eyes.isEmpty() || mouth.isEmpty() || !verts.length) return;
  const k = c.life.tall / 1.66, W = new THREE.Vector3(), y = (b: string) => bone[b]!.getWorldPosition(W).y, hips = y('hips'), chest = y('chest'), neck = y('neck'), ey = (eyes.min.y + eyes.max.y) / 2, my = (mouth.min.y + mouth.max.y) / 2, mz = mouth.max.z;
  /** 某個高度的身體前緣、後緣與半寬，不含手臂。 */
  const ring = (at: number): Ring => { let f = 0.06, b = -0.06, h = 0.08; for (const q of verts) if (Math.abs(q[1] - at) < 0.04 * k && Math.abs(q[0]) < 0.17 * k) { f = Math.max(f, q[2]); b = Math.min(b, q[2]); h = Math.max(h, Math.abs(q[0])); } return { f, b, h }; };
  const round = (q: Ring, a: number, yy: number, up = 0.012): V => { const s = Math.sin(a), o = Math.cos(a); return [s * (q.h + up), yy, (q.f + q.b) / 2 + o * ((q.f - q.b) / 2 + up)]; };
  const put = (b: string, make: (m: Mason) => void) => { const g = shape(make, 3, false); g.traverse((o) => { o.castShadow = false; }); body.add(g); g.updateMatrixWorld(true); bone[b]!.attach(g); };
  const two = (m: Mason, pts: V[], color: string, sway?: number[]) => { m.face(pts, color, 0, 'toon', sway); m.face([...pts].reverse(), mix(color, '#201820', 0.25), 0, 'toon', sway && [...sway].reverse()); };
  const mid = (chest + neck) / 2, sh0 = neck - 0.05 * k;
  const kid = c.job === 'child', cloth = r.pick(CLOTH), cloth2 = mix(r.pick(CLOTH), '#f0e0c0', 0.3), hide = r.pick(LEATHER), man = MEN.includes(c.look), old = c.job === 'elder';

  // ---- 頭 ----
  put('head', (m) => {
    const beard = man && !kid ? r.next() : 1;
    if (beard < (old ? 0.85 : 0.5)) {
      const col = mix(c.color, '#201820', 0.12), pale = mix(c.color, '#f0e0d0', 0.14), long = old ? r.range(0.1, 0.17) : r.range(0.035, 0.075), full = r.next() < 0.68, n = 9;
      if (full) for (let i = 0; i < n; i++) {
        const P = (j: number, row: number): V => { const a = (j / n - 0.5) * 2.7, q = Math.abs(a) / 1.35, rx = [0.074, 0.077, 0.03][row]!, rz = [mz - 0.004, mz + 0.006, mz * 0.72][row]!; return [Math.sin(a) * rx, [my - 0.022 + q * 0.075, my - 0.05 + q * 0.05, my - 0.055 - long * (1 - q * 0.75) + q * 0.03][row]!, 0.004 + Math.cos(a) * rz]; };
        for (let row = 0; row < 2; row++) two(m, [P(i, row + 1), P(i + 1, row + 1), P(i + 1, row), P(i, row)], i % 2 ? col : pale);
      }
      for (const s of [-1, 1]) m.face((s > 0 ? [[0.002, my + 0.017, mz + 0.012], [0.046, my - 0.004, mz - 0.012], [0.04, my + 0.016, mz - 0.006], [0.004, my + 0.032, mz + 0.008]] : [[-0.004, my + 0.032, mz + 0.008], [-0.04, my + 0.016, mz - 0.006], [-0.046, my - 0.004, mz - 0.012], [-0.002, my + 0.017, mz + 0.012]]) as V[], col);
    }
    if (c.job === 'scholar' || r.next() < (old ? 0.5 : 0.13)) {
      const col = r.pick(['#3a3038', '#a8803c', '#6a3a2c']), R = 0.034, z = eyes.max.z + 0.014, n = 12, sq = r.next() < 0.4;
      for (const s of [-1, 1]) { const pts = Array.from({ length: n + 1 }, (_, i): V => { const a = (i / n) * 6.283, q = sq ? 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)) * 1.25) * 0.86 : 1; return [s * 0.043 + Math.cos(a) * R * q, ey - 0.006 + Math.sin(a) * R * q, z - Math.abs(s * 0.043 + Math.cos(a) * R) * 0.14]; }); m.tube(pts, 0.0032, col, 4); m.tube([[s * 0.077, ey, z - 0.012], [s * 0.088, ey + 0.004, 0.0]], 0.003, col, 4); }
      m.tube([[-0.01, ey, z], [0.01, ey, z]], 0.003, col, 4);
    }
    else if (!man && !c.hat && r.next() < 0.4) m.at(0.092, ey + 0.035, 0.035, () => { const q = r.pick(['#f0b8c4', '#f4ead8', '#e8a03a', '#c9482a']); for (let i = 0; i < 6; i++) { const a = i * 1.047; two(m, [[0.008, 0, 0], [0.014, Math.sin(a - 0.4) * 0.026, Math.cos(a - 0.4) * 0.026], [0.014, Math.sin(a + 0.4) * 0.026, Math.cos(a + 0.4) * 0.026]], q); } m.lathe([[0.001, -0.01], [0.012, 0], [0.001, 0.01]], '#e8c050', 6); });
  });

  // 守衛不是同一副模樣：本來就穿甲的照舊，其他人戴盔、罩上城裡的罩衣
  if (c.job === 'guard' && c.look !== 'azhen') {
    const style = r.int(0, 2), red = r.pick(['#8a3a30', '#2f5f6a', '#6a5a2c', '#5a3a5a']);
    put('head', (m) => m.at(0, ey + 0.045, -0.005, () => { if (style === 0) m.lathe([[0.15, -0.012], [0.112, 0.012], [0.106, 0.07], [0.06, 0.118], [0.001, 0.128]], IRON, 14); else if (style === 1) { m.lathe([[0.116, -0.01], [0.112, 0.06], [0.07, 0.115], [0.001, 0.14]], '#7f8088', 12); m.box(0, 0.16, 0, 0.012, 0.09, 0.15, red, 0, 'fblrtd'); } else m.lathe([[0.12, -0.05], [0.118, 0.02], [0.1, 0.08], [0.05, 0.11], [0.001, 0.115]], (i) => (i < 2 ? mix(red, '#201820', 0.2) : red), 12); }));
    // 罩衣順著身體的弧度，前後各一片，胸前一枚銅葉
    const rows = [sh0, mid, chest, hips + 0.02, hips - 0.13 * k], at = rows.map((yy) => ring(Math.max(hips, yy))); for (let i = rows.length - 2; i >= 0; i--) if (i < 2) at[i]!.h = Math.min(at[i]!.h, 0.13 * k);
    put('chest', (m) => { for (const turn of [0, Math.PI]) { const P = (i: number, j: number): V => round(at[j]!, turn + (i / 4 - 0.5) * (j ? 1.9 : 1.3), rows[j]!, 0.02 + j * 0.004); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) two(m, [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)], j === 3 ? mix(red, '#f0e0c0', 0.25) : red); } const q = round(at[1]!, 0, mid, 0.035); m.at(q[0], q[1], q[2], () => m.face([[0, -0.045, 0], [0.026, 0, 0], [0, 0.045, 0], [-0.026, 0, 0]], '#e8c86a')); });
  }
  // ---- 身上 ----
  const sh = neck - 0.035 * k, top = ring(sh - 0.03), bust = ring(mid), waist = ring(hips + 0.07 * k), belly = ring(chest);
  const strap = (m: Mason, s: number, col: string, wide = 0.03) => { // 斜背帶：從一邊肩膀繞到另一邊腰
    const n = 14, P = (i: number, e: number): V => { const a = (i / n) * 6.283, t = 0.5 - 0.5 * Math.cos(a), yy = sh + 0.03 - t * (sh - hips - 0.02) + e * wide * 0.5, q = ring(yy), x = s * (0.1 * k - t * (0.1 * k + q.h)), f = Math.sin(a) > 0; return [x, yy, (f ? q.f : q.b) * Math.max(0.12, Math.sqrt(Math.max(0, 1 - (x / (q.h + 0.03)) ** 2))) + (f ? 0.016 : -0.016)]; };
    for (let i = 0; i < n; i++) two(m, [P(i, -1), P(i + 1, -1), P(i + 1, 1), P(i, 1)], col);
  };
  const pack = (m: Mason) => m.at(0, mid - 0.12 * k, bust.b - 0.07 * k, () => { const s = k; m.box(0, 0, 0, 0.27 * s, 0.34 * s, 0.14 * s, hide, 0.05, 'fblrtd'); m.box(0, 0.12 * s, -0.01, 0.29 * s, 0.13 * s, 0.17 * s, mix(hide, '#f0d0a0', 0.15), 0, 'fblrtd'); m.box(0, -0.07 * s, -0.085 * s, 0.18 * s, 0.13 * s, 0.05 * s, mix(hide, '#201820', 0.15), 0, 'blrtd'); m.at(0, 0.235 * s, 0, () => m.lathe([[0.001, -0.17 * s], [0.06 * s, -0.17 * s], [0.06 * s, 0.17 * s], [0.001, 0.17 * s]], (_, j) => (j % 2 ? cloth : cloth2), 9), 0, 0, Math.PI / 2); if (r.next() < 0.5) m.at(0.17 * s, -0.08 * s, 0, () => m.lathe([[0.03, -0.08], [0.045, 0], [0.02, 0.06], [0.02, 0.08], [0.001, 0.08]], '#a8803c', 8)); });
  const straps = (m: Mason) => { for (const s of [-1, 1]) m.tube([[s * 0.085 * k, sh + 0.03, top.b - 0.01], [s * 0.09 * k, sh + 0.055, 0], [s * 0.09 * k, mid + 0.02, bust.f + 0.014], [s * 0.11 * k, chest - 0.02, belly.f * 0.72 + 0.012], [s * 0.13 * k, chest - 0.03, belly.b * 0.6]], 0.011, mix(hide, '#201820', 0.2), 4); };
  const cape = (m: Mason, len: number) => { const n = 8, rows = 4, P = (i: number, j: number): V => { const a = Math.PI + (i / n - 0.5) * 2.9, t = j / rows, q = { f: top.f + 0.02, b: bust.b - 0.02 - t * 0.07, h: 0.155 * k + t * 0.045 }, p = round(q, a, sh + 0.05 * (1 - t) - t * len + (i % 2) * 0.012 * t, 0.012 + (i % 2) * 0.014 * t); if (!j) { p[0] *= 0.55; p[2] *= 0.62; } return p; }; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const w0 = (j / rows) * 0.35, w1 = ((j + 1) / rows) * 0.35; two(m, [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)], j === rows - 1 ? cloth2 : cloth, [w1, w1, w0, w0]); } m.at(0, sh + 0.02, top.f + 0.03, () => m.lathe([[0.001, -0.02], [0.02, 0], [0.001, 0.02]], '#d8a84a', 7)); };
  const basket = (m: Mason) => m.at(0, chest - 0.14 * k, bust.b - 0.11 * k, () => { m.lathe([[0.09 * k, 0], [0.14 * k, 0.32 * k], [0.15 * k, 0.33 * k], [0.13 * k, 0.33 * k], [0.12 * k, 0.28 * k], [0.001, 0.28 * k]], (i, j) => (i > 3 ? '#4a3a2c' : (i + j) % 2 ? '#c9a060' : '#a8803c'), 10); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.05 + (i % 3) * 0.025; m.at(Math.cos(a) * q, 0.3 * k, Math.sin(a) * q, () => m.lathe([[0.001, 0], [0.035, 0.03], [0.001, 0.09 + (i % 3) * 0.03]], r.pick(['#7f9a4a', '#a8b84a', '#c98ac0', '#e8c050']), 5)); } });
  const job = c.job, roll = r.next();
  if (kid) { if (roll < 0.35) put('chest', (m) => cape(m, 0.3 * k)); else if (roll < 0.6) put('chest', (m) => m.at(0, mid, bust.b - 0.03, () => { m.box(0, 0.02, 0, 0.035, 0.42, 0.02, '#c9a060', 0, 'fblrtd'); m.box(0, 0.1, 0, 0.12, 0.03, 0.025, '#a8452f', 0, 'fblrtd'); }, 0, 0, 0.6)); }
  else if (job === 'climber' || (job === 'carrier' && roll < 0.6) || (roll < 0.08 && job !== 'guard')) put('chest', (m) => { pack(m); straps(m); });
  else if (job === 'gardener' || job === 'herbalist' || (job === 'vendor' && roll < 0.5) || (roll > 0.94 && job !== 'guard')) put('chest', (m) => { basket(m); straps(m); });
  else if ((job === 'scholar' || job === 'lampkeeper' ? roll < 0.8 : job === 'guard' ? roll < 0.6 : roll < 0.3) && !['climber', 'dengsui'].includes(c.look)) put('chest', (m) => cape(m, (job === 'guard' ? 0.52 : r.range(0.3, 0.5)) * k));
  else if (roll < 0.6 && !['climber', 'dengsui'].includes(c.look)) { const s = r.next() < 0.5 ? -1 : 1; put('chest', (m) => strap(m, s, mix(hide, '#201820', 0.15))); put('hips', (m) => m.at(-s * (waist.h + 0.05), hips - 0.03, 0.0, () => { m.box(0, 0, 0, 0.08, 0.19 * k, 0.24 * k, hide, 0.04, 'fblrtd'); m.box(-s * 0.045, 0.03, 0, 0.015, 0.13 * k, 0.25 * k, mix(hide, '#f0d0a0', 0.15), 0, 'fblrtd'); m.box(-s * 0.056, -0.02, 0, 0.012, 0.03, 0.03, '#d8a84a', 0, 'fblrtd'); })); }

  if (c.fellow) { rig(c, c.fellow, { k, hips, chest, mid, neck, waist, bust, ey, put }); return; }
  // ---- 腰 ----
  const w = r.next(), craft = job === 'smith' || job === 'mason' || job === 'baker';
  if (kid || (!craft && w < 0.35)) return;
  put('hips', (m) => {
    const yy = hips + 0.06 * k;
    const side = r.next() < 0.5 ? -1 : 1, x = side * (waist.h + 0.03);
    if (craft || w < 0.55) m.at(x, yy - 0.1, 0.02, () => { m.box(0, 0, 0, 0.022, 0.24, 0.022, '#8a6142', 0, 'fblrtd'); m.box(0, 0.12, 0, 0.035, 0.045, 0.1, IRON, 0, 'fblrtd'); }, 0, 0.1);
    else if (w < 0.8) { m.at(x * 0.85, yy - 0.06, waist.f * 0.6, () => m.lathe([[0.001, -0.06], [0.045, -0.035], [0.04, 0.01], [0.018, 0.035], [0.028, 0.05]], hide, 8)); m.at(-x * 0.95, yy - 0.07, 0.03, () => { for (let i = 0; i < 3; i++) m.box((i - 1) * 0.008, -0.02 - i * 0.008, (i - 1) * 0.018, 0.006, 0.07, 0.012, '#c9a24a', 0, 'fblrtd'); }); }
    else m.at(x * 0.8, yy - 0.02, waist.f * 0.7, () => { for (const q of [-0.02, 0.02]) two(m, [[q - 0.02, -0.2, 0.02], [q + 0.02, -0.17, 0.02], [q * 0.3 + 0.012, 0, 0], [q * 0.3 - 0.012, 0, 0]], cloth, [0.3, 0.3, 0, 0]); });
  });
}
