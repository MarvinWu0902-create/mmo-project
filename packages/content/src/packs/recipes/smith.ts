import type { Recipe } from '../kit.ts';

/** 配方・打鐵與縫製。編號以 `smith.` 開頭。 */
export const recipes: Recipe[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'smith.warm-wraps', name: '暖手布', at: 'loom', in: [['thing:patch', 2], ['thing:mane', 2]], out: ['gear:wear.warm-wraps', 1], craft: '鬃毛要逆著放，不然會扎。', teacher: 'person:n3', from: '杉籃給守夜的人做手套時試出來的。', links: ['quest:anvil.left-glove'] },
  { id: 'smith.fine-oil', name: '細油', at: 'forge', in: [['thing:raw.resin-tear', 3]], out: ['thing:tool.fine-oil', 1], craft: '看到第一個泡就離火。等到第二個，就只能拿去黏鞋底。', teacher: 'person:n1', from: '棉歌從師傅那裡學的，師傅只講過一次。', links: ['quest:anvil.left-glove', 'place:b29'] },
  { id: 'smith.rubbing', name: '拓石', at: 'camp', in: [['thing:tool.charcoal', 1], ['thing:keep.blank-leaf', 1]], out: ['thing:keep.rubbing', 1], craft: '紙先哈一口氣，再蓋上去。炭要橫著走。', teacher: 'letter:city.margin-note', from: '書商在簿子邊上隨手畫的做法，本來是給孩子抄樹皮用的。', links: ['legend:a.last-slot'] },
];
