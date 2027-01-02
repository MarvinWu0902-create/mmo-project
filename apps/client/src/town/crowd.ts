import type { Citizen, Resident, Town } from '@hengmu/core';
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { many } from '../look.ts';
import { hat, shape } from './gear.ts';
import { FAR, markOf, SWORD } from './crew.ts';
import { wear } from './wear.ts';
import type { Guest } from '../net/choose.ts';
import { beat, Person, type Props } from './person.ts';

/** 躺平。 */
const LIE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
/** 遠處最多同時畫幾個人。 */
const CAP = 320;
const LOOKS = ['heling', 'climber', 'shiqiu', 'azhen', 'youan', 'shizhu', 'muchuan', 'dengsui', 'zhudan', 'yadou'];
const MOOD: Record<string, number> = { warm: 1, grumpy: 6, shy: 7, chatty: 2, dreamy: 0 };

/** 人群：附近的人有完整骨架與表情，遠處的人用五格人影代替。 */
export class Crowd {
  readonly live = new Map<string, Person>();
  private readonly idle = new Map<string, Person>();
  private batch!: THREE.BatchedMesh; private geos: number[][] = []; private readonly slots: number[] = []; private used = 0;
  private readonly who = new Map<string, Citizen>();
  private readonly named = new Map<string, Citizen>();
  private t = 0; private frame = 0;
  private readonly waves = new Map<string, number>();

