import { clamp } from './vec.ts';

/** 地的身分證：一片地一筆。地表、草、樹、專屬植物、石頭與聲音都從這裡問，不再各自寫 if。 */
export type Land = 'meadow' | 'forest' | 'marsh' | 'high' | 'ruin' | 'pith' | 'curl' | 'honey' | 'deep';
export const LANDS: Record<Land, string> = { meadow: '琥珀草原', forest: '千葉密林', marsh: '鏡水沼澤', high: '風蝕高地', ruin: '舊環遺跡', pith: '髓道山', curl: '捲皮谷', honey: '蜜階', deep: '根底' };
/** 城外的八片地；根底在另一個地方，有自己的畫面。 */
export type Wilds = Exclude<Land, 'deep'>;
export const WILDS: readonly Wilds[] = ['meadow', 'forest', 'marsh', 'high', 'ruin', 'pith', 'curl', 'honey'];

/** 樹種。前七種是雕好的模型，後面幾種由畫面用程式捏。 */
export type TreeKind = 'tree' | 'pine' | 'maple' | 'willow' | 'poplar' | 'birch' | 'blossom' | 'walker' | 'stilt' | 'flag' | 'husk' | 'spur' | 'scroll' | 'candle';
/** 只長在某一片地的植物。 */
export type FloraKind =
  | 'gold' | 'bellgrass' | 'windbloom' | 'puff' | 'posy'
  | 'moss' | 'fern' | 'crozier' | 'pages' | 'lantern'
  | 'sedge' | 'bow' | 'lily' | 'bladder'
  | 'pipes' | 'redmoss' | 'burr' | 'shard'
  | 'seam' | 'bellfruit' | 'rubble' | 'creeper'
  | 'crystal' | 'sprout' | 'ember' | 'disc'
  | 'chips' | 'curlcap' | 'barklamp' | 'ribbon'
  | 'bubble' | 'crust' | 'taper' | 'wick';
