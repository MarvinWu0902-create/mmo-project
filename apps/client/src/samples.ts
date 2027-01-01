import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Face, Sway } from './actor.ts';
import { boost, dress } from './look.ts';
import { Sound } from './sound.ts';
import { hours, Stage } from './stage.ts';

interface Person { id: string; name: string; job: string; hair: string; color: string; eyes: number }
interface Cast { people: Person[]; hair: string[]; eyes: string[] }
type Id = 'tavern' | 'sword' | 'wolf' | 'person';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const base = `${import.meta.env.BASE_URL}assets/`;
const loader = new GLTFLoader();
const sound = new Sound();
const canvas = $<HTMLCanvasElement>('stage');
const stage = new Stage(canvas);
const orbit = new OrbitControls(stage.camera, canvas);
orbit.enableDamping = true;
orbit.enablePan = false;
orbit.maxPolarAngle = 1.62;

const views: Record<Id, { tab: string; name: string; text: string; at: [number, number, number]; look: number; radius: number; near: number; far: number; line: number }> = {
  tavern: { tab: '酒館', name: '酒館「餘燈」', text: '根前城廣場東側的老酒館，蓋在一條橫過地面的巨根旁。大凝那九天，全城只剩這裡的燈沒有熄。', at: [9.5, 5.6, 20], look: 4.1, radius: 10, near: 7, far: 42, line: 0.8 },
  sword: { tab: '單手劍', name: '灰芯單手劍', text: '登環者拿到的第一把劍。中央的琥珀線會先亮，起手式才算成立。', at: [0.4, 0.85, 2.6], look: 0.68, radius: 0.9, near: 0.3, far: 4.5, line: 0.6 },
  wolf: { tab: '鬃尾狼', name: '鬃尾狼', text: '琥珀草原的群居獵手。鬃毛豎起、前身壓低，就是撲擊的預告。', at: [2.9, 1.35, 3.3], look: 0.68, radius: 1.3, near: 1.2, far: 8, line: 0.8 },
  person: { tab: '居民', name: '', text: '', at: [0.95, 1.35, 3.5], look: 0.92, radius: 1.3, near: 0.55, far: 7, line: 0.75 },
};

const state = { id: 'tavern' as Id, hour: 2, lod: 0, clip: { wolf: '待機', person: '待機' } as Record<string, string>, who: 0, hair: -1, mood: 1, music: '關' as '關' | '探索' | '戰鬥' };
let cast: Cast;
let root: THREE.Group | undefined;
let mixer: THREE.AnimationMixer | undefined;
let clips: THREE.AnimationClip[] = [];
let current: THREE.AnimationAction | undefined;
let face: Face | undefined;
let sway: Sway | undefined;
let strike = -1;
let job = 0;
let talkTimer = 0;
const motionOK = !matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- 展示台：一片看得到年輪的木頭 ----
function plinth(r: number): THREE.Group {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c69a68';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = i % 5 === 0 ? '#8d5f43' : '#a97b53';
    g.lineWidth = i % 5 === 0 ? 4 : 2;
    g.beginPath();
    for (let k = 0; k <= 90; k++) {
      const a = (k / 90) * Math.PI * 2;
      const q = (6 + i * 9.9) * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.018 * Math.sin(a * 7 + i * 0.4));
      g.lineTo(256 + Math.cos(a) * q, 256 + Math.sin(a) * q);
    }
    g.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const top = new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map }));
  top.receiveShadow = true;
  const side = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, r * 0.13, 64, 1, true).translate(0, -r * 0.065, 0), new THREE.MeshLambertMaterial({ color: '#6d463a' }));
  const group = new THREE.Group();
  group.add(top, side);
  return group;
}
const bases = { sword: plinth(0.42), wolf: plinth(1.25), person: plinth(0.72) };
for (const b of Object.values(bases)) stage.scene.add(b);

