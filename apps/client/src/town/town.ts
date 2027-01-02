import { HAT_BACK, NEWS_CHAT, NEWS_FIRST, NEWS_TALK, OLD_SAY, OLD_TALK, WARDEN_SAY, SPIRE_TALK, KEEPER, LETTERS, ROAD, type Rumor, converse, CURIOS, gossip, DEEDS, EXCUSE, FEASTS, HELP, SIGHTS, HAIL, hail, JOB_NAMES, NAMES, PAGES, TALK, type Talk, TOMES, type Scene } from '@hengmu/content';
import { News, type Tale, inOld, ERA, BELLS3, MOMENTS, type Echo, inSpire, tierAt, TIERS, PARRY, Score, isDeep, OLD_LAMPS, Happen, Prowl, type GameEvent, type Input, type Land, type Note, type Pack, type Wolf, GATES, soilAt, landAt, LANDS, BRIDGES, buildCity, canal, EYE, HILL, land, PARK, SCENES, SQUARE, STREETS, zoneAt, feastOf, FixedClock, LIVES, openDay, type Scenery, populate, Town, TURNS, type Chat, type Citizen, type City, type daily, type Template, type Spot, type TownEvent, type TownMap, type V3, type Weather, readJourney, steady, type Journey, type Parcel } from '@hengmu/core';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Controls } from '../game/controls.ts';
import type { Grasp, Hero } from '../game/hero.ts';
import type { Knees } from '../game/knees.ts';
import { fill, keyName, type Settings } from '../game/settings.ts';
import { Nearby } from '../net/choose.ts';
import { air, dress, setMood } from '../look.ts';
import type { Sound } from '../sound.ts';
import type { Stage } from '../stage.ts';
import { Air, hourName } from './air.ts';
import { atlas, type Label } from './atlas.ts';
import { CityView } from './cityview.ts';
import { Birds, Cat } from './critters.ts';
import { Crowd } from './crowd.ts';
import { Outing } from './outing.ts';
import { LandSound } from './landsound.ts';
import { Lawn } from './lawn.ts';
import { OldView } from './oldview.ts';
import { WardenView } from './wardenview.ts';
import { SpireView } from './spireview.ts';
import { SongView } from './songview.ts';
import { StormView } from './stormview.ts';
import { DeepView } from './deepview.ts';
import { RoadView } from './roadview.ts';
import { Roamers } from './roamers.ts';
import { WildView } from './wildview.ts';
import { HollowView } from './hollowview.ts';
import type { Moment, Part } from './parts.ts';
import { Fauna } from './fauna.ts';
import { Festival } from './feast.ts';
import { Monuments } from './monuments.ts';
import { shape } from './gear.ts';
import { Person } from './person.ts';
import { Social } from './social.ts';
import { Counter, label, Purse, shelves } from './purse.ts';
import { Doings } from './doings.ts';
import { FellowView } from './fellowview.ts';
import { NookView } from './nookview.ts';
import { Rite } from './rite.ts';
import { row, text, Trade } from './trade.ts';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);
const KEY = 'hengmu-town';
/** 第一次進城站的地方：看得到街道與遠方，不會一開場就貼著別人的臉。 */
const FIRST = { pos: [-8.4, 0, 14.4] as V3, yaw: -0.5, pitch: 0.07 };
/** 寫成字的聲音。 */
const CAPTION = (n: string, rate: number): string => (n === 'bell-big' ? (rate < 0.25 ? '雷聲' : '鐘聲') : n === 'growl' ? (rate < 0.45 ? '巨大的低鳴' : '低吼') : { howl: '狼嚎', owl: '夜鳥', frog: '蛙鳴', shatter: '碎裂聲', winch: '巨大的轉動聲', knock: '敲木頭的聲音', flap: '拍翅膀的聲音' }[n] ?? '');
/** 眼前能用手做的事。 */
interface Target { id: string; use: string; label: string; pos: THREE.Vector3; range: number; go(): void }
/** 進行中的動作：依時間回傳雙手位置。 */
interface Motion { t: number; time: number; move(t: number, k: number): { r?: THREE.Vector3; l?: THREE.Vector3; thumb?: THREE.Vector3; curl?: number; lcurl?: number }; done?: () => void; cues: { at: number; run(): void }[]; item?: THREE.Object3D; free?: boolean }
export interface Ui { prompt(label: string): void; /** weight 為 0 回答動作、1 一般、2 教學、3 急；key 相同的只留最新一句。 */ note(text: string, weight?: 0 | 1 | 2 | 3, key?: string): void; /** 這件事過去了，不用再提。 */ unsay(key: string): void; /** 把聲音寫成字。 */ caption(text: string): void; talk(name: string, text: string): void; page(title: string, text: string[]): void; status(text: string): void; found(n: number, all: number, name: string): void; call(text: string): void; lens(extra: number): void; sheet(title: string, nodes: HTMLElement[]): () => void; /** 電腦版的整套介面：翻開一頁。沒有這套介面就回 false，改用紙頁。 */ open?(page: 'trade' | 'quests', arg: { at?: daily.Ref; board?: daily.Ref }): boolean }

/** 上次離開時的樣子；沒有存檔就是 null。 */
function last(): Journey | null { try { return readJourney(JSON.parse(localStorage.getItem(`${KEY}-now`) ?? 'null')); } catch { return null; } }
/** 標題畫面用的一句話：上次是第幾天、什麼時候。沒有來過就是 null。 */
export function lastVisit(): string | null {
  const j = last(); if (j) return `第 ${j.day} 天　${hourName(j.hour)}`;
  try { const d = Number(localStorage.getItem(`${KEY}-day`)); return localStorage.getItem(KEY) || localStorage.getItem(`${KEY}-purse`) ? `第 ${Number.isInteger(d) && d > 0 ? d : 1} 天` : null; } catch { return null; }
}
/** 戰鬥的畫面，由遊戲主程式提供。 */
export interface Duel { read(): Input; armed(on: boolean): void; step(e: GameEvent[]): void; /** 沒拔劍時，狼與首領的聲音。 */ hear(e: GameEvent[]): void; sync(w: readonly Wolf[]): void; view(dt: number, alpha: number): THREE.Vector3; update(dt: number, alpha: number): void; shift(): void; /** 鏡頭震一下。 */ quake(k: number): void; /** 落地：膝蓋、聲音與草屑。 */ knees: Knees; touchdown(speed: number): void }
/** 餘燈街角。規則在 core 的 Town，這裡負責畫面、聲音與雙手。 */
export class TownView {
  readonly root = new THREE.Group();
  town!: Town;
  air!: Air;
  readonly done = new Set<string>();
  private map!: TownMap;
  private readonly clock = new FixedClock(60, 6);
  private readonly people = new Map<string, Person>();
  private cat!: Cat; private birds!: Birds; private fauna!: Fauna; private festival!: Festival; private monuments!: Monuments;
  private parts!: Record<string, Template>; private folk: Citizen[] = [];
  /** 今天看過與幫過忙的場景。 */
  private readonly seen = new Set<string>(); private readonly helped = new Set<string>();
  private greet = '';
  private readonly props: Record<string, THREE.Object3D> = {};
  private readonly doors: { o: THREE.Object3D; id: string }[] = [];
  private readonly prev = v(); private readonly now = v(); private readonly at = v(); readonly eye = v();
  private eyeY = EYE; private phase = 0; private sit = 0;
  private motion: Motion | null = null;
  private readonly hands: { r: Grasp; l: Grasp } = { r: { pos: v(), thumb: v(0, 1, 0), curl: 0.3, k: 0 }, l: { pos: v(), thumb: v(0, 1, 0), curl: 0.3, k: 0 } };
  private target: Target | null = null;
  private chat: { id: string; talk: { mood: number; text: string[] }; line: number; t: number } | null = null;
  city!: City;
  private cityView!: CityView; private crowd!: Crowd;
  private corner: { full: THREE.Object3D; lite: THREE.Object3D | null; inner: boolean }[] = [];
  private readonly who = new Map<string, Citizen>();
  /** 隨身的錢、東西、包裹與交情。 */
  purse!: Purse; port!: Counter;
  parcel: Parcel | null = null;
  private district = ''; private bellHour = -1; private clang = 0;
  private readonly heard = new Map<string, number>();
  private readonly waves = new Map<string, number>();
  private readonly cue = { rang: 0, badge: false, chord: 0, bell: 0, lid: 0, chest: 0, barrel: 0, sips: 0, pages: 0 };
  private readonly loops: Record<string, (v: number) => void> = {};
  private inside = 0;
  private dry = 0;

