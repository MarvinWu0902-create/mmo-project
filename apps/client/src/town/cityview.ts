import { canal, type City, type Home, type Placed, SIZE, zoneAt } from '@hengmu/core';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { earth, many, STYLES, toon, water } from '../look.ts';
import { raise } from './houses.ts';

interface Level { meshes: THREE.InstancedMesh[]; outlines: THREE.InstancedMesh[]; max: number; n: number }
interface Item { m: THREE.Matrix4; c: THREE.Color | null; x: number; y: number; z: number; r: number }
interface Pool { items: Item[]; levels: Level[]; cut: number[]; lit: boolean; range: number }

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();

/** 影子太小看不出來的道具。 */
const SMALL = new Set(['sack', 'sackopen', 'pot', 'pot2', 'bucket', 'basket', 'broom', 'stool', 'fruit', 'greens', 'crops', 'pennants', 'ladder', 'hatch', 'trough', 'parapet', 'firewood', 'wheel', 'hedge', 'hay']);
/** 同一種組件只送一次模型，再依距離分三級精細度顯示。 */
export class CityView {
  readonly root = new THREE.Group();
  private readonly pools: Pool[] = [];
  private sails: THREE.Object3D[] = [];
  private readonly sets: Record<string, GLTF[]>;
  private stage: { o: THREE.Group; full: THREE.Object3D; lite: THREE.Object3D }[] = [];
  /** 當天的街頭道具，依編號取用。 */
  readonly prop = new Map<string, THREE.Group>();
  /** 收起昨天的街頭道具，擺上今天的。 */
  today(list: readonly Placed[]): void {
    for (const s of this.stage) this.root.remove(s.o);
    this.stage = []; this.prop.clear();
    const make = (p: Placed, i: number): THREE.Object3D => {
      const g = new THREE.Group();
      for (const gltfs of Object.values(this.sets)) { const node = (gltfs[Math.min(i, gltfs.length - 1)]!).scene.getObjectByName(p.kind); if (!node) continue; node.traverse((q) => { const me = q as THREE.Mesh; if (!me.isMesh) return; const tag = (me.material as THREE.Material).name, mat = tag === 'glow' ? many.glow : tag === 'glass' ? many.glass : many.toon, o = new THREE.Mesh(me.geometry, mat); o.castShadow = mat === many.toon && i === 0 && !this.low; o.receiveShadow = mat === many.toon; g.add(o); if (mat === many.toon && i === 0) g.add(new THREE.Mesh(me.geometry, many.line)); }); return g; }
      throw new Error(`沒有模型 ${p.kind}`);
    };
    for (const p of list) { const o = new THREE.Group(), full = make(p, 0), lite = make(p, 1); o.add(full, lite); o.position.set(p.x, p.y, p.z); o.rotation.y = (p.yaw * Math.PI) / 180; o.scale.setScalar(p.s); this.root.add(o); this.stage.push({ o, full, lite }); this.prop.set(p.id!, o); }
  }
  private frame = 0; private yaw = 9; private last = new THREE.Vector3(1e9, 0, 0);
  shown = 0;
  /** 精細度倍率：跑不動時自動縮短各級的顯示距離。 */
  detail = 1;