/** 近處的聲響。when 省略時整天都有；n 是連續幾下、gap 隔多久；y 是離地多高。 */
export interface Call { name: string; gain: number; rate: [number, number]; y: number; n?: [number, number]; gap?: number; when?: 'day' | 'night' }
export interface LandCard {
  id: Wilds; name: string; promise: string;
  /** 三種小區塊各自的兩個地色；陡坡的三色；水邊的泥。 */
  ground: { flat: readonly [string, string][]; steep: readonly [string, string, string]; wet: string };
  /** 腳邊的短草：兩色與疏密，0 就是完全不長。 */
  lawn: [string, string, number];
  /** 樹種比例，以及每一格長出樹的機會。 */
  trees: readonly [TreeKind, number][]; wood: number;
  rock: { form: 'round' | 'slate' | 'block' | 'drop' | 'knot'; hue: [string, string] };
  flora: readonly FloraKind[];
  /** 底聲、近聲、下雨時的近聲，還有踩在上面多出來的那一層。 */
  sound: { bed: string; level: number; near: readonly Call[]; rain: readonly Call[]; step: { name: string; gain: number; rate: number } | null; /** 兩聲之間隔幾秒。 */ rest: [number, number] };
}
export const CARDS: Record<Wilds, LandCard> = {
  meadow: {
    id: 'meadow', name: LANDS.meadow, promise: '草往哪倒，今天就往哪走。',
    ground: { flat: [['#bb9440', '#a08c40'], ['#a8953f', '#8f8a3c'], ['#c9a35a', '#b08a48']], steep: ['#8a6450', '#6a4c44', '#a87c5c'], wet: '#a8905e' },
    lawn: ['#d2ac44', '#a89a42', 1], trees: [['blossom', 0.3], ['birch', 0.3], ['poplar', 0.25], ['tree', 0.15]], wood: 0.3,
    rock: { form: 'round', hue: ['#b09a80', '#93806e'] }, flora: ['gold', 'bellgrass', 'windbloom', 'puff', 'posy'],
    sound: { bed: 'bed-meadow', level: 0.5, rest: [4, 11], step: null, near: [{ name: 'bellgrass', gain: 1.1, rate: [0.9, 1.25], y: 0.5, n: [2, 4], gap: 210 }, { name: 'flap', gain: 1.6, rate: [1, 1.2], y: 1, when: 'day' }, { name: 'owl', gain: 2.6, rate: [0.9, 1.1], y: 5, when: 'night' }], rain: [{ name: 'rustle', gain: 1.3, rate: [0.6, 0.8], y: 0.3 }, { name: 'bellgrass', gain: 0.8, rate: [0.7, 0.85], y: 0.5 }] },
  },
  forest: {
    id: 'forest', name: LANDS.forest, promise: '在裡面別相信眼睛。',
    ground: { flat: [['#40552a', '#33471f'], ['#5a4a2a', '#47401f'], ['#4a662c', '#365428']], steep: ['#4a3a30', '#33302a', '#5f5a34'], wet: '#3a3a26' },
    lawn: ['#5f7f34', '#46682e', 0.75], trees: [['tree', 0.34], ['pine', 0.34], ['walker', 0.24], ['maple', 0.08]], wood: 0.93,
    rock: { form: 'round', hue: ['#6f7a58', '#5a6450'] }, flora: ['moss', 'fern', 'crozier', 'pages', 'lantern'],
    sound: { bed: 'bed-forest', level: 0.5, rest: [3, 10], step: { name: 'rustle', gain: 0.3, rate: 1.15 }, near: [{ name: 'knock', gain: 1.5, rate: [2.1, 2.5], y: 9, n: [3, 9], gap: 74, when: 'day' }, { name: 'rustle', gain: 1.5, rate: [0.8, 1.2], y: 2 }, { name: 'creak', gain: 1.5, rate: [0.7, 1], y: 8 }, { name: 'owl', gain: 3.4, rate: [0.85, 1.15], y: 9, when: 'night' }], rain: [{ name: 'drip', gain: 1.5, rate: [0.8, 1.2], y: 1, n: [2, 5], gap: 230 }, { name: 'creak', gain: 1.1, rate: [0.6, 0.8], y: 8 }] },
  },
  marsh: {
    id: 'marsh', name: LANDS.marsh, promise: '水退了，路才出來。',
    ground: { flat: [['#3c4038', '#2e332e'], ['#4a5c46', '#3a4a3c'], ['#534c3e', '#3f3c34']], steep: ['#4a443c', '#35332f', '#5c5a48'], wet: '#26292a' },
    lawn: ['#6f9a78', '#4f7c68', 0.35], trees: [['stilt', 0.8], ['willow', 0.2]], wood: 0.15,
    rock: { form: 'round', hue: ['#5f6a62', '#4a544e'] }, flora: ['sedge', 'bow', 'lily', 'bladder'],
    sound: { bed: 'bed-marsh', level: 0.6, rest: [2, 7], step: { name: 'step-mud-1', gain: 0.3, rate: 0.92 }, near: [{ name: 'frog', gain: 3, rate: [0.8, 1.3], y: 0.3, n: [1, 3], gap: 420 }, { name: 'glop', gain: 1.6, rate: [1.3, 1.9], y: 0.1, n: [1, 3], gap: 160 }, { name: 'splash', gain: 0.6, rate: [1.5, 2.1], y: 0 }], rain: [{ name: 'drip', gain: 1.4, rate: [1.2, 1.7], y: 0, n: [3, 6], gap: 130 }, { name: 'frog', gain: 2.4, rate: [0.65, 0.8], y: 0.3 }] },
  },
  high: {
    id: 'high', name: LANDS.high, promise: '站不穩就趴下。',
    ground: { flat: [['#cc8f66', '#b87a56'], ['#b4553c', '#a04a38'], ['#d8a47c', '#c08a68']], steep: ['#a86248', '#8a4c3c', '#cc8a66'], wet: '#8a5a48' },
    lawn: ['#c89a62', '#a88058', 0.1], trees: [['flag', 1]], wood: 0.08,
    rock: { form: 'slate', hue: ['#c88a68', '#a86c54'] }, flora: ['pipes', 'redmoss', 'burr', 'shard'],
    sound: { bed: 'bed-high', level: 0.62, rest: [3, 10], step: { name: 'grit', gain: 0.32, rate: 1 }, near: [{ name: 'pipe', gain: 1.6, rate: [0.75, 1.3], y: 0.8, n: [1, 3], gap: 340 }, { name: 'hit-stone', gain: 0.9, rate: [0.6, 0.8], y: 1, n: [2, 4], gap: 260 }], rain: [{ name: 'grit', gain: 1.5, rate: [0.5, 0.8], y: 0, n: [2, 4], gap: 180 }, { name: 'pipe', gain: 1.2, rate: [0.5, 0.62], y: 0.8 }] },
  },
  ruin: {
    id: 'ruin', name: LANDS.ruin, promise: '不是我們蓋的。',
    ground: { flat: [['#a0aab0', '#88929a'], ['#8a9688', '#768478'], ['#b0b0ae', '#96999a']], steep: ['#70747a', '#565a62', '#8a9088'], wet: '#5a605a' },
    lawn: ['#8a9a72', '#6f8266', 0.16], trees: [['husk', 1]], wood: 0.07,
    rock: { form: 'block', hue: ['#a8aca6', '#8c9290'] }, flora: ['seam', 'bellfruit', 'rubble', 'creeper'],
    sound: { bed: 'bed-ruin', level: 0.5, rest: [4, 12], step: { name: 'tick', gain: 0.35, rate: 0.9 }, near: [{ name: 'tick', gain: 1.5, rate: [0.8, 1.2], y: 2, n: [3, 7], gap: 620 }, { name: 'bell', gain: 1, rate: [0.5, 0.6], y: 3 }, { name: 'grit', gain: 1.1, rate: [0.8, 1.1], y: 1 }], rain: [{ name: 'tick', gain: 1.1, rate: [1.5, 2], y: 0, n: [3, 6], gap: 260 }, { name: 'bell', gain: 0.7, rate: [0.42, 0.5], y: 3 }] },
  },
  pith: {
    id: 'pith', name: LANDS.pith, promise: '越近，越聽得到心跳。',
    ground: { flat: [['#5c4054', '#493348'], ['#6a4858', '#53384a'], ['#4a3650', '#3a2c44']], steep: ['#4c3446', '#372836', '#6a465a'], wet: '#3a2a38' },
    lawn: ['#7a5a68', '#5a4458', 0], trees: [['spur', 1]], wood: 0.12,
    rock: { form: 'slate', hue: ['#6a4c60', '#4f3a50'] }, flora: ['crystal', 'sprout', 'ember', 'disc'],
    sound: { bed: 'bed-pith', level: 0.75, rest: [4, 11], step: { name: 'step-wood-1', gain: 0.26, rate: 0.72 }, near: [{ name: 'chink', gain: 1.1, rate: [0.8, 1.4], y: 0.6, n: [2, 5], gap: 150 }, { name: 'creak', gain: 1.8, rate: [0.42, 0.6], y: 2 }], rain: [{ name: 'chink', gain: 0.9, rate: [1.4, 1.9], y: 0.4, n: [3, 6], gap: 120 }, { name: 'hiss', gain: 1, rate: [0.8, 1.1], y: 0.2 }] },
  },
  curl: {
    id: 'curl', name: LANDS.curl, promise: '樹也會蛻皮。',
    ground: { flat: [['#dcc8b4', '#c8b09c'], ['#c4a088', '#b08c78'], ['#e6d8c8', '#d0bcaa']], steep: ['#b89884', '#98786a', '#d8c0ac'], wet: '#9a8474' },
    lawn: ['#c8b89a', '#a89c80', 0.05], trees: [['scroll', 0.72], ['birch', 0.28]], wood: 0.2,
    rock: { form: 'knot', hue: ['#e0cbb8', '#c0a590'] }, flora: ['chips', 'curlcap', 'barklamp', 'ribbon'],
    sound: { bed: 'bed-curl', level: 0.55, rest: [3, 9], step: { name: 'crackle', gain: 0.5, rate: 1.1 }, near: [{ name: 'crackle', gain: 1.5, rate: [0.7, 1.1], y: 0.5, n: [1, 3], gap: 300 }, { name: 'tube', gain: 1.5, rate: [0.8, 1.2], y: 1.5 }], rain: [{ name: 'drum', gain: 1.4, rate: [0.8, 1.35], y: 1, n: [4, 9], gap: 170 }, { name: 'tube', gain: 1, rate: [0.55, 0.7], y: 1.5 }] },
  },
  honey: {
    id: 'honey', name: LANDS.honey, promise: '白天別踩，它會留住你。',
    ground: { flat: [['#dc7f14', '#c06410'], ['#e8a02c', '#d08420'], ['#b85a10', '#98480e']], steep: ['#c87420', '#98500f', '#eeb44c'], wet: '#a05a14' },
    lawn: ['#e0b050', '#c08a30', 0], trees: [['candle', 1]], wood: 0.17,
    rock: { form: 'drop', hue: ['#f0a838', '#d07a1c'] }, flora: ['bubble', 'crust', 'taper', 'wick'],
    sound: { bed: 'bed-honey', level: 0.6, rest: [2, 7], step: { name: 'glop', gain: 0.42, rate: 1.5 }, near: [{ name: 'glop', gain: 1.8, rate: [0.6, 1], y: 0.1, n: [1, 4], gap: 260 }, { name: 'shell', gain: 1.2, rate: [0.8, 1.2], y: 0.2 }], rain: [{ name: 'glop', gain: 1.3, rate: [1.1, 1.5], y: 0.1, n: [3, 6], gap: 150 }, { name: 'shell', gain: 0.9, rate: [1.3, 1.6], y: 0.2 }] },
  },
};

