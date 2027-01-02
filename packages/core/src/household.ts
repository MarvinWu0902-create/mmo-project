import type { City, Home } from './city.ts';
import type { Citizen, Job } from './citizens.ts';
import { canal, HILL, PARK, SQUARE } from './land.ts';
import type { Rng } from './rng.ts';
import { GATES } from './wild.ts';

/** 誰跟誰住：先湊成一戶，再一戶一戶找房子。孩子一定有大人，鋪子的老闆住在鋪子樓上。 */
export type Lodger = Pick<Citizen, 'id' | 'job' | 'home' | 'district' | 'kin' | 'friend'> & { keeper?: string; calling?: string };
/** 走得進去又有名字的家：主人原本的工作，以及大家怎麼稱呼他。 */
const OWNERS: Record<string, [Job, string]> = { 編織者的家: ['elder', '編織者'], 鐘匠的家: ['mason', '鐘匠'], 老水手的家: ['fisher', '老水手'], 教書人的家: ['elder', '教書人'], 養鳥人的家: ['gardener', '養鳥人'] };
/** 住得離工作的地方近一點。 */
const PULL: Partial<Record<Job, (x: number, z: number) => number>> = {
  fisher: (x, z) => Math.abs(x - canal(z)) * 1.3, gardener: (x, z) => Math.hypot(x - PARK.x, z - PARK.z) * 0.8, lampkeeper: (x, z) => Math.hypot(x - HILL.x, z - HILL.z) * 0.9, vendor: (x, z) => Math.hypot(x - SQUARE.x, z - SQUARE.z),
  guard: (x, z) => Math.min(...GATES.map((g) => Math.hypot(x - g.x, z - g.z))) * 0.5, mason: (x, z) => Math.hypot(x - 50, z + 10) * 0.4,
};
const shuffled = <T,>(r: Rng, l: readonly T[]): T[] => l.map((v) => [r.next(), v] as const).sort((a, b) => a[0] - b[0]).map((v) => v[1]);

export function settleIn(city: City, people: Lodger[], r: Rng): void {
  const pool = (ok: (c: Lodger) => boolean) => shuffled(r, people.filter((c) => !c.keeper && ok(c))), kids = pool((c) => c.job === 'child'), elders = pool((c) => c.job === 'elder'), climbers = pool((c) => c.job === 'climber'), grown = pool((c) => !['child', 'elder', 'climber'].includes(c.job));
  const room = (h: Home) => city.rooms.find((q) => q.id === h.room), free = shuffled(r, city.homes.filter((h) => !h.room)), move = (h: Home, who: (Lodger | undefined)[]): void => { const l = who.filter((c) => c !== undefined); for (const c of l) { c.home = h; c.district = h.district; c.kin = l.filter((o) => o !== c).map((o) => o.id); } };
  /** 替一戶人家找房子：離第一個人工作的地方近，人多的要樓上有房間。 */
  const house = (who: (Lodger | undefined)[]): void => {
    const pull = PULL[who[0]!.job], n = who.filter(Boolean).length; let best = 1e9, k = 0;
    free.forEach((h, i) => { const s = (pull?.(h.x, h.z) ?? 30) + r.range(0, 42) + (n > 3 && h.spec.floors.length < 2 ? 200 : 0); if (s < best) { best = s; k = i; } });
    move(free.splice(k, 1)[0]!, who);
  };
  for (const c of people) if (c.keeper) { const pair = r.next() < 0.5, l = [c, pair ? grown.pop() : undefined, r.next() < 0.45 ? kids.pop() : undefined, pair && r.next() < 0.4 ? kids.pop() : undefined, r.next() < 0.15 ? elders.pop() : undefined]; move(city.homes.find((h) => h.id === c.keeper)!, l); }
  for (const h of city.homes) {
    const o = OWNERS[room(h)?.name ?? '']; if (!o) continue;
    const from = o[0] === 'elder' ? elders : grown, i = Math.max(0, from.findIndex((c) => c.job === o[0])), c = from.splice(i, 1)[0]; if (!c) continue;
    c.calling = o[1]; move(h, [c, r.next() < 0.7 ? grown.pop() : undefined, o[1] === '教書人' || r.next() < 0.3 ? kids.pop() : undefined]);
  }
  while (kids.length) { const n = r.next() < 0.45 ? 1 : r.next() < 0.7 ? 2 : 3, l = [grown.pop() ?? elders.pop(), r.next() < 0.66 ? grown.pop() : undefined, ...kids.splice(-n), r.next() < 0.3 ? elders.pop() : undefined]; if (!l[0]) { const h = people.find((c) => c.keeper)!; for (const k of l.slice(1)) if (k) { k.home = h.home; k.district = h.district; k.kin = [h.id]; } continue; } house(l); }
  // 還沒找到住處的登環者，幾個人分租一間
  while (climbers.length) house(climbers.splice(-r.int(2, 4)));
  const rest = shuffled(r, [...grown, ...elders]);
  while (rest.length) { if (!free.length) { const h = people[0]!; for (const c of rest.splice(0)) { c.home = h.home; c.district = h.district; c.kin = [h.id]; } break; } const q = r.next(); house(rest.splice(-(q < 0.36 ? 1 : q < 0.8 ? 2 : 3))); }
  // 朋友是互相的：大人找大人，孩子找孩子，住得近的先認識
  const left = new Set(shuffled(r, people)), young = (c: Lodger) => c.job === 'child';
  for (const c of [...left]) {
    if (!left.has(c)) continue; left.delete(c);
    const near = [...left].filter((o) => young(o) === young(c) && !c.kin.includes(o.id)).map((o) => [Math.hypot(o.home.x - c.home.x, o.home.z - c.home.z), o] as const).sort((a, b) => a[0] - b[0]).slice(0, 6);
    if (!near.length) { c.friend = ''; continue; }
    const o = r.pick(near)[1]; left.delete(o); c.friend = o.id; o.friend = c.id;
  }
}
