import { mixPose, unit, view, type Player, type Pose, type SkillId, type V3 } from '@hengmu/core';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { dress } from '../look.ts';

const v = () => new THREE.Vector3();
const A = v(), B = v(), C = v(), D = v(), E = v(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QP = new THREE.Quaternion(), M = new THREE.Matrix4();

/** 兩段骨骼定位：讓 end 到達 target，肘或膝朝 pole 方向。骨架的初始旋轉皆為零。 */
export function reach(upper: THREE.Object3D, lower: THREE.Object3D, end: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3, body: THREE.Quaternion): void {
  const parent = upper.parent!;
  parent.updateWorldMatrix(true, false);
  parent.getWorldQuaternion(QP);
  A.copy(upper.position).applyMatrix4(parent.matrixWorld);
  const a = lower.position.length(), b = end.position.length();
  D.copy(target).sub(A);
  const d = THREE.MathUtils.clamp(D.length(), Math.abs(a - b) + 1e-3, (a + b) * 0.999);
  D.normalize();
  const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(a * a - x * x, 0));
  B.copy(pole).addScaledVector(D, -pole.dot(D)).normalize();
  C.copy(D).multiplyScalar(x).addScaledVector(B, h);
  E.copy(D).multiplyScalar(d).sub(C);
  // 以身體朝向為基準做最小旋轉，手臂才不會扭轉
  Q1.setFromUnitVectors(B.copy(lower.position).normalize().applyQuaternion(body), C.normalize()).multiply(body);
  upper.quaternion.copy(QP.invert()).multiply(Q1);
  Q2.setFromUnitVectors(B.copy(end.position).normalize().applyQuaternion(body), E.normalize()).multiply(body);
  lower.quaternion.copy(Q1.invert()).multiply(Q2);
}

/** 每一招的左手在做什麼：握柄、張開平衡、往前招、撐地。不看光也認得出是哪一招。 */
const LEFT: Record<SkillId, { ready: V3 | 'hilt'; go: V3 | 'hilt'; curl: number }> = {
  dawn: { ready: 'hilt', go: 'hilt', curl: 1 }, gale: { ready: [-0.3, -0.46, -0.36], go: 'hilt', curl: 1 },
  chase: { ready: [-0.2, -0.3, -0.5], go: [-0.34, -0.42, -0.2], curl: 0.9 }, trefoil: { ready: [-0.36, -0.2, -0.46], go: [-0.4, -0.16, -0.4], curl: 0.1 },
  bough: { ready: [-0.17, -0.16, -0.56], go: [-0.36, -0.28, -0.3], curl: 0.15 }, stoop: { ready: [-0.3, -0.52, -0.5], go: [-0.33, -0.6, -0.44], curl: 0.1 },
};

/** 玩家自己的身體、雙手和劍。 */
export class Hero {
  readonly root = new THREE.Group();
  readonly sword = new THREE.Group();
  private readonly bone: Record<string, THREE.Object3D> = {};
  private readonly mixer: THREE.AnimationMixer;
  private readonly idle: THREE.AnimationAction;
  private readonly walk: THREE.AnimationAction;
  private readonly rest: Record<string, THREE.Vector3> = {};
  private sway = { x: 0, y: 0, yaw: 0, pitch: 0 };
  /** 手與劍被震開再回位的彈簧：位置三軸，以及劍尖左右、上下甩的角度。鏡頭不參與。 */
  private readonly rock = { p: [0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0] };
  jolt(x: number, y: number, z: number, side: number, tip: number): void { [x, y, z, side, tip].forEach((k, i) => { this.rock.v[i] = THREE.MathUtils.clamp(this.rock.v[i]! + k, -9, 9); }); }
  private settle(dt: number, pose: Pose): Pose {
    const { p, v } = this.rock; for (let n = Math.max(1, Math.ceil(dt * 120)), h = Math.min(dt, 0.1) / n; n > 0; n--) for (let i = 0; i < 5; i++) { v[i]! += (-p[i]! * 190 - v[i]! * 17) * h; p[i]! += v[i]! * h; }
    if (p.every((q) => Math.abs(q) < 1e-4)) return pose;
    const d = pose.dir, side: V3 = [d[1], -d[0], 0];
    return { grip: [pose.grip[0] + p[0]!, pose.grip[1] + p[1]!, pose.grip[2] + p[2]!], dir: unit([d[0] + side[0] * p[3]!, d[1] + side[1] * p[3]! + p[4]! * 0.5, d[2] + p[4]!]), edge: pose.edge };
  }
  /** 走路循環的位置，供腳步聲使用。 */
  phase = 0;

