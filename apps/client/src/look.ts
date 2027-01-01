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

export function setMood(rimColor: string, glowPower: number): void {
  rim.value.set(rimColor);
  glow.value = glowPower;
}

/** 描邊寬度跟著鏡頭距離調整，遠近看起來一樣粗。 */
export function setOutline(distance: number, scale = 1): void {
  outlineWidth.value = distance * 0.0016 * scale;
}

export function toon(map?: THREE.Texture): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, ...(map ? { map, transparent: true } : {}) });
  // 受擊時閃白，每個材質各自控制
  const flash = { value: 0 };
  m.userData.flash = flash;
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = rim;
    s.uniforms.uFlash = flash;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uFlash;')
      .replace('#include <opaque_fragment>', `
        float edge = 1.0 - saturate(dot(normalize(normal), normalize(vViewPosition)));
        float up = saturate((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).y * normal.y * 0.6 + 0.45);
        outgoingLight += uRim * diffuseColor.rgb * smoothstep(0.58, 0.74, edge) * up * 0.55;
        outgoingLight += (vec3(0.5, 0.2, 0.05) + outgoingLight * 0.9) * uFlash;
        #include <opaque_fragment>`);
  };
  return m;
}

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
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWide;')
      .replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * uWide;');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight = outgoingLight * 0.2 + vec3(0.012, 0.006, 0.014);\n#include <opaque_fragment>');
  };
  return m;
}

const shared = { toon: toon(), glow: glowing(), line: line() };

/** 把載入的模型換成共同畫風。faces 提供臉部貼圖，hair 為髮色，own 則使用獨立材質以便閃白。 */
export function dress(root: THREE.Object3D, opts: { faces?: Record<string, THREE.Texture>; hair?: string; own?: boolean } = {}): THREE.MeshToonMaterial | undefined {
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
    mesh.material = tag === 'glow' ? shared.glow : mine ?? shared.toon;
    if (tag === 'hair') {
      const m = toon();
      m.color.set(opts.hair ?? '#6a4436');
      mesh.material = m;
    }
    mesh.castShadow = tag !== 'glow';
    mesh.receiveShadow = tag !== 'glow';
    if (tag === 'glow') continue;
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
