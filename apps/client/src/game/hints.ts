/** 畫面下方的一句話。排隊顯示，每一句都留到讀得完；不碰畫面，方便測試。 */
/** 0 回答剛才的動作、1 一般、2 教學、3 急。 */
export type Weight = 0 | 1 | 2 | 3;
interface Hint { text: string; weight: Weight; key: string; shown: number; waited: number }
/** 讀完一句話需要幾秒。 */
export const readTime = (s: string): number => Math.min(9, Math.max(2.4, 1.8 + s.length * 0.13));
const CAP = 5, STALE = 22;

export class Hints {
  private now: Hint | null = null; private wait: Hint[] = [];
  /** 沒有別的話時一直留著的一句，例如正在教的動作。 */
  hold = '';
  get text(): string { return this.now?.text ?? this.hold; }
  get queued(): number { return this.wait.length; }
  push(text: string, weight: Weight = 1, key = ''): void {
    if (!text) return;
    const n = this.now, h: Hint = { text, weight, key, shown: 0, waited: 0 };
    if (n?.text === text) { n.shown = Math.min(n.shown, readTime(text) * 0.4); return; }
    if (this.wait.some((q) => q.text === text)) return;
    if (key) { if (n?.key === key) { this.now = h; return; } const i = this.wait.findIndex((q) => q.key === key); if (i >= 0) { this.wait[i] = h; return; } }
    if (n && weight === 3) { if (n.weight === 2 && n.shown < readTime(n.text) * 0.8) this.wait.unshift({ ...n, shown: 0 }); this.now = h; return; }
    // 玩家一直點同一樣東西，就是想看下一句
    if (n && weight === 0 && (n.weight === 0 || (n.weight === 1 && n.shown > readTime(n.text) * 0.6))) { this.now = h; return; }
    this.wait.push(h);
    while (this.wait.length > CAP) { const low = Math.min(...this.wait.map((q) => q.weight)); this.wait.splice(this.wait.findIndex((q) => q.weight === low), 1); }
  }
  /** 這件事已經過去了，不用再說。 */
  drop(key: string): void { this.wait = this.wait.filter((q) => q.key !== key); if (this.now?.key === key) this.now = null; }
  clear(): void { this.now = null; this.wait = []; this.hold = ''; }
  /** 推進時間，回傳現在該顯示的字。 */
  step(dt: number): string {
    for (const q of this.wait) q.waited += dt;
    this.wait = this.wait.filter((q) => q.weight >= 2 || q.waited < STALE);
    if (this.now) { this.now.shown += dt; if (this.now.shown >= readTime(this.now.text) + (this.wait.length ? 0 : 0.8)) this.now = null; }
    if (!this.now && this.wait.length) { const top = Math.max(...this.wait.map((q) => q.weight)); this.now = this.wait.splice(this.wait.findIndex((q) => q.weight === top), 1)[0]!; }
    return this.text;
  }
}
