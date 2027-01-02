import { CRAFTS, rank, Arena, CHARGE, EYE, FixedClock, height, mixPose, PARRY, DOWN, soilAt, type GameEvent, type Mode, type Pose, type Wolf } from '@hengmu/core';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { boost } from '../look.ts';
import { Sound } from '../sound.ts';
import { hours, Stage } from '../stage.ts';
import { Beast } from './beast.ts';
import { Controls, press, secondFinger, typing } from './controls.ts';
import { Drill } from './drill.ts';
import { Fx } from './fx.ts';
import { Hero } from './hero.ts';
import { Knees } from './knees.ts';
import { Hints, type Weight } from './hints.ts';
import { buildField, buildPost } from './scene.ts';
import { CRAFT_SAY, DRILL } from '@hengmu/content';
import { lastVisit, TownView, type Duel } from '../town/town.ts';
import type { Face } from '../ui/index.ts';
import type { Host } from '../ui/host.ts';
import type { Port } from '../daily/port.ts';
import { ACTIONS, fill, GROUPS, keyName, load, moved, newKeys, oldKeys, reset, save, scheme, told, type Action } from './settings.ts';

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
const knees = new Knees();
/** 同一種聲音不會連著出現兩次。 */
const lastOf: Record<string, number> = {};
const vary = (n: string, k: number): string => { let i = 1 + Math.floor(Math.random() * k); if (i === lastOf[n]) i = (i % k) + 1; lastOf[n] = i; return `${n}-${i}`; };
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
function fit(): void { stage.resize(innerWidth, innerHeight, ratio); lens(); document.documentElement.style.setProperty('--s', input.touch ? '1' : Math.min(1.6, Math.max(1, Math.min(innerWidth / 1600, innerHeight / 900))).toFixed(3)); }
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
  if (to !== 'town') { town?.prowl?.sheath(); face?.flee(); }
  fx.ground = to === 'town' && town ? (x, z, y) => town!.prowl.floor(x, z, y) : height;
  document.body.classList.remove('armed');
  town?.show(to === 'town');
  document.body.classList.toggle('town', to === 'town');
  talk('', ''); $('use').hidden = true; hints.clear(); tip(''); $('call').classList.remove('show');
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
const hints = new Hints();
/** 正在看地圖、手記、商店或信。這時候世界停下來等你。 */
let reading = false;
function note(text: string, weight: Weight = 1, key = ''): void { hints.push(text, weight, key); }
let capAt = -9;
/** 聲音的字幕；太密的時候只留第一個。 */
function caption(text: string): void { if (elapsed - capAt < 1.2) return; capAt = elapsed; const c = $('cap'); c.textContent = `〔${text}〕`; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); }
/** 收起目前的面板。 */
let shutPage: () => void = () => {};
/** 那張大紙（地圖、信、舊商店）開著沒有；電腦上世界不會停下來等你看完。 */
let sheetOn: 'map' | 'page' | null = null, sheetAt: readonly number[] | null = null;
function open(title: string, map: HTMLElement | null, nodes: HTMLElement[]): void {
  face?.deck.closeAll(true); shutPage(); sheetOn = map ? 'map' : 'page'; sheetAt = null; town?.store();
  if (input.touch) { reading = true; input.enabled = false; input.clear(); } else grab(true);
  $('pageTitle').textContent = title; $('pageMap').replaceChildren(...(map ? [map] : [])); $('page').classList.toggle('wide', !!map);
  $('pageText').replaceChildren(...nodes); $('pageText').scrollTop = 0; $('page').hidden = false; face?.deck.tags();
}
/** 每一張紙都一樣關：右上角的「闔上」、Esc、點旁邊，或打開它的那個鍵。回傳關閉用的函式。 */
function paper(title: string, map: HTMLElement | null, nodes: HTMLElement[], keys: string[], anywhere = false): () => void {
  open(title, map, nodes);
  const off = () => { removeEventListener('keydown', key, true); $('page').onclick = null; $('page').hidden = true; reading = false; sheetOn = null; shutPage = () => {}; };
  const shut = () => { if (shutPage !== off) return; off(); sound.play('page', 0.4).catch(() => {}); if (phase === 'play') { if (input.touch) input.enabled = true; else if (!face?.any) grab(false); } face?.deck.tags(); };
  const key = (e: KeyboardEvent) => { if (phase === 'play' && ['Escape', ...keys].includes(e.code)) { e.preventDefault(); e.stopPropagation(); shut(); } };
  addEventListener('keydown', key, true); shutPage = off; shutSheet = shut;
  $('page').onclick = (e) => { const t = e.target as HTMLElement; if (anywhere || t.id === 'page' || t.closest('#shut')) shut(); };
  return shut;
}
let shutSheet: () => void = () => {};
function page(title: string, text: string[]): void { paper(title, null, text.map((q) => el('p', q)), ['Enter', 'Space', set.keys.use], input.touch); }
/** 可以點選的清單：商店、送禮、地圖。第一個節點是地圖時，地圖占滿版面、其餘放旁邊。回傳關閉用的函式。 */
function sheet(title: string, nodes: HTMLElement[]): () => void {
  const map = nodes[0]?.classList.contains('atlas') ? nodes[0] : null; input.unlock();
  if (map && face?.canStamp && town) { const b = btn('在腳下蓋個章', () => { const [x, , z] = town!.town.player.pos; b.textContent = face!.stamp(x, z); setTimeout(() => { b.textContent = '在腳下蓋個章'; }, 1600); map.querySelector('canvas')?.dispatchEvent(new WheelEvent('wheel', { deltaY: 1 })); }); nodes.push(b); }
  const shut = paper(title, map, map ? nodes.slice(1) : nodes, [set.keys.map, set.keys.use]); if (!map && town) sheetAt = [...town.town.player.pos]; return shut;
}

