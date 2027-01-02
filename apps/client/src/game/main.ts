import { CRAFTS, rank, Arena, CHARGE, EYE, FixedClock, height, mixPose, PARRY, DOWN, soilAt, type GameEvent, type Mode, type Pose, type Wolf } from '@hengmu/core';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { boost } from '../look.ts';
import { Sound } from '../sound.ts';
import { hours, Stage } from '../stage.ts';
import { Beast } from './beast.ts';
import { Controls } from './controls.ts';
import { Fx } from './fx.ts';
import { Hero } from './hero.ts';
import { buildField, buildPost } from './scene.ts';
import { CRAFT_SAY, DEEDS } from '@hengmu/content';
import { TownView, type Duel } from '../town/town.ts';
import { ACTIONS, keyName, load, reset, save, type Action } from './settings.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('stage');
const set = load();
const stage = new Stage(canvas);
const sound = new Sound();
const input = new Controls(canvas, set);
const fx = new Fx(stage.scene);
const clock = new FixedClock(60, 6);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let arena = new Arena('practice', 1);
let mode: Mode = 'practice';
let phase: 'load' | 'menu' | 'play' | 'pause' | 'dead' = 'load';
const meadow = new THREE.Group();
/** 目前在草原測試場，還是餘燈街角。 */
let place: 'field' | 'town' = 'field';
let town: TownView | null = null, arriving = false;
let hero: Hero, field: ReturnType<typeof buildField>, wolfModel: Awaited<ReturnType<GLTFLoader['loadAsync']>>, wolfSmall: typeof wolfModel | null = null;
const beasts = new Map<number, Beast>();
const posts = new Map<number, THREE.Group>();
const fading: { b: Beast; t: number }[] = [];

// 畫面補間用的前後兩步
const prev = new THREE.Vector3(), now = new THREE.Vector3(), eye = new THREE.Vector3(), at = new THREE.Vector3();
let poseA: Pose = arena.player.pose, poseB: Pose = poseA;
let eyeY = EYE;
/** 劍砍進目標時的遲滯。鏡頭不受影響，只有劍和被打中的狼停一下。 */
let bite = 0;
let slow = 0, pace = 1;
// 晃動用彈簧：衝擊加在速度上，鏡頭由零開始移動，不會瞬間跳位
const kick = { x: 0, y: 0, z: 0 }, push = { x: 0, y: 0, z: 0 };
let seen: Pose = poseB;
let lastStep = 0, heart = 0, seed = 1;
let hurtBy: Record<string, number> = {};
let elapsed = 0;
let lesson = 0;
let wolfHint = 0;
let seenFoe: { id: number; t: number } | null = null;

const low = () => set.quality === 'low' || (set.quality === 'auto' && input.touch);
let ratio = 1;
function fit(): void { stage.resize(innerWidth, innerHeight, ratio); lens(); }
/** 設定值是橫向視野；直式畫面要改算，才不會變成望遠鏡。 */
function lens(extra = 0): void {
  const a = innerWidth / innerHeight, h = THREE.MathUtils.degToRad(set.fov + extra);
  const v = 2 * Math.atan(Math.tan(h / 2) / Math.max(a, 1));
  stage.camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(a < 1 ? Math.max(v, h * 0.92) : v), 40, 105);
  stage.camera.near = 0.05; stage.camera.far = 1300;
  stage.camera.updateProjectionMatrix();
}
function quality(): void {
  ratio = Math.min(devicePixelRatio, low() ? 1.25 : 2);
  stage.shadows(low() ? 1024 : 2048);
  fit();
}
addEventListener('resize', fit);

function setHour(i: number): void {
  // 戰鬥場的夜晚比展示時亮一些，狼的輪廓才看得清楚
  const h = i === 3 ? { ...hours[3]!, key: '#c3dbe6', power: 2.3, sky: '#a9bccb', ground: '#6d6480', fill: 2.0, rim: '#ffd9a0' } : hours[i]!;
  stage.setHour(h, 11);
  stage.scene.fog = new THREE.Fog(h.low, 26, 120);
}

// ---- 開始與結束 ----
function clearFight(): void {
  for (const b of beasts.values()) b.dispose();
  beasts.clear();
  for (const f of fading) f.b.dispose();
  fading.length = 0;
  for (const g of posts.values()) stage.scene.remove(g);
  posts.clear();
}
function go(to: 'field' | 'town'): void {
  place = to;
  meadow.visible = to === 'field';
  if (to !== 'town') town?.prowl?.sheath();
  fx.ground = to === 'town' && town ? (x, z, y) => town!.prowl.floor(x, z, y) : height;
  document.body.classList.remove('armed');
  town?.show(to === 'town');
  document.body.classList.toggle('town', to === 'town');
  talk('', ''); $('use').hidden = true; tip(''); $('call').classList.remove('show');
}
function begin(m: Mode): void {
  go('field');
  mode = m;
  arena = new Arena(m, seed++);
  if (input.touch) arena.parryWindow = PARRY + 0.05;
  clearFight();
  for (const p of arena.posts) { const g = buildPost(p); posts.set(p.id, g); stage.scene.add(g); }
  now.set(...arena.player.pos); prev.copy(now);
  poseA = poseB = arena.player.pose;
  eyeY = now.y + EYE;
  input.yaw = 0; input.pitch = -0.16;
  hurtBy = {}; lesson = 0; wolfHint = 0; seenFoe = null; slow = 0; pace = 1; bite = 0; seen = poseB;
  for (const o of [kick, push]) o.x = o.y = o.z = 0;
  setHour(1);
  tip('');
  play();
  sound.play('bell', 0.5).catch(() => {});
  sound.music('探索').catch(() => {});
}

