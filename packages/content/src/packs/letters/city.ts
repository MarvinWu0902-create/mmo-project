import type { Letter } from '../kit.ts';

/** 書信刻文告示・城裡。編號以 `city.` 開頭。 */
export const letters: Letter[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'city.short-list', title: '夾在門縫的單子', sort: 'list', by: 'person:n0', at: 'place:b2', text: ['鹽。蛋。別再買燭台。', '（最後一行被劃掉三次）問他要不要回來吃飯。'], from: '木針寫給自己的。「他」是搬去城東的兒子。', links: ['place:lane.long', 'nook:city.third-bowl'] },
  { id: 'city.margin-note', title: '簿子邊上的畫', sort: 'diary', by: 'person:n4', at: 'place:b95', text: ['紙先哈氣，炭橫著走，不要壓。', '旁邊畫了一隻貓，貓的尾巴拓得很清楚。', '底下一行小字：石碑最後一格，不敢拓。'], from: '霧尾整理缺頁時隨手畫的，原本要教芽豆拓樹皮。', links: ['recipe:smith.rubbing', 'legend:a.last-slot'] },
];
