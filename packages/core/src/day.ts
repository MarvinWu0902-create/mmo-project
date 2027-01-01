import { into } from './boxes.ts';
import { cast, type Citizen } from './citizens.ts';
import { lay, type City, type Placed, type Template } from './city.ts';
import { Rng } from './rng.ts';
import { SCENES, type SceneKind, type Site } from './scenes.ts';
import type { Spot, Town } from './town.ts';

/** 日子一天一天過，街上的事每天不同，六天一輪有三個節日。 */
export type Feast = '風箏日' | '花祭' | '提燈節';
export const feastOf = (day: number): Feast | null => ({ 2: '風箏日', 4: '花祭', 0: '提燈節' } as const)[day % 6 as 0] ?? null;

/** 今天每塊空地上發生什麼。空地夠大、分區符合，而且不和昨天一樣。 */
export function agenda(sites: readonly Site[], day: number): Map<string, SceneKind> {
  const fits = (s: Site, k: SceneKind) => k.r <= s.r + 0.01 && (!k.zone || k.zone.includes(s.style));
  const roll = (n: number, last: Map<string, SceneKind> | null): Map<string, SceneKind> => {
    const r = new Rng(n * 7919 + 11), out = new Map<string, SceneKind>(), shuffled = <T,>(l: readonly T[]) => l.map((v) => [r.next(), v] as const).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
    const far = (s: Site, k: SceneKind) => [...out].every(([id, q]) => q !== k || Math.hypot(sites.find((o) => o.id === id)!.x - s.x, sites.find((o) => o.id === id)!.z - s.z) > 50);
    // 大場景先挑地方，讓每一種今天至少出現一次
    for (const k of shuffled(SCENES).sort((a, b) => b.r - a.r)) { const s = shuffled(sites).find((q) => !out.has(q.id) && fits(q, k) && last?.get(q.id) !== k); if (s) out.set(s.id, k); }
    for (const s of shuffled(sites)) { if (out.has(s.id) || r.next() < 0.1) continue; const k = shuffled(SCENES).find((q) => fits(s, q) && last?.get(s.id) !== q && far(s, q)); if (k) out.set(s.id, k); }
    return out;
  };
  return roll(day, day > 1 ? roll(day - 1, null) : null);
}

/** 換到新的一天：收起昨天的攤子，擺出今天的，再把角色分給附近的居民。回傳今天要畫的道具。 */
export function openDay(city: City, parts: Record<string, Template>, people: Citizen[], town: Town | null, day: number): Placed[] {
  const today = agenda(city.sites, day), placed: Placed[] = [], solids: number[][] = [], spots: Spot[] = [], land = city.map.land!;
  city.scenes = city.sites.flatMap((s) => {
    const k = today.get(s.id);
    if (!k) return [];
    k.props.forEach(([kind, px, pz, yaw, size], i) => {
      const [x, z] = into({ ...s, s: 1 }, px, pz), p: Placed = { kind, x, y: land(x, z), z, yaw: (((s.yaw + yaw) % 360) + 360) % 360, s: size ?? 1 };
      placed.push({ ...p, id: `${s.id}:${i}` }); const q = lay(parts, p, `#${s.id}-${i}`, `${s.id}-${i}`); solids.push(...q.solids); spots.push(...q.spots);
    });
    return [{ id: s.id, kind: k.kind, x: s.x, y: s.y, z: s.z, yaw: s.yaw, node: s.node, from: k.from, to: k.to, cast: [], line: k.lines[day % k.lines.length]! }];
  });
  city.map.spots.splice(city.fixed, Infinity, ...spots);
  cast(city, people, day);
  town?.renew(solids, spots);
  return placed;
}
