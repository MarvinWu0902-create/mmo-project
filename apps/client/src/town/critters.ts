import type { Town } from '@hengmu/core';
import * as THREE from 'three';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** 橘子：夜裡睡在樓上，白天在門口曬光。摸牠會呼嚕，靠近會抬頭看你。 */
export class Cat {
  readonly root = new THREE.Group();
  readonly at = v();
  asleep = true;
  purr = 0;
  private readonly curl: THREE.Object3D;
  private readonly up = new THREE.Group();
  private readonly head: THREE.Object3D; private readonly tail: THREE.Object3D; private readonly legs: THREE.Object3D[];
  private t = 0; private goal = 0; private speed = 0; private wait = 6; private sit = 1;
  private readonly spots = [v(-3.9, 0, 5.6), v(-1.6, 0, 6.2), v(-5.0, 0, 7.0), v(-2.0, 0, 9.4), v(2.9, 0, 6.3), v(-3.6, 0, 7.6)];

  constructor(scene: THREE.Object3D, get: (n: string) => THREE.Object3D, private readonly bed: THREE.Vector3) {
    this.curl = get('cat-curl');
    this.head = get('cat-head'); this.tail = get('cat-tail'); this.legs = Array.from({ length: 4 }, () => get('cat-leg'));
    this.head.position.set(0, 0.235, 0.21); this.tail.position.set(0, 0.21, -0.19);
    this.legs.forEach((l, i) => l.position.set(i % 2 ? 0.036 : -0.036, 0.2, i < 2 ? 0.12 : -0.13));
    this.up.add(get('cat-body'), this.head, this.tail, ...this.legs);
    this.root.add(this.curl, this.up);
    scene.add(this.root);
    this.at.copy(bed);
  }

  update(dt: number, town: Town, eye: THREE.Vector3): void {
    this.t += dt; this.purr = Math.max(0, this.purr - dt);
    const out = town.hour > 8 && town.hour < 18.5 && town.rain < 0.3, d = this.at.distanceTo(eye.clone().setY(this.at.y));
    // 看不見的時候才換地方
    if (out === this.asleep && (d > 7 || Math.abs(eye.y - this.at.y) > 3)) { this.asleep = !out; this.at.copy(out ? this.spots[0]! : this.bed); this.goal = 0; this.sit = 1; }
    this.curl.visible = this.asleep; this.up.visible = !this.asleep;
    this.root.position.copy(this.at);
    if (this.asleep) { const k = 1 + Math.sin(this.t * 1.7) * 0.02; this.curl.scale.set(1, k, 1); return; }
    const g = this.spots[this.goal]!, dx = g.x - this.at.x, dz = g.z - this.at.z, far = Math.hypot(dx, dz);
    this.wait -= dt;
    if (far > 0.1 && this.purr <= 0) {
      this.sit = Math.max(0, this.sit - dt * 2.5);
      this.speed += ((this.sit > 0.1 ? 0 : 0.62) - this.speed) * Math.min(1, dt * 4);
      const a = Math.atan2(dx, dz), y = this.root.rotation.y, q = Math.atan2(Math.sin(a - y), Math.cos(a - y));
      this.root.rotation.y = y + q * Math.min(1, dt * 4);
      this.at.x += Math.sin(this.root.rotation.y) * this.speed * dt; this.at.z += Math.cos(this.root.rotation.y) * this.speed * dt;
      this.wait = 9 + (this.t % 7);
    } else {
      this.speed = 0;
      this.sit = Math.min(1, this.sit + dt * 1.8);
      if (this.wait < 0 && this.purr <= 0) { this.goal = (this.goal + 1 + Math.floor(this.t) % 4) % this.spots.length; this.wait = 12; }
    }
    const w = this.t * 9, s = this.sit, m = this.speed / 0.62;
    this.up.rotation.x = -s * 0.62; this.up.position.set(0, -s * 0.045, s * 0.02);
    this.legs.forEach((l, i) => { l.rotation.x = Math.sin(w + [0, Math.PI, Math.PI, 0][i]!) * 0.5 * m + (i < 2 ? s * 0.62 : -s * 0.75); l.scale.y = i < 2 ? 1 + s * 0.32 : 1 - s * 0.45; });
    this.tail.rotation.set(s * 0.9 + Math.sin(this.t * 1.1) * 0.12, Math.sin(this.t * 0.9) * 0.35, 0);
    const ya = Math.atan2(eye.x - this.at.x, eye.z - this.at.z) - this.root.rotation.y, yy = Math.atan2(Math.sin(ya), Math.cos(ya));
    const see = d < 3.5 && Math.abs(yy) < 1.7;
    this.head.rotation.x += ((see ? s * 0.62 - 0.35 : s * 0.62 + (this.purr > 0 ? -0.3 : 0.05)) - this.head.rotation.x) * Math.min(1, dt * 5);
    this.head.rotation.y += ((see ? THREE.MathUtils.clamp(yy, -1, 1) : Math.sin(this.t * 0.4) * 0.5) - this.head.rotation.y) * Math.min(1, dt * 5);
  }
}

