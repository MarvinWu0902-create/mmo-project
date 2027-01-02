import { leapt } from './guard.ts';
import { STEP, type Pose } from './pose.ts';

/** 畫面上要用的樣子：位置已補間，另外帶速度。 */
export interface Shown extends Pose { speed: number; /** 剛換了地方，畫面應該先藏一下。 */ jumped: boolean }
const TURN = Math.PI * 2;
/** 把一筆一筆的位置接成連續的動作。晚一點點播放，網路抖動就看不出來。 */
export class Track {
  private list: Pose[] = [];
  /** 對方的時鐘和這裡差多少（秒）。 */
  private off = 0; private hop = false;
  /** gap：對方移動時多久送一筆（秒）；delay：晚多久播放（秒）。 */
  constructor(private readonly gap: number, private readonly delay: number) {}
  get last(): Pose | undefined { return this.list.at(-1); }
  /** now 為這裡的時間（秒）。回傳有沒有收下。 */
  push(p: Pose, now: number): boolean {
    const was = this.last, t = p.n / STEP, off = now - t;
    if (was && p.n <= was.n) return false;
    // 取最早到的那次當基準；對方的時鐘慢慢漂，就慢慢跟；差太多表示對方停過，直接對齊
    this.off = !was || off < this.off || off - this.off > 1.5 ? off : this.off + (off - this.off) * 0.02;
    if (was && leapt(was, p, this.gap)) { this.list = [p]; this.hop = true; return true; }
    // 站著的人不送資料。重新起步時補一筆「剛才還站在原地」，才不會從很久以前慢慢滑過來
    if (was && t - was.n / STEP > this.gap * 3) this.list.push({ ...was, n: p.n - Math.round(this.gap * STEP) });
    this.list.push(p); if (this.list.length > 40) this.list.splice(0, this.list.length - 40);
    return true;
  }
  at(now: number): Shown | null {
    const l = this.list; if (!l.length) return null;
    const t = (now - this.off - this.delay) * STEP, jumped = this.hop; this.hop = false;
    while (l.length > 2 && l[1]!.n <= t) l.shift();
    const a = l[0]!, b = l[1]; if (!b || t <= a.n) return { ...a, speed: 0, jumped };
    const all = (b.n - a.n) / STEP, k = Math.min(1, (t - a.n) / (b.n - a.n)), d = ((b.yaw - a.yaw + Math.PI) % TURN + TURN) % TURN - Math.PI, m = (p: number, q: number) => p + (q - p) * k;
    return { ...(k < 0.5 ? a : b), x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), yaw: a.yaw + d * k, speed: k >= 1 ? 0 : Math.hypot(b.x - a.x, b.z - a.z) / all, jumped };
  }
}
