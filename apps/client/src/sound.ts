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

  /** 配樂的單音：pitch 為半音，0 是 D4；at 為幾秒後。太高或太低時換成相近的八度，音色才不會走樣。 */
  async note(voice: string, pitch: number, gain: number, at: number, pan: number): Promise<void> {
    const ctx = this.ready(), when = ctx.currentTime + at, buffer = await this.load(`note-${voice}`);
    const src = new AudioBufferSourceNode(ctx, { buffer, playbackRate: 2 ** ((pitch + (voice === 'low' ? 12 : 0)) / 12) });
    src.connect(new GainNode(ctx, { gain })).connect(new StereoPannerNode(ctx, { pan: Math.max(-1, Math.min(1, pan)) })).connect(this.master!);
    src.start(Math.max(when, ctx.currentTime));
  }

  // ---- 空間聲音 ----
  private space?: { out: GainNode; outCut: BiquadFilterNode; room: GainNode; roomCut: BiquadFilterNode; echo: GainNode };
  private buses() {
    const ctx = this.ready();
    if (!this.space) {
      const make = () => { const g = ctx.createGain(), f = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 18000, Q: 0.3 }); g.connect(f).connect(this.master!); return [g, f] as const; };
      const [out, outCut] = make(), [room, roomCut] = make();
      // 木造房間的短殘響
      const n = Math.floor(ctx.sampleRate * 0.55), ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { v += ((Math.random() * 2 - 1) - v) * 0.45; d[i] = v * Math.exp((-7 * i) / n) * (i < 400 ? i / 400 : 1); } }
      const echo = ctx.createGain(), conv = new ConvolverNode(ctx, { buffer: ir });
      echo.gain.value = 0;
      roomCut.connect(echo).connect(conv).connect(this.master!);
      this.space = { out, outCut, room, roomCut, echo };
    }
    return this.space;
  }
  /** 聽者位置與朝向。inside 為身處室內的程度，gap 為門打開的程度。 */
  listen(x: number, y: number, z: number, yaw: number, inside: number, gap: number): void {
    if (!this.ctx) return;
    const l = this.ctx.listener, t = this.ctx.currentTime, s = this.buses();
    if (l.positionX) {
      l.positionX.setTargetAtTime(x, t, 0.02); l.positionY.setTargetAtTime(y, t, 0.02); l.positionZ.setTargetAtTime(z, t, 0.02);
      l.forwardX.setTargetAtTime(-Math.sin(yaw), t, 0.02); l.forwardZ.setTargetAtTime(-Math.cos(yaw), t, 0.02); l.forwardY.value = 0; l.upY.value = 1; l.upX.value = l.upZ.value = 0;
    } else { l.setPosition(x, y, z); l.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0); }
    const cut = (f: BiquadFilterNode, k: number) => f.frequency.setTargetAtTime(520 * 34 ** k, t, 0.12);
    cut(s.outCut, 1 - inside * (0.92 - gap * 0.4)); cut(s.roomCut, 1 - (1 - inside) * (0.95 - gap * 0.45));
    s.out.gain.setTargetAtTime(1 - inside * (0.55 - gap * 0.3), t, 0.12); s.room.gain.setTargetAtTime(1 - (1 - inside) * (0.6 - gap * 0.35), t, 0.12);
    s.echo.gain.setTargetAtTime(0.1 + inside * 0.5, t, 0.2);
  }
  private hall?: { send: GainNode; late: DelayNode; tone: BiquadFilterNode; back: GainNode };
  private hallKind = '';
  /** 山洞裡的回聲。k 為走進去多深；每個洞的尾巴不一樣：含聲洞慢半拍才還給你，風喉又短又亮，空牙悶悶地繞上去。 */
  cavern(k: number, kind: string | null): void {
    if (!this.ctx || (!this.hall && k <= 0)) return; const ctx = this.ctx, t = ctx.currentTime, s = this.buses();
    if (!this.hall) {
      const n = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { v += (Math.random() * 2 - 1 - v) * (0.6 - (0.42 * i) / n); d[i] = v * Math.exp((-6.2 * i) / n) * Math.min(1, i / 500); } }
      const send = new GainNode(ctx, { gain: 0 }), late = new DelayNode(ctx, { maxDelayTime: 1.5, delayTime: 0.05 }), tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3200, Q: 0.4 }), back = new GainNode(ctx, { gain: 0.2 });
      s.out.connect(send).connect(late).connect(tone); tone.connect(back).connect(late); tone.connect(new ConvolverNode(ctx, { buffer: ir })).connect(this.master!); tone.connect(new GainNode(ctx, { gain: 0.35 })).connect(this.master!); this.hall = { send, late, tone, back };
    }
    const h = this.hall; h.send.gain.setTargetAtTime(k * 0.75, t, 0.25);
    if (kind && kind !== this.hallKind) { this.hallKind = kind; const [d, f, b] = { lone: [0.62, 2600, 0.42], throat: [0.09, 5200, 0.3], tooth: [0.19, 1100, 0.48] }[kind] ?? [0.1, 3000, 0.2]; h.late.delayTime.setValueAtTime(d!, t); h.tone.frequency.setValueAtTime(f!, t); h.back.gain.setValueAtTime(b!, t); }
  }
  /** 從某個位置發出的聲音。room 表示聲音來自室內。 */
  async at(name: string, gain: number, p: readonly number[], rate = 1, room = false): Promise<void> {
    const ctx = this.ready(), buffer = await this.load(name), s = this.buses();
    const src = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate });
    src.connect(new GainNode(ctx, { gain })).connect(new PannerNode(ctx, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: 1.5, rolloffFactor: 1.25, positionX: p[0]!, positionY: p[1]!, positionZ: p[2]! })).connect(room ? s.room : s.out);
    src.start();
  }
  /** 持續的環境聲，回傳調整音量的函式。位置省略時四面八方都聽得到。 */
  async ambient(name: string, seconds: number, room: boolean, p?: readonly number[], rate = 1): Promise<(gain: number) => void> {
    const ctx = this.ready(), buffer = await this.load(name), s = this.buses();
    const src = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: PAD, loopEnd: PAD + seconds, playbackRate: rate }), g = new GainNode(ctx, { gain: 0 });
    const end = room ? s.room : s.out;
    if (p) src.connect(g).connect(new PannerNode(ctx, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: 1.4, rolloffFactor: 1.4, positionX: p[0]!, positionY: p[1]!, positionZ: p[2]! })).connect(end);
    else src.connect(g).connect(end);
    src.start(0, PAD);
    return (v) => g.gain.setTargetAtTime(v, ctx.currentTime, 0.35);
  }

  /** 三層配樂同時播放，只改變各層音量，切換時節拍不會跑掉。 */
  async music(mode: '關' | '探索' | '戰鬥' | '街角' | '野外'): Promise<void> {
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
    const level = { 關: [0, 0, 0], 探索: [0.55, 0.42, 0], 戰鬥: [0.3, 0.22, 0.75], 街角: [0.17, 0.05, 0], 野外: [0, 0, 0] }[mode];
    Object.values(this.layers).forEach((g, i) => g.gain.setTargetAtTime(level[i]!, ctx.currentTime, 0.45));
  }
}
