/** 一位登環者此刻的樣子。欄位、單位與範圍只在這裡寫一次，三種連線共用。 */
export const VERSION = 1;
/** n 的單位：送出端自己的步數，每秒 60。收到的人靠它排順序，也靠它還原走路的節奏。 */
export const STEP = 60;
export const MODES = ['walk', 'crouch', 'sit', 'climb', 'glide', 'sword', 'down', 'rest'] as const;
export type PoseMode = (typeof MODES)[number];
/** 招呼的種類；坐下是一種姿勢，不在這裡。 */
export const CALLS = ['wave', 'nod', 'point'] as const;
export type Call = (typeof CALLS)[number];
/** 可以借用的外觀組合。 */
export const LOOKS = 495;
export interface Pose {
  n: number; x: number; y: number; z: number;
  /** 身體朝向（弧度），和鏡頭相同：0 看 -z。 */ yaw: number;
  mode: PoseMode; /** 外觀編號。 */ look: number;
  /** 打了幾次招呼（滿 256 歸零）；數字變了就是剛做了一次 call。 */ hi: number; call: Call;
  /** 結伴代號，0 為沒有。 */ group: number;
}
/** 網路上的樣子：全部是整數。 */
export type Wire = [v: number, n: number, x: number, y: number, z: number, yaw: number, mode: number, look: number, hi: number, call: number, group: number];
/** 每一欄的下限與上限，順序同 Wire。座標單位 1/50 公尺，範圍同存檔。 */
export const RANGE: readonly (readonly [number, number])[] = [[VERSION, VERSION], [0, 0xffffffff], [-100000, 200000], [-10000, 45000], [-100000, 100000], [0, 6283], [0, MODES.length - 1], [0, LOOKS - 1], [0, 255], [0, CALLS.length - 1], [0, 9999]];
/** 二進位一筆的長度。 */
export const SIZE = 21;

const clamp = (v: number, i: number): number => { const [lo, hi] = RANGE[i]!; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : Math.min(hi, Math.max(lo, 0)); };
const TURN = Math.PI * 2;

export function toWire(p: Pose): Wire {
  const yaw = ((p.yaw % TURN) + TURN) % TURN;
  return [VERSION, clamp(p.n, 1), clamp(p.x * 50, 2), clamp(p.y * 50, 3), clamp(p.z * 50, 4), clamp(yaw * 1000, 5), MODES.indexOf(p.mode), clamp(p.look, 7), p.hi & 255, CALLS.indexOf(p.call), clamp(p.group, 10)];
}
/** 已經檢查過的整數換回單位；檢查在 guard.ts。 */
export function fromWire(w: readonly number[]): Pose {
  return { n: w[1]!, x: w[2]! / 50, y: w[3]! / 50, z: w[4]! / 50, yaw: w[5]! / 1000, mode: MODES[w[6]!]!, look: w[7]!, hi: w[8]!, call: CALLS[w[9]!]!, group: w[10]! };
}

const u24 = (v: DataView, o: number, n: number): void => { v.setUint8(o, n & 255); v.setUint16(o + 1, n >>> 8, true); };
const r24 = (v: DataView, o: number): number => v.getUint8(o) + v.getUint16(o + 1, true) * 256;
export function pack(w: Wire, out = new Uint8Array(SIZE), at = 0): Uint8Array {
  const v = new DataView(out.buffer, out.byteOffset + at, SIZE);
  v.setUint8(0, w[0]); v.setUint32(1, w[1], true); u24(v, 5, w[2] + 100000); v.setUint16(8, w[3] + 10000, true); u24(v, 10, w[4] + 100000); v.setUint16(13, w[5], true); v.setUint8(15, w[6] | (w[9] << 4)); v.setUint16(16, w[7], true); v.setUint8(18, w[8]); v.setUint16(19, w[10], true);
  return out;
}
/** 只負責拆開；數字對不對由 guard.ts 判斷。 */
export function unpack(b: Uint8Array): number[] | null {
  if (b.byteLength !== SIZE) return null;
  const v = new DataView(b.buffer, b.byteOffset, SIZE), m = v.getUint8(15);
  return [v.getUint8(0), v.getUint32(1, true), r24(v, 5) - 100000, v.getUint16(8, true) - 10000, r24(v, 10) - 100000, v.getUint16(13, true), m & 15, v.getUint16(16, true), v.getUint8(18), m >> 4, v.getUint16(19, true)];
}
