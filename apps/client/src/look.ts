import * as THREE from 'three';

/** 恆木的共同畫風：三段卡通光影、受光輪廓和同色系描邊。 */
const steps = new THREE.DataTexture(new Uint8Array([105, 170, 228, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter;
steps.needsUpdate = true;

const rim = { value: new THREE.Color('#ffd9a0') };
const outlineWidth = { value: 0.004 };
const glow = { value: 1 };
const charge = { value: 0 };

/** 劍技蓄光的強度，0 到 1。 */
export function boost(v: number): void {
  charge.value = v;
}

/** 風、雨、室內：所有模型共用。頂點色的透明度存放擺動量（1 不動，越小越會擺）。 */
export const air = {
  time: { value: 0 }, wind: { value: 0.3 }, wet: { value: 0 }, foot: { value: new THREE.Vector3(0, -99, 0) },
  /** 室內範圍，以及室內的環境光比例。 */
  roomA: { value: new THREE.Vector3(1, 1, 1) }, roomB: { value: new THREE.Vector3(-1, -1, -1) },
  /** 室內的中心與朝向；範圍以房間自己的座標表示。 */
  turn: { value: new THREE.Vector4(0, 0, 1, 0) }, dim: { value: 0.5 },
  sky: { value: new THREE.Color('#ffffff') }, lamps: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, warm: { value: new THREE.Color('#ffb45a') },
  /** 手上與身邊的東西在洞裡有多暗：顏色與強度。 */ shade: { value: new THREE.Vector4(1, 1, 1, 0) },
  /** 夜裡地上的琥珀脈有多亮；從髓道傳出來的那一圈走到多遠、多強。 */
  vein: { value: 0 }, /** 根底的五盞舊燈：位置與照亮的程度。 */ old: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, /** 最近的一堆營火：xz 位置、高度、多亮。 */ fire: { value: new THREE.Vector4(0, 0, 0, 0) }, wave: { value: new THREE.Vector2(-1, 0) },
};
const SWAY = `vec3 transformed = position;
  #ifdef USE_COLOR_ALPHA
  float flex = 1.0 - color.a;
  if (flex > 0.004) {
    #ifdef USE_INSTANCING
    mat3 turn = mat3(instanceMatrix); vec3 at = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz; vec3 root = (modelMatrix * instanceMatrix[3]).xyz;
    #else
    mat3 turn = mat3(1.0); vec3 at = (modelMatrix * vec4(position, 1.0)).xyz; vec3 root = at;
    #endif
    float g = sin(uTime * 1.6 + at.x * 0.55 + at.z * 0.35) + 0.5 * sin(uTime * 3.7 + at.x * 1.7 + at.y * 2.0) + uWind * 0.9;
    vec3 bend = vec3(g * 0.2, -abs(g) * 0.03, g * 0.09) * flex * (0.25 + uWind * 1.3);
    #ifdef USE_INSTANCING
    vec2 away = root.xz - uFoot.xz; float near = (1.0 - smoothstep(0.1, 0.75, length(away))) * step(abs(root.y - uFoot.y), 0.5);
    bend += vec3(normalize(away + 0.001).x, -0.5, normalize(away + 0.001).y) * near * min(flex, 0.5) * 0.9;
    #endif
    transformed += transpose(turn) * bend / max(dot(turn[0], turn[0]), 0.01);
  }
  #endif`;
const swaying = (s: THREE.WebGLProgramParametersWithUniforms): void => {
  s.uniforms.uTime = air.time; s.uniforms.uWind = air.wind; s.uniforms.uFoot = air.foot;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWind; uniform vec3 uFoot; varying vec3 vAt;');
};
const WHERE = `vAt = (modelMatrix *
  #ifdef USE_INSTANCING
  instanceMatrix *
  #endif
  #ifdef USE_BATCHING
  batchingMatrix *
  #endif
  vec4(transformed, 1.0)).xyz;`;

export function setMood(rimColor: string, glowPower: number): void {
  rim.value.set(rimColor);
  glow.value = glowPower;
}

/** 描邊寬度跟著鏡頭距離調整，遠近看起來一樣粗。 */
export function setOutline(distance: number, scale = 1): void {
  outlineWidth.value = distance * 0.0016 * scale;
}

export function toon(map?: THREE.Texture, color = ''): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, ...(map ? { map, transparent: true } : {}) });
  // 受擊時閃白，每個材質各自控制
  const flash = { value: 0 };
  m.userData.flash = flash;
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = rim;
    s.uniforms.uFlash = flash;
    if (color) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${color}`);
    swaying(s);
    Object.assign(s.uniforms, { uWet: air.wet, uRoomA: air.roomA, uRoomB: air.roomB, uTurn: air.turn, uDim: air.dim, uSky: air.sky, uLamp: air.lamps, uWarm: air.warm, uClock: air.time, uShade: air.shade });
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `${SWAY}\n${WHERE}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uTurn; uniform vec3 uRim, uRoomA, uRoomB, uSky, uWarm; uniform float uFlash, uWet, uDim, uClock; uniform vec4 uLamp[4]; uniform vec4 uShade; varying vec3 vAt;')
      .replace('#include <opaque_fragment>', `
        float edge = 1.0 - saturate(dot(normalize(normal), normalize(vViewPosition)));
        float up = saturate((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).y * normal.y * 0.6 + 0.45);
        vec2 off = vAt.xz - uTurn.xy; vec3 own = vec3(uTurn.z * off.x - uTurn.w * off.y, vAt.y, uTurn.w * off.x + uTurn.z * off.y);
        vec3 inA = smoothstep(uRoomA - 0.05, uRoomA + 0.05, own), inB = 1.0 - smoothstep(uRoomB - 0.05, uRoomB + 0.05, own);
        float room = inA.x * inA.y * inA.z * inB.x * inB.y * inB.z;
        outgoingLight -= reflectedLight.indirectDiffuse * room * (1.0 - uDim);
        outgoingLight += uRim * diffuseColor.rgb * smoothstep(0.58, 0.74, edge) * up * 0.55 * (1.0 - room * 0.75);
        float flatness = smoothstep(0.55, 0.95, inverseTransformDirection(normalize(normal), viewMatrix).y);
        float soak = uWet * (1.0 - room);
        if (soak > 0.01) {
          // 濕潤：顏色變深，平面映出天空與燈火
          vec3 eye = normalize(vAt - cameraPosition), back = reflect(eye, vec3(0.0, 1.0, 0.0));
          float grazing = pow(1.0 - saturate(-eye.y), 3.0), pool = 0.2 * flatness;
          #ifdef PUDDLE
          // 積水：三種尺度的雜訊疊在一起，只留在平的、低的地方；遠了就淡成一片水光，看不出花樣
          float reach = distance(vAt, cameraPosition), level = smoothstep(0.955, 0.994, inverseTransformDirection(normalize(normal), viewMatrix).y), close = 1.0 - smoothstep(24.0, 72.0, reach), brink = 0.0; pool = 0.1 * level;
          if (level * close > 0.0) {
            vec2 g = vAt.xz; float hold = soft(g * 0.047 + 11.0) * 0.46 + soft(mat2(0.8, 0.6, -0.6, 0.8) * g * 0.19) * 0.34 + soft(mat2(0.6, -0.8, 0.8, 0.6) * g * 0.83) * 0.14 + soft(g * 3.1) * 0.06 + LOW * 0.2 - (1.0 - level) * 0.45 - 0.532;
            float water = smoothstep(0.0, 0.012 + reach * 0.0016, hold) * close; brink = smoothstep(-0.085, 0.0, hold) * close; pool = max(pool, water);
            // 水面映著天，近地平線的地方暗一點，像映著遠處的坡；雨點打出一圈圈漣漪
            float ring = 0.0; if (water > 0.0 && reach < 15.0) for (int i = 0; i < 2; i++) { vec2 q = g * (1.9 + float(i) * 0.8) + float(i) * 7.3, c = floor(q); float beat = uClock * 0.85 + hh(c) * 9.0, age = fract(beat); vec2 o = 0.5 + 0.34 * (vec2(hh(c + floor(beat)), hh(c + floor(beat) + 5.0)) - 0.5); ring += smoothstep(0.07, 0.0, abs(distance(fract(q), o) - age * 0.34)) * (1.0 - age); }
            vec3 glass = uSky * (0.62 + 0.38 * smoothstep(0.03, 0.34, back.y + 0.05 * (soft(g * 1.7 + uClock * 0.35) - 0.5))) + uSky * ring * 0.3 * (1.0 - smoothstep(8.0, 15.0, reach));
            outgoingLight *= 1.0 - soak * 0.3 * brink; outgoingLight = mix(outgoingLight, mix(outgoingLight * 0.8, glass, 0.28 + 0.62 * grazing), soak * water);
          }
          pool *= 1.0 - close; outgoingLight *= 1.0 - 0.3 * soak * (0.45 + 0.55 * flatness) * (1.0 - brink);
          #else
          outgoingLight *= 1.0 - 0.34 * soak * (0.45 + 0.55 * flatness);
          #endif
          outgoingLight = mix(outgoingLight, uSky, soak * pool * (0.1 + 0.62 * grazing));
          for (int i = 0; i < 4; i++) {
            vec3 d = uLamp[i].xyz - vAt; float far = length(d); d /= far;
            float side = length(normalize(back.xz + 1e-4) - normalize(d.xz + 1e-4));
            outgoingLight += uWarm * uLamp[i].w * soak * flatness * (0.35 + pool) * exp(-side * side * 90.0) * smoothstep(0.5, 0.0, abs(back.y - d.y)) / (1.0 + far * 0.12);
          }
        }
        #ifdef SKINNED_FILL
        outgoingLight += diffuseColor.rgb * 0.17 * (1.0 - 0.5 * uWet);
        #endif
        #ifndef GROTTO
        outgoingLight = mix(outgoingLight, outgoingLight * uShade.rgb, uShade.w * (1.0 - smoothstep(1.6, 3.4, distance(vAt, cameraPosition))));
        #endif
        outgoingLight += (vec3(0.5, 0.2, 0.05) + outgoingLight * 0.9) * uFlash;
        #include <opaque_fragment>`);
  };
  return m;
}

