import { ARTS, height, Rng, SKILLS, type Arena, type GameEvent, type SkillId, type Stuff, type V3 } from '@hengmu/core';
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
/** 換手的顏色。別的東西不用這個顏色，看到就知道可以換。 */
export const RELAY_LIGHT = '#3fe0ad';
/** 新四招的光用蓋的，顏色才分得出來。 */
const INK = new Set([...ARTS.slice(2).map((k) => SKILLS[k].tell.light), RELAY_LIGHT]);

interface Bit { p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; size: number; kind: 'spark' | 'chip' | 'shard'; spin: number; home?: THREE.Vector3 }
const SPARK: Record<Stuff | 'parry', { color: string; n: number; speed: number; chip?: string }> = {
  fur: { color: '#ffd58a', n: 9, speed: 3.6, chip: '#e0623a' }, shell: { color: '#b9f0df', n: 12, speed: 4.5, chip: '#77a79b' }, wood: { color: '#ffd9a0', n: 5, speed: 3, chip: '#b98557' },
  stone: { color: '#fff0cf', n: 14, speed: 5, chip: '#a99a8c' }, metal: { color: '#fff6d8', n: 24, speed: 7 }, parry: { color: '#fff2c0', n: 34, speed: 8 },
};

/** 一把劍揮過的光痕。玩家與同伴各有自己的一條。 */
export class Trail {
  private readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private past: [THREE.Vector3, THREE.Vector3, number][] = [];
  private static readonly SEG = 40;
  constructor(private readonly scene: THREE.Scene) {
    const g = new THREE.BufferGeometry(), n = Trail.SEG * 2, idx: number[] = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < Trail.SEG - 1; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, k: { value: 1 }, s: { value: 0 } },
      vertexShader: 'attribute vec2 a; varying vec2 w; void main(){ w = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 w; uniform vec3 c; uniform float k, s; void main(){ float e = smoothstep(0.0, 1.0, w.x); if (s > 0.5) { gl_FragColor = vec4(mix(c, vec3(1.0), smoothstep(0.86, 1.0, e) * 0.8), min(1.0, w.y * 1.5) * smoothstep(0.1, 0.7, e) * 0.85); return; } gl_FragColor = vec4(mix(c, vec3(1.0), pow(e, 6.0) * 0.7), 1.0) * w.y * e * e * k; }',
    })); this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  /** solid：像顏料一樣蓋上去，在很亮的草地上也看得出是什麼顏色。 */
  sweep(now: number, blade: [THREE.Vector3, THREE.Vector3] | null, color: string, strength: number, solid = false): void {
    const keep = solid ? 0.2 : 0.15;
    if (blade) {
      const last = this.past[this.past.length - 1];
      // 補上中間點，慢速裝置的弧線也保持圓滑
      if (last && now - last[2] < 0.1) for (let k = 1; k < 4; k++) { const t = k / 4; this.past.push([last[0].clone().lerp(blade[0], t), last[1].clone().lerp(blade[1], t), last[2] + (now - last[2]) * t]); }
      this.past.push([...blade, now]); this.mesh.material.uniforms.c!.value.set(color); this.mesh.material.uniforms.k!.value = strength; this.mesh.material.uniforms.s!.value = solid ? 1 : 0; this.mesh.material.blending = solid ? THREE.NormalBlending : THREE.AdditiveBlending;
    }
    this.past = this.past.filter((q) => now - q[2] < keep).slice(-Trail.SEG);
    const p = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute, a = this.mesh.geometry.getAttribute('a') as THREE.BufferAttribute;
    this.past.forEach(([b, t, at], i) => { const k = 1 - (now - at) / keep; p.setXYZ(i * 2, b.x, b.y, b.z); p.setXYZ(i * 2 + 1, t.x, t.y, t.z); a.setXY(i * 2, 0, k); a.setXY(i * 2 + 1, 1, k); });
    p.needsUpdate = a.needsUpdate = true; this.mesh.geometry.setDrawRange(0, Math.max(0, this.past.length - 1) * 6); this.mesh.visible = this.past.length > 1;
  }
  dispose(): void { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** 火花、碎片、劍光與歸根效果。全部共用固定數量的物件，戰鬥中不再配置記憶體。 */
export class Fx {
  private bits: Bit[] = [];
  /** 腳下的高度：測試場與野外各有一份，碎片才會落在真正的地面上。 */
  ground: (x: number, z: number, y: number) => number = height;
  private readonly glow: THREE.InstancedMesh;
  private readonly chips: THREE.InstancedMesh;
  private readonly rng = new Rng(9);
  private readonly trail: Trail;
  private readonly rings: { m: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; t: number; life: number; size: number; flat: boolean }[] = [];
  private readonly roots: { m: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>; t: number }[] = [];
  private static readonly N = 620;

  constructor(private readonly scene: THREE.Scene) {
    this.glow = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ toneMapped: false }), Fx.N);
    this.chips = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshLambertMaterial(), 160);
    for (const m of [this.glow, this.chips]) { m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color()); scene.add(m); }
    this.trail = new Trail(scene);
    for (const m of this.beacon) { m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); }
  }

  spark(at: [number, number, number], stuff: Stuff | 'parry', dir: THREE.Vector3, power = 1): void {
    const s = SPARK[stuff], r = this.rng;
    const add = (kind: 'spark' | 'chip', speed: number, size: number, life: number) => this.push({
      p: new THREE.Vector3(...at), v: dir.clone().multiplyScalar(speed * r.range(0.1, 0.9)).add(new THREE.Vector3(r.range(-1, 1), r.range(-0.3, 1.1), r.range(-1, 1)).multiplyScalar(speed * 0.6)),
      t: 0, life: life * r.range(0.6, 1.2), size: size * r.range(0.6, 1.3), kind, spin: r.range(-12, 12), home: new THREE.Vector3().setFromColor(new THREE.Color(kind === 'chip' ? s.chip! : s.color)),
    });
    for (let i = 0; i < s.n * power; i++) add('spark', s.speed, 0.016, 0.28);
    if (s.chip) for (let i = 0; i < 7 * power; i++) add('chip', 2.6, 0.035, 0.6);
  }

  /** 落地揚起的草屑或塵土。 */
  dust(at: [number, number, number], color: string, n: number, power: number): void { const r = this.rng, c = new THREE.Vector3().setFromColor(new THREE.Color(color)); for (let i = 0; i < n; i++) { const a = r.range(0, 6.283), v = power * r.range(0.4, 1); this.push({ p: new THREE.Vector3(at[0] + Math.cos(a) * 0.3, at[1] + 0.05, at[2] + Math.sin(a) * 0.3), v: new THREE.Vector3(Math.cos(a) * v, r.range(0.5, 1.4) * power * 0.7, Math.sin(a) * v), t: 0, life: r.range(0.4, 0.8), size: r.range(0.015, 0.045), kind: 'chip', spin: r.range(-10, 10), home: c }); } }
  ring(at: [number, number, number], color: string, size: number, life: number, flat = false, solid = false): void {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending }));
    m.position.set(...at);
    if (flat) m.rotation.x = -Math.PI / 2;
    this.scene.add(m);
    this.rings.push({ m, t: 0, life, size, flat });
  }

  /** 歸根：化為琥珀碎片，浮起片刻，再被地面細根吸走。 */
  dissolve(points: THREE.Vector3[], center: [number, number, number]): void {
    const amber = ['#ffb640', '#ffd27a', '#ff9a3c', '#fff0c0'].map((c) => new THREE.Vector3().setFromColor(new THREE.Color(c)));
    const r = this.rng, top = center[1] + 1, height = (x: number, z: number): number => this.ground(x, z, top), y = height(center[0], center[2]);
    for (const p of points) {
      const out = p.clone().sub(new THREE.Vector3(center[0], p.y, center[2]));
      this.push({ p: p.clone(), v: out.multiplyScalar(1.1).add(new THREE.Vector3(r.range(-0.4, 0.4), r.range(0.5, 1.9), r.range(-0.4, 0.4))), t: -r.range(0, 0.12), life: r.range(1.0, 1.55), size: r.range(0.018, 0.05), kind: 'shard', spin: r.range(-9, 9), home: r.pick(amber) });
    }
    const line: number[] = [];
    for (let i = 0; i < 14; i++) {
      let a = (i / 14) * Math.PI * 2, x = center[0], z = center[2];
      for (let k = 0; k < 6; k++) {
        const nx = x + Math.cos(a) * 0.24, nz = z + Math.sin(a) * 0.24;
        line.push(x, height(x, z) + 0.03, z, nx, height(nx, nz) + 0.03, nz);
        x = nx; z = nz; a += r.range(-0.5, 0.5);
      }
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
    const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffc45c', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.scene.add(m);
    this.roots.push({ m, t: 0 });
    this.ring([center[0], y + 0.06, center[2]], '#ffb640', 1.7, 0.8, true);
  }

  private push(b: Bit): void { if (this.bits.length < Fx.N) this.bits.push(b); }

  /** 劍身每一格都記錄，連成劍光。 */
  sweep(now: number, blade: [THREE.Vector3, THREE.Vector3] | null, color: string, strength: number): void { this.trail.sweep(now, blade, color, strength, INK.has(color)); }

  // ---- 劍技與換手 ----
  /** 出手那一刻腳下與周圍的樣子，六招各不相同。鏡頭不動。 */
  art(k: SkillId, stage: number, at: V3, yaw: number): void {
    const r = this.rng, f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), side = new THREE.Vector3(-f.z, 0, f.x), c = new THREE.Vector3().setFromColor(new THREE.Color(SKILLS[k].tell.light)), p = new THREE.Vector3(...at);
    const mote = (pos: THREE.Vector3, v: THREE.Vector3, size: number, life: number, kind: 'spark' | 'chip' = 'spark'): void => this.push({ p: pos, v, t: 0, life: life * r.range(0.7, 1.2), size: size * r.range(0.7, 1.3), kind, spin: r.range(-9, 9), home: c });
    // 逐風：兩側的風往後拉成一條條長線
    if (k === 'chase') { for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; mote(p.clone().addScaledVector(f, r.range(1, 5.4)).addScaledVector(side, s * r.range(0.45, 1.3)).add(new THREE.Vector3(0, r.range(0.25, 1.7), 0)), f.clone().multiplyScalar(-r.range(5, 9)), 0.026, 0.42); } this.dust(at, '#e8efb0', 8, 2); }
    // 三葉：一劍一片葉子，落在三個不同的方向
    else if (k === 'trefoil') { const a = [0.7, -0.7, 0][stage] ?? 0, d = f.clone().applyAxisAngle(UP, a), o = p.clone().addScaledVector(d, 1.25); this.ring([o.x, at[1] + 0.06, o.z], SKILLS[k].tell.light, stage === 2 ? 0.75 : 0.5, 0.5, true, true); for (let i = 0; i < 9; i++) mote(o.clone().add(new THREE.Vector3(0, 0.1, 0)), d.clone().multiplyScalar(r.range(0.6, 2)).add(new THREE.Vector3(r.range(-0.7, 0.7), r.range(1, 2.4), r.range(-0.7, 0.7))), 0.034, 0.7, 'chip'); }
    // 回枝：原來站的地方留下一圈光，那就是牠會撲進去的空門
    else if (k === 'bough') { const o = p.clone().addScaledVector(f, 0.4); this.ring([o.x, at[1] + 0.06, o.z], SKILLS[k].tell.light, 0.95, 0.7, true, true); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; mote(o.clone().add(new THREE.Vector3(Math.cos(a) * 0.9, 0.08, Math.sin(a) * 0.9)), new THREE.Vector3(-Math.cos(a) * 1.3, 0.9, -Math.sin(a) * 1.3), 0.02, 0.55); } }
    // 伏草：貼地一道半圓，草屑往兩邊倒
    else if (k === 'stoop') { for (let i = 0; i < 30; i++) { const a = -1.25 + (i / 29) * 2.5, d = f.clone().applyAxisAngle(UP, -a); mote(p.clone().addScaledVector(d, r.range(0.9, 1.9)).add(new THREE.Vector3(0, 0.07, 0)), side.clone().multiplyScalar(r.range(1.4, 3)).addScaledVector(UP, r.range(0.4, 1.4)), 0.03, 0.55, i % 3 ? 'chip' : 'spark'); } }
  }
  private brew = 0;
  /** 蓄勢時，那一招顏色的光往劍尖聚。 */
  gather(dt: number, k: SkillId | null, blade: [THREE.Vector3, THREE.Vector3]): void {
    if (!k || k === 'dawn' || k === 'gale') return; this.brew -= dt; if (this.brew > 0) return; this.brew = 0.02; const r = this.rng, o = blade[0].clone().lerp(blade[1], r.range(0.35, 1)), d = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).multiplyScalar(0.13);
    this.push({ p: o.clone().add(d), v: d.multiplyScalar(-5), t: 0, life: 0.22, size: 0.011, kind: 'spark', spin: 0, home: new THREE.Vector3().setFromColor(new THREE.Color(SKILLS[k].tell.light)) });
  }
  private readonly beacon = [1, 0.9].map((w) => new THREE.Mesh(new THREE.RingGeometry(w - 0.1, w, 48), new THREE.MeshBasicMaterial({ color: RELAY_LIGHT, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  /** 換手窗口：地上一個固定的圈，外面一圈往內縮；縮到一起就是時間到了。顏色只有換手用。 */
  relay(a: Arena): void {
    const w = a.window, foe = w?.wolf ? a.wolves.find((q) => q.id === w.wolf) : null, at = !w ? null : foe?.pos ?? (w.kind === 'open' ? a.player.pos : null); for (const m of this.beacon) m.visible = !!at; if (!w || !at) return;
    const u = Math.max(0, w.left / w.span), y = Math.max(at[1], this.ground(at[0], at[2], at[1] + 0.6)) + 0.07, size = w.kind === 'call' ? 1.05 : 0.95; this.beacon.forEach((m, i) => { m.position.set(at[0], y + i * 0.01, at[2]); m.scale.setScalar(i ? size : size * (1 + u * 1.3)); m.material.opacity = i ? 0.95 : 0.35 + 0.5 * (1 - u); });
  }
  /** 劍技、同伴與換手的動靜變成光和聲音。回傳 true 表示這件事已經處理完。 */
  battle(e: GameEvent, o: { arena: Arena; yaw: number; hear: (n: string, gain?: number, at?: readonly number[], spread?: number) => void; beast: (id: number) => { flash: number; hold: number } | undefined }): boolean {
    const { arena: a, hear } = o, up: V3 | undefined = e.at && [e.at[0], e.at[1] + 1, e.at[2]];
    if (e.type === 'skill') { this.art(e.skill!, e.stage ?? 0, a.player.pos, o.yaw); return false; }
    if (e.type === 'swap') {
      if (e.word === 'open') hear('swap-open', 0.5, undefined, 0);
      else if (e.word === 'call') { hear('swap-call', 1, up, 0); this.ring([e.at![0], e.at![1] + 0.08, e.at![2]], RELAY_LIGHT, 2.6, 0.5, true, true); }
      else if (e.word === 'take' || e.word === 'trade') { hear('swap-take', 0.9, undefined, 0); this.ring([a.player.pos[0], a.player.pos[1] + 0.08, a.player.pos[2]], RELAY_LIGHT, 1.7, 0.45, true, true); }
      else if (e.word === 'cover') { hear('dodge', 0.7, up); this.dust(e.at!, '#dcb98c', 8, 1.6); }
      return true;
    }
    if (e.type !== 'mate') return false;
    const b = e.id ? o.beast(e.id) : undefined, from = a.allies.find((m) => m.id === e.by), dir = from ? new THREE.Vector3(from.forward[0], 0.1, from.forward[1]) : UP;
    switch (e.word) {
      case 'hit': if (b) { b.flash = 0.7; b.hold = 0.06; } hear(`hit-fur-${1 + (e.by! + Math.floor(a.time * 7)) % 4}`, 0.5, e.at); this.spark(e.at!, 'fur', dir, 0.7); break;
      case 'chop': hear('hit-wood', 0.5, e.at); this.spark(e.at!, 'wood', dir, 0.7); break;
      case 'block': hear('block', 0.6, e.at); this.spark(e.at!, 'metal', dir.clone().negate(), 0.7); break;
      case 'slip': hear('dodge', 0.4, e.at); break;
      case 'hurt': hear('oof', 0.45, e.at); break;
      case 'down': hear('fall', 0.7, e.at); this.dust(from?.pos ?? e.at!, '#dcb98c', 14, 1.8); break;
      case 'rise': hear('breath', 0.5, up); this.ring([e.at![0], e.at![1] + 0.08, e.at![2]], '#ffe0a0', 1, 0.6, true); break;
      case 'taunt': hear('taunt', 0.7, up); break;
    }
    return true;
  }

  update(dt: number, camera: THREE.Camera): void {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    let g = 0, h = 0;
    this.bits = this.bits.filter((b) => (b.t += dt) < b.life);
    for (const b of this.bits) {
      const u = Math.max(0, b.t) / b.life;
      if (b.t > 0) {
        if (b.kind === 'shard') {
          if (u < 0.5) { b.v.multiplyScalar(Math.exp(-2.4 * dt)); b.p.addScaledVector(b.v, dt); }
          else { b.v.y -= 15 * dt; b.v.x *= Math.exp(-3 * dt); b.v.z *= Math.exp(-3 * dt); b.p.addScaledVector(b.v, dt); const y = this.ground(b.p.x, b.p.z, b.p.y + 0.5); if (b.p.y < y) { b.p.y = y; b.v.set(0, 0, 0); } }
        } else { b.v.y -= (b.kind === 'chip' ? 11 : 7) * dt; b.v.multiplyScalar(Math.exp(-(b.kind === 'chip' ? 1 : 3.5) * dt)); b.p.addScaledVector(b.v, dt); }
      }
      const k = b.size * (b.kind === 'shard' ? Math.min(1, (1 - u) * 3) : 1 - u * u);
      if (b.kind === 'spark') { const L = b.v.length(); q.setFromUnitVectors(up, d.copy(b.v).multiplyScalar(1 / (L || 1))); s.set(k * 0.55, k * (1 + L * 0.9), k * 0.55); } else { q.setFromAxisAngle(d.set(1, 0.6, 0.3).normalize(), b.spin * b.t); s.setScalar(k); }
      m.compose(b.p, q, s);
      c.setRGB(b.home!.x, b.home!.y, b.home!.z);
      if (b.kind === 'chip') { if (h < 160) { this.chips.setMatrixAt(h, m); this.chips.setColorAt(h++, c); } } else { this.glow.setMatrixAt(g, m); this.glow.setColorAt(g++, c); }
    }
    this.glow.count = g; this.chips.count = h;
    for (const x of [this.glow, this.chips]) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]!;
      const u = (r.t += dt) / r.life;
      if (!r.flat) r.m.quaternion.copy(camera.quaternion);
      r.m.scale.setScalar(r.size * (1 - (1 - Math.min(u, 1)) ** 3) + 0.01);
      r.m.material.opacity = Math.max(0, 1 - u) ** 1.5;
      if (u >= 1) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(i, 1); }
    }
    for (let i = this.roots.length - 1; i >= 0; i--) {
      const r = this.roots[i]!;
      const u = (r.t += dt) / 1.9;
      r.m.material.opacity = Math.sin(Math.min(1, u) * Math.PI) ** 1.2;
      if (u >= 1) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.roots.splice(i, 1); }
    }
  }
}
