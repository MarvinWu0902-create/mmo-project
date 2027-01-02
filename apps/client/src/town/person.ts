import type { Doing, Resident } from '@hengmu/core';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Face, Sway } from '../actor.ts';
import { reach } from '../game/hero.ts';
import { dress } from '../look.ts';
import { GEAR } from './gear.ts';

/** 坐在地上或蹲著的動作，以及臀部離地多高。 */
const LOW: Partial<Record<Doing, number>> = { listen: 0.16, crouch: 0.34, doze: 0.5, stoop: 0.26 };
/** 大家一起做的動作共用同一個拍子。 */
export const beat = { t: 0, rain: 0 };

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TMP = new THREE.Quaternion(), EU = new THREE.Euler();
export interface Props { mug: THREE.Object3D; broom: THREE.Object3D; box: THREE.Object3D; cloth: THREE.Object3D; spear: THREE.Object3D }
type Gear = keyof typeof GEAR;

/** 慢慢舉起、快速落下。 */
function swing(t: number): number { const k = (((t * 0.62) % 1) + 1) % 1; return k < 0.62 ? 1 - THREE.MathUtils.smoothstep(k, 0.08, 0.55) : THREE.MathUtils.smoothstep(k, 0.64, 0.74); }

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
  private readonly gear: Partial<Record<Gear, THREE.Object3D>> = {};
  /** 用到時才做出來的道具。 */
  private tool(k: Gear): THREE.Object3D { let o = this.gear[k]; if (!o) { o = this.gear[k] = GEAR[k](); this.root.add(o); } o.visible = true; return o; }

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
    this.root.rotation.order = 'YXZ'; scene.add(this.root);
  }

  /** 角色座標裡的位置，以標準身高換算。 */
  private place(s: 'l' | 'r', x: number, y: number, z: number, dt: number, k = 1): void {
    this.hold[s] = Math.min(1, this.hold[s] + dt * 4 * k);
    this.aim[s].lerp(v(x * this.k, y * (this.k < 0.8 ? this.k + 0.04 : this.k), z * this.k), this.hold[s] < 0.1 ? 1 : 1 - Math.exp(-14 * dt));
  }

  /** 站著時的習慣動作：插腰、抱胸、背手、遮著眼睛看遠方。每個人不同，隔一陣子會換。 */
  private pose(r: Resident, T: number, put: (s: 'l' | 'r', x: number, y: number, z: number) => void): boolean {
    const me = Math.abs(Math.sin(r.pos[0] * 12.9 + r.pos[2] * 78.2) * 437.5), phase = Math.floor(T / 11 + me), k = Math.floor(Math.abs(Math.sin(phase * 91.7 + me) * 997)) % 7, a = Math.sin(T * 1.3 + me) * 0.008;
    if (k === 0) { put('l', 0.24, 0.98 + a, 0.05); put('r', -0.24, 0.98 + a, 0.05); }
    else if (k === 1) { put('l', -0.1, 1.13 + a, 0.13); put('r', 0.1, 1.08 + a, 0.155); }
    else if (k === 2) { put('l', 0.04, 0.9 + a, -0.2); put('r', -0.04, 0.92 + a, -0.2); }
    else if (k === 3) { put('r', -0.24, 0.98 + a, 0.05); }
    else if (k === 4) { put('l', 0.06, 0.86 + a, 0.17); put('r', -0.06, 0.87 + a, 0.18); }
    else if (k === 5 && r.act === 'look') put('r', -0.09, 1.58 + a, 0.16);
    else if (k === 5) { put('r', -0.05, 1.36 + a, 0.12); put('l', -0.06, 1.06 + a, 0.14); }
    else return false;
    return true;
  }

  update(dt: number, r: Resident, eye: THREE.Vector3, wave: number): void {
    this.t += dt;
    for (const [b, q] of this.saved) b.quaternion.copy(q);
    const act: Doing = r.asked > 0 && !r.seated && !(r.act in LOW) ? 'chat' : r.act, low = r.speed < 0.15 ? LOW[act] : undefined, seated = r.seated || low !== undefined, T = beat.t, walking = THREE.MathUtils.smoothstep(r.speed, 0.15, 0.9);
    const talk = (r.talking > 0 || (act === 'chat' && !seated)) && walking < 0.1 && act !== 'wipe' && !(act in LOW) ? (r.talking > 0 ? 1 : 0) : 0;
    const want = { 行走: walking, 說話: talk * (1 - walking), 招呼: wave * (1 - walking) * (seated ? 0 : 1), 待機: 0 };
    want.待機 = Math.max(0, 1 - want.行走 - want.說話 - want.招呼);
    for (const n of ['待機', '行走', '說話', '招呼'] as const) { this.w[n] += (want[n] - this.w[n]) * (1 - Math.exp(-9 * dt)); this.act[n].setEffectiveWeight(this.w[n]); }
    this.act.行走.setEffectiveTimeScale((r.speed / 0.86) / this.k);
    if (wave > 0 && this.w.招呼 < 0.05) this.act.招呼.time = 0.2;
    this.mixer.update(dt);
    for (const [b, q] of this.saved) q.copy(b.quaternion);

    this.sit += ((seated ? 1 : 0) - this.sit) * (1 - Math.exp(-7 * dt));
    const b = this.bone, root = this.root, hip = 0.9 * this.k;
    if (low !== undefined) this.seatH = low;
    const h = seated ? (r.task.seat || low !== undefined ? this.seatH : 0) : this.seatH;
    root.position.set(r.pos[0], r.pos[1] + (h - hip + 0.1) * this.sit, r.pos[2]);
    const bed = act === 'sleep' && !walking; this.tilt += ((bed ? -Math.PI / 2 : act === 'lean' && !walking ? -0.13 : 0) - this.tilt) * (bed ? 1 : 1 - Math.exp(-5 * dt)); root.rotation.x = this.tilt; if (bed) root.position.y = r.pos[1] + 0.56;
    root.rotation.y = r.yaw;
    const nap = bed || ((act === 'nap' || act === 'doze') && seated);
    this.bow += ((act === 'doze' ? 0.3 : nap ? 0.62 : act === 'chop' ? 0.1 + 0.45 * swing(T + r.pos[0]) : act === 'crouch' ? 0.35 : act === 'cover' ? 0.3 : act === 'drill' ? 0.12 : act === 'stretch' ? Math.max(0, Math.sin(T * 0.9)) * 0.5 : act === 'write' ? 0.22 : act === 'sweep' ? 0.2 : act === 'pray' ? 0.3 : act === 'hammer' ? 0.28 : act === 'wipe' ? 0.24 : (act === 'load' || act === 'draw') && !walking ? 0.5 : act === 'stoop' ? 0.18 : 0) - this.bow) * (1 - Math.exp(-4 * dt));
    b.spine!.rotateX(this.bow * 0.55); b.chest!.rotateX(this.bow * 0.45);
    if (!walking && !seated && !r.hauling) { const s = Math.sin(T * 0.23 + r.pos[0] * 3.1); b.hips!.rotateZ(s * 0.035); b.spine!.rotateZ(-s * 0.055); }
    if (act === 'play' && !walking) { const j = Math.abs(Math.sin(this.t * 5.2)); root.position.y += j * 0.12; }
    if (act === 'dance' && !walking) { root.rotation.y += T * 1.5 * (r.pos[0] % 2 > 1 ? 1 : -1); root.position.y += Math.abs(Math.sin(T * 4.4)) * 0.09; root.position.x += Math.sin(T * 2.2) * 0.16; }
    if (act === 'clap') root.position.y += Math.abs(Math.sin(T * 4.4)) * 0.018;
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
    for (const o of [...(Object.values(P) as THREE.Object3D[]), ...Object.values(this.gear)]) o.visible = false;
    const torch = r.task?.act === 'lantern', still = !walking, free = r.talking <= 0, me = r.pos[0] * 1.7 + r.pos[2];
    const put = (s: 'l' | 'r', x: number, y: number, z: number, k = 1) => { used[s] = true; this.place(s, x, y, z, dt, k); };
    const sip = act === 'drink' && seated ? Math.max(0, Math.sin(this.t * 0.52 + r.pos[0]) - 0.55) / 0.45 : 0;
    const wet = beat.rain > 0.2 && r.brolly && !this.indoor && !seated && !r.hauling && !r.carry && !torch && ['walk', 'chat', 'look', 'idle', 'guard', 'load', 'sweep', 'play', 'hammer', 'pray', 'fish'].includes(act);
    if (wet) { put('r', -0.17, 1.2, 0.2); }
    else if (r.hauling) { put('l', 0.3, 0.84, -0.02); put('r', -0.3, 0.84, -0.02); }
    else if (torch) { put('r', -0.26, 1.12, 0.3); }
    else if (act === 'kite' && still) { const a = Math.sin(T * 1.1 + me); put('r', -0.1, 1.34 + a * 0.07, 0.36); put('l', 0.08, 1.16 - a * 0.05, 0.34); }
    else if (act === 'shelter' && still) { const a = Math.sin(T * 0.3 + me); if (a > 0.5) { put('r', -0.14, 1.16, 0.46); put('l', 0.1, 1.06, 0.2); } else { put('r', 0.13, 1.1, 0.2); put('l', -0.13, 1.14, 0.22); } }
    else if (act === 'lute' && still) { const a = Math.sin(T * 8.8) * 0.06; put('l', 0.36, 1.2, 0.2); put('r', -0.06, 1.0 + a, 0.27); }
    else if (act === 'dance' && still) { const a = Math.sin(T * 2.2); put('l', 0.42, 1.35 + a * 0.22, 0.12); put('r', -0.42, 1.35 - a * 0.22, 0.12); }
    else if (act === 'clap' && still) { const a = Math.abs(Math.sin(T * 4.4)); put('l', 0.03 + a * 0.13, 1.16, 0.32); put('r', -0.03 - a * 0.13, 1.16, 0.32); }
    else if (act === 'tell' && still) { const a = Math.sin(T * 1.1), b = Math.sin(T * 1.7 + 1); put('l', 0.34 + a * 0.1, 1.15 + Math.max(0, b) * 0.3, 0.32); put('r', -0.34 - b * 0.1, 1.15 + Math.max(0, a) * 0.3, 0.32); }
    else if (act === 'listen') { put('l', 0.16, 0.52, 0.34); put('r', -0.16, 0.52, 0.34); }
    else if (act === 'crouch') { const a = Math.sin(T * 1.9 + me) * 0.05; put('l', 0.1, 0.5 + a, 0.5); put('r', -0.1, 0.5 - a, 0.5); }
    else if (act === 'drill' && still) { const k = swing(T * 0.9); put('r', -0.2, 1.12, 0.12 + k * 0.3); put('l', 0.04, 1.16, 0.34 + k * 0.26); }
    else if (act === 'hang' && still && free) { const a = Math.sin(T * 0.5 + me); if (a > -0.5) { put('l', 0.22 + Math.sin(T * 0.9 + me) * 0.1, 1.66, 0.3); put('r', -0.2, 1.68 + Math.sin(T * 3) * 0.02, 0.3); } else { put('l', 0.16, 0.9, 0.38); put('r', -0.16, 0.9, 0.38); } }
    else if (act === 'argue' && still) { const a = Math.sin(T * 1.3 + me), up = Math.max(0, a); put('r', -0.2, 1.05 + up * 0.28, 0.3 + up * 0.18 + Math.sin(T * 9) * 0.02 * up); if (a < 0.2) put('l', 0.3, 1.0, 0.06); else put('l', 0.34, 1.16, 0.26); }
    else if (act === 'chop' && still) { const k = swing(T + r.pos[0]); put('r', -0.05, 1.62 - k * 0.72, 0.16 + k * 0.36); put('l', 0.05, 1.5 - k * 0.72, 0.16 + k * 0.34); }
    else if (act === 'paint' && still) { put('r', -0.1 + Math.sin(T * 1.9 + me) * 0.2, 1.3 + Math.sin(T * 0.63) * 0.22, 0.44); put('l', 0.24, 1.0, 0.24); }
    else if (act === 'cover' && still) { put('l', 0.055, 1.44, 0.15); put('r', -0.055, 1.44, 0.15); }
    else if (act === 'stretch' && still) { const a = Math.sin(T * 0.9); put('l', 0.16 + Math.max(0, -a) * 0.4, a > 0 ? 1.1 - a * 0.5 : 1.3 - a * 0.52, 0.14 + Math.max(0, a) * 0.34); put('r', -0.16 - Math.max(0, -a) * 0.4, a > 0 ? 1.1 - a * 0.5 : 1.3 - a * 0.52, 0.14 + Math.max(0, a) * 0.34); }
    else if (act === 'write' && seated) { put('l', 0.13, 0.86, 0.33); put('r', -0.07 + Math.sin(T * 5 + me) * 0.03, 0.92, 0.32); }
    else if (act === 'feast' && seated) { const a = Math.max(0, Math.sin(T * 0.7 + me) - 0.3) / 0.7; put('l', 0.18, table, 0.34); put('r', -0.16 + a * 0.12, table + 0.03 + a * 0.42, 0.38 - a * 0.2); }
    else if (r.task?.pail && r.act === 'walk') put('r', -0.3, 0.72, 0.06);
    else if (act === 'lean' && still && free) { const a = Math.sin(T * 0.7 + me) * 0.008; put('l', -0.1, 1.13 + a, 0.13); put('r', 0.1, 1.08 + a, 0.155); }
    else if (act === 'snack' && free && still) { const a = Math.max(0, Math.sin(T * 0.8 + me) - 0.2) / 0.8; put('r', -0.13 + a * 0.1, (seated ? 0.95 : 1.12) + a * (seated ? 0.24 : 0.36), 0.28 - a * 0.13); }
    else if (act === 'stoop') { put('l', 0.14, 0.6, 0.34); put('r', -0.14, 0.6, 0.34); }
    else if (act === 'read' && seated) { put('l', 0.1, 0.98, 0.3); put('r', -0.1, 0.98, 0.3); }
    else if (act === 'draw' && still) { const a = Math.sin(T * 1.4) * 0.05; put('l', 0.12, 0.62 + a, 0.46); put('r', -0.12, 0.62 + a, 0.46); }
    else if (r.carry) { put('l', 0.17, 1.06, 0.3); put('r', -0.17, 1.06, 0.3); }
    else if (still && !seated && free && !this.armed && r.asked <= 0 && (act === 'chat' || act === 'look' || act === 'idle' || act === 'buy') && this.pose(r, T, put)) { /* 已擺好姿勢 */ }
    else if (act === 'wipe') { const a = this.t * 2.6, rest = Math.sin(this.t * 0.35) > 0.55; put('r', rest ? -0.24 : -0.05 + Math.sin(a) * 0.2, 1.13 / this.k, rest ? 0.34 : 0.42 + Math.cos(a) * 0.06); put('l', 0.26, 1.13 / this.k, 0.36); }
    else if (act === 'sweep') { const a = Math.sin(this.t * 3.3); put('r', -0.05 + a * 0.16, 1.16, 0.26); put('l', 0.06 + a * 0.24, 0.9, 0.32); }
    else if (act === 'hammer' && !walking) { const a = Math.max(0, Math.sin(this.t * 4.2)); put('r', -0.16, 0.92 + a * 0.42, 0.42 - a * 0.12); put('l', 0.14, 0.86, 0.42); }
    else if (act === 'pray' && !walking) { put('l', 0.035, 1.2, 0.24); put('r', -0.035, 1.2, 0.24); }
    else if (act === 'fish' && !walking) { const a = Math.sin(this.t * 0.7) * 0.02; put('l', 0.1, 1.02 + a, 0.34); put('r', -0.08, 0.95 + a, 0.24); }
    else if (act === 'buy' && !walking && r.talking <= 0) { const a = Math.sin(this.t * 0.6) > 0.2 ? 1 : 0; put('r', -0.18, 1.05 + a * 0.12, 0.3 + a * 0.12); }
    else if (act === 'tend' && !walking && r.talking <= 0) { const a = Math.sin(this.t * 0.31) > 0.1 ? Math.sin(this.t * 2.2) * 0.14 : 0; put('r', -0.18 + a, 1.13 / this.k, 0.38); put('l', 0.24, 1.13 / this.k, 0.36); }
    else if (act === 'load' && !walking) { put('l', 0.2, 0.72, 0.42); put('r', -0.2, 0.72, 0.42); }
    else if (seated && (act === 'drink' || act === 'sit' || act === 'chat' || nap) && r.talking <= 0) {
      const inside = this.indoor;
      if (nap) { put('l', 0.12, table, 0.34); put('r', -0.12, table, 0.34); }
      else if (!inside) { put('l', 0.1, 0.56 / this.k, 0.26); put('r', -0.1, 0.56 / this.k, 0.26); }
      else { put('l', 0.18, table, 0.3); put('r', THREE.MathUtils.lerp(-0.16, -0.03, sip), THREE.MathUtils.lerp(table + 0.03, 1.16, sip), THREE.MathUtils.lerp(0.36, 0.17, sip), 1); }
    } else if (act === 'guard' || (this.armed && !seated && !walking && !bed)) put('r', -0.3, 1.04, 0.16);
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
    const both = (k: Gear, rx: number, ry: number, rz: number, x = 0, y = 0, z = 0) => { const o = this.tool(k), g = palm('r'); o.position.set(g.x + x, g.y + y, g.z + z); o.rotation.set(rx, ry, rz); };
    if (wet) both('umbrella', 0.06, 0, 0.05, 0.05, 0.02, -0.06);
    if (r.task?.pail && r.act === 'walk') both('pail', 0, 0, 0);
    if (act === 'snack' && free && still) both('bun', 0, 0, 0, 0, 0.02, 0.03);
    if (act === 'read' && seated) { const o = this.tool('slate'), g = palm('l'); o.position.set(g.x - 0.1, g.y + 0.03, g.z + 0.02); o.rotation.set(0.7, 0, 0); }
    if (r.hauling) { const o = this.tool('cart'); o.position.set(0, 0, -1.42); }
    if (torch) both('lantern', 0, 0, 0);
    if (act === 'lute' && still) both('lute', -0.1, 0, -1.15, 0, -0.02, -0.02);
    if (act === 'chop' && still) both('axe', -0.5 + swing(T + r.pos[0]) * 1.9, 0, 0);
    if (act === 'paint' && still) both('brush', 0, 0, 0);
    if (act === 'write' && seated) { const o = this.tool('slate'), g = palm('l'); o.position.set(g.x - 0.13, g.y + 0.02, g.z + 0.02); o.rotation.set(0.35, 0, 0); }
    if (r.carry) { P.box.visible = true; P.box.position.copy(palm('l')).add(palm('r')).multiplyScalar(0.5).add(v(0, -0.2, 0.06)); }
    if (seated && act === 'drink' && this.indoor && r.talking <= 0) { P.mug.visible = true; P.mug.position.copy(palm('r')).add(v(0, -0.055, 0.03)); P.mug.rotation.set(-sip * 0.95, 0.3, 0); }
    if (act === 'drill' && still) { P.spear.visible = true; const g = palm('r'); P.spear.rotation.set(Math.PI / 2 - 0.12, 0, 0); P.spear.position.set(g.x, g.y, g.z + 0.3); } else if (this.armed && !seated && !bed) { P.spear.visible = true; P.spear.rotation.set(0, 0, 0); const g = palm('r'); P.spear.position.set(g.x, 1.13, g.z + 0.02); }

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
  seatH = 0; private tilt = 0;
  /** 在屋裡（桌邊會拿杯子）。 */
  indoor = false;
  /** 拿長矛的守衛。 */
  armed = false;
}
