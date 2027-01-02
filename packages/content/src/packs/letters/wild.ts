import type { Letter } from '../kit.ts';

/** 書信刻文告示・野外。編號以 `wild.` 開頭。 */
export const letters: Letter[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'wild.pillar-sketch', title: '柱子的圖', sort: 'diary', by: 'person:n289', at: 'place:camp2', text: ['炭筆畫的舊環，從上往下看。', '柱子一根一根標了號，標到十三。', '十三旁邊寫著：「昨天沒有你。」'], from: '櫟鈴守夜時畫的，第二天就回城了，圖沒帶走。', links: ['legend:a.thirteenth', 'place:circle'] },
];
