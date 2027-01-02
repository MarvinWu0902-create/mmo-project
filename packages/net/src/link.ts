import type { Pose } from './pose.ts';

/** 連線聽到的事。raw 都是外來資料，還沒檢查。 */
export interface Ears {
  pose(id: string, raw: unknown): void;
  /** 對方的名字；mine 表示是自己開的另一個分頁。 */
  card(id: string, raw: unknown, mine?: boolean): void;
  gone(id: string): void;
  /** 連線沒了：所有人都看不到了。 */
  lost(): void;
}
/** 一條連線。單機、試玩頁的 room、本機伺服器長得一樣，畫面不需要知道是哪一種。 */
export interface Link {
  readonly kind: 'solo' | 'room' | 'server';
  /** 移動時隔多久送一筆、別人的動作晚多久播放（毫秒）。 */
  readonly gap: number; readonly delay: number;
  pose(p: Pose): void;
  card(name: string): void;
  close(): void;
}
export type Dial = (ears: Ears) => Promise<Link | null>;
/** 兩種連線的步調：移動時隔多久送、晚多久播放（毫秒）。 */
export const PACE = { room: { gap: 125, delay: 300 }, server: { gap: 50, delay: 125 } } as const;
/** 單機：什麼都不送。 */
export const SOLO: Link = { kind: 'solo', gap: 1e9, delay: 0, pose() {}, card() {}, close() {} };
