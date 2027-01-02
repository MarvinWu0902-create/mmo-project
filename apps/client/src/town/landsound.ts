import { CARDS, type Call, type Land, type Wilds, WILDS } from '@hengmu/core';
import * as THREE from 'three';
import type { Sound } from '../sound.ts';

const LONG = 9;
/** 這一刻聽得到的：人在哪片地、多暗、雨多大、走多快。land 為 null 表示不在城外。 */
export interface Ear { land: Land | null; night: number; rain: number; at: THREE.Vector3; ground: boolean; floor(x: number, z: number): number; hear(name: string, gain: number, p: THREE.Vector3, rate: number): void }
/** 各片地的聲音：一層底聲、零星的近聲、踩在上面多出來的一聲。雨天換一組，不會整片安靜。 */
export class LandSound {
  private readonly beds = new Map<Wilds, { set: ((g: number) => void) | null; g: number }>();
  private wait = 2; private walked = 0; private hush = 0; private last = ''; private readonly was = new THREE.Vector3(1e9, 0, 0); private clock = 0;
  constructor(private readonly sound: Sound) {}
  /** 走到哪片地才載入哪片地的底聲。 */
  private bed(l: Wilds): { set: ((g: number) => void) | null; g: number } {
    let b = this.beds.get(l); if (b) return b;
    b = { set: null, g: 0 }; this.beds.set(l, b); const c = CARDS[l].sound; this.sound.ambient(c.bed, LONG, false).then((f) => { b.set = f; }, () => { this.beds.delete(l); });
    void this.sound.warm([...new Set([...c.near, ...c.rain].map((q) => q.name))]).catch(() => {}); return b;
  }
  update(dt: number, e: Ear): void {
    const l = e.land === 'deep' ? null : e.land; if (l) this.bed(l);
    const gone = this.was.distanceTo(e.at); this.was.copy(e.at); const pace = dt > 0 && gone < 3 ? gone / dt : 0;
    // 密林：有人跑過，整片森林會安靜下來，站定六秒才恢復
    this.hush = l === 'forest' ? Math.min(6, Math.max(0, pace > 4.6 ? this.hush + dt * 5 : pace > 0.6 ? this.hush : this.hush - dt)) : 0; const still = 1 - Math.min(1, this.hush / 1.5) * 0.85;
    this.clock -= dt; if (this.clock <= 0) { this.clock = 0.25; for (const k of WILDS) { const b = this.beds.get(k); if (!b?.set) continue; const want = k === l ? CARDS[k].sound.level * (1 - e.rain * 0.45) * (1 - e.night * 0.15) * still : 0; if (Math.abs(want - b.g) < 0.004) continue; b.g += (want - b.g) * 0.22; b.set(b.g); } }
    if (!l) return; const c = CARDS[l].sound;
    // 腳步的第二層
    if (c.step && e.ground && gone < 3) { this.walked += gone; if (this.walked > (pace > 4.6 ? 1.7 : 1.25)) { this.walked = 0; e.hear(c.step.name, c.step.gain * (0.7 + Math.min(1, pace / 6) * 0.5), e.at, c.step.rate * (0.88 + Math.random() * 0.24)); } }
    this.wait -= dt; if (this.wait > 0) return; this.wait = c.rest[0] + Math.random() * (c.rest[1] - c.rest[0]);
    if (this.hush > 1.5) return;
    const call = pick(e.rain > 0.5 ? c.rain : c.near, e.night, this.last); if (!call) return; this.last = call.name;
    const a = Math.random() * 6.283, r = 12 + Math.random() * 32, x = e.at.x + Math.cos(a) * r, z = e.at.z + Math.sin(a) * r, p = new THREE.Vector3(x, e.floor(x, z) + call.y, z), n = call.n ? call.n[0] + Math.floor(Math.random() * (call.n[1] - call.n[0] + 1)) : 1, rate = call.rate[0] + Math.random() * (call.rate[1] - call.rate[0]);
    for (let i = 0; i < n; i++) setTimeout(() => e.hear(call.name, call.gain * (1 - i * 0.07), p, rate * (0.97 + Math.random() * 0.06)), i * (call.gap ?? 0) * (0.85 + Math.random() * 0.3));
  }
}
/** 這個時候能出現的聲音裡挑一個，不連續兩次一樣。 */
function pick(list: readonly Call[], night: number, last: string): Call | null { const on = list.filter((q) => !q.when || (q.when === 'night') === (night > 0.6)), fresh = on.filter((q) => q.name !== last), from = fresh.length ? fresh : on; return from[Math.floor(Math.random() * from.length)] ?? null; }
