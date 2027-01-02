import { Rng } from './rng.ts';
import type { Land } from './wild.ts';

/** 會自己作曲的配樂。每片地有自己的音階、動機與樂器；大多數時間是安靜的，聲音出現時才會被聽見。 */
export type Voice = 'harp' | 'flute' | 'glass' | 'pad' | 'choir' | 'low';
/** pitch 為半音，0 是 D4；at 為幾秒後響起。 */
export interface Note { voice: Voice; pitch: number; gain: number; at: number; pan: number }
export interface Moment { land: Land; /** 夜晚 0 到 1。 */ night: number; /** 離地多高，公尺。 */ high: number; speed: number; glide: boolean; climb: boolean; ride: boolean; /** 根底舊燈點亮的比例。 */ lit: number; danger: boolean; rain: number }
interface Style { scale: number[]; /** 動機：音階上的級數與拍長。 */ theme: [number, number][]; lead: Voice; reply: Voice | null; bed: [Voice, number[]]; beat: number; /** 兩句之間安靜多久。 */ rest: [number, number]; oct: number }
export const STYLES: Record<Land, Style> = {
  meadow: { scale: [0, 2, 4, 7, 9], theme: [[2, 1], [3, 0.5], [4, 1.5], [3, 1], [5, 2]], lead: 'harp', reply: 'flute', bed: ['pad', [0, 7]], beat: 0.56, rest: [7, 17], oct: 0 },
  forest: { scale: [0, 2, 3, 5, 7, 9, 10], theme: [[4, 1.5], [3, 0.5], [2, 1], [4, 1], [0, 2.5]], lead: 'flute', reply: 'harp', bed: ['pad', [-5, 2]], beat: 0.64, rest: [9, 20], oct: 0 },
  marsh: { scale: [0, 2, 4, 6, 9, 11], theme: [[3, 2], [5, 1], [4, 1], [2, 3]], lead: 'glass', reply: 'glass', bed: ['pad', [0, 6]], beat: 0.8, rest: [8, 18], oct: 0 },
  high: { scale: [0, 2, 7, 9], theme: [[0, 1], [2, 2], [3, 1], [4, 3]], lead: 'flute', reply: null, bed: ['low', [-12, -5]], beat: 0.78, rest: [10, 24], oct: 0 },
  ruin: { scale: [0, 1, 5, 7, 8], theme: [[3, 1], [2, 1], [1, 1.5], [0, 2.5]], lead: 'harp', reply: 'glass', bed: ['low', [-12, -11]], beat: 0.72, rest: [9, 22], oct: -1 },
  pith: { scale: [0, 3, 5, 7, 10], theme: [[0, 2], [2, 2], [1, 3]], lead: 'glass', reply: 'choir', bed: ['low', [-12, -7]], beat: 0.9, rest: [8, 18], oct: 0 },
  // 捲皮谷：跳著走、愛打結的五聲；蜜階：慢得拉絲的六聲
  curl: { scale: [0, 2, 3, 7, 9], theme: [[0, 0.5], [3, 0.5], [1, 1], [4, 0.5], [2, 2]], lead: 'harp', reply: 'harp', bed: ['low', [-12, 0]], beat: 0.5, rest: [8, 18], oct: 0 },
  honey: { scale: [0, 2, 4, 5, 9, 11], theme: [[5, 3], [4, 1], [5, 1], [2, 3.5]], lead: 'glass', reply: 'flute', bed: ['pad', [0, 4]], beat: 0.92, rest: [8, 18], oct: 0 },
  deep: { scale: [0, 3, 5, 7, 10], theme: [[4, 1.5], [3, 1.5], [2, 1], [3, 3]], lead: 'glass', reply: 'choir', bed: ['choir', [-5, 0]], beat: 0.86, rest: [6, 15], oct: 0 },
};
/** 音階上的第幾級；超過一個八度就往上疊。 */
export const degree = (s: readonly number[], n: number): number => s[((n % s.length) + s.length) % s.length]! + 12 * Math.floor(n / s.length);