// 空氣中的琥珀微塵
const motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#ffcf7a', size: 3, sizeAttenuation: false, transparent: true, opacity: 0.75, depthWrite: false }));
{
  const p = new Float32Array(70 * 3).map((_, i) => ((Math.sin(i * 91.7) * 43758.5) % 1) * 2 * (i % 3 === 1 ? 0.5 : 1));
  motes.geometry.setAttribute('position', new THREE.BufferAttribute(p, 3));
}
stage.scene.add(motes);

// 劍光
const trail = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.84, 48, 1, 0, 2.25), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } },
  vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec2 p; uniform float k; void main(){ float r = length(p); float a = atan(p.y, p.x) / 2.25; float e = smoothstep(0.5, 0.84, r); gl_FragColor = vec4(1.0, 0.72, 0.28, 1.0) * k * e * e * (1.0 - a) * 0.85; }',
}));
trail.visible = false;
stage.scene.add(trail);

async function texture(name: string): Promise<THREE.Texture> {
  const t = await new THREE.TextureLoader().loadAsync(`${base}${name}.png`);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  return t;
}

function release(o?: THREE.Object3D): void {
  o?.traverse((m) => { if ((m as THREE.Mesh).isMesh) (m as THREE.Mesh).geometry.dispose(); });
}

async function show(reframe: boolean): Promise<void> {
  const mine = ++job;
  const { id } = state;
  $('wait').hidden = false;
  $('wait').textContent = '正在載入模型';
  try {
    const suffix = state.lod ? `-lod${state.lod}` : '';
    let gltf: GLTF, hair: GLTF | undefined, eyes: THREE.Texture | undefined, mouth: THREE.Texture | undefined;
    const who = cast.people[state.who]!;
    if (id === 'person') {
      const h = state.hair < 0 ? cast.hair.indexOf(who.hair) : state.hair;
      [gltf, hair, eyes, mouth] = await Promise.all([loader.loadAsync(`${base}person-${who.id}.glb`), loader.loadAsync(`${base}hair-${h}.glb`), texture(`eyes-${who.eyes}`), texture('mouth')]);
    } else gltf = await loader.loadAsync(`${base}${id}${suffix}.glb`);
    if (mine !== job) return;
    if (root) { stage.scene.remove(root); release(root); }
    root = new THREE.Group();
    root.add(gltf.scene);
    dress(gltf.scene, eyes && mouth ? { faces: { eyes, mouth } } : {});
    face = sway = undefined;
    if (hair && eyes && mouth) {
      const head = gltf.scene.getObjectByName('head')!;
      dress(hair.scene, { hair: who.color });
      const bone = hair.scene.getObjectByName('hair')!;
      head.add(hair.scene);
      face = new Face(eyes, mouth);
      face.mood = state.mood;
      sway = new Sway(bone, head);
    }
    stage.scene.add(root);
    clips = gltf.animations;
    mixer = clips.length ? new THREE.AnimationMixer(gltf.scene) : undefined;
    current = undefined;
    strike = -1;
    boost(0);
    trail.visible = false;
    if (id === 'sword') pose(0);
    for (const [k, b] of Object.entries(bases)) b.visible = k === id;
    stage.lamps.clear();
    if (id === 'tavern') {
      for (const [x, y, z, d] of [[-0.9, 2.6, 3.5, 9], [1.4, 2.6, 3.5, 9], [0, 4.6, 4.4, 8]] as const) {
        const l = new THREE.PointLight('#ffb455', 0, d, 1.6);
        l.position.set(x, y, z);
        stage.lamps.add(l);
      }
    }
    const v = views[id];
    motes.scale.setScalar(v.radius);
    motes.position.y = v.look;
    if (reframe) frame();
    stage.setHour(hours[state.hour]!, v.radius);
    play(state.clip[id]);
    $('wait').hidden = true;
    document.body.dataset.ready = id;
  } catch (e) {
    if (mine !== job) return;
    console.error(e);
    $('wait').textContent = '模型載入失敗，請重新整理再試一次';
  }
}