/** 居民用的材質：逆光時臉也看得清楚。 */
function folk(): THREE.MeshToonMaterial { const m = toon(); m.defines = { ...m.defines, SKINNED_FILL: '' }; return m; }

function glowing(): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glow;
    s.uniforms.uCharge = charge;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow, uCharge;')
      .replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * (uGlow + uCharge) + vec3(0.35, 0.24, 0.1) * uCharge;\n#include <opaque_fragment>');
  };
  return m;
}

function line(): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWide = outlineWidth;
    swaying(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWide;')
      .replace('#include <begin_vertex>', `${SWAY}\n${WHERE}\ntransformed += normalize(normal) * uWide;`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight = outgoingLight * 0.2 + vec3(0.012, 0.006, 0.014);\n#include <opaque_fragment>');
  };
  return m;
}

/** 玻璃：see 為 true 時看得穿（走得進去的房子），否則映出天色，入夜透出燈光。 */
export const pane = { night: { value: 0 }, sky: air.sky };
function glass(see: boolean): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: see, opacity: 0.2, depthWrite: !see });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = pane.night; s.uniforms.uSky = pane.sky; s.uniforms.uTime = air.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${WHERE}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight, uTime; uniform vec3 uSky; varying vec3 vAt;')
      .replace('#include <opaque_fragment>', see
        ? 'diffuseColor.a = 0.1 + 0.1 * smoothstep(0.4, 0.6, fract((vAt.x + vAt.z) * 0.7 + vAt.y * 0.9));\noutgoingLight = mix(uSky, vec3(1.0, 0.72, 0.36), uNight * 0.6);\n#include <opaque_fragment>'
        : `float id = fract(sin(dot(floor(vAt.xz * 0.6 + vAt.y * 0.31), vec2(12.9, 78.2))) * 43758.5); if (vColor.b < 0.004) id = vColor.r;
           float lit = uNight * step(0.28, id) * (0.93 + 0.07 * sin(uTime * 3.0 + id * 40.0));
           float shine = smoothstep(0.42, 0.5, fract((vAt.x + vAt.z) * 0.8 + vAt.y * 0.8)) * 0.35;
           outgoingLight = mix(uSky * (0.3 + shine), vec3(1.0, 0.66, 0.3) * 1.15, lit);
           #include <opaque_fragment>`);
  };
  return m;
}

