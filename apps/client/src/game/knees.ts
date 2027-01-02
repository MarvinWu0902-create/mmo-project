/** 落地時膝蓋往下沉、再慢慢打直。只有身體的高度在動，畫面不晃、角度不變。 */
export class Knees {
  private y = 0; private v = 0; private w = 11;
  /** 手撐在地上的程度，只有重重落地才有。 */
  plant = 0; private hold = 0;
  /** speed 為落地的速度，公尺／秒。 */
  drop(speed: number): void {
    if (speed < 2.5) return;
    const hard = speed > 15, peak = Math.min(0.62, speed * 0.0155 + (hard ? 0.1 : 0));
    this.w = hard ? 6 : 11; this.v = Math.max(this.v, peak * this.w * Math.E); this.hold = hard ? 0.5 : 0;
  }
  /** 回傳要往下多少公尺。 */
  update(dt: number): number {
    const h = Math.min(dt, 1 / 30); this.v += (-this.w * this.w * this.y - 2 * this.w * this.v) * h; this.y = Math.max(0, this.y + this.v * h);
    this.hold = Math.max(0, this.hold - dt); this.plant += ((this.hold > 0 ? 1 : 0) - this.plant) * (1 - Math.exp(-(this.hold > 0 ? 22 : 6) * dt));
    return this.y;
  }
  still(): void { this.y = this.v = this.plant = this.hold = 0; }
}