  constructor(city: City, sets: Record<string, GLTF[]>, private readonly low: boolean) {
    const by = new Map<string, Placed[]>();
    for (const p of city.placed) (by.get(p.kind) ?? by.set(p.kind, []).get(p.kind)!).push(p);
    const rule: Record<string, { cut: number[]; r: number }> = low
      ? { decor: { cut: [3.5, 15], r: 1 }, trees: { cut: [7, 75], r: 2.5 }, marks: { cut: [26, 64, 190], r: 8 }, goods: { cut: [9, 34], r: 1 } }
      : { decor: { cut: [10, 24], r: 1 }, trees: { cut: [13, 125], r: 2.5 }, marks: { cut: [34, 100, 260], r: 8 }, goods: { cut: [14, 58], r: 1 } };
    this.sets = sets;
    for (const [group, gltfs] of Object.entries(sets)) {
      for (const node of [...gltfs[0]!.scene.children]) {
        const name = node.name, list = by.get(name);
        if (!list) continue;
        const items: Item[] = list.map((p) => {
          // 欄杆可以縮放長度，其他組件等比例
          const sx = p.kind === 'parapet' && p.tint ? p.tint : p.s;
          M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, (p.yaw * Math.PI) / 180), S.set(sx, p.s, p.s));
          const c = p.tint !== undefined && p.kind !== 'parapet' ? new THREE.Color().setHSL([0.07, 0.11, 0.2, 0.03][Math.floor(p.tint * 3.99)]!, 0.5 + p.tint * 0.3, 0.72 + ((p.tint * 7.3) % 1) * 0.26) : null;
          return { m: M.clone(), c, x: p.x, y: p.y, z: p.z, r: rule[group]!.r * Math.max(1, p.s) };
        });
        if (name === 'sails') {
          for (const p of list) { const o = node.clone(); o.position.set(p.x, p.y, p.z); o.rotation.set(0, (p.yaw * Math.PI) / 180, 0, 'YXZ'); o.traverse((q) => { const me = q as THREE.Mesh; if (me.isMesh) me.material = many.toon; }); this.root.add(o); this.sails.push(o); }
          continue;
        }
        const levels = gltfs.map((g, i) => this.level(g, name, items.length, i, group)).filter((l): l is Level => l !== null);
        this.pools.push({ items, levels, cut: rule[group]!.cut.slice(0, levels.length), lit: group === 'marks', range: rule[group]!.cut[levels.length - 1]! });
      }
    }
    this.ground(city); this.street(city);
  }

  private level(g: GLTF, name: string, count: number, i: number, group: string): Level | null {
    const node = g.scene.getObjectByName(name);
    if (!node) return null;
    const meshes: THREE.InstancedMesh[] = [], outlines: THREE.InstancedMesh[] = [], max = i === 0 ? Math.min(count, 90) : count;
    node.traverse((o) => {
      const me = o as THREE.Mesh;
      if (!me.isMesh) return;
      const tag = (me.material as THREE.Material).name;
      const mat = tag === 'glow' ? many.glow : tag === 'glass' ? many.glass : many.toon;
      const inst = new THREE.InstancedMesh(me.geometry, mat, max);
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      inst.frustumCulled = false; inst.count = 0;
      inst.castShadow = mat === many.toon && i === 0 && (!this.low || group === 'trees') && !SMALL.has(name); inst.receiveShadow = mat === many.toon;
      if (group === 'trees' && mat === many.toon) inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
      meshes.push(inst); this.root.add(inst);
      if (mat === many.toon && ((i === 0 && !(this.low && group !== 'goods')) || (i === 1 && !this.low && group === 'marks'))) {
        const ink = new THREE.InstancedMesh(me.geometry, many.line, max);
        ink.instanceMatrix = inst.instanceMatrix; ink.frustumCulled = false; ink.count = 0;
        outlines.push(ink); this.root.add(ink);
      }
    });
    return { meshes, outlines, max, n: 0 };
  }

  /** 地面跟著地勢起伏，分成小塊讓看不見的部分不必畫。 */
  private ground(city: City): void {
    const N = 460, W = SIZE.x1 - SIZE.x0 + 4, x0 = SIZE.x0 - 2, z0 = SIZE.z0 - 2, D = SIZE.z1 - SIZE.z0 + 4, px = new Uint8Array(N * N * 4), kd = new Uint8Array(N * N * 4), land = city.map.land!;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = x0 + ((i + 0.5) / N) * W, z = z0 + ((j + 0.5) / N) * D, k = (j * N + i) * 4, near = city.curb(x, z), kind = city.paved(x, z), s = zoneAt(x, z).style;
      kd[k] = STYLES.indexOf(s) * 30; kd[k + 3] = 255; px[k] = Math.max(0, Math.min(255, (near / 8 + 0.5) * 255)); px[k + 1] = kind === 'flag' ? 255 : 0; px[k + 2] = s === 'craft' || s === 'tower' || s === 'river' ? 255 : 0; px[k + 3] = s === 'wheat' || s === 'gate' ? 190 : s === 'lamp' ? 90 : 0;
    }
    const map = new THREE.DataTexture(px, N, N); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
    const kind = new THREE.DataTexture(kd, N, N); kind.magFilter = kind.minFilter = THREE.NearestFilter; kind.needsUpdate = true;
    const mat = earth(map, kind, new THREE.Vector4(x0, z0, W, D)), step = this.low ? 1.5 : 1, block = 24, n = block / step;
    for (let bx = x0; bx < x0 + W; bx += block) for (let bz = z0; bz < z0 + D; bz += block) {
      const p: number[] = [], nn: number[] = [], ix: number[] = [], e = 0.4;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = bx + i * step, z = bz + j * step, v = new THREE.Vector3(land(x - e, z) - land(x + e, z), e * 2, land(x, z - e) - land(x, z + e)).normalize(); p.push(x, land(x, z), z); nn.push(v.x, v.y, v.z); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array((p.length / 3) * 3).fill(1), 3)); g.setIndex(ix);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.root.add(m);
    }
    // 蜿蜒的運河：水面與兩側石岸
    const strip = (at: (z: number) => [number, number, number][], color: string | null, mat: THREE.Material) => {
      const p: number[] = [], c: number[] = [], nn: number[] = [], ix: number[] = [], col = new THREE.Color(color ?? '#ffffff');
      let prev = 0; const rows: number[] = [];
      for (let z = -112; z <= 126; z += 2) { const row = at(z); rows.push(p.length / 3); for (const v of row) { p.push(...v); const k = color ? 0.9 + 0.2 * Math.abs(Math.sin(z * 12.9 + v[1] * 7)) : 1; c.push(col.r * k, col.g * k, col.b * k); nn.push(0, 1, 0); } prev = row.length; }
      for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < prev; i++) { const a = rows[j]! + i, b = rows[j + 1]! + i; ix.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix);
      if (color) g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = !!color; m.frustumCulled = false; this.root.add(m);
    };
    strip((z) => [[canal(z) - 3.7, -1.25, z], [canal(z) + 3.7, -1.25, z]], null, water());
    strip((z) => [[canal(z) - 4.1, 0.02, z], [canal(z) - 3.5, 0.02, z], [canal(z) - 3.5, -0.5, z], [canal(z) - 3.42, -0.55, z], [canal(z) - 3.42, -2.4, z]], '#85767a', toon());
    strip((z) => [[canal(z) + 3.42, -2.4, z], [canal(z) + 3.42, -0.55, z], [canal(z) + 3.5, -0.5, z], [canal(z) + 3.5, 0.02, z], [canal(z) + 4.1, 0.02, z]], '#85767a', toon());
  }

  // ---- 房屋：遠處共用一份簡單的外形，走近才蓋出細節 ----
  private readonly homes: { h: Home; id: number; pane: number; lit: number; near: THREE.Group | null; fine: boolean; d: number; r: number }[] = [];
  private far!: THREE.BatchedMesh; private panes!: THREE.BatchedMesh;
  private street(city: City): void {
    const rough = city.homes.map((h) => { const m = raise(h.spec, false), turn = M.clone().compose(P.set(h.x, h.y, h.z), Q.setFromAxisAngle(UP, (h.yaw * Math.PI) / 180), S.set(1, 1, 1)); return { body: m.geometry('toon')!.applyMatrix4(turn), glass: m.geometry('glass')?.applyMatrix4(turn) ?? null }; });
    const batch = (list: (THREE.BufferGeometry | null)[], mat: THREE.Material) => {
      const all = list.filter((g) => g !== null), b = new THREE.BatchedMesh(all.length, all.reduce((a, g) => a + g.getAttribute('position').count, 0), all.reduce((a, g) => a + g.index!.count, 0), mat);
      b.sortObjects = false; b.frustumCulled = false; b.perObjectFrustumCulled = true; this.root.add(b);
      return { b, ids: list.map((g) => (g ? b.addInstance(b.addGeometry(g)) : -1)) };
    };
    const a = batch(rough.map((q) => q.body), many.toon), c = batch(rough.map((q) => q.glass), many.glass);
    a.b.receiveShadow = true; this.far = a.b; this.panes = c.b;
    city.homes.forEach((h, i) => this.homes.push({ h, id: a.ids[i]!, pane: c.ids[i]!, lit: 0, near: null, fine: false, d: 0, r: Math.hypot(h.spec.w, h.spec.d) / 2 }));
  }
  /** 蓋好一棟細緻的房子。 */
  private build(h: Home, fine: boolean): THREE.Group {
    const m = raise(h.spec, true, !fine), g = new THREE.Group();
    for (const tag of ['toon', 'glass', 'clear', 'glow'] as const) {
      const geo = m.geometry(tag);
      if (!geo) continue;
      const q = new THREE.Mesh(geo, tag === 'toon' ? many.toon : tag === 'glass' ? many.glass : tag === 'clear' ? many.clear : many.glow);
      if (tag === 'toon') { q.castShadow = q.receiveShadow = true; const ink = new THREE.Mesh(geo, many.line); ink.name = 'ink'; g.add(ink); }
      g.add(q);
    }
    g.position.set(h.x, h.y, h.z); g.rotation.y = (h.yaw * Math.PI) / 180; g.updateMatrixWorld(true);
    g.traverse((o) => { o.matrixAutoUpdate = false; });
    return g;
  }
  /** 立刻蓋好附近所有細節，換地方時用。 */
  warm(eye: THREE.Vector3): void { for (let i = 0; i < 60; i++) if (!this.blocks(eye)) return; }
  private blocks(eye: THREE.Vector3): boolean {
    const reach = (this.low ? 19 : 40) * this.detail, ink = this.low ? 8 : 18, close = this.low ? 1 : 8;
    let todo: (typeof this.homes)[number] | null = null;
    const drop = (q: (typeof this.homes)[number]) => { for (const o of q.near!.children) (o as THREE.Mesh).geometry.dispose(); this.root.remove(q.near!); q.near = null; };
    for (const q of this.homes) {
      q.d = Math.hypot(q.h.x - eye.x, q.h.z - eye.z) - q.r;
      const on = q.d < reach * (q.near ? 1.08 : 1);
      if (on && (!q.near || (!q.fine && q.d < close) || (q.fine && q.d > close * 1.8)) && (!todo || q.d < todo.d)) todo = q;
      const show = on && q.near !== null;
      if (q.near) { q.near.visible = show; for (const o of q.near.children) { if (o.name === 'ink') o.visible = q.d < ink; else if (o.castShadow || (o as THREE.Mesh).material === many.toon) o.castShadow = q.d < (this.low ? 7 : 18); } if (q.d > reach * 2.2) drop(q); }
      this.far.setVisibleAt(q.id, !show); if (q.pane >= 0) this.panes.setVisibleAt(q.pane, !show);
    }
    if (todo) { const fine = todo.d < close * (todo.near && todo.fine ? 1.8 : 1), made = this.build(todo.h, fine); if (todo.near) drop(todo); todo.near = made; todo.fine = fine; this.root.add(todo.near); }
    return todo !== null;
  }

  update(dt: number, eye: THREE.Vector3, yaw: number, wind: number): void {
    for (const s of this.sails) { s.rotateZ(-dt * (0.15 + wind * 0.9)); s.visible = Math.hypot(s.position.x - eye.x, s.position.z - eye.z) < 200; }
    if (this.frame % 4 === 0) this.blocks(eye);
    if (this.frame % 6 === 0) for (const s of this.stage) { const d = Math.hypot(s.o.position.x - eye.x, s.o.position.z - eye.z), near = d < (this.low ? 10 : 18) * this.detail; s.o.visible = d < (this.low ? 34 : 60); s.full.visible = near; s.lite.visible = !near; }
    const turned = Math.abs(Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)));
    if (++this.frame % 10 && turned < 0.12 && this.last.distanceToSquared(eye) < 9) return;
    this.yaw = yaw; this.last.copy(eye);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    this.shown = 0;
    for (const p of this.pools) {
      for (const l of p.levels) l.n = 0;
      for (const o of p.items) {
        const dx = o.x - eye.x, dz = o.z - eye.z, d = Math.hypot(dx, dz);
        if (d > p.range * (0.5 + this.detail * 0.5) || (d > 9 + o.r * 1.4 && (dx * fx + dz * fz) / d < -0.1)) continue;
        let i = 0;
        while (i < p.cut.length - 1 && d > p.cut[i]! * this.detail) i++;
        let l = p.levels[i]!;
        while (l.n >= l.max && i < p.levels.length - 1) l = p.levels[++i]!;
        if (l.n >= l.max) continue;
        for (const m of l.meshes) { m.setMatrixAt(l.n, o.m); if (m.instanceColor && o.c) m.setColorAt(l.n, o.c); }
        l.n++; this.shown++;
      }
      for (const l of p.levels) {
        for (const m of l.meshes) { m.count = l.n; m.visible = l.n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
        for (const m of l.outlines) { m.count = l.n; m.visible = l.n > 0; }
      }
    }
  }
}
