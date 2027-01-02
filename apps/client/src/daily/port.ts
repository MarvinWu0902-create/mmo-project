import type { daily } from '@hengmu/core';

/**
 * 畫面與世界之間唯一的門。畫面只送「想做什麼」，只聽「發生了什麼」，只看 `view()`。
 * 單機由 local.ts 實作；連線版（M0）換一個實作，畫面不必改。
 */
export interface Port {
  /** 送出想做的事。編號與身分由 Port 填。成立與否都會回；成立時發生的事另外從 on 送出。 */
  send(wish: daily.Wish): Promise<daily.Result>;
  /** 聽發生了什麼。回傳值用來取消。 */
  on(hear: (fact: daily.Fact) => void): () => void;
  /** 現在的樣子。沒有變化時回同一個物件，可以用 === 判斷要不要重畫。 */
  view(): View;
  /** 一間店現在擺著什麼；at 是 `place:b29` 這種。不是店就回空的。 */
  shelf(at: daily.Ref): Ware[];
  /** 一個工作檯現在做得了什麼、缺什麼。 */
  bench(kind: daily.Bench): Craftable[];
  readonly book: daily.Book;
}
export type Ware = daily.Ware; export type Craftable = daily.Craftable; export type Doing = daily.Doing; export type LegendPage = daily.LegendPage; export type View = daily.View;
/** 不成立時給玩家看的一句話。 */
export const WHY: Record<daily.No, string> = {
  'bad-id': '剛剛那一下沒有算數，再試一次。', stale: '剛剛那一下太晚到了，再試一次。', 'bad-ref': '這裡沒有這樣東西。', 'not-here': '那個人不在這裡。', 'too-far': '再靠近一點。', 'not-now': '現在時候不對。', 'not-yet': '還不到那一步。', need: '還缺一點什麼。', short: '身上的不夠。', 'no-leaf': '口袋裡的銅葉不夠。',
  'sold-out': '今天的賣完了。', 'not-sold': '這裡不賣這個。', 'not-wanted': '這裡不收這個。', already: '這件事已經做過了。', 'not-on': '你還沒有接下這件事。', full: '手上的事夠多了。', 'bad-pick': '沒有這個選擇。', wait: '再等一會兒。', 'worn-out': '這件已經撐不住了，先修。', 'unknown-recipe': '你還不會做這個。', 'no-bench': '這裡做不了，要找對的地方。', refuse: '對方搖了搖頭。', asleep: '他睡了。', today: '今天已經來過了。',
};
