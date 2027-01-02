import { ERA, inOld } from './old.ts';
import type { Skies, Town, Weather } from './town.ts';
import type { V3 } from './vec.ts';

/** 離開時的樣子：哪一天、幾點、在哪裡、手上有什麼。重新打開就從這裡接下去。 */
export interface Parcel { item: string; from: string; to: string; room: boolean; pay: number }
export interface Journey extends Skies { day: number; pos: V3; yaw: number; hp: number; parcel: Parcel | null; /** 倒下時掉在野外的錢袋。 */ drop: { at: V3; coins: number } | null }

/** 現在站的地方，下次能不能直接從這裡開始。飛在空中、掛在崖上、坐著、騎著、拔著劍，或人在那一天的街上都不算，留著上一個安全的位置。 */
export function steady(t: Town): boolean { const p = t.player; return p.mode === 'walk' && p.ground && p.seat === null && !t.held && !t.riding && p.wade < 0.9 && !(ERA.now === 1 && inOld(p.pos[0])); }

const num = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const spot = (v: unknown): V3 | null => { if (!Array.isArray(v) || v.length !== 3) return null; const [x, y, z] = [num(v[0], -2000, 4000), num(v[1], -200, 900), num(v[2], -2000, 2000)]; return x === null || y === null || z === null ? null : [x, y, z]; };
/** 讀回存檔。少了時刻或位置就不算數；其他欄位壞掉時各自用平常的值。 */
export function readJourney(raw: unknown): Journey | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>, pos = spot(s.pos), hour = num(s.hour, 0, 23.9999), day = num(s.day, 1, 1e6); if (!pos || hour === null || day === null) return null;
  const share = (k: string, or: number): number => num(s[k], 0, 1) ?? or, q = s.parcel as Partial<Parcel> | null | undefined, d = s.drop as { at?: unknown; coins?: unknown } | null | undefined, at = spot(d?.at), coins = num(d?.coins, 1, 1e9), pay = num(q?.pay, 0, 1e4);
  return {
    day: Math.floor(day), hour, pos, yaw: num(s.yaw, -1e6, 1e6) ?? 0, hp: num(s.hp, 1, 100) ?? 100, weather: (['clear', 'fog', 'rain', 'wind'] as Weather[]).find((w) => w === s.weather) ?? 'clear', left: num(s.left, 0, 12) ?? 3, rain: share('rain', 0), fog: share('fog', 0), wind: share('wind', 0.28), wet: share('wet', 0),
    parcel: q && typeof q.item === 'string' && typeof q.from === 'string' && typeof q.to === 'string' && pay !== null ? { item: q.item.slice(0, 20), from: q.from, to: q.to, room: q.room === true, pay } : null,
    drop: at && coins !== null ? { at, coins: Math.floor(coins) } : null,
  };
}
