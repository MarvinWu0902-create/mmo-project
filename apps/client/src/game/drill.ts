import type { GameEvent } from '@hengmu/core';

/** 第一次拔劍時，一步一步教怎麼擋、怎麼彈、怎麼閃，最後是劍技。做到了就往下走，每一步只教一次。 */
export const STAGES = ['block', 'parry', 'dodge', 'skill'] as const;
export type Stage = (typeof STAGES)[number];
/** 一直沒做到的話，講多久就先換下一步。 */
const PATIENCE = 16;
export class Drill {
  private t = 0; private held = 0; private at: Stage | null = null;
  constructor(private readonly told: (k: Stage) => boolean, private readonly done: (k: Stage) => void) {}
  /** foes 為正在對你動手的敵人數量。回傳現在要教的那一步。 */
  step(dt: number, e: readonly GameEvent[], blocking: boolean, foes: number): Stage | null {
    this.held = blocking ? this.held + dt : 0; const did = (t: GameEvent['type']) => e.some((x) => x.type === t), fin = (k: Stage) => { if (!this.told(k)) this.done(k); };
    // 還沒輪到的動作自己先做出來了，就不用再教
    if (this.held > 0.45 || did('block')) fin('block'); if (did('parry')) { fin('block'); fin('parry'); } if (did('dodge')) fin('dodge'); if (did('skill')) fin('skill');
    const open = STAGES.filter((k) => !this.told(k)), next = open.find((k) => foes > 0 || (k !== 'block' && k !== 'parry')) ?? null;
    if (next !== this.at) { this.at = next; this.t = 0; }
    if (!next) return null;
    this.t += foes > 0 ? dt : dt * 0.6; if (this.t > PATIENCE) { fin(next); this.at = null; this.t = 0; }
    return next;
  }
}
