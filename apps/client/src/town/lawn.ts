import { beyond, landAt, trail, WATER, wild, type Land, land, zoneAt, type City, type Ground, type Style } from '@hengmu/core';
import * as THREE from 'three';
import { many } from '../look.ts';
import { Mason, mix, type V } from './masonry.ts';
import { Rng } from '@hengmu/core';

const CELL = 0.34;
/** 各區草的顏色。乾燥的區只在路邊長幾撮。 */
const HUE: Record<Style, [string, string, number]> = { gate: ['#8f9c3c', '#6f8636', 0.9], craft: ['#a08f4c', '#8a7a44', 0.1], river: ['#8fa04a', '#6f8a42', 0.2], lamp: ['#96a846', '#7c9440', 0.92], wheat: ['#b3a448', '#94983e', 0.95], root: ['#6f8a3c', '#587434', 0.95], tower: ['#9a8f4a', '#7f803e', 0.14] };

const OUT: Record<Land, [string, string, number]> = { meadow: ['#c8aa4c', '#9a9a48', 1], forest: ['#6f8a3c', '#56763a', 0.9], marsh: ['#7f9450', '#65804c', 0.8], high: ['#bb9a62', '#a08458', 0.5], ruin: ['#a89c54', '#88904c', 0.8], pith: ['#a8985c', '#8a8a50', 0.7], deep: ['#3f6a68', '#2f5058', 0.25] };
/** 腳邊的草。只在鏡頭附近長出來，位置固定不變，走過去會被踩開。 */
export class Lawn {
  private readonly mesh: THREE.InstancedMesh;
  private readonly cells = new Map<string, { m: THREE.Matrix4; c: THREE.Color; x: number; z: number } | null>();
  private readonly last = new THREE.Vector3(1e9, 0, 0);
  constructor(root: THREE.Object3D, private readonly city: City, private readonly ground: Ground, private readonly low: boolean) {
    const m = new Mason(new Rng(4), true), r = m.r;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + r.range(-0.3, 0.3), d = r.range(0.02, 0.15), x = Math.cos(a * 2.4) * d, z = Math.sin(a * 2.4) * d, h = r.range(0.09, 0.2), w = 0.016, c = Math.cos(a) * w, s = Math.sin(a) * w, bx = r.range(-0.05, 0.05), bz = r.range(-0.05, 0.05), tri: V[] = [[x - c, -0.02, z - s], [x + c, -0.02, z + s], [x + bx, h, z + bz]], col = mix('#b8b8b8', '#ffffff', r.next());
      m.face(tri, col, 0, 'toon', [0, 0, 0.5]); m.face([...tri].reverse(), col, 0, 'toon', [0.5, 0, 0]);
    }
    const g = m.geometry('toon')!, n = g.getAttribute('normal');
    // 法線朝上，草的明暗才會跟地面一致
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    this.mesh = new THREE.InstancedMesh(g, many.toon, low ? 420 : 1900);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array((low ? 420 : 1900) * 3).fill(1), 3);
    this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.count = 0; root.add(this.mesh);
  }
  private grow(i: number, j: number): { m: THREE.Matrix4; c: THREE.Color; x: number; z: number } | null {
    const h = (k: number) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
    const x = (i + h(1)) * CELL, z = (j + h(2)) * CELL;
    if (this.city.rooms.some((q) => { const dx = x - q.turn[0], dz = z - q.turn[1]; return Math.abs(q.turn[2] * dx - q.turn[3] * dz) < q.hw + 0.2 && Math.abs(q.turn[3] * dx + q.turn[2] * dz) < q.hd + 0.2; })) return null; // 屋裡不長草
    if (x > 2000) return null; // 塔腹與昨日街有自己的地面
    if (this.city.paved(x, z) === 'cobble' || this.city.paved(x, z) === 'flag') return null;
    if (beyond(x, z) > 0) { const y0 = wild(x, z); if (y0 < WATER + 0.2 || Math.hypot(wild(x + 0.5, z) - y0, wild(x, z + 0.5) - y0) > 0.42 || trail(x, z) < 1.3) return null; }
    const q = beyond(x, z) > 0 ? landAt(x, z) : null, [a, b, k] = q ? OUT[q] : HUE[zoneAt(x, z).style], thick = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 2) * Math.sin(z * 1.1 + Math.sin(x * 0.5) * 2);
    if (h(3) > k * (0.55 + 0.45 * thick) || (x > -13 && x < 13 && z > 4.3 && z < 24)) return null;
    const y = q ? wild(x, z) : land(x, z), [u, w] = this.ground.push(x, z, y, 1, 0.1);
    if (Math.hypot(u - x, w - z) > 0.01 || Math.abs(this.ground.height(x, z, y + 0.3) - y) > 0.05) return null;
    const s = 0.65 + 0.75 * h(4) * (0.5 + 0.5 * thick);
    return { x, z, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), h(5) * 6.28), new THREE.Vector3(s, s, s)), c: new THREE.Color(mix(a, b, h(6))) };
  }
  /** 地上的東西換過之後，重新決定哪裡長草。 */
  clear(): void { this.cells.clear(); this.last.set(1e9, 0, 0); }
  update(at: THREE.Vector3, eye: THREE.Vector3): void {
    if (this.last.distanceToSquared(at) < 0.16) return;
    this.last.copy(at); void eye;
    const R = this.low ? 4.2 : 8.5, n = Math.ceil(R / CELL), ci = Math.floor(at.x / CELL), cj = Math.floor(at.z / CELL), M = new THREE.Matrix4(), S = new THREE.Vector3(); let k = 0;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const key = `${ci + i},${cj + j}`; let q = this.cells.get(key);
      if (q === undefined) { q = this.grow(ci + i, cj + j); this.cells.set(key, q); }
      if (!q || k >= this.mesh.instanceMatrix.count) continue;
      const d = Math.hypot(q.x - at.x, q.z - at.z); if (d > R) continue;
      const f = Math.min(1, (R - d) / (R * 0.35)); this.mesh.setMatrixAt(k, M.copy(q.m).scale(S.set(1, f, 1))); this.mesh.setColorAt(k++, q.c);
    }
    this.mesh.count = k; this.mesh.visible = k > 0; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true;
    if (this.cells.size > 9000) this.cells.clear();
  }
}
