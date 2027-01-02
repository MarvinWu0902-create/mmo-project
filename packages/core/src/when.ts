/** 「什麼時候才成立」：形狀、動物、聲音、驚奇都用同一個純函式問，才不會各寫各的。 */
export type Sky = 'clear' | 'rain' | 'fog' | 'wind';
export interface Cond { /** 幾點到幾點；跨過午夜寫成 [20, 5]。 */ hour?: [number, number]; weather?: Sky[]; /** 每幾天的第幾天。 */ every?: [number, number]; /** 某種天氣剛過去，within 是還算「剛」的秒數。 */ after?: Sky; within?: number }
export interface Clock { day: number; hour: number; weather: Sky; /** 每種天氣結束多久了（秒）；沒發生過就不寫。 */ since?: Partial<Record<Sky, number>> }
export function ready(c: Cond, k: Clock): boolean {
  if (c.hour) { const [a, b] = c.hour, h = ((k.hour % 24) + 24) % 24; if (a <= b ? h < a || h >= b : h < a && h >= b) return false; }
  if (c.weather && !c.weather.includes(k.weather)) return false;
  if (c.every && ((k.day % c.every[0]) + c.every[0]) % c.every[0] !== c.every[1]) return false;
  if (c.after) { const t = k.since?.[c.after]; if (k.weather === c.after || t === undefined || t > (c.within ?? 300)) return false; }
  return true;
}
