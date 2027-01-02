import type { Quest } from '../kit.ts';

/** 委託・鐵砧區。編號以 `anvil.` 開頭。 */
export const quests: Quest[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'anvil.left-glove', kind: 'quest', name: '只剩左手', who: 'person:n1', from: '棉歌的師傅離開前，只留下一隻手套，說「右手的還沒教完」。棉歌一直不敢承認自己早就學會了。', links: ['place:b29', 'recipe:smith.fine-oil'],
    ask: ['徵：會縫東西的人，補一隻鐵匠手套。', '只有左手。不用問右手在哪。'], why: '他想把手套補好，好在師傅回來時還給他，又怕師傅真的回來。', turn: '手套裡縫著一張字條，師傅早就說不用還了。', snag: 'doubt', plight: 'stubborn', board: 'place:town.board', drop: '我就說不用補了。放著吧。',
    beats: [
      { id: 'fetch', do: 'take', at: 'person:n1', what: 'gear:wear.left-glove', hint: '到三聲鐵砧，跟棉歌拿那隻手套。', say: [{ text: ['拿去。破的是虎口那邊。', '裡面有東西硬硬的，我沒拆過。'] }], next: 'learn' },
      { id: 'learn', do: 'make', what: 'gear:wear.warm-wraps', hint: '杉籃說先學會做暖手布，再來談補手套。找她請教，在裁縫鋪做一副。', say: [{ who: 'person:n3', text: ['針腳還行。', '手套給我看看……裡面縫了張紙，你自己拆。'] }], next: 'read' },
      { id: 'read', do: 'choose', hint: '字條上寫著：「不用還。你早就會了。」要怎麼辦？', next: [
        { id: 'return', pick: '連字條一起拿回去給他', to: 'show' }, { id: 'quiet', pick: '把字條縫回去，當作沒看到', to: 'hand' } ] },
      { id: 'show', do: 'give', at: 'person:n1', what: 'gear:wear.left-glove', hint: '把手套和字條交給棉歌。', say: [{ text: ['……他什麼時候縫的。', '手套你留著。我用不到左手的了。'] }], after: [{ k: 'give', item: 'gear:wear.left-glove', n: 1 }, { k: 'open', ref: 'recipe:smith.fine-oil' }, { k: 'stock', item: 'thing:tool.fine-oil', n: 6 }], next: null },
      { id: 'hand', do: 'give', at: 'person:n1', what: 'gear:wear.left-glove', hint: '把補好的手套還給棉歌。', say: [{ text: ['補得很好。硬硬的那個還在嗎？', '還在就好。哪天我再拆。'] }], after: [{ k: 'bond', who: 'person:n1', n: 3 }, { k: 'talk', rumor: 'rumor:city.left-foot' }], next: null },
    ], after: [{ k: 'pay', n: 14 }] },
];
