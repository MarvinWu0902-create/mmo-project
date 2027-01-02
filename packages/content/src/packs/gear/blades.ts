import type { Gear } from '../kit.ts';

/** 武器。編號以 `blades.` 開頭。 */
export const gear: Gear[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'blades.long-breath', slot: 'blade', name: '慢燕', look: { shape: 'thin', tint: 200, trim: 'hem' }, feel: { windup: 0.03, recover: -0.06, weight: -1 }, quirk: 'quiet', wear: 200, price: 48, sold: ['b29'], say: '上一位主人說，它比他先回家。', from: '一個獨行的登環者退回來的。起手慢，收得快，出鞘沒有聲音。', links: ['person:n1', 'fellow:lone.half-map', 'place:b29'] },
  { id: 'blades.door-bar', slot: 'blade', name: '門閂', look: { shape: 'heavy', tint: 24, trim: 'plain' }, feel: { windup: 0.08, recover: 0.1, reach: 0.15, weight: 2, ruin: 1.3 }, wear: 320, price: 62, sold: ['b321'], few: 1, say: '它以前真的是一根門閂。', from: '慢火打鐵的柚橋，拿老家的門閂包了鐵。揮起來像在關門。', links: ['person:n11', 'place:b321', 'person:east.cold-bellows'] },
];
