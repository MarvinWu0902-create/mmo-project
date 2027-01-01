/** 把不固定的畫面時間換成固定長度的規則步驟，單機與伺服器得到相同結果。 */
export class FixedClock {
  private left = 0;
  tick = 0;

  constructor(readonly hz = 60, readonly maxSteps = 5) {}

  /** 推進經過的秒數，回傳執行了幾步。卡頓過久時丟棄多餘時間，避免越追越慢。 */
  advance(seconds: number, step: (dt: number, tick: number) => void): number {
    const dt = 1 / this.hz;
    this.left = Math.min(this.left + Math.max(0, seconds), dt * this.maxSteps);
    let count = 0;
    while (this.left >= dt - 1e-9) {
      step(dt, this.tick++);
      this.left -= dt;
      count++;
    }
    this.left = Math.max(0, this.left);
    return count;
  }

  /** 距離下一步的比例，畫面用來補間。 */
  get alpha(): number {
    return this.left * this.hz;
  }
}
