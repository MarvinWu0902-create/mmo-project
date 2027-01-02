import type { Gear } from '../kit.ts';

/** 衣、手、腳、葉翼。編號以 `wear.` 開頭。 */
export const gear: Gear[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'wear.warm-wraps', slot: 'hands', name: '暖手布', look: { shape: 'wraps', tint: 22, trim: 'hem' }, feel: { weight: 0, recover: -0.01 }, quirk: 'warm', wear: 160, price: 12, sold: ['tailor'], say: '打結的那一面朝外，才脫得下來。', from: '細線的杉籃給守夜的人做的，後來登環者也來要。', links: ['recipe:smith.warm-wraps', 'person:n3', 'quest:anvil.left-glove'] },
  { id: 'wear.left-glove', slot: 'hands', name: '單隻鐵匠手套', look: { shape: 'mitts', tint: 14, trim: 'carve' }, feel: { weight: 1, recover: 0.02, ruin: 1.08 }, quirk: 'grip', wear: 260, price: 20, buys: ['smithy'], say: '只有左手。內側縫著一個「歌」字。', from: '棉歌的師傅留下的。右手那隻他自己戴走了。', links: ['quest:anvil.left-glove', 'person:n1', 'place:b29'] },
];
