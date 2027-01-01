import { DECK, height, RADIUS, RAMP, Rng, ROCKS, STAIR, type Post } from '@hengmu/core';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { dress, paint, solid, toon } from '../look.ts';

const wind = { value: 0 };
const foot = { value: new THREE.Vector3() };

function lump(r: number, rng: Rng, squash = 0.8, detail = 2): THREE.BufferGeometry {
  const g = mergeVertices(new THREE.IcosahedronGeometry(r, detail).deleteAttribute('uv').deleteAttribute('normal'));
  const p = g.getAttribute('position');
  const a = rng.range(0, 9), b = rng.range(0, 9);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r;
    const k = 1 + 0.16 * Math.sin(x * 3.1 + a) * Math.cos(z * 2.7 + b) + 0.09 * Math.sin(y * 6 + a * 2 + x * 4);
    p.setXYZ(i, x * k * r, y * k * r * squash, z * k * r);
  }
  g.computeVertexNormals();
  return g;
}

/** 測試場：琥珀草原上的一塊空地，四周立著根柱。 */
export function buildField(scene: THREE.Scene, tavern: GLTF, grassCount: number): { update(t: number, p: THREE.Vector3): void } {
  const rng = new Rng(312);
  const flat = (x: number, z: number) => (z < STAIR.z0 && z > DECK.z0 && x > DECK.x0 - 0.01 && x < RAMP.x1 ? Math.min(0, height(x, z)) : height(x, z));
  const outer = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    return flat(x, z) + (r > RADIUS + 1 ? ((r - RADIUS - 1) / 24) ** 1.6 * 7 * (0.7 + 0.3 * Math.sin(Math.atan2(z, x) * 3)) : 0);
  };
  // 地面
  const rings = 62, seg = 120;
  const pos: number[] = [0, height(0, 0), 0], col: number[] = [], idx: number[] = [];
  const grass = new THREE.Color('#a89a52'), dry = new THREE.Color('#cfa763'), soil = new THREE.Color('#9c7350'), c = new THREE.Color();
  const tint = (x: number, z: number) => {
    const r = Math.hypot(x, z), n = Math.sin(x * 0.7 + 1) * Math.cos(z * 0.6) + 0.5 * Math.sin(x * 1.9 - z * 1.4);
    c.copy(grass).lerp(dry, THREE.MathUtils.clamp(0.45 + n * 0.3, 0, 1));
    return c.lerp(soil, THREE.MathUtils.clamp(1.25 - Math.abs(r - 4) / 4.2 + n * 0.25, 0, 0.85) * (r < 9 ? 1 : 0));
  };
  tint(0, 0).toArray(col, 0);
  for (let i = 1; i <= rings; i++) {
    const r = 52 * (i / rings) ** 1.35;
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, outer(x, z), z);
      tint(x, z).toArray(col, col.length);
      const n = (k + 1) % seg, q = 1 + (i - 1) * seg, o = q - seg;
      if (i === 1) idx.push(0, q + n, q + k);
      else idx.push(o + k, o + n, q + k, o + n, q + n, q + k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const ground = new THREE.Mesh(g, toon());
  ground.receiveShadow = true;
  scene.add(ground);

  // 平台、樓梯、斜坡
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: string) => {
    const m = solid(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), color);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    scene.add(m);
  };
  const tones = ['#b3a08c', '#a99683', '#bfab94'];
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) {
    const w = (DECK.x1 - DECK.x0) / 6, d = (DECK.z1 - DECK.z0) / 3;
    box(DECK.x0 + i * w + 0.02, DECK.x0 + (i + 1) * w - 0.02, -0.6, DECK.h - (i * 7 + k * 5) % 3 * 0.006, DECK.z0 + k * d + 0.02, DECK.z0 + (k + 1) * d - 0.02, tones[(i + k * 2) % 3]!);
  }
  for (let i = 0; i < STAIR.n; i++) box(STAIR.x0, STAIR.x1, -0.4, (i + 1) * STAIR.rise, STAIR.z0 - (i + 1) * STAIR.run, STAIR.z0 - i * STAIR.run, tones[i % 3]!);
  const shape = new THREE.Shape([new THREE.Vector2(RAMP.x0, -0.5), new THREE.Vector2(RAMP.x1, -0.5), new THREE.Vector2(RAMP.x1, 0), new THREE.Vector2(RAMP.x0, DECK.h)]);
  const ramp = solid(new THREE.ExtrudeGeometry(shape, { depth: RAMP.z1 - RAMP.z0, bevelEnabled: false }), '#a68d72');
  ramp.position.z = RAMP.z0;
  scene.add(ramp);

  for (const [x, z, r] of ROCKS) {
    const m = solid(lump(r * 1.12, rng, 0.85), rng.pick(['#9a8b80', '#a8937c', '#8d8289']));
    m.position.set(x, height(x, z) + r * 0.28, z);
    scene.add(m);
  }
  // 邊界的根柱與垂繩
  const posts = 26;
  const top: THREE.Vector3[] = [];
  const pillars: THREE.BufferGeometry[] = [], ropes: THREE.BufferGeometry[] = [], tips: THREE.Mesh[] = [];
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * Math.PI * 2, x = Math.cos(a) * (RADIUS + 0.5), z = Math.sin(a) * (RADIUS + 0.5), y = outer(x, z);
    const h = rng.range(1.5, 2.1);
    const s = new THREE.CylinderGeometry(0.1, 0.19, h + 0.5, 7, 3);
    const p = s.getAttribute('position');
    const bend = rng.range(-0.16, 0.16);
    for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) + bend * (p.getY(k) / h + 0.5) ** 2);
    s.computeVertexNormals();
    s.translate(x, y + h / 2 - 0.25, z);
    pillars.push(s);
    top.push(new THREE.Vector3(x + bend, y + h * 0.82, z));
    if (i % 2 === 0) {
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 1), new THREE.MeshBasicMaterial({ color: '#ffbf52' }));
      lamp.position.set(x + bend * 1.1, y + h + 0.08, z);
      tips.push(lamp);
    }
  }
  top.forEach((a, i) => {
    const b = top[(i + 1) % posts]!;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y -= 0.35;
    ropes.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 8, 0.025, 5));
  });
  scene.add(solid(mergeGeometries(pillars), '#8f674c'), solid(mergeGeometries(ropes), '#c9a568', false), ...tips);

  // 遠景：酒館、巨根與迷宮塔
  dress(tavern.scene);
  tavern.scene.traverse((o) => { o.castShadow = false; });
  tavern.scene.position.set(-27, outer(-27, -25) - 0.15, -25);
  tavern.scene.rotation.y = 0.85;
  scene.add(tavern.scene);
  const far = (pts: [number, number, number][], r: number, color: string) => {
    const t = solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 9), color, false);
    t.castShadow = false;
    scene.add(t);
  };
  far([[38, -4, -24], [32, 12, -42], [14, 25, -58], [-10, 30, -66], [-36, 20, -62], [-52, -3, -48]], 2.3, '#8a6650');
  far([[-48, -3, 20], [-50, 15, 4], [-62, 22, -22], [-74, -2, -44]], 1.8, '#8d6c58');
  far([[46, -3, 30], [54, 20, 12], [60, 14, -10], [58, -3, -26]], 1.9, '#8a6650');
  const tower = new THREE.CylinderGeometry(6.5, 9, 74, 18, 14);
  const tp = tower.getAttribute('position');
  for (let i = 0; i < tp.count; i++) { const y = tp.getY(i), a = Math.atan2(tp.getZ(i), tp.getX(i)), k = 1 + 0.09 * Math.sin(a * 5 + y * 0.12) + 0.05 * Math.sin(y * 0.55); tp.setX(i, tp.getX(i) * k); tp.setZ(i, tp.getZ(i) * k); }
  tower.computeVertexNormals();
  const tm = solid(tower, '#7b6470', false);
  tm.castShadow = false;
  tm.position.set(16, 30, -80);
  scene.add(tm);

  // 草：隨風搖，腳邊會倒開
  const blade: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) {
    const t = new THREE.BufferGeometry();
    const h = rng.range(0.24, 0.42), x = rng.range(-0.08, 0.08), z = rng.range(-0.08, 0.08), a = k * 1.7, w = 0.022, l = rng.range(0.05, 0.14);
    const dx = Math.cos(a), dz = Math.sin(a);
    t.setAttribute('position', new THREE.Float32BufferAttribute([x - dx * w, 0, z - dz * w, x + dx * w, 0, z + dz * w, x + dz * l, h, z - dx * l], 3));
    t.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    t.setAttribute('color', new THREE.Float32BufferAttribute([0.5, 0.5, 0.45, 0.5, 0.5, 0.45, 1.1, 1.08, 0.95], 3));
    blade.push(t);
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind; s.uniforms.uFoot = foot;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind; uniform vec3 uFoot;')
      .replace('#include <begin_vertex>', `vec3 transformed = position;
        vec3 o = instanceMatrix[3].xyz;
        float top = position.y * position.y * 3.5;
        float gust = sin(uWind * 1.7 + o.x * 0.35 + o.z * 0.2) + 0.5 * sin(uWind * 3.9 + o.x * 1.3);
        vec2 away = o.xz - uFoot.xz; float near = 1.0 - smoothstep(0.1, 0.9, length(away));
        transformed.x += top * (gust * 0.16) + normalize(away + 0.001).x * near * top * 0.9;
        transformed.z += top * (gust * 0.07) + normalize(away + 0.001).y * near * top * 0.9;
        transformed.y *= 1.0 - near * 0.45;`);
    // 草葉兩面都受同樣的光，背面才不會發黑
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  const lawn = new THREE.InstancedMesh(mergeGeometries(blade), mat, grassCount);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const pal = ['#b0a34e', '#c8ab58', '#dfb765', '#98a050'].map((h) => new THREE.Color(h));
  for (let i = 0; i < grassCount; ) {
    const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * (RADIUS + 7), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (r < 7.5 && rng.next() < 0.86 - r * 0.05) continue;
    if (z < STAIR.z0 + 0.2 && z > DECK.z0 - 0.2 && x > DECK.x0 - 0.2 && x < RAMP.x1 + 0.2) continue;
    if (ROCKS.some(([u, v, w]) => Math.hypot(x - u, z - v) < w * 0.95)) continue;
    const s = rng.range(0.75, 1.45);
    m.compose(new THREE.Vector3(x, outer(x, z) - 0.01, z), q.setFromAxisAngle(up, rng.range(0, 6.3)), new THREE.Vector3(s, s, s));
    lawn.setMatrixAt(i, m);
    lawn.setColorAt(i, rng.pick(pal));
    i++;
  }
  lawn.receiveShadow = true;
  lawn.frustumCulled = false;
  scene.add(lawn);

  return { update(t, p) { wind.value = t; foot.value.copy(p); } };
}

