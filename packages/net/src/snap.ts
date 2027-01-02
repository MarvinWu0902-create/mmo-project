import { SIZE } from './pose.ts';

/** 伺服器的一份快照：第幾步、處理到你的第幾筆，以及動過的人。 */
export interface Snap { tick: number; ack: number; list: { id: number; pose: Uint8Array }[] }
const HEAD = 9, ONE = 2 + SIZE;
export function packSnap(tick: number, ack: number, list: readonly { id: number; pose: Uint8Array }[]): Uint8Array {
  const b = new Uint8Array(HEAD + list.length * ONE), v = new DataView(b.buffer);
  v.setUint32(0, tick >>> 0, true); v.setUint32(4, ack >>> 0, true); v.setUint8(8, list.length);
  list.forEach((q, i) => { v.setUint16(HEAD + i * ONE, q.id, true); b.set(q.pose, HEAD + i * ONE + 2); });
  return b;
}
export function readSnap(raw: unknown): Snap | null {
  if (!(raw instanceof Uint8Array) || raw.byteLength < HEAD) return null;
  const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), n = v.getUint8(8); if (raw.byteLength !== HEAD + n * ONE) return null;
  return { tick: v.getUint32(0, true), ack: v.getUint32(4, true), list: Array.from({ length: n }, (_, i) => ({ id: v.getUint16(HEAD + i * ONE, true), pose: raw.slice(HEAD + i * ONE + 2, HEAD + (i + 1) * ONE) })) };
}