const shared = { clear: glass(true), shade: glass(false), toon: toon(), folk: folk(), glow: glowing(), line: line() };

/** 把載入的模型換成共同畫風。faces 提供臉部貼圖，hair 為髮色，own 則使用獨立材質以便閃白。 */
export function dress(root: THREE.Object3D, opts: { folk?: boolean; faces?: Record<string, THREE.Texture>; hair?: string; own?: boolean; see?: boolean; outline?: boolean } = {}): THREE.MeshToonMaterial | undefined {
  const mine = opts.own ? toon() : undefined;
  const found: THREE.Mesh[] = [];
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) found.push(o as THREE.Mesh); });
  for (const mesh of found) {
    const tag = (mesh.material as THREE.Material).name; mesh.userData.tag = tag;
    mesh.frustumCulled = false;
    if (tag === 'eyes' || tag === 'mouth') {
      mesh.material = toon(opts.faces?.[tag]);
      mesh.renderOrder = 2;
      continue;
    }
    if (tag === 'glass') { mesh.material = opts.see ? shared.clear : shared.shade; continue; }
    mesh.material = tag === 'glow' ? shared.glow : mine ?? shared.toon;
    if (tag === 'hair') {
      const m = toon();
      m.color.set(opts.hair ?? '#6a4436');
      mesh.material = m;
    }
    mesh.castShadow = tag !== 'glow';
    mesh.receiveShadow = tag !== 'glow';
    if (tag === 'glow' || opts.outline === false) continue;
    let ink = shared.line;
    if (tag === 'hair') {
      ink = line();
      ink.color.set(opts.hair ?? '#6a4436');
    }
    const skinned = mesh as THREE.SkinnedMesh;
    const shell = skinned.isSkinnedMesh
      ? new THREE.SkinnedMesh(mesh.geometry, ink)
      : new THREE.Mesh(mesh.geometry, ink);
    if (skinned.isSkinnedMesh) (shell as unknown as THREE.SkinnedMesh).bind(skinned.skeleton, skinned.bindMatrix);
    shell.frustumCulled = false;
    mesh.add(shell);
  }
  if (opts.folk) root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshToonMaterial | undefined; if (m?.type === 'MeshToonMaterial' && m.userData.flash) { if (m === shared.toon) (o as THREE.Mesh).material = shared.folk; else m.defines = { ...m.defines, SKINNED_FILL: '' }; } });
  return mine;
}

/** 由程式產生的場景物件：上色並加描邊。 */
export function solid(geo: THREE.BufferGeometry, color: string, outline = true): THREE.Mesh {
  paint(geo, color);
  const mesh = new THREE.Mesh(geo, shared.toon);
  mesh.castShadow = mesh.receiveShadow = true;
  if (outline) mesh.add(new THREE.Mesh(geo, shared.line));
  return mesh;
}

