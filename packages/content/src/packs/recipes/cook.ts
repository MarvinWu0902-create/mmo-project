import type { Recipe } from '../kit.ts';

/** 配方・煮食與藥草。編號以 `cook.` 開頭。 */
export const recipes: Recipe[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'cook.ember-soup', name: '餘燼湯', at: 'hearth', in: [['thing:rootyam', 1], ['thing:onion', 1], ['thing:raw.resin-tear', 1]], out: ['thing:food.ember-soup', 1], craft: '火要快滅的時候才下鍋。樹脂淚最後放，攪三圈就好。', teacher: 'person:heling', flaw: { in: [['thing:rootyam', 1], ['thing:onion', 1], ['thing:raw.resin-tear', 2]], out: ['thing:food.scorched-soup', 1], say: '鍋底冒出一股鞋子的味道。抄的人把「三圈」寫成了「三滴」。' }, from: '禾鈴的奶奶出城前一晚煮的就是這個。', links: ['place:inn', 'story:stories.empty-seat'] },
];
