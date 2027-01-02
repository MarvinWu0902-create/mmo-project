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
export interface Ware { item: daily.Item; price: number; /** 賣回去得多少；0 表示不收。 */ back: number; /** 今天還剩幾個；null 為不限。 */ left: number | null; /** 為什麼現在買不到。 */ no: daily.No | null }
export interface Craftable { recipe: daily.Ref; can: boolean; lack: [daily.Item, number][] }
/** 一條進行中的線，介面要的都在這裡。 */
export interface Doing { ref: daily.Ref; kind: 'quest' | 'legend' | 'story'; name: string; beat: string; /** 手記那一句。 */ hint: string; /** 打倒 n／of。 */ n: number; of: number; /** 等到什麼時候（日×24＋時）。 */ until: number | null; /** 現在能選的；不是抉擇就是空的。 */ options: { id: string; pick: string; no: daily.No | null }[]; /** 委託人畫的圈；沒有就是 null。 */ area: { x: number; z: number; r: number } | null; picks: string[] }
export interface LegendPage { ref: daily.Ref; name: string; /** 並列的說法；沒聽過的不給字，只知道還有。 */ says: { by: daily.Ref; text: string[] | null }[]; trust: number | null; /** 物證摸到了沒有。 */ proof: daily.Ref | null; state: 'heard' | 'on' | 'done'; guess: 'right' | 'wrong' | null }
export interface View {
  leaf: number; bag: { item: daily.Item; n: number }[]; worn: Partial<Record<daily.Slot, { gear: daily.Ref; left: number }>>; /** 身上裝備加起來的手感。 */ feel: Required<daily.Feel>; quirks: daily.QuirkId[];
  doing: Doing[]; /** 現在接得到的委託；board 是貼在板子上的。 */ open: { ref: daily.Ref; board: daily.Ref | null }[]; done: daily.Ref[];
  legends: LegendPage[]; party: daily.Ref[]; titles: daily.Ref[]; bond: Record<string, number>; did: Record<string, number>; /** 吃暖了，到什麼時候（日×24＋時）。 */ warm: number;
  /** 被餘波改過的小角落。 */ nooks: Record<string, string>; /** 正在被傳的風聲 → 從哪一天開始。 */ talk: Record<string, number>;
}
/** 不成立時給玩家看的一句話。 */
export const WHY: Record<daily.No, string> = {
  'bad-id': '剛剛那一下沒有算數，再試一次。', stale: '剛剛那一下太晚到了，再試一次。', 'bad-ref': '這裡沒有這樣東西。', 'not-here': '那個人不在這裡。', 'too-far': '再靠近一點。', 'not-now': '現在時候不對。', 'not-yet': '還不到那一步。', need: '還缺一點什麼。', short: '身上的不夠。', 'no-leaf': '口袋裡的銅葉不夠。',
  'sold-out': '今天的賣完了。', 'not-sold': '這裡不賣這個。', 'not-wanted': '這裡不收這個。', already: '這件事已經做過了。', 'not-on': '你還沒有接下這件事。', full: '手上的事夠多了。', 'bad-pick': '沒有這個選擇。', wait: '再等一會兒。', 'worn-out': '這件已經撐不住了，先修。', 'unknown-recipe': '你還不會做這個。', 'no-bench': '這裡做不了，要找對的地方。', refuse: '對方搖了搖頭。', asleep: '他睡了。', today: '今天已經來過了。',
};
