import type { Doing, Resident } from '@hengmu/core';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Face, Sway } from '../actor.ts';
import { reach } from '../game/hero.ts';
import { dress } from '../look.ts';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TMP = new THREE.Quaternion(), EU = new THREE.Euler();
export interface Props { mug: THREE.Object3D; broom: THREE.Object3D; box: THREE.Object3D; cloth: THREE.Object3D; spear: THREE.Object3D }

/** 一位居民的模型、表情與動作。走路和說話用動畫，坐、喝、掃、搬等動作由手腳定位即時產生。 */
export class Person {
  readonly root = new THREE.Group();
  readonly head: THREE.Object3D;
  mood = 0;
  private readonly bone: Record<string, THREE.Object3D> = {};
  private readonly saved = new Map<THREE.Object3D, THREE.Quaternion>();
  private readonly mixer: THREE.AnimationMixer;
  private readonly act: Record<'待機' | '行走' | '說話' | '招呼', THREE.AnimationAction>;
  private readonly w = { 待機: 1, 行走: 0, 說話: 0, 招呼: 0 };
  private readonly face: Face;
  private readonly sway: Sway;
  private readonly k: number;
  private readonly hold: Record<'l' | 'r', number> = { l: 0, r: 0 };
  private readonly aim = { l: v(), r: v() };
  private sit = 0; private look = { yaw: 0, pitch: 0 }; private t = 0; private bow = 0;
  private readonly props: Props;

  constructor(scene: THREE.Object3D, body: GLTF, hair: GLTF, eyes: THREE.Texture, mouth: THREE.Texture, color: string, tall: number, props: Props) {
    dress(body.scene, { folk: true, faces: { eyes, mouth } });
    dress(hair.scene, { folk: true, hair: color });
    this.k = tall / 1.66;
    this.root.add(body.scene);
    body.scene.traverse((o) => { this.bone[o.name] = o; });
    this.head = this.bone.head!;
    const tail = hair.scene.getObjectByName('hair')!;
    this.head.add(hair.scene);
    this.sway = new Sway(tail, this.head);
    this.face = new Face(eyes, mouth);
    this.mixer = new THREE.AnimationMixer(body.scene);
    const get = (n: string) => { const a = this.mixer.clipAction(body.animations.find((c) => c.name === n)!); a.play(); a.setEffectiveWeight(n === '待機' ? 1 : 0); return a; };
    this.act = { 待機: get('待機'), 行走: get('行走'), 說話: get('說話'), 招呼: get('招呼') };
    for (const n of ['hips', 'spine', 'chest', 'neck', 'head', 'arm1_l', 'arm2_l', 'hand_l', 'arm1_r', 'arm2_r', 'hand_r', 'leg1_l', 'leg2_l', 'foot_l', 'leg1_r', 'leg2_r', 'foot_r', 'grip_l', 'grip_r']) this.saved.set(this.bone[n]!, this.bone[n]!.quaternion.clone());
    this.props = Object.fromEntries(Object.entries(props).map(([n, o]) => { const c = (o as THREE.Object3D).clone(); c.visible = false; this.root.add(c); return [n, c]; })) as unknown as Props;
    scene.add(this.root);
  }

  /** 角色座標裡的位置，以標準身高換算。 */
  private place(s: 'l' | 'r', x: number, y: number, z: number, dt: number, k = 1): void {
    this.hold[s] = Math.min(1, this.hold[s] + dt * 4 * k);
    this.aim[s].lerp(v(x * this.k, y * (this.k < 0.8 ? this.k + 0.04 : this.k), z * this.k), this.hold[s] < 0.1 ? 1 : 1 - Math.exp(-14 * dt));
  }

