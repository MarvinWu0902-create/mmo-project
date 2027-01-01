import { DEEDS, EXCUSE, HAIL, NAMES, PAGES, TALK, type Talk } from '@hengmu/content';
import { EYE, FixedClock, LIVES, Town, type Spot, type TownEvent, type TownMap, type V3, type Weather } from '@hengmu/core';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Controls } from '../game/controls.ts';
import type { Grasp, Hero } from '../game/hero.ts';
import type { Settings } from '../game/settings.ts';
import { air, dress, setMood } from '../look.ts';
import type { Sound } from '../sound.ts';
import type { Stage } from '../stage.ts';
import { Air, hourName } from './air.ts';
import { Birds, Cat } from './critters.ts';
import { Person } from './person.ts';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);
const KEY = 'hengmu-town';
/** 眼前能用手做的事。 */
interface Target { id: string; use: string; label: string; pos: THREE.Vector3; range: number; go(): void }
/** 進行中的動作：依時間回傳雙手位置。 */
interface Motion { t: number; time: number; move(t: number, k: number): { r?: THREE.Vector3; l?: THREE.Vector3; thumb?: THREE.Vector3; curl?: number; lcurl?: number }; done?: () => void; cues: { at: number; run(): void }[]; item?: THREE.Object3D; free?: boolean }
export interface Ui { prompt(label: string): void; note(text: string): void; talk(name: string, text: string): void; page(title: string, text: string[]): void; status(text: string): void; found(n: number, all: number, name: string): void }

