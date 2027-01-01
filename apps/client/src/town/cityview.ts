import type { City, Placed } from '@hengmu/core';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { many, paving, toon, water } from '../look.ts';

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
  private frame = 0; private yaw = 9; private last = new THREE.Vector3(1e9, 0, 0);
  shown = 0;
  /** 精細度倍率：跑不動時自動縮短各級的顯示距離。 */
  detail = 1;

  constructor(city: City, sets: Record<string, GLTF[]>, private readonly low: boolean) {
    const by = new Map<string, Placed[]>();
    for (const p of city.placed) (by.get(p.kind) ?? by.set(p.kind, []).get(p.kind)!).push(p);
    const rule: Record<string, { cut: number[]; r: number }> = low
      ? { houses: { cut: [13, 46, 125], r: 6 }, shops: { cut: [16, 46, 125], r: 6 }, rooms: { cut: [0, 13], r: 5 }, marks: { cut: [26, 64, 190], r: 8 }, goods: { cut: [9, 34], r: 1 } }
      : { houses: { cut: [18, 80, 210], r: 6 }, shops: { cut: [20, 80, 210], r: 6 }, rooms: { cut: [11, 20], r: 5 }, marks: { cut: [46, 110, 260], r: 8 }, goods: { cut: [14, 58], r: 1 } };
    for (const [group, gltfs] of Object.entries(sets)) {
      for (const node of [...gltfs[0]!.scene.children]) {
        const name = node.name, list = by.get(name);
        if (!list) continue;
        const items: Item[] = list.map((p) => {
          // 欄杆可以縮放長度，其他組件等比例
          const sx = p.kind === 'parapet' && p.tint ? p.tint : p.s;
          M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, (p.yaw * Math.PI) / 180), S.set(sx, p.s, p.s));
          const c = p.tint !== undefined && p.kind !== 'parapet' ? new THREE.Color().setHSL(0.08 + p.tint * 0.06, 0.18, 0.8 + ((p.tint * 7.3) % 1) * 0.2) : null;
          return { m: M.clone(), c, x: p.x, y: p.y, z: p.z, r: rule[group]!.r * Math.max(1, p.s) };
        });
        if (name === 'sails') {
          for (const p of list) { const o = node.clone(); o.position.set(p.x, p.y, p.z); o.rotation.set(0, (p.yaw * Math.PI) / 180, 0, 'YXZ'); o.traverse((q) => { const me = q as THREE.Mesh; if (me.isMesh) me.material = many.toon; }); this.root.add(o); this.sails.push(o); }
          continue;
        }
        const levels = gltfs.map((g, i) => this.level(g, name, items.length, i, group)).filter((l): l is Level => l !== null);
        this.pools.push({ items, levels, cut: rule[group]!.cut.slice(0, levels.length), lit: group !== 'goods', range: rule[group]!.cut[levels.length - 1]! });
      }
    }
    this.ground(city);
  }

  private level(g: GLTF, name: string, count: number, i: number, group: string): Level | null {
    const node = g.scene.getObjectByName(name);
    if (!node) return null;
    const meshes: THREE.InstancedMesh[] = [], outlines: THREE.InstancedMesh[] = [], max = i === 0 ? Math.min(count, group === 'houses' ? 26 : 90) : count;
    node.traverse((o) => {
      const me = o as THREE.Mesh;
      if (!me.isMesh) return;
      const tag = (me.material as THREE.Material).name, seen = group === 'shops' && i === 0 && !this.low;
      const mat = tag === 'glow' ? many.glow : tag === 'glass' ? (seen ? many.clear : many.glass) : many.toon;
      const inst = new THREE.InstancedMesh(me.geometry, mat, max);
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      inst.frustumCulled = false; inst.count = 0;
      inst.castShadow = mat === many.toon && i === 0 && (!this.low || group === 'houses' || group === 'shops' || name === 'tree') && !SMALL.has(name); inst.receiveShadow = mat === many.toon;
      if (group === 'houses' && mat === many.toon) inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
      meshes.push(inst); this.root.add(inst);
      if (mat === many.toon && ((i === 0 && !(this.low && group === 'marks')) || (i === 1 && !this.low && group === 'marks'))) {
        const ink = new THREE.InstancedMesh(me.geometry, many.line, max);
        ink.instanceMatrix = inst.instanceMatrix; ink.frustumCulled = false; ink.count = 0;
        outlines.push(ink); this.root.add(ink);
      }
    });
    return { meshes, outlines, max, n: 0 };
  }

  private ground(city: City): void {
    const geo = new Map<string, THREE.BufferGeometry[]>();
    const add = (kind: string, x0: number, x1: number, z0: number, z1: number, y: number) => {
      if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return;
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
      (geo.get(kind) ?? geo.set(kind, []).get(kind)!).push(g);
    };
    // 底層泥土：避開街角與運河
    for (const [a, b, c, d] of [[-14, 13, -109, -6.1], [-14, 13, 23.9, 123], [13, 100, -109, 123], [107, 218, -109, 123]] as const) add('dirt', a, b, c, d, -0.03);
    for (const p of city.patches) add(p.kind, p.x0, p.x1, p.z0, p.z1, p.y);
    let k = 0;
    for (const [kind, list] of geo) {
      const mat = paving(kind);
      mat.polygonOffset = true; mat.polygonOffsetFactor = kind === 'dirt' ? 2 : kind === 'cobble' ? 1 : -k; mat.polygonOffsetUnits = mat.polygonOffsetFactor; k++;
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.receiveShadow = true;
      this.root.add(m);
    }
    const river = new THREE.Mesh(new THREE.PlaneGeometry(7, 240).rotateX(-Math.PI / 2), water());
    river.position.set(103.5, -1.25, 7);
    this.root.add(river);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 240), toon());
      const c = new Float32Array(24 * 3); for (let i = 0; i < 24; i++) new THREE.Color('#85767a').toArray(c, i * 3);
      w.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
      w.position.set(103.5 + s * 3.74, -1.21, 7); w.receiveShadow = true;
      this.root.add(w);
    }
  }

  update(dt: number, eye: THREE.Vector3, yaw: number, wind: number): void {
    for (const s of this.sails) { s.rotateZ(-dt * (0.15 + wind * 0.9)); s.visible = Math.hypot(s.position.x - eye.x, s.position.z - eye.z) < 200; }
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