function frame(): void {
  const v = views[state.id];
  // 直式畫面把鏡頭拉遠，讓模型左右都看得到
  const wide = state.id === 'tavern' || state.id === 'wolf' ? 1.25 : state.id === 'sword' ? 1.3 : 0.62;
  const k = Math.max(1, wide / stage.camera.aspect);
  orbit.target.set(0, v.look, 0);
  stage.camera.position.set(v.at[0], v.at[1] - v.look, v.at[2]).multiplyScalar(k).add(orbit.target);
  orbit.minDistance = v.near;
  orbit.maxDistance = v.far * k;
  orbit.update();
}

function play(name?: string): void {
  const clip = clips.find((c) => c.name === name);
  if (!clip || !mixer) return;
  const once = name === '招呼' || name === '撲擊';
  const next = mixer.clipAction(clip).reset();
  next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
  next.clampWhenFinished = true;
  next.play();
  if (current && current !== next) next.crossFadeFrom(current, 0.22, false);
  current = next;
  if (face) {
    clearTimeout(talkTimer);
    face.talking = name === '說話' || name === '招呼';
    if (name === '招呼') talkTimer = window.setTimeout(() => { if (face) face.talking = false; }, 900);
  }
  mixer.removeEventListener('finished', back);
  if (once) mixer.addEventListener('finished', back);
}

function back(): void {
  state.clip[state.id] = '待機';
  play('待機');
  draw();
}

const REST = 0;
/** 劍的姿勢：a 為繞握把的角度（弧度）。 */
function pose(a: number): void {
  if (!root) return;
  root.position.set(0, state.id === 'sword' ? 0.42 : 0, 0);
  root.rotation.set(0, 0, a);
}

function swing(t: number): void {
  // 0–0.82 秒蓄光，接著揮出，最後收勢
  const ready = THREE.MathUtils.smoothstep(t, 0, 0.35);
  const cut = 1 - (1 - THREE.MathUtils.clamp((t - 0.82) / 0.2, 0, 1)) ** 3;
  const rest = THREE.MathUtils.smoothstep(t, 1.45, 2.0);
  const a = THREE.MathUtils.lerp(0.85 * ready - 2.25 * cut, REST, rest);
  pose(a);
  boost(Math.min(1, t / 0.8) ** 2 * (1 - THREE.MathUtils.smoothstep(t, 1.0, 1.7)));
  trail.visible = cut > 0 && t < 1.5;
  trail.position.set(0, 0.42, 0);
  trail.rotation.z = a + Math.PI / 2;
  trail.scale.setScalar(1);
  trail.material.uniforms.k!.value = Math.min(1, cut * 1.4) * (1 - THREE.MathUtils.smoothstep(t, 1.0, 1.5));
  if (t > 2) { strike = -1; boost(0); trail.visible = false; pose(REST); }
}

// ---- 面板 ----
type Item = { label: string; on?: boolean; go: () => void };
const button = (i: Item): HTMLButtonElement => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = i.label;
  if (i.on !== undefined) b.setAttribute('aria-pressed', String(i.on));
  b.onclick = i.go;
  return b;
};
function row(title: string, items: Item[]): HTMLElement {
  const d = document.createElement('div');
  d.className = 'row';
  const t = document.createElement('b');
  t.textContent = title;
  const box = document.createElement('div');
  box.append(...items.map(button));
  d.append(t, box);
  return d;
}
const hear = (name: string, gain = 1) => () => { sound.play(name, gain).catch((e) => console.error(e)); };

