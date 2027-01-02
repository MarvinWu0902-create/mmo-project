import type { Fellow } from '../kit.ts';

/** 登環者・有隊伍的。編號以 `teams.` 開頭。 */
export const fellows: Fellow[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'teams.rope-second', body: 'n193', name: '葉線', aim: '讓每一條放出去的繩子都有人拉回來。', wont: '結打得太緊，常常要用牙齒咬開。', shuns: ['place:crown'], style: 'guard', kit: ['gear:charms.red-cord', 'gear:blades.door-bar'], team: 'order:orders.ropes',
    day: [{ from: 6, at: 'place:lane.west-wall', do: '在牆邊拉繩子，聽有沒有斷線的聲音' }, { from: 9, at: 'place:town.meadowgate', do: '替出城的人檢查背帶' }, { from: 16, at: 'place:town.square', do: '教孩子打一種解不開的結' }, { from: 20, at: 'place:inn', do: '數今天剪掉幾條紅繩' }], from: '回繩會的第二個人。第一個人在崖下，他一直沒有改叫自己第一。', links: ['quest:gate.the-missing-one', 'person:azhen'],
    lines: {
      hail: [{ mood: 1, text: ['背帶鬆了，站好，我幫你收。', '好了。欠我一條繩子的命。'] }], ready: [{ mood: 2, text: ['四個人，八隻手，一條繩。走！'] }], road: [{ mood: 1, text: ['腳下這種草會滑，踩根的那邊。'] }, { mood: 0, text: ['我們以前走這裡會唱歌，唱給後面的人聽。'] }], fight: [{ mood: 4, text: ['躲我後面！我皮厚！'] }], hurt: [{ mood: 5, text: ['哎，這件才剛補好。'] }], swap: [{ mood: 4, text: ['換我擋，你從旁邊繞！'] }], rest: [{ mood: 1, text: ['坐近一點。火小，人要擠。'] }], home: [{ mood: 2, text: ['來，手伸出來，我幫你剪。', '剪掉就是回來了。'] }], refuse: [{ mood: 7, text: ['太高了，我的繩子沒那麼長。', '我在下面拉著，你上去。'] }],
    } },
];
