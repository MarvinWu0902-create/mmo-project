import { beyond, biome, type Biome, CAPS, CARDS, canal, DRAFTS, GROVE, land, landAt, march, meadowy, noise, opened, plot, RING, ROOTS, SHAPES, SHROOMS, SIZE, spanned, TOWER, trail, WATER, wellAt, wild, type Shape, type Tree, WILDS, type Wilds } from '@hengmu/core';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { many, toon, water } from '../look.ts';
import { crossings } from './crossview.ts';
import { blade, FLORA, type Flora, spotAt } from './flora.ts';
import { shape } from './gear.ts';
import { GUST, landGround, lay } from './landground.ts';
import { CUTS, type RockForm, ROCKS } from './landtrees.ts';
import { mix, type Mason, type V } from './masonry.ts';

const C = 60, X0 = -440, Z0 = -580, N = 18, TAU = Math.PI * 2;
/** 近處到遠處三級：每邊幾格、看多遠。 */
const LEVEL = [{ n: 40, far: 78 }, { n: 16, far: 215 }, { n: 6, far: 1e9 }];
const col = (c: string) => new THREE.Color(c);
const P = { trail: col('#c2a06a'), rim: col('#a89a94'), sand: col('#a8905e') } as const;
/** 身分證上的顏色先換成算得動的。 */
const HUE = Object.fromEntries(WILDS.map((l) => { const g = CARDS[l].ground; return [l, { flat: g.flat.map(([a, b]) => [col(a), col(b)] as const), steep: g.steep.map(col), wet: col(g.wet) }]; })) as unknown as Record<Wilds, { flat: (readonly [THREE.Color, THREE.Color])[]; steep: THREE.Color[]; wet: THREE.Color }>;
/** 小路用當地的土：草原是踩白的，密林是落葉色，髓道山是磨亮的心材。 */
const PATH: Record<Wilds, THREE.Color> = { meadow: P.trail, forest: col('#8a6a42'), marsh: col('#857a62'), high: col('#e0b48c'), ruin: col('#b8b8ac'), pith: col('#94707c'), curl: col('#a88470'), honey: col('#f0c070') };
/** 年輪壁四面的底色：北偏紫灰、東偏暖、南潮濕偏藍、西偏綠。 */
const SIDE = [col('#a0929c'), col('#c0a086'), col('#8c949c'), col('#9c9c80')];
const OTHERS = ['forest', 'marsh', 'high', 'ruin', 'pith', 'curl', 'honey'] as const;
const T = new THREE.Color(), U = new THREE.Color(), K = new THREE.Color();
/** 這一點的地表顏色。how 有給的話，順便記下地貌與小路，讓地面材質畫花樣。 */
export function tint(x: number, z: number, h: number, slope: number, out: THREE.Color, how?: { b: Biome; path: number }): THREE.Color {
  const b = biome(x, z), q = 0.5 + 0.5 * noise(x / 26 + 3, z / 26), g = 0.5 + 0.5 * noise(x / 7, z / 7 + 8), n = plot(x, z), v = q * 0.55 + g * 0.45;
  // 每片地有三種小區塊，交界處混在一起
  const flat = (l: Wilds, to: THREE.Color) => { const c = HUE[l].flat, [m0, m1] = c[n.i]!; to.copy(m0).lerp(m1, v); if (n.k < 1) { K.copy(c[0]![0]).lerp(c[1]![0], 0.34).lerp(c[2]![1], 0.33); to.lerp(K, (1 - n.k) * 0.6); } return to; };
  flat('meadow', out); let way = P.trail; const cliff: [THREE.Color[], number][] = [[HUE.meadow.steep, 1]];
  for (const l of OTHERS) { const w = b[l]; if (w > 0) { out.lerp(flat(l, T), w); cliff.push([HUE[l].steep, w]); if (w > 0.5) way = PATH[l]; } }
  if (h < WATER + 0.7) { const mud = HUE[landAt(x, z) as Wilds]?.wet ?? P.sand; out.lerp(h < WATER + 0.1 ? T.copy(mud).multiplyScalar(0.8) : mud, THREE.MathUtils.smoothstep(WATER + 0.7 - h, 0, 0.5) * 0.8); }
  const t = trail(x, z), path = t < 3 && !spanned(x, z) ? 1 - THREE.MathUtils.smoothstep(t + 0.7 * noise(x / 2.2, z / 2.2), 0.9, 2.4) : 0; if (path) out.lerp(way, path * 0.85);
  const mm = march(x, z); if (mm < 11) out.lerp(P.trail, (1 - THREE.MathUtils.smoothstep(mm + 2.2 * noise(x / 4, z / 4), 5, 10)) * 0.5 * (1 - b.honey * 0.7));
  const s = THREE.MathUtils.smoothstep(slope, 0.72, 1.15) * (1 - 0.8 * path);
  if (s > 0) { const ring = 0.5 + 0.5 * Math.sin(h * 1.7 + 2.2 * noise(x / 18, z / 18)); for (const [c, w] of cliff) { U.copy(c[0]!).lerp(ring > 0.5 ? c[2]! : c[1]!, Math.abs(ring - 0.5) * 1.5); if (w === 1 && c === HUE.meadow.steep) T.copy(U); else T.lerp(U, w); } out.lerp(T, s); }
  // 年輪壁越高越淡，看起來才遠；四面的底色不同
  const dx = x - RING.x, dz = z - RING.z, rim = Math.hypot(dx, dz); if (rim > RING.r - 30) { const e = dx / rim, d = dz / rim; T.setRGB(0, 0, 0); const side = [Math.max(0, -d) ** 2, Math.max(0, e) ** 2, Math.max(0, d) ** 2, Math.max(0, -e) ** 2]; side.forEach((w, i) => T.add(U.copy(SIDE[i]!).multiplyScalar(w))); out.lerp(T, THREE.MathUtils.smoothstep(rim, RING.r - 30, RING.r + 10) * (0.4 + 0.4 * THREE.MathUtils.smoothstep(h, 10, 130))); }
  // 花樣到壁腳為止，不爬上年輪壁
  if (how) { how.b = b; how.path = Math.max(path, 1.25 * THREE.MathUtils.smoothstep(rim, RING.r - 34, RING.r - 12)); } return out;
}

