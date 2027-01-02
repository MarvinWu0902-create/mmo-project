import { ASLEEP, atDoor, DOOR_NOTES, GOODS, gratitude, MANNER_NOTES, OUT, react, REFUSE, remind, STALL_SAY, stallGoods, thanks, THROUGH, UPSTAIRS, VACANT } from '@hengmu/content';
import { into, Manners, type Citizen, type City, type Home, type Resident, type Room, type Town, type Word } from '@hengmu/core';
import * as THREE from 'three';
import { shape } from './gear.ts';

/** 畫面這一側要幫忙做的事。 */
export interface Host {
  town: Town; city: City; who: ReadonlyMap<string, Citizen>; root: THREE.Object3D; purse: { coins: number; bag: Record<string, number>; bond: Record<string, number>; met: Record<string, number> };
  note(text: string): void; /** 浮在他頭上的一句話。 */ bubble(id: string, text: string): void; voice(id: string, gain: number): void; mood(id: string, m: number): void; /** 正在跟誰說話。 */ talking(): string | null; talk(id: string, mood: number, text: string[]): void;
  rap(at: THREE.Vector3, run: () => void): void; hear(n: string, g: number, at: THREE.Vector3, rate?: number): void; keep(): void; /** 被請到門外。 */ oust(at: [number, number], yaw: number): void; chance(): number;
  sheet(title: string, rows: { label: string; note: string; right: string; go: (() => void) | null }[], head: string[]): () => void;
}
type Add = (id: string, use: string, pos: THREE.Vector3, go: () => void, range?: number, label?: string) => void;
const CROSS = { bump: 6, tail: 7, close: 7, table: 6, eat: 1, intrude: 6, sword: 3, ward: 6, seat: 7, rain: 7, share: 1 } as const, KEY = 'hengmu-town-social', v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** 街坊怎麼對待你：對冒失事的反應、敲門、攤子、收禮，以及隔天還記得的事。 */
export class Social {
  readonly manners: Manners;
  /** 最近聽過的閒聊，不再重播。 */
  readonly heard = new Set<string>();
  private readonly stalls: { at: THREE.Vector3; seller: Citizen | undefined }[]; private readonly opened: THREE.Group; private guest: { r: Resident; t: number } | null = null;
  constructor(private readonly h: Host) {
    this.manners = new Manners(h.town, h.who); try { this.manners.load(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { /* 沒有存檔就從頭 */ }
    const sellers = [...h.who.values()].filter((c) => c.job === 'vendor'); this.stalls = h.city.placed.filter((p) => p.kind === 'stall').map((p, i) => ({ at: v(p.x, p.y + 1.05, p.z), seller: sellers[i] }));
    // 打開的門：門洞裡透出屋裡的光，門板轉到一旁
    this.opened = shape((m) => { m.face([[-0.5, 0, 0.02], [0.5, 0, 0.02], [0.5, 2.05, 0.02], [-0.5, 2.05, 0.02]], '#4a2f2a'); m.face([[-0.34, 0.1, 0.03], [0.34, 0.1, 0.03], [0.34, 1.85, 0.03], [-0.34, 1.85, 0.03]], '#a8643a', 0, 'glow'); m.at(-0.5, 1.02, 0.04, () => { m.box(0.45, 0, 0, 0.92, 2, 0.05, '#8a5a3c', 0.05, 'fblrtd'); m.box(0.8, -0.02, 0.05, 0.05, 0.1, 0.06, '#c9a24a', 0, 'fblrtd'); }, -1.95); }, 5, false);
    this.opened.visible = false; h.root.add(this.opened);
  }
  save(): void { try { localStorage.setItem(KEY, JSON.stringify(this.manners.save())); } catch { /* 無法儲存時只保留到離開 */ } }

  step(dt: number): void {
    this.manners.step(dt); this.manners.said.splice(0).forEach((w, i) => { if (i && w.kind === 'ward') setTimeout(() => this.speak(w), 2200); else this.speak(w); }); // 守衛等當事人說完才開口
    const g = this.guest; if (!g) return; g.t += dt; const p = this.h.town.player.pos, busy = this.h.talking() === g.r.id;
    if (!busy && (g.t > 1.4 || Math.hypot(p[0] - g.r.pos[0], p[2] - g.r.pos[2]) > 3.6)) this.shut(); else if (busy) g.t = 0;
  }
  private shut(): void { const g = this.guest; if (!g) return; this.guest = null; if (g.r.act === 'chat') g.r.retire(); this.opened.visible = false; this.h.hear('door-close', 0.7, v(...g.r.pos)); }

  private person(id: string): { id: string; job: string; trait: string } { const c = this.h.who.get(id); return c ?? { id, job: '', trait: { muchuan: 'dreamy', zhudan: 'chatty', azhen: 'grumpy' }[id] ?? 'warm' }; }
  private speak(w: Word): void {
    const h = this.h, r = h.town.residents.find((q) => q.id === w.who), text = react(this.person(w.who), w.kind, w.level, Math.floor(h.chance() * 97)); if (!r || !text) return;
    const c = h.who.get(w.who), sore = !['share', 'rain', 'eat'].includes(w.kind);
    if (w.up) h.note(`${UPSTAIRS}「${text}」`); else { h.bubble(w.who, text); h.mood(w.who, CROSS[w.kind]); } h.voice(w.who, w.up ? 0.5 : w.level === 3 ? 1.1 : 0.9);
    // 太過分會傷交情；共用一把傘會熟一點
    if (c && sore && w.level === 3 && w.kind !== 'ward') h.purse.bond[c.id] = Math.max(0, (h.purse.bond[c.id] ?? 0) - 1);
    if (c && w.kind === 'share' && this.manners.level(c.id, 'share') === 1) { h.purse.bond[c.id] = (h.purse.bond[c.id] ?? 0) + 1; h.note(MANNER_NOTES.shared); }
    if (w.kind === 'eat' && w.level === 2 && h.purse.coins >= 2) { h.purse.coins -= 2; h.hear('coin', 0.8, v(...r.pos)); h.note(MANNER_NOTES.paid); }
    if (w.kind === 'intrude' && w.level === 3) this.oust(h.town.room);
    this.save(); h.keep();
  }
  private oust(room: Room | null): void { if (!room) return; const [x, z] = this.h.town.ground.map.nodes[`d${room.id}`]!, a = Math.atan2(room.turn[3], room.turn[2]); this.h.oust([x + Math.sin(a) * 0.5, z + Math.cos(a) * 0.5], a + Math.PI); this.h.note(MANNER_NOTES.ousted); }

  /** 見面時先提起的舊事：你做過的冒失事，或你送過的東西。 */
  memory(c: Citizen): string | null { const k = this.manners.recall(c.id); if (k) { this.save(); return remind(c.trait, k); } const g = this.manners.thanked(c.id); if (!g) return null; this.save(); return gratitude(c.trait, GOODS.find((q) => q.id === g)?.name ?? '東西'); }
  /** 收禮的反應；交情在這裡一併加上。 */
  gift(c: Citizen, good: string): string[] { const b = this.h.purse.bond[c.id] ?? 0, t = thanks(c, { good, ...this.manners.give(c.id, good), bond: b }); this.h.purse.bond[c.id] = b + t.bond; this.save(); return t.text; }
  refuses(c: Citizen): boolean { if (!this.manners.barred(c.id)) return false; this.h.bubble(c.id, REFUSE[c.trait]); this.h.voice(c.id, 0.9); return true; }
  /** 搖醒睡著的人。 */
  rouse(r: Resident): void { const n = this.h.town.ground.map.nodes[r.task.at]!; this.manners.tell(r.id, 'intrude'); r.wake(r.task.at, n, 12); }

  /** 眼前的門與攤子。 */
  targets(at: THREE.Vector3, add: Add): void {
    const { city, town } = this.h; if (town.outside) return;
    for (const q of city.homes) if (!q.room && Math.abs(q.x - at.x) < 9 && Math.abs(q.z - at.z) < 9) { const [x, z] = into({ ...q, s: 1 }, q.spec.door, q.spec.d / 2 + 0.06); if (Math.abs(x - at.x) < 2.6 && Math.abs(z - at.z) < 2.6) add(`door#${q.id}`, 'rap', v(x, q.y + 1.3, z), () => this.knock(q, v(x, q.y + 1.3, z)), 1.9); }
    this.stalls.forEach((s, i) => { if (Math.abs(s.at.x - at.x) < 3.4 && Math.abs(s.at.z - at.z) < 3.4) add(`stall#${i}`, 'stall', s.at, () => this.trade(i), 2.8); });
  }
  private knock(q: Home, at: THREE.Vector3): void { if (this.guest) return; this.h.rap(at, () => setTimeout(() => this.answer(q), 550)); }
  /** 敲過門之後。 */
  answer(q: Home): void {
    const h = this.h, a = this.manners.knock(q), one = (l: readonly string[]) => l[Math.floor(h.chance() * l.length)]!; if (this.guest || h.talking()) return;
    if (a.state === 'vacant') { h.note(VACANT[Number(q.id.slice(1)) % VACANT.length]!); return; }
    if (!a.who) { h.note(one(OUT)); return; }
    const c = h.who.get(a.who)!, r = h.town.residents.find((o) => o.id === c.id)!, bond = h.purse.bond[c.id] ?? 0;
    if (a.state === 'asleep' && a.times === 1) { h.note(bond >= 4 ? THROUGH[c.trait] : ASLEEP); return; }
    if (a.state === 'asleep' && (c.trait === 'shy' || a.times > 3)) { h.note(THROUGH[c.trait]); h.voice(c.id, 0.5); return; }
    const spot = into({ ...q, s: 1 }, q.spec.door, q.spec.d / 2 + 0.22), out = into({ ...q, s: 1 }, q.spec.door, q.spec.d / 2 + 4), [x, z] = into({ ...q, s: 1 }, q.spec.door, q.spec.d / 2 + 0.07);
    const invite = a.state === 'up' && a.times === 1 && c.job !== 'child' && (bond >= 3 || (c.trait === 'warm' ? 0.3 : c.trait === 'grumpy' ? 0.03 : 0.1) > h.chance());
    r.answer(spot, out, 60); this.guest = { r, t: 0 }; this.opened.position.set(x, q.y + 0.1, z); this.opened.rotation.y = (q.yaw * Math.PI) / 180; this.opened.visible = true; h.hear('door-open', 0.9, v(x, q.y + 1, z));
    if (a.state === 'asleep') { this.manners.tell(c.id, 'intrude'); this.manners.said.length = 0; h.purse.bond[c.id] = Math.max(0, bond - 1); } else if (a.times === 1) h.purse.bond[c.id] = bond + 1;
    h.purse.met[c.id] = (h.purse.met[c.id] ?? 0) + 1; h.talk(c.id, a.state === 'asleep' || a.times > 2 ? 6 : invite ? 2 : { warm: 1, grumpy: 6, shy: 7, chatty: 2, dreamy: 0 }[c.trait], atDoor(c.trait, h.town.hour, a.times, Number(c.id.slice(1)) + h.town.day, invite, c.job === 'child'));
    if (invite) { const bread = Number(c.id.slice(1)) % 2 === 0; if (bread) h.purse.bag.ration = (h.purse.bag.ration ?? 0) + 1; setTimeout(() => h.note(bread ? DOOR_NOTES.bread : DOOR_NOTES.soup), 2600); }
    this.save(); h.keep();
  }
  /** 攤子：老闆在就能買。 */
  private trade(i: number): void {
    const h = this.h, s = this.stalls[i]!, c = s.seller, r = c && h.town.residents.find((q) => q.id === c.id);
    if (!c || !r || r.act !== 'tend' || Math.hypot(r.pos[0] - s.at.x, r.pos[2] - s.at.z) > 3) { h.note(h.town.hour > 17 || h.town.hour < 6 ? '收攤了，貨用布蓋著。早上再來。' : '老闆走開了一下，秤還在晃。'); return; }
    if (this.refuses(c)) return; h.voice(c.id, 0.8); h.purse.met[c.id] = (h.purse.met[c.id] ?? 0) + 1;
    const draw = (line: string): void => {
      const shut = h.sheet(`${c.name}的攤子`, stallGoods(i, h.town.day).map((g) => ({ label: g.name, note: g.note, right: `${g.price}`, go: h.purse.coins >= g.price ? () => { h.purse.coins -= g.price; h.purse.bag[g.id] = (h.purse.bag[g.id] ?? 0) + 1; h.hear('coin', 0.9, s.at); h.keep(); shut(); draw(['包好了，拿穩。', '還要別的嗎？', '謝謝，慢走。'][h.purse.coins % 3]!); } : null })), [`${c.name}：「${line}」`, `身上有 ${h.purse.coins} 枚銅葉`]);
    };
    draw(STALL_SAY[(i + h.town.day) % STALL_SAY.length]!);
  }
}
