import type { Gear } from '../kit.ts';

/** 佩件。編號以 `charms.` 開頭。 */
export const gear: Gear[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'charms.knock-bell', slot: 'charm', name: '敲門鈴', look: { shape: 'bell', tint: 46, trim: 'carve' }, feel: { weight: 0 }, quirk: 'loud', wear: 400, price: 16, sold: ['smithy'], say: '走路會響。響兩下，停一下。', from: '照著出城前敲門框的節奏打的。狼聽得到你，同伴也聽得到你。', links: ['legend:a.last-slot', 'title:orders.door-knocker', 'foe:more.one-ear'] },
  { id: 'charms.red-cord', slot: 'charm', name: '回繩', look: { shape: 'cord', tint: 4, trim: 'plain' }, feel: { weight: 0, recover: -0.02 }, quirk: 'catch', wear: 120, price: 9, sold: ['b73'], say: '繫的人要自己打結，別人打的不算。', from: '回繩會的人出門前繫上，回來才剪掉。', links: ['order:orders.ropes', 'person:n3', 'fellow:teams.rope-second'] },
];