export function paint(geo: THREE.BufferGeometry, color: string): void {
  const c = new THREE.Color(color), n = geo.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

const HASH = 'float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }';
/** 鋪面的花樣直接在著色器裡算，再大的城也不佔模型面數。 */
/** 平滑的雜訊，草地與泥土用，不會出現方格。 */
const SOFT = 'float soft(vec2 p) { vec2 c = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(c), hh(c + vec2(1.0, 0.0)), f.x), mix(hh(c + vec2(0.0, 1.0)), hh(c + vec2(1.0, 1.0)), f.x), f.y); }';
const PAVE: Record<string, string> = {
  cobble: `{ vec2 g = vAt.xz; float row = floor(g.y / 0.27); float w = 0.31 + 0.13 * hh(vec2(row, 3.0)); float off = hh(vec2(row, 7.0)) * 4.0; float col = floor((g.x + off) / w); vec2 f = vec2(fract((g.x + off) / w) * w, fract(g.y / 0.27) * 0.27);
    float id = hh(vec2(col, row)); vec2 e = min(f, vec2(w, 0.27) - f); float gap = smoothstep(0.01, 0.026, min(e.x, e.y) - 0.008 * hh(vec2(row, col)));
    float far = smoothstep(9.0, 30.0, distance(vAt, cameraPosition)); vec3 stone = mix(mix(vec3(0.37, 0.29, 0.20), vec3(0.235, 0.205, 0.225), step(0.62, id)), vec3(0.31, 0.255, 0.21), step(0.84, id)) * (0.9 + 0.2 * hh(vec2(row, col + 9.0)));
    diffuseColor.rgb = mix(mix(vec3(0.15, 0.11, 0.09), stone, gap), vec3(0.30, 0.238, 0.178), far); }`,
  flag: `{ vec2 g = vAt.xz; vec2 c = floor(g / 1.1); vec2 f = fract(g / 1.1); float id = hh(c); if (id > 0.6) { f = fract(f * 2.0); c += floor(fract(g / 1.1) * 2.0) * 0.37; } vec2 e = min(f, 1.0 - f); float gap = smoothstep(0.012, 0.035, min(e.x, e.y));
    float far = smoothstep(12.0, 38.0, distance(vAt, cameraPosition)); vec3 stone = mix(vec3(0.38, 0.31, 0.22), vec3(0.285, 0.25, 0.23), hh(c + 2.0)); diffuseColor.rgb = mix(mix(vec3(0.19, 0.14, 0.11), stone, gap), vec3(0.33, 0.275, 0.21), far); }`,
  dirt: '{ float n = sin(vAt.x * 1.7 + sin(vAt.z * 1.1) * 2.0) * sin(vAt.z * 1.9 + sin(vAt.x * 0.7) * 2.0); diffuseColor.rgb = mix(vec3(0.33, 0.23, 0.14), vec3(0.40, 0.29, 0.185), 0.5 + 0.5 * n) * (0.93 + 0.08 * soft(vAt.xz * 5.0) + 0.06 * soft(vAt.xz * 21.0)); }',
  grass: '{ float n = sin(vAt.x * 0.9 + sin(vAt.z * 0.7) * 2.0) * sin(vAt.z * 1.1 + sin(vAt.x * 0.5) * 2.0); diffuseColor.rgb = mix(vec3(0.20, 0.25, 0.09), vec3(0.33, 0.31, 0.12), 0.5 + 0.5 * n) * (0.9 + 0.2 * soft(vAt.xz * 2.3)) * (0.93 + 0.14 * soft(vec2(vAt.x * 26.0 + 3.0 * soft(vAt.xz * 1.3), vAt.z * 7.0)) * (1.0 - smoothstep(4.0, 18.0, distance(vAt, cameraPosition)))); }',
};
/** 各區的路面，順序同 STYLES。每種在遠處淡成平均色，避免閃爍。 */
export const STYLES = ['gate', 'craft', 'river', 'lamp', 'wheat', 'root', 'tower'] as const;
const FAR = 'float far = smoothstep(8.0, 28.0, distance(vAt, cameraPosition));', R = 'diffuseColor.rgb';
/** 隨機散布的圓：回傳離最近圓心的距離與編號。 */
const DOTS = 'vec2 dots(vec2 g) { vec2 c = floor(g), f = fract(g); float d = 9.0, id = 0.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 o = vec2(float(i), float(j)), p = o + 0.5 + 0.36 * (vec2(hh(c + o), hh(c + o + 31.0)) - 0.5) * 2.0 - f; float q = dot(p, p); if (q < d) { d = q; id = hh(c + o + 7.0); } } return vec2(sqrt(d), id); }';
const ROADS = [
  PAVE.cobble!,
  // 煤渣板：又大又黑，縫裡有鐵鏽
  `{ vec2 g = vAt.xz; float row = floor(g.y / 0.62); float w = 0.7 + 0.35 * hh(vec2(row, 5.0)); float o = hh(vec2(row, 2.0)) * 3.0; vec2 c = vec2(floor((g.x + o) / w), row), f = vec2(fract((g.x + o) / w) * w, fract(g.y / 0.62) * 0.62); vec2 e = min(f, vec2(w, 0.62) - f); float gap = smoothstep(0.012, 0.03, min(e.x, e.y)); ${FAR}
    vec3 s = mix(vec3(0.155, 0.135, 0.14), vec3(0.215, 0.175, 0.16), hh(c)) * (0.92 + 0.16 * hh(floor(g * 9.0))); ${R} = mix(mix(vec3(0.27, 0.125, 0.06), s, gap), vec3(0.185, 0.15, 0.145), far); }`,
  // 木棧道：一條條橫板，有釘子
  `{ vec2 g = vAt.xz; float row = floor(g.y / 0.235), y = fract(g.y / 0.235) * 0.235, o = hh(vec2(row, 4.0)) * 2.6, c = floor((g.x + o) / 2.6), x = fract((g.x + o) / 2.6) * 2.6; float gap = smoothstep(0.006, 0.018, min(min(y, 0.235 - y), min(x, 2.6 - x))); ${FAR}
    vec3 s = mix(vec3(0.33, 0.235, 0.155), vec3(0.27, 0.235, 0.205), hh(vec2(c, row))) * (0.93 + 0.1 * sin(g.x * 2.0 + row * 9.0) * sin(y * 90.0)); float nail = step(length(vec2(min(x, 2.6 - x) - 0.07, y - 0.117)), 0.013); s = mix(s, vec3(0.1), nail); ${R} = mix(mix(vec3(0.075, 0.06, 0.055), s, gap), vec3(0.265, 0.2, 0.15), far); }`,
  // 白石六角磚
  `{ vec2 g = vAt.xz / 0.44, s1 = vec2(1.0, 1.7320508), a = mod(g, s1) - s1 * 0.5, b = mod(g + s1 * 0.5, s1) - s1 * 0.5, h = dot(a, a) < dot(b, b) ? a : b, c = g - h; vec2 q = abs(h); float e = 0.5 - max(q.x, dot(q, vec2(0.5, 0.8660254))); float gap = smoothstep(0.02, 0.055, e), id = hh(floor(c * 7.0 + 0.5)); ${FAR}
    vec3 s = mix(vec3(0.53, 0.47, 0.375), vec3(0.45, 0.415, 0.36), id); s = mix(s, vec3(0.30, 0.40, 0.44), step(0.93, id)); ${R} = mix(mix(vec3(0.30, 0.25, 0.195), s, gap), vec3(0.475, 0.425, 0.345), far); }`,
  // 踩實的土路，嵌著零星圓石與車轍
  `{ vec2 d = dots(vAt.xz / 0.62); ${FAR} float n = sin(vAt.x * 1.7 + sin(vAt.z * 1.1) * 2.0) * sin(vAt.z * 1.9 + sin(vAt.x * 0.7) * 2.0); vec3 s = mix(vec3(0.40, 0.285, 0.16), vec3(0.47, 0.35, 0.205), 0.5 + 0.5 * n) * (0.95 + 0.1 * hh(floor(vAt.xz * 8.0)));
    float r = 0.16 + 0.2 * fract(d.y * 7.0), on = step(0.45, d.y) * (1.0 - smoothstep(r - 0.05, r, d.x)); s *= 1.0 - 0.3 * step(0.45, d.y) * (1.0 - smoothstep(r, r + 0.07, d.x)) * (1.0 - on); ${R} = mix(mix(s, mix(vec3(0.42, 0.36, 0.29), vec3(0.34, 0.31, 0.29), fract(d.y * 13.0)), on), vec3(0.43, 0.32, 0.19), far); }`,
  // 圓木切片鋪在苔蘚裡，看得到年輪
  `{ vec2 d = dots(vAt.xz / 0.58); ${FAR} float r = 0.36 + 0.1 * fract(d.y * 5.0), on = 1.0 - smoothstep(r - 0.03, r, d.x), bark = smoothstep(r - 0.09, r - 0.055, d.x), ring = 0.5 + 0.5 * sin(d.x * (55.0 + 20.0 * d.y)); vec3 wood = mix(mix(vec3(0.40, 0.275, 0.16), vec3(0.32, 0.245, 0.17), fract(d.y * 9.0)), vec3(0.24, 0.155, 0.09), ring * 0.45);
    vec3 moss = mix(vec3(0.155, 0.19, 0.07), vec3(0.22, 0.24, 0.085), hh(floor(vAt.xz * 11.0))); ${R} = mix(mix(moss, mix(wood, vec3(0.145, 0.095, 0.07), bark), on), vec3(0.265, 0.215, 0.115), far); }`,
  // 紅磚，三塊一組橫直交錯
  `{ vec2 g = vAt.xz / 0.48, c = floor(g), f = fract(g); if (mod(c.x + c.y, 2.0) > 0.5) f = f.yx; float k = floor(f.y * 3.0), y = fract(f.y * 3.0); float gap = smoothstep(0.03, 0.09, min(min(f.x, 1.0 - f.x) * 1.0, min(y, 1.0 - y) * 0.4)); ${FAR}
    vec3 s = mix(vec3(0.37, 0.165, 0.105), vec3(0.30, 0.17, 0.135), hh(c + k * 3.1)); s = mix(s, vec3(0.42, 0.27, 0.165), step(0.9, hh(c * 1.7 + k))); ${R} = mix(mix(vec3(0.23, 0.185, 0.15), s, gap), vec3(0.325, 0.18, 0.13), far); }`,
];
/** 整座城的地面：一張圖記錄離路緣多遠、是不是廣場、是草還是土；另一張記錄屬於哪一區。交界處自然不規則。 */
export function earth(map: THREE.Texture, kind: THREE.Texture, size: THREE.Vector4): THREE.MeshToonMaterial {
  const into = (code: string, v: string) => code.replaceAll(R, v);
  const m = toon(undefined, `if (abs(vAt.x - (103.5 + 7.0 * (1.0 - cos((vAt.z - 22.0) / 34.0)))) < 3.55 || (vAt.x < 13.0 && vAt.z > 4.4 && vAt.z < 23.9)) discard;
    vec2 at = (vAt.xz - uSize.xy) / uSize.zw; vec4 where = texture2D(uMap, at); float rag = (hh(floor(vAt.xz * 3.1)) - 0.5) * 0.5 + 0.16 * sin(vAt.x * 2.3 + vAt.z * 1.1);
    float road = 1.0 - smoothstep(-0.05, 0.1, (where.r - 0.5) * 8.0 + rag * 0.55 - 0.05), worn = 1.0 - smoothstep(0.0, 1.5, (where.r - 0.5) * 8.0 + rag), plaza = smoothstep(0.4, 0.6, where.g);
    vec3 cA = vec3(0.3), cB = vec3(0.3), cC = vec3(0.3), cD = vec3(0.3);
    if (road > 0.001 && plaza < 0.999) { float k = floor(texture2D(uKind, at + (vec2(hh(floor(vAt.xz * 2.1)), hh(floor(vAt.zx * 2.1) + 5.0)) - 0.5) * 0.012).r * 255.0 / 30.0 + 0.5);
      ${ROADS.map((c, i) => `${i ? 'else ' : ''}if (k < ${i}.5) ${into(c, 'cA')}`).join('\n      ')} }
    if (plaza > 0.001) ${into(PAVE.flag!, 'cB')}
    if (road < 0.999 && plaza < 0.999) { ${into(PAVE.dirt!, 'cC')} ${into(PAVE.grass!, 'cD')} }
    vec3 open = mix(cD, cC, clamp(smoothstep(0.35, 0.65, where.b + rag * 0.4) + worn * 0.75, 0.0, 1.0));
    diffuseColor.rgb = mix(mix(open, cA, road), cB, plaza);`);
  const inner = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { inner.call(m, s, r); s.uniforms.uMap = { value: map }; s.uniforms.uKind = { value: kind }; s.uniforms.uSize = { value: size }; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uMap, uKind; uniform vec4 uSize;\n${HASH}\n${SOFT}\n${DOTS}`); };
  m.defines = { ...m.defines, PUDDLE: '', LOW: '0.0' }; m.customProgramCacheKey = () => 'earth';
  return m;
}
/** 遠處的地形格子很粗，三段光影會在崖壁上切出一塊塊硬邊的灰斑；越遠就越接近連續的明暗。 */
const FADE = `uniform sampler2D gradientMap;
vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) { float q = dot(normal, lightDirection) * 0.5 + 0.5, hard = textureLod(gradientMap, vec2(q, 0.0), 0.0).r, ramp = 0.41 + 0.26 * saturate((q - 0.125) * 4.0) + 0.22 * saturate((q - 0.375) * 4.0) + 0.11 * saturate((q - 0.625) * 4.0); return vec3(mix(hard, ramp, smoothstep(35.0, 110.0, distance(vAt, cameraPosition)))); }`;
/** 野外的地面：顏色存在頂點上，這裡加上細節；陡的地方露出石化的木紋。 */
export function ground(inside = ''): THREE.MeshToonMaterial {
  const m = toon(undefined, `${inside ? '' : 'for (int i = 0; i < 8; i++) if (distance(vAt.xz, uHole[i].xy) < uHole[i].z) discard;'}
  { vec3 fn = normalize(cross(dFdx(vAt), dFdy(vAt))); float steep = 1.0 - smoothstep(0.58, 0.8, abs(fn.y)), d = distance(vAt, cameraPosition), close = 1.0 - smoothstep(20.0, 90.0, d);
    float turf = (0.9 + 0.2 * soft(vAt.xz * 2.3)) * (0.94 + 0.12 * soft(vec2(vAt.x * 23.0 + 3.0 * soft(vAt.xz), vAt.z * 6.0)) * (1.0 - smoothstep(4.0, 22.0, d)));
    float wob = 1.6 * soft(vAt.xz * 0.12) + 0.5 * soft(vAt.xz * 0.9), ring = fract(vAt.y * 0.62 + wob), fine = fract(vAt.y * 3.1 + wob * 5.0 + 0.4 * soft(vAt.xz * 2.0));
    float grain = 0.82 + 0.22 * smoothstep(0.08, 0.3, ring) - 0.1 * close * (1.0 - smoothstep(0.06, 0.2, fine)) + 0.1 * soft(vec2(vAt.x + vAt.z, vAt.y * 4.0) * 1.3);
    diffuseColor.rgb *= mix(turf, grain, steep);
    float fire = distance(vAt, vec3(uFire.x, uFire.z, uFire.y)); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.5, 0.18) * uFire.w * (0.92 + 0.08 * sin(uTime * 11.0 + sin(uTime * 7.3) * 2.0)) * (smoothstep(9.0, 1.0, fire) * 0.8 + smoothstep(3.6, 0.5, fire) * 0.7);
    if (vAt.x > 1200.0) for (int i = 0; i < 5; i++) { float q = distance(vAt.xz, uOld[i].xz), r = uOld[i].w * 62.0; totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.42) * uOld[i].w * (smoothstep(r, 0.0, q) * 0.55 + smoothstep(14.0, 1.0, q) * 0.8) + vec3(1.0, 0.6, 0.2) * smoothstep(3.0, 0.0, abs(q - r)) * (1.0 - step(0.97, uOld[i].w)) * 0.8; }
    if (uVein > 0.01) {
      // 根潮：地底的琥珀脈，從髓道一圈一圈往外亮
      float tower = distance(vAt.xz, vec2(130.0, -462.0)), w = VEIN(vAt.xz), a = abs(fract(w) - 0.5) / max(0.03, length(vec2(VEIN(vAt.xz + vec2(0.6, 0.0)) - w, VEIN(vAt.xz + vec2(0.0, 0.6)) - w)) / 0.6), b = abs(fract((soft(vAt.zx * 0.09 + 30.0) + soft(vAt.xz * 0.3) * 0.16) * 3.0) - 0.5);
      float px = 0.004 + d * 0.00022, thin = 1.0 - smoothstep(0.015 + d * 0.0015, 0.085 + d * 0.005, a), twig = (1.0 - smoothstep(0.006, 0.02 + px, b)) * 0.5 * (1.0 - smoothstep(30.0, 110.0, d));
      float beat = 0.3 + 0.7 * smoothstep(0.55, 1.0, sin(tower * 0.05 - uTime * 0.9)), ring = uWave.y * (1.0 - smoothstep(0.0, 26.0, abs(tower - uWave.x)));
      totalEmissiveRadiance += vec3(1.0, 0.56, 0.16) * (thin + twig) * uVein * (beat * 0.75 + ring * 3.2) + vec3(0.9, 0.5, 0.18) * ring * 0.09;
    } }${inside}`);
  const inner = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { inner.call(m, s, r); s.uniforms.uVein = air.vein; s.uniforms.uFire = air.fire; s.uniforms.uOld = air.old; s.uniforms.uWave = air.wave; s.uniforms.uTime = air.time; s.uniforms.uHole = cave.hole; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float hollow; varying float vHollow;').replace('#include <begin_vertex>', 'vHollow = hollow;\n#include <begin_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <gradientmap_pars_fragment>', FADE).replace('#include <common>', `#include <common>\nvarying float vHollow; uniform float uVein, uTime; uniform vec4 uFire; uniform vec4 uOld[5]; uniform vec4 uHole[8]; uniform vec2 uWave;\n${HASH}\n${SOFT}\n#define VEIN(p) ((soft((p) * 0.05) * 1.3 + soft((p) * 0.19) * 0.28) * 2.6 + (p).x * 0.006)`); };
  m.defines = { ...m.defines, PUDDLE: '', LOW: 'vHollow' }; m.customProgramCacheKey = () => 'wild';
  return m;
}
/** 山裡的洞：地形在這幾個圓裡讓位給洞自己的網格；眼睛適應黑暗的程度；洞裡的光現在多亮。 */
export const cave = { hole: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -1, 0)) }, adapt: { value: 0 }, pulse: { value: 1 } };
/** 洞裡的東西不吃太陽，只吃預先算好的天光（day）與附近的微光（lit）。 */
function buried(m: THREE.MeshToonMaterial, key: string, kind: string): THREE.MeshToonMaterial {
  const base = { value: new THREE.Vector3(...({ lone: [0.25, 0.28, 0.34], throat: [0.28, 0.25, 0.23], tooth: [0.12, 0.085, 0.075] }[kind] ?? [0.25, 0.26, 0.3]) as [number, number, number]) };
  const inner = m.onBeforeCompile; m.defines = { ...m.defines, GROTTO: '' }; m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s, r) => {
    inner.call(m, s, r); s.uniforms.uAdapt = cave.adapt; s.uniforms.uPulse = cave.pulse; s.uniforms.uBase = base;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 day; attribute vec3 lit; varying vec2 vDay; varying vec3 vLit;').replace('#include <begin_vertex>', 'vDay = day; vLit = lit;\n#include <begin_vertex>');
    if (!s.vertexShader.includes('vDay = day')) s.vertexShader = s.vertexShader.replace('vec3 transformed = position;', 'vDay = day; vLit = lit;\nvec3 transformed = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAdapt, uPulse; uniform vec3 uBase; varying vec2 vDay; varying vec3 vLit;')
      .replace('#include <opaque_fragment>', `{ float sky = pow(vDay.x, mix(4.2, 2.0, uAdapt)); vec3 n9 = inverseTransformDirection(normalize(normal), viewMatrix); float fill = 0.62 + 0.38 * n9.y;
        vec3 dim = outgoingLight * sky + diffuseColor.rgb * (uBase * fill * mix(0.08, 1.0, uAdapt) + uSky * 0.8 * vDay.x * (1.0 - sky) * fill + vLit * uPulse); outgoingLight = mix(dim, outgoingLight, vDay.y); }
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * max(vDay.y, vDay.x * vDay.x));\n#endif');
  };
  return m;
}
/** 洞壁自己的花樣，一種洞一種。 */
const WALL: Record<string, string> = {
  // 濕的石頭：水痕往下流，深處的頂上有一點一點的冷光
  lone: `{ float in9 = 1.0 - vDay.y; vec3 fn = normalize(cross(dFdx(vAt), dFdy(vAt))); float wet = soft(vec2((vAt.x + vAt.z) * 1.6, vAt.y * 0.22)); diffuseColor.rgb *= mix(1.0, 0.72 + 0.5 * smoothstep(0.25, 0.75, wet), in9);
    vec2 g = vec2(vAt.x + vAt.y * 0.3, vAt.z - vAt.y * 0.4) * 2.6; float id = hh(floor(g)); vec2 o = fract(g) - 0.5 - 0.3 * (vec2(hh(floor(g) + 3.0), hh(floor(g) + 9.0)) - 0.5); float speck = (1.0 - smoothstep(0.03, 0.075, length(o))) * step(0.8, id) * smoothstep(-0.2, -0.6, fn.y) * smoothstep(0.0, -4.0, vAt.y);
    totalEmissiveRadiance += vec3(0.0); glint += vec3(0.45, 0.95, 1.0) * speck * in9 * (0.55 + 0.45 * sin(uTime * (0.6 + id) + id * 40.0)); }`,
  // 風磨出來的層：一道一道，亮的那幾層有細沙的反光
  throat: `{ float in9 = 1.0 - vDay.y, lay = vAt.y * 2.1 + 1.1 * soft(vAt.xz * 0.16) * 3.0; float line = smoothstep(0.0, 0.16, abs(fract(lay) - 0.5)), fine = 0.5 + 0.5 * sin(lay * 21.0); diffuseColor.rgb *= mix(1.0, (0.62 + 0.38 * line) * (0.94 + 0.08 * fine), in9); }`,
  // 樹脂順著直溝往下淌，光一口氣一口氣往上走
  tooth: `{ float in9 = 1.0 - vDay.y, ang = atan(vAt.z - 261.0, vAt.x - 251.0) * 7.0; float run = soft(vec2(ang * 1.5, vAt.y * 0.11)) * 0.7 + soft(vec2(ang * 4.1, vAt.y * 0.3 + 9.0)) * 0.3; vec3 fn = normalize(cross(dFdx(vAt), dFdy(vAt))); float wall = smoothstep(0.8, 0.4, abs(fn.y));
    float resin = smoothstep(0.66, 0.74, run) * wall * in9, core = smoothstep(0.72, 0.84, run) * wall * in9; float beat = 0.35 + 0.65 * smoothstep(0.2, 1.0, sin(vAt.y * 0.32 - uTime * 1.1)); diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.8 + 0.3 * soft(vec2(ang * 9.0, vAt.y * 0.6)), in9 * wall), vec3(0.62, 0.3, 0.07), resin); glint += vec3(1.0, 0.55, 0.14) * (resin * 0.16 + core * 0.55 * beat) * uPulse; }`,
};
/** 洞壁：洞外那一圈和野外的地面完全一樣，越往裡越是洞自己的石頭。 */
export function grotto(kind: string): THREE.MeshToonMaterial {
  const m = ground(WALL[kind]!), inner = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { inner.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { vec3 glint = vec3(0.0);'); };
  const b = buried(m, `grotto-${kind}`, kind), last = b.onBeforeCompile;
  b.onBeforeCompile = (s, r) => { last.call(b, s, r); s.fragmentShader = s.fragmentShader.replace('outgoingLight = mix(dim, outgoingLight, vDay.y);', 'outgoingLight = mix(dim, outgoingLight, vDay.y) + glint;'); };
  return b;
}
/** 洞裡的擺設。 */
export const furnishing = (kind: string): THREE.MeshToonMaterial => { const m = buried(toon(), 'furnishing', kind); m.side = THREE.DoubleSide; return m; };
/** 運河水面：映出天色，帶著緩慢的波紋。 */
export function water(): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color: '#4f8f90' });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: air.time, uSky: air.sky, uLamp: air.lamps, uWarm: air.warm, uWet: air.wet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWet; uniform vec3 uSky, uWarm; uniform vec4 uLamp[4]; varying vec3 vAt;')
      .replace('#include <opaque_fragment>', `vec3 eye = normalize(vAt - cameraPosition); float w = sin(vAt.z * 2.1 + uTime * 0.8 + sin(vAt.x * 1.7 + uTime * 0.5)) * 0.5 + sin(vAt.x * 3.7 - uTime * 0.6 + vAt.z * 0.8) * 0.5;
        float gr = pow(1.0 - clamp(-eye.y, 0.0, 1.0), 2.0); vec3 deep = vec3(0.06, 0.19, 0.19) * (0.35 + dot(uSky, vec3(0.4))); outgoingLight = mix(deep, uSky * 0.92, 0.2 + 0.6 * gr);
        outgoingLight += uSky * smoothstep(0.72, 0.86, w) * 0.28; vec3 back = reflect(eye, normalize(vec3(w * 0.05, 1.0, w * 0.07)));
        for (int i = 0; i < 4; i++) { vec3 d = uLamp[i].xyz - vAt; float far = length(d); d /= far; float side = length(normalize(back.xz + 1e-4) - normalize(d.xz + 1e-4)); outgoingLight += uWarm * uLamp[i].w * exp(-side * side * 50.0) * smoothstep(0.6, 0.0, abs(back.y - d.y)) / (1.0 + far * 0.1); }
        #include <opaque_fragment>`);
  };
  return m;
}
/** 給大量複製的模型使用：材質與描邊。 */
export const many = { toon: shared.toon, glow: shared.glow, glass: shared.shade, clear: shared.clear, line: shared.line };
