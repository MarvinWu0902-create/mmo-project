import type { Room, Spot, Town, TownMap } from '@hengmu/core';
import { beyond, depth, RING, Rng } from '@hengmu/core';
import * as THREE from 'three';
import { air, pane } from '../look.ts';
import { hours, type Hour, type Stage } from '../stage.ts';

const NIGHT: Hour = { ...hours[3]!, key: '#9cc4d8', power: 1.55, sky: '#8fb0c4', ground: '#564a68', fill: 1.55, rim: '#a8d4dc' };
const KEYS: [number, Hour][] = [[-3, NIGHT], [4.6, NIGHT], [7, hours[0]!], [11, hours[1]!], [15, hours[1]!], [17.8, hours[2]!], [21, NIGHT], [28.6, NIGHT]];
/** 根底的光：冷、暗，從下面亮上來。lit 為舊燈點亮的比例。 */
const under = (lit: number): Hour => ({ ...hours[3]!, key: hex('#8fc0d8', '#ffe2ae', lit), power: 0.75 + lit * 1.35, sky: hex('#4f86a0', '#b4d4d8', lit), ground: hex('#54407a', '#8a6aa0', lit), fill: 1.15 + lit * 1.0, top: hex('#0e1c2c', '#2c4058', lit), low: hex('#143844', '#3f7078', lit), rim: '#9ff0e0', dir: [0.2, 1, 0.3] });
/** 塔腹：從喉口灑下來的光，染上每一層的顏色。 */
const within = (lit: number, c: string): Hour => ({ ...under(lit), key: hex(c, '#fff0d8', 0.84), power: 1.6 + lit * 0.9, sky: hex(c, '#f0ece4', 0.72), ground: hex(c, '#3c2c3c', 0.84), fill: 1.1 + lit * 0.6, top: hex(c, '#2a2230', 0.72), low: hex(c, '#5a4c52', 0.72), rim: c, dir: [0.5, 1, 0.45] });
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
  /** 眼前這間屋子的範圍，雨不會落進去。 */
  private readonly dryA = { value: new THREE.Vector3() };
  private readonly dryB = { value: new THREE.Vector3() };
  /** 腳邊地面的高度與坡度：雨滴、螢光蟲貼著它。 */
  private readonly slope = { value: new THREE.Vector3() };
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
  private readonly lamps: { at: THREE.Vector3; indoor: boolean; room: string; up: boolean; on: () => number; color: string; reach: number }[] = [];
  private readonly rng = new Rng(77);
  private frame = 0;
  private order: number[] = [];
  private wetLamps: typeof this.lamps = [];
  bedlamp = 1;

  constructor(private readonly stage: Stage, private readonly root: THREE.Group, map: TownMap, private readonly town: Town, private readonly low: boolean) {
    const rng = this.rng, V = (s: Spot) => new THREE.Vector3(...s.pos);
    const inn = map.inside;
    void inn;
    air.dim.value = 0.9;
    this.far();

    // 光柱：穿過上環樹根，以及從窗戶照進屋裡
    for (const [x, z, w] of [[-3.4, 9.5, 1.5], [3.2, 12.6, 2.0], [-8.6, 7.4, 1.3], [7.5, 7.7, 1.2], [-8.4, -1.2, 1.8], [0.2, 6.4, 1.0], [70, 25, 2.2], [82, 38, 2.6], [76, 21, 1.8], [89, 30, 1.9], [165, -19, 2.4], [150, -14, 2.0], [180, -20, 1.8], [158, 64, 2.4], [172, 77, 2.2], [165, 82, 1.8], [36, 9, 1.8], [50, 12, 1.6], [126, 20, 2.0], [104, 30, 2.4], [107, 0, 2.2], [112, 62, 2.0], [52, -30, 1.6], [126, 44, 1.8], [24, -66, 2.0], [66, -95, 2.2], [143, -94, 1.8], [10, 73, 2.0], [49, 111, 2.0], [194, 103, 1.8], [205, -58, 1.8]] as const) this.sources.push({ c: new THREE.Vector3(x, map.land?.(x, z) ?? 0, z), w, h: 19, seed: rng.next() * 9 });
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
    const dry = 'uniform vec3 uA, uB, uSlope, uEye; uniform vec4 uTurn; bool dry(vec3 w){ vec2 o = w.xz - uTurn.xy; vec3 p = vec3(uTurn.z * o.x - uTurn.w * o.y, w.y, uTurn.w * o.x + uTurn.z * o.y); return p.x > uA.x && p.x < uB.x && p.z > uA.z && p.z < uB.z && p.y > uA.y && p.y < uB.y + 2.5; }';
    this.rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uColor: { value: new THREE.Color() }, uTime: this.time, uPower: { value: 0 }, uWind: air.wind, uEye: { value: new THREE.Vector3() }, uA: this.dryA, uB: this.dryB, uTurn: air.turn, uSlope: this.slope },
      vertexShader: `attribute float tip; uniform float uTime, uWind; uniform vec3 uEye; varying float vA; varying vec3 vP;
        void main(){ vec3 box = vec3(17.0, 12.0, 17.0), v = vec3(1.2 + uWind * 3.0, -13.0, 0.8);
          float fall = uTime * (0.85 + 0.3 * position.y); vec3 q = position * box + v * fall;
          vec3 p = uEye + mod(q - uEye + box * 0.5, box) - box * 0.5; p += v * tip * 0.032; vP = p;
          vA = smoothstep(8.5, 3.0, length(p.xz - uEye.xz)) * smoothstep(0.5, 1.6, length(p - uEye));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uPower; varying float vA; varying vec3 vP; ${dry} void main(){ if (dry(vP) || vP.y < uSlope.x + dot(uSlope.yz, vP.xz - uEye.xz)) discard; gl_FragColor = vec4(uColor, vA * uPower * 0.42);\n#include <colorspace_fragment>\n }`,
    }));
    this.rain.frustumCulled = false; this.rain.renderOrder = 6;
    this.drops = this.points(low ? 110 : 260, '#ffffff', `vec3 c = uEye + vec3((position.x - 0.5) * 15.0, 0.0, (position.z - 0.5) * 15.0); float id = position.y * 9.0 + uTime * (2.2 + position.x);
        float life = fract(id); vec2 j = fract(sin(vec2(floor(id) * 12.9 + position.x * 91.0, floor(id) * 78.2 + position.z * 37.0)) * 4375.5) - 0.5;
        vec3 p = vec3(floor(c.x) + j.x * 3.0, 0.0, floor(c.z) + j.y * 3.0); p.y = 0.035 + uSlope.x + dot(uSlope.yz, p.xz - uEye.xz); vK = (1.0 - life) * step(0.5, uPower + 0.5 * position.y); size = 0.05 + life * 0.2;
        vec2 o = p.xz - uTurn.xy; o = vec2(uTurn.z * o.x - uTurn.w * o.y, uTurn.w * o.x + uTurn.z * o.y); if (o.x > uA.x && o.x < uB.x && o.y > uA.z && o.y < uB.z) vK = 0.0;`, 'float ring = smoothstep(0.5, 0.42, d) * smoothstep(0.26, 0.4, d); gl_FragColor = vec4(uColor, ring * vK * uPower * 0.6);', false, 0.45);
    this.flies = this.points(low ? 26 : 60, '#ffe08a', `vec3 box = vec3(34.0, 1.0, 34.0); vec3 q = vec3(uEye.x, 0.0, uEye.z) + (fract(position - vec3(uEye.x, 0.0, uEye.z) / box) - 0.5) * box; q.y = 0.3 + position.y * 2.1 + uSlope.x + dot(uSlope.yz, q.xz - uEye.xz); vec3 p = q + vec3(sin(uTime * 0.5 + seed * 6.0), sin(uTime * 0.8 + seed * 9.0) * 0.5, cos(uTime * 0.43 + seed * 4.0)) * 0.9; vK = smoothstep(0.1, 0.8, sin(uTime * 1.3 + seed * 20.0)); size = 0.11;`, 'gl_FragColor = vec4(uColor * (smoothstep(0.5, 0.0, d) * 0.5 + smoothstep(0.14, 0.05, d)) * vK * uPower, 1.0);', true);
    this.motes = this.points(low ? 60 : 160, '#ffe6b0', `vec3 box = vec3(9.0, 3.0, 9.0); vec3 q = uEye + (fract(position - uEye / box) - 0.5) * box; vec3 p = q + vec3(sin(uTime * 0.11 + seed * 7.0) * 0.5, mod(uTime * 0.02 + seed, 1.0) * 1.2 - 0.6, cos(uTime * 0.09 + seed * 5.0) * 0.5); vK = 0.5 + 0.5 * sin(uTime * 0.7 + seed * 30.0); size = 0.022;`, 'gl_FragColor = vec4(uColor * smoothstep(0.5, 0.1, d) * vK * uPower, 1.0);', true);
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
    for (const s of map.spots) if (s.kind === 'lamp') this.lamps.push({ at: V(s).add(new THREE.Vector3(0, s.indoor ? -0.25 : 0, s.tall || s.indoor ? 0 : 0.55)), indoor: !!s.indoor, room: town.roomAt(s.pos[0], s.pos[2], s.pos[1])?.id ?? '', up: !!s.up, on: s.indoor ? () => 0.6 + 0.4 * this.night : () => this.night * (town.lamp ? 1 : 0.0), color: s.indoor ? '#ffd09a' : '#ffbe78', reach: s.indoor ? 13 : s.tall ? 11 : 8 });
    this.lamps.push({ at: this.fireAt.clone().add(new THREE.Vector3(0.75, 0.45, 0)), indoor: true, room: 'inn', up: false, on: () => (0.85 + 0.12 * Math.sin(this.time.value * 11) + 0.1 * Math.sin(this.time.value * 17.3)) * (1 + this.blaze * 0.8), color: '#ff8a3c', reach: 7 });
    const bed = map.spots.find((s) => s.id === 'bedlamp');
    if (bed) this.lamps.push({ at: V(bed).add(new THREE.Vector3(0.1, 0.25, 0.1)), indoor: true, room: 'inn', up: true, on: () => this.bedlamp, color: '#ffc070', reach: 6 });
    for (let i = 0; i < (low ? 3 : 5); i++) { const light = new THREE.PointLight('#ffb35c', 0, 9, 1.6); root.add(light); this.pool.push({ light, spot: -1, k: 0 }); }
  }

  /** 身處地底的程度與舊燈點亮的比例。 */
  deep = 0; glow = 0; /** 塔腹裡這個高度的光色。 */ tint = ''; /** 昨日街的那一天：永遠停在午後。 */ past = false; private readonly sky: THREE.Object3D[] = [];
  private readonly haze: { u: { value: THREE.Color }; k: { value: number }; base: number }[] = [];
  /** 遠景：橫越天空的巨根、城外的草原、迷宮塔。離得遠，直接畫成帶霧氣的剪影。 */
  open = 0;
  private far(): void {
    const add = (g: THREE.BufferGeometry, c: string, k: number, x = 102, y = 0, z = 7) => {
      const u = { value: new THREE.Color() }, kk = { value: k }, m = new THREE.MeshLambertMaterial({ fog: false, color: c });
      // 先照一般方式受光，再混入空氣的顏色，遠處才有體積又不搶眼
      m.onBeforeCompile = (s) => { s.uniforms.uHaze = u; s.uniforms.uK = kk; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHaze; uniform float uK;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight * 0.62, uHaze, uK);\n#include <opaque_fragment>'); };
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z); o.renderOrder = -5; o.frustumCulled = false;
      this.haze.push({ u, k: kk, base: k }); this.sky.push(o); this.root.add(o);
    };
    // 橫跨整個初環，兩端落在年輪壁上
    const tube = (pts: [number, number, number][], r: number, c: string, k: number) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0] * 2.5, p[1] * 2.35, p[2] * 2.5))), 44, r * 2.4, 9), c, k, RING.x, 0, RING.z);
    tube([[190, -10, -150], [150, 70, -170], [40, 118, -190], [-70, 128, -180], [-170, 84, -170], [-220, -10, -150]], 9, '#6b4c40', 0.55);
    tube([[-230, -10, 110], [-200, 76, 60], [-110, 126, 10], [10, 142, 20], [120, 116, 70], [200, 40, 130], [215, -12, 150]], 6.5, '#74543f', 0.48);
    tube([[-150, 90, 210], [-40, 138, 120], [30, 146, 20], [90, 128, -90], [170, 84, -180]], 4.6, '#6e5046', 0.55);
    tube([[210, -10, 30], [190, 66, 90], [110, 104, 180], [-30, 96, 220], [-140, 30, 210], [-170, -10, 200]], 5.5, '#6b4c40', 0.62);
  }

  /** 會移動的燈，例如提燈隊伍。 */
  carry(at: THREE.Vector3, on: () => number): void { this.lamps.push({ at, indoor: false, room: '', up: false, on, color: '#ffbe70', reach: 10 }); }
  private points(n: number, color: string, vert: string, frag: string, add: boolean, flat = 1, place?: (i: number) => readonly number[]): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const g = new THREE.BufferGeometry(), p: number[] = [], s: number[] = [];
    for (let i = 0; i < n; i++) { p.push(...(place?.(i) ?? [this.rng.next(), this.rng.next(), this.rng.next()])); s.push(this.rng.next()); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(s, 1));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uColor: { value: new THREE.Color(color) }, uTime: this.time, uPower: { value: 0 }, uWind: air.wind, uEye: { value: new THREE.Vector3() }, uView: { value: 600 }, uA: this.dryA, uB: this.dryB, uTurn: air.turn, uSlope: this.slope },
      vertexShader: `attribute float seed; uniform float uTime, uPower, uWind, uView; uniform vec4 uTurn; uniform vec3 uEye, uA, uB, uSlope; varying float vK; void main(){ float size; ${vert} vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = size * uView / max(0.1, -m.z); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uPower; varying float vK; void main(){ vec2 q = gl_PointCoord - 0.5; q.y /= ${flat.toFixed(2)}; float d = length(q); ${frag}\n#include <colorspace_fragment>\n }`,
    }));
    o.frustumCulled = false; o.renderOrder = 6;
    return o;
  }

  update(dt: number, eye: THREE.Vector3, room: Room | null, glowing: (v: number) => void): void {
    const t = this.town, st = this.stage, inside = room !== null;
    // 室內範圍：取最近的一間
    let close = room, best = 18;
    if (!close) for (const r of t.rooms) { const d = Math.hypot(Math.max(r.x0 - eye.x, 0, eye.x - r.x1), Math.max(r.z0 - eye.z, 0, eye.z - r.z1)); if (d < best) { best = d; close = r; } }
    const { land } = t.ground.map, base = land?.(eye.x, eye.z) ?? 0; this.slope.value.set(base, ((land?.(eye.x + 3, eye.z) ?? 0) - (land?.(eye.x - 3, eye.z) ?? 0)) / 6, ((land?.(eye.x, eye.z + 3) ?? 0) - (land?.(eye.x, eye.z - 3) ?? 0)) / 6);
    if (close) { const g = close.id === 'inn' ? 0.08 : 0, { hw, hd } = close; air.turn.value.set(...close.turn); air.roomA.value.set(g - hw, close.y0, g - hd); air.roomB.value.set(hw - g, close.id === 'inn' ? 6.12 : close.top, hd - g); this.dryA.value.set(-hw - 0.5, close.y0 - 0.3, -hd - 0.5); this.dryB.value.set(hw + 0.5, close.top, hd + 0.6); } else { air.roomB.value.set(-999, -999, -999); this.dryB.value.set(-999, -999, -999); }
    this.time.value += dt; this.frame++;
    air.time.value = this.time.value; air.wind.value = t.wind; air.wet.value = t.wet;
    const k = (this.deep = depth(eye.x, eye.y, eye.z)); let h = blend(t.hour, t.rain, t.fog);
    if (k > 0) { const u = this.past ? blend(16.2, 0, 0) : this.tint ? within(this.glow, this.tint) : under(this.glow), m = (a: string, b: string) => hex(a, b, k), q = (a: number, b: number) => a + (b - a) * k; h = { ...h, key: m(h.key, u.key), sky: m(h.sky, u.sky), ground: m(h.ground, u.ground), top: m(h.top, u.top), low: m(h.low, u.low), rim: m(h.rim, u.rim), power: q(h.power, u.power), fill: q(h.fill, u.fill), dir: k > 0.9 ? u.dir : h.dir }; }
    this.hour = h;
    this.night = THREE.MathUtils.smoothstep(Math.min(Math.abs(t.hour - 24), Math.abs(t.hour)) * -1, -6.6, -4.6) ;
    this.blaze = Math.max(0, this.blaze - dt / 14);
    st.setHour(h, 18);
    glowing(h.glow);
    // 走出城牆或站到高處，視野就打開
    const up0 = Math.max(0, eye.y - (land?.(eye.x, eye.z) ?? 0)), open = THREE.MathUtils.clamp(Math.max(beyond(eye.x, eye.z) / 50, (up0 - 5) / 14, (eye.y - 14) / 10), 0, 1); this.open += (open - this.open) * Math.min(1, dt * 1.2 + (dt > 0.5 ? 1 : 0));
    const o = this.open, near = (34 + 14 * o) * (1 - t.rain * 0.58 - t.fog * 0.4) - t.fog * 17, far = (210 + 500 * o) * (1 - t.rain * (0.52 + 0.14 * o) - t.fog * (0.84 + 0.08 * o) * (1 - t.rain * 0.5));
    const fog = (st.scene.fog ??= new THREE.Fog('#fff')) as THREE.Fog;
    const loft = THREE.MathUtils.smoothstep(eye.y, 110, 400) * (1 - k); // 爬得夠高，空氣就變清了
    fog.color.set(h.low).lerp(A.set(h.top), loft * 0.35); fog.near = near + loft * 190 + ((this.past ? 45 : 10 + 20 * this.glow) - near) * k; fog.far = far * (1 + loft * 1.1) + ((this.past ? 640 : 165 + 130 * this.glow) - far) * k;
    air.sky.value.set(h.low).lerp(A.set(h.top), 0.4);
    pane.night.value = this.night;
    const veil = Math.min(1, t.rain * 0.6 + t.fog);
    A.set(h.low).lerp(B.set(h.top), 0.62);
    for (const o of this.sky) o.visible = k < 0.95;
    for (const q of this.haze) { q.u.value.copy(A); q.k.value = q.base + (1 - q.base) * veil * 0.92; }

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
    this.shafts.material.uniforms.uColor!.value.set(h.key); this.shafts.material.uniforms.uPower!.value = 0.17 * (1 - Math.min(1, this.open * 1.4));

    const view = st.renderer.domElement.height / (2 * Math.tan((st.camera.fov * Math.PI) / 360));
    const set = (o: { material: THREE.ShaderMaterial; visible: boolean }, v: number) => { o.visible = v > 0.01; o.material.uniforms.uPower!.value = v; o.material.uniforms.uEye?.value.copy(eye); if (o.material.uniforms.uView) o.material.uniforms.uView.value = view; };
    set(this.rain, t.rain * (1 - k)); set(this.drops, t.rain * (1 - Math.min(1, k * 4))); set(this.flies, Math.max(this.past ? 0 : k, this.night * (1 - t.rain) * 0.9)); set(this.motes, (1 - this.night * 0.7) * 0.5 * (inside ? 1 : 0.4)); set(this.smoke, 0.8);
    this.rain.material.uniforms.uColor!.value.set(h.low).lerp(A.set('#ffdca0'), 0.5); this.drops.material.uniforms.uColor!.value.copy(this.rain.material.uniforms.uColor!.value);
    this.smoke.material.uniforms.uColor!.value.set(h.low).lerp(A.set('#ffffff'), 0.25);
    this.flame.material.uniforms.uPower!.value = 1 + this.blaze * 0.7;

    this.leaves.visible = t.wind > 0.2 && k < 0.5;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
    this.leafAt.forEach((l, i) => {
      const gust = t.wind * (1 + 0.6 * Math.sin(this.time.value * 0.9 + l.r));
      const up = l.p.y > (t.ground.map.land?.(l.p.x, l.p.z) ?? 0) + 0.06 || gust > 0.75;
      if (up) { l.p.x += gust * 3.6 * dt; l.p.z += Math.sin(this.time.value + l.r * 3) * 0.6 * dt; l.p.y += (Math.sin(this.time.value * 1.7 + l.r * 2) * 0.9 * gust - 0.45 + (gust > 0.75 ? 0.35 : 0)) * dt; }
      const low = t.ground.map.land?.(l.p.x, l.p.z) ?? 0; l.p.y = Math.max(low + 0.05, l.p.y);
      if (l.p.x > eye.x + 13) { l.p.x -= 26; l.p.y = base + 1 + (l.r % 3.5); } else if (l.p.x < eye.x - 13) l.p.x += 26;
      if (l.p.z > eye.z + 13) l.p.z -= 26; else if (l.p.z < eye.z - 13) l.p.z += 26;
      if (l.p.y < low + 0.07) e.set(0, l.r, 0); else e.set(this.time.value * 2.3 + l.r, l.r, this.time.value * 1.7);
      const hide = t.roomAt(l.p.x, l.p.z, l.p.y + 0.6) ? 0 : l.s;
      this.leaves.setMatrixAt(i, m.compose(l.p, q.setFromEuler(e), sc.setScalar(hide)));
    });
    this.leaves.instanceMatrix.needsUpdate = true;

    // 燈光分配
    const up = room?.id === 'inn' && eye.y > 4;
    if (this.frame % 6 === 1) this.order = this.lamps.map((l, i) => ({ i, d: l.at.distanceTo(eye) + (l.room !== (room?.id ?? '') ? 7 : 0) + (l.indoor && inside && l.up !== up ? 7 : 0) + (l.on() < 0.05 ? 60 : 0) })).sort((x, y) => x.d - y.d).slice(0, this.pool.length).map((x) => x.i);
    const order = this.order;
    for (const s of this.pool) {
      if (!order.includes(s.spot)) { s.k = Math.max(0, s.k - dt * 3); if (s.k === 0) { s.spot = order.find((i) => !this.pool.some((z) => z.spot === i)) ?? -1; if (s.spot >= 0) { s.light.position.copy(this.lamps[s.spot]!.at); s.light.color.set(this.lamps[s.spot]!.color); s.light.distance = this.lamps[s.spot]!.reach; } } }
      else s.k = Math.min(1, s.k + dt * 3);
      if (s.spot >= 0) s.light.position.copy(this.lamps[s.spot]!.at);
      s.light.intensity = s.spot < 0 ? 0 : this.lamps[s.spot]!.on() * s.k * (this.lamps[s.spot]!.indoor ? (this.lamps[s.spot]!.reach > 9 ? 8.5 : this.lamps[s.spot]!.up ? 1.5 : 4.5) : this.lamps[s.spot]!.reach > 9 ? 7 : 3.2);
    }
    if (this.frame % 6 === 1) this.wetLamps = this.lamps.filter((l) => !l.indoor && l.at.distanceTo(eye) < 40).sort((x, y) => x.at.distanceTo(eye) - y.at.distanceTo(eye)).slice(0, 4);
    const wetLamps = this.wetLamps;
    air.lamps.value.forEach((v, i) => { const l = wetLamps[i]; if (l) v.set(l.at.x, l.at.y, l.at.z, l.on()); else v.w = 0; });
    const every = this.low ? 3 : 2;
    st.renderer.shadowMap.needsUpdate = this.frame % every === 1;
    if (this.frame % every === 1) st.follow(eye.x, Math.max(0, eye.y - 2), eye.z, 18);
  }
}
