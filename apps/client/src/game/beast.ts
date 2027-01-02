import { SCALE, unit, view, type Ally, type V3, type Wolf, type WolfState } from '@hengmu/core';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { dress } from '../look.ts';
import { RELAY_LIGHT, Trail } from './fx.ts';
import { reach } from './hero.ts';

const CLIP: Record<WolfState, string> = { idle: '待機', walk: '行走', trot: '奔跑', alert: '警戒', howl: '長嗥', lie: '伏臥', enter: '奔跑', circle: '橫移', feint: '奔跑', crouch: '撲擊預備', leap: '騰空', land: '落地', close: '奔跑', bite: '咬擊', hurt: '受擊', broken: '破綻', retreat: '橫移', dead: '倒下' };
const LOOPS = new Set(['奔跑', '橫移', '破綻', '待機', '行走', '警戒', '伏臥']);

/** 鬃尾狼的畫面：動作、閃白，以及撲擊路線的地面提示。 */
export class Beast {
  readonly root = new THREE.Group();
  private readonly mixer: THREE.AnimationMixer;
  private readonly clips: THREE.AnimationClip[];
  private current?: THREE.AnimationAction;
  private state?: WolfState;
  private readonly skin: THREE.MeshToonMaterial;
  private readonly mark: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  readonly from = new THREE.Vector3();
  readonly to = new THREE.Vector3();
  flash = 0;
  /** 受擊的短暫停頓，只停這隻狼的動作，不停整個畫面。 */
  hold = 0;
  // 被打歪的角度與彈回速度
  private readonly tilt = { x: 0, z: 0, vx: 0, vz: 0 };
  /** 已經不在附近，下一格移除。 */
  stale = false;

