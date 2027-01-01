import type { Spot, Town, TownMap } from '@hengmu/core';
import { Rng } from '@hengmu/core';
import * as THREE from 'three';
import { air, pane, solid } from '../look.ts';
import { hours, type Hour, type Stage } from '../stage.ts';

const NIGHT: Hour = { ...hours[3]!, key: '#9cc4d8', power: 1.55, sky: '#8fb0c4', ground: '#564a68', fill: 1.55, rim: '#a8d4dc' };
const KEYS: [number, Hour][] = [[-3, NIGHT], [4.6, NIGHT], [7, hours[0]!], [11, hours[1]!], [15, hours[1]!], [17.8, hours[2]!], [21, NIGHT], [28.6, NIGHT]];
const A = new THREE.Color(), B = new THREE.Color(), GREY = new THREE.Color();
const hex = (a: string, b: string, t: number) => `#${A.set(a).lerp(B.set(b), t).getHexString()}`;

export function hourName(h: number): string { return h < 4.8 || h >= 19.8 ? '凝' : h < 9.5 ? '初流' : h < 16 ? '滿流' : '緩流'; }

/** 依時間與天氣混合光線。 */
function blend(t: number, rain: number, fog: number): Hour {
  const i = KEYS.findLastIndex(([at]) => t >= at), [t0, a] = KEYS[i]!, [t1, b] = KEYS[i + 1]!, raw = (t - t0) / (t1 - t0), k = raw * raw * (3 - 2 * raw);
  const n = (x: number, y: number) => x + (y - x) * k;
  const veil = Math.min(1, rain * 0.75 + fog * 0.8), dull = (c: string, to: string, v: number) => hex(c, to, v * veil);
  const top = hex(a.top, b.top, k), low = hex(a.low, b.low, k), lum = GREY.set(low).getHSL({ h: 0, s: 0, l: 0 }).l;
  const mist = `#${GREY.setHSL(fog > rain ? 0.1 : 0.5, 0.18, lum * 0.82).getHexString()}`;
  return {
    name: '', key: dull(hex(a.key, b.key, k), mist, 0.5), power: n(a.power, b.power) * (1 - veil * 0.62), dir: [n(a.dir[0], b.dir[0]), n(a.dir[1], b.dir[1]), n(a.dir[2], b.dir[2])],
    sky: dull(hex(a.sky, b.sky, k), mist, 0.3), ground: hex(a.ground, b.ground, k), fill: n(a.fill, b.fill) * (1 + veil * 0.12), top: dull(top, mist, 0.75), low: dull(low, mist, 0.6), rim: hex(a.rim, b.rim, k), glow: n(a.glow, b.glow), lamp: 0,
  };
}

const soft = (inside: string, extra = '') => `varying vec2 vUv; varying float vK; varying vec3 vP; uniform vec3 uColor; uniform float uTime, uPower; ${extra} void main(){ ${inside}\n#include <colorspace_fragment>\n }`;

/** 天空、光柱、雨、落葉、煙、螢光蟲與爐火。 */
export class Air {
  hour: Hour = hours[1]!;
  night = 0;
  blaze = 0;
  private readonly time = { value: 0 };
  private readonly shafts: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly sources: { c: THREE.Vector3; w: number; h: number; out?: THREE.Vector3; seed: number }[] = [];
  private readonly rain: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly drops: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly flies: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly motes: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly smoke: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly leaves: THREE.InstancedMesh;
  private readonly leafAt: { p: THREE.Vector3; r: number; s: number }[] = [];
  private readonly flame: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly fireAt = new THREE.Vector3();
  private readonly pool: { light: THREE.PointLight; spot: number; k: number }[] = [];
  private readonly lamps: { at: THREE.Vector3; indoor: boolean; up: boolean; on: () => number; color: string; reach: number }[] = [];
  private readonly rng = new Rng(77);
  private frame = 0;
  bedlamp = 1; 

