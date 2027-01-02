import type { Nook } from '../kit.ts';

/** 小角落・城裡。編號以 `city.` 開頭。 */
export const nooks: Nook[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'city.third-shoe', set: 'shoes', fits: ['door'], zone: ['鐵砧區'], rare: 1, verbs: [{ label: '把鞋擺正', say: ['三隻鞋。兩隻左腳。', '右腳那隻的鞋底是新的，沒走過路。'], tells: 'rumor:city.left-foot' }], from: '一家三口各留一隻，出遠門的那個把右腳帶走了。', links: ['place:lane.anvil', 'quest:anvil.left-glove'] },
  { id: 'city.gate-ledger', set: 'book', fits: ['door', 'wall'], zone: ['城門區'], rare: 2, verbs: [{ label: '翻登記簿', say: ['出去七個，回來六個。', '第七行的墨特別淡，像是寫的人不確定。'] }], states: { closed: { verbs: [{ label: '看登記簿', say: ['簿子闔著，上面壓了一塊石頭。'] }] } }, from: '阿榛換班時放在門邊的，任何人都可以看，只是沒人看。', links: ['person:azhen', 'quest:gate.two-counts', 'place:town.meadowgate'] },
  { id: 'city.worn-slot', set: 'carving', fits: ['corner'], zone: ['餘燈街角'], rare: 2, verbs: [{ label: '摸最後一格', say: ['比旁邊凹一點。', '磨得很仔細，連邊角都修圓了。'] }, { label: '問旁邊的老人家', say: ['「有人夜裡拿刀去刮的。」她說，「刮得很慢。」'], tells: 'legend:a.last-slot' }], states: { line: { verbs: [{ label: '摸最後一格', say: ['多了一道新的線，很淺。', '像是名字的第一筆。'] }] } }, from: '石碑背光的那一面，放花的人都繞過它。', links: ['place:town.tablet', 'person:n50', 'legend:a.last-slot'] },
  { id: 'city.third-bowl', set: 'bowl', fits: ['window'], zone: ['城門區', '餘燈街角'], rare: 2, verbs: [{ label: '看窗邊的碗', say: ['碗是空的，底下壓著半張單子。'], tells: 'letter:city.short-list' }], states: { two: { verbs: [{ label: '看窗邊的碗', say: ['現在有兩個了。一個是涼的，一個還溫。'] }] } }, from: '城門區好幾戶人家都會多擺一副碗筷，等的人不一樣。', links: ['person:n0', 'place:inn', 'story:stories.empty-seat'] },
];
