import { SCALE, type Wolf, type WolfState } from '@hengmu/core';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { dress } from '../look.ts';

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
