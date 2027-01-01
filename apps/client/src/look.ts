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
    Object.assign(s.uniforms, { uWet: air.wet, uRoomA: air.roomA, uRoomB: air.roomB, uTurn: air.turn, uDim: air.dim, uSky: air.sky, uLamp: air.lamps, uWarm: air.warm });
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `${SWAY}\n${WHERE}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uTurn; uniform vec3 uRim, uRoomA, uRoomB, uSky, uWarm; uniform float uFlash, uWet, uDim; uniform vec4 uLamp[4]; varying vec3 vAt;')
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
          float pool = flatness * smoothstep(0.25, 0.75, 0.5 + 0.28 * sin(vAt.x * 1.9 + sin(vAt.z * 1.3) * 1.7) + 0.28 * sin(vAt.z * 2.3 + sin(vAt.x * 0.9) * 2.0));
          float grazing = pow(1.0 - saturate(-eye.y), 3.0);
          outgoingLight *= 1.0 - 0.34 * soak * (0.45 + 0.55 * flatness);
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
    const tag = (mesh.material as THREE.Material).name;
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
const PAVE: Record<string, string> = {
  cobble: `{ vec2 g = vAt.xz; float row = floor(g.y / 0.27); float w = 0.31 + 0.13 * hh(vec2(row, 3.0)); float off = hh(vec2(row, 7.0)) * 4.0; float col = floor((g.x + off) / w); vec2 f = vec2(fract((g.x + off) / w) * w, fract(g.y / 0.27) * 0.27);
    float id = hh(vec2(col, row)); vec2 e = min(f, vec2(w, 0.27) - f); float gap = smoothstep(0.01, 0.026, min(e.x, e.y) - 0.008 * hh(vec2(row, col)));
    float far = smoothstep(9.0, 30.0, distance(vAt, cameraPosition)); vec3 stone = mix(mix(vec3(0.37, 0.29, 0.20), vec3(0.235, 0.205, 0.225), step(0.62, id)), vec3(0.31, 0.255, 0.21), step(0.84, id)) * (0.9 + 0.2 * hh(vec2(row, col + 9.0)));
    diffuseColor.rgb = mix(mix(vec3(0.15, 0.11, 0.09), stone, gap), vec3(0.30, 0.238, 0.178), far); }`,
  flag: `{ vec2 g = vAt.xz; vec2 c = floor(g / 1.1); vec2 f = fract(g / 1.1); float id = hh(c); if (id > 0.6) { f = fract(f * 2.0); c += floor(fract(g / 1.1) * 2.0) * 0.37; } vec2 e = min(f, 1.0 - f); float gap = smoothstep(0.012, 0.035, min(e.x, e.y));
    float far = smoothstep(12.0, 38.0, distance(vAt, cameraPosition)); vec3 stone = mix(vec3(0.38, 0.31, 0.22), vec3(0.285, 0.25, 0.23), hh(c + 2.0)); diffuseColor.rgb = mix(mix(vec3(0.19, 0.14, 0.11), stone, gap), vec3(0.33, 0.275, 0.21), far); }`,
  dirt: '{ float n = sin(vAt.x * 1.7 + sin(vAt.z * 1.1) * 2.0) * sin(vAt.z * 1.9 + sin(vAt.x * 0.7) * 2.0); diffuseColor.rgb = mix(vec3(0.33, 0.23, 0.14), vec3(0.40, 0.29, 0.185), 0.5 + 0.5 * n) * (0.94 + 0.12 * hh(floor(vAt.xz * 7.0))); }',
  grass: '{ float n = sin(vAt.x * 0.9 + sin(vAt.z * 0.7) * 2.0) * sin(vAt.z * 1.1 + sin(vAt.x * 0.5) * 2.0); diffuseColor.rgb = mix(vec3(0.20, 0.25, 0.09), vec3(0.33, 0.31, 0.12), 0.5 + 0.5 * n) * (0.9 + 0.2 * hh(floor(vAt.xz * 5.0))); }',
};
/** 整座城的地面：一張圖記錄離路緣多遠、是不是石板地、是草還是土，交界處自然不規則。 */
export function earth(map: THREE.Texture, size: THREE.Vector4): THREE.MeshToonMaterial {
  const q = PAVE as Record<'cobble' | 'flag' | 'dirt' | 'grass', string>, out = (k: keyof typeof q, v: string) => `vec3 ${v}; ${q[k].replaceAll('diffuseColor.rgb', v)}`;
  const m = toon(undefined, `if (abs(vAt.x - (103.5 + 7.0 * (1.0 - cos((vAt.z - 22.0) / 34.0)))) < 3.55 || (vAt.x < 13.0 && vAt.z > -6.1 && vAt.z < 23.9)) discard;
    vec4 where = texture2D(uMap, (vAt.xz - uSize.xy) / uSize.zw); float rag = (hh(floor(vAt.xz * 3.1)) - 0.5) * 0.5 + 0.16 * sin(vAt.x * 2.3 + vAt.z * 1.1);
    float road = 1.0 - smoothstep(-0.05, 0.1, (where.r - 0.5) * 8.0 + rag * 0.55 - 0.05), worn = 1.0 - smoothstep(0.0, 1.5, (where.r - 0.5) * 8.0 + rag);
    ${out('cobble', 'cA')} ${out('flag', 'cB')} ${out('dirt', 'cC')} ${out('grass', 'cD')}
    cA *= mix(vec3(1.0), vec3(1.16, 1.0, 0.86), where.a); vec3 open = mix(cD, cC, clamp(smoothstep(0.35, 0.65, where.b + rag * 0.4) + worn * 0.75, 0.0, 1.0));
    diffuseColor.rgb = mix(mix(open, cA, road), cB, smoothstep(0.4, 0.6, where.g));`);
  const inner = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { inner.call(m, s, r); s.uniforms.uMap = { value: map }; s.uniforms.uSize = { value: size }; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uMap; uniform vec4 uSize;\n${HASH}`); };
  m.customProgramCacheKey = () => 'earth';
  return m;
}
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
