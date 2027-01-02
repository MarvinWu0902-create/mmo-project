import type { Thing } from '../kit.ts';

/** 東西・吃的喝的。編號以 `food.` 開頭。 */
export const things: Thing[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'food.ember-soup', name: '餘燼湯', icon: 'soup', tint: 18, stack: 5, price: 6, buys: ['inn'], uses: [{ k: 'eat', heal: 26, warm: 3 }, { k: 'gift', to: 'person:muchuan', n: 3 }], say: '最後一口會刮到一點炭。', from: '餘燈收火前，拿鍋底剩的料再煮一次。禾鈴的奶奶教的。', links: ['recipe:cook.ember-soup', 'place:inn'] },
  { id: 'food.scorched-soup', name: '糊掉的湯', icon: 'soup', tint: 0, stack: 5, price: 1, buys: ['stall'], uses: [{ k: 'eat', heal: 5 }, { k: 'lure', foe: 'foe:wolf' }], say: '你不想知道底下那層是什麼。', from: '照著抄錯的配方煮出來的。狼倒是喜歡這個味道。', links: ['recipe:cook.ember-soup', 'thing:food.ember-soup'] },
];