// ---- 電腦上的介面：滑鼠在世界與紙之間怎麼交接 ----
let face: Face | null = null, port: Port | null = null;
/** 紙攤開：放開滑鼠，只留走路的鍵。全部收起：鎖回去。 */
function grab(on: boolean): void {
  if (input.touch) return; if (on) { if (!input.paper) input.clear(); input.paper = true; input.unlock(); } else { input.paper = false; (document.activeElement as HTMLElement | null)?.blur(); if (phase === 'play') input.lock(); }
}
/** 被攻擊：把紙收起來，手空出來。 */
function flee(): void { if (input.touch || (!face?.any && !sheetOn)) return; face?.flee(); if (sheetOn) shutSheet(); note('有東西撲過來了。', 3, 'flee'); }
const host: Host = {
  now() {
    const t = place === 'town' ? town : null, p = arena.player; if (!t) return { place: mode === 'hunt' ? `第 ${Math.max(1, arena.wave)} 波` : '練習場', day: 1, hour: 12, weather: 'clear', yaw: input.yaw, outside: true, armed: true, foes: arena.wolves.length, hp: p.hp / 100, stamina: p.stamina / 100, leaf: town?.purse.coins ?? 0 };
    return { place: street, day: t.town.day, hour: t.town.hour, weather: t.town.weather, yaw: input.yaw, outside: t.town.outside, armed: t.prowl.armed, foes: t.prowl.foes, hp: p.hp / 100, stamina: t.prowl.armed ? p.stamina / 100 : t.town.player.stamina, leaf: t.purse.coins };
  },
  art(id) { const p = arena.player, s = id as keyof typeof p.cooldown; return s in p.cooldown ? { cd: p.cooldown[s], of: s === 'dawn' ? 4 : 6, lit: p.charging === s && p.charged >= CHARGE } : null; },
  crafts: () => (town ? CRAFTS.map((c) => { const r = rank(c, town!.outing.crafts.sum[c]); return { name: CRAFT_SAY[c]!.name, rank: r, say: r ? fill(CRAFT_SAY[c]!.gain[r - 1]!.replace('{聚風}', '按 {draw}'), set, false) : CRAFT_SAY[c]!.how }; }) : []),
  greet: () => (place === 'town' ? town?.nearby.greet ?? null : null), journal: () => town?.outing.journal() ?? [], chart() { face?.chart(); town?.openMap(); }, grab, note: (s, hot) => note(s, hot ? 3 : 0, 'face'), sound: (n, g = 1) => { sound.play(n, g).catch(() => {}); }, prefs: (redraw) => knobs(redraw), text: () => set.text / 100,
  sides: () => (place === 'town' ? town?.crew.sides() ?? [] : []), near: () => (place === 'town' ? town?.beside() ?? null : null), cycle: (d) => town?.cycle(d), rest: () => (place === 'town' && town?.rest()) || false, said(c, text) { const r = place === 'town' ? town?.answer(text) : null; if (r) setTimeout(() => face?.log(c, r.who, r.text), 900); },
};
/** 載入這一套紙。手機用原本的按鈕，不載入。 */
async function dressUp(): Promise<void> {
  if (input.touch || face) return; const { Face: Make } = await import('../ui/index.ts'); face = new Make(host, set); face.deck.sheet = () => sheetOn; face.deck.shutSheet = () => { if (sheetOn) shutSheet(); }; if (port) face.mount(port);
}
/** 接上世界的資料（daily/local.ts，或之後的連線版）。 */
export function mount(p: Port): void { port = p; face?.mount(p); }
input.onWorld = () => { if (face?.any) face.deck.closeAll(); else if (sheetOn) shutSheet(); };
input.onWheel = (d) => host.cycle?.(d);
let gateT = 0, entered = false;
/** 滑鼠沒有交到手上的時候，一定說出來：按一下就好。 */
function gate(dt: number): void {
  const off = phase === 'play' && !input.touch && !input.paper && !input.locked && navigator.userActivation?.hasBeenActive !== false; gateT = off ? gateT + dt : 0; const on = gateT > 0.35;
  if (on !== !$('gate').hidden) { $('gate').hidden = !on; $('gateText').textContent = entered ? '按一下畫面，接著走' : '按一下，推開門'; } if (phase === 'play' && input.locked) entered = true;
}
addEventListener('keydown', (e) => {
  if (e.repeat || typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
  // Esc 一律是「關掉眼前這一張」；沒有東西可以關，才打開暫停與設定
  if (e.code === 'Escape') { if (phase === 'play') { if (face?.hud.quick(e.code)) input.steer = null; else if (face?.any) face.deck.close(); else if (!sheetOn) pause('key'); } else if (back) { e.preventDefault(); back(); } return; }
  if (phase !== 'play' || input.touch || !face) return; if (face.hud.quick(e.code)) { input.steer = null; e.preventDefault(); return; }
  const on = face.any || !!sheetOn, at = document.activeElement?.closest('.paper, #page, #ribbons'); if (on && face.deck.walk(e.code)) { e.preventDefault(); return; } if (on && at && ['Enter', 'Space'].includes(e.code)) return;
  const a = (Object.keys(ACTIONS) as Action[]).find((q) => set.keys[q] === e.code); if (!a) return; if (e.code === 'Tab') e.preventDefault();
  if (a === 'map') { e.preventDefault(); if (place !== 'town') return; if (sheetOn === 'map') shutSheet(); else { face.deck.closeAll(true); host.chart(); } return; }
  if (a === 'free' && sheetOn) { shutSheet(); return; } if (on && !GROUPS[2]![1].includes(a)) return;
  if (a === 'chat' && town && $('say').hidden === false) return;
  if (face.press(a, e.timeStamp)) { e.preventDefault(); if (a === 'chat') input.clear(); if (a === 'emote') input.steer = face.hud.spinning ? (x, y) => face!.hud.steer(x, y) : null; }
});
addEventListener('keyup', (e) => { if (input.steer && e.code === set.keys.emote) { face?.hud.spin(false, e.timeStamp); if (!face?.hud.spinning) input.steer = null; } });
// 轉盤留著的時候，左鍵是選定，不是動手
addEventListener('mousedown', (e) => { if (!face?.hud.spinning) return; e.stopImmediatePropagation(); e.preventDefault(); face.hud.finish(); input.steer = null; }, true);

let promptText = '', street = '', loading: Promise<TownView> | null = null, greeting: { call: string; note: string } | null = null;
/** 把城準備好。電腦在標題的時候就先做，推開門不用等。 */
function raise(): Promise<TownView> {
  return (loading ??= (async () => {
    const t = new TownView(stage, sound, input, set, {
      prompt(s) { const q = input.touch ? s : s && `${keyName(set.keys.use)}｜${s}`; if (q === promptText) return; promptText = q; const u = $('use'); u.hidden = !q; if (input.touch || !q) u.textContent = q; else { const [what, more] = s.split('｜'); u.replaceChildren(el('kbd', keyName(set.keys.use)), el('span', what), ...(more ? [el('b', more)] : [])); } },
      note, unsay: (key) => hints.drop(key), caption, talk, page, status(s) { const [a, b = ''] = s.split('\n'); street = a!.split('　')[0]!; if ($('where').textContent !== a) $('where').textContent = a!; if ($('errand').textContent !== b) $('errand').textContent = b; },
      lens, found(_n, _all, name) { const f = $('found'); f.replaceChildren(el('b', `第一次　${name}`)); f.classList.remove('show'); void f.offsetWidth; f.classList.add('show'); }, call, sheet, open(page, arg) { if (!face || input.touch) return false; face.open(page, arg); return true; },
    }, calm);
    t.hero = hero; t.duel = duel;
    await t.load(`${import.meta.env.BASE_URL}assets/`, low(), (n, all) => { const e = document.getElementById('door'); if (e) e.textContent = `正在點燈　${n}／${all}`; else if (phase === 'menu') $('lead').textContent = `正在點燈 ${n} / ${all}`; });
    // 第一次來的人，標題後面看到的就是等一下站的地方
    if (lastVisit() === null) t.place([-8.4, 0, 14.4], -0.5, 0.07); town = t; mount(t.port); return t;
  })().catch((e: unknown) => { loading = null; throw e; }));
}
async function visit(): Promise<void> {
  if (arriving) return;
  arriving = true;
  try {
    if (!town && !document.getElementById('door')) panel('根前城', '正在點燈', null, el('p', '準備中', 'advice'));
    const t = await raise(); await dressUp();
    clearFight();
    if (low()) wolfSmall ??= await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/wolf-lod1.glb`);
    go('town'); arena = t.prowl.arena; mode = 'wild';
    promptText = '';
    sound.music('街角').catch(() => {});
    const first = lastVisit() === null; greeting = t.begin();
    play(); if (input.touch) greet(first); else firstTime = first;
  } catch (e) { console.error(e); panel('載入失敗', '請檢查網路後再試', null, stack(btn('再試一次', () => void visit(), 'go'), btn('回主選單', menuHome))); } finally { arriving = false; }
}
let firstTime = false;
/** 進門的第一句話。滑鼠還沒交到手上之前先不說，免得說了也沒人在聽。 */
function greet(first: boolean): void {
  if (!greeting) return; const hi = greeting; greeting = null; call(hi.call); note(hi.note, 2); if (input.touch) return;
  if (moved) { told(); save(set); note(`按鍵換過一輪：${keyName(set.keys.jump)}跳，${keyName(set.keys.dodge)} 閃避，${keyName(set.keys.art1)} 和 ${keyName(set.keys.art2)} 是劍技。按 ${keyName(set.keys.prefs)} 可以換回以前的。`, 2); }
  else if (first) note(`${keyName(set.keys.bag)} 行囊，${keyName(set.keys.self)} 裝備，${keyName(set.keys.quests)} 委託。忘了就按 ${keyName(set.keys.prefs)}。`, 2);
}
function menuTown(): void {
  const t = town!;
  panel('暫停', `${t.town.outside ? '初環' : '根前城'}　第 ${t.town.day} 天`, play, stack(btn('繼續', play, 'go'), btn('怎麼操作', () => menuHelp(menuTown)), btn('設定', () => menuSet(menuTown)), btn('其他', menuMore), btn('回主選單', menuHome)),
    ...(input.touch ? [el('h2', '熟練'), list(CRAFTS.map((c): [string, string] => { const n = t.outing.crafts.sum[c], r = rank(c, n); return [`${CRAFT_SAY[c]!.name}　${'●'.repeat(r)}${'○'.repeat(3 - r)}`, r ? CRAFT_SAY[c]!.gain[r - 1]!.replace('{聚風}', '點「聚風」') : CRAFT_SAY[c]!.how]; }), 'craft')] : []));
}
/** 試玩用的捷徑，平常不需要。 */
function menuMore(): void {
  const t = town!, row = (names: [string, () => void][]) => { const d = el('div', '', 'pair'); for (const [n, run] of names) d.append(btn(n, () => { run(); play(); })); return d; };
  panel('其他', '試玩用的捷徑，平常不需要', menuTown, el('h2', '換個時候'), row([['隔天', () => t.nextDay()], ['初流', () => t.setHour(7.4)], ['滿流', () => t.setHour(12.5)], ['緩流', () => t.setHour(17.4)], ['凝', () => t.setHour(21)]]),
    el('h2', '換個天氣'), row([['晴', () => t.setWeather('clear')], ['霧', () => t.setWeather('fog')], ['樹脂雨', () => t.setWeather('rain')], ['強風', () => t.setWeather('wind')]]),
    el('h2', '直接走到城門外'), row(['草原門', '根門', '水門', '林門'].map((n, i): [string, () => void] => [n, () => t.toGate(i)])));
}
function play(): void {
  phase = 'play'; back = null; gateT = 0;
  input.clear(); input.paper = false;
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
  phase = 'pause'; face?.flee(); if (sheetOn) shutPage(); hideGate();
  input.enabled = false; input.clear();
  input.unlock();
  if (place === 'town') { town!.store(); menuTown(); } else menuPause();
}
input.onLost = () => { if (phase === 'play' && !reading) pause('mouse'); };
addEventListener('pagehide', () => { if (place === 'town') town?.store(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (place === 'town') town?.store(); if (!reading) pause('hidden'); sound.hush(true); } else sound.hush(false); });
const hideGate = () => { $('gate').hidden = true; };
press($('stop'), () => { if (!reading) pause(); });
press($('mapBtn'), () => { if (phase === 'play' && place === 'town' && !reading) town?.openMap(); });
press($('use'), () => { if (phase === 'play' && place === 'town' && !reading) town?.use(); });
secondFinger();

// ---- 選單 ----
const el = <K extends keyof HTMLElementTagNameMap>(t: K, text = '', cls = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(t); e.textContent = text; e.className = cls; return e; };
const btn = (text: string, go: () => void, cls = '') => { const b = el('button', text, cls); b.type = 'button'; b.onclick = go; return b; };
/** 現在這一頁按 Esc 會回到哪裡；null 是沒有上一層。 */
let back: (() => void) | null = null;
function panel(title: string, lead: string, up: (() => void) | null, ...body: HTMLElement[]): void {
  back = up; const b = $('back'); b.hidden = !up; b.replaceChildren(up === play ? '闔上' : '回上一頁', ...(input.touch ? [] : [el('kbd', 'Esc')])); b.onclick = () => up?.();
  $('title').textContent = title; $('lead').textContent = lead;
  $('body').replaceChildren(...body);
  $('menu').hidden = false; $('touch').hidden = true; $('menu').classList.toggle('home', !!document.getElementById('door'));
  $('menu').classList.toggle('over', phase !== 'menu');
  $('body').scrollTop = 0;
}
function list(rows: [string, string][], cls = ''): HTMLElement { const d = el('dl', '', cls); for (const [a, b] of rows) d.append(el('dt', a), el('dd', b)); return d; }
function stack(...b: HTMLElement[]): HTMLElement { const d = el('div', '', 'stack'); d.append(...b); return d; }

/** 操作說明。只列現在做得到的事，按鍵照玩家自己的設定。 */
function menuHelp(up: () => void): void {
  const T = input.touch, f = (q: string) => fill(q, set, T), sec = (title: string, rows: [string, string][]) => [el('h2', title), list(rows.map(([a, b]): [string, string] => [a, f(b)]), 'how')], craft = town?.outing.crafts;
  panel('怎麼操作', T ? '左手走，右手看和動手' : '按鍵可以在設定裡改', up,
    ...sec('走走看看', T
      ? [['移動', '左邊的搖桿，推到底快跑'], ['轉向', '在畫面右邊滑動'], ['做事', '走近再看著它，點出現的按鈕'], ['跳、蹲', '點{jump}；{crouch}點一下蹲、再點一下站起來'], ['地圖', '點「地圖」，世界會停下來等你']]
      : [['走動', '{forward} {left} {back} {right}，按住 {sprint} 跑'], ['轉頭', '移動滑鼠。看得到游標的時候，點一下世界就接回來'], ['做事', '走近再看著它，按 {use} 或滑鼠左鍵'], ['跳、蹲', '{jump} 跳，按住 {crouch} 蹲'], ['說話', '{chat} 打字；按住 {emote} 推滑鼠，做個動作']]),
    ...(T ? [] : sec('翻開', [['身上', '{bag} 行囊，{self} 裝備，{arts} 劍技'], ['手邊', '{quests} 委託，{legends} 傳說手記，{map} 地圖'], ['別人', '{folk} 同伴，{trade} 價目'], ['滑鼠', '{free} 放開滑鼠，再按一次收起來'], ['關掉', 'Esc 關掉眼前這一張；都關了再按，就到這裡']])),
    ...sec('城外', [['爬', T ? '搖桿往崖壁推。{jump}往上蹬，{crouch}放手' : '貼著崖壁往前走。{jump} 往上蹬，{crouch} 放手'], ['葉翼', T ? '在空中再點一次{jump}。往下看會俯衝，再點一次收起' : '在空中再按一次 {jump}。往下看會俯衝，再按一次收起'], ...(craft && craft.of('glide') >= 2 ? [['聚風', T ? '滑翔時點「聚風」，往上躍一段' : '滑翔時按 {draw}，往上躍一段'] as [string, string]] : []), ['圓環', '你的體力，站到地上就會回來。空了葉翼還打得開，只是沉得快'], ['傾聽', '蹲著不動一會兒，附近藏著的東西會回應']]),
    ...sec('拔劍', T
      ? [['拔劍', '在城外點{draw}，再點一次收劍'], ['揮砍', '點一下，或朝四個方向滑。連中三下，第三下加重'], ['格擋', '按住；快被打中的那一瞬間才按，就是彈反'], ['閃避', '推著搖桿點。閃過攻擊後，下一擊加重'], ['劍技', '按住{dawn}或{gale}，發亮再放開']]
      : [['拔劍', '在城外按 {draw}，再按一次收劍'], ['揮砍', '滑鼠左鍵，方向跟著滑鼠。連中三下，第三下加重'], ['格擋', '按住 {block}；快被打中的那一瞬間才按，就是彈反'], ['閃避', '{dodge}；閃過攻擊後，下一擊加重'], ['劍技', '按住 {art1} 到 {art4}，發亮再放開'], ['隨身', '{item5} 到 {item8}，吃的和工具，在行囊裡放上去']]));
}
/** 標題：後面就是等一下要走進去的街。按哪裡都是推門。 */
let homeT = 0;
function menuHome(): void {
  phase = 'menu'; homeT = 0;
  input.enabled = false; input.paper = false; hideGate();
  $('hud').hidden = true;
  sound.music('關').catch(() => {}); if (place === 'town') town?.store();
  clearFight(); if (town && !input.touch) { go('town'); if (town.prowl.armed) town.prowl.sheath(); } else { go('field'); setHour(2); } const was = lastVisit(), door = el('p', input.touch ? '' : town ? '按一下，推開門' : '正在點燈'); door.id = 'door';
  panel('恆木', was ? `上次停在${was}` : '抬頭看得到上一環的根。\n沒有人記得上面是什麼樣子。', null, stack(btn(was ? '繼續' : '走進根前城', () => void visit(), 'go'), door, btn('怎麼操作', () => menuHelp(menuHome)), btn('設定', () => menuSet(menuHome)), btn('練習', menuDrill)));
  $('menu').classList.toggle('lit', input.touch || !!town);
  if (!input.touch && !town) void Promise.all([raise(), dressUp()]).then(() => { if (phase === 'menu' && !arriving) { go('town'); door.textContent = '按一下，推開門'; $('menu').classList.add('lit'); } }, (e) => { console.error(e); door.textContent = '燈點不起來。按一下再試一次'; });
}
/** 和世界無關的練習，收在這裡。 */
function menuDrill(): void { panel('練習', '不影響你在世界裡的一切', menuHome, stack(btn('先去練習場', () => begin('practice'), 'go'), btn('對戰鬃尾狼', () => begin('hunt')))); }
$('menu').addEventListener('click', (e) => { if (!input.touch && $('menu').classList.contains('home') && !(e.target as HTMLElement).closest('button')) void visit(); });
function menuPause(): void {
  panel('暫停', mode === 'hunt' ? `第 ${Math.max(1, arena.wave)} 波` : '練習場', play, stack(btn('繼續', play, 'go'), btn('怎麼操作', () => menuHelp(menuPause)), btn('設定', () => menuSet(menuPause)), btn('重新開始', () => begin(mode)), btn('回主選單', menuHome)));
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
  panel('歸根', `倒在第 ${arena.wave} 波`, null, list([['擊倒', `${s.kills} 隻`], ['彈反', `${s.parries} 次`], ['閃過攻擊', `${s.evades} 次`], ['被命中', `${s.taken} 次`], ['撐了', `${m} 分 ${String(sec).padStart(2, '0')} 秒`]], 'stats'), el('p', advice, 'advice'), stack(btn('再來一次', () => begin('hunt'), 'go'), btn('去練習場', () => begin('practice')), btn('回主選單', menuHome)));
}
function menuSet(up: () => void): void {
  const again = () => { const y = $('body').scrollTop; menuSet(up); $('body').scrollTop = y; };
  panel('設定', '會自動儲存在這台裝置', up, ...knobs(again));
}
/** 所有設定。暫停頁和「按鍵與設定」那張紙共用。 */
function knobs(redraw: () => void): HTMLElement[] {
  const again = () => { face?.hud.keys(); face?.deck.tags(); redraw(); };
  const slide = (name: string, k: 'fov' | 'shake' | 'look' | 'volume', lo: number, hi: number, step: number, unit: string, done: () => void) => {
    const l = el('label', name), o = el('output', `${set[k]}${unit}`), i = el('input');
    i.type = 'range'; i.min = String(lo); i.max = String(hi); i.step = String(step); i.value = String(set[k]); i.id = `set-${k}`;
    i.oninput = () => { set[k] = Number(i.value); o.textContent = `${i.value}${unit}`; done(); save(set); };
    l.append(o, i);
    return l;
  };
  const choice = (names: [string, boolean, () => void][]) => { const d = el('div', '', 'pair'); for (const [n, on, go] of names) { const b = btn(n, () => { go(); save(set); again(); }); b.dataset.key = `set-${n}`; b.setAttribute('aria-pressed', String(on)); d.append(b); } return d; };
  const onOff = (k: 'captions' | 'marks', after = () => {}) => choice([['關', !set[k], () => { set[k] = false; after(); }], ['開', set[k], () => { set[k] = true; after(); }]]);
  const one = (a: Action): HTMLElement => {
    const b = btn('', () => {
      b.classList.add('wait'); b.lastElementChild!.textContent = '按一個鍵';
      const off = () => { removeEventListener('keydown', key, true); removeEventListener('mousedown', mouse, true); };
      const take = (code: string) => {
        off();
        // 左鍵固定為揮砍；Ctrl 與 Alt 會碰到瀏覽器自己的功能；重複的按鍵互相交換
        if (!['Escape', 'Mouse0'].includes(code) && !/^(Control|Alt|Meta)/.test(code)) {
          const other = (Object.keys(ACTIONS) as Action[]).find((q) => q !== a && set.keys[q] === code);
          if (other) set.keys[other] = set.keys[a];
          set.keys[a] = code;
          save(set);
        }
        again();
      };
      const key = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); take(e.code); };
      const mouse = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); take(`Mouse${e.button}`); };
      addEventListener('keydown', key, true); addEventListener('mousedown', mouse, true);
    });
    b.dataset.key = `key-${a}`; b.append(el('span', ACTIONS[a]), el('b', keyName(set.keys[a]))); return b;
  };
  const now = scheme(set), keys = input.touch ? [] : [
    el('h2', '按鍵'), choice([['新的排法', now === 'new', () => newKeys(set)], [set.was ? '沿用我以前的' : '沿用以前的', now === 'old' || (now === 'own' && !!set.was), () => oldKeys(set)]]), el('p', '點一下再按新的鍵。Ctrl 和 Alt 會碰到瀏覽器自己的功能，不能用。', 'list'),
    ...GROUPS.flatMap(([n, all]) => { const d = el('div', '', 'keys'); d.append(...all.map(one)); return [el('h3', n), d]; }),
  ];
  const rest = [
    el('h2', '畫面'), slide('視野', 'fov', 70, 110, 1, '°', () => lens()), slide('晃動', 'shake', 0, 100, 5, '%', () => {}), slide('轉頭快慢', 'look', 20, 300, 5, '%', () => {}), slide('音量', 'volume', 0, 100, 5, '%', () => { sound.volume = set.volume / 100; }),
    el('h2', '字的大小'), choice(([['一般', 100], ['大', 120], ['更大', 140]] as const).map(([n, k]): [string, boolean, () => void] => [n, set.text === k, () => { set.text = k; letters(); }])),
    el('h2', '聲音字幕'), onOff('captions'), el('p', '打開後，狼嚎、鐘聲、雷聲這類聲音會寫成字，並說從哪一邊來', 'list'),
    el('h2', '用花紋分辨'), onOff('marks', letters), el('p', '打開後，只靠顏色分的地方會多一層花紋', 'list'),
    el('h2', '畫質'), choice([['自動', set.quality === 'auto', () => { set.quality = 'auto'; quality(); }], ['高', set.quality === 'high', () => { set.quality = 'high'; quality(); }], ['省電', set.quality === 'low', () => { set.quality = 'low'; quality(); }]]),
    ...(input.touch ? [el('h2', '慣用手'), choice([['右手', !set.left, () => { set.left = false; }], ['左手', set.left, () => { set.left = true; }]])] : []),
    stack(btn('全部還原', () => { reset(set); save(set); sound.volume = set.volume / 100; quality(); letters(); again(); })),
  ];
  return [...keys, ...rest];
}

// ---- 提示文字 ----
/** 字級：所有說話、提示與面板的字一起放大。 */
function letters(): void { document.documentElement.style.setProperty('--t', String(set.text / 100)); document.body.classList.toggle('marks', set.marks); }
function tip(s: string): void { if ($('tip').textContent !== s) $('tip').textContent = s; }
function call(s: string): void { const c = $('call'); c.textContent = s; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); }
const k = (a: Action | 'dawn' | 'gale') => fill(`{${a}}`, set, input.touch).replace(/[「」]/g, '');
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
    case 'swing': hear(Math.random() < 0.5 ? 'swing-1' : 'swing-2', arena.player.spent ? 0.4 : 0.55, undefined, arena.player.spent ? 0.02 : 0.07); if (Math.random() < 0.34) hear(vary('effort', 3), 0.3); break;
    case 'ready': hear('ready', 0.6, undefined, 0); buzz(12); break;
    case 'skill': hear(e.skill === 'dawn' ? 'skill-1' : 'skill-2', 0.95, undefined, 0.02); hear(vary('effort', 3), 0.55); break;
    case 'spent': hear('winded', 0.9); break;
    case 'breath': hear('breath', 0.55); break;
    case 'jump': hear('jump', 0.6); break;
    case 'dodge': hear('dodge', 0.6); break;
    case 'land': touchdown(arena.player.fell); break;
    case 'hit': {
      const big = e.skill || e.broken || e.heavy || e.counter;
      hear(e.stuff === 'fur' ? vary('hit-fur', 4) : `hit-${e.stuff}`, e.dull ? 0.45 : big ? 1.1 : 0.85, e.at);
      // 砍在厚樹皮上：手被震回來，聽得出沒砍進去
      if (e.dull) hero.jolt(-0.5, 0.4, 1.3, 1.6, 1.2);
      if (e.lift) { hear('lift', 0.9, e.at); call('挑翻'); fx.ring(e.at!, '#a8f0dc', 0.4, 0.28); }
      fx.spark(e.at!, e.stuff!, facing, e.dull ? 0.5 : big ? 1.9 : 1);
      if (big || e.head) fx.ring(e.at!, '#ffe0a0', big ? 0.24 : 0.17, 0.18);
      const stick = e.skill || e.heavy || e.counter ? 0.12 : e.broken || e.head ? 0.085 : 0.06;
      bite = Math.max(bite, stick);
      if (e.skill || e.counter) slow = Math.max(slow, 0.12);
      if (e.heavy) hear('hit-shell', 0.55, e.at);
      if (e.counter) call('反擊');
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
      hero.jolt(-1.3, 1.6, 1.1, -3.2, 2.4); buzz(40);
      call('彈反');
      break;
    case 'block': hear('block', 0.9, e.at); fx.spark(e.at!, 'metal', facing, 0.7); { const s = pan(e.at); hero.jolt(0.5 - s * 0.9, -1, 2.5, 1.5 + s * 2, 2.2); } buzz(25); break;
    case 'evade': hear('dodge', 0.5); slow = 0.22; fx.ring([now.x, now.y + 0.1, now.z], '#a8f0dc', 1.3, 0.4, true); break;
    case 'hurt': {
      flee();
      hear('hurt', 1, e.at); hear('oof', 0.6);
      $('hurt').style.opacity = '0.9';
      { const s = pan(e.from); hero.jolt(-s * 2.4 || 1, -2, 1.9, -s * 4 || 3, 2.4); } buzz(70);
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
    case 'warn': flee(); hear('wolf-warn', 0.95, e.at); break;
    case 'warn-bite': flee(); hear('wolf-bite', 0.85, e.at); break;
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
const drill = new Drill((k) => town!.outing.taught(`drill-${k}`), (k) => town!.outing.teach(`drill-${k}`));
const duel: Duel = {
  read: () => input.read(),
  armed(on) {
    document.body.classList.toggle('armed', on); $('draw').textContent = on ? '收劍' : '拔劍';
    const p = town!.town.player;
    if (on) {
      arena = town!.prowl.arena; mode = 'wild'; input.release('crouch');
      now.set(...p.pos); prev.copy(now); at.copy(now); eyeY = stage.camera.position.y; poseA = poseB = seen = arena.player.pose = DOWN;
      for (const o of [kick, push]) o.x = o.y = o.z = 0;
      bite = lag = 0; hero.phase = 0; lastStep = 0; hear('sword-out', 0.9, undefined, 0.02);
    } else { hints.hold = ''; hero.sword.visible = false; glowing = 0; boost(0); zoom = 0; lens(0); hear('sword-in', 0.8, undefined, 0.02); for (const q of ['arrowL', 'arrowR', 'foe', 'cue']) $(q).classList.remove('on'); }
  },
  step(e) { prev.copy(now); now.set(...arena.player.pos); poseA = poseB; poseB = arena.player.pose; react(e); const q = drill.step(1 / 60, e, arena.player.blocking, town!.prowl.foes); hints.hold = q ? fill(DRILL[q]![input.touch ? 1 : 0], set, input.touch) : ''; },
  knees, touchdown,
  hear(e) { now.set(...town!.town.player.pos); react(e); },
  sync,
  view(dt, a) { at.lerpVectors(prev, now, a); view(dt, a); return at; },
  update(dt, a) {
    for (const [id, b] of beasts) { if (b.stale) { b.dispose(); beasts.delete(id); } else b.update(dt, a); }
    fade(dt); fx.update(dt, stage.camera); if (!input.touch || town!.prowl.armed || document.body.classList.contains('sore') || Number($('hurt').style.opacity) > 0.01) hud(dt);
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
  if (phase !== 'play' || reading) pace = 1;
  const t = real * pace;
  tune(real);
  const live = phase === 'play' && !reading; gate(real); if (phase === 'play') { if (!$('hud').hidden) face?.tick(real); if (greeting && entered) greet(firstTime); }
  if (sheetAt && town) { const q = town.town.player.pos; if (Math.hypot(q[0] - sheetAt[0]!, q[2] - sheetAt[2]!) > 3) shutSheet(); }
  if (place === 'town' && live && $('say').hidden) tip(hints.step(real));
  if (place === 'town' && town) {
    // 標題後面的城是活的；在城外就停著，免得人還沒進來就出事
    if (phase === 'menu') homeT += real; town.advance(town.prowl.armed ? t : real, live || (phase === 'menu' && !town.town.outside && homeT < 120));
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
const MUZZLE = new THREE.Vector3(), OUT = new THREE.Vector3(), DIR = new THREE.Vector3();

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
  eyeY += (wantY - eyeY) * (1 - Math.exp(-(p.ground ? (dead ? 3.2 : 15) : 60) * Math.max(dt, 0))); const sunk = knees.update(dt);
  if (p.crouched > 0.5 !== ducked) { ducked = p.crouched > 0.5; hear('crouch', 0.5); }
  const s = (set.shake / 100) * (calm ? 0.25 : 1);
  const speed = Math.hypot(p.vel[0], p.vel[2]), move = p.ground ? Math.min(1, speed / 4.3) : 0;
  const w = hero.phase * Math.PI * 2;
  eye.set(at.x, eyeY - sunk + Math.abs(Math.cos(w)) * 0.022 * move * s, at.z);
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
  const charged = p.charging ? Math.min(1, p.charged / CHARGE) : p.act === 'skill' && p.stance !== 'recover' ? 1 : p.lit > 0 ? 1 : p.counter > 0 ? 0.75 : 0;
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
/** 腳碰到地的那一下：聲音、草屑與膝蓋，輕重依速度。 */
function touchdown(speed: number): void {
  if (speed < 2) return; eyeY = place === 'town' ? eyeY : now.y + EYE; knees.drop(speed); const hard = speed > 15, soil = place === 'town' && town!.town.outside ? soilAt(now.x, now.y, now.z) : place === 'town' ? 'stone' : 'dirt';
  hear('land-soft', Math.min(0.9, 0.25 + speed * 0.05)); hear(`step-${soil}-1`, Math.min(0.8, 0.2 + speed * 0.05)); if (hard) hear('land-hard', Math.min(1.1, 0.5 + speed * 0.02), undefined, 0.02);
  if (soil !== 'water' && speed > 4) fx.dust([now.x, now.y, now.z], soil === 'grass' ? '#f0e2a0' : '#dcb98c', hard ? 40 : 9, hard ? 3.2 : 1.5);
  if (hero.sword.visible) hero.jolt(0, -speed * 0.2, 0.2, 0, -0.4);
}
let clockNow = 0, glowing = 0, zoom = 0, lag = 0, ducked = false;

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
  put('hp', 'scaleX', p.hp / 100); put('st', 'scaleX', place === 'town' && !town!.prowl.armed ? town!.town.player.stamina : p.stamina / 100);
  $('me').classList.toggle('low', p.hp < 30);
  $('me').style.opacity = input.touch ? (p.hp >= 100 && p.stamina >= 99 ? '0.35' : '1') : '';
  const h = Number($('hurt').style.opacity || 0), floor = p.hp < 30 && p.hp > 0 ? 0.28 : 0;
  if (Math.abs(h - floor) > 0.005) $('hurt').style.opacity = String(floor + (h - floor) * Math.exp(-3 * dt));
  if (input.touch) for (const sk of ['dawn', 'gale'] as const) { const b = document.querySelector<HTMLElement>(`[data-hold="${sk}"]`)!; b.classList.toggle('full', p.charging === sk && p.charged >= CHARGE); b.classList.toggle('cool', p.cooldown[sk] > 0); }
  const s = arena.score, line = mode === 'hunt' ? `第 ${Math.max(1, arena.wave)} 波\n擊倒 ${s.kills}　彈反 ${s.parries}` : `練習場\n命中 ${s.hits}`;
  if (place === 'field' && $('where').textContent !== line) { $('where').textContent = line; $('errand').textContent = ''; }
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
  // 臉在畫面外、太低、或被手機按鍵蓋住時，準星旁邊的弧線指向牠，收緊變紅就是要咬下來了
  const cue = $('cue'), hot = arena.wolves.find((w) => w.alive && (w.state === 'crouch' || (w.state === 'bite' && w.t < w.tell))); let on = false;
  if (hot && town?.prowl.armed !== false) {
    const q = MUZZLE.set(...hot.body().head).project(stage.camera), x = q.z > 1 ? -q.x : q.x, y = q.z > 1 ? -1 : q.y, W = innerWidth, H = innerHeight, sx = (x + 1) * W / 2, sy = (1 - y) * H / 2, k = Math.min(1, hot.t / hot.tell);
    on = q.z > 1 || Math.abs(x) > 0.9 || sy > H * 0.8 || (input.touch && sy > H - 172 && (set.left ? sx < 262 : sx > W - 262));
    if (on) { cue.style.rotate = `${Math.atan2(sx - W / 2, H / 2 - sy)}rad`; cue.style.scale = String(1.5 - 0.5 * k); cue.classList.toggle('hot', hot.tell - hot.t < 0.16); }
  }
  cue.classList.toggle('on', on);
  $('arrowL').classList.toggle('on', l); $('arrowR').classList.toggle('on', r);
}
/** 轉向目標需要的角度，正值在左邊。 */
function turnTo(q: readonly number[]): number {
  const p = arena.player.pos, a = Math.atan2(-(q[0]! - p[0]), -(q[2]! - p[2])) - input.yaw;
  return Math.atan2(Math.sin(a), Math.cos(a));
}

// ---- 載入 ----
/** 身體、劍與命中的新聲音；出手時才載會慢半拍。 */
const FEEL = ['sword-out', 'sword-in', 'jump', 'crouch', 'land-soft', 'land-hard', 'effort-1', 'effort-2', 'effort-3', 'oof', 'winded', 'breath', 'hit-fur-1', 'hit-fur-2', 'hit-fur-3', 'hit-fur-4', 'lift', 'swoop'];
async function start(): Promise<void> {
  document.body.classList.toggle('touch', input.touch); input.bindTouch($('touch')); letters();
  sound.volume = set.volume / 100;
  quality();
  setHour(2);
  const files = ['tavern-lod1', 'self', 'sword', 'wolf'];
  let done = 0;
  const loader = new GLTFLoader();
  const base = `${import.meta.env.BASE_URL}assets/`;
  const [tavern, self, sword, wolf] = await Promise.all(files.map((f) => loader.loadAsync(`${base}${f}.glb`).then((g) => { $('wait').textContent = `正在點燈 ${++done} / ${files.length}`; return g; })));
  wolfModel = wolf!;
  stage.scene.add(meadow);
  field = buildField(meadow as unknown as THREE.Scene, tavern!, low() ? 2200 : 5200);
  hero = new Hero(stage.scene, self!, sword!);
  menuHome();
  document.body.dataset.ready = '1';
  // 第一次點擊後再載入聲音
  addEventListener('pointerdown', () => {
    sound.warm(['swing-1', 'swing-2', ...FEEL, 'hit-wood', 'hit-shell', 'hit-stone', 'hit-metal', 'parry', 'block', 'hurt', 'ready', 'skill-1', 'skill-2', 'dodge', 'wolf-warn', 'wolf-bite', 'wolf-leap', 'wolf-yelp', 'shatter', 'growl', 'heart', 'bell', 'fall', 'step-grass-1', 'step-dirt-1', 'step-stone-1', 'step-dirt']).catch((e) => console.error(e));
  }, { once: true });
}
stage.renderer.setAnimationLoop(frame);
start().catch((e) => { console.error(e); $('wait').textContent = '載入失敗，請重新整理再試一次'; });

// 自動測試用
if (import.meta.env.DEV || location.hash === '#test') Object.assign(window, { game: { begin, visit, get town() { return town; }, get arena() { return arena; }, beasts, input, menuDead, camera: stage.camera, film(dt: number) { stage.renderer.setAnimationLoop(null); advance(dt); }, info: () => ({ ...stage.renderer.info.render, ratio }), get phase() { return phase; }, get why() { return why; }, get reading() { return reading || !!sheetOn; }, hints, set, host, mount, get face() { return face; }, get locked() { return input.locked; }, async demo() { await dressUp(); const { demo } = await import('../ui/demo.ts'); mount(demo(host)); return face; } } });