function draw(): void {
  const { id } = state;
  const v = views[id];
  const who = cast.people[state.who]!;
  $('tabs').replaceChildren(...(Object.keys(views) as Id[]).map((k) => {
    const b = button({ label: views[k].tab, go: () => { if (state.id !== k) { state.id = k; state.lod = 0; draw(); void show(true); } } });
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(k === id));
    return b;
  }));
  $('name').textContent = id === 'person' ? `${who.name}，${who.job}` : v.name;
  $('text').textContent = id === 'person'
    ? state.who === 0 ? '「餘燈」第三代老闆，能叫出每位常客的名字。店裡每晚都多擺一副碗筷。' : '同一套角色產生器做出的不同身形、膚色和服裝。'
    : v.text;
  const rows: HTMLElement[] = [];
  const pick = (key: 'wolf' | 'person', names: string[], effect?: Record<string, () => void>) => row('動作', names.map((n) => ({
    label: n, on: state.clip[key] === n, go: () => { state.clip[key] = n; play(n); effect?.[n]?.(); draw(); },
  })));
  if (id === 'sword') {
    rows.push(row('試用', [{ label: '曦斬', go: () => { strike = 0; hear('skill')(); } }, { label: '拔劍聲', go: hear('draw') }, { label: '金屬聲', go: hear('metal', 0.8) }]));
  }
  if (id === 'wolf') rows.push(pick('wolf', ['待機', '警戒', '行走', '撲擊'], { 警戒: hear('growl'), 撲擊: hear('growl', 0.8) }));
  if (id === 'person') {
    rows.push(pick('person', ['待機', '招呼', '說話', '行走'], { 招呼: hear('hello'), 說話: hear('talk') }));
    rows.push(row('表情', cast.eyes.slice(0, 8).map((n, i) => ({ label: n, on: state.mood === i, go: () => { state.mood = i; if (face) face.mood = i; draw(); } }))));
    rows.push(row('居民', cast.people.map((p, i) => ({ label: p.name, on: state.who === i, go: () => { state.who = i; state.hair = -1; draw(); void show(false); } }))));
    const h = state.hair < 0 ? cast.hair.indexOf(who.hair) : state.hair;
    rows.push(row('髮型', cast.hair.map((n, i) => ({ label: n, on: h === i, go: () => { state.hair = i; draw(); void show(false); } }))));
  }
  rows.push(row('時段', hours.map((h, i) => ({ label: h.name, on: state.hour === i, go: () => { state.hour = i; stage.setHour(h, v.radius); document.body.classList.toggle('night', i === 3); draw(); } }))));
  if (id !== 'person') rows.push(row('精細度', ['近看', '中距離', '遠景'].map((n, i) => ({ label: n, on: state.lod === i, go: () => { state.lod = i; draw(); void show(false); } }))));
  rows.push(row('主題曲', (['關', '探索', '戰鬥'] as const).map((n) => ({ label: n, on: state.music === n, go: () => { state.music = n; sound.music(n).catch((e) => console.error(e)); draw(); } }))));
  if (id === 'tavern') {
    rows.push(row('環境聲', [{ label: '敲門', go: hear('wood') }, { label: '風', go: hear('wind', 0.6) }, { label: '溪水', go: hear('brook', 0.6) }]));
    rows.push(row('腳步', ([['草', 'grass'], ['土', 'dirt'], ['石', 'stone'], ['木', 'wood'], ['水', 'water'], ['泥', 'mud']] as const).map(([n, f]) => ({ label: n, go: hear(`step-${f}`) }))));
  }
  // 重畫時保留鍵盤焦點
  const active = document.activeElement?.textContent;
  $('ctl').replaceChildren(...rows);
  if (active) [...document.querySelectorAll<HTMLButtonElement>('aside button')].find((b) => b.textContent === active)?.focus({ preventScroll: true });
}

new ResizeObserver(() => {
  const { clientWidth: w, clientHeight: h } = $('view');
  if (!w || !h) return;
  const old = stage.camera.aspect;
  stage.resize(w, h);
  if (Math.abs(old - w / h) > 0.15) frame();
}).observe($('view'));
canvas.addEventListener('pointerdown', () => { $('hint').hidden = true; }, { once: true });

const timer = new THREE.Timer();
stage.renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.1), t = timer.getElapsed();
  mixer?.update(dt);
  face?.update(t);
  sway?.update(dt);
  if (strike >= 0) swing((strike += dt));
  if (motionOK) motes.rotation.y = t * 0.04;
  orbit.update();
  stage.draw(motionOK ? t : 0, orbit.target, views[state.id].line);
});

fetch(`${base}people.json`).then((r) => r.json()).then((c: Cast) => { cast = c; draw(); void show(true); })
  .catch((e) => { console.error(e); $('wait').textContent = '資料載入失敗，請重新整理再試一次'; });
