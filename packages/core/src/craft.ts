/** 熟練：不分配點數，做得越多就越會。四條路，各有三階。 */
export type Craft = 'climb' | 'glide' | 'sword' | 'listen';
export const CRAFTS: Craft[] = ['climb', 'glide', 'sword', 'listen'];
/** 每一階需要累積多少：攀爬與滑翔以公尺計，劍以命中計（彈反、閃擊、擊倒多算），聽以找到的東西計。 */
export const STEPS: Record<Craft, [number, number, number]> = { climb: [60, 220, 600], glide: [300, 1200, 3600], sword: [25, 90, 260], listen: [4, 14, 36] };
export const rank = (c: Craft, n: number): number => STEPS[c].filter((v) => n >= v).length;
/** 到下一階的進度，0 到 1；滿了為 1。 */
export function toward(c: Craft, n: number): number { const r = rank(c, n); if (r >= 3) return 1; const a = r ? STEPS[c][r - 1]! : 0; return (n - a) / (STEPS[c][r]! - a); }
export class Crafts {
  readonly sum: Record<Craft, number> = { climb: 0, glide: 0, sword: 0, listen: 0 };
  /** 累積熟練；升階時回傳新的階數。 */
  add(c: Craft, n: number): number { const was = rank(c, this.sum[c]); this.sum[c] += Math.max(0, n); const now = rank(c, this.sum[c]); return now > was ? now : 0; }
  of(c: Craft): number { return rank(c, this.sum[c]); }
}