  constructor(private readonly stage: Stage, private readonly sound: Sound, private readonly input: Controls, private readonly set: Settings, private readonly ui: Ui, private readonly calm: boolean) {
    try { for (const k of JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]) if (k in DEEDS) this.done.add(k); } catch { /* 無法讀取時從頭開始 */ }
  }

  async load(base: string, low: boolean, progress: (n: number, all: number) => void): Promise<void> {
    this.low = low;
    const loader = new GLTFLoader(), q = low ? '-lod1' : '';
    const cast = (await (await fetch(`${base}people.json`)).json()) as { people: { id: string; hair: string; color: string; eyes: number }[]; hair: string[] };
    const street = (await (await fetch(`${base}street.json`)).json()) as TownMap;
    this.parts = (await (await fetch(`${base}city.json`)).json()) as Record<string, Template>;
    this.city = buildCity(street, this.parts);
    this.map = this.city.map;
    const { book, asks } = shelves(), people = populate(this.city, 495, 17, asks); this.folk = people;
    for (const c of people) this.who.set(c.id, c);
    const folk = Object.keys(LIVES).map((id) => cast.people.find((p) => p.id === id)!);
    const files = [`inn${q}`, `inn-in${q}`, `street${q}`, `yard${q}`, 'things', 'plants', ...folk.map((p) => `person-${p.id}`), ...folk.map((p) => `hair-${cast.hair.indexOf(p.hair)}`), ...cast.people.map((p) => `person-${p.id}-lod1`), ...cast.hair.map((_, i) => `hair-${i}-lod1`), 'figures',
      'city-decor', 'city-decor-lod1', 'city-marks', 'city-marks-lod1', 'city-marks-lod2', 'city-goods', 'city-goods-lod1', 'city-trees', 'city-trees-lod1', ...(low ? [] : ['inn-lod1', 'street-lod1', 'yard-lod1'])]
      .filter((n) => !low || !['city-decor', 'city-marks'].includes(n));
    let n = 0;
    const got = await Promise.all(files.map((f) => loader.loadAsync(`${base}${f}.glb`).then((g) => { progress(++n, files.length); return g; })));
    const file = (n: string) => got[files.indexOf(n)]!;
    const tex = async (name: string) => { const t = await new THREE.TextureLoader().loadAsync(`${base}${name}.png`); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t; };
    const skins = await Promise.all(folk.map((p) => Promise.all([tex(`eyes-${p.eyes}`), tex('mouth')])));
    this.town = new Town(this.map, 7, this.city.rooms, people);
    try { const d = Number(localStorage.getItem(`${KEY}-day`)); if (Number.isInteger(d) && d > 0 && d < 1e6) this.town.day = d; } catch { /* 從第一天開始 */ }
    const from = (this.from = last()); if (from) { this.town.day = from.day; this.town.resume(from); }
    this.port = new Counter({ clock: () => ({ day: this.town.day, hour: this.town.hour, weather: this.town.weather }), at: () => this.town.player.pos, where: (k) => this.where(k), posted: (ref) => this.doings?.pinned().includes(ref) ?? true }, book(people)); this.purse = new Purse(this.port, () => this.stamp.toFixed(3));
    this.trade = new Trade({ town: this.town, city: this.city, who: this.who, purse: this.purse, ui: this.ui, held: () => this.parcel, hold: (q) => { this.parcel = q; }, coin: () => this.hear('coin', 0.9, this.eye), mark: (k) => this.mark(k), store: () => this.store(), voice: (r) => this.voice(r.id, r.pos), refuses: (c) => this.social.refuses(c), nameOf: (id) => this.nameOf(id), resident: (id) => this.resident(id), tell: (id, m, t) => this.tell(id, m, t), cheer: (id) => { this.crowd.wave(id); this.waves.set(id, 1.9); }, thanks: (id, item) => { const c = this.who.get(id); if (!c) this.purse.warm(id, 2); return c ? this.social.gift(c, item) : ['給我的？那我就不客氣了。']; } });
    const props = openDay(this.city, this.parts, people, this.town, this.town.day);
    this.town.ground.soil = (x, z) => { if (x < 13 && z > -6.1 && z < 23.9) return 'dirt'; const k = this.city.paved(x, z), s = zoneAt(x, z).style; return k === 'grass' || k === 'dirt' ? k : k === 'flag' ? null : s === 'river' ? 'wood' : s === 'wheat' || s === 'root' ? 'dirt' : null; };
    for (let i = 0; i < 4; i++) {
      const g = got[i]!.scene;
      dress(g, { see: i < 2, outline: !(low && i === 3) });
      g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).type === 'MeshBasicMaterial') m.castShadow = false; });
      this.root.add(g);
      this.corner.push({ full: g, lite: null, inner: i === 1 });
    }
    if (!low) for (const [i, n] of [[0, 'inn-lod1'], [2, 'street-lod1'], [3, 'yard-lod1']] as const) { const g = file(n).scene; dress(g, { see: i === 0, outline: false }); g.visible = false; this.root.add(g); this.corner[i]!.lite = g; }
    // 可拿起的東西
    const things = got[4]!.scene;
    dress(things);
    const copy = (name: string): THREE.Object3D => { const o = things.getObjectByName(name)!.clone(); o.position.set(0, 0, 0); return o; };
    for (const d of this.map.doors) { const o = copy(d.model); o.position.set(...d.pos); o.rotation.y = (d.yaw * Math.PI) / 180; if (d.w > 1 && d.model === 'roomdoor') o.scale.x = d.w / 0.94; this.root.add(o); this.doors.push({ o, id: d.id }); }
    for (const s of this.map.spots) if (s.kind === 'thing' && s.model) { const o = copy(s.model); o.position.set(...s.pos); o.rotation.y = (s.yaw * Math.PI) / 180; this.root.add(o); this.props[s.id!] = o; }
    const chest = this.spot('chest'), lid = copy('chestlid'), badge = copy('badge');
    lid.position.set(chest.pos[0], chest.pos[1] + 0.4, chest.pos[2] - 0.23); badge.position.set(chest.pos[0] + 0.05, chest.pos[1] + 0.41, chest.pos[2]); badge.rotation.x = -1.3; badge.visible = false;
    for (const s of ['mug', 'bread', 'apple'] as const) { const o = copy(s); o.visible = false; this.root.add(o); this.props[`held-${s}`] = o; }
    const log = copy('log'); log.visible = false;
    this.root.add(lid, badge, log);
    Object.assign(this.props, { lid, badge, log });
    this.plant(got[5]!.scene, low);

    folk.forEach((p, i) => {
      const life = LIVES[p.id]!;
      const who = new Person(this.root, got[6 + i]!, got[6 + folk.length + i]!, skins[i]![0], skins[i]![1], p.color, life.tall, { mug: copy('mug'), broom: copy('broom'), box: copy('box'), cloth: copy('cloth'), spear: copy('spear') });
      this.people.set(p.id, who);
      if (p.id === 'azhen') who.armed = true;
    });
    const eyes = await Promise.all([0, 1, 2, 3].map((k) => tex(`eyes-${k}`)));
    const extra = (): { mug: THREE.Object3D; broom: THREE.Object3D; box: THREE.Object3D; cloth: THREE.Object3D; spear: THREE.Object3D } => ({ mug: copy('mug'), broom: copy('broom'), box: copy('box'), cloth: copy('cloth'), spear: copy('spear') });
    this.crowd = new Crowd(this.root, people, new Map(cast.people.map((p) => [p.id, file(`person-${p.id}-lod1`)])), cast.hair.map((_, k) => file(`hair-${k}-lod1`)), eyes, await tex('mouth'), file('figures'), extra, low);
    const set = (n: string, k: number[]) => k.map((q) => file(`city-${n}${q ? `-lod${q}` : ''}`));
    this.cityView = new CityView(this.city, low ? { decor: set('decor', [1, 1]), marks: set('marks', [1, 1, 2]), goods: set('goods', [0, 1]), trees: set('trees', [0, 1]) } : { decor: set('decor', [0, 1]), marks: set('marks', [0, 1, 2]), goods: set('goods', [0, 1]), trees: set('trees', [0, 1]) }, low);
    this.root.add(this.cityView.root); this.cityView.today(props);
    const bed = this.map.spots.find((s) => s.kind === 'cat')!;
    this.cat = new Cat(this.root, copy, v(...bed.pos));
    this.birds = new Birds(this.root, copy);
    this.fauna = new Fauna(this.root, this.city);
    this.monuments = new Monuments(this.root, this.city, low); this.festival = new Festival(this.root, this.city, low); this.dressUp();
    this.air = new Air(this.stage, this.root, this.map, this.town, low);
    // 提燈隊伍的燈會跟著人走
    for (let i = 0; i < 4; i++) { const at = v(0, -99, 0); this.torches.push({ id: '', at }); this.air.carry(at, () => (at.y > -50 ? 0.35 + 0.65 * this.air.night : 0)); }
    this.wild = new WildView(this.root, [file('city-trees'), file('city-trees-lod1')], low);
    this.hollows = new HollowView(this.root, low); this.pieces.push(this.hollows);
    try { this.news.load(JSON.parse(localStorage.getItem(`${KEY}-news`) ?? '{}'), this.stamp); } catch { /* 沒有存檔就從頭 */ }
    this.prowl = new Prowl(this.town); this.town.havens = this.city.outland.camps; { const r = this.town.residents.find((q) => this.who.get(q.id)?.job === 'climber'); if (r) this.town.lodge(r); } this.happen = new Happen(this.town, this.prowl, (id) => this.who.get(id)?.job ?? '', 77 + this.town.day); this.roadview = new RoadView(this.root); this.deep = new DeepView(this.root, low); this.stormview = new StormView(this.root, low); this.songview = new SongView(this.root); this.spireview = new SpireView(this.root, low); this.wardenview = new WardenView(this.root, low); this.oldview = new OldView(this.root, low);
    this.outing = new Outing({ toll: (i) => this.toll(i), warden: this.prowl.warden, prowl: this.prowl, talk: (text, p) => text.forEach((q, i) => setTimeout(() => { if (this.chat) return; this.ui.talk('數輪者', q); this.hear('growl', 0.5, p, 0.5 + 0.04 * (i % 3)); this.dry = 3.1; }, i * 3000)), chime: (n, k, q, p) => this.chime(n, k, q, p), rune: (c, i) => { if (i < 0) { this.songview.pulse(c); this.songview.sing(c, c.twist === 'mirror' ? [...c.order].reverse() : c.order, 0.72); } else this.songview.flash(c, i); }, blade: (r) => { const a = this.prowl.arena; a.parryWindow = PARRY + (this.input.touch ? 0.05 : 0) + (r >= 1 ? 0.03 : 0); a.might = r >= 2 ? 1.14 : 1; a.player.flow = r >= 3; }, key: () => keyName(this.set.keys.draw), fill: (s) => fill(s, this.set, this.input.touch), arrive: (x, z) => this.sing(this.score.arrive(landAt(x, z))), town: this.town, root: this.root, input: this.input, hands: this.hands, camera: this.stage.camera, note: (s, w, k) => this.ui.note(s, w, k), call: (s) => this.ui.call(s), page: (a, b) => this.ui.page(a, b), lens: (x) => this.ui.lens(x), mark: (k) => this.mark(k), hear: (n, g, p, r) => this.hear(n, g, p, r), tap: (p, s, run) => this.tap(this.near(p), s, run), bag: () => this.purse.bag, keep: () => this.keep(), night: () => this.air.night, low });
    this.roamers = new Roamers(this.root, file('city-trees'), this.city.outland.camps, low);
    this.social = new Social({
      town: this.town, city: this.city, who: this.who, root: this.root, purse: this.purse, wares: (ids, again) => this.trade.wares('place:town.stalls', again, (q) => ids.includes(q) || (q.includes('.') && !q.startsWith('thing:ration'))), note: (s) => this.ui.note(s, 0), chance: () => Math.random(), bubble: (id, text) => { if (!this.chat) this.remark = { id, text, t: 2.2 + text.length * 0.09 }; }, voice: (id, g) => { const r = this.resident(id); r.talking = 1.2; this.voice(id, r.pos, g); }, mood: (id, m) => { const o = this.people.get(id) ?? this.crowd.get(id); if (o) o.mood = m; },
      talking: () => this.chat?.id ?? null, talk: (id, mood, text) => { const r = this.resident(id); this.chat = { id, talk: { mood, text }, line: -1, t: 0 }; r.hail = 240; r.asked = 0.5; this.mark('rap'); this.nextLine(); }, hear: (n, g, p, r) => this.hear(n, g, p, r), keep: () => this.keep(),
      rap: (p, run) => { const fwd = this.stage.camera.getWorldDirection(v()).setY(0), q = this.near(p); this.start({ time: 1.0, move: (t) => ({ r: q.clone().addScaledVector(fwd, -0.09 + 0.09 * Math.max(Math.exp(-(((t - 0.36) / 0.05) ** 2)), Math.exp(-(((t - 0.59) / 0.05) ** 2)))), curl: 1 }), cues: [{ at: 0.35, run: () => { this.hear('knock', 1, p); run(); } }] }); },
      oust: (at, yaw) => { if (this.chat) this.endTalk(); document.body.classList.add('dark'); setTimeout(() => { this.place([at[0], this.town.ground.height(at[0], at[1], this.now.y + 0.5), at[1]], yaw); document.body.classList.remove('dark'); this.hear('door-close', 1, this.eye); }, 900); },
      sheet: (title, rows, head) => { this.mark('stall'); return this.ui.sheet(title, [...head.map((s, i) => this.text(s, i ? 'coins' : '')), ...rows]); },
    });
    this.lawn = new Lawn(this.root, this.city, this.town.ground, low); this.daily();
    this.carriers();
    this.town.settle(320);
    if (from) this.pickUp(from);
    this.stage.scene.add(this.root);
    this.root.visible = false;
  }

  doings!: Doings; nooks!: NookView; crew!: FellowView; rite!: Rite;
  /** 每天的日子：委託、小東西、同伴、出城與歸城。各自住在自己的檔案裡，這裡只把手借給它們。 */
  private daily(): void {
    const t = this.town, near = (id: string) => { const r = this.resident(id); return r && !r.away && Math.hypot(r.pos[0] - this.now.x, r.pos[2] - this.now.z) < 7 ? r : null; }, bubble = (id: string, text: string) => { if (!this.chat) this.remark = { id, text, t: 2.4 + text.length * 0.1 }; }, sheet = (a: string, b: HTMLElement[]) => this.ui.sheet(a, b), hand = (at: THREE.Vector3, low: boolean, run: () => void) => this.tap(this.near(at), low ? 1.1 : 0.9, run, 0.42, false, low ? 0.45 : 0.15);
    const speak = (id: string, mood: number, text: string[], done?: () => void): boolean => { if (!near(id) || !text.length) return false; if (this.chat) { const was = this.agree; this.agree = () => { was?.(); speak(id, mood, text, done); }; return true; } this.agree = done ?? null; this.tell(id, mood, text); return true; };
    const offer = (id: string, label: string, go: () => void): void => { this.offer = { id, t: 9, label, go }; };
    this.doings = new Doings({ purse: this.purse, clock: () => ({ day: t.day, hour: t.hour, weather: t.weather }), at: () => t.player.pos, where: (k) => this.where(k), front: () => this.front(0, -0.25, 1.3), ground: (x, z) => t.ground.height(x, z, this.now.y + 1), note: (q) => this.ui.note(q), page: (a, b) => this.ui.page(a, b), sheet, open: (a, b) => this.ui.open?.(a, b) ?? false, speak, near, tap: hand, chime: () => this.chime('glass', 7, 0.8, this.eye), offer });
    this.nooks = new NookView(this.root, this.city, this.purse, { lines: (l) => l.forEach((q, i) => this.ui.note(q, i ? 1 : 0)), page: (a, b) => this.ui.page(a, b), tap: hand, no: (q) => this.ui.note(q, 0) }, this.low); this.nooks.hour = () => t.hour; this.nooks.sky = () => t.weather; this.nooks.things = () => Object.entries(this.props).flatMap(([k, o]) => (k.startsWith('held-') || k === 'log' || k === 'lid' ? [] : [o])); this.nooks.lay(this.port.book);
    this.crew = new FellowView(t, { port: this.port, who: this.who, camera: this.stage.camera, quiet: () => this.root.visible && !this.prowl.armed && !this.down, bubble, voice: (r) => this.voice(r.id, r.pos, 0.9), note: (q) => this.ui.note(q), sheet, wave: (id) => this.crowd.wave(id), low: this.low, busy: () => this.chat?.id ?? null, saying: () => this.remark?.id ?? null, prowl: this.prowl, scene: this.stage.scene, body: (id) => this.crowd.get(id)?.root ?? null });
    this.rite = new Rite({ town: t, city: this.city, root: this.root, port: this.port, who: this.who, pinned: () => this.doings.pinned(), torn: () => this.doings.torn(), name: (id) => this.nameOf(id), note: (q, w) => this.ui.note(q, w), page: (a, b) => this.ui.page(a, b), bubble, voice: (q, g) => this.voice(q.id, q.pos, g ?? 0.8), wave: (id) => this.crowd.wave(id), hear: (n, g, p, k) => this.hear(n, g, p, k), once: (k) => this.outing.once(k), train: (n) => this.outing.train('sword', n), motion: (m) => this.start(m), front: (x, y, z) => this.front(x, y, z), aim: () => this.stage.camera.quaternion, tap: (at, run) => hand(at, false, run), speak, mates: () => this.crew.company.mates.map((m) => m.id), low: this.low, trying: () => this.prowl.trying, borrow: (g) => this.prowl.tryOut({ windup: 0, recover: 0, reach: 0, ruin: 1, ...g.feel }, g.quirk ? [g.quirk] : []) });
    const dress9 = () => { const w = this.port.view(); this.prowl.wear(w.feel, w.quirks); }; dress9(); this.port.on((f) => { if (f.k === 'wear' || f.k === 'frayed') dress9(); if (f.k === 'ate') { const p = this.prowl.arena.player; p.hp = Math.min(100, p.hp + f.heal); } });
    this.pieces.push(this.nooks, this.crew, this.rite);
  }
  /** 帳房問「它在哪裡」：居民、登環者、小東西、可採的那一株。 */
  private where(k: string): V3 | null { if (k.startsWith('nook:') || k.startsWith('thing:')) return this.nooks?.where(k, this.town.player.pos) ?? null; const r = this.town.residents.find((q) => q.id === k); return r && !r.away ? r.pos : null; }
  /** 給介面：身邊的店、工作檯、布告欄，以及同行的人。 */
  beside(): { shop?: daily.Ref; board?: daily.Ref } | null { const r = this.town.room; if (r?.keeper || r?.id === 'inn') return { shop: `place:${r.id}` }; if (Math.hypot(this.now.x + 8.2, this.now.z - 6.3) < 4.5) return { board: 'place:town.board' }; return Math.hypot(this.now.x - 75, this.now.z - 29) < 17 ? { shop: 'place:town.stalls' } : null; }

  /** 坐下來歇一會兒：旁邊有空位才行。 */
  rest(): boolean { const t = this.town; if (this.motion || this.chat || this.prowl.armed) return false; if (t.player.seat !== null) { t.sit(null); return true; } let best = 2.2, at = -1; t.seats.forEach((s, i) => { const d = Math.hypot(s.pos[0] - this.now.x, s.pos[2] - this.now.z); if (!s.by && d < best && Math.abs(s.pos[1] - s.h - this.now.y) < 1) { best = d; at = i; } }); if (at < 0) return false; t.sit(at); this.mark('sit'); this.input.yaw = (t.seats[at]!.yaw * Math.PI) / 180 + Math.PI; return true; }
  /** 你說了一句話：附近的人可能會接話。回傳是誰、說什麼。 */
  answer(said: string): { who: string; text: string } | null {
    const r = this.town.residents.filter((q) => !q.away && q.act !== 'sleep' && !q.mate && Math.hypot(q.pos[0] - this.now.x, q.pos[2] - this.now.z) < 6 && !this.town.walled(q.pos, this.town.player.pos)).sort((a, b) => Math.hypot(a.pos[0] - this.now.x, a.pos[2] - this.now.z) - Math.hypot(b.pos[0] - this.now.x, b.pos[2] - this.now.z))[0]; if (!r || this.chat) return null;
    const c = this.who.get(r.id), text = this.crew.ref(r.id) ? this.crew.chat(r.id) : c ? converse(c, { ...this.scene(c), act: r.act, today: null, memory: null }, said.length + Number(r.id.slice(1))).text[0]! : '……嗯？你跟我說話嗎？'; r.talking = 1.2; this.voice(r.id, r.pos); this.remark = { id: r.id, text, t: 2.6 + text.length * 0.09 }; return { who: this.nameOf(r.id), text };
  }
  /** 滾輪：眼前有好幾件事可以做時，換下一件。 */
  cycle(dir: number): void { this.skip += dir > 0 ? 1 : -1; this.skipAt.copy(this.now); }
  private skip = 0; private readonly skipAt = v();

  private plant(src: THREE.Object3D, low: boolean): void {
    const groups = new Map<string, TownMap['plants']>();
    this.map.plants.forEach((p, i) => { if (low && i % 2 === 0 && p[0] !== 'sapling') return; const k = `${p[0]}|${Math.floor(p[1] / 34)}|${Math.floor(p[3] / 34)}`; (groups.get(k) ?? groups.set(k, []).get(k)!).push(p); });
    const mats = new Map<THREE.Material, THREE.Material>();
    dress(src, { outline: false });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const [key, list] of groups) src.getObjectByName(key.split('|')[0]!)!.traverse((o) => {
      const name = key.split('|')[0]!;
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.Material;
      let two = mats.get(mat);
      if (!two) { two = mat.clone(); two.onBeforeCompile = mat.onBeforeCompile; two.userData = mat.userData; two.side = THREE.DoubleSide; mats.set(mat, two); }
      const inst = new THREE.InstancedMesh(mesh.geometry, two, list.length);
      list.forEach(([, x, y, z, a, s], i) => inst.setMatrixAt(i, m.compose(v(x, y, z), q.setFromAxisAngle(UP, (a * Math.PI) / 180), v(s, s, s))));
      inst.computeBoundingSphere(); inst.receiveShadow = true; inst.castShadow = name === 'bush' || name === 'sapling';
      this.root.add(inst); this.greens.push(inst);
    });
  }

  /** 別的登環者；單機時什麼都不做。 */
  readonly nearby = new Nearby();
  private meet(): void { this.nearby.begin(() => ({ town: this.town, people: this.folk, camera: this.stage.camera, input: this.input, at: this.at, taken: () => Object.values(this.set.keys), emote: () => this.set.keys.emote, state: () => (this.down ? 'down' : this.prowl.armed ? 'sword' : null), guests: (q) => { this.crowd.guests = q; }, busy: () => this.busy, note: (q) => this.ui.note(q, 0), sheet: (a, b) => this.ui.sheet(a, b), hand: (time, move) => this.start({ time, free: true, move }) })); }
  /** 各自會動的部分；要加新的，放進這個清單就好。 */
  readonly pieces: Part[] = []; hollows!: HollowView;
  private part(dt: number): void { const s: Moment = { town: this.town, eye: this.eye, at: this.now, yaw: this.input.yaw, night: this.air.night, open: this.air.open, sound: this.sound, hear: (n, g, p, r) => this.hear(n, g, p, r), note: (q) => this.ui.note(q), once: (d) => this.outing.once(d), did: (d) => this.outing.deeds.has(d) }; for (const p of this.pieces) p.update(dt, s); }
  outing!: Outing; social!: Social; private lawn!: Lawn; private wild!: WildView; private roamers!: Roamers; private surge = -1; private surgeHour = -1;
  private low = false;
  private readonly greens: THREE.InstancedMesh[] = [];
  private spot(id: string): Spot { return this.map.spots.find((s) => s.id === id)!; }
  /** 走進街角。第一次來的人站在看得到街道與遠方的地方；有存檔就從上次離開的樣子接下去。回傳要說的地名與話。 */
  begin(): { call: string; note: string } {
    const p = this.town.player, from = this.from, back = this.visited; this.visited = true; this.from = null; void this.ambience(); this.meet();
    if (!from && !back && !this.done.size) { const w = this.rite.wake(); this.place(w.pos, w.yaw, w.pitch); return { call: '根前城　餘燈樓上', note: this.input.touch ? '慢慢走就好。靠近東西，會出現可以做的事。' : '慢慢走就好。看著東西，會出現可以做的事。' }; }
    if (!from && !back) this.place([...FIRST.pos], FIRST.yaw, FIRST.pitch);
    this.now.set(...p.pos); this.prev.copy(this.now); this.eyeY = this.now.y + EYE; if (from) this.greet = '';
    return { call: this.streetAt(), note: from ? `第 ${this.town.day} 天，${hourName(this.town.hour)}。從上次離開的地方接著走。` : '' };
  }
  private tick9 = 1; private from: Journey | null = null; private visited = false; private haven: { pos: V3; yaw: number } | null = null; private saveT = 0;
  /** 把上次離開時的位置、血量、包裹與錢袋放回來。 */
  private pickUp(j: Journey): void {
    const [x, z] = this.town.ground.push(j.pos[0], j.pos[2], j.pos[1], 1.6, 0.3); this.place([x, j.pos[1], z], j.yaw); this.haven = { pos: [...j.pos], yaw: j.yaw };
    this.prowl.arena.revive(j.hp); const q = j.parcel; if (q && (q.room ? this.city.rooms.some((r) => r.id === q.to) : this.who.has(q.to))) this.parcel = q;
    if (j.drop) this.spill(j.drop.at, j.drop.coins);
  }
  /** 記下現在的時刻、位置、天氣、血量與手上的東西。 */
  store(): void {
    if (!this.visited || !this.haven) return; const t = this.town, j: Journey = { day: t.day, ...t.skies, pos: this.haven.pos.map((n) => Math.round(n * 100) / 100) as V3, yaw: Math.round(this.haven.yaw * 100) / 100, hp: Math.max(1, Math.round(this.prowl.arena.player.hp)), parcel: this.parcel, drop: this.drop && { at: this.drop.at, coins: this.drop.coins } };
    try { localStorage.setItem(`${KEY}-now`, JSON.stringify(j)); } catch { /* 無法儲存時只保留到離開 */ }
  }
  private remember(dt: number): void {
    this.saveT -= dt; if (this.saveT > 0) return; this.saveT = 2;
    if (!this.down && !this.prowl.foes && steady(this.town)) this.haven = { pos: [...this.town.player.pos], yaw: this.input.yaw };
    this.store();
  }
  show(on: boolean): void { this.nearby.show(on); this.root.visible = on; this.stage.renderer.shadowMap.autoUpdate = !on; if (!on) { for (const b of this.bubbles) b.hidden = true; air.wet.value = 0; air.roomA.value.set(1, 1, 1); air.roomB.value.set(-1, -1, -1); } }

  private async ambience(): Promise<void> {
    if (this.loops.wind) return;
    const s = this.sound, fire = this.map.spots.find((q) => q.kind === 'fire')!.pos;
    this.loops.wind = () => {};
    const load = async (key: string, sec: number, room: boolean, p?: readonly number[]) => { this.loops[key] = await s.ambient(key, sec, room, p); };
    await Promise.all([load('wind', 9, false), load('birds', 14, false), load('crickets', 9, false), load('rain', 8, false), load('brook', 9, false), this.sound.ambient('crowd', 15, false, [80, 2, 36]).then((h) => { this.loops.market = h; }), load('rain-roof', 8, true), load('fire', 9, true, fire), load('crowd', 15, true, [0, 1.4, 0.5]), load('tune', (48 * 60) / 84, true, [-3.8, 1.2, 3])]);
    await s.warm(['note-harp', 'note-flute', 'note-glass', 'note-pad', 'note-low', 'note-choir', 'step-wood-1', 'step-stone-1', 'step-grass-1', 'step-dirt-1', 'step-water-1', 'step-mud-1', 'door-open', 'door-close', 'knock', 'sit', 'sip', 'crunch', 'mug', 'page', 'lute-1', 'lute-2', 'lute-3', 'lute-4', 'splash', 'winch', 'bell-big', 'lid', 'chest', 'lamp-on', 'spark', 'push', 'sweep', 'coin', 'meow', 'purr', 'say-1', 'say-2', 'say-3', 'say-4', 'flap']);
  }

  // ---- 每一格 ----
  advance(dt: number, live: boolean): void {
    const t = this.town, p = t.player;
    if (live) this.clock.advance(dt, (d) => {
      const i = this.input.stroll(), w = this.prowl, armed = w.armed, raw = armed ? this.duel.read() : null;
      this.input.used();
      if (armed ? i.key : i.use) this.use(!i.key);
      const fly = t.player.mode === 'glide'; if (i.draw && !fly) this.blade();
      if (armed || (this.motion && !this.motion.free)) { i.x = i.z = 0; i.jump = false; }
      const events = t.step(d, { ...i, gust: i.draw && fly }); if (i.crouch && this.input.touch && t.player.mode !== 'walk') this.input.rise();
      // 穿過風井：畫面跟著平移，看不出換了地方
      const q5 = t.shifted; if (q5) { for (const o of [this.now, this.prev, this.eye]) o.add(v(...q5)); this.eyeY += q5[1]; }
      // 站在馱山獸身上，視線跟著牠一起轉
      this.input.yaw += t.turned;
      this.prev.copy(this.now); this.now.set(...p.pos);
      for (const e of events) this.react(e);
      this.hunt(d, raw); this.happen.step(d); this.road(); this.social.step(d); this.crew.step(d); if ((this.tick9 -= d) < 0) { this.tick9 = 1; this.port.step(); }
      this.tend(d);
    });
    const a = live ? this.clock.alpha : 1;
    this.at.lerpVectors(this.prev, this.now, a);
    if (this.prowl.armed) this.guard(live ? dt : 0, a); else this.look(live ? dt : 0);
    this.duel.update(live ? dt : 0, a); if (this.out !== t.outside) { this.out = t.outside; document.body.classList.toggle('out', this.out); }
    const fly = t.player.mode === 'glide' && t.player.feather >= 2; if (fly !== this.flew) { this.flew = fly; document.body.classList.toggle('fly', fly); document.getElementById('draw')!.textContent = fly ? '聚風' : '拔劍'; }
    const g = live ? dt : 0;
    for (const r of t.residents) {
      const who = this.people.get(r.id);
      if (!who) continue;
      who.indoor = t.roomAt(r.pos[0], r.pos[2], r.pos[1]) !== null;
      who.seatH = r.seat !== null ? t.seats[r.seat]!.h : who.seatH;
      const w = Math.max(0, (this.waves.get(r.id) ?? 0) - g);
      this.waves.set(r.id, w);
      const far = Math.hypot(r.pos[0] - this.eye.x, r.pos[2] - this.eye.z) > 26;
      who.root.visible = !far;
      if (!far) who.update(g, r, this.eye, w > 0 ? 1 : 0);
    }
    for (const q of this.torches) { if (!q.id) continue; const r = this.resident(q.id), on = r.act === 'lantern' || r.task?.act === 'lantern'; q.at.set(r.pos[0], on && !r.away ? r.pos[1] + 1.6 : -99, r.pos[2]); }
    this.nearby.update(dt, live); this.crowd.update(g, t, this.eye, this.input.yaw);
    this.fauna.update(g, t, this.eye, (n, k, p, rate) => this.hear(n, k, p, rate));
    this.monuments.update(g, t, this.eye); this.festival.update(g, t, this.eye);
    this.bustle(g); this.mend(g); this.overhear(g); this.gazette(g); this.lawn.update(this.at, this.eye);
    this.cityView.update(g, this.eye, this.input.yaw, t.wind); this.under(g); if (!isDeep(this.eye.x)) this.wild.update(g, this.eye, this.input.yaw, this.air.open); this.roamers.update(g, t, this.eye, (n, k, p, r) => this.hear(n, k, p, r), this.air.night, this.air.open, this.happen); this.roadview.update(g, t, this.happen.now, this.eye); this.tide(g); this.compose(g); this.squall(g); this.songview.update(g, t, this.outing.songs, this.eye, (n, k, q, p) => this.chime(n, k, q, p));
    const off = Math.hypot(this.eye.x, this.eye.z - 8);
    for (const c of this.corner) { const close = off < 30 || !c.lite; c.full.visible = c.inner ? off < 30 : close && off < 95; if (c.lite) c.lite.visible = !close && off < 130; }
    if ((off < 42) !== this.cornerNear) { this.cornerNear = off < 42; if (this.cornerNear) { for (const o of this.stowed) o.visible = true; this.stowed.length = 0; } else for (const [k, o] of Object.entries(this.props)) if (o.visible && !k.startsWith('held-')) { this.stowed.push(o); o.visible = false; } }
    if (this.low && (off < 16) !== this.cornerShade) { this.cornerShade = off < 16; for (const c of this.corner) c.full.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.userData.cast ??= m.castShadow; m.castShadow = this.cornerShade && (m.userData.cast as boolean); }); }
    for (const p of this.greens) p.visible = p.boundingSphere!.center.distanceTo(this.eye) < p.boundingSphere!.radius + (this.low ? 26 : 38);
    this.cat.update(g, t, this.eye);
    this.birds.update(g, t, this.eye, t.residents.filter((r) => Math.abs(r.pos[0]) < 14 && r.pos[2] < 18 && r.pos[2] > 4).map((r) => r.pos), (q) => { this.sound.at('flap', 0.7, q.toArray()).catch(() => {}); });
    for (const d of this.doors) { d.o.visible = Math.hypot(d.o.position.x - this.eye.x, d.o.position.z - this.eye.z) < 32; if (!d.o.visible) continue; const q = t.doors.find((z) => z.id === d.id)!; d.o.rotation.y = ((q.yaw + q.max * (q.k * q.k * (3 - 2 * q.k))) * Math.PI) / 180; }
    this.part(g); this.air.update(g, this.eye, t.room, (glow) => setMood(this.air.hour.rim, glow));
    air.foot.value.copy(this.at);
    this.sounds(); if (live) this.remember(dt);
    this.focus(live);
    this.signs(g);
  }

  /** 樹脂雲：遠遠看得到，走進去就下雨，離開之後地上留著凝露。 */
  private squall(dt: number): void {
    const t = this.town, got = this.stormview.update(dt, t, this.eye, this.dewGone, (n, g, p, r) => this.hear(n, g, p, r));
    if (got) { this.purse.gain('dew', got, this.purse.odd('dew')); this.hear('spark', 0.7, this.eye, 1.5); this.mark('dew'); this.ui.note(`撿到凝露，現在有 ${this.purse.bag.dew} 顆。草藥舖會收。`); }
    if (t.squall > 0.5 && !this.soaked) { this.soaked = true; this.mark('squall'); this.ui.note('你走進了樹脂雲底下。崖壁會變滑，不過它走過的地方，會留下一些東西。'); } else if (t.squall < 0.02) this.soaked = false;
  }
  /** 立石的聲音，從石頭所在的方向傳來。 */
  private chime(voice: string, pitch: number, g: number, p: THREE.Vector3): void { this.hear(`note-${voice}`, g, p, 2 ** (pitch / 12)); }
  private drip = 0; private readonly score = new Score(Math.floor(Math.random() * 1e6)); private tune9: '街角' | '野外' | '戰鬥' = '街角';
  /** 城外的配樂自己作曲；城裡與戰鬥用原來的曲子。 */
  private compose(dt: number): void {
    const t = this.town, p = t.player, want = this.prowl.foes ? '戰鬥' : t.outside ? '野外' : '街角';
    if (want !== this.tune9) { this.tune9 = want; void this.sound.music(want).catch(() => {}); }
    if (dt <= 0) return; if (!t.outside || isDeep(this.now.x)) this.mutter(dt, null); if (!t.outside) return;
    const land = inOld(this.now.x) ? (ERA.now ? 'meadow' : 'ruin') : inSpire(this.now.x) ? SpireView.tier(this.now.y) ?? 'pith' : landAt(this.now.x, this.now.z); if (!isDeep(this.now.x)) this.mutter(dt, land);
    const high = this.now.y - Math.max(0, this.city.map.land!(this.now.x, this.now.z)) + (p.ground ? Math.max(0, this.now.y - 30) : 0);
    this.sing(this.score.next(dt, { land, night: this.air.night, high, speed: Math.hypot(...p.vel), glide: p.mode === 'glide', climb: p.mode === 'climb', ride: t.riding, lit: this.deep.glow, danger: this.prowl.foes > 0, rain: t.rain }));
  }
  private lands9?: LandSound;
  /** 各片地的底聲、近聲與踩上去的聲音；land 為 null 時慢慢淡掉。 */
  private mutter(dt: number, land: Land | null): void {
    if (!this.loops.wind) return; const ground = this.city.map.land!;
    (this.lands9 ??= new LandSound(this.sound)).update(dt, { land, night: this.air.night, rain: this.town.rain, at: this.now, ground: this.town.player.ground && this.town.player.mode === 'walk', floor: ground, hear: (n, g, p, r) => this.hear(n, g, p, r) });
  }
  private sing(notes: readonly Note[]): void { for (const n of notes) this.sound.note(n.voice, n.pitch, n.gain * 0.6 * this.rite.music, n.at, n.pan).catch(() => {}); }
  /** 風井與根底。 */
  private hubbub = 1;
  /** 街上的聲音：現在只有水滴與落石；那一天有人走動、說笑、敲鐵。 */
  private street(dt: number): void {
    this.hubbub -= dt; if (this.hubbub > 0) return; const a = Math.random() * 6.28, at = (r: number, y = 1) => this.eye.clone().add(v(Math.cos(a) * r, y, Math.sin(a) * r));
    if (this.oldview.shown) { this.hubbub = 0.35 + Math.random() * 1.1; const q = Math.random(); if (q < 0.5) this.hear(`step-stone-${1 + Math.floor(Math.random() * 3)}`, 0.5, at(5 + Math.random() * 10, -1), 0.9 + Math.random() * 0.3); else if (q < 0.66) this.hear('hit-wood', 0.35, at(22), 1.2 + Math.random() * 0.3); else if (q < 0.78) this.hear('bell', 0.5, at(40, 8), 0.8); else if (q < 0.9) this.hear('flap', 0.8, at(18, 7), 1.2); else this.chime('flute', [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)]!, 0.5, at(26)); }
    else { this.hubbub = 1.6 + Math.random() * 5; this.hear(Math.random() < 0.6 ? 'splash' : 'hit-stone', 0.25, at(6 + Math.random() * 16, -1), 1.5 + Math.random() * 0.7); }
  }
  /** 敲鐘、聽見誰、替誰做完一件事。 */
  toll(i: number): void { const y = this.town.yesterday, at = v(...BELLS3[i]!), t = y.ring(); this.oldview.toll(i); this.hear('bell-big', 2.2, at, t ? 0.9 : 0.62); this.chime('bell', t ? 7 : 0, 1.2, at); setTimeout(() => { this.ui.call(t ? OLD_TALK.then : OLD_TALK.now); if (t) this.mark('toll'); if (!this.tolled[t]) { this.tolled[t] = true; setTimeout(() => this.ui.note(t ? OLD_TALK.first : OLD_TALK.back), 1400); } }, 420); }
  private readonly tolled = [false, false];
  private echo(list: Echo[]): void {
    for (const q of list.splice(0)) {
      if (q.type === 'heard') { const s = OLD_SAY[q.id]!, n = this.town.yesterday.heard.size; s.hear.forEach((l, i) => setTimeout(() => { if (ERA.now !== 1 || !inOld(this.eye.x)) return; this.ui.talk(s.name, l); this.dry = 3.2; }, i * 3100)); this.outing.save(); this.chime('glass', n * 2, 0.9, this.eye); }
      else if (q.type === 'mended') { const m = MOMENTS.find((o) => o.id === q.id)!, at = v(3200 + m.thing[0], this.eye.y, m.thing[1]), n = this.town.yesterday.mended.size; this.outing.save(); this.mark('mend'); [0, 4, 7].forEach((k, i) => setTimeout(() => this.chime('glass', k + n, 1.3, at), i * 170)); this.ui.note(OLD_SAY[q.id]!.done); if (!this.town.yesterday.whole) setTimeout(() => this.ui.note(OLD_TALK.known(n)), 7200); }
      else if (q.type === 'truth') { this.mark('truth'); this.outing.save(); this.hear('bell-big', 2.4, this.eye.clone().add(v(0, 20, -90)), 0.3); this.hear('growl', 2, this.eye.clone().add(v(0, 10, -90)), 0.2); OLD_TALK.truth.forEach((l, i) => setTimeout(() => this.ui.note(l), 900 + i * 5200)); }
      else { setTimeout(() => { this.hear('bell-big', 2.4, this.eye, 0.5); this.ui.call('昨日街'); this.ui.note(OLD_TALK.whole); }, 7000); setTimeout(() => this.ui.note(OLD_TALK.after), 13500); this.outing.breathe(); }
    }
  }
  private inTower = false;
  private under(dt: number): void {
    const d = isDeep(this.eye.x); this.wild.root.visible = !d; this.deep.update(dt, this.eye, this.outing.lit); const tower = inSpire(this.eye.x); this.spireview.update(dt, this.eye, this.town.spire, this.outing.songs.done, this.town.ajar, this.air.night); this.air.glow = tower ? 0.35 + this.town.spire.woken.size * 0.1 : this.deep.glow; this.wardenview.update(dt, this.prowl.warden, this.eye, !d); this.oldview.update(dt, this.eye, this.town.yesterday); const old = inOld(this.eye.x); this.air.past = old && this.oldview.shown === 1; if (this.town.echoes.length) this.echo(this.town.echoes); if (old) this.air.glow = this.town.yesterday.whole ? 1 : 0.3 + this.town.yesterday.mended.size * 0.07; this.air.tint = old ? (this.town.yesterday.whole ? '#ffd8a0' : '#b8c4cc') : tower ? SpireView.tint(this.eye.y) : ''; if (tower) { if (!this.inTower) { this.inTower = true; this.hear('winch', 0.9, this.eye, 0.3); } air.old.value.forEach((o) => { o.w = 0; }); return; } if (this.inTower) { this.inTower = false; if (this.eye.y > 300) { this.mark('crown'); this.ui.note(SPIRE_TALK.out); this.hear('flap', 2, this.eye, 0.6); } } this.deep.sun.value = 0.03 + 0.12 * (1 - this.air.night);
    if (old !== this.inStreet) { this.inStreet = old; if (old) { this.mark('buried'); this.hear('winch', 0.8, this.eye, 0.35); } }
    if (!d) return; if (old) { air.old.value.forEach((o) => { o.w = 0; }); this.street(dt); return; }
    OLD_LAMPS.forEach((l, i) => air.old.value[i]!.set(l.x, 0, l.z, this.deep.lit[i]!));
    this.drip -= dt; if (this.drip < 0) { this.drip = 1.2 + Math.random() * 5; const a = Math.random() * 6.28, r = 6 + Math.random() * 22; this.hear(Math.random() < 0.8 ? 'splash' : 'step-stone-1', 0.28, this.eye.clone().add(v(Math.cos(a) * r, -1, Math.sin(a) * r)), 1.7 + Math.random() * 0.8); if (Math.random() < 0.06) this.hear('growl', 1.2, this.eye.clone().add(v(Math.cos(a) * 60, 10, Math.sin(a) * 60)), 0.24); }
  }
  /** 根潮：入夜後每過一個時辰，琥珀光從髓道傳遍整片地。 */
  private tide(dt: number): void {
    const t = this.town, n = this.air.night; air.vein.value += ((this.air.deep > 0.5 ? 1 : n > 0.35 ? (n - 0.35) / 0.65 : 0) - air.vein.value) * Math.min(1, dt * 1.5);
    const h = Math.floor(t.hour); if (n > 0.7 && h !== this.surgeHour) { this.surgeHour = h; this.surge = 0; this.hear('bell-big', 3, this.eye.clone().add(v(0, 30, -60)), 0.3); }
    if (this.surge < 0 || isDeep(this.eye.x)) { air.wave.value.y = 0; if (this.surge >= 0) this.surge += dt * 62; return; }
    const was = this.surge; this.surge += dt * 62; air.wave.value.set(this.surge, Math.min(1, n) * THREE.MathUtils.smoothstep(1050 - this.surge, 0, 300));
    const d = Math.hypot(this.eye.x - 130, this.eye.z + 462); if (was < d && this.surge >= d && t.outside) { this.hear('sweep', 0.8, this.eye, 0.4); this.outing.tide(this.now); this.mark('tide'); }
    if (this.surge > 1050) this.surge = -1;
  }
  private cornerNear = true; private readonly stowed: THREE.Object3D[] = [];
  private cornerShade = true; private ducked = false; private sore = false; private bruised = false;
  private cling = 0; private readonly face = v();
  private look(dt: number): void {
    const t = this.town, p = t.player, cam = this.stage.camera, yaw = this.input.yaw, pitch = this.input.pitch;
    const seat = p.seat === null ? null : t.seats[p.seat]!;
    this.sit += ((seat ? 1 : 0) - this.sit) * (1 - Math.exp(-8 * dt));
    const want = this.at.y + (seat ? seat.h + 0.72 : EYE - p.crouched * 0.5) - this.rite.sink;
    this.eyeY += (want - this.eyeY) * (1 - Math.exp(-(p.ground ? (seat || this.sit > 0.05 ? 7 : 15) : 60) * dt));
    const speed = Math.hypot(p.vel[0], p.vel[2]), move = p.ground && !seat ? Math.min(1, speed / 3) : 0;
    const s = (this.set.shake / 100) * (this.calm ? 0.25 : 1), w = this.hero.phase * Math.PI * 2;
    this.cling += ((p.mode === 'climb' ? 1 : 0) - this.cling) * (1 - Math.exp(-9 * dt)); if (p.mode === 'climb') this.face.set(p.wall[0], p.wall[1] * 0.4, p.wall[2]);
    const k9 = this.duel.knees, sunk = k9.update(dt); if (p.crouched > 0.5 !== this.ducked && !seat) { this.ducked = p.crouched > 0.5; this.sound.play('crouch', 0.4, 0, 0.95 + Math.random() * 0.1).catch(() => {}); }
    this.eye.set(this.at.x, this.eyeY - sunk + Math.abs(Math.cos(w)) * 0.022 * move * s, this.at.z).addScaledVector(this.face, this.cling * 0.34);
    const q9 = (this.roamers?.titan.quake ?? 0) * s; if (q9 > 0.01) this.eye.y += Math.sin(performance.now() * 0.045) * 0.035 * q9;
    cam.position.copy(this.eye);
    cam.rotation.set(pitch, yaw, Math.sin(w) * 0.003 * move * s, 'YXZ');
    cam.updateMatrixWorld();
    this.hero.root.visible = true; this.hero.sword.visible = false;
    this.act(dt);
    this.outing.update(dt, this.at, this.eye);
    // 重重落地時兩隻手撐在前面的地上
    if (k9.plant > 0.02 && p.mode === 'walk') for (const [q, x] of [['l', -0.24], ['r', 0.26]] as const) { const h = this.hands[q], c = Math.cos(yaw), n = Math.sin(yaw); h.pos.set(this.at.x + c * x - n * 0.8, this.at.y + 0.07, this.at.z - n * x - c * 0.8); h.thumb.set(-c * Math.sign(x), 0, n * Math.sign(x)); h.curl = 0.12; h.k = Math.max(h.k, k9.plant); }
    cam.updateMatrixWorld();
    this.hero.stroll(dt, p, this.at, yaw, pitch, seat ? seat.h : 0, this.hands);
    const m = this.motion;
    if (m?.item) { m.item.visible = true; }
    const step = Math.floor(this.hero.phase * 2);
    if (step !== this.phase) {
      this.phase = step;
      if (p.ground && !seat && speed > 0.6) {
        const q0 = t.outside ? soilAt(...this.now.toArray() as V3) : null, g = q0 === 'water' ? 'water' : q0 ?? t.ground.surface(this.now.x, this.now.z, this.now.y), soaked = t.wet > 0.35 && !t.indoors && !this.hollows.inside;
        this.sound.at(`step-${soaked ? (g === 'stone' ? 'water' : g === 'wood' ? 'wood' : 'mud') : g}-1`, 0.16 + speed * 0.055, [this.now.x, this.now.y, this.now.z], 0.9 + Math.random() * 0.2, t.indoors).catch(() => {});
      }
    }
  }
  /** 換到新的一天。 */
  private turn(): void {
    this.lawn.clear();
    const t = this.town;
    this.cityView.today(openDay(this.city, this.parts, this.folk, t, t.day));
    this.seen.clear(); this.helped.clear(); this.aided.clear(); this.ticks.clear(); this.fixes.length = 0;
    this.carriers(); this.dressUp(); this.crowd.renew(feastOf(t.day) === '花祭');
    try { localStorage.setItem(`${KEY}-day`, String(t.day)); } catch { /* 無法儲存時只保留到離開 */ }
  }
  /** 直接走到某座城門外。 */
  toGate(i: number): void { const g = GATES[i]!, x = g.x + g.out[0] * 9, z = g.z + g.out[1] * 9; if (this.chat) this.endTalk(); this.place([x, this.town.ground.height(x, z, 40), z], Math.atan2(-g.out[0], -g.out[1]), 0.04); }
  nextDay(): void { this.town.day++; this.turn(); this.town.hour = 4.1; this.setHour(7.4); this.cityView.warm(this.now); }
  /** 提燈的人每天不同。 */
  private carriers(): void { const on = this.folk.filter((q) => q.life.plans.some((p) => p.tasks.some((k) => k.act === 'lantern'))); this.torches.forEach((q, i) => { q.id = on[i * 2]?.id ?? ''; }); }
  private dressUp(): void {
    const day = this.town.day, f = feastOf(day);
    this.festival.begin(day); this.greet = f ? `第 ${day} 天　${FEASTS[f]}` : day > 1 ? `第 ${day} 天。街上又換了一批事。` : '四座城門今天都開著。想出城，就沿著街往城牆走。';
    // 翻倒的推車要真的翻倒，路牌歪著
    for (const s of this.city.scenes) { const o = this.cityView.prop.get(`${s.id}:0`); if (!o) continue; if (s.kind === '翻倒的推車') { o.rotation.z = 1.25; o.position.y += 0.42; } if (s.kind === '招牌爭議') o.rotation.z = 0.16; }
  }
  /** 正在變好的東西：推車立起來、路牌轉正。 */
  private readonly fixes: { o: THREE.Object3D; t: number; run(k: number): void }[] = [];
  private mend(dt: number): void { for (const f of this.fixes) { f.t = Math.min(1, f.t + dt * 1.1); f.run(1 - (1 - f.t) ** 3); } for (let i = this.fixes.length - 1; i >= 0; i--) if (this.fixes[i]!.t >= 1) this.fixes.splice(i, 1); }
  /** 在街頭場景裡幫一把。 */
  private lend(s: Scenery): void {
    const h = HELP[s.kind]!, c = v(s.x, s.y + 0.9, s.z), near = s.cast.map((id) => this.resident(id)).filter((r) => Math.hypot(r.pos[0] - s.x, r.pos[2] - s.z) < 4.2), n = this.cue.sips++;
    if (h.cost && this.purse.coins < h.cost) { this.ui.note('口袋裡的銅葉不夠。', 0); return; }
    const done = (): void => {
      const day = `${s.id}:${this.town.day}`; if (h.cost) this.purse.spend(h.cost, `treat:${day}`); if (h.pay) { this.purse.earn(h.pay, `lend:${day}`); this.hear('coin', 0.8, this.eye); }
      this.helped.add(s.id); this.mark('help');
      for (const r of near) { this.purse.warm(r.id, 1, `lend:${day}:${r.id}`); this.purse.meet(r.id); }
      near.slice(0, 5).forEach((r, i) => { if (!h.cheer && i) return; r.talking = 1.4; setTimeout(() => { this.crowd.wave(r.id); this.voice(r.id, r.pos, 0.6); }, 180 + i * 220); });
      this.ui.note(h.lines[n % h.lines.length]! + (h.pay ? ` 你收到 ${h.pay} 枚銅葉。` : ''));
      this.change(s, near);
    };
    const p = this.near(c), fwd = this.stage.camera.getWorldDirection(v()).setY(0).normalize(), bob = (t: number, f: number, a: number) => Math.sin(t * f) * a;
    const time = h.hand === 'give' || h.hand === 'tap' ? 1.1 : 1.9, cue = { at: time * 0.55, run: () => { this.hear(h.sound, 0.9, c); done(); } };
    this.start({ time, cues: [cue], move: (t) => {
      switch (h.hand) {
        case 'push': return { r: p.clone().addScaledVector(fwd, bob(t, 3.3, 0.16)).add(this.side(0.12)), l: p.clone().addScaledVector(fwd, bob(t, 3.3, 0.16)).add(this.side(-0.12)), curl: 0.3 };
        case 'lift': return { r: p.clone().add(v(0, -0.25 + THREE.MathUtils.smoothstep(t, 0.4, 1.2) * 0.4, 0)).add(this.side(0.2)), l: p.clone().add(v(0, -0.25 + THREE.MathUtils.smoothstep(t, 0.4, 1.2) * 0.4, 0)).add(this.side(-0.2)), curl: 0.7 };
        case 'clap': { const a = Math.abs(Math.sin(t * 7)) * 0.13 + 0.03, q = this.front(0, -0.22, 0.45); return { r: q.clone().add(this.side(a)), l: q.clone().add(this.side(-a)), curl: 0.05 }; }
        case 'stir': return { r: p.clone().add(this.side(Math.cos(t * 5) * 0.12)).add(v(0, Math.sin(t * 5) * 0.1, 0)), curl: 0.6 };
        case 'give': return { r: p.clone().add(v(0, bob(t, 2.8, 0.05), 0)), curl: 0.5 };
        default: return { r: p, curl: 0.15 };
      }
    } });
  }
  /** 幫忙之後留下的痕跡。 */
  private change(s: Scenery, near: { task: { act: string }; act: string }[]): void {
    const o = this.cityView.prop.get(`${s.id}:0`), calm = (act: 'chat' | 'load' | 'clap') => { for (const r of near) if (r.act === 'argue') { r.task = { ...r.task, act } as never; (r as { act: string }).act = act; } };
    if (s.kind === '翻倒的推車' && o) { const y = o.position.y; this.fixes.push({ o, t: 0, run: (k) => { o.rotation.z = 1.25 * (1 - k); o.position.y = y - 0.42 * k; } }); calm('load'); }
    else if (s.kind === '招牌爭議' && o) { const a = o.rotation.y; this.fixes.push({ o, t: 0, run: (k) => { o.rotation.z = 0.16 * (1 - k); o.rotation.y = a + k * 1.57; } }); calm('chat'); }
    else if (s.kind === '搬家') calm('load');
    else if (s.kind === '畫牆的人' && o) { const g = shape((m) => { const c = '#3a2a30'; m.at(0.15, 0.75, 0.175, () => { m.face(Array.from({ length: 9 }, (_, i): [number, number, number] => [Math.cos((i / 9) * 6.283) * 0.055, 0.26 + Math.sin((i / 9) * 6.283) * 0.055, 0]), c); m.strip(0, 0.05, 0, 0.21, 0.035, 0.004, c); m.strip(0, 0.05, -0.06, -0.08, 0.03, 0.004, c); m.strip(0, 0.05, 0.06, -0.08, 0.03, 0.004, c); m.strip(-0.09, 0.1, 0.1, 0.2, 0.028, 0.004, c); }); }, 1, false); o.add(g); }
    else if (s.kind === '修牆' && o) { const g = shape((m) => { m.at(0.75, 1.25, -0.72, () => { const c = '#8a7a66'; m.face(Array.from({ length: 10 }, (_, i): [number, number, number] => [Math.cos((i / 10) * 6.283) * 0.05, Math.sin((i / 10) * 6.283) * 0.055, 0]), c); for (let i = 0; i < 5; i++) { const a = 0.5 + i * 0.53; m.strip(Math.cos(a) * 0.045, Math.sin(a) * 0.05, Math.cos(a) * (i ? 0.115 : 0.095), Math.sin(a) * (i ? 0.12 : 0.085), 0.021, 0.003, c); } }); }, 1, false); o.add(g); }
  }
  hero!: Hero;
  private readonly torches: { id: string; at: THREE.Vector3 }[] = [];
  private readonly ticks = new Map<string, number>();
  /** 街頭場景的聲音：琴聲、劈柴、敲打、口令。走近才聽得到。 */
  private bustle(dt: number): void {
    for (const s of this.city.scenes) {
      const d = Math.hypot(s.x - this.eye.x, s.z - this.eye.z), t = this.town;
      if (d > 30 || t.hour < s.from + 0.1 || t.hour >= s.to) continue;
      let k = (this.ticks.get(s.id) ?? 0) - dt;
      if (k <= 0) {
        const at = v(s.x, s.y + 1.1, s.z), n = Math.floor(t.time * 3.7 + s.x), play = (q: string, g: number, rate: number, next: number) => { this.hear(q, g, at, rate); k = next; };
        const cast = s.cast.filter((id) => { const r = this.resident(id); return Math.hypot(r.pos[0] - s.x, r.pos[2] - s.z) < 4; });
        if (!cast.length) k = 3;
        else if (s.kind === '街頭演奏') play(`lute-${[1, 3, 4, 2, 1, 2, 4, 3][Math.floor(t.time / 1.428) % 8]}`, 1.0, [1, 1.5, 1.125, 1.335][n % 4]!, 0.714);
        else if (s.kind === '磨刀攤') play('hit-metal', 0.35, 1.7, 1.1 + (n % 3) * 0.3);
        else if (s.kind === '劈柴') play('knock', 1, 0.62, 1.613);
        else if (s.kind === '修牆') play('knock', 0.7, 1.5, 0.75 + (n % 3) * 0.5);
        else if (s.kind === '守衛操練') { this.voice(s.cast[0]!, at.toArray(), 1); k = 3.6; }
        else if (s.kind === '翻倒的推車' || s.kind === '招牌爭議' || s.kind === '說書' || ['捉迷藏', '露天長桌', '木偶戲', '賣糖', '搬家', '理髮', '蟲鳴比賽'].includes(s.kind)) { const id = cast[n % cast.length]!; this.voice(id, this.resident(id).pos, 0.7); this.resident(id).talking = 1; k = 1.3 + (n % 4) * 0.6; }
        else k = 5;
      }
      this.ticks.set(s.id, k);
    }
  }

  // ---- 聲音 ----
  private sounds(): void {
    const t = this.town, l = this.loops, out = t.indoors ? 0 : 1, gap = t.room ? (t.doors.find((d) => d.id === (t.room!.id === 'inn' ? 'front' : t.room!.id))?.k ?? 0) : Math.max(0, ...t.doorsNear(this.eye.x, this.eye.z).map((d) => d.k)), day = 1 - this.air.night;
    this.inside += ((1 - out) - this.inside) * 0.12;
    this.sound.listen(this.eye.x, this.eye.y, this.eye.z, this.input.yaw, this.inside, gap);
    const pl = t.player, rush = pl.mode === 'glide' ? 0.35 + Math.min(0.6, Math.hypot(...pl.vel) * 0.035) : 0, high = Math.min(0.5, Math.max(0, this.eye.y - 16) * 0.012); l.wind?.((0.1 + t.wind * 0.5 + high + (t.outside ? 0.1 : 0)) * (1 - 0.8 * (this.hollows.inside ? 1 - this.hollows.light : 0)) + rush); const hid = this.hollows.inside ? 1 - this.hollows.light : 0; l.birds?.((0.3 * day * (1 - t.rain) * (1 - t.fog * 0.6)) * (1 - this.air.deep) * (1 - hid)); const quiet = t.room && t.room.id !== 'inn' ? 0.12 : 1;
    l.market?.((t.hour > 6.5 && t.hour < 20 ? 0.9 : 0.12) * (1 - t.rain * 0.5) * this.rite.swell * (t.outside ? 0.45 : 1)); l.brook?.(0.55 * Math.exp(-Math.max(0, Math.abs(this.eye.x - canal(this.eye.z)) - 3) / 9) * (t.indoors ? 0.3 : 1));
    l.crickets?.(0.85 * this.air.night * (1 - t.rain * 0.8) * (1 - this.air.deep) * (1 - hid));
    l.rain?.(t.rain * 0.55 * (1 - this.air.deep) * (1 - hid * 0.85)); l['rain-roof']?.(t.rain * 0.4 * this.inside); l.fire?.(1.1 + this.air.blaze); 
    const late = t.hour > 23 || t.hour < 7;
    l.crowd?.(quiet * this.rite.swell * (late ? 0.05 : 0.3 + 0.25 * this.air.night)); l.tune?.(late ? 0 : t.hour > 16.5 ? 0.62 : 0.28);
  }
  private voice(id: string, p: readonly number[], gain = 0.75): void {
    const rate = { heling: 1.04, muchuan: 0.72, zhudan: 0.82, yadou: 1.42, azhen: 0.78 }[id] ?? this.who.get(id)?.voice ?? 1;
    this.sound.at(`say-${1 + Math.floor(Math.random() * 4)}`, gain, [p[0]!, p[1]! + 1.4, p[2]!], rate * (0.96 + Math.random() * 0.08), this.indoor(p)).catch(() => {});
  }
  private indoor(p: readonly number[]): boolean { return this.town.roomAt(p[0]!, p[2]!, p[1]) !== null; }
  nameOf(id: string): string { return NAMES[id] ?? this.who.get(id)?.name ?? ''; }

  private react(e: TownEvent): void {
    if (e.at && Math.hypot(e.at[0] - this.eye.x, e.at[2] - this.eye.z) > 22 && e.type !== 'lamp') return;
    const s = (n: string, g: number, rate = 1) => { this.sound.at(n, g, e.at!, rate, this.indoor(e.at!)).catch(() => {}); };
    switch (e.type) {
      case 'door': s(e.on ? 'door-open' : 'door-close', 0.8); break;
      case 'sit': s('sit', 0.9); break;
      case 'land': case 'thud': if (!this.town.indoors && this.town.outside) { if (this.town.player.ground) this.eyeY = Math.min(this.eyeY, this.now.y + EYE - this.town.player.crouched * 0.5); this.duel.touchdown(this.town.player.fell); } else s(this.town.indoors ? 'step-wood-1' : 'step-dirt', 0.5); break;
      case 'jump': s('jump', 0.7, 0.94 + Math.random() * 0.12); break; case 'swoop': s('swoop', 0.9, 0.9 + Math.random() * 0.2); break;
      case 'sweep': s('sweep', 0.5, 0.9 + Math.random() * 0.2); break;
      case 'say': if (!this.chat || this.chat.id !== e.id) this.voice(e.id!, e.at!, 0.4); break;
      case 'lamp': s('lamp-on', e.on ? 0.9 : 0.5); break;
      case 'climb': case 'leap': case 'glide': case 'fold': case 'bounce': case 'puff': case 'gust': case 'splash': case 'tired': case 'weary': this.outing.react(e, v(...e.at!)); break;
      case 'dawn': this.turn(); this.ui.note(this.greet); break;
      case 'greet': {
        if (this.chat || this.motion) break;
        const c = this.who.get(e.id!);
        // 陌生人大多只是點點頭，熟人才會主動開口
        const old = c && this.social.memory(c); if (old) { this.voice(c.id, e.at!); this.remark = { id: c.id, text: old, t: 3.6 }; break; }
        if (c && Math.random() > 0.12 + Math.min(0.7, (this.purse.bond[c.id] ?? 0) * 0.2)) { if (Math.random() < 0.3) this.crowd.wave(c.id); break; }
        if (c) this.crowd.wave(c.id);
        const list = HAIL[e.id!] ?? [{ mood: 1, text: hail({ ...c!, job: c!.job }, this.scene(c!), Math.floor(Math.random() * 9)) }], k = list[Math.floor(Math.random() * list.length)]!;
        this.waves.set(e.id!, 1.9); const body = this.people.get(e.id!); if (body) body.mood = k.mood; this.resident(e.id!).talking = 1.1;
        this.voice(e.id!, e.at!); this.remark = { id: e.id!, text: k.text, t: 2.8 };
        break;
      }
      case 'excuse': this.voice(e.id!, e.at!); this.resident(e.id!).talking = 0.9; if (!this.chat) this.remark = { id: e.id!, text: EXCUSE[e.id!] ?? ['借過一下。', '不好意思，借過。', '讓讓，謝謝。'][Math.floor(Math.random() * 3)]!, t: 2.2 }; break;
    }
  }
  private resident(id: string) { return this.town.residents.find((r) => r.id === id)!; }

  /** 隨時間變化的小東西：鐘擺、鍋蓋、水桶、對話。 */
  private tend(dt: number): void {
    const c = this.cue;
    c.rang = Math.max(0, c.rang - dt); c.barrel = Math.max(0, c.barrel - dt);
    if (this.dry > 0) { this.dry -= dt; if (this.dry <= 0 && !this.chat) this.ui.talk('', ''); }
    c.bell *= Math.exp(-0.5 * dt);
    if (this.props.bell) this.props.bell.rotation.z = Math.sin(this.town.time * 4.2) * c.bell * 0.34;
    if (this.props.barrel) this.props.barrel.rotation.z = Math.sin(c.barrel * 9) * c.barrel * 0.07;
    this.props.lid!.rotation.x += (-c.chest * 1.75 - this.props.lid!.rotation.x) * Math.min(1, dt * 5);
    if (this.chat) {
      const r = this.resident(this.chat.id), d = Math.hypot(r.pos[0] - this.now.x, r.pos[2] - this.now.z);
      r.asked = 0.5; this.chat.t += dt;
      if (d > 3.2) this.endTalk();
    }
  }

  // ---- 眼前的目標 ----
  private targets(): Target[] {
    const t = this.town, out: Target[] = [], add = (id: string, use: string, pos: THREE.Vector3, go: () => void, range = 2.0, label = DEEDS[use]!.label) => out.push({ id, use, label, pos, range, go });
    const px = this.now.x, pz = this.now.z, far = (a: number, b: number) => Math.abs(a - px) > 3.6 || Math.abs(b - pz) > 3.6;
    for (const d of t.doorsNear(px, pz)) { const closed = !d.open; add(d.id, 'door', v(d.mid[0], d.mid[1] + 1.05, d.mid[2]), () => this.door(d.id, v(...d.mid)), 1.9, closed ? '推開' : '關上'); }
    if (t.player.seat === null) t.seats.forEach((s, i) => { if (!s.by && !far(s.pos[0], s.pos[2])) add(s.id, 'sit', v(s.pos[0], s.pos[1] + 0.06, s.pos[2]), () => { t.sit(i); this.mark('sit'); const a = (s.yaw * Math.PI) / 180; this.input.yaw = a + Math.PI; }, 2.0); });
    this.affair(add); this.social.targets(this.at, add); for (const q of [...this.rite.reach(this.at), ...this.nooks.reach(this.at), ...this.doings.reach()]) add(q.id, 'scene', q.pos, q.go, q.range, q.label);
    for (const q of this.outing.spots(this.at)) add(q.id, 'scene', q.pos, q.go, q.range, q.label);
    const affair = this.happen.now;
    for (const r of t.residents) { if (far(r.pos[0], r.pos[2]) || r.away || (affair?.who === r && ((affair.stage === 'wait' && (affair.kind === 'race' || affair.kind === 'lost')) || affair.stage === 'choice'))) continue; const h = r.life.tall * (r.seated ? 0.72 : 0.84); add(r.id, 'talk', v(r.pos[0], r.pos[1] + h, r.pos[2]), () => this.say(r.id), 2.7, r.act === 'sleep' ? `叫醒${this.nameOf(r.id)}` : this.nameFor(r.id)); }
    if (this.parcel && !this.parcel.room) { const r = this.resident(this.parcel.to); if (r.away && !far(r.pos[0], r.pos[2])) { const at = v(r.pos[0], r.pos[1] + 1.3, r.pos[2]); add('parcel', 'errand', at, () => { this.hear('knock', 1, at); this.trade.leave(`門開了一條縫，${this.nameOf(r.id)}把東西接進去，遞出`); }, 2.8, '敲門交出包裹'); } }
    add('cat', 'pet', this.cat.at.clone().add(v(0, 0.16, 0)), () => this.pet(), 1.95, '摸橘子');
    for (const s of this.map.spots) {
      if (s.kind !== 'thing' || far(s.pos[0], s.pos[2]) || (s.use === 'chest' && this.cue.chest > 0)) continue;
      const pos = v(...s.pos);
      if (s.use === 'ring') pos.y -= 1.0; if (s.use === 'draw') pos.y -= 0.3;
      add(s.id!, s.use!, pos, () => this.deed(s, pos), s.use === 'notice' ? 4 : s.use === 'ring' ? 2.9 : s.use === 'landmark' ? 3.6 : 2.9, s.use === 'lamp' ? (this.air.bedlamp > 0.5 ? '吹熄燈' : '點燈') : s.use === 'landmark' ? `細看${this.city.landmarks.find((k) => `mark#${k.id}` === s.id)!.name}` : undefined);
    }
    for (const s of this.city.scenes) {
      if (far(s.x, s.z) || t.hour < s.from || t.hour >= s.to || t.rain > 0.5) continue;
      const h = HELP[s.kind]!, near = s.cast.some((id) => { const r = this.resident(id); return Math.hypot(r.pos[0] - s.x, r.pos[2] - s.z) < 4.2; }), at = v(s.x, s.y + 0.8, s.z);
      if (this.seen.has(s.id) && !this.helped.has(s.id) && near) add(s.id, 'help', at, () => this.lend(s), 3.6, h.label);
      else add(s.id, 'scene', at, () => { const all = SCENES.find((q) => q.kind === s.kind)!.lines; this.ui.note(this.helped.has(s.id) ? h.after : all[(t.day + this.cue.sips++) % all.length]!, 0); this.seen.add(s.id); this.mark('scene'); }, 3.6, `看看${s.kind}`);
    }
    if (this.props.badge!.visible) add('badge', 'badge', this.props.badge!.position.clone(), () => this.badge(), 2);
    return out;
  }
  private nameFor(id: string): string { const c = this.who.get(id); return !c ? `和${NAMES[id]}說話` : this.purse.met[id] ? `和${c.name}說話` : `和${{ child: '孩子', climber: '登環者' }[c.job as string] ?? JOB_NAMES[c.job]}說話`; }
  private focus(live: boolean): void {
    this.target = null;
    if (live && !this.motion && !this.chat) {
      const f = this.stage.camera.getWorldDirection(v()), d = v();
      const near: { q: Target; score: number }[] = []; if (this.skipAt.distanceTo(this.now) > 0.8) this.skip = 0;
      for (const q of this.targets()) {
        d.copy(q.pos).sub(this.eye);
        const len = d.length();
        if (len > q.range || this.town.walled([this.eye.x, this.now.y + 0.6, this.eye.z], [q.pos.x, Math.max(q.pos.y, this.now.y + 0.6), q.pos.z]) && q.use !== 'door' && q.use !== 'knock') continue;
        const off = Math.acos(THREE.MathUtils.clamp(d.dot(f) / len, -1, 1)), cone = (q.use === 'notice' ? 0.5 : 0.3) + 0.16 / Math.max(len, 0.5);
        const score = off / cone + len * 0.06 + (q.use === 'sit' ? 0.12 : q.use === 'shop' || q.use === 'notice' ? -0.1 : q.id.startsWith('beat:') || q.id.startsWith('letter:') ? 0.2 : 0);
        if (off < cone && score < 1) near.push({ q, score });
      }
      if (near.length) { near.sort((a, b) => a.score - b.score); this.target = near[((this.skip % near.length) + near.length) % near.length]!.q; }
    }
    this.ui.prompt(this.chat ? (this.chat.line < this.chat.talk.text.length - 1 ? '繼續' : '結束') : (this.offer && this.target?.id === this.offer.id ? null : this.target?.label) ?? (this.offer ? this.offer.label : this.town.player.seat !== null && !this.motion ? '站起來' : ''));
  }
  use(click = false): void {
    if (this.chat) { this.nextLine(); return; }
    if (this.prowl.armed && !this.target) { if (!this.prowl.foes) this.prowl.sheath(); return; }
    if (this.motion) return;
    if (this.offer && (!this.target || this.target.id === this.offer.id)) { const go = this.offer.go; this.offer = null; go(); return; }
    if (this.target) this.target.go();
    else if (this.town.player.seat !== null) this.town.sit(null);
    else if (click && this.town.outside && this.town.player.mode === 'walk') this.blade();
  }
  /** 拔劍或收劍。城裡不行。 */
  blade(): void {
    // 剛被逼著拔劍時，手快按到的那一下不算收劍
    if (this.prowl.armed) { if (this.prowl.foes && this.prowl.out < 2.5) return; this.prowl.sheath(); return; }
    if (!this.town.outside && !this.prowl.armed) this.social.manners.sword();
    if (!this.town.outside) { this.ui.note('城裡不拔劍。守衛的眼睛比劍快。', 0); return; }
    if (this.motion || this.chat) return;
    this.prowl.draw();
  }
  private deep!: DeepView; private stormview!: StormView; private songview!: SongView; private spireview!: SpireView; private wardenview!: WardenView; private oldview!: OldView; private inStreet = false; private readonly dewGone = new Set<string>(); private soaked = false;
  happen!: Happen; private roadview!: RoadView; private readonly aided = new Set<string>(); private letters = 0;
  /** 路上的事有了動靜：變成聲音、一句話，或是一筆人情。 */
  private road(): void {
    for (const { cue, h } of this.happen.said.splice(0)) {
      const s = ROAD[h.kind]!, one = (a: readonly string[] | undefined): string => a?.length ? a[h.seed % a.length]! : '', at = v(h.x, this.town.ground.height(h.x, h.z, 400) + 1.3, h.z), id = h.who?.id;
      switch (cue) {
        case 'call': if (s.call.length) this.ui.note(one(s.call)); if (id) this.voice(id, [at.x, at.y, at.z], 2.2); else if (h.kind === 'letter') this.hear('page', 0.8, at); if (h.kind === 'calf') this.hear('meow', 1.4, at, 1.5); break;
        case 'near': if (id) this.remark = { id, text: one(s.ask), t: 2.6 }; break;
        case 'step': this.ui.note(s.step![Math.min(h.work - 1, s.step!.length - 1)]!); break;
        case 'word': if (id) { this.remark = { id, text: s.word![(h.seed + this.words++) % s.word!.length]!.replace(/[「」]/g, ''), t: 4 }; this.voice(id, this.resident(id).pos, 0.9); } break;
        case 'go': if (h.kind === 'race') { this.hear('bell', 1, this.eye, 1.4); this.ui.call('跑！'); } else if (h.kind === 'thief') { this.hear('lid', 1, at, 1.4); this.ui.note('滾甲獸捲著包袱跑了。追上牠！'); } else if (h.kind === 'lost') this.ui.note(`往${h.goalName}走，他會跟著你。`); break;
        case 'caught': this.hear('push', 0.9, this.eye); this.ui.note('抓到了。包袱在你手上，失主還在原地等。'); break;
        case 'won': case 'kept': {
          if (h.kind === 'letter') { const q = LETTERS[this.letters++ % LETTERS.length]!; this.hear('page', 0.9, this.eye); this.ui.page('沒有署名的信', q); this.mark('letter'); break; }
          const pay = cue === 'kept' ? 9 : s.pay; if (pay) { this.purse.earn(pay, this.purse.odd(`road-${h.kind}`)); this.hear('coin', 0.9, this.eye); }
          this.ui.note(one(cue === 'kept' ? s.kept : s.won) + (pay ? ` 你得到 ${pay} 枚銅葉。` : ''));
          if (id) { this.purse.warm(id, cue === 'kept' ? -2 : 3); this.purse.meet(id); if (cue === 'won') { this.voice(id, this.resident(id).pos, 1); this.crowd.wave(id); } }
          if (cue === 'won') { this.aided.add(s.name); this.mark('road'); if (h.kind === 'calf') this.mark('friend'); } break;
        }
        case 'missed': if (h.met) this.ui.note(one(s.missed)); break;
      }
    }
  }
  private words = 0;
  /** 眼前這件事可以做什麼。 */
  private affair(add: (id: string, use: string, pos: THREE.Vector3, go: () => void, range?: number, label?: string) => void): void {
    const h = this.happen.now; if (!h) return; const s = ROAD[h.kind]!, y = (x: number, z: number) => this.town.ground.height(x, z, this.now.y + 1), w = h.who;
    if (h.kind === 'stuck' && h.stage === 'wait') add('road', 'road', v(h.x - Math.sin(h.yaw) * 0.9, y(h.x, h.z) + 0.8, h.z - Math.cos(h.yaw) * 0.9), () => { const fwd = this.stage.camera.getWorldDirection(v()).setY(0).normalize(), p = this.near(v(h.x, y(h.x, h.z) + 0.85, h.z)); this.start({ time: 1.7, cues: [{ at: 0.5, run: () => this.hear('push', 1, p) }, { at: 1.3, run: () => this.happen.help() }], move: (t) => { const o = p.clone().addScaledVector(fwd, Math.sin(Math.min(1, t / 1.3) * Math.PI) * 0.16); return { r: o.clone().add(this.side(0.2)), l: o.add(this.side(-0.2)), curl: 0.15 }; } }); }, 3, s.label);
    else if (h.kind === 'calf' && h.work < 3) { const p = v(h.x, y(h.x, h.z) + 0.45, h.z); add('road', 'road', p, () => this.tap(this.near(p), 1.3, () => { this.hear('sweep', 0.8, p); this.happen.help(); }, 0.8, true, 0.6), 2.8, s.label); }
    else if (h.kind === 'letter' && h.stage === 'wait') { const p = v(h.x, y(h.x, h.z) + 0.5, h.z); add('road', 'road', p, () => this.tap(this.near(p), 0.8, () => this.happen.help()), 2.4, s.label); }
    else if (w && (h.kind === 'race' || h.kind === 'lost') && h.stage === 'wait') { const p = v(w.pos[0], w.pos[1] + w.life.tall * 0.8, w.pos[2]); add('road', 'road', p, () => { this.chat = { id: w.id, talk: { mood: 1, text: s.ask }, line: -1, t: 0 }; w.asked = 0.5; this.agree = () => this.happen.help(); this.nextLine(); }, 3, s.label); }
    else if (w && h.stage === 'choice') { const p = v(w.pos[0], w.pos[1] + w.life.tall * 0.72, w.pos[2]); add('road', 'road', p, () => this.tap(this.near(p), 1, () => this.happen.settle(false)), 2.8, '把包袱還給他'); }
  }
  private agree: (() => void) | null = null;
  private flew = false; private out = false; private down = 0; private drop: { at: V3; coins: number; o: THREE.Group } | null = null;
  /** 狼群走一步，並把牠們的動靜變成聲音與畫面。 */
  private hunt(d: number, raw: Input | null): void {
    const w = this.prowl, t = this.town; w.sight = this.input.yaw + Math.PI;
    const was = w.armed, e = w.step(d, raw); const at = (p: V3) => v(p[0], p[1] + 1, p[2]);
    for (const s of w.said.splice(0)) switch (s.type) {
      case 'draw': if (this.chat) this.endTalk(); this.ui.unsay('wolf'); this.duel.armed(true); break;
      case 'sheath': this.duel.armed(false); this.now.set(...t.player.pos); this.prev.copy(this.now); this.eyeY = this.stage.camera.position.y; break;
      case 'notice': this.hear('growl', 1.3, at(s.at), 0.9); if (!this.outing.taught('wolf')) { this.outing.teach('wolf'); this.ui.note(fill(this.input.touch ? '狼看見你了。點{draw}迎戰，或點{crouch}慢慢退開。' : '狼看見你了。按 {draw} 拔劍迎戰，或按住 {crouch} 蹲低慢慢退開。', this.set, this.input.touch), 3, 'wolf'); } break;
      case 'wake': this.ui.call('數輪者'); setTimeout(() => this.ui.note(WARDEN_SAY.wake), 1500); this.hear('warden-groan', 2.4, at(s.at), 0.85); this.sound.warm(['warden-draw', 'warden-sweep', 'warden-slam', 'warden-step', 'warden-groan', 'warden-roll']).catch(() => {}); break;
      case 'bruise': this.sound.play('oof', 0.8).catch(() => {}); document.getElementById('hurt')!.style.opacity = '0.7'; if (!this.bruised) { this.bruised = true; setTimeout(() => this.ui.note('摔得不輕，過一會兒就好。下次記得在半空張開葉翼。'), 700); } break;
      case 'howl': this.hear('howl', 2.6, at(s.at), 0.92 + Math.random() * 0.14); break;
      case 'hunt': this.hear('growl', 1.6, at(s.at), 0.75); break;
      case 'leave': if (s.pack!.loot) this.spoils(s.pack!, true); else if (was || this.prowl.calm < 1) this.ui.note(was ? '牠們退回去了。' : '牠們不追了。'); break;
      case 'cleared': this.spoils(s.pack!); break;
    }
    for (const q of e) if (q.type === 'boss') this.giant(q.word!, v(...q.at!)); else if (q.id === w.warden.id) { if (q.type === 'hit') this.wardenview.flash = 1; else if (q.type === 'parry') setTimeout(() => this.ui.note(WARDEN_SAY.broken), 500); }
    for (const q of e) { const n = q.type === 'hit' ? 1 : q.type === 'parry' ? 3 : q.type === 'evade' ? 2 : q.type === 'kill' ? 3 : 0; if (n) this.outing.train('sword', n); }
    if (this.prowl.armed) this.duel.step(e); else if (e.length) this.duel.hear(e);
    this.crew.hear(e); this.duel.sync(w.packs.flatMap((k) => (Math.hypot(k.x - this.now.x, k.z - this.now.z) < 150 ? k.wolves : [])));
    if (this.drop && this.drop.o.position.distanceTo(this.now) < 1.6 && !this.down) { const back = this.port.view().held; this.port.tell({ id: this.purse.odd('back'), k: 'back', ref: 'place:town.corner' }); this.hear('coin', 1, this.eye); this.ui.note(back ? `撿回 ${back} 枚銅葉。` : '袋子是空的，底下破了一個洞。'); this.root.remove(this.drop.o); this.drop = null; this.store(); }
    const sore = !w.armed && t.outside && w.arena.player.hp < 99; if (sore !== this.sore) { this.sore = sore; document.body.classList.toggle('sore', sore); }
    this.now.set(...t.player.pos);
  }
  private heard9 = false;
  /** 數輪者的動靜：聲音、震動與他說的話。 */
  private giant(word: string, at: THREE.Vector3): void {
    const d = at.distanceTo(this.eye), near = Math.max(0, 1 - d / 26), g = this.prowl.warden, say = (s: string, ms = 0) => setTimeout(() => this.ui.note(s), ms), thud = (k: number) => this.duel.quake(k * near);
    switch (word) {
      case 'tap': if (d < 60) this.hear('hit-wood', 1.4, at, 0.62); if (d < 24 && !this.heard9) { this.heard9 = true; say(WARDEN_SAY.hear); } break;
      case 'step': this.hear('warden-step', 1.5, at, 0.92 + Math.random() * 0.16); thud(0.25); break;
      case 'warn': this.hear('warden-draw', 1.9, at, 0.92 + Math.random() * 0.16); break;
      case 'whoosh': this.hear('warden-sweep', 2, at, 0.95 + Math.random() * 0.1); break;
      case 'slam': this.hear('warden-slam', 2.4, at, 0.94 + Math.random() * 0.12); thud(1); break;
      case 'count': this.hear('bell-big', 1.5, at, 0.8); this.hear('growl', 1.3, at, 0.5); this.how9('count', WARDEN_SAY.count); break;
      case 'burst': this.wardenview.spike(); this.hear('shatter', 1.6, this.eye, 0.55); this.hear('hit-wood', 1.6, this.eye, 0.5); this.duel.quake(0.7); break;
      case 'curl': this.hear('warden-groan', 1.9, at, 1.25); break;
      case 'roll': for (let i = 0; i < 4; i++) setTimeout(() => { if (g.state === 'roll') this.hear('warden-roll', 1.9, v(...g.pos), 1 + i * 0.05); }, i * 1500); break;
      case 'dizzy': this.hear('warden-slam', 1.6, at, 0.75); thud(0.8); say(WARDEN_SAY.broken, 300); break;
      case 'crack': this.hear('shatter', 1.6, at, 0.8); this.hear('warden-groan', 2.2, at); this.ui.call(g.phase === 1 ? '年輪裂開了' : '最後一圈'); say(WARDEN_SAY.phase[g.phase - 1]!, 1400); break;
      case 'forget': say(WARDEN_SAY.forget); break;
      case 'kneel': this.hear('warden-slam', 2, at, 0.62); this.hear('warden-groan', 2, at, 0.8); this.hear('bell-big', 1.8, at, 0.4); say(WARDEN_SAY.kneel, 1500); setTimeout(() => this.prowl.sheath(), 1800); break;
      case 'number': { const n = g.tally; this.hear('hit-wood', 1.4, at, 0.62); for (let i = 0; i < 3; i++) setTimeout(() => this.chime('bell', [0, 3, 7, 10, 12][n - 1]! + i * 12 - 12, 1.3 - i * 0.3, at), i * 120); say(WARDEN_SAY.numbers[n - 1]!); break; }
      case 'peace': this.town.aloft = true; this.outing.save(); this.mark('warden'); this.purse.earn(120, 'ever:warden', 'foe:warden'); this.port.tell({ id: 'ever:warden-peace', k: 'spare', ref: 'foe:warden' }); this.outing.train('sword', 30); this.hear('bell-big', 2.4, this.eye, 0.5); this.ui.call('三百一十二圈'); say(WARDEN_SAY.peace, 1200); say(WARDEN_SAY.after, 7600); say('他從木牌裡翻出一把銅葉給你。一百二十枚，每一枚都很舊。', 13000); break;
    }
  }
  private readonly once9 = new Set<string>();
  private how9(k: string, s: string): void { if (this.once9.has(k)) return; this.once9.add(k); this.ui.note(s); }
  /** 打贏之後留下的東西。 */
  private spoils(k: Pack, driven = false): void {
    const n = k.loot, old = k.fang ? k.den.old : undefined, den: daily.Ref = `place:den.${k.den.id}`; k.loot = 0; k.fang = false; if (!n) { this.ui.call('狼群散了'); this.outing.save(); return; } this.purse.gain('mane', n, this.purse.odd(`mane-${k.den.id}`), den); if (old) { this.purse.gain('fang', 1, this.purse.odd(`fang-${k.den.id}`), den); this.port.tell({ id: this.purse.odd(`fell-${k.den.id}`), k: 'fell', ref: `foe:old.${k.den.id}` }); }
    this.outing.save(); this.mark('wolves'); if (old) this.mark('buried'); this.hear('bell', 0.5, this.eye, 0.8);
    this.ui.call(old ? `${old}倒下了` : driven ? '牠們退了' : '狼群散了'); setTimeout(() => this.ui.note(`撿到 ${n} 束鬃毛${old ? '，還有一顆老狼牙' : ''}。${driven ? '剩下的帶著傷跑不快，追得上。' : '城裡的裁縫和鐵匠會收。'}`), 1600);
  }
  /** 掉在野外的錢袋。 */
  private spill(at: V3, coins: number): void { const o = shape((m) => { m.lathe([[0.001, 0], [0.16, 0.02], [0.2, 0.14], [0.09, 0.27], [0.12, 0.33], [0.001, 0.31]], '#a8643c', 9); m.at(0, 0.2, 0, () => m.lathe([[0.13, 0], [0.13, 0.04], [0.001, 0.05]], '#ffcf60', 9, 1, 1, 'glow')); for (const s of [-1, 1]) { const q: [number, number, number][] = [[-0.05, 0.3, 0], [0.05, 0.3, 0], [0, 6, 0]]; m.face(s > 0 ? q : [...q].reverse(), '#ffd070', 0, 'glow'); } }, 9, true); o.position.set(...at); this.root.add(o); this.drop = { at, coins, o }; }
  /** 倒下：在最近的營火邊醒來，掉在原地的銅葉要自己回去撿。 */
  fall(): void {
    if (this.down) return;
    this.down = 1; const at = [...this.town.player.pos] as V3, lost = Math.floor(this.purse.coins / 2);
    setTimeout(() => document.body.classList.add('dark'), 900);
    if (at[1] > 400) { setTimeout(() => { const q = this.spireview.spots[5]!; this.prowl.sheath(); this.prowl.arena.revive(100); this.place([q.x, q.y + 0.2, q.z], q.yaw + Math.PI, 0); document.body.classList.remove('dark'); this.down = 0; setTimeout(() => this.ui.note(WARDEN_SAY.fall), 1200); }, 2300); return; }
    setTimeout(() => {
      const c = [...this.city.outland.camps].sort((a, b) => Math.hypot(a.x - at[0], a.z - at[2]) - Math.hypot(b.x - at[0], b.z - at[2]))[0]!, x = c.x + 2.4, z = c.z + 2.4;
      if (this.drop) this.root.remove(this.drop.o); this.drop = null;
      if (lost) { this.port.tell({ id: this.purse.odd('down'), k: 'down', ref: 'place:town.corner' }); this.spill(at, lost); }
      this.prowl.sheath(); this.prowl.arena.revive(60); { const h = this.town.hour; if (h < 4 && h + 2 >= 4) { this.town.day++; this.turn(); } this.town.hour = (h + 2) % 24; } this.place([x, this.city.map.land!(x, z), z], Math.atan2(2.4, 2.4));
      document.body.classList.remove('dark'); this.down = 0; this.haven = { pos: [...this.town.player.pos], yaw: this.input.yaw }; this.store();
      setTimeout(() => this.ui.note(lost ? `有人把你拖回了${c.name}的火邊。你掉了 ${lost} 枚銅葉，還在原來的地方。` : `有人把你拖回了${c.name}的火邊。`), 1200);
    }, 2300);
  }
  /** 拔劍時的鏡頭與雙手交給戰鬥畫面。 */
  private guard(dt: number, a: number): void {
    const cam = this.stage.camera; this.hero.root.visible = true; this.at.copy(this.duel.view(dt, a)); this.eye.copy(cam.position); this.eyeY = cam.position.y; this.sit = this.cling = 0; this.phase = Math.floor(this.hero.phase * 2);
    for (const s of ['l', 'r'] as const) this.hands[s].k = 0;
    const r = cam.rotation.clone(); this.outing.update(dt, this.at, this.eye); cam.rotation.copy(r); cam.updateMatrixWorld();
  }
  prowl!: Prowl; duel!: Duel;
  private mark(k: string): void {
    if (this.done.has(k)) return;
    this.done.add(k);
    try { localStorage.setItem(KEY, JSON.stringify([...this.done])); } catch { /* 無法儲存時只保留到離開 */ }
    this.ui.found(this.done.size, Object.keys(DEEDS).length, DEEDS[k]!.name);
  }

  // ---- 聽見別人聊天 ----
  private readonly bubbles: HTMLElement[] = []; private readonly scripts = new WeakMap<Chat, string[]>();
  /** 路人隨口說的一句話，浮在他頭上。 */
  private remark: { id: string; text: string; t: number } | null = null;
  /** 走近正在聊天的人，對話會浮在說話的人頭上。 */
  private overhear(dt: number): void {
    if (this.remark && (this.remark.t -= dt) < 0) this.remark = null;
    if (!this.bubbles.length) for (let i = 0; i < 2; i++) { const p = document.createElement('p'); p.className = 'hush'; p.hidden = true; document.getElementById('hud')!.append(p); this.bubbles.push(p); }
    const t = this.town, far = this.low ? 5 : 6.5, cam = this.stage.camera, w = innerWidth, h = innerHeight;
    const gs = this.outing.speech, sprite = gs ? [{ r: { pos: gs.at.toArray() as V3, life: { tall: 0 }, id: '' }, say: () => gs.text, own: false, d: 0 }] : [];
    const said = this.remark && !this.chat && !this.motion ? [{ r: this.resident(this.remark.id), say: () => this.remark!.text, own: false, d: 0 }] : [];
    const heard2 = this.chat || this.motion ? [] : t.chats.filter((c) => c.turn >= 0 && c.turn < TURNS && (c.turn % 2 ? c.b : c.a).id !== this.remark?.id).map((c) => { const r = c.turn % 2 ? c.b : c.a; return { say: () => this.lines(c)[c.turn]!, own: true, r, d: Math.hypot(r.pos[0] - this.now.x, r.pos[2] - this.now.z) }; }).filter((q) => q.d < far && !t.walled(t.player.pos, q.r.pos)).sort((a, b) => a.d - b.d);
    const list = [...sprite, ...said, ...heard2];
    this.bubbles.forEach((el, i) => {
      const q = this.low && i ? undefined : list[i], at = q && v(q.r.pos[0], q.r.pos[1] + q.r.life.tall + 0.24, q.r.pos[2]).project(cam);
      if (!q || !at || at.z > 1 || Math.abs(at.x) > 0.95) { el.hidden = true; return; }
      const say = q.say();
      if (el.textContent !== say) el.textContent = say;
      el.hidden = false; if (q.own) this.mark('hush');
      const half = Math.min(w * 0.3, 20 + say.length * 8.5), x = THREE.MathUtils.clamp(((at.x + 1) / 2) * w, half + 8, w - half - 8), y = THREE.MathUtils.clamp(((1 - at.y) / 2) * h, 104, h * 0.62);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      el.style.opacity = String(Math.min(1, (far - q.d) * 0.9 + 0.15));
    });
  }
  private lines(c: Chat): string[] {
    let s = this.scripts.get(c);
    if (!s) { const k = this.news.shared(c.a.id, c.b.id, this.stamp, c.seed); if (k) { s = NEWS_CHAT[k]![Math.floor(c.seed / 100) % NEWS_CHAT[k]!.length]!; this.scripts.set(c, s); this.mark('news'); } }
    if (!s) {
      const a = this.who.get(c.a.id)!, b = this.who.get(c.b.id)!, t = this.town, all = [...this.who.values()], other = this.who.get(a.friend), who = other && other !== b ? other : all[c.seed % all.length]!;
      s = gossip({ a, b, kin: a.kin.includes(b.id), hour: t.hour, rain: t.rain, fog: t.fog, wind: t.wind, feast: feastOf(t.day), helped: [...this.aided, ...new Set([...this.helped].map((id) => this.city.scenes.find((q) => q.id === id)?.kind).filter((q) => q !== undefined))], who: who.name, craft: JOB_NAMES[who.job]!, shop: this.city.rooms[1 + (c.seed % (this.city.rooms.length - 1))]!.name, street: STREETS[c.seed % STREETS.length]!.name }, c.seed, this.social.heard);
      this.social.heard.add(s[1]! + s[2]!); if (this.social.heard.size > 60) this.social.heard.delete(this.social.heard.values().next().value!);
      this.scripts.set(c, s);
    }
    return s;
  }

  // ---- 對話 ----
  private say(id: string): void {
    const r = this.resident(id), t = this.town, n = this.heard.get(id) ?? 0;
    const c = this.who.get(id); if (r.act === 'sleep') { this.social.rouse(r); return; }
    if (this.parcel && !this.parcel.room && this.parcel.to === id) { this.trade.deliver(id); return; }
    { const mate = this.crew.company.get(id), q = this.rite.says(id) ?? this.doings.says(id, this.purse.met[id] ?? 0); if (!q && mate) { this.crew.talk(mate); return; } if (q) { if (q.text.length) { this.purse.meet(id); this.mark('talk'); r.hail = 240; this.agree = q.done ?? null; this.tell(id, q.mood, q.text); } return; } }
    if (id === 'zhudan' && this.outing.deeds.has('hat') && this.outing.once('hat-back')) { this.chat = { id, talk: { mood: 1, text: HAT_BACK.text }, line: -1, t: 0 }; r.hail = 75; r.asked = 0.5; this.agree = () => { this.purse.earn(20, 'ever:hat-back', 'person:zhudan'); this.hear('coin', 0.8, this.eye); this.ui.note(HAT_BACK.note); }; this.mark('talk'); this.nextLine(); return; }
    const live = this.happen.now;
    if (c && live?.who === r && (live.stage === 'wait' || live.stage === 'busy') && ROAD[live.kind]!.ask.length) { this.chat = { id, talk: { mood: 6, text: live.kind === 'lost' ? [ROAD.lost!.word![this.words++ % ROAD.lost!.word!.length]!.replace(/[「」]/g, '')] : ROAD[live.kind]!.ask }, line: -1, t: 0 }; r.asked = 0.5; this.nextLine(); return; }
    if (r === t.keeper) { this.chat = { id, talk: { mood: 1, text: KEEPER[(this.purse.met[id] ?? 0) % KEEPER.length]! }, line: -1, t: 0 }; this.purse.meet(id); r.asked = 0.5; this.mark('keeper'); this.nextLine(); return; }
    if (c && this.town.yesterday.truth && !this.news.has('beast') && ['scholar', 'elder', 'lampkeeper'].includes(c.job)) {
      this.chat = { id, talk: { mood: 3, text: NEWS_FIRST.text }, line: -1, t: 0 }; r.hail = 240; r.asked = 0.5; this.agree = () => { this.spread('beast'); this.news.tell(id, 'beast'); this.mark('spread'); this.ui.note(NEWS_FIRST.note); }; this.nextLine(); return;
    }
    const fresh = c ? this.news.fresh(id, this.stamp) : null;
    if (c && fresh) { const l = NEWS_TALK[fresh]!, own = l[c.job], q = own ?? l.any; this.news.tell(id, fresh); this.purse.meet(id); this.keep(); this.chat = { id, talk: { mood: fresh === 'bright' || fresh === 'street' ? 1 : 3, text: q[Number(id.slice(1)) % q.length]! }, line: -1, t: 0 }; r.hail = 240; r.asked = 0.5; this.mark('news'); this.mark('talk'); this.nextLine(); return; }
    if (c) {
      const way = this.outing.rumor(c.job, this.purse.met[id] ?? 0, Number(id.slice(1))), talk = way ? { mood: 0, text: way.say } : converse(c, { ...this.scene(c), act: r.act, today: r.task?.out || c.today === '提燈隊伍' ? c.today : null, memory: this.social.memory(c) }, Number(id.slice(1)));
      if (way) this.telling = way;
      this.purse.meet(id);
      this.chat = { id, talk, line: -1, t: 0 }; r.hail = 240; r.asked = 0.5;
      this.mark('talk'); this.nextLine();
      return;
    }
    const late = t.hour >= 20 || t.hour < 5, fits = (q: Talk) => !q.when || (q.when === 'badge' && this.cue.badge && !this.heard.has(`${id}-badge`)) || (q.when === 'rang' && this.cue.rang > 0) || (q.when === 'rain' && t.rain > 0.3) || (q.when === 'fog' && t.fog > 0.4) || (q.when === 'wind' && t.wind > 0.7) || (q.when === 'night' && late) || (q.when === 'early' && t.hour >= 5 && t.hour < 9.5) || (q.when === 'dusk' && t.hour >= 16.5 && t.hour < 20) || (q.when === 'day' && !late);
    const list = TALK[id]!, asleep = r.act === 'nap' && r.seated;
    const pick = asleep && list.some((q) => q.when === 'nap') ? list.find((q) => q.when === 'nap')! : (() => { const ok = list.filter((q) => q.when !== 'nap' && fits(q)), first = ok.find((q) => q.when === 'badge' || q.when === 'rang'); return first && !(first.when === 'rang' && n % 2) ? first : ok.filter((q) => q.when !== 'badge')[n % ok.filter((q) => q.when !== 'badge').length]!; })();
    if (pick.when === 'badge') this.heard.set(`${id}-badge`, 1);
    this.heard.set(id, n + 1);
    this.chat = { id, talk: pick, line: -1, t: 0 };
    r.hail = 75; r.asked = 0.5;
    this.mark('talk');
    this.nextLine();
  }
  private nextLine(): void {
    const c = this.chat!, r = this.resident(c.id);
    if (c.line >= 0 && c.t < 0.3) return;
    c.line++; c.t = 0;
    const text = c.talk.text[c.line];
    if (text === undefined) { this.endTalk(); return; }
    const body = this.people.get(c.id) ?? this.crowd.get(c.id);
    if (body) body.mood = c.talk.mood;
    r.talking = text.startsWith('……') ? 0 : Math.min(3.2, 0.5 + text.length * 0.075);
    if (r.talking) this.voice(c.id, r.pos);
    this.ui.talk(this.nameOf(c.id), text);
  }
  /** 說完話之後，可以送對方東西。 */
  private afterTalk(id: string): void { const ask = this.crew.invite(id); if (ask) { this.offer = { id, t: 8, ...ask }; return; } if (!Object.keys(this.purse.bag).length || this.now.distanceTo(v(...this.resident(id).pos)) > 3) return; this.offer = { id, t: 6, label: `送東西給${this.nameOf(id)}`, go: () => this.gift(id) }; }
  private offer: { id: string; t: number; label: string; go: () => void } | null = null;
  private telling: Rumor | null = null;
  private endTalk(): void { if (this.telling) { this.outing.write(this.telling); this.telling = null; } if (this.chat && this.chat.line >= this.chat.talk.text.length) this.afterTalk(this.chat.id); const c = this.chat; this.chat = null; if (this.agree) { const go = this.agree; this.agree = null; if (c && c.line >= c.talk.text.length) go(); } if (c) { const r = this.resident(c.id); r.asked = 0; r.talking = 0; } this.ui.talk('', ''); }
  private scene(c: Citizen): Scene {
    const t = this.town, r = t.rng;
    return { hour: t.hour, rain: t.rain, fog: t.fog, wind: t.wind, bond: this.purse.bond[c.id] ?? 0, times: this.purse.met[c.id] ?? 0, parcel: this.parcel?.item ?? null, badge: this.cue.badge, name: (id) => this.nameOf(id), kind: (id) => JOB_NAMES[this.who.get(id)?.job ?? 'elder']!, shop: () => r.pick(this.city.rooms.slice(1)).name, street: this.streetAt(), out: this.town.outside ? (this.city.outland.camps.some((q) => Math.hypot(q.x - this.now.x, q.z - this.now.z) < 12) ? 'camp' : 'road') : undefined };
  }
  // ---- 消息 ----
  readonly news = new News();
  private get stamp(): number { return this.town.day * 24 + this.town.hour; }
  private spread(k: Tale): void { if (this.news.learn(k, this.stamp)) this.keep(); }
  private newsT = 0;
  /** 城外的改變傳進城裡；北門邊等牠回來的燈，知道的人越多掛得越多。 */
  private gazette(dt: number): void {
    this.newsT -= dt; if (this.newsT > 0) return; this.newsT = 1; const o = this.outing, y = this.town.yesterday;
    if (o.songs.done.size) this.spread('songs'); if (this.town.ajar && this.town.spire.woken.size) this.spread('gate'); if (this.town.aloft) this.spread('bright'); if (y.whole) this.spread('street');
    const n = Math.round(this.news.reach('beast', this.stamp) * 7), near = Math.hypot(this.eye.x - 72, this.eye.z + 112) < 150; if (!this.vigil) this.vigil = this.lanterns(); this.vigil.forEach((g, i) => { g.visible = near && i < n; });
    if (n && near && !this.told9 && Math.hypot(this.eye.x - 72, this.eye.z + 112) < 16) { this.told9 = true; this.ui.note(NEWS_FIRST.lamp); } if (y.truth && !this.news.has('beast') && !this.hint9 && !this.town.outside && !isDeep(this.eye.x)) { this.hint9 = true; this.ui.note(NEWS_FIRST.wait); }
  }
  private vigil: THREE.Group[] | null = null; private told9 = false; private hint9 = false;
  private lanterns(): THREE.Group[] {
    const q = GATES[1]!; return Array.from({ length: 7 }, (_, n) => { const g = shape((m) => { for (let i = n * 4; i < n * 4 + 4; i++) {
      const s = i % 2 ? 1 : -1, k = Math.floor(i / 2), x = q.x + s * (4.4 + (k % 7) * 1.15), z = q.z - 3.2 - Math.floor(k / 7) * 1.5 - (k % 3) * 0.3, h = 1.1 + ((i * 37) % 10) * 0.09, c = ['#ffcf78', '#ffb860', '#ffe0a0'][i % 3]!;
      m.at(x, this.city.map.land!(x, z), z, () => { m.tube([[0, -0.3, 0], [0.03, h, 0], [0.16, h + 0.16, 0]], 0.028, '#7a5640', 5); m.at(0.2, h - 0.08, 0, () => { m.lathe([[0.001, -0.17], [0.1, -0.13], [0.13, 0], [0.1, 0.13], [0.001, 0.17]], c, 8, 1, 1, 'glow'); for (const u of [-0.15, 0.14]) m.lathe([[0.1, u], [0.085, u + 0.035], [0.001, u + 0.04]], '#6a4434', 8); }); if (i % 4 === 0) m.at(-0.2, 0, 0.1, () => m.lathe([[0.12, 0], [0.16, 0.14], [0.001, 0.14]], '#c8784c', 8)); }, i * 0.7);
    } }, n + 1, true); for (const o of g.children) o.castShadow = false; this.root.add(g); return g; });
  }
  private keep(): void { try { localStorage.setItem(`${KEY}-news`, JSON.stringify(this.news.save(this.stamp))); } catch { /* 無法儲存時只保留到離開 */ } }

  // ---- 買賣、跑腿、送禮 ----
  private trade!: Trade; private row = row; private text = text;
  private gift(id: string): void { this.offer = null; this.trade.gift(id); }
  private tell(id: string, mood: number, text: string[]): void { this.chat = { id, talk: { mood, text }, line: -1, t: 0 }; this.resident(id).asked = 0.5; this.nextLine(); }

  // ---- 街名、時鐘與地圖 ----
  private streetAt(): string {
    const t = this.town, x = this.now.x, z = this.now.z;
    if (t.room) return t.room.name;
    if (inOld(x)) return ERA.now ? '昨日街．那一天' : '昨日街';
    if (inSpire(x)) return TIERS[tierAt(this.now.y)]?.name ?? '塔腹';
    if (t.outside) return this.outing.placeAt(x, z, this.now.y) ?? LANDS[landAt(x, z)];
    let best = 99, name = '';
    if (Math.hypot(x - SQUARE.x, z - SQUARE.z) > SQUARE.r) for (const q of STREETS) for (let i = 0; i < q.line.length; i += 2) { const d = Math.hypot(q.line[i]![0] - x, q.line[i]![1] - z) - q.w / 2; if (d < best) { best = d; name = q.name; } }
    const here = BRIDGES.find((b) => Math.abs(b - z) < 2.6 && Math.abs(x - canal(z)) < 6.6), zone = zoneAt(x, z).name;
    return here !== undefined ? ['老根橋', '鐵橋', '燈影橋', '麥橋'][BRIDGES.indexOf(here)]! : best < 2.6 && zone !== '餘燈街角' ? name : zone;
  }
  private target3(): [number, number] | null {
    const p = this.parcel;
    if (!p) return null;
    if (p.room) { const r = this.city.rooms.find((q) => q.id === p.to)!; return [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]; }
    const r = this.resident(p.to); return [r.pos[0], r.pos[2]];
  }
  private signs(dt: number): void {
    const t = this.town, street = this.streetAt();
    if (street !== this.district) { if (this.district && !['餘燈', '餘燈街角'].includes(street) && this.lastCall < t.time - 6) { this.ui.call(street); this.lastCall = t.time; } this.district = street; }
    if (this.greet && t.time > 1.5 && !this.chat) { this.ui.note(this.greet); this.greet = ''; }
    const feast = feastOf(t.day);
    if (feast && !this.done.has('feast') && t.residents.some((q) => q.task?.out && ['kite', 'lantern', 'dance'].includes(q.act) && Math.hypot(q.pos[0] - this.now.x, q.pos[2] - this.now.z) < 4)) this.mark('feast');
    let line = `${street}　${feast ?? `第 ${t.day} 天`}　${hourName(t.hour)}　${{ clear: '晴', fog: '霧', rain: '樹脂雨', wind: '強風' }[t.weather]}　銅葉 ${this.purse.coins}`;
    const q = this.target3();
    if (q) {
      const a = Math.atan2(-(q[0] - this.now.x), -(q[1] - this.now.z)) - this.input.yaw, k = Math.round((((-a * 4) / Math.PI) % 8) + 8) % 8, p = this.parcel!;
      line += `\n${'↑↗→↘↓↙←↖'[k]} ${Math.round(Math.hypot(q[0] - this.now.x, q[1] - this.now.z))} 公尺　送${p.item}給${p.room ? this.city.rooms.find((r) => r.id === p.to)!.name : this.nameOf(p.to)}`;
    }
    this.ui.status(line);
    // 燈堂在每個時段開始時敲鐘；鐵匠鋪白天有打鐵聲
    const slot = [4.8, 9.5, 16, 19.8].findLastIndex((h) => t.hour >= h);
    if (slot !== this.bellHour) { if (this.bellHour !== -1) { if (this.set.captions) this.caption('燈堂的鐘', v(HILL.x, 24, HILL.z)); for (let i = 0; i < 3; i++) setTimeout(() => { this.sound.at('bell-big', 16, [HILL.x, 24, HILL.z], 0.62).catch(() => {}); }, i * 2600); } this.bellHour = slot; }
    this.clang -= dt;
    if (this.clang < 0) {
      this.clang = 0.7 + (Math.random() < 0.25 ? 2.5 : 0);
      if (t.hour > 7 && t.hour < 18.5) { const s = this.city.rooms.filter((r) => r.kind === 'smithy').map((r) => ({ r, d: Math.hypot((r.x0 + r.x1) / 2 - this.now.x, (r.z0 + r.z1) / 2 - this.now.z) })).sort((a, b) => a.d - b.d)[0]; if (s && s.d < 34) this.sound.at('hit-metal', 0.7, [(s.r.x0 + s.r.x1) / 2, 1, (s.r.z0 + s.r.z1) / 2], 1.25 + Math.random() * 0.1, true).catch(() => {}); }
    }
    if (this.offer) { this.offer.t -= dt; if (this.offer.t < 0 || this.chat) this.offer = null; }
  }
  private lastCall = -99;
  /** 手繪風的地圖。在城裡先看城，在城外先看初環；兩張可以互換。 */
  openMap(which: 'town' | 'wild' = this.town.outside ? 'wild' : 'town'): void {
    if (inOld(this.now.x)) { this.ui.note(OLD_TALK.map); return; }
    if (inSpire(this.now.x)) { this.ui.note('抬頭就是地圖。中央的風吹到哪裡，你就到得了哪裡。'); return; }
    if (isDeep(this.now.x)) { this.ui.note('這裡沒有人畫過地圖。抬頭看那三道光，就知道自己在哪裡。'); return; }
    const text = this.set.text / 100, tabs = (other: 'town' | 'wild' | null): HTMLElement[] => [this.row('手記', '居民說過的路，和你走到的地方', `${this.outing.count} 顆根粒`, () => this.ui.sheet('手記', this.outing.journal().map((s) => this.text(s)))), ...(other ? [this.row(other === 'wild' ? '看整個初環' : '看根前城', other === 'wild' ? '城牆外面，你走過的地方' : '街道、店家與城門', '', () => this.openMap(other))] : [])];
    if (which === 'wild') { this.ui.sheet('初環', [this.outing.chart(this.now, this.input.yaw, text), ...tabs('town'), this.text('綠箭頭是你。空白的紙是還沒走過的地方，走過去、或從高處看過，就會自己畫上去。')]); return; }
    const c = document.createElement('canvas'), s = 4, W = 234, off = [15, 110] as const;
    c.width = W * s; c.height = W * s;
    const x = c.getContext('2d')!, X = (a: number) => (a + off[0]) * s, Z = (b: number) => (b + off[1]) * s, rect = (a: number, b: number, d: number, e: number, col: string) => { x.fillStyle = col; x.fillRect(X(a), Z(d), (b - a) * s, (e - d) * s); };
    rect(-15, 219, -110, 124, '#8d7a62'); rect(-13, 217, -108, 122, '#d9c394');
    // 分區底色、街道、運河與每一棟房子的真實形狀
    const tone = { gate: '#e2cfa4', craft: '#c9b29a', river: '#c9cdb4', lamp: '#eadfd0', wheat: '#d6cc8c', root: '#b4b98a', tower: '#d2bda4' };
    for (let a = -13; a < 217; a += 2) for (let b = -108; b < 122; b += 2) { const q = zoneAt(a + 1, b + 1).style, hill = land(a, b) - land(a + 2, b + 2); x.fillStyle = tone[q]; x.globalAlpha = 1; x.fillRect(X(a), Z(b), 2 * s + 1, 2 * s + 1); if (Math.abs(hill) > 0.16) { x.globalAlpha = Math.min(0.35, Math.abs(hill) * 0.28); x.fillStyle = hill > 0 ? '#5a3f38' : '#fff6e0'; x.fillRect(X(a), Z(b), 2 * s + 1, 2 * s + 1); } }
    x.globalAlpha = 1; x.lineCap = x.lineJoin = 'round';
    const trace = (line: readonly (readonly [number, number])[], w: number, col: string) => { x.strokeStyle = col; x.lineWidth = w * s; x.beginPath(); line.forEach(([a, b], i) => (i ? x.lineTo(X(a), Z(b)) : x.moveTo(X(a), Z(b)))); x.stroke(); }, disc = (a: number, b: number, r: number, col: string) => { x.fillStyle = col; x.beginPath(); x.arc(X(a), Z(b), r * s, 0, 7); x.fill(); };
    trace(Array.from({ length: 117 }, (_, i) => [canal(i * 2 - 109), i * 2 - 109] as const), 7.2, '#6fa9a6');
    for (const q of STREETS) trace(q.line, q.w + 1, '#a8906c'); for (const q of STREETS) trace(q.line, q.w, '#f2e5c0');
    for (const b of BRIDGES) trace([[canal(b) - 7, b], [canal(b) + 7, b]], 4, '#f2e5c0');
    disc(SQUARE.x, SQUARE.z, SQUARE.r, '#f6ebcb'); disc(HILL.x, HILL.z, 13, '#f6ebcb'); disc(PARK.x, PARK.z, PARK.r, '#a9b86c'); rect(-9, 12, 4.5, 16, '#efe0b8');
    for (const h of this.city.homes) { const shop = h.room && this.city.rooms.find((r) => r.id === h.room)!.kind !== 'home', g = h.spec.wing, mw = h.spec.w - (g?.w ?? 0); x.save(); x.translate(X(h.x), Z(h.z)); x.rotate((-h.yaw * Math.PI) / 180); x.fillStyle = shop ? '#c9572c' : { gate: '#a86a4a', craft: '#6a5a58', river: '#5f7f88', lamp: '#6f8fa8', wheat: '#b08f48', root: '#6f7a4c', tower: '#8f6a68' }[h.spec.style]; x.fillRect(((g ? (-g.s * g.w) / 2 : 0) - mw / 2) * s, (-h.spec.d / 2) * s, mw * s, h.spec.d * s); if (g) x.fillRect(((g.s * mw) / 2 - g.w / 2) * s, (-h.spec.d / 2) * s, g.w * s, g.d * s); x.restore(); }
    rect(-5, 5, -3.7, 3.7, '#2f7f7a');
    // 字另外畫，才能在任何大小的畫面上都讀得到；城門最先放
    const q = this.target3(), labels: Label[] = GATES.map((g) => ({ text: g.name, x: g.x - g.out[0] * 3, z: g.z - g.out[1] * 3, size: 13.5, rank: 0, dot: '#5a4438' }));
    if (q) labels.push({ text: `送${this.parcel!.item}`, x: q[0], z: q[1], size: 13, rank: 0, dot: '#d6452f', r: 6, color: '#a82c1c' });
    for (const [text, a, b] of [['根心廣場', 77, 31], ['燈堂坡', 165, -30], ['根鬚園', 165, 73], ['鐵砧區', 50, -14], ['舊根里', 46, -76], ['麥香區', 30, 62], ['河岸區', 103, 52], ['東牆邊', 196, -20], ['染坊里', 140, 88]] as const) labels.push({ text, x: a, z: b, size: 14.5, rank: 1, color: '#6a4434' });
    for (const k of this.city.landmarks) labels.push({ text: k.name, x: k.x, z: k.z, size: 12, rank: 2, dot: '#7a3a5a' });
    for (const [text, a, b] of [['長街', 40, 13], ['百階', 152, 9], ['炭火路', 172, -76]] as const) labels.push({ text, x: a, z: b, size: 12, rank: 3, color: '#7a6448' });
    for (const k of this.city.scenes) if (this.town.hour >= k.from && this.town.hour < k.to) labels.push({ text: '', x: k.x, z: k.z, size: 1, rank: 9, dot: this.helped.has(k.id) ? '#8a9a5a' : '#e08a2e', r: 3 });
    for (const r of this.city.rooms) if (r.kind !== 'home') labels.push({ text: r.name, x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, size: 11.5, rank: 4, color: '#a83c1c', min: 2.1 });
    const bag = Object.entries(this.purse.bag).map(([k, n]) => `${label(this.port.book, k).name}${n > 1 ? ` ×${n}` : ''}`).join('、');
    this.ui.sheet('根前城', [atlas({ base: c, x0: -off[0], z0: -off[1], w: W, labels, me: { x: this.now.x, z: this.now.z, yaw: this.input.yaw }, text }), ...tabs('wild'), this.text('綠箭頭是你，紅房子是店，橘點是正在發生的事' + (q ? '，紅點是要送的地方' : '') + '。'), this.text(`背包：${bag || '空的'}`), this.text(`認識 ${Object.keys(this.purse.met).length} 人，跑腿 ${this.purse.runs} 次`)]);
  }
  get busy(): boolean { return this.chat !== null || this.motion !== null; }

  // ---- 雙手 ----
  private start(m: Omit<Motion, 't' | 'cues'> & { cues?: Motion['cues'] }): void { this.motion = { t: 0, cues: [], ...m }; }
  private act(dt: number): void {
    const m = this.motion, H = this.hands;
    if (m) {
      const was = m.t;
      m.t += dt;
      for (const c of m.cues) if (was <= c.at && m.t > c.at) c.run();
      const k = THREE.MathUtils.smoothstep(Math.min(m.t / 0.28, (m.time - m.t) / 0.3), 0, 1), g = m.move(m.t, k);
      for (const s of ['r', 'l'] as const) { const p = g[s]; H[s].k = p ? k : Math.max(0, H[s].k - dt * 4); if (p) { H[s].pos.copy(this.near(p)); H[s].thumb.copy(g.thumb ?? UP); H[s].curl = (s === 'l' ? g.lcurl : undefined) ?? g.curl ?? 0.25; } }
      if (m.t >= m.time) { if (m.item) m.item.visible = false; this.motion = null; m.done?.(); }
    } else for (const s of ['r', 'l'] as const) H[s].k = Math.max(0, H[s].k - dt * 4);
  }
  /** 手伸不到的地方，改成往那個方向伸。 */
  private near(p: THREE.Vector3, max = 0.78): THREE.Vector3 { const d = p.clone().sub(this.eye); return d.length() > max ? this.eye.clone().addScaledVector(d.normalize(), max) : p; }
  /** 視線座標：x 右、y 上、z 前。 */
  private front(x: number, y: number, z: number): THREE.Vector3 { return v(x, y, -z).applyQuaternion(this.stage.camera.quaternion).add(this.eye); }
  private note(use: string): void { const s = DEEDS[use]?.say; if (s) this.ui.note(s[(this.cue.sips++) % s.length]!, 0); this.mark(use); }
  private hear(n: string, g: number, p: THREE.Vector3, rate = 1): void { if (this.set.captions && g > 0.4 && CAPTION(n, rate)) this.caption(CAPTION(n, rate), p); this.sound.at(n, g, p.toArray(), rate, this.indoor(p.toArray())).catch(() => {}); }

  /** 聲音的字幕：什麼聲音、從哪一邊來。 */
  private caption(name: string, p: THREE.Vector3): void { const dx = p.x - this.eye.x, dz = p.z - this.eye.z, d = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz) - this.input.yaw; if (d > 220) return; this.ui.caption(d < 4 ? name : `${name}　${['前方', '左前方', '左邊', '左後方', '後面', '右後方', '右邊', '右前方'][((Math.round((a * 4) / Math.PI) % 8) + 8) % 8]}${d > 60 ? '遠處' : ''}`); }
  private door(id: string, mid: THREE.Vector3): void {
    const p = this.near(mid.clone().setY(mid.y + 1.05)), toward = p.clone().sub(this.eye).setY(0).normalize();
    this.start({ time: 0.75, free: true, move: (t) => ({ r: p.clone().addScaledVector(toward, THREE.MathUtils.smoothstep(t, 0.2, 0.5) * 0.16), curl: 0.05 }), cues: [{ at: 0.2, run: () => { this.town.toggle(id); this.mark('door'); } }] });
  }
  /** 伸手碰一下。 */
  private tap(p: THREE.Vector3, time: number, run: () => void, at = 0.4, both = false, curl = 0.1): void {
    this.start({ time, move: () => (both ? { r: p.clone().add(this.side(0.07)), l: p.clone().add(this.side(-0.07)), curl } : { r: p, curl }), cues: [{ at, run }] });
  }
  private side(x: number): THREE.Vector3 { return v(x, 0, 0).applyAxisAngle(UP, this.input.yaw); }

  private pet(): void {
    const c = this.cat.at;
    this.cat.purr = 4.5;
    this.start({ time: 3.0, move: (t) => ({ r: c.clone().add(v(0, this.cat.asleep ? 0.2 : 0.33, 0)).add(this.side(Math.sin(t * 3.4) * 0.09)), curl: 0.3 }), cues: [{ at: 0.35, run: () => this.hear('purr', 1.3, c) }, { at: 0.5, run: () => this.note('pet') }, { at: 2.2, run: () => { if (!this.cat.asleep) this.hear('meow', 0.5, c, 1.05); } }] });
  }
  private badge(): void {
    const o = this.props.badge!, from = o.position.clone();
    this.hear('coin', 0.9, from);
    this.start({ time: 4.2, item: o, move: (t) => { const k = THREE.MathUtils.smoothstep(t, 0.3, 1.1), p = this.near(from).lerp(this.front(0.07, -0.09, 0.42), k); o.position.copy(p).add(this.front(-0.03, 0.035, 0.03).sub(this.eye)); o.quaternion.copy(this.stage.camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(t * 1.3) * 0.5, 0))); return { r: p, curl: 0.55 }; }, cues: [{ at: 0.9, run: () => this.note('badge') }], done: () => { this.cue.badge = true; this.ui.note('收進口袋了。也許該拿給樓下的人看看。'); } });
  }

  private deed(s: Spot, p: THREE.Vector3): void {
    const use = s.use!, c = this.cue, prop = this.props[s.id!];
    const page = () => { if (use === 'notice') { this.doings.board(() => { const l = PAGES.notice!, q = l[c.pages++ % l.length]!; this.ui.page(q.title, q.text); }); this.mark(use); return; } const list = PAGES[use]!, q = list[c.pages++ % list.length]!; this.ui.page(q.title, q.text); this.mark(use); };
    switch (use) {
      case 'knock': this.start({ time: 1.0, move: (t) => ({ r: p.clone().addScaledVector(this.stage.camera.getWorldDirection(v()).setY(0), -0.09 + 0.09 * Math.max(Math.exp(-(((t - 0.36) / 0.05) ** 2)), Math.exp(-(((t - 0.59) / 0.05) ** 2)))), curl: 1 }), cues: [{ at: 0.35, run: () => { this.hear('knock', 1, p); this.note(use); } }] }); break;
      case 'drink': case 'eat': case 'apple': {
        const held = this.props[`held-${use === 'drink' ? 'mug' : use === 'eat' ? 'bread' : 'apple'}`]!, drink = use === 'drink';
        if (prop) prop.visible = false;
        this.start({
          time: drink ? 3.1 : 2.5, item: held, free: true,
          move: (t) => { const a = THREE.MathUtils.smoothstep(t, 0.25, 0.95), b = THREE.MathUtils.smoothstep(t, drink ? 2.2 : 9, 2.75), k = a * (1 - b), q = this.near(p.clone().add(v(0, 0.06, 0))).lerp(this.front(0.06, drink ? -0.15 : -0.13, drink ? 0.27 : 0.25), k), tilt = drink ? THREE.MathUtils.smoothstep(t, 1.0, 1.4) * (1 - THREE.MathUtils.smoothstep(t, 2.0, 2.3)) : 0;
            held.position.copy(q).add(v(0, drink ? -0.06 : -0.03, 0)).add(this.side(-0.035)); held.rotation.set(0, this.input.yaw + 0.5, 0); if (drink) held.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(this.side(1), tilt * 0.85));
            return { r: q, curl: 0.8 }; },
          cues: drink ? [{ at: 0.28, run: () => this.hear('mug', 0.5, p) }, { at: 1.3, run: () => this.hear('sip', 1, this.eye) }, { at: 1.7, run: () => this.note(use) }, { at: 2.8, run: () => this.hear('mug', 0.9, p) }] : [{ at: 1.05, run: () => this.hear('crunch', 1, this.eye) }, { at: 1.4, run: () => { this.note(use); const q = this.town.room; if (use === 'eat' && q && q.id !== 'inn') this.social.manners.taste(q); } }],
          done: () => { if (drink) { if (prop) prop.visible = true; } else setTimeout(() => { if (prop) prop.visible = true; }, 25000); },
        });
        break;
      }
      case 'lift': this.start({ time: 2.8, move: (t) => { const k = THREE.MathUtils.smoothstep(t, 0.35, 0.8) * (1 - THREE.MathUtils.smoothstep(t, 2.0, 2.4)), q = p.clone().add(v(0, 0.1 + k * 0.24, 0)).add(this.side(k * 0.22)), n = this.near(q); prop!.position.copy(v(...s.pos)).add(v(0, k * 0.24, 0)).add(this.side(k * 0.22)); prop!.rotation.z = -k * 0.7; return { r: n, curl: 0.8 }; }, cues: [{ at: 0.4, run: () => this.hear('lid', 0.7, p) }, { at: 0.9, run: () => this.note(use) }, { at: 2.35, run: () => this.hear('lid', 0.9, p, 0.9) }], done: () => { prop!.position.set(...s.pos); prop!.rotation.z = 0; } }); break;
      case 'stoke': {
        const log = this.props.log!;
        this.start({ time: 1.9, item: log, move: (t) => { const k = THREE.MathUtils.smoothstep(t, 0.3, 0.9), q = this.front(0.16, -0.3, 0.42).lerp(this.near(p.clone().add(v(-0.35, -0.16, 0))), k); if (t < 1.05) { log.position.copy(q); log.rotation.set(0, this.input.yaw + 1.3, 0.1); } else log.position.lerp(p.clone().add(v(-0.62, -0.32, 0)), 0.2); return { r: q, curl: t < 1.05 ? 1 : 0.2 }; }, cues: [{ at: 1.05, run: () => { this.hear('spark', 1.2, p); this.air.blaze = 1; this.note(use); } }] });
        break;
      }
      case 'curio': { const all = CURIOS[this.town.room?.name ?? '']; if (all) { this.tap(p, 1.2, () => { this.ui.note(all[c.sips++ % all.length]!, 0); this.mark(use); }, 0.4); } break; }
      case 'landmark': { const id = s.id!.split('#')[1]!, all = SIGHTS[id]!; this.ui.note(all[c.sips++ % all.length]!, 0); this.mark(use); break; }
      case 'shop': this.trade.shop(s.id!.split('@')[1]!); break;
      case 'tome': this.tap(p, 0.85, () => { this.hear('page', 0.8, p); const q = TOMES[c.pages++ % TOMES.length]!; this.ui.page(q.title, q.text); this.mark(use); }, 0.5, false, 0.3); break;
      case 'hammer': this.start({ time: 1.2, move: (t) => { const k = THREE.MathUtils.smoothstep(t, 0.3, 0.6) * (1 - THREE.MathUtils.smoothstep(t, 0.66, 0.74)); return { r: p.clone().add(v(0, 0.12 + k * 0.34, 0)), curl: 1 }; }, cues: [{ at: 0.75, run: () => { this.hear('hit-metal', 1.2, p); this.note(use); } }] }); break;
      case 'brew': this.start({ time: 2.4, move: (t) => ({ r: p.clone().add(v(Math.sin(t * 4) * 0.08, 0.1, Math.cos(t * 4) * 0.08)), curl: 0.9 }), cues: [{ at: 0.5, run: () => { this.hear('splash', 0.3, p, 0.7); this.note(use); } }] }); break;
      case 'cloth': case 'bridge': this.tap(p, 2.0, () => this.note(use), 0.45, use === 'bridge', 0.25); break;
      case 'bowl': case 'smell': case 'tree': this.tap(use === 'tree' ? this.near(p) : p, 2.2, () => { this.note(use); if (use === 'tree') this.hear('heart', 0.8, p, 0.6); }, 0.45, false, use === 'tree' ? 0.03 : 0.3); break;
      case 'lamp': this.tap(p.clone().add(v(0, 0.1, 0)), 0.9, () => { this.air.bedlamp = this.air.bedlamp > 0.5 ? 0 : 1; this.hear('lamp-on', 0.8, p); this.mark(use); this.ui.note(this.air.bedlamp ? '火苗晃了一下，站穩了。' : '吹熄了。窗外的光慢慢浮出來。'); }); break;
      case 'doorlamp': this.tap(p, 1.3, () => { this.hear('lamp-on', 1, p); this.town.light(true); this.note(use); }); break;
      case 'read': case 'notice': case 'touch': this.tap(p, 0.85, () => { this.hear(use === 'touch' ? 'step-stone-1' : 'page', 0.8, p); page(); }, 0.5, false, use === 'touch' ? 0.03 : 0.3); break;
      case 'strum': {
        const n = (c.chord++ % 4) + 1, home = prop!.position.clone(), turn = prop!.quaternion.clone();
        this.start({ time: 2.6, move: (t) => {
          const k = THREE.MathUtils.smoothstep(t, 0, 0.35) * (1 - THREE.MathUtils.smoothstep(t, 2.25, 2.6)), cam = this.stage.camera.quaternion, tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, 1.15));
          prop!.position.lerpVectors(home, this.front(0.16, -0.36, 0.5), k); prop!.quaternion.slerpQuaternions(turn, cam.clone().multiply(tilt), k);
          const strum = Math.sin(Math.min(1, Math.max(0, (t - 0.45) / 0.2)) * Math.PI) * 0.07;
          return { r: this.front(0.06, -0.22 - strum, 0.44), l: this.front(-0.42, -0.1, 0.5), curl: 0.6, lcurl: 0.8 };
        }, cues: [{ at: 0.5, run: () => { this.hear(`lute-${n}`, 1.1, this.eye); this.mark(use); if (n === 1 && c.chord === 1) this.ui.note('再撥幾下，是四個和弦的老曲子。'); } }], done: () => { prop!.position.copy(home); prop!.quaternion.copy(turn); } });
        break;
      }
      case 'wash': this.start({ time: 2.2, move: (t) => ({ r: p.clone().add(this.side(0.07)).add(v(0, Math.sin(t * 8) * 0.03, 0)), l: p.clone().add(this.side(-0.07)).add(v(0, -Math.sin(t * 8) * 0.03, 0)), curl: 0.35 }), cues: [{ at: 0.4, run: () => { this.hear('splash', 0.8, p); this.note(use); } }] }); break;
      case 'chest': this.start({ time: 1.3, move: (t) => { const k = THREE.MathUtils.smoothstep(t, 0.3, 0.9), q = p.clone().add(v(0, 0.42 + k * 0.28, 0.2 - k * 0.3)); return { r: q.clone().add(this.side(0.14)), l: q.add(this.side(-0.14)), curl: 0.4 }; }, cues: [{ at: 0.3, run: () => { c.chest = 1; this.hear('chest', 1, p); this.mark(use); } }], done: () => { if (!c.badge) { this.props.badge!.visible = true; this.ui.note('箱底有個東西在反光。'); } else this.ui.note('箱子是空的。'); } }); break;
      case 'draw': this.start({ time: 4.2, move: (t) => (prop!.position.setY(s.pos[1] - Math.sin(THREE.MathUtils.smoothstep(t, 0.3, 3.1) * Math.PI) * 1.15), { r: p.clone().add(this.side(0.12)).add(v(0, 0.1 + Math.sin(t * 5) * 0.12, 0)), l: p.clone().add(this.side(-0.05)).add(v(0, 0.1 - Math.sin(t * 5) * 0.12, 0)), curl: 1 }), cues: [{ at: 0.3, run: () => this.hear('winch', 0.9, p) }, { at: 1.4, run: () => this.hear('splash', 0.45, p, 0.8) }, { at: 2.1, run: () => this.hear('winch', 0.9, p, 1.1) }, { at: 3.2, run: () => this.note(use) }] }); break;
      case 'ring': this.start({ time: 1.5, move: (t) => { const k = Math.sin(THREE.MathUtils.clamp((t - 0.25) / 0.8, 0, 1) * Math.PI); return { r: p.clone().add(v(0, 0.1 - k * 0.25, 0)), l: p.clone().add(v(0, -0.02 - k * 0.25, 0)), curl: 1 }; }, cues: [{ at: 0.5, run: () => { c.bell = 1; c.rang = 90; this.hear('bell-big', 2.2, p.clone().add(v(0, 1, 0))); this.note(use); } }] }); break;
      case 'push': this.start({ time: 1.3, move: (t) => ({ r: p.clone().add(v(0, 0.76, 0)).add(this.side(0.13 + Math.sin(t * 9) * 0.02)), l: p.clone().add(v(0, 0.76, 0)).add(this.side(-0.13 + Math.sin(t * 9) * 0.02)), curl: 0.2 }), cues: [{ at: 0.3, run: () => { c.barrel = 1.2; this.hear('push', 0.9, p); this.note(use); } }] }); break;
    }
  }
  /** 畫面跑不動時降低城市的精細度，回傳是否還能再降。 */
  ease(): boolean { if (this.cityView.detail < 0.45) return false; this.cityView.detail *= 0.82; this.crowd.detail = this.cityView.detail; return true; }
  setHour(h: number): void { const jump = Math.abs(h - this.town.hour) > 0.8; this.town.hour = h; if (jump) this.town.settle(320); this.bellHour = -1; this.town.light(h >= 18 || h < 6.2); }
  setWeather(w: Weather): void { this.town.setWeather(w); }
  place(p: V3, yaw: number, pitch = 0): void { this.prowl?.sheath(); this.town.player.pos = [...p]; this.town.player.seat = null; this.town.player.vel = [0, 0, 0]; this.now.set(...p); this.prev.copy(this.now); this.eyeY = p[1] + EYE; this.input.yaw = yaw; this.input.pitch = pitch; this.cityView.warm(this.now); this.town.player.mode = 'walk'; this.town.player.ground = true; this.town.player.stamina = 1; this.town.player.tired = this.town.player.worn = false; this.wild.warm(this.now); }
}
