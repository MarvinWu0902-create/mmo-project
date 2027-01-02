import type { Person } from '../kit.ts';

/** 有名有姓的人・運河以東。編號以 `east.` 開頭。 */
export const people: Person[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'east.cold-bellows', body: 'n6', name: '竹蜜', job: 'smith', want: '打一把不會有人拿去打架的刀。', hides: '他怕火。鋪子叫冷鋼，是因為他都等鐵涼了才敢碰。', knows: ['gear:blades.door-bar', 'gear:charms.knock-bell', 'rumor:city.same-knife'], from: '冷鋼鋪的主人，話很少，刀背上都留著一道不磨的邊。', links: ['place:b189', 'person:n11'],
    lines: {
      hail: [{ mood: 7, text: ['你、你看就好。', '都是涼的，可以摸。'] }], again: [{ mood: 0, text: ['上次那把，你有沒有拿去切菜？切菜很好用的。'] }], close: [{ mood: 1, text: ['我跟你說，這把的刃我故意沒開。', '他們都以為我忘了。'] }],
      night: [{ mood: 0, text: ['爐子熄了我才睡得著。', '你先走，我等它全黑。'] }], rain: [{ mood: 2, text: ['下雨天最好。鐵一下子就不燙了。'] }], secret: [{ mood: 5, text: ['小時候我家的爐子，燒過頭一次。', '從那天起，我都等涼了才伸手。'] }],
    } },
];
