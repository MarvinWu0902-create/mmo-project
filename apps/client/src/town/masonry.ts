import { Rng } from '@hengmu/core';
import * as THREE from 'three';

export type V = [number, number, number];
export type Tag = 'toon' | 'glass' | 'clear' | 'glow';
const CACHE = new Map<string, THREE.Color>();
const rgb = (c: string): THREE.Color => CACHE.get(c) ?? CACHE.set(c, new THREE.Color(c)).get(c)!;
const MIX = new Map<string, string>();
/** 混色。 */
export function mix(a: string, b: string, t: number): string { const k = `${a}${b}${t.toFixed(2)}`; return MIX.get(k) ?? MIX.set(k, `#${new THREE.Color(a).lerp(rgb(b), t).getHexString()}`).get(k)!; }
interface Part { p: number[]; n: number[]; c: number[]; i: number[] }

/** 一邊移動座標一邊疊出形狀，最後輸出成幾何。 */
export class Mason {
  readonly parts: Record<Tag, Part> = { toon: { p: [], n: [], c: [], i: [] }, glass: { p: [], n: [], c: [], i: [] }, clear: { p: [], n: [], c: [], i: [] }, glow: { p: [], n: [], c: [], i: [] } };
  private m = new THREE.Matrix4();
  private readonly out = new THREE.Vector3();
  /** 整棟往旁邊歪多少。 */
  lean = 0;
  constructor(public r: Rng, readonly fine: boolean) {}
  /** 換一組亂數做事；裡面用掉多少次都不影響後面，所以中級與細級的窗戶花盆會一模一樣。 */
  fork(run: () => void): void { const keep = this.r; this.r = new Rng(keep.int(0, 1e9)); run(); this.r = keep; }
  /** 在新的座標裡做事：平移後繞 Y、X、Z 轉。 */
  at(x: number, y: number, z: number, run: () => void, ry = 0, rx = 0, rz = 0): void {
    const keep = this.m;
    this.m = keep.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
    run(); this.m = keep;
  }
  /** 放一個多邊形（逆時針朝外）。sway 為擺動量。 */
  face(pts: V[], color: string, jitter = 0, tag: Tag = 'toon', sway?: number[]): void {
    const q = this.parts[tag], base = q.p.length / 3, k = 1 + (jitter ? this.r.range(-jitter, jitter) : 0), c = rgb(color), w: V[] = pts.map((v) => { const o = this.out.set(...v).applyMatrix4(this.m); return [o.x + Math.max(0, o.y) * this.lean, o.y, o.z]; });
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < w.length; i++) { const a = w[i]!, b = w[(i + 1) % w.length]!; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    const l = Math.hypot(nx, ny, nz) || 1;
    w.forEach((v, i) => { q.p.push(...v); q.n.push(nx / l, ny / l, nz / l); q.c.push(c.r * k, c.g * k, c.b * k, 1 - (sway?.[i] ?? 0)); });
    for (let i = 2; i < w.length; i++) q.i.push(base, base + i - 1, base + i);
  }
  /** 以中心與尺寸放方塊；faces 可省略看不到的面（f 前 b 後 l 左 r 右 t 上 d 下）。 */
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string, jitter = 0, faces = 'flrtd', tag: Tag = 'toon'): void {
    const a = sx / 2, b = sy / 2, c = sz / 2, k = this.r.range(-jitter, jitter), col = jitter ? mix(color, k > 0 ? '#ffffff' : '#1a1016', Math.abs(k)) : color;
    const P = (i: number, j: number, l: number): V => [x + i * a, y + j * b, z + l * c];
    if (faces.includes('f')) this.face([P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], col, 0, tag);
    if (faces.includes('b')) this.face([P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)], col, 0, tag);
    if (faces.includes('l')) this.face([P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], col, 0, tag);
    if (faces.includes('r')) this.face([P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], col, 0, tag);
    if (faces.includes('t')) this.face([P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], col, 0, tag);
    if (faces.includes('d')) this.face([P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], col, 0, tag);
  }
  /** 牆面上的長條，由一點拉到另一點。 */
  strip(x0: number, y0: number, x1: number, y1: number, w: number, d: number, color: string, z = 0): void {
    const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0);
    this.at((x0 + x1) / 2, (y0 + y1) / 2, z, () => this.box(0, 0, d / 2, l, w, d, color, this.fine ? 0.07 : 0, this.fine ? 'flrtd' : 'f'), 0, 0, a);
  }
  /** 繞軸旋轉的形狀；rows 為 [半徑, 高度]。 */
  lathe(rows: [number, number][], color: string | ((i: number, j: number) => string), n = 10, sx = 1, sz = 1, tag: Tag = 'toon'): void {
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2, b = ((j + 1) / n) * Math.PI * 2, [r0, y0] = rows[i]!, [r1, y1] = rows[i + 1]!, P = (r: number, y: number, t: number): V => [Math.sin(t) * r * sx, y, Math.cos(t) * r * sz];
      const pts = r1 < 0.002 ? [P(r0, y0, a), P(r0, y0, b), P(r1, y1, a)] : r0 < 0.002 ? [P(r0, y0, a), P(r1, y1, b), P(r1, y1, a)] : [P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a)];
      this.face(pts, typeof color === 'string' ? color : color(i, j), 0.03, tag);
    }
  }
  /** 沿著點走的管子，粗細可變。 */
  tube(pts: V[], rad: number | number[], color: string, n = 5): void {
    const ring = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0.3, 0.2, 1).cross(d).normalize(), w = d.clone().cross(u), r = typeof rad === 'number' ? rad : rad[i]!; return Array.from({ length: n }, (_, k): V => { const t = (k / n) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; return [p[0] + u.x * c + w.x * s, p[1] + u.y * c + w.y * s, p[2] + u.z * c + w.z * s]; }); });
    for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < n; k++) this.face([ring[i]![k]!, ring[i]![(k + 1) % n]!, ring[i + 1]![(k + 1) % n]!, ring[i + 1]![k]!], color, 0.05);
  }
  geometry(tag: Tag): THREE.BufferGeometry | null {
    const q = this.parts[tag];
    if (!q.i.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.c), 4)); g.setIndex(q.i);
    return g;
  }
}
