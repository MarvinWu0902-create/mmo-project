import type { Happening } from '../kit.ts';

/** 街頭場景。編號以 `more.` 開頭。 */
export const scenes: Happening[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'more.wrong-delivery', name: '送錯的椅子', at: 'place:lane.cloth', cast: [{ who: 'carrier', does: '扛著椅子敲第三扇門' }, { who: 'elder', does: '探頭說不是我的' }, { who: 'child', does: '坐上去試' }], lines: [{ who: 'me', text: ['椅背上貼著別人的名字，被雨暈開了。'] }], next: '隔天那張椅子擺在對面窗下，有人坐過，墊子是新的。', from: '訂椅子的人搬走了，沒有告訴木匠。', links: ['nook:city.third-bowl', 'person:zhudan', 'tune:tunes.third-door'] },
];
