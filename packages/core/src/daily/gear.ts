import { have } from './ledger.ts';
import { wearing } from './bag.ts';
import { bagOf, meets, roomFor, say, wornOf, type Tx } from './self.ts';
import { SLOTS, type Ctx, type Daily, type Feel, type Gear, type Item, type No, type QuirkId, type Ref, type Slot } from './types.ts';

/** 穿上；已經穿著的就脫下。換下來的回到行囊。 */
export function equip(t: Tx, ref: Ref): No | null {
  const g = ref.startsWith('gear:') ? t.c.book.get(ref as `gear:${string}`) : undefined, item = ref as Item; if (!g) return 'bad-ref'; const now = wearing(t, g.slot), bag = bagOf(t.who), worn = wornOf(t.who);
  if (now === ref) { if (!roomFor(t, [[item, 1]])) return 'full'; t.moves.push({ thing: item, n: 1, from: worn, to: bag }); say(t, { k: 'wear', slot: g.slot, gear: null }); return null; }
  if (have(t.s.ledger, bag, item) < 1) return 'short'; if (!meets(t.s, t.who, g.need, t.c)) return 'need'; if ((t.me.fray[ref] ?? 0) >= g.wear) return 'worn-out';
  t.moves.push({ thing: item, n: 1, from: bag, to: worn }); if (now) t.moves.push({ thing: now as Item, n: 1, from: worn, to: bag }); say(t, { k: 'wear', slot: g.slot, gear: ref }); return null;
}
/** 用久了會磨損。到底了還穿著，只是不再有它的手感。 */
export function wearDown(t: Tx, slot: Slot, n: number): No | null { const ref = wearing(t, slot), g = ref && t.c.book.get(ref as `gear:${string}`); if (!ref || !g) return 'short'; const off = Math.min(g.wear, (t.me.fray[ref] ?? 0) + n); t.then.push(() => { t.me.fray[ref] = off; }); say(t, { k: 'frayed', slot, left: g.wear - off }); return null; }
/** 手感的上下限。疊再多件也不會變成另一個遊戲。 */
const BOUND = { windup: [-0.05, 0.12], recover: [-0.12, 0.2], reach: [-0.3, 0.5], weight: [-3, 4], ruin: [0.8, 1.4] } as const;
export const limits = BOUND;
/** 身上全部加起來的手感與特性。磨到底的不算。 */
export function feelOf(s: Daily, who: string, c: Ctx): { feel: Required<Feel>; quirks: QuirkId[] } {
  const on = SLOTS.map((slot) => wearing({ s, who, c }, slot)).filter((r): r is Ref => !!r).map((r) => [r, c.book.get(r as `gear:${string}`)!] as const).filter(([r, g]) => (s.who[who]?.fray[r] ?? 0) < g.wear).map(([, g]) => g as Gear), sum = (f: (g: Gear) => number): number => on.reduce((a, g) => a + f(g), 0);
  const clip = (k: keyof typeof BOUND, v: number): number => Math.min(BOUND[k][1], Math.max(BOUND[k][0], v));
  return { feel: { windup: clip('windup', sum((g) => g.feel.windup ?? 0)), recover: clip('recover', sum((g) => g.feel.recover ?? 0)), reach: clip('reach', sum((g) => g.feel.reach ?? 0)), weight: clip('weight', sum((g) => g.feel.weight)), ruin: clip('ruin', on.reduce((a, g) => a * (g.feel.ruin ?? 1), 1)) }, quirks: [...new Set(on.flatMap((g) => (g.quirk ? [g.quirk] : [])))] };
}
