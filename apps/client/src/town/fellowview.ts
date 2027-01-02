import { type Ally, Company, type Citizen, type GameEvent, type Prowl, type daily, ROSTER, type Mate, type Resident, type Town } from '@hengmu/core';
import * as THREE from 'three';
import { WHY } from '../daily/port.ts';
import { Mate as Fighter } from '../game/beast.ts';
import { markOf, SWORD } from './crew.ts';
import type { Moment, Part } from './parts.ts';
import type { Counter } from './purse.ts';
import { row, text } from './trade.ts';

export interface Camp24 { port: Counter; who: ReadonlyMap<string, Citizen>; camera: THREE.Camera; /** 現在能不能冒出名牌（看紙、拔劍、畫面關著時不行）。 */ quiet(): boolean; bubble(id: string, text: string): void; voice(r: Resident): void; note(t: string): void; sheet(title: string, nodes: HTMLElement[]): () => void; wave(id: string): void; low: boolean; /** 手上正在跟誰說話。 */ busy(): string | null; /** 誰頭上正冒著話。 */ saying(): string | null; prowl: Prowl; scene: THREE.Scene; /** 近處那個人的身體；太遠就沒有。 */ body(id: string): THREE.Object3D | null }
/** 城裡城外的登環者：名牌、邀人同行、路上的閒話。名牌一律寫「居民」，不讓人誤會是別的玩家。 */
export class FellowView implements Part {
  readonly company: Company; private readonly tags: { box: HTMLElement; name: HTMLElement; note: HTMLElement }[] = []; private readonly of = new Map<string, daily.Ref>(); private readonly line = new Map<string, number>(); private back = false; private gap = 8;
  constructor(private readonly town: Town, private readonly h: Camp24) {
    this.company = new Company(town); const { book } = h.port;
    for (const f of book.all('fellow')) if (f.body && h.who.has(f.body)) { this.of.set(f.body, `fellow:${f.id}`); const no = f.shuns.flatMap((r) => { const s = book.spot(r); return s ? [{ x: s.at[0], z: s.at[1], r: s.r + 6 }] : []; }); if (no.length) this.company.shuns.set(f.body, no); }
    h.port.on((f) => { if (f.k !== 'party') return; const id = book.get(f.ref as `fellow:${string}`)?.body; if (!id) return; if (f.join) this.enter(id); else { this.company.leave(id); this.drop(id); } });
    this.company.fight = (m) => this.lead(m);
  }
  // ---- 打起來的時候：位置、面向、血量聽戰鬥的；平常反過來，由這裡帶路 ----
  private readonly allies = new Map<string, { a: Ally; f: Fighter | null; root: THREE.Object3D | null }>(); private fray = false;
  private enter(id: string): void { const r = this.town.residents.find((q) => q.id === id), f = this.fellow(id); if (!r || !f || !this.company.join(id)) return; const a = this.h.prowl.invite(Number(id.slice(1)) || 1, f.name, f.style, r.pos); a.led = true; this.allies.set(id, { a, f: null, root: null }); }
  private drop(id: string): void { const q = this.allies.get(id); if (!q) return; q.f?.dispose(); this.h.prowl.part(q.a.id); this.allies.delete(id); }
  private get hot(): boolean { return this.h.prowl.armed || this.h.prowl.foes > 0; }
  private lead(m: Mate): boolean {
    const a = this.allies.get(m.id)?.a; if (!a) return false; m.hp = (a.hp / a.max) * 100; if (!this.hot) { a.led = true; a.pos = [...m.r.pos]; a.yaw = m.r.yaw; return !a.up; }
    a.led = false; const c = m.r.cast!; c.pace = 0; c.goal = [a.pos[0], a.pos[2]]; c.face = null; m.r.pos = [...a.pos]; m.r.yaw = a.yaw; m.r.speed = a.speed; m.r.act = a.up ? (a.speed > 0.3 ? 'walk' : 'idle') : 'doze'; c.act = a.up ? 'idle' : 'doze'; return true;
  }
  /** 打鬥裡喊的話：開打、受傷、換手。 */
  hear(events: readonly GameEvent[]): void {
    const say = (n: number | undefined, k: daily.FellowMoment): void => { const id = [...this.allies].find(([, q]) => q.a.id === n)?.[0], r = id && this.town.residents.find((q) => q.id === id); if (id && r) { this.h.bubble(id, this.pick(id, k)); this.h.voice(r); } };
    for (const e of events) if (e.type === 'swap' && e.word === 'call') say(e.by, 'swap'); else if (e.type === 'mate' && e.word === 'down') say(e.by, 'hurt');
    if (this.hot !== this.fray) { this.fray = this.hot; if (this.fray && this.h.prowl.foes) { const m = this.company.mates[0]; if (m) say(this.allies.get(m.id)?.a.id, 'fight'); } }
  }
  private brawl(dt: number): void {
    for (const [id, q] of this.allies) { const root = this.hot ? this.h.body(id) : null; if (root !== q.root) { q.f?.dispose(); q.root = root; q.f = root ? new Fighter(this.h.scene, root, { scene: KNIFE() } as never, q.a, this.h.who.get(id)!.life.tall) : null; } if (q.f) { q.f.snap(); q.f.update(dt, root!.position, q.a.yaw); } }
  }