  constructor(scene: THREE.Scene, body: GLTF, sword: GLTF) {
    dress(body.scene);
    dress(sword.scene);
    this.root.add(body.scene);
    this.sword.add(sword.scene);
    this.sword.traverse((o) => { o.frustumCulled = false; });
    body.scene.traverse((o) => { this.bone[o.name] = o; });
    for (const s of ['l', 'r'] as const) for (const k of ['clav', 'arm1', 'arm2', 'hand', 'grip']) this.rest[`${k}_${s}`] = this.bone[`${k}_${s}`]!.position.clone();
    this.mixer = new THREE.AnimationMixer(body.scene);
    const act = (n: string) => this.mixer.clipAction(body.animations.find((a) => a.name === n)!);
    this.idle = act('待機'); this.walk = act('行走');
    this.idle.play(); this.walk.play();
    // 看不見的頭，只負責投影
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    head.castShadow = true;
    head.position.set(0, 0.13, 0);
    this.bone.head!.add(head);
    scene.add(this.root, this.sword);
  }

  /** 身體、雙腳與呼吸；戰鬥和空手走動共用。 */
  private body(dt: number, p: Pick<Player, 'vel' | 'ground' | 'crouched'>, at: THREE.Vector3, yaw: number, pitch: number, seat = 0): THREE.Quaternion {
    const speed = Math.hypot(p.vel[0], p.vel[2]);
    const moving = THREE.MathUtils.smoothstep(speed, 0.3, 2.4) * (p.ground ? 1 : 0.2);
    const ahead = -(p.vel[0] * Math.sin(yaw) + p.vel[2] * Math.cos(yaw)) >= -0.3 ? 1 : -1;
    const rate = (speed / 1.35) * ahead * 0.62;
    this.phase += dt * Math.abs(rate) / 1.04;
    this.idle.setEffectiveWeight(1 - moving);
    this.walk.setEffectiveWeight(moving).setEffectiveTimeScale(rate);
    // 往下看時身體略往後，才不會看進衣領
    const down = Math.max(0, -pitch - 0.25);
    const back = 0.15 - down * 0.08;
    this.root.position.set(at.x + Math.sin(yaw) * back, at.y - p.crouched * 0.5 + (seat ? seat - 0.84 : 0), at.z + Math.cos(yaw) * back);
    this.root.rotation.y = yaw + Math.PI;
    const b = this.bone;
    // 動作系統只在數值改變時才寫回骨骼，所以先還原上一格，再疊加前後傾
    for (const n of ['spine', 'chest'] as const) if (this.lean[n]) b[n]!.quaternion.copy(this.lean[n]);
    this.mixer.update(dt);
    for (const n of ['spine', 'chest'] as const) (this.lean[n] ??= new THREE.Quaternion()).copy(b[n]!.quaternion);
    b.spine!.rotateX(-down * 0.42);
    b.chest!.rotateX(-down * 0.25);
    this.root.updateMatrixWorld(true);
    const body = this.root.getWorldQuaternion(new THREE.Quaternion());
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    if (seat) {
      for (const [s, x] of [['l', -1], ['r', 1]] as const) {
        const f = b[`foot_${s}`]!;
        const t = at.clone().addScaledVector(fwd, 0.36 - back).add(new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(x * 0.12));
        t.y = at.y + 0.09;
        reach(b[`leg1_${s}`]!, b[`leg2_${s}`]!, f, t, fwd.clone().setY(1.2), body);
        f.parent!.updateWorldMatrix(true, false);
        f.quaternion.copy(f.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(body);
      }
    } else if (p.crouched > 0.02) {
      for (const [s, x] of [['l', 1], ['r', -1]] as const) {
        const f = b[`foot_${s}`]!;
        const t = f.getWorldPosition(new THREE.Vector3());
        t.y = Math.max(t.y + p.crouched * 0.5, at.y + 0.085);
        t.addScaledVector(fwd, 0.16 * x * p.crouched);
        reach(b[`leg1_${s}`]!, b[`leg2_${s}`]!, f, t, fwd, body);
        f.parent!.updateWorldMatrix(true, false);
        f.quaternion.copy(f.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(body);
      }
    }
    this.moving = moving;
    return body;
  }
  private moving = 0;

  update(dt: number, p: Player, at: THREE.Vector3, eye: THREE.Vector3, yaw: number, pitch: number, pose: Pose, shake: number): void {
    pose = this.settle(dt, pose); const body = this.body(dt, p, at, yaw, pitch), moving = this.moving;
    // 手部的慣性：轉動視角時劍會稍微落後
    const k = 1 - Math.exp(-14 * dt);
    const dy = Math.atan2(Math.sin(yaw - this.sway.yaw), Math.cos(yaw - this.sway.yaw));
    this.sway.x += (THREE.MathUtils.clamp(dy * 1.1, -0.06, 0.06) - this.sway.x) * k;
    this.sway.y += (THREE.MathUtils.clamp(-(pitch - this.sway.pitch) * 1.0, -0.05, 0.05) - this.sway.y) * k;
    this.sway.yaw = yaw; this.sway.pitch = pitch;
    // 出招時收起呼吸與走路的晃動，逐漸切換才不會抖一下
    this.calm += ((p.move ? 0.15 : 1) - this.calm) * (1 - Math.exp(-12 * dt));
    const steady = this.calm; this.tire += ((p.spent ? 1 : 0) - this.tire) * (1 - Math.exp(-5 * dt)); if (this.tire > 0.01) pose = { ...pose, dir: unit([pose.dir[0], pose.dir[1] - 0.34 * this.tire * steady, pose.dir[2] - 0.12 * this.tire * steady]) };
    const step = this.phase * Math.PI * 2;
    const bob = moving * steady * (0.35 + shake * 0.65);
    const grip: V3 = [pose.grip[0] + this.sway.x * steady + Math.sin(step) * 0.012 * bob, pose.grip[1] + this.sway.y * steady + Math.abs(Math.cos(step)) * 0.016 * bob - 0.008 * bob + Math.sin(performance.now() / 900) * 0.0035 * steady - this.tire * (0.07 + 0.016 * Math.sin(performance.now() / 260)) * steady, pose.grip[2]];
    const world = (q: V3) => new THREE.Vector3(...view(q, yaw, pitch));
    const hold = world(grip).add(eye), dir = world(pose.dir), edge = world(pose.edge);

    // 劍：+Y 為劍尖，+X 為刃口
    edge.addScaledVector(dir, -edge.dot(dir)).normalize();
    M.makeBasis(edge, dir, E.crossVectors(edge, dir));
    this.sword.position.copy(hold);
    this.sword.quaternion.setFromRotationMatrix(M);

    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    this.hand('r', hold, dir, yaw, pitch, body, right, 1);
    // 左手：出大招時扶住劍柄，格擋時推著劍身，平時自然備戰
    const art = p.skill ? LEFT[p.skill] : p.charging ? LEFT[p.charging] : null, free = art && (p.skill ? art.go : art.ready), both = free === 'hilt' || p.move?.name === '下劈';
    const left: V3 = free && free !== 'hilt' && !p.blocking ? [free[0], free[1], free[2]] : p.blocking ? add3(grip, pose.dir, 0.42) : both ? add3(grip, pose.dir, -0.1) : [-0.3 + this.sway.x * 0.6 - Math.sin(step) * 0.02 * bob, -0.46 + Math.abs(Math.sin(step)) * 0.03 * bob + this.sway.y, -0.36 - Math.sin(step) * 0.05 * bob];
    this.leftAt ??= new THREE.Vector3(...left);
    this.leftAt.lerp(B.set(...left), 1 - Math.exp(-16 * dt));
    const near = world([this.leftAt.x, this.leftAt.y, this.leftAt.z]).add(eye);
    const side = p.blocking || both ? dir : world([0.45, 0.75, -0.5]).normalize();
    this.hand('l', near, side, yaw, pitch, body, right, both ? 1 : p.blocking ? 0.25 : art ? art.curl : 0.55);
  }
  private leftAt?: THREE.Vector3;
  private calm = 1; private tire = 0;
  private readonly lean: Partial<Record<'spine' | 'chest', THREE.Quaternion>> = {};

  /** 讓手掌包住握把：thumb 為拇指側的方向，curl 為手指彎曲程度。 */
  private hand(s: 'l' | 'r', hold: THREE.Vector3, thumb: THREE.Vector3, yaw: number, pitch: number, body: THREE.Quaternion, right: THREE.Vector3, curl: number): void {
    const b = this.bone, x = s === 'l' ? 1 : -1;
    const clav = b[`clav_${s}`]!;
    clav.position.copy(this.rest[`clav_${s}`]!);
    clav.updateWorldMatrix(true, true);
    const shoulder = b[`arm1_${s}`]!.getWorldPosition(new THREE.Vector3());
    const arm = this.rest[`grip_${s}`]!.clone().normalize();
    // 手指方向：由肩膀指向握把，並與握把垂直
    const f = hold.clone().sub(shoulder).addScaledVector(new THREE.Vector3(...view([x * 0.18, 0, -0.5], yaw, pitch)), 1);
    f.addScaledVector(thumb, -f.dot(thumb)).normalize();
    const side = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3().crossVectors(side, arm).multiplyScalar(x);
    const upW = new THREE.Vector3().crossVectors(thumb, f).multiplyScalar(x);
    const from = new THREE.Matrix4().makeBasis(arm, side, up), to = new THREE.Matrix4().makeBasis(f, thumb, upW);
    const q = new THREE.Quaternion().setFromRotationMatrix(to.multiply(from.transpose()));
    const wrist = hold.clone().addScaledVector(f, -0.066).addScaledVector(upW, 0.026);
    // 手臂不夠長時，由肩膀往前送；真人揮劍也是如此
    const length = (this.rest[`arm2_${s}`]!.length() + this.rest[`hand_${s}`]!.length()) * 0.97;
    const gap = wrist.clone().sub(shoulder), short = gap.length() - length;
    if (short > 0) {
      const push = gap.normalize().multiplyScalar(short).applyQuaternion(clav.parent!.getWorldQuaternion(new THREE.Quaternion()).invert());
      clav.position.add(push);
    }
    const pole = new THREE.Vector3(0, -1, 0).addScaledVector(right, -x * 0.55);
    reach(b[`arm1_${s}`]!, b[`arm2_${s}`]!, b[`hand_${s}`]!, wrist, pole, body);
    const h = b[`hand_${s}`]!;
    h.parent!.updateWorldMatrix(true, false);
    h.quaternion.copy(h.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(q);
    b[`grip_${s}`]!.quaternion.setFromAxisAngle(side, -x * curl * 1.9);
  }

  /** 空手走動：手臂隨步伐擺動，需要時伸手去碰東西。 */
  stroll(dt: number, p: Pick<Player, 'vel' | 'ground' | 'crouched'>, at: THREE.Vector3, yaw: number, pitch: number, seat: number, hands: { r: Grasp | null; l: Grasp | null }): void {
    for (const s of ['l', 'r'] as const) for (const n of [`arm1_${s}`, `arm2_${s}`, `hand_${s}`, `grip_${s}`]) if (this.bare[n]) this.bone[n]!.quaternion.copy(this.bare[n]);
    for (const s of ['l', 'r'] as const) this.bone[`clav_${s}`]!.position.copy(this.rest[`clav_${s}`]!);
    const body = this.body(dt, p, at, yaw, pitch, seat);
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    for (const s of ['l', 'r'] as const) {
      const names = [`arm1_${s}`, `arm2_${s}`, `hand_${s}`, `grip_${s}`];
      for (const n of names) (this.bare[n] ??= new THREE.Quaternion()).copy(this.bone[n]!.quaternion);
      const g = hands[s];
      if (!g || g.k < 0.01) continue;
      const calm = names.map((n) => this.bone[n]!.quaternion.clone()), c0 = this.rest[`clav_${s}`]!;
      this.hand(s, g.pos, g.thumb, yaw, pitch, body, right, g.curl);
      const k = THREE.MathUtils.smoothstep(g.k, 0, 1);
      names.forEach((n, i) => this.bone[n]!.quaternion.copy(calm[i]!.slerp(this.bone[n]!.quaternion, k)));
      this.bone[`clav_${s}`]!.position.lerpVectors(c0, this.bone[`clav_${s}`]!.position.clone(), k);
    }
    this.root.updateMatrixWorld(true);
  }
  private readonly bare: Record<string, THREE.Quaternion> = {};
  /** 手掌握住的位置。 */
  palm(s: 'l' | 'r', out: THREE.Vector3): THREE.Vector3 { return this.bone[`grip_${s}`]!.getWorldPosition(out); }

  blade(): [THREE.Vector3, THREE.Vector3] {
    this.sword.updateMatrixWorld();
    return [new THREE.Vector3(0, 0.16, 0).applyMatrix4(this.sword.matrixWorld), new THREE.Vector3(0, 0.83, 0).applyMatrix4(this.sword.matrixWorld)];
  }
}

/** 手要去的地方：位置、拇指朝向、彎曲程度，以及伸出的程度。 */
export interface Grasp { pos: THREE.Vector3; thumb: THREE.Vector3; curl: number; k: number }

const add3 = (a: V3, d: V3, k: number): V3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
export const blendPose = mixPose;
