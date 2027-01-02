import type { Thing } from '../kit.ts';

/** 東西・紀念與信物。編號以 `keep.` 開頭。 */
export const things: Thing[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'keep.rubbing', name: '拓下來的空格', icon: 'letter', tint: 210, stack: 1, price: 2, buys: ['books'], uses: [{ k: 'show', to: 'person:n4', tells: 'rumor:city.same-knife' }, { k: 'gift', to: 'person:azhen', n: 3 }], say: '黑的地方是石頭，白的地方是有人不想讓你看的。', from: '用炭條和空白書頁，從石碑最後一格拓下來的。', links: ['legend:a.last-slot', 'place:town.tablet'] },
  { id: 'keep.blank-leaf', name: '空白書頁', icon: 'letter', tint: 50, stack: 10, price: 1, sold: ['books'], uses: [{ k: 'craft', for: 'recipe:smith.rubbing' }, { k: 'gift', to: 'person:n33', n: 2 }], say: '對著光看，隔壁那一頁的字壓了過來。', from: '缺頁書屋從裝訂壞掉的書裡拆下來的，一張一張賣。', links: ['place:b95', 'recipe:smith.rubbing'] },
  { id: 'keep.other-pack', name: '別人的背包', icon: 'bag', tint: 110, stack: 1, price: 1, buys: ['stall'], uses: [{ k: 'gift', to: 'person:n49', n: 4 }, { k: 'show', to: 'person:azhen', tells: 'rumor:wild.two-went' }], say: '帶子收得很短，背的人比你矮。', from: '露丘的隊友留下的。他背著兩個背包走了三天。', links: ['road:more.two-packs', 'quest:gate.the-missing-one'] },
];