// ---- 餘燈街角 ----
function talk(name: string, text: string): void { $('say').hidden = !text; $('who').textContent = name; $('words').textContent = text; }
let noteAt = 0, reading = false;
function note(text: string): void { tip(text); noteAt = elapsed + 2.2 + text.length * 0.11; }
function page(title: string, text: string[]): void {
  reading = true;
  input.enabled = false; input.clear();
  $('pageTitle').textContent = title;
  $('pageText').replaceChildren(...text.map((q) => el('p', q)));
  $('page').hidden = false;
  const close = (e: Event) => {
    if (e instanceof KeyboardEvent && !['Escape', 'Enter', 'Space', set.keys.use].includes(e.code)) return;
    e.preventDefault(); e.stopPropagation();
    removeEventListener('keydown', close, true); $('page').onclick = null;
    $('page').hidden = true; reading = false; sound.play('page', 0.5).catch(() => {});
    if (phase === 'play') input.enabled = true;
  };
  addEventListener('keydown', close, true); $('page').onclick = close;
}
/** 可以點選的清單：商店、送禮、地圖。回傳關閉用的函式。 */
function sheet(title: string, nodes: HTMLElement[]): () => void {
  reading = true;
  input.enabled = false; input.clear();
  input.unlock();
  $('pageTitle').textContent = title;
  $('pageText').replaceChildren(...nodes);
  $('page').hidden = false;
  const shut = () => { removeEventListener('keydown', key, true); $('page').onclick = null; $('page').hidden = true; reading = false; if (phase === 'play') { input.enabled = true; input.lock(); } };
  const key = (e: KeyboardEvent) => { if (['Escape', 'KeyM', set.keys.use].includes(e.code)) { e.preventDefault(); e.stopPropagation(); shut(); } };
  addEventListener('keydown', key, true);
  $('page').onclick = (e) => { const t = e.target as HTMLElement; if (t.id === 'page' || t.id === 'shut') shut(); };
  return shut;
}
let promptText = '';
async function visit(): Promise<void> {
  if (arriving) return;
  arriving = true;
  try {
    if (!town) {
      panel('根前城', '正在點燈', el('p', '準備中', 'advice'));
      const t = new TownView(stage, sound, input, set, {
        prompt(s) { const q = s && !input.touch ? `${keyName(set.keys.use)}　${s}` : s; if (q !== promptText) { promptText = q; $('use').textContent = q; $('use').hidden = !q; } },
        note, talk, page, status(s) { if ($('tally').textContent !== s) $('tally').textContent = s; },
        lens, found(n, all, name) { const f = $('found'); f.textContent = `第一次：${name}　${n} / ${all}`; f.classList.remove('show'); void f.offsetWidth; f.classList.add('show'); }, call, sheet,
      }, calm);
      t.hero = hero;
      t.duel = duel;
      await t.load(`${import.meta.env.BASE_URL}assets/`, low(), (n, all) => { $('lead').textContent = `正在點燈 ${n} / ${all}`; });
      town = t;
    }
    clearFight();
    if (low()) wolfSmall ??= await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/wolf-lod1.glb`);
    go('town');
    promptText = '';
    sound.music('街角').catch(() => {});
    town.begin();
    play();
    call('根前城　餘燈街角');
    if (!town.done.size) note(input.touch ? '慢慢走就好。靠近東西，會出現可以做的事' : '慢慢走就好。看著東西，會出現可以做的事');
  } catch (e) { console.error(e); panel('載入失敗', '請檢查網路後再試', stack(btn('再試一次', () => void visit(), 'go'), btn('回主選單', menuHome))); } finally { arriving = false; }
}
function menuTown(): void {
  const t = town!, row = (names: [string, () => void][]) => { const d = el('div', '', 'pair'); for (const [n, run] of names) d.append(btn(n, () => { run(); play(); })); return d; };
  const all = Object.entries(DEEDS), left = all.length - t.done.size;
  panel('暫停', t.town.outside ? '初環' : '根前城', stack(btn('繼續', play, 'go'), btn('設定', () => menuSet(menuTown)), btn('回主選單', menuHome)),
    el('h2', '換個時候'), row([['隔天', () => t.nextDay()], ['初流', () => t.setHour(7.4)], ['滿流', () => t.setHour(12.5)], ['緩流', () => t.setHour(17.4)], ['凝', () => t.setHour(21)]]),
    el('h2', '直接出城'), row(['草原門', '根門', '水門', '林門'].map((n, i): [string, () => void] => [n, () => t.toGate(i)])),
    el('h2', '換個天氣'), row([['晴', () => t.setWeather('clear')], ['霧', () => t.setWeather('fog')], ['樹脂雨', () => t.setWeather('rain')], ['強風', () => t.setWeather('wind')]]),
    el('h2', '熟練'), list(CRAFTS.map((c): [string, string] => { const n = t.outing.crafts.sum[c], r = rank(c, n); return [`${CRAFT_SAY[c]!.name}　${'●'.repeat(r)}${'○'.repeat(3 - r)}`, r ? CRAFT_SAY[c]!.gain[r - 1]!.replace('{聚風}', input.touch ? '點「聚風」' : `按 ${keyName(set.keys.draw)}`) : CRAFT_SAY[c]!.how]; }), 'craft'),
    el('h2', `親手做過 ${t.done.size} / ${all.length}`), el('p', t.done.size ? all.filter(([q]) => t.done.has(q)).map(([, d]) => d.name).join('、') : '還沒有碰過任何東西', 'list'), el('p', left ? `還有 ${left} 件沒試過` : '全部試過了', 'list'),
    help());
}
function play(): void {
  phase = 'play';
  input.clear();
  input.enabled = true;
  sound.hush(false);
  $('menu').hidden = true; $('hud').hidden = false;
  $('touch').hidden = !input.touch;
  document.body.classList.toggle('touch', input.touch);
  document.body.classList.toggle('flip', set.left);
  (document.activeElement as HTMLElement | null)?.blur();
  input.lock();
}
/** 最近一次暫停的原因，供測試查看。 */
let why = '';
function pause(by: unknown = ''): void {
  if (phase !== 'play') return;
  why = typeof by === 'string' ? by : 'button';
  phase = 'pause';
  input.enabled = false; input.clear();
  input.unlock();
  if (place === 'town') menuTown(); else menuPause();
}
input.onLost = () => { if (phase === 'play' && !reading) pause('mouse'); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause('hidden'); sound.hush(true); } else sound.hush(false); });
addEventListener('keydown', (e) => { if (e.code === 'Escape' && phase === 'play' && !reading) pause('key'); });
$('stop').onclick = pause;
$('mapBtn').onclick = () => { if (phase === 'play' && place === 'town' && !reading) town?.openMap(); };
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && phase === 'play' && place === 'town' && !reading) { e.preventDefault(); town?.openMap(); } });
$('use').onclick = () => { if (phase === 'play' && place === 'town') town?.use(); };

// ---- 選單 ----
const el = <K extends keyof HTMLElementTagNameMap>(t: K, text = '', cls = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(t); e.textContent = text; e.className = cls; return e; };
const btn = (text: string, go: () => void, cls = '') => { const b = el('button', text, cls); b.type = 'button'; b.onclick = go; return b; };
function panel(title: string, lead: string, ...body: HTMLElement[]): void {
  $('title').textContent = title; $('lead').textContent = lead;
  $('body').replaceChildren(...body);
  $('menu').hidden = false; $('touch').hidden = true;
  $('menu').classList.toggle('over', phase !== 'menu');
  $('panel').scrollTop = 0;
}
function list(rows: [string, string][], cls = ''): HTMLElement { const d = el('dl', '', cls); for (const [a, b] of rows) d.append(el('dt', a), el('dd', b)); return d; }
function stack(...b: HTMLElement[]): HTMLElement { const d = el('div', '', 'stack'); d.append(...b); return d; }

function help(): HTMLElement {
  const k = (a: Action) => keyName(set.keys[a]);
  if (place === 'town' && phase !== 'menu') return list(input.touch ? [['移動', '左側搖桿，推到底快跑'], ['轉向', '在右側畫面滑動'], ['互動', '看著東西，點出現的按鈕']] : [['移動', `${k('forward')} ${k('left')} ${k('back')} ${k('right')}，${k('sprint')} 快跑`], ['互動', `${k('use')} 或滑鼠左鍵`], ['地圖', 'M'], ['其他', `${k('jump')} 跳，${k('crouch')} 蹲，Esc 暫停`]]);
  return list(input.touch
    ? [['移動', '左側搖桿，推到底衝刺'], ['轉向', '在右側畫面滑動'], ['揮砍', '點一下，或朝四個方向滑'], ['格擋', '按住；命中瞬間按下就是彈反'], ['連擊', '連中三下，第三下加重'], ['閃避', '閃過攻擊後，下一擊加重'], ['劍技', '按住到發亮再放開']]
    : [['移動', `${k('forward')} ${k('left')} ${k('back')} ${k('right')}，${k('sprint')} 衝刺`], ['揮砍', '左鍵，方向跟著滑鼠移動'], ['格擋', `按住${k('block')}；命中瞬間按下就是彈反`], ['閃避', `${k('dodge')}；閃過攻擊後，下一擊加重`], ['連擊', '連中三下，第三下加重'], ['劍技', `按住 ${k('dawn')} 或 ${k('gale')} 到發亮再放開`], ['其他', `${k('jump')} 跳，${k('crouch')} 蹲，Esc 暫停`]]);
}
function menuHome(): void {
  phase = 'menu';
  input.enabled = false;
  $('hud').hidden = true;
  sound.music('關').catch(() => {});
  clearFight(); go('field'); setHour(2);
  panel('恆木', '初環試玩', stack(btn('走進根前城', () => void visit(), 'go'), btn('對戰鬃尾狼', () => begin('hunt')), btn('先去練習場', () => begin('practice')), btn('設定', () => menuSet(menuHome))), help());
}
function menuPause(): void {
  panel('暫停', mode === 'hunt' ? `第 ${Math.max(1, arena.wave)} 波` : '練習場', stack(btn('繼續', play, 'go'), btn('設定', () => menuSet(menuPause)), btn('重新開始', () => begin(mode)), btn('回主選單', menuHome)), help());
}
function menuDead(): void {
  phase = 'dead';
  input.enabled = false; input.clear();
  input.unlock();
  const s = arena.score, most = Object.entries(hurtBy).sort((a, b) => b[1] - a[1])[0];
  const n = most?.[1] ?? 0;
  const advice = most?.[0] === 'leap' ? `撲擊命中你 ${n} 次。狼壓低身體時地面會出現路線，變紅代表方向已鎖定，這時往側邊閃。`
    : `咬擊命中你 ${n} 次。狼張嘴後仰就是預告，牠往前咬的瞬間再按格擋。`;
  const m = Math.floor(arena.time / 60), sec = Math.floor(arena.time % 60);
  panel('歸根', `倒在第 ${arena.wave} 波`, list([['擊倒', `${s.kills} 隻`], ['彈反', `${s.parries} 次`], ['閃過攻擊', `${s.evades} 次`], ['被命中', `${s.taken} 次`], ['撐了', `${m} 分 ${String(sec).padStart(2, '0')} 秒`]], 'stats'), el('p', advice, 'advice'), stack(btn('再來一次', () => begin('hunt'), 'go'), btn('去練習場', () => begin('practice')), btn('回主選單', menuHome)));
}
function menuSet(back: () => void): void {
  const slide = (name: string, k: 'fov' | 'shake' | 'look' | 'volume', lo: number, hi: number, step: number, unit: string, done: () => void) => {
    const l = el('label', name), o = el('output', `${set[k]}${unit}`), i = el('input');
    i.type = 'range'; i.min = String(lo); i.max = String(hi); i.step = String(step); i.value = String(set[k]); i.id = `set-${k}`;
    i.oninput = () => { set[k] = Number(i.value); o.textContent = `${i.value}${unit}`; done(); save(set); };
    l.append(o, i);
    return l;
  };
  const choice = (names: [string, boolean, () => void][]) => { const d = el('div', '', 'pair'); for (const [n, on, go] of names) { const b = btn(n, () => { go(); save(set); menuSet(back); }); b.setAttribute('aria-pressed', String(on)); d.append(b); } return d; };
  const keys = el('div', '', 'keys');
  for (const a of Object.keys(ACTIONS) as Action[]) {
    const b = btn('', () => {
      b.classList.add('wait'); b.lastElementChild!.textContent = '按一個鍵';
      const off = () => { removeEventListener('keydown', key, true); removeEventListener('mousedown', mouse, true); };
      const take = (code: string) => {
        off();
        // 左鍵固定為揮砍；重複的按鍵互相交換
        if (code !== 'Escape' && code !== 'Mouse0') {
          const other = (Object.keys(ACTIONS) as Action[]).find((q) => q !== a && set.keys[q] === code);
          if (other) set.keys[other] = set.keys[a];
          set.keys[a] = code;
          save(set);
        }
        menuSet(back);
      };
      const key = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); take(e.code); };
      const mouse = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); take(`Mouse${e.button}`); };
      addEventListener('keydown', key, true); addEventListener('mousedown', mouse, true);
    });
    b.append(el('span', ACTIONS[a]), el('b', keyName(set.keys[a])));
    keys.append(b);
  }
  const top = $('panel').scrollTop;
  const parts: HTMLElement[] = [
    slide('視野', 'fov', 70, 110, 1, '°', () => lens()), slide('畫面晃動', 'shake', 0, 100, 5, '%', () => {}), slide('轉向靈敏度', 'look', 20, 300, 5, '%', () => {}), slide('音量', 'volume', 0, 100, 5, '%', () => { sound.volume = set.volume / 100; }),
    el('h2', '畫質'), choice([['自動', set.quality === 'auto', () => { set.quality = 'auto'; quality(); }], ['高', set.quality === 'high', () => { set.quality = 'high'; quality(); }], ['省電', set.quality === 'low', () => { set.quality = 'low'; quality(); }]]),
  ];
  if (input.touch) parts.push(el('h2', '慣用手'), choice([['右手', !set.left, () => { set.left = false; }], ['左手', set.left, () => { set.left = true; }]]));
  else parts.push(el('h2', '按鍵'), keys);
  panel('設定', '會自動儲存在這台裝置', ...parts, el('p'), stack(btn('完成', back, 'go'), btn('全部還原', () => { reset(set); save(set); sound.volume = set.volume / 100; quality(); menuSet(back); })));
  $('panel').scrollTop = top;
}

// ---- 提示文字 ----
function tip(s: string): void { if ($('tip').textContent !== s) $('tip').textContent = s; }
function call(s: string): void { const c = $('call'); c.textContent = s; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); }
const k = (a: Action) => (input.touch ? ACTIONS[a] : keyName(set.keys[a]));
const lessons: { text: () => string; done: (e: GameEvent[]) => boolean }[] = [
  { text: () => (input.touch ? '點「揮砍」，打中眼前的樁' : '走近樁，按左鍵揮砍'), done: (e) => e.some((x) => x.type === 'hit') },
  { text: () => (input.touch ? '在「揮砍」上往下滑，做出下劈' : '滑鼠往下拉的同時按左鍵，做出下劈'), done: (e) => e.some((x) => x.type === 'swing' && x.dir === 'down') },
  { text: () => `${input.touch ? '推搖桿再點' : '移動時按'}「${k('dodge')}」，往那個方向閃避`, done: (e) => e.some((x) => x.type === 'dodge') },
  { text: () => `按住「${k('block')}」格擋`, done: () => arena.player.blocking && arena.player.blockAt > 0.4 },
  { text: () => `按住「${k('dawn')}」，劍身發亮後放開，使出曦斬`, done: (e) => e.some((x) => x.type === 'skill' && x.skill === 'dawn') },
  { text: () => `按住「${k('gale')}」，使出能掃過三個目標的橫嵐`, done: (e) => e.some((x) => x.type === 'skill' && x.skill === 'gale') },
];

// ---- 事件變成聲音、震動與特效 ----
function pan(p?: readonly number[]): number {
  if (!p) return 0;
  const a = Math.atan2(-(p[0]! - now.x), -(p[2]! - now.z)) - input.yaw;
  return -Math.sin(a) * 0.85;
}
const hear = (n: string, g = 1, p?: readonly number[], spread = 0.07) => { sound.play(n, g, pan(p), 1 + (Math.random() * 2 - 1) * spread).catch(() => {}); };
function shake(x: number, y: number, z = 0): void { const s = (set.shake / 100) * (calm ? 0.25 : 1); push.x += x * s * 26; push.y += y * s * 26; push.z += z * s * 26; }
const buzz = (ms: number) => { if (input.touch) navigator.vibrate?.(ms); };

function react(events: GameEvent[]): void {
  const facing = new THREE.Vector3(-Math.sin(input.yaw), 0.1, -Math.cos(input.yaw));
  for (const e of events) switch (e.type) {
    case 'swing': hear(Math.random() < 0.5 ? 'swing-1' : 'swing-2', 0.55); break;
    case 'ready': hear('ready', 0.6, undefined, 0); buzz(12); break;
    case 'skill': hear(e.skill === 'dawn' ? 'skill-1' : 'skill-2', 0.95, undefined, 0.02); break;
    case 'dodge': hear('dodge', 0.6); break;
    case 'land': hear('step-dirt', 0.5); shake(0.02, 0); break;
    case 'hit': {
      const big = e.skill || e.broken || e.heavy || e.counter;
      hear(`hit-${e.stuff}`, big ? 1.1 : 0.85, e.at);
      fx.spark(e.at!, e.stuff!, facing, big ? 1.9 : 1);
      if (big || e.head) fx.ring(e.at!, '#ffe0a0', big ? 0.24 : 0.17, 0.18);
      const stick = e.skill || e.heavy || e.counter ? 0.12 : e.broken || e.head ? 0.085 : 0.06;
      bite = Math.max(bite, stick);
      if (e.skill || e.counter) slow = Math.max(slow, 0.12);
      if (e.heavy) hear('hit-shell', 0.55, e.at);
      if (e.counter) call('反擊');
      shake(big ? 0.02 : 0.006, 0, big ? 0.014 : 0.004);
      buzz(big ? 30 : 14);
      const b = beasts.get(e.id!);
      if (b) { b.flash = 1; b.hold = stick * 1.3; b.knock(e.dir ?? (e.skill === 'gale' ? 'left' : 'down'), input.yaw, big ? 1.7 : 1); seenFoe = { id: e.id!, t: 3 }; if (big || Math.random() < 0.35) hear('wolf-yelp', 0.45, e.at); }
      break;
    }
    case 'parry':
      hear('parry', 1, e.at, 0.02);
      fx.spark(e.at!, 'parry', facing, 1.3);
      fx.ring(e.at!, '#ffe2a0', 0.34, 0.2);
      bite = 0.1; slow = 0.42;
      shake(0.02, 0.01, 0.03); buzz(40);
      call('彈反');
      break;
    case 'block': hear('block', 0.9, e.at); fx.spark(e.at!, 'metal', facing, 0.7); shake(0.03, 0.012); buzz(25); break;
    case 'evade': hear('dodge', 0.5); slow = 0.22; fx.ring([now.x, now.y + 0.1, now.z], '#a8f0dc', 1.3, 0.4, true); break;
    case 'hurt': {
      hear('hurt', 1, e.at);
      $('hurt').style.opacity = '0.9';
      shake(-0.05, pan(e.from) * 0.05, pan(e.from) * -0.09); buzz(70);
      const s = arena.wolves.find((w) => w.id === e.id)?.state;
      const key = s === 'leap' || s === 'land' ? 'leap' : 'bite';
      hurtBy[key] = (hurtBy[key] ?? 0) + 1;
      break;
    }
    case 'dead': hear('fall', 1); slow = 1.2; sound.music('關').catch(() => {}); if (place === 'town') town?.fall(); else setTimeout(() => { if (phase === 'play' && arena.over) menuDead(); }, 1700); break;
    case 'kill': {
      const b = beasts.get(e.id!);
      if (b) { beasts.delete(e.id!); fading.push({ b, t: 0 }); b.flash = 1; }
      hear('wolf-yelp', 0.7, e.at); slow = Math.max(slow, 0.16);
      break;
    }
    case 'warn': hear('wolf-warn', 0.95, e.at); break;
    case 'warn-bite': hear('wolf-bite', 0.85, e.at); break;
    case 'leap': hear('wolf-leap', 0.9, e.at); break;
    case 'feint': hear('growl', 0.35, e.at, 0.15); break;
    case 'wolf-land': hear('step-dirt', 0.5, e.at); break;
    case 'wave':
      call(`第 ${e.wave} 波`); hear('growl', 0.7, undefined, 0.1);
      sound.music('戰鬥').catch(() => {});
      setHour([1, 1, 2, 2, 3, 3, 0][(e.wave! - 1) % 7]!);
      if (e.wave === 1) wolfHint = 1;
      break;
    case 'clear': call('擊退狼群'); hear('bell', 0.45, undefined, 0); sound.music('探索').catch(() => {}); break;
  }
}

/** 野外的戰鬥：規則與特效都和測試場共用，這裡只負責把兩邊接起來。 */
const duel: Duel = {
  read: () => input.read(),
  armed(on) {
    document.body.classList.toggle('armed', on); $('draw').textContent = on ? '收劍' : '拔劍';
    const p = town!.town.player;
    if (on) {
      arena = town!.prowl.arena; mode = 'wild'; input.release('crouch');
      now.set(...p.pos); prev.copy(now); at.copy(now); eyeY = stage.camera.position.y; poseA = poseB = seen = arena.player.pose = DOWN;
      for (const o of [kick, push]) o.x = o.y = o.z = 0;
      bite = lag = 0; hero.phase = 0; lastStep = 0; hear('ready', 0.5, undefined, 0);
    } else { hero.sword.visible = false; glowing = 0; boost(0); zoom = 0; lens(0); hear('swing-2', 0.25, undefined, 0); for (const q of ['arrowL', 'arrowR', 'foe']) $(q).classList.remove('on'); }
  },
  step(e) { prev.copy(now); now.set(...arena.player.pos); poseA = poseB; poseB = arena.player.pose; react(e); },
  hear(e) { now.set(...town!.town.player.pos); react(e); },
  sync,
  view(dt, a) { at.lerpVectors(prev, now, a); view(dt, a); return at; },
  update(dt, a) {
    for (const [id, b] of beasts) { if (b.stale) { b.dispose(); beasts.delete(id); } else b.update(dt, a); }
    fade(dt); fx.update(dt, stage.camera); if (town!.prowl.armed) hud(dt);
  },
  quake(k) { shake(0.05 * k, 0.02 * (Math.random() - 0.5) * k, 0.03 * k); if (k > 0.5) buzz(40); },
  shift() { now.set(...arena.player.pos); prev.copy(now); at.copy(now); eyeY = now.y + EYE; },
};
function sync(wolves: readonly Wolf[] = arena.wolves): void {
  if (place === 'town') { const live = new Set(wolves.map((w) => w.id)); for (const [id, b] of beasts) if (!live.has(id)) b.stale = true; }
  for (const w of wolves) {
    if (!w.alive) continue;
    const b = beasts.get(w.id) ?? new Beast(stage.scene, place === 'town' && low() ? wolfSmall ?? wolfModel : wolfModel, w);
    beasts.set(w.id, b);
    b.snap();
  }
}

// ---- 每一格畫面 ----
const timer = new THREE.Timer();
const fps = { n: 0, t: 0, worst: 0 };
function frame(ms: number): void {
  timer.update(ms);
  advance(Math.min(timer.getDelta(), 0.1));
}
function advance(real: number): void {
  elapsed += real;
  // 慢動作漸入漸出，速度不會突然改變
  slow = Math.max(0, slow - real);
  pace += ((slow > 0 ? 0.45 : 1) - pace) * (1 - Math.exp(-16 * real));
  if (phase !== 'play') pace = 1;
  const t = real * pace;
  tune(real);
  const live = phase === 'play';
  if (noteAt && elapsed > noteAt) { noteAt = 0; if (place === 'town') tip(''); }
  if (place === 'town' && town) {
    town.advance(town.prowl.armed ? t : real, live);
    if (!town.prowl.armed) boost(0);
    stage.draw(elapsed, OUT.copy(stage.camera.position).addScaledVector(stage.camera.getWorldDirection(DIR), 3.2), 0.55);
    return;
  }
  const p = arena.player;
  if (live) {
    clock.advance(t, (dt) => {
      const i = input.read();
      // 觸控玩家不易在揮劍途中補推，直接給一半加成
      const events = arena.step(dt, i);
      input.used();
      prev.copy(now); now.set(...p.pos);
      poseA = poseB; poseB = p.pose;
      sync();
      react(events);
      teach(events);
    });
  }
  const a = live ? clock.alpha : 1;
  at.lerpVectors(prev, now, a);
  const look = phase === 'menu' || phase === 'load';
  const vt = live || look ? t : 0;
  if (look) idle(elapsed);
  else view(vt, a);
  for (const b of beasts.values()) b.update(vt, a);
  fade(vt);
  for (const q of arena.posts) { const g = posts.get(q.id); if (g) g.rotation.z = Math.sin(q.wobble * 16) * q.wobble * 0.09; }
  fx.update(vt, stage.camera);
  field?.update(elapsed, at);
  stage.follow(at.x, at.y, at.z - 2, 11);
  hud(real);
  stage.draw(elapsed, OUT.copy(stage.camera.position).addScaledVector(stage.camera.getWorldDirection(DIR), 2.6), 0.55);
}
/** 倒下的狼碎成琥珀。 */
function fade(vt: number): void {
  for (let i = fading.length - 1; i >= 0; i--) {
    const f = fading[i]!;
    f.t += vt;
    f.b.update(vt, 1);
    if (f.t > 0.34) {
      const c: [number, number, number] = [f.b.root.position.x, f.b.root.position.y, f.b.root.position.z];
      fx.dissolve(f.b.surface(low() ? 110 : 190), c);
      hear('shatter', 0.75, c);
      f.b.dispose();
      fading.splice(i, 1);
    }
  }
}
const OUT = new THREE.Vector3(), DIR = new THREE.Vector3();

/** 自動畫質：連續偏慢就降低解析度，讓操作保持順暢。 */
function tune(dt: number): void {
  if (set.quality === 'high' || phase !== 'play') return;
  fps.n++; fps.t += dt;
  if (fps.t < 1.5) return;
  const f = fps.n / fps.t;
  if (f < 42 && ratio > 0.9) { ratio = Math.max(0.9, ratio * 0.85); fit(); }
  else if (f < 42 && place === 'town' && town?.ease()) { /* 先保住清晰度，再縮短遠景 */ }
  else if (f < 36 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.85); fit(); }
  fps.n = fps.t = 0;
}

function idle(t: number): void {
  const r = calm ? 0.55 : 0.55 + Math.sin(t * 0.07) * 0.22;
  const c = stage.camera;
  c.position.set(Math.sin(r) * 13, 3.1, Math.cos(r) * 13);
  c.lookAt(-4, 2.6, -8);
  at.set(0, 0, 0);
  hero?.root.position.set(0, -50, 0);
  if (hero) hero.root.visible = hero.sword.visible = false;
}

function view(dt: number, a: number): void {
  const p = arena.player, c = stage.camera;
  hero.root.visible = hero.sword.visible = true;
  const dead = p.act === 'dead';
  const wantY = at.y + EYE - p.crouched * 0.5 - (dead ? 1.05 : 0);
  // 上下樓梯時平順移動，跳躍時不延遲
  eyeY += (wantY - eyeY) * (1 - Math.exp(-(p.ground ? (dead ? 3.2 : 15) : 60) * Math.max(dt, 0)));
  const s = (set.shake / 100) * (calm ? 0.25 : 1);
  const speed = Math.hypot(p.vel[0], p.vel[2]), move = p.ground ? Math.min(1, speed / 4.3) : 0;
  const w = hero.phase * Math.PI * 2;
  eye.set(at.x, eyeY + Math.abs(Math.cos(w)) * 0.022 * move * s, at.z);
  const h = Math.min(dt, 1 / 30);
  for (const q of ['x', 'y', 'z'] as const) {
    push[q] += (-kick[q] * 420 - push[q] * 30) * h;
    kick[q] += push[q] * h;
  }
  c.position.copy(eye);
  c.rotation.set(input.pitch + kick.x, input.yaw + kick.y, kick.z + Math.sin(w) * 0.004 * move * s + (dead ? 0.35 * Math.min(1, p.t / 0.7) : 0), 'YXZ');
  const real = mixPose(poseA, poseB, a);
  bite = Math.max(0, bite - dt);
  lag += ((bite > 0 ? 0.9 : 0) - lag) * (1 - Math.exp(-(bite > 0 ? 60 : 24) * dt));
  seen = mixPose(seen, real, lag < 0.01 ? 1 : 1 - lag);
  const pose = seen;
  hero.update(dt, p, at, eye, input.yaw, input.pitch, pose, s);
  const active = p.stance === 'active' || (p.stance === 'recover' && p.t - p.move!.windup - p.move!.active < 0.03);
  const color = p.skill === 'dawn' ? '#ffb03a' : p.skill === 'gale' ? '#5fe0cc' : '#fff0d0';
  fx.sweep(clockNow += dt, active ? hero.blade() : null, color, p.skill ? 1.5 : 0.6);
  const charged = p.charging ? Math.min(1, p.charged / CHARGE) : p.act === 'skill' && p.stance !== 'recover' ? 1 : p.counter > 0 ? 0.75 : 0;
  glowing += (charged - glowing) * (1 - Math.exp(-18 * dt));
  boost(glowing * 1.1);
  const wide = p.act === 'dodge' ? 5 : speed > 5.4 ? 4 : 0;
  if (Math.abs(wide - zoom) > 0.05) { zoom += (wide * s - zoom) * (1 - Math.exp(-9 * dt)); lens(zoom); }
  // 腳步聲跟著身體動作，不另外計時
  const step = Math.floor(hero.phase * 2);
  if (step !== lastStep) {
    lastStep = step;
    if (p.ground && speed > 0.8 && place === 'town') hear(`step-${soilAt(now.x, now.y, now.z)}-1`, 0.2 + speed * 0.045, undefined, 0.12);
    else if (p.ground && speed > 0.8) hear(now.y > 0.1 && height(now.x, now.z) > 0.15 && now.z < -9.6 ? 'step-stone-1' : Math.hypot(now.x, now.z) < 8 ? 'step-dirt-1' : 'step-grass-1', 0.2 + speed * 0.045, undefined, 0.12);
  }
  if (p.hp > 0 && p.hp < 30 && phase === 'play') { heart -= dt; if (heart <= 0) { heart = 0.95; hear('heart', 0.8, undefined, 0); } }
}
let clockNow = 0, glowing = 0, zoom = 0, lag = 0;

function teach(e: GameEvent[]): void {
  if (mode === 'practice') {
    const l = lessons[lesson];
    if (l?.done(e)) { lesson++; hear('ready', 0.4, undefined, 0); }
    const n = lessons[lesson];
    tip(n ? n.text() : '基本動作都會了。按暫停回主選單，就能去對戰鬃尾狼');
    return;
  }
  // 第一波逐步說明，學會後就不再出現
  if (wolfHint === 1 && arena.wolves.some((w) => w.state === 'circle')) tip('狼繞著你走時，看牠的鬃毛');
  if (wolfHint > 0) {
    if (e.some((x) => x.type === 'warn')) tip(`壓低身體：要撲過來了。「${k('block')}」彈反，或往側邊「${k('dodge')}」`);
    if (e.some((x) => x.type === 'warn-bite')) tip(`張嘴後仰：要咬了。咬下的瞬間按「${k('block')}」`);
    if (e.some((x) => x.type === 'parry')) { tip(`狼站不穩了，按住「${k('dawn')}」蓄力，趁現在打`); wolfHint = 2; }
    if (wolfHint === 2 && e.some((x) => x.type === 'kill')) { wolfHint = 0; tip(''); }
    if (e.some((x) => x.type === 'wave' && x.wave! > 2)) { wolfHint = 0; tip(''); }
  }
}

const shown: Record<string, string> = {};
function put(id: string, prop: 'scaleX' | 'scaleY', v: number, child = false): void {
  const s = `${prop}(${Math.round(v * 200) / 200})`;
  if (shown[id] === s) return;
  shown[id] = s;
  (child ? $(id).querySelector('i')! : $(id)).style.transform = s;
}
function hud(dt: number): void {
  if ($('hud').hidden) return;
  const p = arena.player;
  put('hp', 'scaleX', p.hp / 100); put('st', 'scaleX', p.stamina / 100);
  $('me').classList.toggle('low', p.hp < 30);
  $('me').style.opacity = p.hp >= 100 && p.stamina >= 99 ? '0.35' : '1';
  const h = Number($('hurt').style.opacity || 0), floor = p.hp < 30 && p.hp > 0 ? 0.28 : 0;
  if (Math.abs(h - floor) > 0.005) $('hurt').style.opacity = String(floor + (h - floor) * Math.exp(-3 * dt));
  for (const [id, sk] of [['dawnIcon', 'dawn'], ['galeIcon', 'gale']] as const) {
    const max = sk === 'dawn' ? 4 : 6, cd = p.cooldown[sk];
    put(id, 'scaleY', 1 - cd / max, true);
    const ready = p.charging === sk && p.charged >= CHARGE;
    $(id).classList.toggle('ready', ready);
    const label = cd > 0 ? String(Math.ceil(cd)) : input.touch ? '' : keyName(set.keys[sk]);
    const sm = $(id).querySelector('small')!;
    if (sm.textContent !== label) sm.textContent = label;
    const b = document.querySelector<HTMLElement>(`[data-hold="${sk}"]`)!;
    b.classList.toggle('full', ready); b.classList.toggle('cool', cd > 0);
  }
  const s = arena.score, line = mode === 'hunt' ? `第 ${Math.max(1, arena.wave)} 波\n擊倒 ${s.kills}　彈反 ${s.parries}` : `練習場\n命中 ${s.hits}`;
  if (place === 'field' && $('tally').textContent !== line) $('tally').textContent = line;
  // 準星附近的狼，或剛打中的狼
  let foe = null as { name: string; hp: number; max: number; state: string; id: number } | null, best = 0.35;
  for (const w of arena.wolves) {
    if (!w.alive) continue;
    const d = turnTo(w.pos);
    if (Math.abs(d) < best && Math.hypot(w.pos[0] - p.pos[0], w.pos[2] - p.pos[2]) < 9) { best = Math.abs(d); foe = w; }
  }
  if (seenFoe) { seenFoe.t -= dt; if (!foe) foe = arena.wolves.find((w) => w.alive && w.id === seenFoe!.id) ?? null; if (seenFoe.t <= 0) seenFoe = null; }
  const giant = arena.boss?.fighting ? arena.boss : null; if (giant) foe = giant; $('foe').classList.toggle('giant', !!giant);
  $('foe').classList.toggle('on', !!foe);
  if (foe) {
    put('foeHp', 'scaleX', foe.hp / foe.max);
    $('foe').classList.toggle('broken', foe.state === 'broken');
    const n = foe.state === 'broken' ? `${foe.name}　破綻` : foe.name;
    if ($('foeName').textContent !== n) $('foeName').textContent = n;
  }
  // 畫面外的攻擊要指出方向
  let l = false, r = false;
  const edge = Math.atan(Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2)) * stage.camera.aspect) * 0.95;
  for (const w of arena.wolves) if (w.alive && (w.state === 'crouch' || w.state === 'bite' || w.state === 'leap')) { const d = turnTo(w.pos); if (d > edge) l = true; else if (d < -edge) r = true; }
  $('arrowL').classList.toggle('on', l); $('arrowR').classList.toggle('on', r);
}
/** 轉向目標需要的角度，正值在左邊。 */
function turnTo(q: readonly number[]): number {
  const p = arena.player.pos, a = Math.atan2(-(q[0]! - p[0]), -(q[2]! - p[2])) - input.yaw;
  return Math.atan2(Math.sin(a), Math.cos(a));
}

// ---- 載入 ----
async function start(): Promise<void> {
  input.bindTouch($('touch'));
  sound.volume = set.volume / 100;
  quality();
  setHour(2);
  const files = ['tavern-lod1', 'self', 'sword', 'wolf'];
  let done = 0;
  const loader = new GLTFLoader();
  const base = `${import.meta.env.BASE_URL}assets/`;
  const [tavern, self, sword, wolf] = await Promise.all(files.map((f) => loader.loadAsync(`${base}${f}.glb`).then((g) => { $('wait').textContent = `正在載入 ${++done} / ${files.length}`; return g; })));
  wolfModel = wolf!;
  stage.scene.add(meadow);
  field = buildField(meadow as unknown as THREE.Scene, tavern!, low() ? 2200 : 5200);
  hero = new Hero(stage.scene, self!, sword!);
  menuHome();
  document.body.dataset.ready = '1';
  // 第一次點擊後再載入聲音
  addEventListener('pointerdown', () => {
    sound.warm(['swing-1', 'swing-2', 'hit-fur', 'hit-wood', 'hit-shell', 'hit-stone', 'hit-metal', 'parry', 'block', 'hurt', 'ready', 'skill-1', 'skill-2', 'dodge', 'wolf-warn', 'wolf-bite', 'wolf-leap', 'wolf-yelp', 'shatter', 'growl', 'heart', 'bell', 'fall', 'step-grass-1', 'step-dirt-1', 'step-stone-1', 'step-dirt']).catch((e) => console.error(e));
  }, { once: true });
}
stage.renderer.setAnimationLoop(frame);
start().catch((e) => { console.error(e); $('wait').textContent = '載入失敗，請重新整理再試一次'; });

// 自動測試用
if (import.meta.env.DEV || location.hash === '#test') Object.assign(window, { game: { begin, visit, get town() { return town; }, get arena() { return arena; }, beasts, input, menuDead, camera: stage.camera, film(dt: number) { stage.renderer.setAnimationLoop(null); advance(dt); }, info: () => ({ ...stage.renderer.info.render, ratio }), get phase() { return phase; }, get why() { return why; } } });
