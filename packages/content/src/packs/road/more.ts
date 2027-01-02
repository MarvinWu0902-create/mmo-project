import type { Foe, Road } from '../kit.ts';

/** 路上的事。編號以 `more.` 開頭。 */
export const roads: Road[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'more.two-packs', name: '兩個背包', at: { near: 'place:wild.split-stump', r: 60 }, cast: ['person:n49'], see: ['一個人背著兩個背包，走走停停。', '後面那個，帶子收得很短。'], from: '露丘的隊友走不動了，要他先把背包帶回城。', links: ['person:n49', 'quest:gate.the-missing-one'],
    ends: [
      { id: 'carry', pick: '替他背一個', say: ['他把比較輕的那個給你。', '走到看得見城門的地方，他說：「裡面是別人的，所以我才不敢放下來。」'], after: [{ k: 'bond', who: 'person:n49', n: 2 }, { k: 'give', item: 'thing:keep.other-pack', n: 1 }], later: ['那天謝了。', '另一個背包，你什麼時候拿來都行。'] },
      { id: 'ask', pick: '問他另一個是誰的', say: ['他停下來想了很久。', '「還沒決定要不要還。」'], after: [{ k: 'talk', rumor: 'rumor:wild.two-went' }], later: ['你上次問我的那件事。我還了。', '他媽媽留我吃了飯。'] },
    ] },
];
/** 有名字的老狼與其他個體。編號以 `more.` 開頭。 */
export const foes: Foe[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'more.one-ear', name: '缺耳', at: 'place:den.far', mark: '左耳只剩一半，口子很齊，不是咬的。', wont: '先繞到你看不到的那一邊，坐下來等。', spare: '放下劍，牠會把你看過的路讓出來。', from: '草原狼群的老母狼，不再帶隊，專門把人引開。', links: ['place:camp0', 'rumor:wild.one-ear', 'thing:food.scorched-soup'] },
];
