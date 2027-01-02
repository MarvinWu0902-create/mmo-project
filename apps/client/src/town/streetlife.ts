import type { Resident } from '@hengmu/core';
import * as THREE from 'three';
import type { Doings } from './doings.ts';
import type { Moment, Part } from './parts.ts';

export interface Alley { doings: Doings; busy(): boolean; bubble(id: string, text: string): void; voice(r: Resident): void; /** 哼一個音：半音、多大聲、從哪裡來。 */ hum(pitch: number, gain: number, at: THREE.Vector3): void }
const SCALE = [0, 2, 4, 5, 7, 9, 11];
/** 樂句的記法 → 幾拍後唱哪個音、唱多久。 */
export function sing(notes: string): { at: number; pitch: number; long: number }[] {
  const out: { at: number; pitch: number; long: number }[] = []; let t = 0;
  for (const q of notes.trim().split(/\s+/)) { const m = /^([1-7])([',]*)$/.exec(q); if (m) { const up = [...m[2]!].reduce((a, c) => a + (c === "'" ? 12 : -12), 0); out.push({ at: t, pitch: SCALE[Number(m[1]) - 1]! + up, long: 1 }); } else if (q === '-' && out.length) out.at(-1)!.long++; t++; }
  return out;
}
/** 街上飄過來的：風聲、組織裡的閒話、有人在哼的歌。走慢一點才聽得完。 */
export class StreetLife implements Part {
  private wait = 12; private queue: { id: string; text: string; t: number; last?: (() => void) | undefined }[] = []; private song: { id: string; notes: ReturnType<typeof sing>; words: string[]; t: number; n: number; w: number } | null = null; private rest = 20;
  constructor(private readonly h: Alley) {}
  update(dt: number, s: Moment): void {
    const t = s.town, near = (r: number): Resident[] => t.residents.filter((q) => !q.away && q.act !== 'sleep' && q.act !== 'nap' && Math.hypot(q.pos[0] - s.at.x, q.pos[2] - s.at.z) < r && Math.abs(q.pos[1] - s.at.y) < 2.6 && !t.walled(q.pos, t.player.pos));
    const q = this.queue[0]; if (q) { q.t -= dt; if (q.t <= 0) { this.queue.shift(); const r = t.residents.find((o) => o.id === q.id); if (r && !this.h.busy() && Math.hypot(r.pos[0] - s.at.x, r.pos[2] - s.at.z) < 11) { this.h.bubble(q.id, q.text); this.h.voice(r); q.last?.(); } else this.queue.length = 0; } }
    else if ((this.wait -= dt) < 0 && !this.h.busy()) { this.wait = 20 + t.rng.next() * 18; const l = near(8.5), got = this.h.doings.street(l.map((r) => r.id), t.player.pos); if (got) got.text.forEach((text, i) => this.queue.push({ id: got.id, text, t: i ? 2.6 + got.text[i - 1]!.length * 0.1 : 0.1, ...(i === got.text.length - 1 ? { last: got.heard } : {}) })); }
    const g = this.song;
    if (g) {
      const r = t.residents.find((o) => o.id === g.id), d = r ? Math.hypot(r.pos[0] - s.at.x, r.pos[2] - s.at.z) : 99, was = g.t; g.t += dt / 0.44; if (!r || d > 22 || r.asked > 0) { this.song = null; this.rest = 25; return; }
      for (const n of g.notes) if (n.at >= was && n.at < g.t) this.h.hum(n.pitch, Math.max(0.1, 0.75 - d * 0.03), new THREE.Vector3(r.pos[0], r.pos[1] + 1.5, r.pos[2]));
      const part = Math.min(g.words.length - 1, Math.floor((g.t / (g.notes.at(-1)!.at + 2)) * g.words.length)); if (part !== g.w && g.words[part] && !this.queue.length && !this.h.busy() && d < 11) { g.w = part; this.h.bubble(g.id, `♪ ${g.words[part]}`); } if (g.t > g.notes.at(-1)!.at + 3) { this.song = null; this.rest = 55 + t.rng.next() * 30; }
    } else if ((this.rest -= dt) < 0) { this.rest = 6; const who = near(15).filter((r) => r.talking <= 0 && r.asked <= 0), r = who.find((o) => this.h.doings.tune(o.id)); if (r) { const u = this.h.doings.tune(r.id)!, notes = sing(u.notes); if (notes.length) this.song = { id: r.id, notes, words: u.words ?? [], t: 0, n: 0, w: -1 }; } }
  }
}
