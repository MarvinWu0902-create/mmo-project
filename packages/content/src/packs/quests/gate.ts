import type { Quest } from '../kit.ts';

/** 委託・城門與城西。編號以 `gate.` 開頭。 */
export const quests: Quest[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'gate.two-counts', kind: 'quest', name: '兩個數字', who: 'person:azhen', from: '阿榛的登記簿上，出去的比回來的多一個。那天他在門邊睡著了，漏記了一個出去找人的朋友。', links: ['place:town.tablet', 'letter:city.margin-note'],
    ask: ['登記簿的兩個數字對不起來。', '幫我問問那天在門口的人。只是對數字，不用多問。'], why: '他怕是自己那天打瞌睡，漏了一個沒回來的人。', turn: '多出來的那個人，是去替他找另一個人的。', snag: 'shame', plight: 'guilty', board: 'place:town.board', drop: '沒關係，我再數一次。',
    beats: [
      { id: 'count', do: 'look', at: 'place:town.tablet', hint: '阿榛說先到石碑旁邊，照簿子把名字對一遍。', say: [{ who: 'me', text: ['三十六個名字，最後一格是磨掉的。', '簿子上這一天，出去七個，回來六個。'] }], next: 'ask' },
      { id: 'ask', do: 'talk', at: 'person:muchuan', hint: '木川那天也在門口。他傍晚以後都在餘燈。', when: { hour: [17, 24] }, say: [{ who: 'person:muchuan', text: ['那天門邊坐著一個守衛，頭一點一點的。', '有個揹兩捆繩子的跑出去，喊了他一聲。他沒抬頭。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:azhen', hint: '回去找阿榛。要怎麼跟他說？', next: [
        { id: 'tell', pick: '把木川看到的告訴他', to: null, say: [{ text: ['……果然是我。', '揹兩捆繩子的，那是去找露丘他們的。', '那一欄我自己補上。你能不能，替我走一趟？'] }], after: [{ k: 'bond', who: 'person:azhen', n: 2 }, { k: 'open', ref: 'quest:gate.the-missing-one' }, { k: 'talk', rumor: 'rumor:wild.two-went' }] },
        { id: 'hide', pick: '說數字對得起來', to: null, say: [{ text: ['是嗎。那就好。', '他把簿子闔上，手在封面上按了很久。'] }], after: [{ k: 'bond', who: 'person:muchuan', n: -1 }, { k: 'place', nook: 'nook:city.gate-ledger', state: 'closed' }] },
      ] },
    ], after: [{ k: 'pay', n: 8 }] },
  { id: 'gate.the-missing-one', kind: 'quest', name: '揹兩捆繩子的人', who: 'person:azhen', from: '那個人沒有歸根。他把繩子綁在一處斷崖上，守著等人回來，不敢離開。', links: ['order:orders.ropes', 'rumor:wild.two-went'],
    ask: ['他往望風營地那邊去了。', '找到繩子，就找得到人。'], why: '阿榛想親口聽那個人罵他。', turn: '找到的人不肯回來，因為他還在等另外兩個。', snag: 'beast', plight: 'hopeful', drop: '……嗯。我換班以後自己去。', need: [{ did: 'quest:gate.two-counts', pick: 'tell' }],
    beats: [
      { id: 'out', do: 'go', at: 'place:camp0', hint: '出草原門，往望風營地走。', say: [{ who: 'me', text: ['火堆旁邊綁著一截紅繩，往坡下拉。'] }], next: 'wolf' },
      { id: 'wolf', do: 'choose', at: { near: 'place:camp0', r: 40 }, hint: '繩子另一頭坐著一隻缺耳的老狼。', next: [
        { id: 'draw', pick: '拔劍，趕牠走', to: 'fight' }, { id: 'sit', pick: '把劍放在地上，坐下來', to: 'still' } ] },
      { id: 'fight', do: 'fight', what: 'foe:wolf', n: 2, hint: '牠叫了同伴來。打退兩隻。', say: [{ who: 'me', text: ['老的那隻沒有動手。牠看了你一眼，走了。'] }], after: [{ k: 'bond', who: 'person:n49', n: -1 }], next: 'found' },
      { id: 'still', do: 'wait', at: { near: 'place:camp0', r: 40 }, n: 20, hint: '別動。看牠想做什麼。', say: [{ who: 'me', text: ['牠咬起繩子，走幾步，回頭等你。'] }], after: [{ k: 'talk', rumor: 'rumor:wild.one-ear' }], next: 'found' },
      { id: 'found', do: 'listen', at: { near: 'place:camp0', r: 60 }, hint: '坡下有人在唱歌，唱得很難聽。循著聲音過去。', say: [{ who: 'person:n49', text: ['唱歌是給下面的人聽的。聽得到，就知道往哪爬。', '跟阿榛說，簿子先別劃掉。'] }], next: 'back' },
      { id: 'back', do: 'talk', at: 'person:azhen', hint: '把話帶回去給阿榛。', say: [{ text: ['他有沒有罵我？', '……沒有啊。那比罵我還難受。'] }], next: null },
    ], after: [{ k: 'pay', n: 26 }, { k: 'title', id: 'title:orders.door-knocker' }, { k: 'open', ref: 'fellow:teams.rope-second' }] },
];