/** 最粗的那一級也要看得出輪廓：平地每邊 6 格，丘與崖 12 格，又細又陡的石柱 24 格。 */
const FINE = [6, 12, 24];
interface Chunk { i: number; j: number; x: number; z: number; id: number; mesh: THREE.Mesh | null; level: number; /** 最粗那一級的高度表。 */ n: number; h: Float32Array }
interface Layer { /** 只在這片地附近才算；空著就是到處都有。 */ land: Wilds | null; mesh: THREE.InstancedMesh[]; cell: number; near: number; far: number; max: number; low: boolean; cache: Map<number, Bit | null>; make(i: number, j: number): Bit | null; last: THREE.Vector3 }
interface Bit { m: THREE.Matrix4; c: THREE.Color; x: number; y: number; z: number; k: number }

/** 城外的世界：地形、水、巨根、蕈傘、樹林、草與氣流。遠處用粗略的形狀，走近才換成細的。 */
export class WildView {
  readonly root = new THREE.Group();
  private readonly chunks: Chunk[] = [];
  private coarse!: THREE.BatchedMesh;
  private readonly mat: THREE.MeshToonMaterial;
  private readonly trees: { kind: string; list: Tree[]; near: THREE.InstancedMesh[]; mid: THREE.InstancedMesh[]; far: THREE.InstancedMesh }[] = [];
  private readonly layers: Layer[] = [];
  private readonly leaves: THREE.InstancedMesh;
  private readonly stuff = new THREE.Group();
  private readonly treeAt = new THREE.Vector3(1e9, 0, 0);
  private t = 0;
  constructor(parent: THREE.Object3D, sets: GLTF[], private readonly low: boolean) {
    this.mat = landGround(low); parent.add(this.root); this.root.add(this.stuff);
    this.land(); this.lake(); this.roots(); this.solids(); this.stuff.add(crossings(low)); this.tower(); this.woods(sets); this.meadow();
    const leaf = shape((m) => { const q: V[] = [[0, 0, -0.16], [0.07, 0.02, 0], [0, 0, 0.2], [-0.07, 0.02, 0]]; m.face(q, '#ffffff'); m.face([...q].reverse(), '#ffffff'); }, 1, false).children[0] as THREE.Mesh;
    this.leaves = new THREE.InstancedMesh(leaf.geometry, many.glow, low ? 120 : 320); this.leaves.frustumCulled = false; this.leaves.count = 0;
    this.leaves.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array((low ? 120 : 320) * 3).fill(1), 3); this.root.add(this.leaves);
  }

  // ---- 地形 ----
  private geometry(cx: number, cz: number, level: number, n = LEVEL[level]!.n): THREE.BufferGeometry {
    const s = C / n, W = n + 3, h = new Float32Array(W * W), p: number[] = [], nn: number[] = [], c: number[] = [], lo: number[] = [], la: number[] = [], how = { b: biome(cx, cz), path: 0 }, ix: number[] = [], skirt = [1.2, 3, 9][level]!;
    const at = (x: number, z: number) => { if (beyond(x, z) > 0) return level === 2 ? (wellAt(x, z, 1)?.y ?? wild(x, z)) : wild(x, z); const d = Math.min(x - SIZE.x0 + 1, SIZE.x1 + 1 - x, z - SIZE.z0 + 1, SIZE.z1 + 1 - z); return d > 3 ? -9 : land(x, z) - 0.35 - (Math.abs(x - canal(z)) < 9 ? 5 : 0); };
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) h[j * W + i] = at(cx + (i - 1) * s, cz + (j - 1) * s);
    const o = new THREE.Color(), put = (i: number, j: number, drop: number) => {
      const k = (j + 1) * W + i + 1, x = cx + i * s, z = cz + j * s, gx = (h[k + 1]! - h[k - 1]!) / (2 * s), gz = (h[k + W]! - h[k - W]!) / (2 * s), l = Math.hypot(gx, 1, gz);
      p.push(x, h[k]! - drop, z); nn.push(-gx / l, 1 / l, -gz / l); tint(x, z, h[k]!, Math.hypot(gx, gz), o, how); lay(how.b, meadowy(how.b), how.path, la); c.push(o.r, o.g, o.b); lo.push(THREE.MathUtils.clamp(-0.7 * noise(x / 8, z / 8 + 3) - 0.5 * noise(x / 31 + 9, z / 31), -1, 1));
    };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) put(i, j, 0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; if ((i + j) % 2) ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); else ix.push(a, a + n + 1, a + n + 2, a, a + n + 2, a + 1); }
    // 裙邊：遮住不同精細度之間的縫
    const edge = (f: (k: number) => [number, number], flip: boolean) => { const b = p.length / 3; for (let k = 0; k <= n; k++) { const [i, j] = f(k); put(i, j, 0); put(i, j, skirt); } for (let k = 0; k < n; k++) { const a = b + k * 2; if (flip) ix.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); else ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } };
    edge((k) => [k, 0], true); edge((k) => [k, n], false); edge((k) => [0, k], false); edge((k) => [n, k], true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('hollow', new THREE.Float32BufferAttribute(lo, 1)); for (const [n9, o9] of [['landA', 0], ['landB', 4]] as const) { const q = new Uint8Array((la.length / 8) * 4); for (let i = 0; i < la.length / 8; i++) for (let k = 0; k < 4; k++) q[i * 4 + k] = la[i * 8 + o9 + k]!; g.setAttribute(n9, new THREE.BufferAttribute(q, 4, true)); } g.setIndex(ix); if (level === 2) g.userData.h = h;
    return g;
  }
  private land(): void {
    const list: { geo: THREE.BufferGeometry; c: Chunk }[] = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = X0 + i * C, z = Z0 + j * C, inside = x > SIZE.x0 + 2 && x + C < SIZE.x1 - 2 && z > SIZE.z0 + 2 && z + C < SIZE.z1 - 2, gone = Math.hypot(Math.max(x - RING.x, 0, RING.x - x - C), Math.max(z - RING.z, 0, RING.z - z - C)) > RING.r + 60;
      if (inside || gone) continue;
      const n = FINE[this.craggy(x, z)]!, geo = this.geometry(x, z, 2, n); list.push({ geo, c: { i, j, x, z, id: 0, mesh: null, level: 2, n, h: geo.userData.h as Float32Array } });
    }
    const b = (this.coarse = new THREE.BatchedMesh(list.length, list.reduce((a, q) => a + q.geo.getAttribute('position').count, 0), list.reduce((a, q) => a + q.geo.index!.count, 0), this.mat));
    b.sortObjects = false; b.frustumCulled = false; b.receiveShadow = false; this.root.add(b);
    for (const q of list) { q.c.id = b.addInstance(b.addGeometry(q.geo)); q.geo.dispose(); this.chunks.push(q.c); this.tile.set(q.c.i * 64 + q.c.j, q.c); }
  }
  private readonly tile = new Map<number, Chunk>();
  /** 這一塊用粗格子會差多少：拿格子中央的真實高度與四角平均來比。 */
  private craggy(x: number, z: number): 0 | 1 | 2 {
    const n = 6, s = C / n, W = n + 1, h = new Float32Array(W * W), at = (a: number, b: number) => wellAt(a, b, 1)?.y ?? wild(a, b); let e = 0;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) h[j * W + i] = at(x + i * s, z + j * s);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = x + (i + 0.5) * s, v = z + (j + 0.5) * s, k = j * W + i; if (beyond(u, v) < 3 || Math.hypot(u - RING.x, v - RING.z) > RING.r - 24) continue; e = Math.max(e, Math.abs(at(u, v) - (h[k]! + h[k + 1]! + h[k + W]! + h[k + W + 1]!) / 4)); }
    return e > 4.2 ? 2 : e > 0.9 ? 1 : 0;
  }
  /** 遠景的地面在這一點多高。東西放在粗地形上時要跟著它，不然會浮在半空。 */
  private rough(c: Chunk, x: number, z: number): number { const W = c.n + 3, s = C / c.n, fx = (x - c.x) / s + 1, fz = (z - c.z) / s + 1, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, q = (a: number, b: number) => c.h[(j + b) * W + i + a]!; return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; }
  /** 站在遠景上的東西要往下沉多少。 */
  private sunk(x: number, z: number): number { const c = this.tile.get(Math.floor((x - X0) / C) * 64 + Math.floor((z - Z0) / C)); return c?.level === 2 ? Math.min(0, this.rough(c, x, z) - wild(x, z)) : 0; }
  /** 一次只蓋一塊，走路時不會卡。回傳是否還有沒蓋好的。 */
  private tiles(eye: THREE.Vector3): boolean {
    let todo: Chunk | null = null, best = 1e9, to = 2;
    for (const c of this.chunks) {
      const d = Math.hypot(Math.max(c.x - eye.x, 0, eye.x - c.x - C), Math.max(c.z - eye.z, 0, eye.z - c.z - C)), k = this.low ? 0.6 : 1;
      let want = d < LEVEL[0]!.far * k ? 0 : d < LEVEL[1]!.far * k ? 1 : 2;
      if (want > c.level && d < LEVEL[c.level]!.far * k * 1.15) want = c.level;
      if (want !== c.level && d < best) { best = d; todo = c; to = want; }
    }
    if (!todo) return false;
    if (todo.mesh) { this.root.remove(todo.mesh); todo.mesh.geometry.dispose(); todo.mesh = null; }
    if (to < 2) { const m = new THREE.Mesh(this.geometry(todo.x, todo.z, to), this.mat); m.receiveShadow = to === 0; m.matrixAutoUpdate = false; this.root.add(m); todo.mesh = m; }
    if ((to === 2) !== (todo.level === 2)) { this.treeAt.x = 1e9; this.seat = true; }
    todo.level = to; this.coarse.setVisibleAt(todo.id, to === 2);
    return true;
  }
  warm(eye: THREE.Vector3): void { for (let i = 0; i < 90 && this.tiles(eye); i++); this.treeAt.x = 1e9; for (const l of this.layers) l.last.x = 1e9; this.update(0, eye, 0, 0.2); }
  private lake(): void {
    const mat = water(), quad = (x0: number, x1: number, z0: number, z1: number) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, WATER, (z0 + z1) / 2), n = g.getAttribute('position').count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const m = new THREE.Mesh(g, mat); m.name = 'lake'; this.stuff.add(m); };
    const a = SIZE.z0 - 4, b = SIZE.z1 + 4; quad(40, 170, -340, a); quad(40, 170, b, 210); quad(-120, 340, 210, 440);
  }

  // ---- 巨根 ----
  private roots(): void {
    const g = shape((m) => ROOTS.forEach((r, ri) => {
      const pts = r.pts.map((p) => new THREE.Vector3(...p)), curve = new THREE.CatmullRomCurve3(pts), len = curve.getLength(), rows = Math.round(len / (r.r0 > 3 ? 2.4 : 1.2)), n = r.r0 > 3 ? 16 : 10, fr = curve.computeFrenetFrames(rows, false);
        const ring = (j: number): V[] => { const t = j / rows, c = curve.getPointAt(t), rad = r.r0 + (r.r1 - r.r0) * t, T0 = fr.tangents[j]!, S = new THREE.Vector3(T0.z, 0, -T0.x).normalize(), U = new THREE.Vector3().crossVectors(S, T0).negate(); if (U.y < 0) U.negate(); return Array.from({ length: n }, (_, i): V => { const a = (i / n) * TAU, k = rad * (1 + 0.045 * Math.sin(a * 5 + t * 21 + ri) + 0.03 * Math.sin(a * 3 - t * 37)) * (Math.sin(a) > 0.6 ? 0.985 : 1.02); return [c.x + S.x * Math.cos(a) * k + U.x * Math.sin(a) * k, c.y + S.y * Math.cos(a) * k + U.y * Math.sin(a) * k, c.z + S.z * Math.cos(a) * k + U.z * Math.sin(a) * k]; }); };
        let a = ring(0);
        for (let j = 0; j < rows; j++) {
          const b = ring(j + 1);
          for (let i = 0; i < n; i++) { const up = Math.sin(((i + 0.5) / n) * TAU), e = (i + 1) % n, q = noise(j * 0.21 + ri * 9, i * 0.7), moss = up * 0.9 + q * 0.7 > 0.55, streak = (Math.sin(i * 12.9 + ri) * 0.5 + 0.5) * 0.7 + 0.3 * (0.5 + 0.5 * noise(j * 0.6, i * 3 + ri)), c = moss ? mix('#8a8f42', '#64783a', 0.5 + 0.5 * noise(j * 0.35 + 40, i)) : mix('#8a674e', '#5a4038', streak); m.face([a[i]!, a[e]!, b[e]!, b[i]!], c); }
          a = b;
        }
        // 垂下來的細根
        if (r.r0 > 3) for (let j = 2; j < rows; j += 2) { const t = j / rows, c = curve.getPointAt(t), rad = r.r0 + (r.r1 - r.r0) * t, h = c.y - rad - wild(c.x, c.z); if (h < 5 || m.r.next() < 0.4) continue; const l = Math.min(h - 3, m.r.range(2, 8)), x = c.x + m.r.range(-0.6, 0.6) * rad, z = c.z + m.r.range(-0.6, 0.6) * rad, y = c.y - rad * 0.75; for (const s of [-1, 1]) m.face((s > 0 ? [[x - 0.13, y, z], [x + 0.13, y, z], [x + 0.2, y - l, z + 0.3]] : [[x + 0.13, y, z], [x - 0.13, y, z], [x + 0.2, y - l, z + 0.3]]) as V[], '#7a6a44', 0.1, 'toon', [0, 0, 0.9]); }
        // 沿著根流動的琥珀脈，入夜後看得很遠
        for (const s of [0.16, 0.84]) for (let j = 0; j < rows; j++) { if (m.r.next() < 0.22) continue; const A = ring(j), B = ring(j + 1), i = Math.floor(s * n * 0.5) + (s > 0.5 ? 1 : 0), o = curve.getPointAt((j + 0.5) / rows), p = [A[i]!, A[(i + 1) % n]!, B[(i + 1) % n]!, B[i]!].map((v) => new THREE.Vector3(...v)), L = (q: THREE.Vector3, w: THREE.Vector3, k: number) => q.clone().lerp(w, k), out = (v: THREE.Vector3): V => { const d = v.clone().sub(o).normalize().multiplyScalar(0.03); return [v.x + d.x, v.y + d.y, v.z + d.z]; }; m.face([out(L(p[0]!, p[1]!, 0.44)), out(L(p[0]!, p[1]!, 0.56)), out(L(p[3]!, p[2]!, 0.56)), out(L(p[3]!, p[2]!, 0.44))], '#ffb040', 0.1, 'glow'); }
    }), 30, true);
    for (const o of g.children) o.castShadow = false; this.stuff.add(g);
  }

  // ---- 蕈傘、巨石與石柱 ----
  private solids(): void {
    const g = shape((m) => {
      const cap = (x: number, z: number, r: number, t: number, flat: number, hot: boolean) => {
        const y = wild(x, z), top = hot ? ['#d8573a', '#e88a4a'] : ['#8a6a8f', '#b08a78'];
        m.at(x, y, z, () => {
          m.lathe([[r * (hot ? 0.36 : 0.3), -0.8], [r * 0.24, t * 0.4], [r * 0.2, t + r * flat * 0.3]], '#eadcc0', 10);
          m.at(0, t, 0, () => {
            m.lathe(Array.from({ length: 7 }, (_, i): [number, number] => { const a = (i / 6) * Math.PI * 0.5; return [Math.cos(a) * r + 0.001, Math.sin(a) * r * flat]; }), (i, j) => mix(top[j % 2]!, top[0]!, i * 0.15), 18);
            m.lathe([[r * 0.18, -r * flat * 0.1], [r * 0.7, -r * flat * 0.34], [r, 0]], '#f0dcb0', 18);
            for (let k = 0; k < (hot ? 11 : 6); k++) { const a = k * 2.4, q = 0.25 + (k % 4) * 0.17, h = Math.sqrt(Math.max(0, 1 - q * q)) * r * flat; m.at(Math.cos(a) * q * r, h, Math.sin(a) * q * r, () => m.lathe([[r * 0.1, -0.03], [r * 0.085, 0.05], [0.001, 0.07]], hot ? '#fff0c0' : '#e0c8a0', 7, 1, 1, hot ? 'glow' : 'toon')); }
          });
        });
      };
      for (const [x, z, r, t] of CAPS) cap(x, z, r, t, 0.42, true);
      for (const [x, z, r, t] of SHROOMS) cap(x, z, r, t, 0.34, false);
      for (const s of SHAPES) if (s.kind === 'pillar') this.pillar(m, s);
    }, 71, true);
    for (const o of g.children) o.castShadow = o.name !== 'ink' && !this.low; this.stuff.add(g);
    // 石頭的長相跟著地走：草原與密林是圓的、高地是一層一層的、遺跡是切過的、蜜階是滴成的、捲皮谷是樹瘤
    const rocks = SHAPES.filter((s) => s.kind === 'rock').map((s) => { const l = landAt(s.a[0], s.a[2]); return { s, land: (l === 'deep' ? 'meadow' : l) as Wilds }; }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(0, 1, 0), hue = new THREE.Color();
    for (const form of Object.keys(ROCKS) as RockForm[]) {
      const list = rocks.filter((r) => CARDS[r.land].rock.form === form); if (!list.length) continue;
      const geo = form === 'round' ? this.boulder() : (shape(ROCKS[form], 3, false).children[0] as THREE.Mesh).geometry, inst = new THREE.InstancedMesh(geo, many.toon, list.length); inst.userData.list = list; inst.name = `rock-${form}`;
      list.forEach((r, i) => inst.setColorAt(i, hue.set(mix(...CARDS[r.land].rock.hue, (i * 0.37) % 1)))); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; this.stuff.add(inst); this.rocks.push(inst);
    }
    this.settle = () => { this.seat = false; for (const inst of this.rocks) { (inst.userData.list as typeof rocks).forEach(({ s }, i) => inst.setMatrixAt(i, M.compose(new THREE.Vector3(s.a[0], s.a[1] + this.sunk(s.a[0], s.a[2]), s.a[2]), Q.setFromAxisAngle(A, (s.a[0] + s.a[2]) * 2.4), new THREE.Vector3(s.ra, s.ra * s.flat!, s.ra)))); inst.instanceMatrix.needsUpdate = true; } }; this.settle();
  }
  /** 圓石：頂上偏青，像長了一層薄苔。 */
  private boulder(): THREE.BufferGeometry {
    const geo = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), p = geo.getAttribute('position'), cc = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.1 * Math.sin(p.getX(i) * 5 + p.getY(i) * 7) * Math.cos(p.getZ(i) * 6); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, c = y > 0.45 ? [0.86, 1.04, 0.6] : i % 2 ? [1, 1, 1] : [0.86, 0.85, 0.88]; for (let k = 0; k < 3; k++) cc.set(c, (i + k) * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(cc, 3)); geo.deleteAttribute('uv'); geo.computeVertexNormals(); geo.setIndex(Array.from({ length: p.count }, (_, i) => i)); return geo;
  }
  private pillar(m: Mason, s: Shape): void {
    const a = new THREE.Vector3(...s.a), b = new THREE.Vector3(...s.b), d = b.clone().sub(a), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q, 'YXZ'), n = Math.max(1, Math.round(l / 1.5));
    m.at(a.x, a.y, a.z, () => { for (let i = 0; i < n; i++) { const c = mix(['#c4b6a0', '#bcae9a', '#b6a690'][i % 3]!, '#8a9460', m.r.next() * 0.35), r = s.ra * m.r.range(0.95, 1.03); m.lathe([[0.001, (i * l) / n], [r, (i * l) / n + 0.03], [r, ((i + 1) * l) / n - 0.05], [0.001, ((i + 1) * l) / n]], (_, j) => (j % 2 ? c : mix(c, '#6a5a58', 0.1)), 12); } }, e.y, e.x, e.z);
  }
  /** 髓道：從山頂直通上環的中空巨木，面向城的一側有一扇關著的門。 */
  private tower(): void {
    const g = shape((m) => {
      const n = 26, rows = 34, H = TOWER.top - 40, ring = (j: number): V[] => Array.from({ length: n }, (_, i): V => { const t = j / rows, a = (i / n) * TAU, r = (TOWER.r - 5 * t) * (1 + 0.07 * Math.sin(a * 6 + t * 9) + 0.03 * Math.sin(t * 50)) * (1 + 0.5 * Math.max(0, 1 - t * 14)) * (1 + 1.6 * Math.max(0, t - 0.8) ** 1.5); return [TOWER.x + Math.cos(a) * r, 40 + t * H, TOWER.z + Math.sin(a) * r]; });
      let a = ring(0);
      for (let j = 0; j < rows; j++) { const b = ring(j + 1); for (let i = 0; i < n; i++) { const e = (i + 1) % n; m.face([a[i]!, b[i]!, b[e]!, a[e]!], mix(mix('#6a4f58', '#4f3c4a', m.r.next()), '#9a745e', (i + j) % 5 === 0 ? 0.4 : 0)); if ((i * 3 + j) % 13 === 0) { const q = [a[i]!, b[i]!].map((v): V => [TOWER.x + (v[0] - TOWER.x) * 1.006, v[1], TOWER.z + (v[2] - TOWER.z) * 1.006]), w = [a[e]!, b[e]!].map((v, k): V => q[k]!.map((u, c) => u + ((c === 1 ? v[1] : c === 0 ? TOWER.x + (v[0] - TOWER.x) * 1.006 : TOWER.z + (v[2] - TOWER.z) * 1.006) - u) * 0.12) as unknown as V); m.face([q[0]!, q[1]!, w[1]!, w[0]!], '#ffb648', 0, 'glow'); } } a = b; }
      const gy = 68, z = TOWER.z + TOWER.r * 1.32;
      m.at(TOWER.x, gy, z, () => { for (const s of [-1, 1]) { m.at(s * 7.2, 0, 0, () => m.lathe([[1.7, -4], [1.3, 9], [0.7, 14], [0.001, 15]], '#8a6a58', 8)); m.box(s * 5.8, 5.5, 0.2, 1.5, 13, 1.8, '#8a6a58', 0.05, 'flrt'); } m.box(0, 12.6, 0.2, 13.4, 1.8, 2, '#8a6a58', 0.04, 'flrtd'); });
    }, 5, false);
    for (const o of g.children) { o.castShadow = false; o.frustumCulled = false; } this.stuff.add(g);
  }

  // ---- 樹林 ----
  private woods(sets: GLTF[]): void {
    const kinds = [...new Set(GROVE.map((t) => t.kind))], cap = this.low ? [0, 46, 420] : [26, 190, 1100];
    for (const kind of kinds) {
      const list = GROVE.filter((t) => t.kind === kind), cut = CUTS[kind]; if (cut) { this.carve(kind, list, cut, cap[2]!); continue; }
      const parts = (lod: number, max: number, shadow: boolean) => { const out: THREE.InstancedMesh[] = [], node = sets[Math.min(lod, sets.length - 1)]!.scene.getObjectByName(kind); node?.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh || (me.material as THREE.Material).name !== 'toon') return; const m = new THREE.InstancedMesh(me.geometry, many.toon, Math.max(1, max)); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, max) * 3).fill(1), 3); this.stuff.add(m); out.push(m); }); return out; };
      const hue = { tree: ['#8fa044', '#6f8a3c'], pine: ['#4f7048', '#3f5f48'], maple: ['#d8803a', '#c05a30'], willow: ['#8fa850', '#748f42'], poplar: ['#a8b84a', '#8fa044'], birch: ['#dcc058', '#b8b04a'], blossom: ['#f4cdd0', '#eab4c0'] }[kind] ?? ['#8fa044', '#6f8a3c'];
      const puff = shape((m) => { m.lathe([[0.3, -0.3], [0.16, 3]], '#6a5040', 4); if (kind === 'pine') m.lathe([[1.7, 1.3], [1.0, 3.2], [0.001, 6.4]], (i, j) => hue[(i + j) % 2]!, 6); else if (kind === 'poplar') m.lathe([[0.3, 1.4], [0.85, 3.4], [0.6, 6], [0.001, 7.8]], (i, j) => hue[(i + j) % 2]!, 6); else m.lathe([[0.5, 2.5], [2.1, 3.3], [2.0, 4.5], [0.9, 5.8], [0.001, 6]], (i, j) => hue[(i + j) % 2]!, 7); }, 2, false).children[0] as THREE.Mesh;
      const far = new THREE.InstancedMesh(puff.geometry, many.toon, cap[2]!); far.frustumCulled = false; far.count = 0; this.stuff.add(far);
      this.trees.push({ kind, list, near: this.low ? [] : parts(0, cap[0]!, true), mid: parts(1, cap[1]!, !this.low), far });
    }
  }
  /** 用程式捏的樹：近處一種細的，遠處一種只剩輪廓的。 */
  private carve(kind: string, list: Tree[], cut: { full(m: Mason): void; far(m: Mason): void }, cap: number): void {
    const put = (make: (m: Mason) => void, max: number, shadow: boolean) => shape(make, 6, false).children.map((o) => { const me = o as THREE.Mesh, m = new THREE.InstancedMesh(me.geometry, me.material as THREE.Material, Math.max(1, max)); m.castShadow = shadow && me.material === many.toon; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; if (me.material === many.toon) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, max) * 3).fill(1), 3); m.name = `tree-${kind}`; this.stuff.add(m); return m; });
    this.trees.push({ kind, list, near: [], mid: put(cut.full, Math.min(list.length, this.low ? 30 : 90), !this.low), far: put(cut.far, Math.min(list.length, cap), false)[0]! });
  }
  private grove(eye: THREE.Vector3, yaw: number): void {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    for (const t of this.trees) {
      let a = 0, b = 0, f = 0;
      const sorted = t.list.map((q) => ({ q, d: Math.hypot(q.x - eye.x, q.z - eye.z) })).filter((o) => o.d < (this.low ? 330 : 620)).sort((u, v) => u.d - v.d);
      for (const { q, d } of sorted) {
        const front = ((q.x - eye.x) * fx + (q.z - eye.z) * fz) / (d || 1) > -0.25 || d < 26; if (!front) continue;
        M.compose(p.set(q.x, q.y + (d > 120 ? this.sunk(q.x, q.z) : 0), q.z), Q.setFromAxisAngle(A, (q.yaw * Math.PI) / 180), s.setScalar(q.s)); c.setHSL([0.07, 0.11, 0.2, 0.03][Math.floor(q.tint * 3.99)]!, 0.3 + q.tint * 0.25, 0.8 + ((q.tint * 7.3) % 1) * 0.18);
        if (!this.indoors && t.near.length && d < 18 + q.s * 5 && a < t.near[0]!.instanceMatrix.count) { for (const m of t.near) { m.setMatrixAt(a, M); m.setColorAt(a, c); } a++; }
        else if (!this.indoors && t.mid.length && d < (this.low ? 46 : 74 + q.s * 9) && b < t.mid[0]!.instanceMatrix.count) { for (const m of t.mid) { m.setMatrixAt(b, M); if (m.instanceColor) m.setColorAt(b, c); } b++; }
        else if (f < t.far.instanceMatrix.count) t.far.setMatrixAt(f++, M);
      }
      for (const [l, n] of [[t.near, a], [t.mid, b], [[t.far], f]] as const) for (const m of l) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    }
  }

  // ---- 草叢、花與各地專屬的植物 ----
  private layer(o: { land: Wilds | null; cell: number; far: number; max: number; solid?: boolean; gust?: boolean }, make: (m: Mason) => void, grow: (x: number, z: number, h: (k: number) => number) => { s: number; c: string; y?: number; yaw?: number; tall?: number } | null, name = 'reed'): void {
    const { cell, far, max } = o, g = shape(make, 9, false); if (!o.solid) for (const q of g.children) { const n = (q as THREE.Mesh).geometry.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.25, 1, n.getZ(i) * 0.25); }
    const mesh = g.children.map((q) => { const me = q as THREE.Mesh, m = new THREE.InstancedMesh(me.geometry, o.gust ? this.gusty() : me.material as THREE.Material, max); m.name = name; m.frustumCulled = false; m.count = 0; m.visible = false; m.receiveShadow = true; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); this.stuff.add(m); return m; });
    this.layers.push({ land: o.land, mesh, cell, near: 0, far, max, low: this.low, cache: new Map(), last: new THREE.Vector3(1e9, 0, 0), make: (i, j) => {
      const h = (k: number) => { const s = Math.sin(i * 91.7 + j * 271.3 + k * 53.1 + cell * 17) * 43758.5453; return s - Math.floor(s); }, x = (i + h(1)) * cell, z = (j + h(2)) * cell;
      if (beyond(x, z) < 2 || opened(x, z)) return null;
      const q = grow(x, z, h); if (!q) return null;
      const y = q.y ?? wild(x, z); return { x, y, z, k: 1, c: new THREE.Color(q.c), m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), q.yaw ?? h(7) * TAU), new THREE.Vector3(q.s, q.s * (q.tall ?? 0.8 + 0.4 * h(8)), q.s)) };
    } });
  }
  /** 草浪用的材質：和地面同一條式子，風推過去時草與地一起變亮。 */
  private gusty(): THREE.Material { const m = toon(undefined, `{ float gust = ${GUST.replaceAll('TIME', 'uClock')}; diffuseColor.rgb *= 0.9 + 0.32 * gust; }`); m.customProgramCacheKey = () => 'gust'; return m; }
  private meadow(): void {
    const k = this.low ? 0.5 : 1;
    this.layer({ land: null, cell: 2.6, far: 60 * k, max: this.low ? 160 : 560 }, (m) => {
      blade(m, 6, 1.9, 0.03, 0.3, 0.14);
      // 每一支穗都長在自己的莖上，擺動量只看高度，風再大也不會分家
      const c = m.parts.toon.c;
      for (const [x, z, t, r] of [[0.1, 0.03, 1.72, 0.036], [-0.09, 0.1, 1.5, 0.041], [0.0, -0.12, 1.32, 0.034]] as const) {
        const from = c.length / 4, p0 = m.parts.toon.p.length / 3, lx = x * 0.9, lz = z * 0.9, at = (y: number): V => [x + lx * (y / t) ** 2, y, z + lz * (y / t) ** 2];
        m.tube([at(-0.1), at(t * 0.5), at(t), at(t + 0.34)], [0.014, 0.011, 0.009, 0.003], '#b8b878', 3); const o = at(t); m.at(o[0], t - 0.13, o[2], () => m.lathe([[0.001, 0], [r, 0.035], [r, 0.23], [0.001, 0.27]], '#a87048', 6), 0, lz / t, -lx / t);
        for (let i = 0; from + i < c.length / 4; i++) c[(from + i) * 4 + 3] = 1 - 0.42 * Math.max(0, m.parts.toon.p[(p0 + i) * 3 + 1]!) / 1.9;
      }
    }, (x, z, h) => { const b = biome(x, z), y = wild(x, z), river = Math.abs(x - canal(z)); if (y > WATER + 0.5 || y < WATER - 0.75 || spanned(x, z) || h(3) > (b.marsh > 0.5 ? 0.34 : river < 16 ? 0.4 : 0)) return null; return { s: 0.8 + 0.5 * h(4), c: mix('#a8b060', '#7f9450', h(5)), y }; });
    for (const f of FLORA) this.sow(f, this.low ? 0.56 : 1);
  }
  private sow(f: Flora, k: number): void {
    const l = f.land as Wilds;
    this.layer({ land: l, cell: f.cell, far: f.far * k, max: f.max[this.low ? 1 : 0], solid: f.solid, gust: f.gust }, f.make, (x, z, h) => { const b = biome(x, z), w = l === 'meadow' ? meadowy(b) : b[l]; return w < 0.35 ? null : f.grow(x, z, h, spotAt(x, z, b, Math.min(1, w * 1.4))); }, f.kind);
  }
  /** 身邊有哪幾片地：只有這些地的植物需要算。 */
  private readonly around = new Set<Wilds>(); private readonly asked = new THREE.Vector3(1e9, 0, 0);
  private survey(eye: THREE.Vector3): void {
    if (this.asked.distanceToSquared(eye) < 25) return; this.asked.copy(eye); this.around.clear();
    for (const r of [0, 28, 56, 90]) for (let i = 0; i < (r ? 10 : 1); i++) { const b = biome(eye.x + Math.cos(i * 0.628) * r, eye.z + Math.sin(i * 0.628) * r); if (meadowy(b) > 0.2) this.around.add('meadow'); for (const l of OTHERS) if (b[l] > 0.2) this.around.add(l); }
  }
  private scatter(eye: THREE.Vector3, yaw: number): void {
    const M = new THREE.Matrix4(), S = new THREE.Vector3(), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    this.survey(eye);
    for (const l of this.layers) {
      if (l.land && !this.around.has(l.land)) { if (l.mesh[0]!.visible || l.last.x < 1e8) { for (const m of l.mesh) m.visible = false; l.last.x = 1e9; } continue; }
      if (l.last.distanceToSquared(eye) < (l.cell * 0.7) ** 2 && Math.abs(Math.atan2(Math.sin(l.near - yaw), Math.cos(l.near - yaw))) < 0.3) continue;
      l.last.copy(eye); l.near = yaw;
      const n = Math.ceil(l.far / l.cell), ci = Math.floor(eye.x / l.cell), cj = Math.floor(eye.z / l.cell); let k = 0;
      for (let r = 0; r <= n && k < l.max; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j += Math.abs(i) === r ? 1 : Math.max(1, 2 * r)) {
        if (k >= l.max) break;
        const key = (ci + i + 4096) * 8192 + cj + j + 4096; let q = l.cache.get(key);
        if (q === undefined) { q = l.make(ci + i, cj + j); l.cache.set(key, q); }
        if (!q) continue;
        const dx = q.x - eye.x, dz = q.z - eye.z, d = Math.hypot(dx, dz); if (d > l.far || (d > 7 && (dx * fx + dz * fz) / d < 0.2)) continue;
        const f = Math.min(1, (l.far - d) / (l.far * 0.25)); for (const m of l.mesh) { m.setMatrixAt(k, M.copy(q.m).scale(S.set(1, f, 1))); m.setColorAt(k, q.c); } k++;
      }
      for (const m of l.mesh) { m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
      if (l.cache.size > 24000) l.cache.clear();
    }
  }

  /** 氣流：葉子與光點沿著看不見的柱子往上轉。 */
  private drafts(eye: THREE.Vector3): void {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(); let k = 0; const max = this.leaves.instanceMatrix.count, each = this.low ? 26 : 46;
    const list = DRAFTS.map((d) => ({ d, q: Math.hypot(d[0] - eye.x, d[1] - eye.z) })).filter((o) => o.q < 420).sort((a, b) => a.q - b.q);
    for (const { d: [x, z, r, top], q } of list) for (let i = 0; i < each && k < max; i++) {
      const base = wild(x, z), h = top - base, u = (i * 0.618 + this.t * (0.07 + (i % 5) * 0.012) * (30 / h)) % 1, a = i * 2.4 + this.t * (1.1 + (i % 3) * 0.3), w = r * (0.25 + 0.6 * ((i * 0.37) % 1)) * (1 - 0.3 * u);
      M.compose(p.set(x + Math.cos(a) * w, base + u * h, z + Math.sin(a) * w), Q.setFromEuler(E.set(a * 1.7, a, this.t * 2 + i)), s.setScalar((1.1 + Math.min(3.2, q / 70)) * Math.min(1, u * 9, (1 - u) * 6))); this.leaves.setMatrixAt(k, M); this.leaves.setColorAt(k++, c.set(i % 3 ? '#e8a848' : '#fff0c8'));
    }
    this.leaves.count = k; this.leaves.visible = k > 0; this.leaves.instanceMatrix.needsUpdate = true; this.leaves.instanceColor!.needsUpdate = true;
  }
  private readonly rocks: THREE.InstancedMesh[] = []; private settle: () => void = () => {}; private seat = false;
  /** 人在城裡的平地上：城外只需要遠景。 */
  private indoors = false;
  private frame = 0; private turned = 9;
  update(dt: number, eye: THREE.Vector3, yaw: number, out: number): void {
    this.t += dt; this.frame++;
    const town = out < 0.01 && eye.y < 15; if (town !== this.indoors) { this.indoors = town; this.treeAt.x = 1e9; for (const r of this.rocks) r.visible = !town; for (const g of this.stuff.children) if (g.name === 'lake') g.visible = !town; else if (g instanceof THREE.Group) for (const o of g.children) if ((o as THREE.Mesh).material === many.line) o.visible = !town; }
    if (this.frame % 2 === 0) this.tiles(eye); if (this.seat && this.frame % 8 === 0) this.settle();
    if (this.treeAt.distanceToSquared(eye) > 16 || Math.abs(Math.atan2(Math.sin(this.turned - yaw), Math.cos(this.turned - yaw))) > 0.25) { this.treeAt.copy(eye); this.turned = yaw; this.grove(eye, yaw); }
    if (out > 0.01) { this.scatter(eye, yaw); this.drafts(eye); } else { for (const l of this.layers) for (const m of l.mesh) m.visible = false; if (this.frame % 3 === 0) this.drafts(eye); }
  }
}