  constructor(private readonly scene: THREE.Object3D, people: readonly Citizen[], private readonly bodies: Map<string, GLTF>, private readonly hairs: GLTF[], private readonly eyes: THREE.Texture[], private readonly mouth: THREE.Texture, figures: GLTF, private readonly props: () => Props, private readonly low: boolean) {
    for (const c of people) this.who.set(c.id, c);
    // 有名字的五位住在街角，遠看時也用人影
    for (const id of ['heling', 'muchuan', 'zhudan', 'yadou', 'azhen']) this.named.set(id, { id, look: id, hair: 0, tint: '#ffffff', life: { tall: id === 'yadou' ? 1.16 : 1.72 } } as unknown as Citizen);
    // 十種體型 × 五格姿勢放進同一批，只算一次繪製
    const shapes = LOOKS.map((id) => Array.from({ length: 5 }, (_, k) => { let geo: THREE.BufferGeometry | null = null; figures.scene.getObjectByName(`${id}-${k}`)!.traverse((o) => { if ((o as THREE.Mesh).isMesh) geo = (o as THREE.Mesh).geometry; }); return geo! as THREE.BufferGeometry; })), flat = shapes.flat();
    const b = (this.batch = new THREE.BatchedMesh(CAP, flat.reduce((a, g) => a + g.getAttribute('position').count, 0), flat.reduce((a, g) => a + (g.index?.count ?? 0), 0), many.toon)); b.frustumCulled = false; b.perObjectFrustumCulled = false; b.sortObjects = false; scene.add(b);
    this.geos = shapes.map((row) => row.map((g) => b.addGeometry(g)));
    for (let n = 0; n < CAP; n++) { const q = b.addInstance(this.geos[0]![0]!); b.setVisibleAt(q, false); b.setColorAt(q, new THREE.Color('#ffffff')); this.slots.push(q); }
    // 遠處的人共用一個影子，自己不另外投影
    if (!low) { const m = this.shade = new THREE.InstancedMesh(shapes[0]![4]!, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 90); m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); }
  }
  detail = 1;
  /** 連線時附近的登環者；單機時永遠是空的。 */
  guests: readonly Guest[] = [];
  private shade: THREE.InstancedMesh | null = null;
  /** 遠處的傘。 */
  private brollies: THREE.InstancedMesh[] = []; private packs: THREE.InstancedMesh | null = null;
  wave(id: string): void { this.waves.set(id, 1.9); }
  /** 新的一天：附近的人重新打扮。 */
  flowers = false;
  renew(flowers: boolean): void { this.flowers = flowers; for (const [id, p] of [...this.live, ...this.idle]) { this.scene.remove(p.root); void id; } this.live.clear(); this.idle.clear(); }
  get(id: string): Person | undefined { return this.live.get(id); }

  /** 依居民的色相與膚色重新上色。頭、手與露出來的手臂算皮膚，其餘是衣服。 */
  private dye(scene: THREE.Object3D, c: Citizen): void {
    scene.traverse((o) => {
      const me = o as THREE.SkinnedMesh;
      if (!me.isSkinnedMesh || (me.material as THREE.Material).name !== 'toon') return;
      const old = me.geometry, col = old.getAttribute('color'), si = old.getAttribute('skinIndex'), at = old.getAttribute('position'), sw = old.getAttribute('skinWeight'), g = new THREE.BufferGeometry(), out = new Float32Array(col.count * 4), q = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
      for (const [n, a] of Object.entries(old.attributes)) if (n !== 'color') g.setAttribute(n, a);
      g.setIndex(old.index);
      const bare = me.skeleton.bones.map((b) => /^(head|neck|hand|grip|finger|thumb)/.test(b.name)), skin = new THREE.Color(0, 0, 0); let n = 0;
      const own = (i: number) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const v = sw.getComponent(i, k); if (v > w) { w = v; b = si.getComponent(i, k); } } return bare[b]!; };
      for (let i = 0; i < col.count; i++) if (own(i)) { skin.r += col.getX(i); skin.g += col.getY(i); skin.b += col.getZ(i); n++; }
      if (n) skin.multiplyScalar(1 / n);
      const tone = 0.62 + 0.42 * ((c.hue * 7.31) % 1), turn = (c.hue - 0.5) * 0.9, sat = 0.55 + ((c.hue * 13.7) % 1) * 0.75, dim = 0.78 + ((c.hue * 29.3) % 1) * 0.4;
      for (let i = 0; i < col.count; i++) {
        q.setRGB(col.getX(i), col.getY(i), col.getZ(i));
        if (own(i) || Math.hypot(q.r - skin.r, q.g - skin.g, q.b - skin.b) < 0.13) q.setRGB(q.r * tone, q.g * tone * (0.9 + tone * 0.1), q.b * tone * (0.84 + tone * 0.16));
        else { q.getHSL(hsl); const h = (hsl.h + turn + 1) % 1, loud = h > 0.22 && h < 0.48 ? 0.5 : h > 0.7 && h < 0.95 ? 0.6 : 0.85; q.setHSL(h, Math.min(0.62, hsl.s * sat) * loud, Math.min(0.72, hsl.l * dim)); }
        // 剛從城外回來的人，褲腳和靴子都是灰
        if (c.fellow) { const d = c.fellow.dust * THREE.MathUtils.clamp(1 - at.getY(i) / 0.75, 0, 1); q.setRGB(q.r + (0.34 - q.r) * d, q.g + (0.26 - q.g) * d, q.b + (0.17 - q.b) * d); }
        out.set([q.r, q.g, q.b, 1], i * 4);
      }
      g.setAttribute('color', new THREE.BufferAttribute(out, 4)); g.boundingSphere = old.boundingSphere;
      me.geometry = g;
    });
  }
  private take(c: Citizen): Person {
    const spare = this.idle.get(c.id);
    if (spare) { this.idle.delete(c.id); spare.root.visible = true; return spare; }
    const body = this.bodies.get(c.look)!, hair = this.hairs[c.hair]!, copy = (g: GLTF) => ({ ...g, scene: clone(g.scene) as THREE.Group });
    const eyes = this.eyes[(LOOKS.indexOf(c.look) + Math.floor(c.hue * 4)) % 4]!.clone(), mouth = this.mouth.clone(), b = copy(body);
    this.dye(b.scene, c);
    const top = copy(hair), p = new Person(this.scene, b, top, eyes, mouth, c.color, c.life.tall, c.fellow ? { ...this.props(), spear: SWORD() } : this.props());
    wear(c, b.scene);
    p.mood = MOOD[c.trait]!;
    p.armed = c.job === 'guard';
    p.root.scale.set(c.build, 1, c.build);
    const top6 = this.flowers && c.hue > 0.35 && c.job !== 'guard' ? 6 : c.hat;
    if (top6) { const box = new THREE.Box3().setFromObject(hair.scene); const h = hat(top6, 0.112, (c.hue + 0.37) % 1); h.position.set(0, box.max.y - 0.075, -0.012); h.rotation.x = -0.1; p.head.add(h); }
    // 太久沒出現的人先拆掉
    if (this.idle.size > 26) { const [id, old] = this.idle.entries().next().value!; this.scene.remove(old.root); this.idle.delete(id); }
    return p;
  }

  update(dt: number, town: Town, eye: THREE.Vector3, yaw: number): void {
    this.t += dt; this.frame++; beat.t = town.time; beat.rain = town.rain;
    const near = this.low ? 13 : 20, cap = Math.round((this.low ? 5 : 11) * (0.3 + 0.7 * this.detail)), far = this.low ? 70 : 120, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const list: { r: Resident; c: Citizen; d: number; g?: Guest }[] = [];
    for (const g of this.guests) { const d = Math.hypot(g.r.pos[0] - eye.x, g.r.pos[2] - eye.z); if (d < far) list.push({ r: g.r, c: g.c, d: d < 3 ? d : Math.max(3, d * 0.7), g }); }
    const distant: { r: Resident; c: Citizen; d: number }[] = [];
    // 隔著牆的人（屋裡看街上、街上看屋裡）多半看不見，超過七八步就讓他退成遠處的人影
    const room = town.roomAt(eye.x, eye.z, eye.y - 1.5) ?? null, walled = (r: Resident, d: number): number => (d > 2.5 && d < near && (town.roomAt(r.pos[0], r.pos[2], r.pos[1]) ?? null) !== room ? 12 : 0);
    for (const r of town.residents) {
      if (r.away) continue;
      const dx = r.pos[0] - eye.x, dz = r.pos[2] - eye.z, d = Math.hypot(dx, dz), c = this.who.get(r.id);
      if (!c) { if (d > 26 && d < far) distant.push({ r, c: this.named.get(r.id)!, d }); continue; }
      if (d < far) list.push({ r, c, d: d < 4 ? d : d * (c.fellow ? 0.72 : 1) + Math.max((dx * fx + dz * fz) / d < 0 ? 12 : 0, walled(r, d)) });
    }
    list.sort((a, b) => a.d - b.d);
    const want = new Set<string>();
    for (let i = 0; i < Math.min(cap, list.length) && list[i]!.d < near; i++) want.add(list[i]!.r.id);
    for (const [id, p] of this.live) if (!want.has(id)) { p.root.visible = false; this.idle.set(id, p); this.live.delete(id); }
    let made = 0;
    for (const { r, c, g } of list) {
      if (!want.has(r.id)) break;
      let p = this.live.get(r.id);
      if (!p) { if (made >= 2) continue; made++; p = this.take(c); this.live.set(r.id, p); }
      if (r.seat !== null) p.seatH = town.seats[r.seat]!.h;
      p.indoor = town.roomAt(r.pos[0], r.pos[2], r.pos[1]) !== null;
      const w = Math.max(0, (this.waves.get(r.id) ?? 0) - dt);
      this.waves.set(r.id, w);
      const ahead = (r.pos[0] - eye.x) * fx + (r.pos[2] - eye.z) * fz;
      p.root.visible = ahead > -2.5;
      if (p.root.visible) { p.update(g ? g.dt : dt, r, eye, w > 0 ? 1 : 0); g?.after(p, g.dt); }
    }
    // 遠處的人影
    if (!this.brollies.length) for (let i = 0; i < 3; i++) { const g = (shape((q) => { const c = ['#b9482f', '#2f7f7a', '#d8a03a'][i]!; q.tube([[0, 1.1, 0], [0, 2.1, 0]], 0.014, '#8a6142', 4); q.lathe([[0.62, 1.84], [0.36, 2.02], [0.001, 2.11]], (_, j) => (j % 2 ? c : '#f0e0c0'), 10); q.lathe([[0.001, 2.05], [0.62, 1.83]], '#4a3a3a', 10); }, 1, false).children[0] as THREE.Mesh).geometry, m = new THREE.InstancedMesh(g, many.toon, 70); m.frustumCulled = false; m.count = 0; this.scene.add(m); this.brollies.push(m); }
    for (const m of this.brollies) m.count = 0;
    if (!this.packs) { const m = this.packs = new THREE.InstancedMesh(FAR(), many.toon, 32); m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(96).fill(1), 3); this.scene.add(m); } const packs = this.packs; packs.count = 0;
    const before = this.used; this.used = 0;
    if (this.shade) this.shade.count = 0;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    for (const { r, c, d } of [...list, ...distant]) {
      if (this.live.has(r.id) || d < 2) continue;
      const walk = r.speed > 0.2, k = walk ? Math.floor(this.t * 4 * (r.speed / 0.86) / (c.life.tall / 1.66) + c.hair) % 4 : 4, geo = this.geos[LOOKS.indexOf(c.look)]![k]!;
      if (this.used >= CAP) break;
      const sit = r.seated || r.act === 'listen' || r.act === 'crouch' || r.act === 'stoop' ? 0.42 : 0;
      M.compose(P.set(r.pos[0], r.pos[1] - sit, r.pos[2]), Q.setFromAxisAngle(UP, r.yaw), S.setScalar(1)); if (r.act === 'sleep' && !walk) { if (d > 14) continue; P.y += 0.56; M.compose(P, Q.multiply(LIE), S); }
      if (this.shade && d < 24 && this.shade.count < 90) this.shade.setMatrixAt(this.shade.count++, M);
      const slot = this.slots[this.used++]!; this.batch.setGeometryIdAt(slot, geo); this.batch.setMatrixAt(slot, M); this.batch.setColorAt(slot, C.setHSL(c.hue ?? 0.1, c.hue === undefined ? 0 : 0.55, 0.84)); this.batch.setVisibleAt(slot, true);
      if (c.fellow && packs.count < 32 && r.act !== 'sleep') { packs.setMatrixAt(packs.count, M); packs.setColorAt(packs.count++, C.set(markOf(c))); }
      if (town.rain > 0.2 && r.brolly && !sit && r.act !== 'shelter' && !r.hauling && !town.roomAt(r.pos[0], r.pos[2], r.pos[1])) { const u = this.brollies[c.hair % 3]!; if (u.count < 70) { M.compose(P.set(r.pos[0] - Math.cos(r.yaw) * 0.1, r.pos[1] + (c.life.tall - 1.66), r.pos[2] + Math.sin(r.yaw) * 0.1), Q, S); u.setMatrixAt(u.count++, M); } }
    }
    if (this.shade) { this.shade.visible = this.shade.count > 0; this.shade.instanceMatrix.needsUpdate = true; }
    for (const m of this.brollies) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
    packs.visible = packs.count > 0; if (packs.count) { packs.instanceMatrix.needsUpdate = true; packs.instanceColor!.needsUpdate = true; }
    for (let n = this.used; n < before; n++) this.batch.setVisibleAt(this.slots[n]!, false);
    this.batch.visible = this.used > 0;
  }
}
