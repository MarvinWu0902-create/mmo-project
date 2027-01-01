import { box, gap, hits, type Box } from './boxes.ts';
import type { Rng } from './rng.ts';

/** 家具的寬、深。靠牆的以背面中央為原點，放中央的以中心為原點。 */
export const FURN: Record<string, [number, number]> = {
  counter: [3.0, 0.7], counterstone: [2.4, 0.7], countershort: [1.9, 0.7],
  stovepot: [1.1, 0.9], ovenbig: [2.0, 1.4], breadshelf: [1.5, 0.45], jarshelf: [1.5, 0.4], potshelf: [1.3, 0.4], sacks: [1.1, 0.7], barrels: [1.3, 0.7], crates: [1.1, 0.8], breadtable: [1.6, 0.8],
  forge: [1.9, 1.5], anvilset: [0.9, 0.9], toolwall: [1.6, 0.3], swordwall: [1.7, 0.3], armor: [0.6, 0.6], quench: [1.1, 0.6], spears: [0.7, 0.7], grindstone: [1.0, 0.8], shields: [1.6, 0.25],
  brewpot: [1.1, 0.9], herbbed: [1.6, 0.6], bigplant: [0.8, 0.8], drawers: [1.5, 0.45], bottles: [1.5, 0.4], stillset: [1.4, 0.7],
  clothshelf: [1.6, 0.45], dummy: [0.5, 0.5], dummy2: [0.5, 0.5], dummy3: [0.5, 0.5], clothtable: [1.5, 0.8], loom: [1.6, 1.0], spinner: [1.0, 0.7], mirror: [0.8, 0.4], screen: [1.5, 0.4], cloaks: [1.3, 0.35],
  bookcase: [1.5, 0.36], bookcase2: [1.1, 0.36], deskset: [1.3, 1.5], globe: [0.7, 0.7], bookpile: [0.9, 0.7], mapwall: [1.5, 0.15], readnook: [1.4, 1.2],
  bedset: [1.1, 2.1], wardrobe: [1.2, 0.6], roundset: [2.1, 2.1], longset: [1.7, 2.0], washing: [0.8, 0.5], cradle: [0.9, 0.6], tallclock: [0.6, 0.4], clockwall: [1.6, 0.3], clockbench: [1.5, 0.7], nets: [1.6, 0.4], shipmodel: [1.1, 0.5], blackboard: [1.7, 0.4], smalldesks: [1.6, 1.1], easel: [0.9, 0.8], lutes: [1.4, 0.25], birdcage: [0.6, 0.6], dresser: [1.3, 0.5], catbed: [0.7, 0.6], paintings: [1.5, 0.15],
};
export interface Recipe {
  kind: string; name: string; w: number; d: number; plan: 'back' | 'side' | 'open';
  /** 牆、地板、木頭、地毯（空字串為沒有）。 */
  tone: [string, string, string, string]; floor: 'plank' | 'stone' | 'tile' | 'herring' | 'rush';
  counter?: 'counter' | 'counterstone' | 'countershort';
  back: string[]; left: string[]; right: string[]; mid: string[]; hang: string[]; lights: string[];
  /** 這間店獨有、值得細看的東西。 */
  curio: string;
}
const R = (kind: string, name: string, w: number, d: number, plan: Recipe['plan'], floor: Recipe['floor'], tone: Recipe['tone'], counter: Recipe['counter'] | null, back: string, left: string, right: string, mid: string, hang: string, lights: string, curio: string): Recipe => { const q = (s: string) => s.split(' ').filter(Boolean); return { kind, name, w, d, plan, floor, tone, ...(counter ? { counter } : {}), back: q(back), left: q(left), right: q(right), mid: q(mid), hang: q(hang), lights: q(lights), curio }; };
/** 每一間可以走進去的地方。沒有兩間相同。 */
export const RECIPES: Recipe[] = [
  R('bakery', '灰麥坊', 7.6, 6.8, 'back', 'tile', ['#ecd9ac', '#c98a5a', '#5d4033', ''], 'counter', 'breadshelf jarshelf', 'ovenbig sacks', 'dresser', 'breadtable', 'hangpans', 'chandelier', 'ovenbig'),
  R('smithy', '三聲鐵砧', 7.8, 7.2, 'side', 'stone', ['#8d7a70', '#6f686a', '#3c302c', ''], 'counterstone', 'forge toolwall', 'swordwall quench', 'shields', 'anvilset', 'hangtools', 'lanternhang lanternhang', 'anvilset'),
  R('herbs', '苔與根', 7.2, 6.6, 'back', 'rush', ['#b8c090', '#9a8a5a', '#5a4630', '#6f8a4e'], 'countershort', 'bottles drawers', 'brewpot herbbed', 'bigplant', 'bigplant', 'hangherbs hangherbs', 'lanternhang', 'bigplant'),
  R('tailor', '細線', 7.4, 6.2, 'side', 'herring', ['#e8c8c0', '#a87850', '#6a4a42', '#a05a86'], 'counterstone', 'clothshelf', 'mirror clothtable', 'clothshelf', 'dummy dummy2', 'hangcloth', 'chandelier', 'clothtable'),
  R('books', '缺頁書屋', 8.0, 7.2, 'side', 'plank', ['#7f9090', '#6f4c36', '#3f3030', '#3f6f86'], 'countershort', 'bookcase bookcase bookcase2', 'bookcase bookcase', 'bookpile', 'deskset globe', '', 'chandelier', 'globe'),
  R('home', '空屋', 7.0, 6.2, 'open', 'plank', ['#cfc4ae', '#8a7a68', '#5a4a42', ''], null, 'bedset', 'wardrobe', '', 'roundset', '', 'candlestand', 'roundset'),
  R('bakery', '第二爐', 6.8, 7.2, 'side', 'stone', ['#d89a70', '#8a7468', '#4a322c', ''], 'countershort', 'ovenbig stovepot', 'breadshelf sacks', 'barrels', 'breadtable', 'hangpans', 'lanternhang', 'stovepot'),
  R('smithy', '冷鋼鋪', 7.0, 6.4, 'back', 'tile', ['#a9b4b8', '#70787e', '#40444e', '#3f5a70'], 'counter', 'swordwall shields', 'armor spears swordwall', 'armor', 'grindstone', '', 'chandelier', 'armor'),
  R('herbs', '乾葉鋪', 6.6, 6.0, 'side', 'plank', ['#d8b070', '#9a6a40', '#6a4a30', ''], 'countershort', 'drawers drawers', 'bottles stillset', 'bottles', 'brewpot', 'hangherbs hangherbs hangherbs', 'lanternhang', 'stillset'),
  R('tailor', '兩尺半', 6.8, 7.0, 'back', 'plank', ['#9ab0a8', '#8a6a50', '#4a3a3c', '#d8a03a'], 'counter', 'clothshelf clothshelf', 'loom', 'screen', 'dummy3 clothtable', '', 'chandelier', 'loom'),
  R('books', '舊紙', 6.6, 6.4, 'back', 'rush', ['#dcc8a0', '#a08058', '#5f4636', '#b9482f'], 'countershort', 'bookcase bookcase2', 'bookpile mapwall bookpile', 'bookcase2', 'readnook', 'hangpaper', 'lanternhang', 'bookpile'),
  R('home', '編織者的家', 7.2, 6.6, 'open', 'herring', ['#e0b8a0', '#a87850', '#6a4636', '#a05a86'], null, 'bedset clothshelf', 'loom', 'spinner', 'roundset', 'hangcloth', 'lanternhang', 'loom'),
  R('bakery', '麥穗與蜜', 7.0, 6.4, 'back', 'herring', ['#f2d48a', '#c08a50', '#7a5230', '#e0b04c'], 'counterstone', 'jarshelf breadshelf', 'stovepot dresser', 'potshelf', 'longset', 'hangwheat', 'chandelier', 'jarshelf'),
  R('smithy', '慢火打鐵', 6.8, 6.8, 'side', 'stone', ['#b07a58', '#5c5458', '#33282a', ''], 'countershort', 'forge', 'grindstone toolwall barrels', 'crates', 'anvilset', 'hangtools', 'lanternhang', 'forge'),
  R('herbs', '七種苦味', 7.6, 6.4, 'back', 'tile', ['#8a9a98', '#6f7f70', '#3f4a40', '#5a3f6a'], 'counter', 'bottles bottles', 'stillset screen', 'bigplant', 'herbbed', 'hangherbs', 'chandelier', 'bottles'),
  R('tailor', '補丁鋪', 6.4, 6.0, 'back', 'rush', ['#d8c090', '#9a7a50', '#6a4a34', '#c9662e'], 'countershort', 'clothshelf', 'cloaks spinner', 'dummy2', 'clothtable', 'hangcloth hangcloth', 'lanternhang', 'cloaks'),
  R('books', '年輪書鋪', 7.4, 6.4, 'back', 'herring', ['#a8684a', '#7a5238', '#4a2f28', '#5a7a5a'], 'counterstone', 'bookcase bookcase', 'mapwall bookcase tallclock', 'bookcase2', 'deskset', '', 'chandelier', 'mapwall'),
  R('home', '鐘匠的家', 7.0, 6.4, 'open', 'tile', ['#8fa8b0', '#8a7a70', '#4a3a34', '#8a2f3a'], null, 'clockwall bedset', 'tallclock clockbench', 'tallclock', 'roundset', '', 'lanternhang', 'clockbench'),
  R('bakery', '早起的爐子', 6.4, 6.0, 'back', 'rush', ['#e8b8a0', '#a8744c', '#5a3a30', ''], 'countershort', 'breadshelf', 'stovepot crates', 'sacks', 'breadtable', 'hangpans hangwheat', 'candlestand', 'sacks'),
  R('smithy', '鐵屑巷鋪', 7.2, 6.2, 'back', 'stone', ['#6a6266', '#58545a', '#2f2a30', ''], 'counterstone', 'toolwall toolwall', 'forge barrels', 'crates', 'anvilset spears', '', 'lanternhang', 'barrels'),
  R('herbs', '綠瓶子', 6.4, 6.8, 'side', 'herring', ['#5f8a78', '#8a6a48', '#3a3a30', '#8fa84a'], 'countershort', 'bottles potshelf', 'bottles herbbed', 'bigplant', 'bigplant readnook', 'hangherbs', 'chandelier', 'potshelf'),
  R('tailor', '風衣屋', 7.6, 6.4, 'side', 'tile', ['#6f7f98', '#7a6a60', '#33343f', '#8fb4bc'], 'counterstone', 'cloaks clothshelf', 'cloaks mirror', 'clothshelf', 'dummy dummy3 dummy2', '', 'lanternhang lanternhang', 'dummy3'),
  R('home', '老水手的家', 7.4, 6.2, 'open', 'plank', ['#9fb8b8', '#6f5a48', '#3f4a54', '#2f5f76'], null, 'nets bedset', 'shipmodel barrels', 'stovepot', 'longset', 'hangfish', 'lanternhang', 'shipmodel'),
  R('home', '教書人的家', 7.6, 7.0, 'open', 'herring', ['#c8b878', '#8a6444', '#4f3a30', '#6a5a9a'], null, 'blackboard bookcase', 'bookcase', 'bedset', 'smalldesks smalldesks', '', 'chandelier', 'blackboard'),
  R('home', '養鳥人的家', 6.8, 6.6, 'open', 'rush', ['#e8d8a8', '#a88a58', '#5a6a4a', '#d8642e'], null, 'bedset dresser', 'birdcage bigplant birdcage', 'easel', 'roundset catbed', 'hangwheat', 'candlestand', 'birdcage'),
];

