import type { Rumor } from '../kit.ts';

/** 風聲・野外。編號以 `wild.` 開頭。 */
export const rumors: Rumor[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'wild.pillar-count', by: ['climber', 'child'], say: ['舊環的柱子，每個人數的都不一樣。', '我隊裡三個人，數出三個數字，差點打起來。'], note: '舊環的柱子，每個人數出來的都不一樣。', about: 'legend:a.thirteenth', truth: 'yes', told: ['數錯柱子的人，會被留下來當柱子。'], from: '舊環營地回來的登環者常為這件事吵架。', links: ['place:circle', 'place:camp2'] },
  { id: 'wild.two-went', by: ['guard', 'person:n49'], say: ['有個人揹著兩捆繩子跑出去找人。', '簿子上沒寫他。守衛自己也不提。'], note: '有人揹著兩捆繩子出城，沒有登記。', about: 'quest:gate.the-missing-one', truth: 'yes', told: ['有人出城從來不登記，因為他根本沒有名字。'], from: '那天在城門口擺攤的人看到的。', links: ['place:town.meadowgate', 'order:orders.ropes'] },
  { id: 'wild.one-ear', by: ['climber', 'gardener'], say: ['草原那隻缺耳的老狼，會幫人帶路。', '你不信，就把劍放下試試。'], note: '草原有隻缺耳的老狼。放下劍，牠會帶路。', about: 'foe:more.one-ear', truth: 'half', wrong: '牠是要把人帶離自己的窩。', told: ['缺耳的狼以前是人養的。'], from: '被牠帶出草原的人，都以為是自己運氣好。', links: ['place:camp0', 'nook:wild.cold-fire'] },
];