  constructor(private readonly scene: THREE.Scene, source: GLTF, readonly wolf: Wolf) {
    const body = clone(source.scene);
    this.skin = dress(body, { own: true })!;
    this.root.add(body);
    body.scale.setScalar(SCALE * wolf.size);
    this.clips = source.animations;
    this.mixer = new THREE.AnimationMixer(body);
    this.mark = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { k: { value: 0 }, lock: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 u; uniform float k, lock;
        void main(){ float along = 1.0 - u.y; float side = 1.0 - abs(u.x - 0.5) * 2.0;
          float arrow = smoothstep(0.0, 0.25, side) * step(along, k);
          float band = 0.35 + 0.65 * smoothstep(0.35, 0.5, fract(along * 4.0 - abs(u.x - 0.5) * 1.2));
          vec3 c = mix(vec3(0.25, 0.08, 0.1), vec3(1.0, 0.35, 0.12), lock);
          gl_FragColor = vec4(c, arrow * band * (0.34 + lock * 0.4) * (1.0 - along * 0.55)); }`,
    }));
    this.mark.visible = false;
    scene.add(this.root, this.mark);
    this.to.set(...wolf.pos);
    this.from.copy(this.to);
  }

  /** 依劍的方向把狼打歪。power 為 1 左右，重擊更大。 */
  knock(dir: string | undefined, yaw: number, power: number): void {
    const side = dir === 'left' ? 1 : dir === 'right' ? -1 : 0, away = dir === 'up' ? 0.9 : 0.5;
    // 由玩家的左右前後換成狼自己的方向
    const a = this.root.rotation.y - yaw;
    this.tilt.vz += (side * Math.cos(a) - away * Math.sin(a)) * 5.2 * power;
    this.tilt.vx += -(away * Math.cos(a) + side * Math.sin(a)) * 3.6 * power * (dir === 'down' ? -0.9 : 1);
  }

  /** 每個規則步驟後記錄位置，畫面在兩步之間補間。 */
  snap(): void { this.from.copy(this.to); this.to.set(this.wolf.pos[0], this.wolf.pos[1] + this.wolf.air, this.wolf.pos[2]); }

  update(dt: number, alpha: number): void {
    const w = this.wolf;
    this.root.position.lerpVectors(this.from, this.to, alpha);
    const d = Math.atan2(Math.sin(w.yaw - this.root.rotation.y), Math.cos(w.yaw - this.root.rotation.y));
    this.root.rotation.y += d * (1 - Math.exp(-26 * dt));
    if (w.state !== this.state) this.enter(w.state);
    const a = this.current!;
    if (w.state === 'circle' || w.state === 'retreat') a.timeScale = THREE.MathUtils.clamp(w.speed / 1.7, 0.5, 2.2) * (w.state === 'retreat' ? -1 : 1);
    if (w.state === 'walk') a.timeScale = THREE.MathUtils.clamp(w.speed / 0.78, 0.6, 2.4);
    if (w.state === 'trot') a.timeScale = THREE.MathUtils.clamp(w.speed / 5, 0.55, 1.2);
    if (w.state === 'enter' || w.state === 'close' || w.state === 'feint') a.timeScale = THREE.MathUtils.clamp(w.speed / 5, 0.7, 1.3);
    this.hold = Math.max(0, this.hold - dt);
    this.mixer.update(this.hold > 0 ? dt * 0.08 : dt);
    this.flash = Math.max(0, this.flash - dt * 8);
    (this.skin.userData.flash as { value: number }).value = this.flash * 0.55;
    const q = this.tilt, h = Math.min(dt, 1 / 30);
    q.vx += (-q.x * 210 - q.vx * 15) * h; q.vz += (-q.z * 210 - q.vz * 15) * h;
    q.x = THREE.MathUtils.clamp(q.x + q.vx * h, -0.42, 0.42); q.z = THREE.MathUtils.clamp(q.z + q.vz * h, -0.42, 0.42);
    this.root.rotation.order = 'YXZ';
    this.root.rotation.x = q.x - Math.atan(w.slope) * 0.85; this.root.rotation.z = q.z;
    const warn = w.state === 'crouch';
    this.mark.visible = warn;
    if (warn) {
      const u = this.mark.material.uniforms, left = w.tell - w.t;
      this.mark.position.copy(this.root.position).y += 0.05;
      this.mark.rotation.y = w.yaw;
      this.mark.scale.set(1, 1, 4.4);
      u.k!.value = THREE.MathUtils.clamp(w.t / (w.tell - 0.14), 0, 1);
      u.lock!.value = left < 0.14 ? 1 : 0;
    }
  }

  private enter(s: WolfState): void {
    const name = CLIP[s], clip = this.clips.find((c) => c.name === name)!;
    const next = this.mixer.clipAction(clip);
    const fade = { leap: 0.05, hurt: 0.04, land: 0.06, bite: 0.08, dead: 0.05, broken: 0.1 }[s as string] ?? (['idle', 'walk', 'lie', 'howl', 'alert', 'trot'].includes(s) ? 0.35 : 0.14);
    if (next !== this.current || !LOOPS.has(name)) {
      next.reset();
      next.setLoop(LOOPS.has(name) ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      next.clampWhenFinished = true;
      next.timeScale = 1;
      if (s === 'crouch') next.timeScale = 0.58 / this.wolf.tell;
      if (s === 'bite') next.timeScale = 0.46 / (this.wolf.tell + 0.02);
      next.setEffectiveWeight(1).play();
      if (this.current && this.current !== next) next.crossFadeFrom(this.current, fade, false);
    }
    this.current = next;
    this.state = s;
  }

  /** 取出目前姿勢的表面點，供碎裂效果使用。 */
  surface(n: number): THREE.Vector3[] {
    const out: THREE.Vector3[] = [];
    this.root.updateMatrixWorld(true);
    this.root.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (out.length || !m.isSkinnedMesh || m.material !== this.skin) return;
      const c = m.geometry.getAttribute('position').count;
      for (let i = 0; i < n; i++) out.push(m.localToWorld(m.getVertexPosition(Math.floor((i * 0.618034 % 1) * c), new THREE.Vector3())));
    });
    return out;
  }

  hide(): void { this.root.visible = false; }
  dispose(): void { this.scene.remove(this.root, this.mark); this.skin.dispose(); this.mark.geometry.dispose(); this.mark.material.dispose(); this.mixer.stopAllAction(); }
}

/**
 * 同伴打鬥時的雙手、劍與換手的光。身體、臉、走路由外面負責（城裡的 Person 就可以）：
 * 先照 ally 的 pos、yaw、speed 更新身體，再呼叫 update，這裡只蓋掉上半身。
 */
export class Mate {
  readonly sword = new THREE.Group();
  readonly from = new THREE.Vector3(); readonly to = new THREE.Vector3();
  private readonly bone: Record<string, THREE.Object3D> = {};
  private readonly trail: Trail;
  private readonly beam: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private t = 0; private lean = 0;
  /** tall 是身高（公尺）。 */
  constructor(private readonly scene: THREE.Scene, root: THREE.Object3D, sword: GLTF, readonly ally: Ally, private readonly tall = 1.7) {
    root.traverse((o) => { this.bone[o.name] = o; }); const s = clone(sword.scene); dress(s); this.sword.add(s); this.sword.traverse((o) => { o.frustumCulled = false; });
    this.trail = new Trail(scene); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.07, 3.2, 8, 1, true).translate(0, 1.6, 0), new THREE.MeshBasicMaterial({ color: RELAY_LIGHT, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); this.beam.visible = false;
    scene.add(this.sword, this.beam); this.to.set(...ally.pos); this.from.copy(this.to);
  }
  /** 每個規則步驟後記錄位置。 */
  snap(): void { this.from.copy(this.to); this.to.set(...this.ally.pos); }
  at(alpha: number): THREE.Vector3 { return new THREE.Vector3().lerpVectors(this.from, this.to, alpha); }
  show(on: boolean): void { this.sword.visible = on; if (!on) this.beam.visible = false; }
  /** pos 是這一格身體所在的位置，要跟外面放身體的位置一樣。 */
  update(dt: number, pos: THREE.Vector3, yaw: number): void {
    const a = this.ally, b = this.bone, look = yaw + Math.PI, hit = a.stance; this.t += dt;
    // 出手時上身跟著前傾轉腰，架住時往後坐
    const want = a.act === 'down' ? 0.6 : a.act === 'block' ? -0.16 : hit === 'active' ? 0.3 : hit === 'windup' ? -0.1 : a.act === 'slip' ? 0.35 : a.act === 'reel' ? -0.28 : 0.08; this.lean += (want - this.lean) * (1 - Math.exp(-14 * dt)); b.spine!.rotateX(this.lean * 0.6); b.chest!.rotateX(this.lean * 0.4); if (a.move) b.chest!.rotateY((a.dir === 'left' ? 1 : a.dir === 'right' ? -1 : 0) * (hit === 'windup' ? 0.35 : hit === 'active' ? -0.25 : 0)); b.hips!.updateWorldMatrix(true, true);
    const body = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), chest = b.arm1_r!.getWorldPosition(new THREE.Vector3()), eye: V3 = [pos.x, chest.y + this.tall * 0.1, pos.z], world = (q: V3): THREE.Vector3 => new THREE.Vector3(...view(q, look, 0));
    const hold = world([a.pose.grip[0], a.pose.grip[1], a.pose.grip[2]]).add(new THREE.Vector3(...eye)), dir = world(unit(a.pose.dir)), edge = world(a.pose.edge);
    const arm = (s: 'l' | 'r', to: THREE.Vector3): void => { reach(b[`arm1_${s}`]!, b[`arm2_${s}`]!, b[`hand_${s}`]!, to, new THREE.Vector3(s === 'l' ? 0.7 : -0.7, -1, -0.35).applyQuaternion(body), body); b[`hand_${s}`]!.quaternion.identity(); b[`grip_${s}`]!.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), s === 'l' ? -1.5 : 1.5); };
    arm('r', hold); arm('l', a.act === 'block' ? hold.clone().addScaledVector(dir, 0.42) : a.act === 'call' ? world([-0.5, -0.05, -0.35]).add(new THREE.Vector3(...eye)) : world([-0.28, -0.42, -0.34]).add(new THREE.Vector3(...eye)));
    b.hand_r!.updateWorldMatrix(true, true); const palm = b.grip_r!.getWorldPosition(new THREE.Vector3()); edge.addScaledVector(dir, -edge.dot(dir)).normalize(); this.sword.position.copy(palm); this.sword.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(edge, dir, new THREE.Vector3().crossVectors(edge, dir))); this.sword.updateMatrixWorld(true);
    const tip = (y: number): THREE.Vector3 => new THREE.Vector3(0, y, 0).applyMatrix4(this.sword.matrixWorld), relay = a.act === 'call' || a.act === 'cover'; this.trail.sweep(this.t, hit === 'active' ? [tip(0.16), tip(0.83)] : null, relay ? RELAY_LIGHT : '#fff0d0', relay ? 1.4 : 0.6);
    // 喊換手：劍舉高，一道光直上，隔著草與狼也看得到
    const m = this.beam.material; m.opacity += ((a.act === 'call' ? 0.75 : 0) - m.opacity) * (1 - Math.exp(-12 * dt)); this.beam.visible = m.opacity > 0.02; this.beam.position.copy(tip(0.3));
  }
  dispose(): void { this.scene.remove(this.sword, this.beam); this.trail.dispose(); this.beam.geometry.dispose(); this.beam.material.dispose(); }
}
