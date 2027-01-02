import { callName, Gate, hash, readName, readPose } from './guard.ts';
import { STEP, type Pose } from './pose.ts';
import { Track } from './track.ts';
import type { Ears } from './link.ts';

export interface Mate { readonly id: string; name: string; /** 自己的另一個分頁。 */ mine: boolean; /** 不看這個人。 */ hidden: boolean; readonly gate: Gate; readonly cards: Gate; readonly track: Track }
/** 聽得到的每一位登環者。收進來的東西在這裡檢查完，外面拿到的都是乾淨的。 */
export class Crew implements Ears {
  readonly mates = new Map<string, Mate>();
  /** 各種情況各幾次，給測試與機器人統計。 */
  readonly count = { got: 0, bad: 0, flood: 0 };
  onLost: () => void = () => {};
  /** now 回傳毫秒；most 為最多記住幾個人。 */
  constructor(private readonly now: () => number, private readonly gap: () => number, private readonly delay: () => number, private readonly most = 256) {}
  private of(id: string): Mate | null {
    let m = this.mates.get(id); if (m) return m;
    if (this.mates.size >= this.most || id.length > 64) return null;
    m = { id, name: callName(hash(id)), mine: false, hidden: false, gate: new Gate(), cards: new Gate(1, 6), track: new Track(this.gap() / 1000, this.delay() / 1000) };
    this.mates.set(id, m); return m;
  }
  pose(id: string, raw: unknown): void {
    const m = this.of(id), now = this.now(); if (!m) return;
    if (!m.gate.pass(now)) { this.count.flood++; return; }
    const p: Pose | null = readPose(raw); m.gate.mark(!!p);
    if (!p) { this.count.bad++; return; }
    this.count.got++; m.track.push(p, now / 1000);
  }
  card(id: string, raw: unknown, mine = false): void { const m = this.of(id); if (!m) return; m.mine = mine; if (m.cards.pass(this.now())) m.name = readName(raw) ?? callName(hash(id)); }
  gone(id: string): void { this.mates.delete(id); }
  lost(): void { this.mates.clear(); this.onLost(); }
}
/** 現在是第幾步，給送出的位置用。 */
export const stepAt = (ms: number): number => Math.floor((ms / 1000) * STEP);