/** 小鳥：在地上啄食，有人靠近就飛上屋簷。入夜與下雨時不出現。 */
export class Birds {
  private readonly all: { root: THREE.Group; body: THREE.Object3D; wings: THREE.Object3D[]; from: THREE.Vector3; to: THREE.Vector3; k: number; home: number; t: number; fly: boolean }[] = [];
  private readonly ground = [v(-1.2, 0, 10.8), v(-0.6, 0, 11.3), v(0.1, 0, 12.2), v(-1.9, 0, 11.9), v(6.6, 0, 12.6), v(5.9, 0, 13.1)];
  private readonly perch = [v(-3.6, 5.95, 4.9), v(-1.5, 5.95, 4.9), v(0.9, 5.95, 4.9), v(3.1, 5.95, 4.9), v(8.2, 7.6, 11.9), v(4.9, 8.7, 11.2)];

  constructor(scene: THREE.Object3D, get: (n: string) => THREE.Object3D) {
    this.ground.forEach((p, i) => {
      const root = new THREE.Group(), body = get('bird-body'), a = get('bird-wing'), b = get('bird-wing');
      a.position.set(0.025, 0.075, 0); b.position.set(-0.025, 0.075, 0); b.scale.x = -1;
      for (const w of [a, b]) w.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = (m.material as THREE.Material).clone(); (m.material as THREE.Material).side = THREE.DoubleSide; } });
      root.add(body, a, b); scene.add(root);
      this.all.push({ root, body, wings: [a, b], from: p.clone(), to: p.clone(), k: 1, home: i, t: i * 1.7, fly: false });
    });
  }

  update(dt: number, town: Town, eye: THREE.Vector3, others: readonly (readonly number[])[], flap: (p: THREE.Vector3) => void): void {
    const show = town.hour > 5.6 && town.hour < 19 && town.rain < 0.5;
    for (const b of this.all) {
      b.t += dt;
      const p = b.root.position, g = this.ground[b.home]!;
      b.root.visible = show || b.k < 1;
      if (b.k >= 1) {
        p.copy(b.to);
        const near = (q: THREE.Vector3) => Math.hypot(q.x - eye.x, q.z - eye.z) < 3.4 || others.some((o) => Math.hypot(q.x - o[0]!, q.z - o[2]!) < 1.5);
        const down = b.to.y < 1;
        if (show && down && near(p)) { this.go(b, this.perch[b.home]!); flap(p); }
        else if (show && !down && b.t > 11 + b.home && !near(g) && eye.y < 4) this.go(b, g);
        else if (down) { b.body.rotation.x = Math.max(0, Math.sin(b.t * 7) - 0.3) * 1.1 * (Math.sin(b.t * 0.9) > 0 ? 1 : 0); if (Math.sin(b.t * 1.3) > 0.97) b.root.rotation.y += dt * 9; }
        b.wings.forEach((w, i) => w.rotation.set(0.2, (i ? 1 : -1) * 1.25, (i ? 1 : -1) * 0.5));
      } else {
        const len = b.from.distanceTo(b.to);
        b.k = Math.min(1, b.k + (dt * 5) / len);
        const e = b.k * b.k * (3 - 2 * b.k);
        p.lerpVectors(b.from, b.to, e); p.y += Math.sin(Math.PI * b.k) * 1.3;
        b.root.rotation.y = Math.atan2(b.to.x - b.from.x, b.to.z - b.from.z);
        b.body.rotation.x = -0.25;
        const f = Math.sin(b.t * 42) * 0.95;
        b.wings.forEach((w, i) => w.rotation.set(0, 0, (i ? -1 : 1) * f));
        if (b.k >= 1) b.t = 0;
      }
    }
  }
  private go(b: (typeof this.all)[number], to: THREE.Vector3): void { b.from.copy(b.root.position); b.to.copy(to); b.k = 0; }
}