/** 練習樁：五種材質，各有不同外觀。 */
export function buildPost(post: Post): THREE.Group {
  const rng = new Rng(post.id * 7);
  const g = new THREE.Group();
  const wood = solid(new THREE.CylinderGeometry(0.11, 0.14, 1.85, 10), '#7d5138');
  wood.position.y = 0.92;
  g.add(wood);
  const ring = (y: number, r: number, h: number, color: string, n = 12, r2 = r) => { const m = solid(new THREE.CylinderGeometry(r2, r, h, n), color); m.position.y = y; g.add(m); };
  if (post.stuff === 'wood') for (let i = 0; i < 5; i++) ring(0.62 + i * 0.24, 0.235, 0.21, i % 2 ? '#a9744a' : '#b98557');
  if (post.stuff === 'fur') {
    ring(1.1, 0.22, 1.1, '#8f5f3f');
    const tufts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 90; i++) { const a = i * 2.4, y = 0.6 + (i / 90) * 1.02; tufts.push(new THREE.ConeGeometry(0.06, 0.26, 4).rotateX(2.55).translate(0, y, 0.22).rotateY(a)); }
    g.add(solid(mergeGeometries(tufts), '#a9744a'));
  }
  if (post.stuff === 'shell') for (let i = 0; i < 6; i++) ring(0.6 + i * 0.21, 0.29, 0.24, i % 2 ? '#5f8f88' : '#77a79b', 7, 0.17);
  if (post.stuff === 'stone') for (let i = 0; i < 4; i++) { const m = solid(lump(0.27, rng, 0.62), rng.pick(['#9a8b80', '#a99a8c'])); m.position.y = 0.64 + i * 0.3; g.add(m); }
  if (post.stuff === 'metal') { ring(1.12, 0.2, 1.12, '#8d99a3', 16); for (const y of [0.6, 1.1, 1.62]) ring(y, 0.225, 0.07, '#c79a50', 16); }
  const cv = document.createElement('canvas');
  cv.width = 160; cv.height = 72;
  const x = cv.getContext('2d')!;
  x.font = '600 40px "Noto Sans TC", "PingFang TC", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 9; x.strokeStyle = '#3a2230'; x.fillStyle = '#fff4dc';
  const name = { wood: '木', fur: '毛皮', shell: '甲殼', stone: '石', metal: '金屬' }[post.stuff];
  x.strokeText(name, 80, 38); x.fillText(name, 80, 38);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  label.scale.set(0.62, 0.28, 1);
  label.position.y = 2.12;
  g.add(label);
  g.position.set(...post.pos);
  return g;
}

export { paint };
