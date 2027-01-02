import { DENS, PLACES, STREETS } from '@hengmu/core';
import { GOODS } from '../citizens.ts';
import { NAMES } from '../town.ts';
import type { Art, Foe, Pack, Person, Place, Thing } from './kit.ts';

/** 原本就在世界裡的東西，讓新內容有得指。文字在原本的檔案，這裡只給編號；不參加連結數與重複檢查。 */
const old = { from: '原本就在', links: [] };
const at = (id: string, name: string, x: number, z: number, r: number, kind: Place['kind'], more: Partial<Place> = {}): Place => ({ ...old, id, name, x, z, r, kind, ...more });
const mid = (l: [number, number][]): [number, number] => l[Math.floor(l.length / 2)]!;
/** 街名的代號，順序與 core/land.ts 的 PLAN 相同。 */
const LANES = ['long', 'bridgehead', 'east-market', 'lamp-rise', 'hundred-steps', 'stone-steps', 'anvil', 'charcoal', 'washline', 'west-wall', 'leaf-fall', 'burl', 'old-root', 'narrow', 'wheat', 'barn', 'cat-tail', 'ash', 'north-rise', 'windmill', 'cloth', 'garden-side', 'garden-east', 'clockmaker', 'cobbler', 'west-bank', 'east-bank'];
/** 走得進去的房間：編號、店種、店名、門口附近的座標。tests/daily-ids.test.ts 會跟真的蓋出來的城核對。 */
const ROOMS: [string, string, string, number, number][] = [
  ['inn', 'inn', '餘燈', 0, 0], ['b2', 'bakery', '灰麥坊', 58, 9], ['b29', 'smithy', '三聲鐵砧', 36, -24], ['b51', 'herbs', '苔與根', 44, -11], ['b73', 'tailor', '細線', 19, 51], ['b95', 'books', '缺頁書屋', 1, 31], ['b139', 'home', '空屋', 162, -82],
  ['b153', 'bakery', '第二爐', 177, 37], ['b189', 'smithy', '冷鋼鋪', 172, 25], ['b209', 'herbs', '乾葉鋪', 151, 100], ['b235', 'tailor', '兩尺半', 198, 58], ['b257', 'books', '舊紙', 192, 112], ['b279', 'home', '編織者的家', 210, 51],
  ['b299', 'bakery', '麥穗與蜜', 180, -101], ['b321', 'smithy', '慢火打鐵', 149, -89], ['b344', 'herbs', '七種苦味', 119, 37], ['b365', 'tailor', '補丁鋪', 32, -92], ['b389', 'books', '年輪書鋪', 45, -86], ['b411', 'home', '鐘匠的家', -2, 54],
  ['b431', 'bakery', '早起的爐子', -7, 69], ['b452', 'smithy', '鐵屑巷鋪', 80, 77], ['b472', 'herbs', '綠瓶子', 53, 104], ['b494', 'tailor', '風衣屋', 30, 113], ['b522', 'home', '老水手的家', 94, -16], ['b545', 'home', '教書人的家', 119, -4], ['b566', 'home', '養鳥人的家', 51, -58],
];
const DEEP = ['spire', 'old', 'lookout', 'under', 'bones', 'lake', 'gate', 'hollow', 'throat', 'tooth'];
const places: Place[] = [
  ...PLACES.map((p) => at(p.id, p.name, p.x, p.z, p.r, DEEP.includes(p.id) ? 'deep' : 'wild', p.y === undefined ? {} : { y: p.y })),
  ...ROOMS.map(([id, kind, name, x, z]) => at(id, name, x, z, 7, kind === 'home' ? 'house' : 'shop', kind === 'home' ? {} : { shop: kind as 'inn' })),
  at('town.board', '餘燈街角的布告欄', -8, 6.5, 5, 'town'), at('town.well', '街角的水井', -5, 9, 5, 'town'), at('town.tablet', '遠征隊石碑', 4, 10.6, 5, 'town'), at('town.bell', '街角的鐘', 3, 9.6, 5, 'town'), at('town.corner', '餘燈街角', 3, 9, 16, 'town'),
  at('town.square', '根心廣場', 78, 33, 21, 'town'), at('town.stalls', '廣場的攤子', 71, 27, 16, 'town', { shop: 'stall' }), at('town.chapel', '燈堂', 165, -31, 14, 'town'), at('town.park', '根鬚園', 165, 72, 21, 'town'),
  at('town.clock', '慢一刻鐘樓', 43, 3, 7, 'town'), at('town.furnace', '老紅爐', 62, -29, 8, 'town'), at('town.crooked', '歪樓', 198, 4, 8, 'town'), at('town.giant', '麥先生', 30, 62, 8, 'town'), at('town.dye', '晾布場', 140, 109, 10, 'town'), at('town.arch', '彎腰的根', 64, -95, 8, 'town'), at('town.wheel', '汲水輪', 108, 49, 8, 'town'),
  ...[-78, -30, 22, 74].map((z, i) => at(`town.bridge${i + 1}`, ['最北邊的橋', '鐵砧街的橋', '橋頭街的橋', '穀倉路的橋'][i]!, Math.round(103.5 + 7 * (1 - Math.cos((z - 22) / 34))), z, 8, 'town')),
  at('town.meadowgate', '草原門', 217, -3, 9, 'gate'), at('town.rootgate', '根門', 72, -108, 9, 'gate'), at('town.watergate', '水門', 62, 122, 9, 'gate'), at('town.forestgate', '林門', -13, -33, 9, 'gate'),
  ...STREETS.map((s, i) => { const [x, z] = mid(s.line); return at(`lane.${LANES[i]}`, s.name, Math.round(x), Math.round(z), 14, 'town'); }),
  ...([['望風營地', 281, 101], ['岩下營地', 338, -48], ['舊環營地', -28, -224], ['髓道營地', 158, -400], ['水邊營地', 82, 272], ['林中營地', -208, 58], ['北坡營地', 150, -226]] as const).map(([name, x, z], i) => at(`camp${i}`, name, x, z, 14, 'camp')),
  ...DENS.map((d) => at(`den.${d.id}`, `狼窩（${d.id}）`, d.x, d.z, d.r, 'wild')),
];
const who = (body: string, name: string, job: Person['job']): Person => ({ ...old, id: body, body, name, job, want: '', hides: '', knows: [], lines: { hail: [], again: [], close: [], night: [], rain: [], secret: [] } });
const KEEPERS: [string, string, Person['job']][] = [['n0', '木針', 'baker'], ['n1', '棉歌', 'smith'], ['n2', '竹籃', 'herbalist'], ['n3', '杉籃', 'tailor'], ['n4', '霧尾', 'scholar'], ['n5', '木鹽', 'baker'], ['n6', '竹蜜', 'smith'], ['n7', '櫟籃', 'herbalist'], ['n8', '陶窗', 'tailor'], ['n9', '木灰', 'scholar'], ['n10', '藍鹽', 'baker'], ['n11', '柚橋', 'smith'], ['n12', '椿芽', 'herbalist'], ['n13', '栗根', 'tailor'], ['n14', '苔根', 'scholar'], ['n15', '櫟火', 'baker'], ['n16', '棉根', 'smith'], ['n17', '楓錘', 'herbalist'], ['n18', '燈火', 'tailor'], ['n111', '岩尾', 'gardener'], ['n280', '蘆丘', 'fisher'], ['n338', '柚根', 'elder'], ['n366', '銅火', 'mason'], ['n386', '苔芽', 'elder']];
const people: Person[] = [...(Object.entries(NAMES)).map(([id, name]) => who(id, name, ({ heling: 'baker', muchuan: 'fisher', zhudan: 'carrier', yadou: 'child', azhen: 'guard' } as const)[id as 'heling'])), ...KEEPERS.map((k) => who(...k))];
/** 舊物品。編號就是舊存檔背包裡的鍵，所以舊背包可以直接搬進帳本。 */
const things: Thing[] = GOODS.map((g) => ({ ...old, id: g.id, name: g.name, icon: g.eat ? 'bread' : 'bag', tint: 30, stack: 20, price: g.price, ...(g.found ? { buys: [g.shop] } : { sold: [g.shop] }), uses: g.eat ? [{ k: 'eat', heal: Math.min(30, 6 + g.price * 3) }] : [], say: g.note }));
const foes: Foe[] = [
  { ...old, id: 'wolf', name: '鬃尾狼', at: 'place:den.fern', mark: '', wont: '', spare: '' }, { ...old, id: 'warden', name: '數輪者', at: 'place:crown', mark: '', wont: '', spare: '' },
  ...DENS.filter((d) => d.old).map((d): Foe => ({ ...old, id: `old.${d.id}`, name: d.old!, at: `place:den.${d.id}`, mark: '', wont: '', spare: '' })),
];
const arts: Art[] = [{ ...old, id: 'dawn', name: '曦斬', uses: [], teacher: 'person:azhen', say: '' }, { ...old, id: 'gale', name: '橫嵐', uses: [], teacher: 'person:azhen', say: '' }];
export const base: Pack = { places, people, things, foes, arts };