  update(dt: number, r: Resident, eye: THREE.Vector3, wave: number): void {
    this.t += dt;
    for (const [b, q] of this.saved) b.quaternion.copy(q);
    const seated = r.seated, act: Doing = r.asked > 0 && !seated ? 'chat' : r.act, walking = THREE.MathUtils.smoothstep(r.speed, 0.15, 0.9);
    const talk = (r.talking > 0 || (act === 'chat' && !seated)) && walking < 0.1 && act !== 'wipe' ? (r.talking > 0 ? 1 : 0) : 0;
    const want = { 行走: walking, 說話: talk * (1 - walking), 招呼: wave * (1 - walking) * (seated ? 0 : 1), 待機: 0 };
    want.待機 = Math.max(0, 1 - want.行走 - want.說話 - want.招呼);
    for (const n of ['待機', '行走', '說話', '招呼'] as const) { this.w[n] += (want[n] - this.w[n]) * (1 - Math.exp(-9 * dt)); this.act[n].setEffectiveWeight(this.w[n]); }
    this.act.行走.setEffectiveTimeScale((r.speed / 0.86) / this.k);
    if (wave > 0 && this.w.招呼 < 0.05) this.act.招呼.time = 0.2;
    this.mixer.update(dt);
    for (const [b, q] of this.saved) q.copy(b.quaternion);

    this.sit += ((seated ? 1 : 0) - this.sit) * (1 - Math.exp(-7 * dt));
    const b = this.bone, root = this.root, hip = 0.9 * this.k;
    const h = seated ? (r.task.seat ? this.seatH : 0) : this.seatH;
    root.position.set(r.pos[0], r.pos[1] + (h - hip + 0.1) * this.sit, r.pos[2]);
    root.rotation.y = r.yaw;
    const nap = act === 'nap' && seated;
    this.bow += ((nap ? 0.62 : act === 'sweep' ? 0.2 : act === 'pray' ? 0.3 : act === 'hammer' ? 0.28 : act === 'wipe' ? 0.24 : act === 'load' && !walking ? 0.5 : 0) - this.bow) * (1 - Math.exp(-4 * dt));
    b.spine!.rotateX(this.bow * 0.55); b.chest!.rotateX(this.bow * 0.45);
    if (act === 'play' && !walking) { const j = Math.abs(Math.sin(this.t * 5.2)); root.position.y += j * 0.12; }
    root.updateMatrixWorld(true);
    const q = root.getWorldQuaternion(new THREE.Quaternion()), local = (p: THREE.Vector3) => p.clone().applyQuaternion(q).add(v(r.pos[0], r.pos[1], r.pos[2]));
    if (this.sit > 0.01) for (const [s, x] of [['l', 1], ['r', -1]] as const) {
      const a = b[`leg1_${s}`]!, c = b[`leg2_${s}`]!, f = b[`foot_${s}`]!, keep = [a, c, f].map((o) => o.quaternion.clone());
      const foot = local(v(x * 0.11 * this.k, Math.max(0.085, this.seatH - 0.44 * this.k), 0.4 * this.k));
      reach(a, c, f, foot, v(0, 0.9, 1).applyQuaternion(q), q);
      f.parent!.updateWorldMatrix(true, false);
      f.quaternion.copy(f.parent!.getWorldQuaternion(TMP).invert()).multiply(q);
      [a, c, f].forEach((o, i) => o.quaternion.copy(keep[i]!.slerp(o.quaternion, this.sit)));
    }

    // 雙手
    const P = this.props, used = { l: false, r: false }, table = seated ? 0.79 / this.k : 0;
    for (const o of Object.values(P) as THREE.Object3D[]) o.visible = false;
    const put = (s: 'l' | 'r', x: number, y: number, z: number, k = 1) => { used[s] = true; this.place(s, x, y, z, dt, k); };
    const sip = act === 'drink' && seated ? Math.max(0, Math.sin(this.t * 0.52 + r.pos[0]) - 0.55) / 0.45 : 0;
    if (r.carry) { put('l', 0.17, 1.06, 0.3); put('r', -0.17, 1.06, 0.3); }
    else if (act === 'wipe') { const a = this.t * 2.6, rest = Math.sin(this.t * 0.35) > 0.55; put('r', rest ? -0.24 : -0.05 + Math.sin(a) * 0.2, 1.13 / this.k, rest ? 0.34 : 0.42 + Math.cos(a) * 0.06); put('l', 0.26, 1.13 / this.k, 0.36); }
    else if (act === 'sweep') { const a = Math.sin(this.t * 3.3); put('r', -0.05 + a * 0.16, 1.16, 0.26); put('l', 0.06 + a * 0.24, 0.9, 0.32); }
    else if (act === 'hammer' && !walking) { const a = Math.max(0, Math.sin(this.t * 4.2)); put('r', -0.16, 0.92 + a * 0.42, 0.42 - a * 0.12); put('l', 0.14, 0.86, 0.42); }
    else if (act === 'pray' && !walking) { put('l', 0.035, 1.2, 0.24); put('r', -0.035, 1.2, 0.24); }
    else if (act === 'fish' && !walking) { const a = Math.sin(this.t * 0.7) * 0.02; put('l', 0.1, 1.02 + a, 0.34); put('r', -0.08, 0.95 + a, 0.24); }
    else if (act === 'buy' && !walking && r.talking <= 0) { const a = Math.sin(this.t * 0.6) > 0.2 ? 1 : 0; put('r', -0.18, 1.05 + a * 0.12, 0.3 + a * 0.12); }
    else if (act === 'tend' && !walking && r.talking <= 0) { const a = Math.sin(this.t * 0.31) > 0.1 ? Math.sin(this.t * 2.2) * 0.14 : 0; put('r', -0.18 + a, 1.13 / this.k, 0.38); put('l', 0.24, 1.13 / this.k, 0.36); }
    else if (act === 'load' && !walking) { put('l', 0.2, 0.72, 0.42); put('r', -0.2, 0.72, 0.42); }
    else if (seated && (act === 'drink' || act === 'sit' || act === 'chat' || nap) && r.talking <= 0) {
      const inside = r.pos[1] > 0.2;
      if (nap) { put('l', 0.12, table, 0.34); put('r', -0.12, table, 0.34); }
      else if (!inside) { put('l', 0.1, 0.56 / this.k, 0.26); put('r', -0.1, 0.56 / this.k, 0.26); }
      else { put('l', 0.18, table, 0.3); put('r', THREE.MathUtils.lerp(-0.16, -0.03, sip), THREE.MathUtils.lerp(table + 0.03, 1.16, sip), THREE.MathUtils.lerp(0.36, 0.17, sip), 1); }
    } else if (act === 'guard' || (this.armed && !seated && !walking)) put('r', -0.3, 1.04, 0.16);
    for (const s of ['l', 'r'] as const) {
      if (!used[s]) this.hold[s] = Math.max(0, this.hold[s] - dt * 3.5);
      const k = THREE.MathUtils.smoothstep(this.hold[s], 0, 1);
      if (k < 0.01) continue;
      const a = b[`arm1_${s}`]!, c = b[`arm2_${s}`]!, e = b[`hand_${s}`]!, keep = [a, c].map((o) => o.quaternion.clone());
      const goal = local(this.aim[s]);
      reach(a, c, e, goal, v(s === 'l' ? 0.7 : -0.7, -1, -0.35).applyQuaternion(q), q);
      [a, c].forEach((o, i) => o.quaternion.copy(keep[i]!.slerp(o.quaternion, k)));
    }
    root.updateMatrixWorld(true);
    const palm = (s: 'l' | 'r') => root.worldToLocal(b[`grip_${s}`]!.getWorldPosition(v()));
    if (act === 'wipe') { P.cloth.visible = true; P.cloth.position.copy(palm('r')).add(v(0, -0.03, 0)); }
    if (act === 'sweep') {
      P.broom.visible = true;
      const hi = palm('r'), lo = palm('l'), d = hi.clone().sub(lo).normalize();
      P.broom.quaternion.setFromUnitVectors(v(0, 1, 0), d); P.broom.position.copy(lo).addScaledVector(d, -lo.y / Math.max(d.y, 0.3));
    }
    if (r.carry) { P.box.visible = true; P.box.position.copy(palm('l')).add(palm('r')).multiplyScalar(0.5).add(v(0, -0.2, 0.06)); }
    if (seated && act === 'drink' && r.pos[1] > 0.2 && r.talking <= 0) { P.mug.visible = true; P.mug.position.copy(palm('r')).add(v(0, -0.055, 0.03)); P.mug.rotation.set(-sip * 0.95, 0.3, 0); }
    if (this.armed && !seated) { P.spear.visible = true; const g = palm('r'); P.spear.position.set(g.x, 1.13, g.z + 0.02); }

    // 看向玩家：頭先轉，身體不動
    const H = this.head.getWorldPosition(v()), to = eye.clone().sub(H), yaw = Math.atan2(to.x, to.z) - r.yaw, near = r.asked > 0 ? 1 : r.notice;
    const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw)), ok = Math.abs(turn) < 1.9 && !nap;
    const wy = ok ? THREE.MathUtils.clamp(turn, -1.0, 1.0) * near : Math.sin(this.t * 0.31 + r.pos[2]) * 0.28 * (1 - walking), wp = ok ? THREE.MathUtils.clamp(-Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.5, 0.5) * near : nap ? 0.35 : 0;
    const kk = 1 - Math.exp(-5.5 * dt);
    this.look.yaw += (wy - this.look.yaw) * kk; this.look.pitch += (wp - this.look.pitch) * kk;
    b.neck!.quaternion.multiply(TMP.setFromEuler(EU.set(this.look.pitch * 0.35 - this.bow * 0.2, this.look.yaw * 0.4, 0, 'YXZ')));
    b.head!.quaternion.multiply(TMP.setFromEuler(EU.set(this.look.pitch * 0.65, this.look.yaw * 0.6, 0, 'YXZ')));
    this.face.mood = nap ? 8 : this.mood;
    this.face.talking = r.talking > 0;
    this.face.update(nap ? 1 : this.t);
    this.sway.update(dt);
  }
  seatH = 0;
  /** 拿長矛的守衛。 */
  armed = false;
}