  ref(id: string): daily.Ref | null { return this.of.get(id) ?? null; }
  private fellow(id: string): daily.Fellow | undefined { const r = this.of.get(id); return r ? this.h.port.book.get(r as `fellow:${string}`) : undefined; }
  /** 說完話之後能做的事：還沒同行的可以邀；已經同行的翻出三個選擇。 */
  invite(id: string): { label: string; go: () => void } | null {
    const r = this.of.get(id), f = this.fellow(id); if (!r || !f || this.company.get(id)) return null;
    return { label: `邀${f.name}同行`, go: () => { const q = this.h.port.now({ k: 'party', ref: r, pick: 'join' }); if (!q.ok) this.h.note(q.why === 'full' ? '已經有三個人跟著你了。再多，路上會吵。' : q.why === 'refuse' ? `${f.name}搖搖頭。你們還不夠熟。` : WHY[q.why]); else this.h.wave(id); } };
  }
  /** 跟同行的人說話。 */
  talk(m: Mate): void {
    const f = this.fellow(m.id); if (!f) return; let shut = (): void => {}; const act = (label: string, say: string, go: () => void): HTMLElement => row(label, say, '', () => { shut(); go(); });
    shut = this.h.sheet(f.name, [text(`「${this.pick(m.id, 'rest')}」`), m.mode === 'wait' ? act('一起走', '他把背帶拉緊。', () => this.company.halt(m.id, false)) : act('在這裡等我', '他會在原地，直到你回來。', () => this.company.halt(m.id, true)), act('今天先到這裡', `${f.name}會自己走回去。`, () => { this.h.port.now({ k: 'party', ref: this.of.get(m.id)!, pick: 'leave' }); this.h.note(`${f.name}朝你揮揮手，走了。`); })]);
  }
  private pick(id: string, k: daily.FellowMoment): string { const l = this.fellow(id)?.lines[k] ?? []; if (!l.length) return '……'; const key = `${id}${k}`, n = this.line.get(key) ?? 0; this.line.set(key, n + 1); return l[n % l.length]!.text.join(' '); }
  /** 隨口接一句。 */
  chat(id: string): string { return this.pick(id, 'hail'); }
  /** 血與狀態，給同伴框用。 */
  sides(): { ref: daily.Ref; hp: number; doing: string }[] { return this.company.mates.flatMap((m) => { const ref = this.of.get(m.id); return ref ? [{ ref, hp: m.hp / 100, doing: !this.allies.get(m.id)?.a.up && this.allies.has(m.id) ? '倒下了，扶他' : this.hot ? '在打' : m.mode === 'wait' ? '等你回來' : m.r.act === 'guard' ? '不肯再走' : m.r.speed > 0.3 ? '跟著你走' : m.r.act === 'stoop' ? '坐著歇腳' : '在你旁邊' }] : []; }); }
  /** 接上存檔：上次同行的人，從你身邊開始。 */
  private gather(at: THREE.Vector3): void { for (const r of this.h.port.view().party) { const id = this.h.port.book.get(r as `fellow:${string}`)?.body, q = id && this.town.residents.find((o) => o.id === id); if (!id || !q) continue; q.path = []; q.pos = [at.x + 0.9, at.y, at.z + 0.9]; this.enter(id); } this.company.said.length = 0; }
  step(dt: number): void { this.company.step(dt); }
  update(dt: number, s: Moment): void {
    if (!this.back) { this.back = true; this.gather(s.at); } this.company.yaw = s.yaw;
    for (const a of this.company.said.splice(0)) { const r = s.town.residents.find((q) => q.id === a.id); if (!r || this.h.busy()) continue; this.h.bubble(a.id, this.pick(a.id, a.k)); this.h.voice(r); }
    // 同隊的人走在一起時會互相搭話，你走近就聽得到
    this.gap -= dt; if (this.gap < 0 && !this.h.busy()) { this.gap = 24 + s.town.rng.next() * 26; const near = ROSTER.filter((q) => !this.company.get(q.body)).map((q) => s.town.residents.find((r) => r.id === q.body)!).filter((r) => r && !r.away && !r.mate && Math.hypot(r.pos[0] - s.at.x, r.pos[2] - s.at.z) < 7 && Math.abs(r.pos[1] - s.at.y) < 2.5 && !s.town.walled(r.pos, s.town.player.pos)), r = near[Math.floor(s.town.rng.next() * near.length)]; if (r) { const out = s.town.outside; this.h.bubble(r.id, this.pick(r.id, out ? 'road' : r.seated ? 'rest' : 'hail')); this.h.voice(r); } }
    this.brawl(dt); this.plates(s);
  }
  private plates(s: Moment): void {
    if (!this.tags.length) for (let i = 0; i < (this.h.low ? 2 : 5); i++) { const box = document.createElement('p'), name = document.createElement('b'), note = document.createElement('small'); box.className = 'plate'; box.style.cssText = 'position:absolute;left:0;top:0;margin:0;pointer-events:none;text-align:center;white-space:nowrap;line-height:1.15;font-size:calc(14px * var(--t, 1));color:#fdf4df;text-shadow:0 0 3px #2a1620,0 1px 2px #2a1620,0 0 6px #2a162099;will-change:transform'; name.style.cssText = 'display:block;font-weight:600'; note.style.cssText = 'display:block;font-size:.82em;opacity:.85'; box.append(name, note); box.hidden = true; document.getElementById('hud')!.append(box); this.tags.push({ box, name, note }); }
    const show = this.h.quiet(), at = new THREE.Vector3(), list = !show ? [] : ROSTER.flatMap((q) => { const r = s.town.residents.find((o) => o.id === q.body); if (!r || r.away || r.act === 'sleep') return []; const d = Math.hypot(r.pos[0] - s.eye.x, r.pos[2] - s.eye.z); if (d > 15 || d < 0.9 || Math.abs(r.pos[1] + 1.6 - s.eye.y) > 4 || this.h.busy() === r.id || this.h.saying() === r.id || s.town.walled(r.pos, s.town.player.pos)) return []; at.set(r.pos[0], r.pos[1] + r.life.tall * (r.seated ? 0.8 : 1) + 0.3, r.pos[2]).project(this.h.camera); return at.z > 1 || Math.abs(at.x) > 0.96 || Math.abs(at.y) > 0.92 ? [] : [{ r, d, x: at.x, y: at.y }]; }).sort((a, b) => a.d - b.d);
    this.tags.forEach((g, i) => {
      const q = list[i]; if (!q) { g.box.hidden = true; return; } const c = this.h.who.get(q.r.id)!, mine = this.company.get(q.r.id), name = c.name, note = mine ? '居民．同行' : '居民．登環者'; if (g.name.textContent !== name) { g.name.textContent = name; g.name.style.borderBottom = `2px solid ${markOf(c)}`; } if (g.note.textContent !== note) g.note.textContent = note;
      g.box.hidden = false; g.box.style.opacity = String(Math.min(1, (15 - q.d) / 5)); g.box.style.transform = `translate(${(((q.x + 1) / 2) * innerWidth).toFixed(1)}px, ${(((1 - q.y) / 2) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    });
  }
}
/** 同伴手上的劍，柄在原點、刃朝上。 */
const KNIFE = (): THREE.Group => { const g = new THREE.Group(), s = SWORD(); s.position.y = 0.3; for (const o of [...s.children]) if (o !== s.children[0]) s.remove(o); g.add(s); return g; };
