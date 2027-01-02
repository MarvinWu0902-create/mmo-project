import { fromWire, RANGE, unpack, type Pose } from './pose.ts';

/** 所有外來的位置只經過這裡。有一欄不對就整筆丟掉，不修補。 */
export function readPose(raw: unknown): Pose | null {
  const w = raw instanceof Uint8Array ? unpack(raw) : raw;
  if (!Array.isArray(w) || w.length !== RANGE.length) return null;
  for (let i = 0; i < RANGE.length; i++) { const v: unknown = w[i], [lo, hi] = RANGE[i]!; if (typeof v !== 'number' || !Number.isInteger(v) || v < lo || v > hi) return null; }
  return fromWire(w as number[]);
}

// ---- 名字 ----
/** 名字最寬幾格：一個漢字兩格，英文數字一格。 */
export const WIDE = 16;
const PLAIN = /^[\p{Script=Han}\p{Script=Bopomofo}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}A-Za-z0-9·ー]+$/u;
/** 冒充管理者的，以及罵人的。只擋明顯的；真的看不順眼，還可以選擇不看這個人。 */
const BAD = ['官方', '管理員', '管理者', '客服', '系統', '總監', '開發者', '工作人員', 'admin', 'system', 'moderator', 'official', 'support', '幹你', '幹妳', '操你', '操妳', '肏', '他媽', '你媽', '媽的', '雞巴', '機掰', '雞掰', '婊', '妓', '賤人', '智障', '低能', '強姦', '強暴', '支那', '納粹', '希特勒', '自殺', 'fuck', 'shit', 'bitch', 'cunt', 'nigg', 'faggot', 'rape', 'nazi', 'hitler', 'porn'];
const LEET: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };
export const width = (s: string): number => [...s].reduce((a, c) => a + (c.charCodeAt(0) < 256 ? 1 : 2), 0);
/** 名字哪裡不行；可以用就回 null。 */
export function fault(raw: unknown): 'type' | 'short' | 'long' | 'char' | 'word' | null {
  if (typeof raw !== 'string') return 'type';
  if (raw.length > 64) return 'long';
  const s = raw.normalize('NFKC').trim();
  if (!s) return 'short';
  if (!PLAIN.test(s)) return 'char';
  const w = width(s); if (w < 2) return 'short'; if (w > WIDE) return 'long';
  const flat = s.toLowerCase().replace(/[·ー]/g, ''), loose = flat.replace(/[013457]/g, (c) => LEET[c]!);
  return BAD.some((b) => flat.includes(b) || loose.includes(b)) ? 'word' : null;
}
/** 檢查過的名字；不行就回 null，由呼叫的人換成預設的稱呼。 */
export const readName = (raw: unknown): string | null => (fault(raw) ? null : (raw as string).normalize('NFKC').trim());
const DO = ['拾葉', '問枝', '聽髓', '踏苔', '逐風', '提燈', '數環', '攀霧', '尋蜜', '渡澤', '枕根', '掬露', '望冠', '隨鐘'], WHO = ['客', '人', '行者', '旅者', '遠客', '過客'];
/** 沒取名字的登環者怎麼稱呼；同一個數字永遠同一個名字。 */
export const callName = (seed: number): string => { const n = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 0)); return DO[n % DO.length]! + WHO[Math.floor(n / DO.length) % WHO.length]!; };
export const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

// ---- 太多、太快 ----
/** 一位對方的水龍頭：每秒最多 rate 筆，連續 20 筆壞資料就再也不聽。時間由外面給（毫秒）。 */
export class Gate {
  private left: number; private last = -1; private bad = 0; shut = false;
  constructor(private readonly rate = 25, private readonly burst = 45) { this.left = burst; }
  /** 這一筆要不要看。 */
  pass(now: number): boolean {
    if (this.shut) return false;
    if (this.last >= 0) this.left = Math.min(this.burst, this.left + (Math.max(0, now - this.last) / 1000) * this.rate);
    this.last = now; if (this.left < 1) return false; this.left--; return true;
  }
  /** 看完之後是好是壞。 */
  mark(good: boolean): void { this.bad = good ? 0 : this.bad + 1; if (this.bad >= 20) this.shut = true; }
}
/** 比這個快就是換了地方，不是走過去的（公尺／秒）。 */
export const FAST = 40; const FALL = 90;
/** 從 a 到 b 是不是瞬移。least 為兩筆之間最少算多久，避免除以很小的數。 */
export function leapt(a: Pose, b: Pose, least = 0.05): boolean { const t = Math.max(least, (b.n - a.n) / 60); return Math.hypot(b.x - a.x, b.z - a.z) > FAST * t + 1 || Math.abs(b.y - a.y) > FALL * t + 1; }
