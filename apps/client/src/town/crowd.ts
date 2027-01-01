import type { Citizen, Resident, Town } from '@hengmu/core';
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { many } from '../look.ts';
import { Person, type Props } from './person.ts';

const LOOKS = ['heling', 'climber', 'shiqiu', 'azhen', 'youan', 'shizhu', 'muchuan', 'dengsui', 'zhudan', 'yadou'];
const MOOD: Record<string, number> = { warm: 1, grumpy: 6, shy: 7, chatty: 2, dreamy: 0 };

/** 人群：附近的人有完整骨架與表情，遠處的人用五格人影代替。 */
export class Crowd {
  readonly live = new Map<string, Person>();
  private readonly idle = new Map<string, Person[]>();
  private readonly figures: THREE.InstancedMesh[][] = [];
  private readonly who = new Map<string, Citizen>();
  private readonly named = new Map<string, Citizen>();
  private t = 0; private frame = 0;
  private readonly waves = new Map<string, number>();

  constructor(private readonly scene: THREE.Object3D, people: readonly Citizen[], private readonly bodies: Map<string, GLTF>, private readonly hairs: GLTF[], private readonly eyes: THREE.Texture[], private readonly mouth: THREE.Texture, figures: GLTF, private readonly props: () => Props, private readonly low: boolean) {
    for (const c of people) this.who.set(c.id, c);
    // 有名字的五位住在街角，遠看時也用人影
    for (const id of ['heling', 'muchuan', 'zhudan', 'yadou', 'azhen']) this.named.set(id, { id, look: id, hair: 0, tint: '#ffffff', life: { tall: id === 'yadou' ? 1.16 : 1.72 } } as unknown as Citizen);
    for (const id of LOOKS) {
      const row: THREE.InstancedMesh[] = [];
      for (let k = 0; k < 5; k++) {
        let geo: THREE.BufferGeometry | null = null;
        figures.scene.getObjectByName(`${id}-${k}`)!.traverse((o) => { if ((o as THREE.Mesh).isMesh) geo = (o as THREE.Mesh).geometry; });
        const m = new THREE.InstancedMesh(geo!, many.toon, 60);
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(180).fill(1), 3);
        m.count = 0; m.frustumCulled = false; m.castShadow = !low;
        scene.add(m); row.push(m);
      }
      this.figures.push(row);
    }
  }
  detail = 1;
  wave(id: string): void { this.waves.set(id, 1.9); }
  get(id: string): Person | undefined { return this.live.get(id); }

  private take(c: Citizen): Person {
    const key = `${c.look}-${c.hair}-${c.color}`, spare = this.idle.get(key)?.pop();
    if (spare) { spare.root.visible = true; spare.mood = MOOD[c.trait]!; spare.armed = c.job === 'guard'; return spare; }
    const body = this.bodies.get(c.look)!, hair = this.hairs[c.hair]!, copy = (g: GLTF) => ({ ...g, scene: clone(g.scene) as THREE.Group });
    const eyes = this.eyes[LOOKS.indexOf(c.look) % 4]!.clone(), mouth = this.mouth.clone();
    const p = new Person(this.scene, copy(body), copy(hair), eyes, mouth, c.color, c.life.tall, this.props());
    p.mood = MOOD[c.trait]!;
    p.armed = c.job === 'guard';
    return p;
  }

  update(dt: number, town: Town, eye: THREE.Vector3, yaw: number): void {
    this.t += dt; this.frame++;
    const near = this.low ? 13 : 20, cap = Math.round((this.low ? 5 : 11) * (0.3 + 0.7 * this.detail)), far = this.low ? 70 : 120, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const list: { r: Resident; c: Citizen; d: number }[] = [];
    const distant: { r: Resident; c: Citizen; d: number }[] = [];
    for (const r of town.residents) {
      if (r.away) continue;
      const dx = r.pos[0] - eye.x, dz = r.pos[2] - eye.z, d = Math.hypot(dx, dz), c = this.who.get(r.id);
      if (!c) { if (d > 26 && d < far) distant.push({ r, c: this.named.get(r.id)!, d }); continue; }
      if (d < far) list.push({ r, c, d: d < 4 ? d : d + ((dx * fx + dz * fz) / d < 0 ? 12 : 0) });
    }
    list.sort((a, b) => a.d - b.d);
    const want = new Set<string>();
    for (let i = 0; i < Math.min(cap, list.length) && list[i]!.d < near; i++) want.add(list[i]!.r.id);
    for (const [id, p] of this.live) if (!want.has(id)) { const c = this.who.get(id)!, key = `${c.look}-${c.hair}-${c.color}`; p.root.visible = false; (this.idle.get(key) ?? this.idle.set(key, []).get(key)!).push(p); this.live.delete(id); }
    let made = 0;
    for (const { r, c } of list) {
      if (!want.has(r.id)) break;
      let p = this.live.get(r.id);
      if (!p) { if (made >= 2) continue; made++; p = this.take(c); this.live.set(r.id, p); }
      if (r.seat !== null) p.seatH = town.seats[r.seat]!.h;
      const w = Math.max(0, (this.waves.get(r.id) ?? 0) - dt);
      this.waves.set(r.id, w);
      const ahead = (r.pos[0] - eye.x) * fx + (r.pos[2] - eye.z) * fz;
      p.root.visible = ahead > -2.5;
      if (p.root.visible) p.update(dt, r, eye, w > 0 ? 1 : 0);
    }
    // 遠處的人影
    for (const row of this.figures) for (const m of row) m.count = 0;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    for (const { r, c, d } of [...list, ...distant]) {
      if (this.live.has(r.id) || d < 2) continue;
      const walk = r.speed > 0.2, k = walk ? Math.floor(this.t * 4 * (r.speed / 0.86) / (c.life.tall / 1.66) + c.hair) % 4 : 4, m = this.figures[LOOKS.indexOf(c.look)]![k]!;
      if (m.count >= 60) continue;
      const sit = r.seated ? 0.42 : 0;
      M.compose(P.set(r.pos[0], r.pos[1] - sit, r.pos[2]), Q.setFromAxisAngle(UP, r.yaw), S.setScalar(1));
      m.setMatrixAt(m.count, M); m.setColorAt(m.count, C.set(c.tint)); m.count++;
    }
    for (const row of this.figures) for (const m of row) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; } }
  }
}