const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** 舊環、髓道山、捲皮谷與蜜階各有多強。w 是讓邊界彎曲的雜訊，和另外三片地用同一份。 */
export function weigh(x: number, z: number, w: number): { ruin: number; pith: number; curl: number; honey: number } {
  const e = w * 0.3;
  return {
    ruin: x > -170 && x < 30 && z < -190 && z > -390 ? 1 - step(70, 86, Math.hypot(x + 70, z + 290) + e) : 0,
    pith: z < -310 && x > -20 && x < 280 ? 1 - step(122, 138, Math.hypot(x - 130, z + 462) + e) : 0,
    // 河西岸的長谷，南端到根門外，北端到舊環的路口
    curl: x > -10 && x < 112 && z < -112 && z > -350 ? 1 - step(0.84, 1.12, Math.hypot((x - 56) / 42, (z + 232) / 106) + e / 60) : 0,
    honey: x < -70 && x > -200 && z > 110 && z < 250 ? 1 - step(40, 52, Math.hypot(x + 133, (z - 186) * 0.95) + e) : 0,
  };
}
const spin = (i: number, j: number, k: number): number => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const PLOT = 33;
/** 同一片地裡的小區塊：不規則的格子，每格三選一。k 是離邊界多深，0 到 1，用來讓交界柔和。 */
export function plot(x: number, z: number): { i: 0 | 1 | 2; k: number; id: number } {
  const u = x / PLOT + 0.22 * Math.sin(z / 19), v = z / PLOT + 0.22 * Math.sin(x / 23), ci = Math.floor(u), cj = Math.floor(v); let a = 9, b = 9, pick = 0, id = 0;
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const d = Math.hypot(i + 0.15 + 0.7 * spin(i, j, 1) - u, j + 0.15 + 0.7 * spin(i, j, 2) - v); if (d < a) { b = a; a = d; pick = (((i + j * 2) % 3) + 3 + (spin(i, j, 3) < 0.25 ? 1 : 0)) % 3; id = spin(i, j, 4); } else if (d < b) b = d; }
  return { i: pick as 0 | 1 | 2, k: step(0, 0.22, b - a), id };
}
/** 依比例挑一種樹，q 為 0 到 1。 */
export function pickTree(c: LandCard, q: number): TreeKind { let s = 0; for (const [k, v] of c.trees) { s += v; if (q < s) return k; } return c.trees[c.trees.length - 1]![0]; }
