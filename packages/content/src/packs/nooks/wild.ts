import type { Nook, Place } from '../kit.ts';

/** 小角落・野外。編號以 `wild.` 開頭。 */
export const nooks: Nook[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'wild.cold-fire', set: 'campfire', fits: ['clearing', 'path', 'camp'], zone: ['meadow', 'ruin'], rare: 1, verbs: [{ label: '摸摸灰', say: ['還有一點溫。', '四個人坐過，有一個沒坐下，在旁邊來回走。'] }, { label: '翻開石頭', say: ['石頭底下壓著一截沒燒完的炭。'], gives: 'thing:tool.charcoal' }], states: { lamp: { set: 'lantern', verbs: [{ label: '看那盞燈', say: ['灰旁邊多了一盞燈，沒有點。', '提把上有兩道敲過的印子。'] }] } }, from: '回繩會的人出城第一晚都在這附近過夜。', links: ['order:orders.ropes', 'rumor:wild.one-ear', 'place:camp0'] },
];
/** 新的野外地名。編號以 `wild.` 開頭。 */
export const places: Place[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'wild.split-stump', name: '兩半樹頭', x: 262, z: 30, r: 12, kind: 'wild', from: '一棵被順著紋路劈開的樹，兩半各自又長出新芽。回繩會拿它當第一個綁繩子的點。', links: ['order:orders.ropes', 'road:more.two-packs', 'foe:more.one-ear'] },
];