  constructor(private readonly stage: Stage, private readonly root: THREE.Group, map: TownMap, private readonly town: Town, private readonly low: boolean) {
    const rng = this.rng, V = (s: Spot) => new THREE.Vector3(...s.pos);
    const inn = map.inside;
    air.roomA.value.set(inn.x0 + 0.08, 0.2, inn.z0 + 0.06); air.roomB.value.set(inn.x1 - 0.08, 6.12, inn.z1 - 0.06);
    air.dim.value = 0.9;
    this.far();

    // 光柱：穿過上環樹根，以及從窗戶照進屋裡
    for (const [x, z, w] of [[-3.4, 9.5, 1.5], [3.2, 12.6, 2.0], [-8.6, 7.4, 1.3], [7.5, 7.7, 1.2], [-8.4, -1.2, 1.8], [0.2, 6.4, 1.0]] as const) this.sources.push({ c: new THREE.Vector3(x, 0, z), w, h: 15, seed: rng.next() * 9 });
    for (const s of map.spots) if (s.kind === 'pane' && s.room !== 'up') this.sources.push({ c: V(s), w: s.w!, h: 3.4, out: new THREE.Vector3(Math.sin((s.yaw * Math.PI) / 180), 0, Math.cos((s.yaw * Math.PI) / 180)), seed: rng.next() * 9 });
    const g = new THREE.BufferGeometry(), n = this.sources.length;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [0, 1, 1, 1, 1, 0, 0, 0]).flat()), 2));
    g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(n * 4), 1));
    g.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(this.sources.flatMap((s) => [s.seed, s.seed, s.seed, s.seed])), 1));
    g.setIndex(this.sources.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((q) => q + i * 4)));
    this.shafts = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color() }, uTime: this.time, uPower: { value: 1 } },
      vertexShader: 'attribute float k, seed; varying vec2 vUv; varying float vK, vS; varying vec3 vP; void main(){ vUv = uv; vK = k; vS = seed; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: soft(`float e = smoothstep(0.0, 0.34, vUv.x) * smoothstep(1.0, 0.66, vUv.x);
        float streak = 0.72 + 0.28 * sin(vUv.x * 17.0 + vS * 5.0 + sin(uTime * 0.13 + vS) * 2.0);
        float far = smoothstep(0.5, 2.6, distance(vP, cameraPosition));
        gl_FragColor = vec4(uColor * uPower * vK * e * streak * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.8, vUv.y) * far, 1.0);`, 'varying float vS;'),
    }));
    this.shafts.frustumCulled = false; this.shafts.renderOrder = 5;

    // 樹脂雨：帶一點琥珀色，不會落進屋裡
    const count = low ? 420 : 1000, rp: number[] = [], rs: number[] = [];
    for (let i = 0; i < count; i++) { const q = [rng.next(), rng.next(), rng.next()]; rp.push(...q, ...q); rs.push(0, 1); }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('tip', new THREE.Float32BufferAttribute(rs, 1));
    const dry = 'bool dry(vec3 p){ return p.x > -5.6 && p.x < 5.6 && p.z > -4.3 && p.z < 4.75 && p.y < 9.0; }';
    this.rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uColor: { value: new THREE.Color() }, uTime: this.time, uPower: { value: 0 }, uWind: air.wind, uEye: { value: new THREE.Vector3() } },
      vertexShader: `attribute float tip; uniform float uTime, uWind; uniform vec3 uEye; varying float vA; varying vec3 vP;
        void main(){ vec3 box = vec3(17.0, 12.0, 17.0), v = vec3(1.2 + uWind * 3.0, -13.0, 0.8);
          float fall = uTime * (0.85 + 0.3 * position.y); vec3 q = position * box + v * fall;
          vec3 p = uEye + mod(q - uEye + box * 0.5, box) - box * 0.5; p += v * tip * 0.032; vP = p;
          vA = smoothstep(8.5, 3.0, length(p.xz - uEye.xz)) * smoothstep(0.5, 1.6, length(p - uEye));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uPower; varying float vA; varying vec3 vP; ${dry} void main(){ if (dry(vP) || vP.y < 0.0) discard; gl_FragColor = vec4(uColor, vA * uPower * 0.42);\n#include <colorspace_fragment>\n }`,
    }));
    this.rain.frustumCulled = false; this.rain.renderOrder = 6;
    this.drops = this.points(low ? 110 : 260, '#ffffff', `vec3 c = uEye + vec3((position.x - 0.5) * 15.0, 0.0, (position.z - 0.5) * 15.0); float id = position.y * 9.0 + uTime * (2.2 + position.x);
        float life = fract(id); vec2 j = fract(sin(vec2(floor(id) * 12.9 + position.x * 91.0, floor(id) * 78.2 + position.z * 37.0)) * 4375.5) - 0.5;
        vec3 p = vec3(floor(c.x) + j.x * 3.0, 0.035, floor(c.z) + j.y * 3.0); vK = (1.0 - life) * step(0.5, uPower + 0.5 * position.y); size = 0.05 + life * 0.2;
        if (p.x > -5.6 && p.x < 5.6 && p.z > -4.3 && p.z < 4.75) vK = 0.0;`, 'float ring = smoothstep(0.5, 0.42, d) * smoothstep(0.26, 0.4, d); gl_FragColor = vec4(uColor, ring * vK * uPower * 0.6);', false, 0.45);
    this.flies = this.points(low ? 26 : 60, '#ffe08a', `vec3 p = position + vec3(sin(uTime * 0.5 + seed * 6.0), sin(uTime * 0.8 + seed * 9.0) * 0.5, cos(uTime * 0.43 + seed * 4.0)) * 0.9; vK = smoothstep(0.1, 0.8, sin(uTime * 1.3 + seed * 20.0)); size = 0.11;`, 'gl_FragColor = vec4(uColor * (smoothstep(0.5, 0.0, d) * 0.5 + smoothstep(0.14, 0.05, d)) * vK * uPower, 1.0);', true,
      1, () => (rng.next() < 0.6 ? [rng.range(-12, -5.8), rng.range(0.35, 1.9), rng.range(-4.6, 4.5)] : [rng.range(-10, 11), rng.range(0.5, 2.4), rng.range(6, 15.5)]));
    this.motes = this.points(low ? 60 : 160, '#ffe6b0', `vec3 p = position + vec3(sin(uTime * 0.11 + seed * 7.0) * 0.5, mod(uTime * 0.02 + seed, 1.0) * 1.2 - 0.6, cos(uTime * 0.09 + seed * 5.0) * 0.5); vK = 0.5 + 0.5 * sin(uTime * 0.7 + seed * 30.0); size = 0.022;`, 'gl_FragColor = vec4(uColor * smoothstep(0.5, 0.1, d) * vK * uPower, 1.0);', true,
      1, () => [rng.range(-4.7, 4.7), rng.next() < 0.6 ? rng.range(0.6, 2.9) : rng.range(3.9, 5.7), rng.range(-1, 3.6)]);
    const vents = map.spots.filter((s) => s.kind === 'smoke' || s.kind === 'steam');
    this.smoke = this.points(vents.length * (low ? 5 : 9), '#e8ddd0', `float life = fract(uTime * 0.085 + seed); vec3 p = position + vec3((uWind * 2.2 + 0.25) * life * life * 3.0 + sin(seed * 40.0 + life * 5.0) * 0.25 * life, life * 3.6, 0.3 * life); float inn = step(position.y, 3.0);
        if (inn > 0.5) p = position + vec3(sin(seed * 30.0 + life * 7.0) * 0.07, life * 0.9, 0.0); vK = sin(life * 3.14) * (1.0 - life * 0.5) * mix(1.0, 0.5, inn); size = mix(0.25 + life * 1.5, 0.12 + life * 0.3, inn);`, 'gl_FragColor = vec4(uColor, smoothstep(0.5, 0.36, d) * vK * uPower * 0.42);', false,
      1, (i) => vents[i % vents.length]!.pos);

    // 被風帶走的葉子
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.06, 0.03, 0.005, 0, 0, 0, -0.06, -0.03, 0.005, 0], 3));
    lg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    lg.setIndex([0, 1, 2, 0, 2, 3]);
    this.leaves = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), low ? 30 : 70);
    const tones = ['#d8a044', '#c9703c', '#a8a04a', '#e0bc5c'].map((c) => new THREE.Color(c));
    for (let i = 0; i < this.leaves.count; i++) { this.leafAt.push({ p: new THREE.Vector3(rng.range(-12, 12), rng.range(0.05, 4), rng.range(4.5, 16)), r: rng.range(0, 9), s: rng.range(0.7, 1.5) }); this.leaves.setColorAt(i, rng.pick(tones)); }
    this.leaves.frustumCulled = false;

    // 爐火
    const fire = map.spots.find((s) => s.kind === 'fire')!;
    this.fireAt.copy(V(fire));
    const fg = new THREE.BufferGeometry(), fp: number[] = [], fu: number[] = [], fi: number[] = [], fk: number[] = [];
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.13, h = [0.34, 0.5, 0.62, 0.46, 0.3][i]!, w = 0.15; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]] as const) { fp.push((i % 2) * 0.05 - 0.02, b * h, x + a * w); fu.push(a * 0.5 + 0.5, b); fk.push(i); } fi.push(...[0, 1, 2, 0, 2, 3].map((q) => q + i * 4)); }
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setAttribute('k', new THREE.Float32BufferAttribute(fk, 1)); fg.setIndex(fi);
    this.flame = new THREE.Mesh(fg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color('#ffb040') }, uTime: this.time, uPower: { value: 1 } },
      vertexShader: 'attribute float k; uniform float uPower; varying vec2 vUv; varying float vK; varying vec3 vP; void main(){ vUv = uv; vK = k; vec3 p = position; p.y *= uPower; vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: soft(`float t = uTime * 2.6 + vK * 7.3; vec2 u = vUv; u.x += (sin(u.y * 7.0 - t * 2.0) * 0.1 + sin(u.y * 13.0 - t * 3.1) * 0.05) * u.y;
        float w = (1.0 - u.y) * (0.34 + 0.1 * sin(t * 1.7 - u.y * 5.0)) * smoothstep(0.0, 0.18, u.y + 0.05); float d = abs(u.x - 0.5) / max(w, 0.001);
        if (d > 1.0) discard; vec3 c = mix(vec3(1.0, 0.95, 0.66), vec3(1.0, 0.66, 0.2), smoothstep(0.3, 0.42, d)); c = mix(c, vec3(0.93, 0.33, 0.1), smoothstep(0.68, 0.74, d)); gl_FragColor = vec4(c, 1.0);`),
    }));
    this.flame.position.copy(this.fireAt); 
    root.add(this.shafts, this.rain, this.drops, this.flies, this.motes, this.smoke, this.leaves, this.flame);

    // 燈：數量固定，只點亮最近的幾盞
    for (const s of map.spots) if (s.kind === 'lamp') this.lamps.push({ at: V(s).add(new THREE.Vector3(0, s.indoor ? -0.25 : 0, s.tall || s.indoor ? 0 : 0.55)), indoor: !!s.indoor, up: !!s.up, on: s.indoor ? () => 0.6 + 0.4 * this.night : () => this.night * (town.lamp ? 1 : 0.0), color: s.indoor ? '#ffd09a' : '#ffbe78', reach: s.indoor ? 13 : s.tall ? 11 : 8 });
    this.lamps.push({ at: this.fireAt.clone().add(new THREE.Vector3(0.75, 0.45, 0)), indoor: true, up: false, on: () => (0.85 + 0.12 * Math.sin(this.time.value * 11) + 0.1 * Math.sin(this.time.value * 17.3)) * (1 + this.blaze * 0.8), color: '#ff8a3c', reach: 7 });
    const bed = map.spots.find((s) => s.id === 'bedlamp');
    if (bed) this.lamps.push({ at: V(bed).add(new THREE.Vector3(0.1, 0.25, 0.1)), indoor: true, up: true, on: () => this.bedlamp, color: '#ffc070', reach: 6 });
    for (let i = 0; i < (low ? 3 : 5); i++) { const light = new THREE.PointLight('#ffb35c', 0, 9, 1.6); root.add(light); this.pool.push({ light, spot: -1, k: 0 }); }
  }

  /** 遠景：上環的巨根、城裡其他屋頂、迷宮塔。 */
  private far(): void {
    const rng = this.rng, add = (g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0) => { const m = solid(g, c, false); m.castShadow = m.receiveShadow = false; m.position.set(x, y, z); this.root.add(m); return m; };
    const tube = (pts: [number, number, number][], r: number, c: string) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 36, r, 8), c);
    tube([[44, -4, -30], [36, 20, -40], [14, 34, -52], [-14, 38, -58], [-40, 26, -60], [-58, -3, -52]], 2.9, '#8a6650');
    tube([[-52, -3, 30], [-50, 22, 14], [-30, 40, 2], [4, 46, 6], [34, 36, 20], [52, 12, 34], [56, -4, 40]], 2.2, '#8d6c58');
    tube([[-40, 30, 60], [-12, 44, 34], [6, 47, 8], [22, 42, -24], [46, 28, -50]], 1.5, '#84604c');
    add(new THREE.CircleGeometry(90, 40).rotateX(-Math.PI / 2), '#b39a68', 0, -0.06, 0);
    const tower = new THREE.CylinderGeometry(6.5, 9, 74, 18, 14), p = tower.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.09 * Math.sin(a * 5 + y * 0.12) + 0.05 * Math.sin(y * 0.55); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    tower.computeVertexNormals();
    add(tower, '#7b6470', 20, 30, -78);
    const roofs = ['#8a4f42', '#2f7f7a', '#4f6f8a', '#7d7350', '#5f5a68'];
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + rng.range(-0.04, 0.04), r = rng.range(29, 54), x = Math.cos(a) * r, z = Math.sin(a) * r + 6, w = rng.range(5, 8), d = rng.range(5, 7), h = rng.range(4, 8);
      if (x < -20 && Math.abs(z - 9) < 16) continue;      // 城門外是草原
      const body = add(new THREE.BoxGeometry(w, h, d), rng.pick(['#dcc8a0', '#d2b992', '#c9b694']), x, h / 2 - 0.2, z);
      const roof = add(new THREE.CylinderGeometry(0.01, d * 0.78, d * 0.62, 4, 1).rotateY(Math.PI / 4).scale(w / d + 0.1, 1, 1), rng.pick(roofs), x, h + d * 0.3 - 0.2, z);
      body.rotation.y = roof.rotation.y = rng.range(-0.3, 0.3) + (i % 2) * 1.57;
    }
  }

  private points(n: number, color: string, vert: string, frag: string, add: boolean, flat = 1, place?: (i: number) => readonly number[]): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const g = new THREE.BufferGeometry(), p: number[] = [], s: number[] = [];
    for (let i = 0; i < n; i++) { p.push(...(place?.(i) ?? [this.rng.next(), this.rng.next(), this.rng.next()])); s.push(this.rng.next()); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(s, 1));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uColor: { value: new THREE.Color(color) }, uTime: this.time, uPower: { value: 0 }, uWind: air.wind, uEye: { value: new THREE.Vector3() }, uView: { value: 600 } },
      vertexShader: `attribute float seed; uniform float uTime, uPower, uWind, uView; uniform vec3 uEye; varying float vK; void main(){ float size; ${vert} vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = size * uView / max(0.1, -m.z); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uPower; varying float vK; void main(){ vec2 q = gl_PointCoord - 0.5; q.y /= ${flat.toFixed(2)}; float d = length(q); ${frag}\n#include <colorspace_fragment>\n }`,
    }));
    o.frustumCulled = false; o.renderOrder = 6;
    return o;
  }

  update(dt: number, eye: THREE.Vector3, inside: boolean, glowing: (v: number) => void): void {
    const t = this.town, st = this.stage;
    this.time.value += dt; this.frame++;
    air.time.value = this.time.value; air.wind.value = t.wind; air.wet.value = t.wet;
    const h = (this.hour = blend(t.hour, t.rain, t.fog));
    this.night = THREE.MathUtils.smoothstep(Math.min(Math.abs(t.hour - 24), Math.abs(t.hour)) * -1, -6.6, -4.6) ;
    this.blaze = Math.max(0, this.blaze - dt / 14);
    st.setHour(h, 15);
    glowing(h.glow);
    const near = 24 - t.rain * 12 - t.fog * 21, far = 125 - t.rain * 55 - t.fog * 96;
    const fog = (st.scene.fog ??= new THREE.Fog('#fff')) as THREE.Fog;
    fog.color.set(h.low); fog.near = near; fog.far = far;
    air.sky.value.set(h.low).lerp(A.set(h.top), 0.4);
    pane.night.value = this.night;

    // 光柱的位置隨著光的方向移動
    const dir = new THREE.Vector3(...h.dir).normalize(), pos = this.shafts.geometry.getAttribute('position') as THREE.BufferAttribute, kk = this.shafts.geometry.getAttribute('k') as THREE.BufferAttribute;
    const side = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    const clear = (1 - t.rain * 0.9) * (1 - this.night * 0.72) * (0.75 + t.fog * 0.9);
    this.sources.forEach((s, i) => {
      let k = clear;
      if (s.out) { const f = dir.dot(s.out); k *= THREE.MathUtils.smoothstep(f, 0.12, 0.5) * 1.5 * (inside ? 1 : 0.25); a.copy(s.c); b.copy(s.c).addScaledVector(dir, -s.h); }
      else { a.copy(s.c).addScaledVector(dir, s.h / Math.max(dir.y, 0.4)); b.copy(s.c).addScaledVector(dir, -0.4); k *= inside ? 0 : 1; }
      side.crossVectors(dir, st.camera.position.clone().sub(s.c)).normalize().multiplyScalar(s.w / 2);
      pos.setXYZ(i * 4, a.x - side.x, a.y - side.y, a.z - side.z); pos.setXYZ(i * 4 + 1, a.x + side.x, a.y + side.y, a.z + side.z);
      pos.setXYZ(i * 4 + 2, b.x + side.x, b.y + side.y, b.z + side.z); pos.setXYZ(i * 4 + 3, b.x - side.x, b.y - side.y, b.z - side.z);
      for (let q = 0; q < 4; q++) kk.setX(i * 4 + q, k);
    });
    pos.needsUpdate = kk.needsUpdate = true;
    this.shafts.material.uniforms.uColor!.value.set(h.key); this.shafts.material.uniforms.uPower!.value = 0.17;

    const view = st.renderer.domElement.height / (2 * Math.tan((st.camera.fov * Math.PI) / 360));
    const set = (o: { material: THREE.ShaderMaterial; visible: boolean }, v: number) => { o.visible = v > 0.01; o.material.uniforms.uPower!.value = v; o.material.uniforms.uEye?.value.copy(eye); if (o.material.uniforms.uView) o.material.uniforms.uView.value = view; };
    set(this.rain, t.rain); set(this.drops, t.rain); set(this.flies, this.night * (1 - t.rain) * 0.9); set(this.motes, (1 - this.night * 0.7) * 0.5 * (inside ? 1 : 0.4)); set(this.smoke, 0.8);
    this.rain.material.uniforms.uColor!.value.set(h.low).lerp(A.set('#ffdca0'), 0.5); this.drops.material.uniforms.uColor!.value.copy(this.rain.material.uniforms.uColor!.value);
    this.smoke.material.uniforms.uColor!.value.set(h.low).lerp(A.set('#ffffff'), 0.25);
    this.flame.material.uniforms.uPower!.value = 1 + this.blaze * 0.7;

    this.leaves.visible = t.wind > 0.2;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
    this.leafAt.forEach((l, i) => {
      const gust = t.wind * (1 + 0.6 * Math.sin(this.time.value * 0.9 + l.r));
      const up = l.p.y > 0.06 || gust > 0.75;
      if (up) { l.p.x += gust * 3.6 * dt; l.p.z += Math.sin(this.time.value + l.r * 3) * 0.6 * dt; l.p.y += (Math.sin(this.time.value * 1.7 + l.r * 2) * 0.9 * gust - 0.45 + (gust > 0.75 ? 0.35 : 0)) * dt; }
      l.p.y = Math.max(0.05, l.p.y);
      if (l.p.x > 12.6) { l.p.x = -12.6; l.p.y = 1 + (l.r % 3.5); }
      if (l.p.y < 0.07) e.set(0, l.r, 0); else e.set(this.time.value * 2.3 + l.r, l.r, this.time.value * 1.7);
      const hide = Math.abs(l.p.x) < 5.3 && l.p.z < 4.3 ? 0 : l.s;
      this.leaves.setMatrixAt(i, m.compose(l.p, q.setFromEuler(e), sc.setScalar(hide)));
    });
    this.leaves.instanceMatrix.needsUpdate = true;

    // 燈光分配
    const up = eye.y > 4;
    const order = this.lamps.map((l, i) => ({ i, d: l.at.distanceTo(eye) + (l.indoor !== inside ? 7 : 0) + (l.indoor && inside && l.up !== up ? 7 : 0) + (l.on() < 0.05 ? 60 : 0) })).sort((x, y) => x.d - y.d).slice(0, this.pool.length).map((x) => x.i);
    for (const s of this.pool) {
      if (!order.includes(s.spot)) { s.k = Math.max(0, s.k - dt * 3); if (s.k === 0) { s.spot = order.find((i) => !this.pool.some((z) => z.spot === i)) ?? -1; if (s.spot >= 0) { s.light.position.copy(this.lamps[s.spot]!.at); s.light.color.set(this.lamps[s.spot]!.color); s.light.distance = this.lamps[s.spot]!.reach; } } }
      else s.k = Math.min(1, s.k + dt * 3);
      s.light.intensity = s.spot < 0 ? 0 : this.lamps[s.spot]!.on() * s.k * (this.lamps[s.spot]!.indoor ? (this.lamps[s.spot]!.reach > 9 ? 8.5 : this.lamps[s.spot]!.up ? 1.5 : 4.5) : this.lamps[s.spot]!.reach > 9 ? 7 : 3.2);
    }
    const wetLamps = this.lamps.filter((l) => !l.indoor).sort((x, y) => x.at.distanceTo(eye) - y.at.distanceTo(eye));
    air.lamps.value.forEach((v, i) => { const l = wetLamps[i]; if (l) v.set(l.at.x, l.at.y, l.at.z, l.on()); else v.w = 0; });
    const every = this.low ? 3 : 2;
    st.renderer.shadowMap.needsUpdate = this.frame % every === 1;
    if (this.frame % every === 1) st.follow(eye.x, 0, eye.z, 15);
  }
}
