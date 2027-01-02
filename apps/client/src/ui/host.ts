import type { daily, Sky } from '@hengmu/core';
import type { Greet } from '../net/choose.ts';

/** 介面要跟世界拿的東西。main.ts 先用 TownView 現有的欄位湊出一份；標「接線」的由 town.ts 補上，沒補之前介面會自己少畫那一塊。 */
export interface Now { place: string; day: number; hour: number; weather: Sky; /** 面向，弧度；0 是北。 */ yaw: number; outside: boolean; armed: boolean; /** 正在對你動手的數量。 */ foes: number; /** 0–1。 */ hp: number; stamina: number; leaf: number }
export interface Side { ref: daily.Ref; /** 0–1。 */ hp: number; /** 正在做什麼，六個字以內。 */ doing: string }
export interface Near { shop?: daily.Ref; bench?: daily.Bench; board?: daily.Ref }
export type Channel = 'near' | 'side' | 'city' | 'me';
export interface Host {
  now(): Now;
  /** 一招劍技：cd 是還要等幾秒（0 能用）、of 是總共幾秒、lit 是已經蓄滿。還沒做進戰鬥的招回 null。 */
  art(id: string): { cd: number; of: number; lit: boolean } | null;
  /** 練得多熟：名稱、第幾階（0–3）、一句話。 */
  crafts(): { name: string; rank: number; say: string }[];
  /** 聽人說過的路、走到過的地方。 */
  journal(): string[];
  /** 打開手繪地圖。 */
  chart(): void;
  /** 【接線】同行的人現在怎麼樣。沒有就只顯示名字。 */
  sides?(): Side[];
  /** 【接線】身邊的店、工作檯、布告欄。 */
  near?(): Near | null;
  /** 【接線】滾輪：換下一個做得到的事。 */
  cycle?(dir: number): void;
  /** 【接線】坐下休息、換手。沒有接的時候，畫面會說現在做不到。 */
  rest?(): boolean; swap?(): boolean;
  /** 【接線】你說了一句話。附近的人要不要回，由世界決定，回的話呼叫 Face.log。 */
  said?(channel: Channel, text: string): void;
  /** 有別的登環者在時：做給他們看的動作、改名字、不看某人。一個人玩就是 null。 */
  greet(): Greet | null;
  /** 滑鼠與鍵盤要不要交給介面。 */
  grab(on: boolean): void;
  /** 有一句話要告訴玩家。 */
  note(text: string, urgent?: boolean): void;
  sound(name: string, gain?: number): void;
  /** 設定頁的內容由主程式提供，和暫停頁共用。 */
  prefs(redraw: () => void): HTMLElement[];
  readonly text: () => number;
}