/** 牆邊還有空位時，再添幾樣這一行常有的東西。 */
const MORE: Record<string, string[]> = {
  bakery: ['crates', 'barrels', 'bigplant', 'paintings', 'sacks', 'washing', 'potshelf'], smithy: ['crates', 'barrels', 'spears', 'shields', 'quench', 'armor', 'paintings'], herbs: ['potshelf', 'bigplant', 'drawers', 'paintings', 'crates', 'washing', 'birdcage'],
  tailor: ['cloaks', 'paintings', 'bigplant', 'mirror', 'spinner', 'screen', 'dresser'], books: ['bookpile', 'bigplant', 'paintings', 'bookcase2', 'globe', 'lutes', 'catbed'], home: ['dresser', 'washing', 'paintings', 'bigplant', 'lutes', 'cradle', 'wardrobe', 'catbed', 'easel', 'bookcase2'],
};
export interface Piece { k: string; x: number; z: number; yaw: number; y?: number }
export interface Interior { mirror: 1 | -1; door: number; win: [number, number]; pieces: Piece[]; till: [number, number] | null; keeper: [number, number, number] | null; way: [number, number][]; stand: [number, number]; enter: [number, number]; curio: number; missing: string[] }
/** 依食譜把家具排進房間：留出走道，不重疊，不擋門。 */
export function furnish(q: Recipe, r: Rng, mirror: 1 | -1): Interior {
  const hx = q.w / 2 - 0.24, hz = q.d / 2 - 0.24, door = -(hx - 1.15), win: [number, number] = [Math.max(door + 1.45, hx - 3.1), hx - 0.5], out: Piece[] = [], taken: Box[] = [], missing: string[] = [];
  const enter: [number, number] = [door, hz - 1.0], lane: [number, number][][] = [];
  let till: [number, number] | null = null, keeper: [number, number, number] | null = null, way: [number, number][] = [], stand: [number, number] = [0.2, 0.2];
  const claim = (k: string, x: number, z: number, yaw: number, wall: boolean): Box => { const [w, d] = FURN[k]!, a = (yaw * Math.PI) / 180, o = wall ? d / 2 : 0; return box(x + Math.sin(a) * o, z + Math.cos(a) * o, yaw, w, d); };
  if (q.counter) {
    const cw = FURN[q.counter]![0];
    if (q.plan === 'back') { const u = hx - cw / 2 - 0.03, z = -hz + 1.75; out.push({ k: q.counter, x: u, z, yaw: 0 }); till = [u - 0.1, z]; keeper = [u, -hz + 0.98, 0]; const e = hx - cw - 0.42; way = [[e, z + 0.95], [e, -hz + 0.98], [u, -hz + 0.98]]; stand = [u - 0.3, z + 0.95]; taken.push(box(u, z, 0, cw, 0.7)); }
    else { const u = hx - 1.75, z = -hz + cw / 2 + 0.9; out.push({ k: q.counter, x: u, z, yaw: -90 }); till = [u, z]; keeper = [hx - 0.98, z, -90]; const e = z + cw / 2 + 0.42; way = [[u - 0.95, e], [hx - 0.98, e], [hx - 0.98, z]]; stand = [u - 0.95, z + 0.1]; taken.push(box(u, z, -90, cw, 0.7)); }
    lane.push([stand, ...way]);
  }
  lane.push([[door, hz], enter, stand]);
  const near = (b: Box, min: number): boolean => lane.some((l) => l.some((p, i) => { const n = l[i + 1]; if (!n) return false; for (let k = 0; k <= 12; k++) if (gap(b, p[0] + ((n[0] - p[0]) * k) / 12, p[1] + ((n[1] - p[1]) * k) / 12) < min) return true; return false; }));
  const ok = (b: Box, g: number, path: number) => !near(b, path) && taken.every((o) => !hits({ ...b, hw: b.hw + g, hd: b.hd + g }, o));
  type At = [number, number, number];
  const walls: Record<'b' | 'l' | 'r' | 'f', (t: number) => At> = { b: (t) => [t, -hz, 0], l: (t) => [-hx, t, 90], r: (t) => [hx, t, -90], f: (t) => [t, hz, 180] };
  const along = (k: string, first: keyof typeof walls): void => {
    const [w] = FURN[k]!;
    for (const side of [first, ...(['l', 'b', 'r', 'f'] as const).filter((s) => s !== first)]) {
      const L = side === 'b' || side === 'f' ? hx : hz, from = r.next() < 0.5 ? 1 : -1;
      for (let t = 0; t <= (L - w / 2) * 2 + 1e-6; t += 0.1) {
        const [x, z, yaw] = walls[side](from * (L - w / 2 - t)), b = claim(k, x, z, yaw, true);
        if (side === 'f' && (['bookcase', 'bookcase2', 'wardrobe', 'swordwall', 'shields', 'toolwall', 'mapwall', 'blackboard', 'tallclock', 'cloaks', 'clothshelf', 'bottles', 'drawers', 'breadshelf', 'jarshelf', 'potshelf', 'nets', 'clockwall', 'paintings', 'lutes', 'ovenbig', 'forge'].includes(k) || x - w / 2 < win[0] - 0.3)) continue;
        if (!ok(b, 0.06, 0.34)) continue;
        out.push({ k, x, z, yaw }); taken.push(b); return;
      }
    }
    missing.push(k);
  };
  for (const k of q.back) along(k, 'b'); for (const k of q.left) along(k, 'l'); for (const k of q.right) along(k, 'r');
  for (const k of q.mid) {
    const [w, d] = FURN[k]!;
    let best: { p: Piece; b: Box; s: number } | null = null;
    for (let i = 0; i < 500; i++) { const yaw = r.pick([0, 90, 180, 270]) + r.range(-9, 9), x = r.range(-hx + 0.5, hx - 0.5), z = r.range(-hz + 0.5, hz - 0.5), b = box(x, z, yaw, w, d), ex = Math.abs(b.c) * b.hw + Math.abs(b.s) * b.hd, ez = Math.abs(b.s) * b.hw + Math.abs(b.c) * b.hd; if (Math.abs(x) + ex > hx || Math.abs(z) + ez > hz || !ok(b, 0.1, 0.36)) continue; const s = -Math.hypot(x - hx * 0.2, z - hz * 0.25); if (!best || s > best.s) best = { p: { k, x, z, yaw }, b, s }; }
    if (best) { out.push(best.p); taken.push(best.b); } else along(k, 'l');
  }
  const have = new Set(out.map((p) => p.k)), extra = MORE[q.kind]!.filter((k) => !have.has(k)).map((k) => [r.next(), k] as const).sort((a, b) => a[0] - b[0]).slice(0, q.name === '空屋' ? 1 : 5);
  { const n = missing.length; for (const [, k] of extra) along(k, r.pick(['l', 'r', 'b', 'f'] as const)); missing.length = n; }
  q.lights.forEach((k, i) => { if (k === 'candlestand') out.push({ k, x: hx - 0.3, z: hz - 0.3, yaw: 0 }); else out.push({ k, x: q.lights.length > 1 ? (i - 0.5) * hx : 0, z: q.lights.length > 1 ? (i - 0.5) * hz * 0.7 : 0.3, yaw: 0, y: 0 }); });
  q.hang.forEach((k, i) => out.push({ k, x: k === 'hangherbs' ? 0 : r.range(-0.3, 0.3) * hx, z: -hz * 0.55 + i * hz * 0.55, yaw: k === 'hangfish' ? 20 : 0 }));
  const curio = out.findIndex((p) => p.k === q.curio), flip = (p: [number, number]): [number, number] => [p[0] * mirror, p[1]];
  if (curio < 0) missing.push(`curio ${q.curio}`);
  return { mirror, door: door * mirror, win: mirror > 0 ? win : [-win[1], -win[0]], pieces: out.map((p) => ({ ...p, x: p.x * mirror, yaw: p.yaw * mirror })), till: till && flip(till), keeper: keeper && [keeper[0] * mirror, keeper[1], keeper[2] * mirror], way: way.map(flip), stand: flip(stand), enter: flip(enter), curio, missing };
}
