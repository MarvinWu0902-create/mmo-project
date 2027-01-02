import type { Order, Title } from './kit.ts';

/** 組織與常駐小隊。編號以 `orders.` 開頭。 */
export const orders: Order[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'orders.ropes', name: '回繩會', seat: 'place:lane.west-wall', aim: '把繩子留在每一個回得來的地方。', people: ['fellow:teams.rope-second', 'person:n49', 'person:west.ropewright'], grudge: [{ with: 'order:orders.night-oil', why: '有一晚沒人添燈，回來的人多走了一整圈。' }], lines: [{ who: 'fellow:teams.rope-second', text: ['入會不用錢，會打結就行。', '解得開別人的結，才算會打。'] }], from: '一支隊伍出去五個人，靠一條繩子回來四個。四個人就成了會。', links: ['gear:charms.red-cord'] },
  { id: 'orders.night-oil', name: '添油的人', seat: 'place:town.chapel', aim: '不讓任何一盞路燈在凝時滅掉。', people: ['person:n35', 'person:n51', 'person:heling'], grudge: [{ with: 'order:orders.ropes', why: '他們拿燈柱綁繩子，綁歪了三根。' }], lines: [{ who: 'person:n35', text: ['我們沒有會。只是剛好都醒著。'] }], from: '燈堂輪夜的人私下湊的，帳上永遠多一壺油，沒人去查。', links: ['rumor:city.oil-jug'] },
];
/** 別人喊出來的稱號。編號以 `orders.` 開頭。 */
export const titles: Title[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'orders.door-knocker', name: '敲門的', who: 'person:azhen', say: '欸，敲門的，今天也要出去？', from: '阿榛記人只記習慣。你每次出城都敲兩下，就成了敲門的。', links: ['place:town.meadowgate', 'quest:gate.the-missing-one'] },
  { id: 'orders.late-one', name: '晚睡的', who: 'person:heling', say: '晚睡的，湯給你留在鍋裡。', from: '陪她等過一整晚的人，她就這樣叫。', links: ['story:stories.empty-seat', 'place:inn'] },
];
