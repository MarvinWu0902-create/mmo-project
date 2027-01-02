import type { Dial, Ears } from './link.ts';

/** 壞掉的網路：delay 與 jitter 為單程毫秒，loss 為掉包比例，cut 為每隔幾秒斷訊一次、一次三秒（0 為不斷）。 */
export interface Weather { delay: number; jitter: number; loss: number; cut: number }
export interface Lab { /** 毫秒。 */ now(): number; later(run: () => void, ms: number): void; /** 0 到 1 的亂數。 */ roll(): number }
const DARK = 3000;
/** 一個方向的水管。stream 為真時像 TCP：不會掉，但會卡住再一次全到，而且永遠照順序；否則真的會掉。 */
export function pipe(w: Weather, lab: Lab, stream: boolean): (run: () => void) => void {
  let clear = -1; const t0 = lab.now();
  return (run) => {
    const now = lab.now(), into = w.cut > 0 ? (now - t0) % (w.cut * 1000) : -1, dark = w.cut > 0 && now - t0 >= w.cut * 1000 && into < DARK, lost = lab.roll() < w.loss;
    if (!stream && (dark || lost)) return;
    let at = now + w.delay + lab.roll() * w.jitter;
    if (stream) { if (dark) at += DARK - into; if (lost) at += Math.max(200, w.delay * 2); at = Math.max(at, clear + 0.01); clear = at; }
    lab.later(run, at - now);
  };
}
/** 把任何一種連線放進壞天氣裡；兩個方向各自算。 */
export const bad = (dial: Dial, w: Weather, lab: Lab): Dial => async (ears) => {
  let stream = true; const hold: (() => void)[] = []; let inn: ((run: () => void) => void) | null = null;
  const go = (run: () => void): void => { if (inn) inn(run); else hold.push(run); };
  const wrapped: Ears = { pose: (i, r) => go(() => ears.pose(i, r)), card: (i, r, m) => go(() => ears.card(i, r, m)), gone: (i) => go(() => ears.gone(i)), lost: () => ears.lost() };
  const link = await dial(wrapped); if (!link) return null;
  stream = link.kind !== 'room'; inn = pipe(w, lab, stream); for (const q of hold.splice(0)) inn(q);
  const out = pipe(w, lab, stream);
  return { ...link, pose: (p) => { const q = { ...p }; out(() => link.pose(q)); }, card: (n) => out(() => link.card(n)), close: () => link.close() };
};
