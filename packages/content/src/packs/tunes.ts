import type { Tune } from './kit.ts';

/** 樂句。編號以 `tunes.` 開頭。 */
export const tunes: Tune[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'tunes.last-orders', name: '收杯子的人', notes: "5 5 6 - 3 _ 2 1 - _ 5, 1 2 - 1 - -", by: 'person:heling', words: ['最後一個杯子留給門', '門不喝，風會喝'], from: '餘燈打烊時禾鈴哼的，她說是奶奶教的，少了一句。', links: ['place:inn', 'story:stories.empty-seat'] },
  { id: 'tunes.third-door', name: '第三扇門', notes: "1 1 3 5 _ 5 3 1 - 2 2 4 6 _ 5 - -", by: 'person:zhudan', words: ['敲第一扇，不是你', '敲第二扇，不是你', '敲第三扇，狗出來了'], from: '送貨的人邊走邊編的，每天多一扇門。', links: ['place:lane.cloth', 'scene:more.wrong-delivery'] },
];
