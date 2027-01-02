import type { Person } from '../kit.ts';

/** 有名有姓的人・運河以西。編號以 `west.` 開頭。 */
export const people: Person[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'west.ropewright', body: 'n46', name: '木安', job: 'mason', want: '在城牆裡留一塊刻著自己名字的石頭。', hides: '那塊石頭已經放了，可是放錯了牆，封在別人家的灶後面。', knows: ['order:orders.ropes', 'rumor:city.left-foot', 'letter:city.short-list'], from: '城門區的老石匠，牆上有一半的補丁是他抹的。', links: ['place:lane.west-wall'],
    lines: {
      hail: [{ mood: 6, text: ['別靠牆，灰還沒乾。', '靠了也行，背上會留一塊白的，洗不掉。'] }], again: [{ mood: 0, text: ['又是你。牆沒跑，我也沒跑。'] }], close: [{ mood: 1, text: ['你摸這塊。涼的那邊朝北，石頭自己會認。', '我教過三個徒弟，只有你摸對。'] }],
      night: [{ mood: 0, text: ['凝了，灰不會乾，人也不用趕。'] }], rain: [{ mood: 6, text: ['下雨補的牆，晴天會自己吐出來。', '所以我今天只負責看雨。'] }], secret: [{ mood: 7, text: ['有塊石頭上刻了我的名字。', '在誰家，我不能說。那家人每天對著它煮飯。'] }],
    } },
];