export class Score {
  private wait = 4; private air = 0; private step = 0; private said = 0; private bed = 8; private foot = 0;
  private land: Land | null = null; private walk = 2; private readonly rng: Rng;
  constructor(seed = 5) { this.rng = new Rng(seed); }
  /** 一句完整的動機，用在找到新地方的時候：那片地的曲子，第一次完整地響起。 */
  arrive(land: Land): Note[] {
    const s = STYLES[land], out = this.phrase(s, 0, 1.25, true), end = out.reduce((a, n) => Math.max(a, n.at), 0) + s.beat * 1.5;
    for (const [i, p] of [0, 2, 4, 7].entries()) out.push({ voice: i < 2 ? 'pad' : s.lead, pitch: degree(s.scale, p), gain: 0.55, at: end + i * 0.09, pan: (i - 1.5) * 0.3 });
    this.wait = 14; return out;
  }
  private phrase(s: Style, lift: number, gain: number, pure = false): Note[] {
    const out: Note[] = []; let at = 0; const n = pure ? s.theme.length : Math.max(3, s.theme.length - this.rng.int(0, 1)), drift = pure ? 0 : this.rng.int(-1, 2), pan = this.rng.range(-0.4, 0.4);
    for (let i = 0; i < n; i++) {
      const [d, b] = s.theme[i]!, late = i >= n - 2 && !pure ? this.rng.int(-1, 1) : 0;
      out.push({ voice: s.lead, pitch: degree(s.scale, d + drift + late) + 12 * (s.oct + lift), gain: gain * (i === 0 ? 0.8 : 0.62 + 0.2 * this.rng.next()), at, pan });
      at += b * s.beat * (pure ? 1 : this.rng.range(0.94, 1.1));
    }
    // 有時候另一個聲音在遠處回應後半句
    if (s.reply && (pure || this.rng.next() < 0.45)) for (let i = Math.max(0, n - 3), t = at + s.beat; i < n; i++) { const [d, b] = s.theme[i]!; out.push({ voice: s.reply, pitch: degree(s.scale, d + drift + 2) + 12 * (s.oct + lift), gain: gain * 0.34, at: t, pan: -pan }); t += b * s.beat; }
    return out;
  }
  /** 往前走 dt 秒，回傳這段時間該響起的音。 */
  next(dt: number, m: Moment): Note[] {
    const out: Note[] = [], s = STYLES[m.land];
    if (m.danger) { this.wait = Math.max(this.wait, 7); return out; }
    if (m.land !== this.land) { if (this.land !== null) this.wait = Math.min(this.wait, 2.5); this.land = m.land; }
    // 滑翔：撥弦隨速度加快，隨高度往上；慢下來就停
    if (m.glide) {
      this.air += dt * (1.1 + m.speed * 0.19);
      while (this.air > 1) { this.air -= 1; this.step++; if (this.step % 8 === 7 || (m.speed < 7 && this.step % 2)) continue; this.walk += this.rng.int(-1, 1) + (this.walk > 7 ? -1 : this.walk < 0 ? 1 : 0); const o = m.high > 60 ? 1 : 0; out.push({ voice: m.land === 'deep' ? 'glass' : 'harp', pitch: degree(s.scale, this.walk + (this.step % 4 === 0 ? 0 : 2)) + 12 * o, gain: Math.min(0.5, 0.16 + m.speed * 0.017), at: 0, pan: Math.sin(this.step * 0.7) * 0.5 }); }
      this.wait = Math.max(this.wait, 5); return out;
    }
    this.air = 0;
    // 騎在馱山獸上：很低的腳步
    if (m.ride) { this.foot -= dt; if (this.foot < 0) { this.foot = 4.4; out.push({ voice: 'low', pitch: -12 + (this.said % 2 ? 7 : 0), gain: 0.6, at: 0, pan: 0 }); } }
    this.bed -= dt; if (this.bed < 0) { this.bed = this.rng.range(16, 30); const [v, ps] = s.bed; ps.forEach((p, i) => out.push({ voice: v, pitch: p, gain: (v === 'choir' ? 0.2 + 0.25 * m.lit : 0.3) * (1 - m.rain * 0.3), at: i * 1.4, pan: i ? 0.3 : -0.3 })); }
    this.wait -= dt; if (this.wait > 0) return out;
    const quiet = 1 + m.night * 0.5 + (m.climb ? 0.4 : 0); this.said++;
    out.push(...this.phrase(s, m.high > 45 ? 1 : m.night > 0.6 && m.land !== 'deep' ? (this.said % 2 ? 0 : 1) : 0, 0.5 + 0.1 * m.lit));
    // 每四句，從頭到尾把動機說一次，讓人記得住
    if (this.said % 4 === 0) { const end = out.reduce((a, n) => Math.max(a, n.at), 0) + 2; out.push(...this.phrase(s, 0, 0.5, true).map((n) => ({ ...n, at: n.at + end }))); }
    this.wait = out.reduce((a, n) => Math.max(a, n.at), 0) + this.rng.range(...s.rest) * quiet; return out;
  }
}
