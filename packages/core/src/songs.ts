import { degree, STYLES } from './score.ts';
import { wild, type Land } from './wild.ts';

/** 石歌：六片地各有一圈會發聲的立石。照順序敲出那片地的曲子，遠處的塔就會亮起一圈。 */
export type Twist =
  | 'plain'   // 中間的石頭唱一次，照著敲
  | 'high'    // 有一顆不在圈裡，在附近的高處
  | 'mirror'  // 立在水邊，曲子要倒著敲
  | 'wind'    // 隔得很遠，慢了就被風吹散
  | 'mute'    // 中間的石頭不出聲，順序刻在石頭上
  | 'night';  // 只在凝時醒著
export interface SongStone { x: number; y: number; z: number; /** 音階上的級數。 */ deg: number; /** 刻痕的數目；沒有為 0。 */ mark: number; yaw: number }
export interface Circle { land: Land; twist: Twist; x: number; z: number; r: number; stones: SongStone[]; /** 要敲的級數，依序。 */ order: number[] }
/** 幾秒內要敲到下一顆。 */
export const WIND_GAP = 8;
// 位置是算好再寫下來的：平坦、離小路與狼窩有一段距離、沒有樹。tests/songs.test.ts 會確認仍然成立。
const PLAN: [Land, Twist, number, number, number, number[]][] = [
  ['meadow', 'plain', 312.77, 64.46, 4.4, [2, 3, 4, 5, 0]], ['forest', 'high', -166.53, -82.68, 4.2, [2, 3, 4, 1, 0]], ['marsh', 'mirror', 99.57, 324.26, 4.6, [2, 3, 4, 5, 1]],
  ['high', 'wind', 469.84, -74.17, 10, [0, 2, 3, 4]], ['ruin', 'mute', -99.09, -319.12, 4.4, [0, 1, 2, 3, 4, 5]], ['pith', 'night', 186.86, -356.48, 4.2, [0, 1, 2, 3, 4]],
];
/** 密林那一圈爬太高的孩子：附近的大石頭頂上。 */
const PERCH: [number, number, number] = [-160.53, 8.301, -74.68];
export const CIRCLES: Circle[] = PLAN.map(([land, twist, x, z, r, degs], n) => {
  const theme = STYLES[land].theme.map(([d]) => d), order = twist === 'mirror' ? [...theme].reverse() : theme;
  const stones = degs.map((deg, i): SongStone => {
    // 打散順序，音高不會剛好繞一圈
    const a = ((i * 2 + n) % degs.length) * ((Math.PI * 2) / degs.length) + n * 0.7 + (degs.length % 2 ? 0 : Math.floor(i / (degs.length / 2)) * ((Math.PI * 2) / degs.length)), k = r * (1 + 0.06 * Math.sin(i * 5 + n)), u = x + Math.sin(a) * k, w = z + Math.cos(a) * k;
    return { x: u, y: wild(u, w), z: w, deg, mark: twist === 'mute' ? order.indexOf(deg) + 1 : 0, yaw: Math.atan2(x - u, z - w) };
  });
  if (twist === 'high') { const s = stones.find((q) => q.deg === order.at(-1))!; [s.x, s.y, s.z] = PERCH; }
  return { land, twist, x, z, r, stones, order };
});
/** 這顆石頭唱的音，0 為 D4。 */
export const pitchOf = (c: Circle, deg: number): number => degree(STYLES[c.land].scale, deg) + 12 * STYLES[c.land].oct;
/** 低音的石頭比較高。 */
export const tallOf = (s: SongStone): number => 2.5 - s.deg * 0.26;
export type Struck = 'asleep' | 'wrong' | 'right' | 'late' | 'done' | 'free';
export const awake = (c: Circle, hour: number): boolean => c.twist !== 'night' || hour >= 19 || hour < 5.5;
export class Songs {
  readonly done = new Set<Land>(); /** 目前連續敲對幾顆。 */ readonly run = new Map<Land, number>(); private readonly last = new Map<Land, number>();
  strike(c: Circle, i: number, time: number, hour: number): Struck {
    if (this.done.has(c.land)) return 'free';
    if (!awake(c, hour)) return 'asleep';
    const s = c.stones[i]!; let n = this.run.get(c.land) ?? 0, late = false;
    if (c.twist === 'wind' && n && time - (this.last.get(c.land) ?? -99) > WIND_GAP) { n = 0; late = true; }
    this.last.set(c.land, time);
    const hit = s.deg === c.order[n]; n = hit ? n + 1 : s.deg === c.order[0] ? 1 : 0; this.run.set(c.land, n);
    if (n === c.order.length) { this.done.add(c.land); return 'done'; }
    return hit ? 'right' : late ? 'late' : n ? 'right' : 'wrong';
  }
}
