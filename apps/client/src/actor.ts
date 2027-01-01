import * as THREE from 'three';

/** 表情、眨眼、說話嘴型，以及頭髮的擺動。 */
export class Face {
  mood = 0;
  talking = false;
  private next = 2;

  constructor(private readonly eyes: THREE.Texture, private readonly mouth: THREE.Texture) {}

  update(t: number): void {
    if (t > this.next + 0.13) this.next = t + 2.2 + ((t * 7.13) % 2.6);
    const closed = t > this.next && this.mood !== 2;
    cell(this.eyes, closed ? 8 : this.mood);
    cell(this.mouth, this.talking && Math.sin(t * 17) + Math.sin(t * 7.3) > -0.3 ? 8 + (Math.floor(t * 9) % 2) : this.mood);
  }
}

function cell(t: THREE.Texture, i: number): void {
  t.offset.set((i % 2) / 2, Math.floor(i / 2) / 5);
}

/** 髮尾跟著頭部移動，落後一點再回彈。 */
export class Sway {
  private readonly last = new THREE.Vector3();
  private readonly v = new THREE.Vector2();
  private readonly a = new THREE.Vector2();
  private readonly p = new THREE.Vector3();
  private readonly q = new THREE.Quaternion();
  private primed = false;

  constructor(private readonly bone: THREE.Object3D, private readonly head: THREE.Object3D) {}

  update(dt: number): void {
    if (dt <= 0) return;
    this.head.updateWorldMatrix(true, false);
    this.p.set(0, 0.25, 0).applyMatrix4(this.head.matrixWorld);
    if (!this.primed) { this.last.copy(this.p); this.primed = true; }
    const move = this.last.clone().sub(this.p).divideScalar(dt).applyQuaternion(this.head.getWorldQuaternion(this.q).invert());
    this.last.copy(this.p);
    // 讓髮尾大致保持垂直，再加上移動造成的落後
    const down = new THREE.Vector3(0, -1, 0).applyQuaternion(this.q);
    const tx = THREE.MathUtils.clamp(-down.z * 0.7 - move.z * 0.5, -0.5, 0.5);
    const tz = THREE.MathUtils.clamp(down.x * 0.7 + move.x * 0.5, -0.5, 0.5);
    const h = Math.min(dt, 1 / 30);
    this.v.x += ((tx - this.a.x) * 90 - this.v.x * 9) * h;
    this.v.y += ((tz - this.a.y) * 90 - this.v.y * 9) * h;
    this.a.addScaledVector(this.v, h);
    this.bone.rotation.set(this.a.x, 0, this.a.y);
  }
}