/** 餘燈街角。規則在 core 的 Town，這裡負責畫面、聲音與雙手。 */
export class TownView {
  readonly root = new THREE.Group();
  town!: Town;
  air!: Air;
  readonly done = new Set<string>();
  private map!: TownMap;
  private readonly clock = new FixedClock(60, 6);
  private readonly people = new Map<string, Person>();
  private cat!: Cat; private birds!: Birds;
  private readonly props: Record<string, THREE.Object3D> = {};
  private readonly doors: { o: THREE.Object3D; id: string }[] = [];
  private readonly prev = v(); private readonly now = v(); private readonly at = v(); readonly eye = v();
  private eyeY = EYE; private phase = 0; private sit = 0;
  private motion: Motion | null = null;
  private readonly hands: { r: Grasp; l: Grasp } = { r: { pos: v(), thumb: v(0, 1, 0), curl: 0.3, k: 0 }, l: { pos: v(), thumb: v(0, 1, 0), curl: 0.3, k: 0 } };
  private target: Target | null = null;
  private chat: { id: string; talk: Talk; line: number; t: number } | null = null;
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
    const loader = new GLTFLoader(), q = low ? '-lod1' : '';
    const cast = (await (await fetch(`${base}people.json`)).json()) as { people: { id: string; hair: string; color: string; eyes: number }[]; hair: string[] };
    this.map = (await (await fetch(`${base}street.json`)).json()) as TownMap;
    const folk = Object.keys(LIVES).map((id) => cast.people.find((p) => p.id === id)!);
    const files = [`inn${q}`, `inn-in${q}`, `street${q}`, `yard${q}`, 'things', 'plants', ...folk.map((p) => `person-${p.id}`), ...folk.map((p) => `hair-${cast.hair.indexOf(p.hair)}`)];
    let n = 0;
    const got = await Promise.all(files.map((f) => loader.loadAsync(`${base}${f}.glb`).then((g) => { progress(++n, files.length); return g; })));
    const tex = async (name: string) => { const t = await new THREE.TextureLoader().loadAsync(`${base}${name}.png`); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t; };
    const skins = await Promise.all(folk.map((p) => Promise.all([tex(`eyes-${p.eyes}`), tex('mouth')])));
    this.town = new Town(this.map, 7);
    for (let i = 0; i < 4; i++) {
      const g = got[i]!.scene;
      dress(g, { see: i < 2, outline: !(low && i === 3) });
      g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).type === 'MeshBasicMaterial') m.castShadow = false; });
      this.root.add(g);
    }
    // 可拿起的東西
    const things = got[4]!.scene;
    dress(things);
    const copy = (name: string): THREE.Object3D => { const o = things.getObjectByName(name)!.clone(); o.position.set(0, 0, 0); return o; };
    for (const d of this.map.doors) { const o = copy(d.model); o.position.set(...d.pos); o.rotation.y = (d.yaw * Math.PI) / 180; this.root.add(o); this.doors.push({ o, id: d.id }); }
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
    });
    const bed = this.map.spots.find((s) => s.kind === 'cat')!;
    this.cat = new Cat(this.root, copy, v(...bed.pos));
    this.birds = new Birds(this.root, copy);
    this.air = new Air(this.stage, this.root, this.map, this.town, low);
    this.stage.scene.add(this.root);
    this.root.visible = false;
  }

  private plant(src: THREE.Object3D, low: boolean): void {
    const groups = new Map<string, TownMap['plants']>();
    this.map.plants.forEach((p, i) => { if (low && i % 3 === 0 && p[0] !== 'sapling') return; (groups.get(p[0]) ?? groups.set(p[0], []).get(p[0])!).push(p); });
    dress(src, { outline: false });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const [name, list] of groups) src.getObjectByName(name)!.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.Material, two = mat.clone();
      two.onBeforeCompile = mat.onBeforeCompile; two.userData = mat.userData; two.side = THREE.DoubleSide;
      const inst = new THREE.InstancedMesh(mesh.geometry, two, list.length);
      list.forEach(([, x, y, z, a, s], i) => inst.setMatrixAt(i, m.compose(v(x, y, z), q.setFromAxisAngle(UP, (a * Math.PI) / 180), v(s, s, s))));
      inst.frustumCulled = false; inst.receiveShadow = true; inst.castShadow = name === 'bush' || name === 'sapling';
      this.root.add(inst);
    });
  }

  private spot(id: string): Spot { return this.map.spots.find((s) => s.id === id)!; }
  /** 走進街角。 */
  begin(): void {
    const p = this.town.player;
    this.now.set(...p.pos); this.prev.copy(this.now); this.eyeY = this.now.y + EYE;
    this.input.yaw = -0.28; this.input.pitch = 0.05;
    void this.ambience();
  }
  show(on: boolean): void { this.root.visible = on; this.stage.renderer.shadowMap.autoUpdate = !on; if (!on) { air.wet.value = 0; air.roomA.value.set(1, 1, 1); air.roomB.value.set(-1, -1, -1); } else { const i = this.map.inside; air.roomA.value.set(i.x0 + 0.08, 0.2, i.z0 + 0.06); air.roomB.value.set(i.x1 - 0.08, 6.12, i.z1 - 0.06); } }

  private async ambience(): Promise<void> {
    if (this.loops.wind) return;
    const s = this.sound, fire = this.map.spots.find((q) => q.kind === 'fire')!.pos;
    this.loops.wind = () => {};
    const load = async (key: string, sec: number, room: boolean, p?: readonly number[]) => { this.loops[key] = await s.ambient(key, sec, room, p); };
    await Promise.all([load('wind', 9, false), load('birds', 14, false), load('crickets', 9, false, [-8, 0.3, 0]), load('rain', 8, false), load('rain-roof', 8, true), load('fire', 9, true, fire), load('crowd', 15, true, [0, 1.4, 0.5]), load('tune', (48 * 60) / 84, true, [-3.8, 1.2, 3])]);
    await s.warm(['step-wood-1', 'step-stone-1', 'step-grass-1', 'step-dirt-1', 'step-water-1', 'step-mud-1', 'door-open', 'door-close', 'knock', 'sit', 'sip', 'crunch', 'mug', 'page', 'lute-1', 'lute-2', 'lute-3', 'lute-4', 'splash', 'winch', 'bell-big', 'lid', 'chest', 'lamp-on', 'spark', 'push', 'sweep', 'coin', 'meow', 'purr', 'say-1', 'say-2', 'say-3', 'say-4', 'flap']);
  }

  // ---- 每一格 ----
  advance(dt: number, live: boolean): void {
    const t = this.town, p = t.player;
    if (live) this.clock.advance(dt, (d) => {
      const i = this.input.stroll();
      this.input.used();
      if (i.use) this.use();
      if (this.motion && !this.motion.free) { i.x = i.z = 0; i.jump = false; }
      const events = t.step(d, i);
      this.prev.copy(this.now); this.now.set(...p.pos);
      for (const e of events) this.react(e);
      this.tend(d);
    });
    const a = live ? this.clock.alpha : 1;
    this.at.lerpVectors(this.prev, this.now, a);
    this.look(live ? dt : 0);
    const g = live ? dt : 0;
    for (const r of t.residents) {
      const who = this.people.get(r.id)!;
      who.seatH = r.seat !== null ? t.seats[r.seat]!.h : who.seatH;
      const w = Math.max(0, (this.waves.get(r.id) ?? 0) - g);
      this.waves.set(r.id, w);
      const far = Math.hypot(r.pos[0] - this.eye.x, r.pos[2] - this.eye.z) > 26;
      who.root.visible = !far;
      if (!far) who.update(g, r, this.eye, w > 0 ? 1 : 0);
    }
    this.cat.update(g, t, this.eye);
    this.birds.update(g, t, this.eye, t.residents.map((r) => r.pos), (q) => { this.sound.at('flap', 0.7, q.toArray()).catch(() => {}); });
    for (const d of this.doors) { const q = t.doors.find((z) => z.id === d.id)!; d.o.rotation.y = ((q.yaw + q.max * (q.k * q.k * (3 - 2 * q.k))) * Math.PI) / 180; }
    this.air.update(g, this.eye, t.indoors, (glow) => setMood(this.air.hour.rim, glow));
    air.foot.value.copy(this.at);
    this.sounds();
    this.focus(live);
    this.ui.status(`${hourName(t.hour)}　${{ clear: '晴', fog: '霧', rain: '樹脂雨', wind: '強風' }[t.weather]}`);
  }

  private look(dt: number): void {
    const t = this.town, p = t.player, cam = this.stage.camera, yaw = this.input.yaw, pitch = this.input.pitch;
    const seat = p.seat === null ? null : t.seats[p.seat]!;
    this.sit += ((seat ? 1 : 0) - this.sit) * (1 - Math.exp(-8 * dt));
    const want = this.at.y + (seat ? seat.h + 0.72 : EYE - p.crouched * 0.5);
    this.eyeY += (want - this.eyeY) * (1 - Math.exp(-(p.ground ? (seat || this.sit > 0.05 ? 7 : 15) : 60) * dt));
    const speed = Math.hypot(p.vel[0], p.vel[2]), move = p.ground && !seat ? Math.min(1, speed / 3) : 0;
    const s = (this.set.shake / 100) * (this.calm ? 0.25 : 1), w = this.hero.phase * Math.PI * 2;
    this.eye.set(this.at.x, this.eyeY + Math.abs(Math.cos(w)) * 0.022 * move * s, this.at.z);
    cam.position.copy(this.eye);
    cam.rotation.set(pitch, yaw, Math.sin(w) * 0.003 * move * s, 'YXZ');
    cam.updateMatrixWorld();
    this.hero.root.visible = true; this.hero.sword.visible = false;
    this.act(dt);
    this.hero.stroll(dt, p, this.at, yaw, pitch, seat ? seat.h : 0, this.hands);
    const m = this.motion;
    if (m?.item) { m.item.visible = true; }
    const step = Math.floor(this.hero.phase * 2);
    if (step !== this.phase) {
      this.phase = step;
      if (p.ground && !seat && speed > 0.6) {
        const g = t.ground.surface(this.now.x, this.now.z, this.now.y), soaked = t.wet > 0.35 && !t.indoors;
        this.sound.at(`step-${soaked ? (g === 'stone' ? 'water' : g === 'wood' ? 'wood' : 'mud') : g}-1`, 0.16 + speed * 0.055, [this.now.x, this.now.y, this.now.z], 0.9 + Math.random() * 0.2, t.indoors).catch(() => {});
      }
    }
  }
  hero!: Hero;

  // ---- 聲音 ----
  private sounds(): void {
    const t = this.town, l = this.loops, out = t.indoors ? 0 : 1, gap = t.doors[0]!.k, day = 1 - this.air.night;
    this.inside += ((1 - out) - this.inside) * 0.12;
    this.sound.listen(this.eye.x, this.eye.y, this.eye.z, this.input.yaw, this.inside, gap);
    l.wind?.(0.1 + t.wind * 0.5); l.birds?.(0.3 * day * (1 - t.rain) * (1 - t.fog * 0.6)); l.crickets?.(0.85 * this.air.night * (1 - t.rain * 0.8));
    l.rain?.(t.rain * 0.55); l['rain-roof']?.(t.rain * 0.4 * this.inside); l.fire?.(1.1 + this.air.blaze); 
    const late = t.hour > 23 || t.hour < 7;
    l.crowd?.(late ? 0.05 : 0.3 + 0.25 * this.air.night); l.tune?.(late ? 0 : t.hour > 16.5 ? 0.62 : 0.28);
  }
  private voice(id: string, p: readonly number[], gain = 0.75): void {
    const rate = { heling: 1.04, muchuan: 0.72, zhudan: 0.82, yadou: 1.42, azhen: 0.78 }[id] ?? 1;
    this.sound.at(`say-${1 + Math.floor(Math.random() * 4)}`, gain, [p[0]!, p[1]! + 1.4, p[2]!], rate * (0.96 + Math.random() * 0.08), this.indoor(p)).catch(() => {});
  }
  private indoor(p: readonly number[]): boolean { const i = this.map.inside; return p[0]! > i.x0 && p[0]! < i.x1 && p[2]! > i.z0 && p[2]! < i.z1; }

  private react(e: TownEvent): void {
    const s = (n: string, g: number, rate = 1) => { this.sound.at(n, g, e.at!, rate, this.indoor(e.at!)).catch(() => {}); };
    switch (e.type) {
      case 'door': s(e.on ? 'door-open' : 'door-close', 0.8); break;
      case 'sit': s('sit', 0.9); break;
      case 'land': s(this.town.indoors ? 'step-wood-1' : 'step-dirt', 0.5); break;
      case 'sweep': s('sweep', 0.5, 0.9 + Math.random() * 0.2); break;
      case 'say': if (!this.chat || this.chat.id !== e.id) this.voice(e.id!, e.at!, 0.4); break;
      case 'lamp': s('lamp-on', e.on ? 0.9 : 0.5); break;
      case 'greet': {
        if (this.chat || this.motion) break;
        const list = HAIL[e.id!]!, k = list[Math.floor(Math.random() * list.length)]!;
        this.waves.set(e.id!, 1.9); this.people.get(e.id!)!.mood = k.mood; this.resident(e.id!).talking = 1.1;
        this.voice(e.id!, e.at!); this.ui.talk(NAMES[e.id!]!, k.text); this.dry = 3;
        break;
      }
      case 'excuse': this.voice(e.id!, e.at!); this.resident(e.id!).talking = 0.9; if (!this.chat) { this.ui.talk(NAMES[e.id!]!, EXCUSE[e.id!]!); this.dry = 2.2; } break;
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
    for (const d of t.doors) { const closed = !d.open; add(d.id, 'door', v(d.mid[0], d.mid[1] + 1.05, d.mid[2]), () => this.door(d.id, v(...d.mid)), 1.9, closed ? '推開' : '關上'); }
    if (t.player.seat === null) t.seats.forEach((s, i) => { if (!s.by) add(s.id, 'sit', v(s.pos[0], s.pos[1] + 0.06, s.pos[2]), () => { t.sit(i); this.mark('sit'); const a = (s.yaw * Math.PI) / 180; this.input.yaw = a + Math.PI; }, 2.0); });
    for (const r of t.residents) { const h = LIVES[r.id]!.tall * (r.seated ? 0.72 : 0.84); add(r.id, 'talk', v(r.pos[0], r.pos[1] + h, r.pos[2]), () => this.say(r.id), 2.7, `和${NAMES[r.id]}說話`); }
    add('cat', 'pet', this.cat.at.clone().add(v(0, 0.16, 0)), () => this.pet(), 1.95, '摸橘子');
    for (const s of this.map.spots) {
      if (s.kind !== 'thing' || (s.use === 'chest' && this.cue.chest > 0)) continue;
      const pos = v(...s.pos);
      if (s.use === 'ring') pos.y -= 1.0; if (s.use === 'draw') pos.y -= 0.3;
      add(s.id!, s.use!, pos, () => this.deed(s, pos), s.use === 'ring' ? 2.3 : 1.95, s.use === 'lamp' ? (this.air.bedlamp > 0.5 ? '吹熄燈' : '點燈') : undefined);
    }
    if (this.props.badge!.visible) add('badge', 'badge', this.props.badge!.position.clone(), () => this.badge(), 2);
    return out;
  }
  private focus(live: boolean): void {
    this.target = null;
    if (live && !this.motion && !this.chat) {
      const f = this.stage.camera.getWorldDirection(v()), d = v();
      let best = 1;
      for (const q of this.targets()) {
        d.copy(q.pos).sub(this.eye);
        const len = d.length();
        if (len > q.range || this.town.walled([this.eye.x, 0, this.eye.z], [q.pos.x, 0, q.pos.z]) && q.use !== 'door' && q.use !== 'knock') continue;
        const off = Math.acos(THREE.MathUtils.clamp(d.dot(f) / len, -1, 1)), cone = 0.3 + 0.16 / Math.max(len, 0.5);
        const score = off / cone + len * 0.06 + (q.use === 'sit' ? 0.12 : 0);
        if (off < cone && score < best) { best = score; this.target = q; }
      }
    }
    this.ui.prompt(this.chat ? (this.chat.line < this.chat.talk.text.length - 1 ? '繼續' : '結束') : this.target?.label ?? (this.town.player.seat !== null && !this.motion ? '站起來' : ''));
  }
  use(): void {
    if (this.chat) { this.nextLine(); return; }
    if (this.motion) return;
    if (this.target) this.target.go();
    else if (this.town.player.seat !== null) this.town.sit(null);
  }
  private mark(k: string): void {
    if (this.done.has(k)) return;
    this.done.add(k);
    try { localStorage.setItem(KEY, JSON.stringify([...this.done])); } catch { /* 無法儲存時只保留到離開 */ }
    this.ui.found(this.done.size, Object.keys(DEEDS).length, DEEDS[k]!.name);
  }

  // ---- 對話 ----
  private say(id: string): void {
    const r = this.resident(id), t = this.town, n = this.heard.get(id) ?? 0;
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
    this.people.get(c.id)!.mood = c.talk.mood;
    r.talking = text.startsWith('……') ? 0 : Math.min(3.2, 0.5 + text.length * 0.075);
    if (r.talking) this.voice(c.id, r.pos);
    this.ui.talk(NAMES[c.id]!, text);
  }
  private endTalk(): void { const c = this.chat; this.chat = null; if (c) { const r = this.resident(c.id); r.asked = 0; r.talking = 0; } this.ui.talk('', ''); }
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
  private note(use: string): void { const s = DEEDS[use]?.say; if (s) this.ui.note(s[(this.cue.sips++) % s.length]!); this.mark(use); }
  private hear(n: string, g: number, p: THREE.Vector3, rate = 1): void { this.sound.at(n, g, p.toArray(), rate, this.indoor(p.toArray())).catch(() => {}); }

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
    const page = () => { const list = PAGES[use]!, q = list[c.pages++ % list.length]!; this.ui.page(q.title, q.text); this.mark(use); };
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
          cues: drink ? [{ at: 0.28, run: () => this.hear('mug', 0.5, p) }, { at: 1.3, run: () => this.hear('sip', 1, this.eye) }, { at: 1.7, run: () => this.note(use) }, { at: 2.8, run: () => this.hear('mug', 0.9, p) }] : [{ at: 1.05, run: () => this.hear('crunch', 1, this.eye) }, { at: 1.4, run: () => this.note(use) }],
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
  setHour(h: number): void { this.town.hour = h; this.town.light(h >= 18 || h < 6.2); }
  setWeather(w: Weather): void { this.town.setWeather(w); }
  place(p: V3, yaw: number, pitch = 0): void { this.town.player.pos = [...p]; this.town.player.seat = null; this.town.player.vel = [0, 0, 0]; this.now.set(...p); this.prev.copy(this.now); this.eyeY = p[1] + EYE; this.input.yaw = yaw; this.input.pitch = pitch; }
}
