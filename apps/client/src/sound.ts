/** 聲音：第一次按下按鈕後才啟動，符合瀏覽器規定。 */
const base = `${import.meta.env.BASE_URL}audio/`;
const PAD = 0.1;
const DELAY = 0.05;

export class Sound {
  private ctx?: AudioContext;
  private master?: GainNode;
  private readonly cache = new Map<string, Promise<AudioBuffer>>();
  private layers?: Record<string, GainNode>;
  private starting?: Promise<void>;

  private ready(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.level;
      this.master.connect(this.ctx.destination);
    }
    void this.ctx.resume();
    return this.ctx;
  }

  private load(name: string): Promise<AudioBuffer> {
    const ctx = this.ready();
    let p = this.cache.get(name);
    if (!p) {
      p = fetch(`${base}${name}.mp3`)
        .then((r) => { if (!r.ok) throw new Error(`讀不到聲音 ${name}`); return r.arrayBuffer(); })
        .then((b) => ctx.decodeAudioData(b));
      p.catch(() => this.cache.delete(name));
      this.cache.set(name, p);
    }
    return p;
  }

  set volume(v: number) { this.level = v; if (this.master) this.master.gain.value = v; }
  private level = 0.8;

  /** 開始遊戲時先載好，打中的瞬間才不會延遲。 */
  async warm(names: string[]): Promise<void> { await Promise.all(names.map((n) => this.load(n))); }
  hush(stop: boolean): void { if (this.ctx) void (stop ? this.ctx.suspend() : this.ctx.resume()); }

  /** pan 為左右位置，-1 到 1；rate 改變音高，連續播放才不會單調。 */
  async play(name: string, gain = 1, pan = 0, rate = 1): Promise<void> {
    const ctx = this.ready();
    const src = ctx.createBufferSource();
    src.buffer = await this.load(name);
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    if (pan) src.connect(g).connect(new StereoPannerNode(ctx, { pan })).connect(this.master!);
    else src.connect(g).connect(this.master!);
    src.start();
  }

  /** 三層配樂同時播放，只改變各層音量，切換時節拍不會跑掉。 */
  async music(mode: '關' | '探索' | '戰鬥'): Promise<void> {
    const ctx = this.ready();
    if (!this.layers && mode !== '關') {
      this.starting ??= (async () => {
        const names = ['theme-calm', 'theme-lead', 'theme-battle'];
        const bufs = await Promise.all(names.map((n) => this.load(n)));
        const at = ctx.currentTime + DELAY;
        const made: Record<string, GainNode> = {};
        names.forEach((n, i) => {
          const s = ctx.createBufferSource();
          const g = ctx.createGain();
          g.gain.value = 0;
          s.buffer = bufs[i]!;
          s.loop = true;
          s.loopStart = PAD;
          s.loopEnd = PAD + (16 * 3 * 60) / 84;
          s.connect(g).connect(this.master!);
          s.start(at, PAD);
          made[n] = g;
        });
        this.layers = made;
      })();
      await this.starting;
    }
    if (!this.layers) return;
    const level = { 關: [0, 0, 0], 探索: [0.55, 0.42, 0], 戰鬥: [0.3, 0.22, 0.75] }[mode];
    Object.values(this.layers).forEach((g, i) => g.gain.setTargetAtTime(level[i]!, ctx.currentTime, 0.45));
  }
}
