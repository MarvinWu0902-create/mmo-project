import { CALLING_TALK, JOB_TALK } from './folk/jobs.ts';
import { DOING_TALK, EVERYDAY, FRIEND_TALK, GREET, GREET_TIME, introduce, KIN_TALK, TIME_TALK, today, TRADES, TRAIT_TALK, WEATHER, ZONE_TALK } from './folk/common.ts';

/** 一般居民的談話。由工作、個性、時間、天氣、交情與街坊傳聞組成，語氣依 docs/world。 */
export interface Person { id: string; name: string; job: string; trait: string; work: string; district: string; kin: string[]; friend: string; calling?: string; keeper?: string }
export interface Scene { /** 在城外時，是在營火邊還是路上。 */ out?: 'camp' | 'road' | undefined; hour: number; rain: number; fog: number; wind: number; bond: number; times: number; parcel: string | null; badge: boolean; name(id: string): string; shop(): string; street: string; kind(id: string): string; /** 正在做什麼、今天湊什麼熱鬧、記得你做過的事。 */ act?: string; today?: string | null; memory?: string | null }
export interface Line { mood: number; text: string[] }

export const JOB_NAMES: Record<string, string> = { baker: '麵包師', smith: '鐵匠', herbalist: '草藥師', tailor: '裁縫', scholar: '書商', guard: '守衛', carrier: '送貨員', fisher: '漁夫', lampkeeper: '燈堂的人', gardener: '園丁', vendor: '攤販', mason: '石匠', child: '孩子', climber: '登環者', elder: '老人家' };
/** 在城外遇到時會說的話。camp 是營火邊，road 是路上。 */
export const ABROAD: Record<'camp' | 'road', string[][]> = {
  camp: [
    ['火別讓它滅。滅了以後，第一個來的通常是好奇，第二個才是冷。'], ['坐啊，木頭又不收錢。', '那段有點歪的是我的位置。'], ['我數過，從這裡看得到七堆火。', '哪天晚上變成六堆，我們就會走過去看看。'],
    ['等一下地底會亮。亮到你腳邊的時候，豎起耳朵。', '會回應的東西，平常都躲著。'], ['有人睡在馱山獸背上，醒來已經在另一頭了。', '他說那是他這輩子最貴的一段路，因為靴子還留在這裡。'], ['以前這裡坐得下十個人。', '現在也坐得下。'], ['湯快好了。沒有料，不過是熱的。'], ['木柴快沒了，等一下誰去撿？'], ['昨晚有東西在帳篷外面走，早上看是一隻羊。'], ['這邊晚上冷，靠火近一點。'],
  ],
  road: [
    ['馱山獸來的時候不用躲，牠會等你。', '你要上去的話，從尾巴走。牠不介意。'], ['那群風鬃只要抬頭，就是聽見你了。', '蹲低一點走，牠們會讓你看很久。'], ['看到縮成一團的圓東西別踢。', '……我知道很想踢。'],
    ['我走這條路二十紋了，還是會走錯岔路。'], ['前面有段路滑，走草上比較穩。'], ['水喝完了。你有看到溪嗎？'], ['要回城的話，現在走剛好來得及。'], ['腳起水泡了，坐一下再走。'], ['你有多的餅嗎？我拿鹽跟你換。'], ['天快凝了就往火光走，總有人在那裡。'], ['你有葉翼吧？高的地方我就不陪你去了，上面有什麼回來跟我說。'],
  ],
};
const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
/** 依這個人把話題洗成固定的順序：同一個人照順序說，不同的人順序不同。 */
const deal = <T,>(key: string, l: readonly T[]): T[] => l.map((v, i) => [hash(`${key}/${i}`), v] as const).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
const pick = <T,>(a: readonly T[], n: number): T => a[((Math.floor(n) % a.length) + a.length) % a.length]!;
const slot = (h: number): number => (h >= 4.5 && h < 9 ? 0 : h >= 9 && h < 16 ? 1 : h >= 16 && h < 20 ? 2 : 3);
export const hail = (p: Person, s: Scene, n: number): string => {
  const t = GREET[p.trait as 'warm'], d = slot(s.hour); if (n % 4 === 0 && (d === 0 || d === 3) && !s.out) return pick(d ? GREET_TIME.night : GREET_TIME.dawn, n >> 2);
  return pick(s.bond >= 4 ? t.close : s.times > 0 ? t.again : t.first, n);
};

/** 組出這一次要說的話。依身分、個性、住的區、正在做的事、時段與天氣挑選；同一個人照自己的順序說完才會重來。 */
export function converse(p: Person, s: Scene, seed: number): Line {
  const key = `${p.id}${p.name}`, n = s.times, d = slot(s.hour), h = hash(`${key}/${d}/${n}`) + seed, out: string[] = [], mood = { warm: 1, grumpy: 6, shy: 7, chatty: 2, dreamy: 0 }[p.trait] ?? 0;
  if (s.badge && p.job === 'elder' && n < 2) return { mood: 3, text: ['那塊圓牌，你從哪裡拿到的？', '三十六個人，三十六塊。我只見過一塊，是在一個女孩的圍裙口袋裡。', '她現在應該在開酒館吧。'] };
  if (s.memory) out.push(s.memory);
  if (n === 0) { if (!s.memory) out.push(hail(p, s, h >>> 3)); out.push(introduce(p, p.calling ?? JOB_NAMES[p.job]!, h >>> 5)); }
  const now = today(s, h >>> 7), doing = s.act ? DOING_TALK[s.act] : undefined; if (now && n === 0) out.push(now); else if (doing?.length && !s.out && hash(`${key}/做${n}/${d}`) % 4 === 0) out.push(pick(doing, hash(key) + n));
  if (s.out) { out.push(...pick(deal(`${key}/外`, ABROAD[s.out]), n)); return { mood, text: out.slice(0, 4) }; }
  // 每四次有一次說眼前的天氣或時候，其餘照自己的順序說
  const sky = s.rain > 0.4 ? WEATHER.rain : s.fog > 0.5 ? WEATHER.fog : s.wind > 0.7 ? WEATHER.wind : null, turn4 = hash(`${key}/輪`) % 4, k = n >> 2;
  if (n % 4 === turn4 && (n > 0 || sky)) { out.push(...(sky && k % 2 === 0 ? pick(deal(`${key}/天`, sky), k >> 1) : pick(deal(`${key}/時${d}`, TIME_TALK[d]![1]), k))); return { mood, text: out.slice(0, 4) }; }
  const own: string[][] = [...(p.calling ? CALLING_TALK[p.calling] ?? [] : []), ...JOB_TALK[p.job]!, ...deal(`${key}/話`, EVERYDAY).slice(0, 10), ...TRAIT_TALK[p.trait as 'warm'], ...(ZONE_TALK[p.district] ?? [])];
  const pal = p.friend ? s.kind(p.friend) : '', folk: string[][] = [...(pal ? deal(`${key}/友`, FRIEND_TALK.slice(0, TRADES.includes(pal) ? undefined : -2)).slice(0, 5).map((f) => f(s.name(p.friend), pal, s.shop())) : []), ...p.kin.slice(0, 3).flatMap((id, i) => { const kid = s.kind(id) === '孩子'; return deal(`${key}/家${i}`, [...KIN_TALK.any, ...(kid ? KIN_TALK.child : p.job === 'child' ? [] : KIN_TALK.adult)]).slice(0, 2).map((f) => f(s.name(id))); })];
  const open9 = deal(`${key}/初${d}`, own), order = deal(`${key}/序`, [...own, ...folk]).filter((q) => q !== open9[0]), i = n - ((n + 3 - turn4) >> 2) + d * 9;
  out.push(...(n === 0 ? open9[0]! : pick(order, i)));
  // 話多或熱心的人，第一次見面就會多說一件事
  if (n === 0 && out.length < 4 && (p.trait === 'chatty' || p.trait === 'warm' || h % 3 === 0)) { const more = deal(`${key}/再${d}`, [...EVERYDAY, ...TIME_TALK[d]![1], ...(ZONE_TALK[p.district] ?? [])]).find((q) => q.length === 1 && q !== open9[0]); if (more) out.push(more[0]!); }
  return { mood, text: out.slice(0, 4) };
}

// ---- 商品 ----
export interface Good { id: string; name: string; price: number; shop: string; note: string; eat?: boolean; /** 只在野外撿得到，不在店裡賣；shop 是收購的店。 */ found?: boolean }
export const GOODS: Good[] = [
  { id: 'mane', name: '狼鬃毛', price: 3, shop: 'tailor', note: '很硬，風吹過會輕輕響。', found: true }, { id: 'fang', name: '老狼牙', price: 14, shop: 'smithy', note: '缺了一角。牠咬過比你更硬的東西。', found: true }, { id: 'dew', name: '凝露', price: 4, shop: 'herbs', note: '樹脂雲走過的地方才有，隔天就乾了。', found: true },
  { id: 'ration', name: '灰麥餅', price: 2, shop: 'bakery', note: '耐放，咬起來要用力。', eat: true }, { id: 'honeybun', name: '蜜心麵包', price: 4, shop: 'bakery', note: '中間有一小口樹脂蜜。', eat: true }, { id: 'rootpie', name: '根薯派', price: 5, shop: 'bakery', note: '熱的時候最好。', eat: true }, { id: 'burnt', name: '烤焦的邊邊', price: 1, shop: 'bakery', note: '孩子們搶著要。', eat: true },
  { id: 'melon', name: '糖心瓜', price: 3, shop: 'stall', note: '敲起來咚咚響的那種。', eat: true }, { id: 'rootyam', name: '烤根薯', price: 2, shop: 'stall', note: '用葉子包著，燙手。', eat: true }, { id: 'onion', name: '野蔥', price: 1, shop: 'stall', note: '早上剛拔，還帶土。' }, { id: 'berry', name: '一籃紅莓', price: 3, shop: 'stall', note: '底下那幾顆有點壓到。', eat: true }, { id: 'pickle', name: '醃菜罐', price: 4, shop: 'stall', note: '開了要早點吃完。' }, { id: 'eggs', name: '三顆雞蛋', price: 2, shop: 'stall', note: '用乾草墊著，慢慢走。' }, { id: 'nuts', name: '炒栗子', price: 2, shop: 'stall', note: '剝到手指黑黑的。', eat: true }, { id: 'driedfish', name: '小魚乾', price: 2, shop: 'stall', note: '貓會跟著你走。', eat: true }, { id: 'honeyjar', name: '小罐樹脂蜜', price: 6, shop: 'stall', note: '蓋子很緊，要墊布轉。' }, { id: 'broomlet', name: '小掃帚', price: 3, shop: 'stall', note: '掃桌子剛好。' }, { id: 'woolsock', name: '羊毛襪', price: 4, shop: 'stall', note: '兩隻顏色不太一樣。' }, { id: 'flowers', name: '一把野花', price: 2, shop: 'stall', note: '今天不送人，明天就謝了。' }, { id: 'whistle', name: '木哨子', price: 2, shop: 'stall', note: '孩子要，大人後悔。' }, { id: 'candle', name: '蜜蠟燭', price: 3, shop: 'stall', note: '燒起來有一點甜。' },
  { id: 'whetstone', name: '磨刀石', price: 6, shop: 'smithy', note: '細面朝上，水要多。' }, { id: 'buckle', name: '銅扣環', price: 4, shop: 'smithy', note: '背帶鬆了就換這個。' }, { id: 'nails', name: '一把鐵釘', price: 2, shop: 'smithy', note: '長短都有，自己挑。' }, { id: 'bellpin', name: '小鈴別針', price: 7, shop: 'smithy', note: '走路時會輕輕響。' },
  { id: 'mosstea', name: '苔茶', price: 3, shop: 'herbs', note: '第一口苦，第二口就懂了。', eat: true }, { id: 'salve', name: '松脂膏', price: 5, shop: 'herbs', note: '擦在握劍的手上。' }, { id: 'driedbell', name: '乾燥鐘花', price: 4, shop: 'herbs', note: '放在枕邊會睡得沉。' }, { id: 'bitter', name: '七苦糖', price: 2, shop: 'herbs', note: '名字沒有騙人。', eat: true },
  { id: 'ribbon', name: '青綠緞帶', price: 3, shop: 'tailor', note: '可以綁頭髮，也可以綁劍柄。' }, { id: 'gloves', name: '羊毛手套', price: 8, shop: 'tailor', note: '霜鈴鎮的織法。' }, { id: 'patch', name: '補丁布', price: 1, shop: 'tailor', note: '剪成葉子的形狀。' }, { id: 'kerchief', name: '橘紅領巾', price: 5, shop: 'tailor', note: '遠遠就看得到你。' },
  { id: 'map', name: '手抄地圖', price: 6, shop: 'books', note: '東邊畫錯了，老闆知道。' }, { id: 'songs', name: '舊歌本', price: 5, shop: 'books', note: '最後一首沒有歌詞。' }, { id: 'pressed', name: '押花書籤', price: 2, shop: 'books', note: '夾著一朵琥珀菇。' }, { id: 'riddle', name: '謎語集', price: 4, shop: 'books', note: '答案印在另一本書裡。' },
];
/** 每個攤子擺的東西不同，隔天也會換一兩樣。 */
export const stallGoods = (i: number, day: number): Good[] => { const l = deal(`攤${i}`, GOODS.filter((g) => g.shop === 'stall')); return [...l.slice(0, 4), l[4 + (day % Math.max(1, l.length - 4))]!]; };
export const STALL_SAY: string[] = ['自己挑，挑好我幫你包。', '今天的都不錯。', '慢慢看，不急。', '來，要幾個？'];
export const PARCELS = ['一包還溫的麵包', '用麻繩綁緊的信', '一籃曬乾的苔', '修好的銅鈴', '三卷青色的線', '沉甸甸的鐵片', '一本不准翻開的書', '新磨的剪刀', '裝著種子的小袋', '一雙補好的靴子', '密封的藥罐', '孩子的畫'];
export const SHOP_TALK: Record<string, string> = { bakery: '爐子還熱，挑吧。', smithy: '別摸刃口。其他的隨便看。', herbs: '聞一聞再決定，鼻子比眼睛老實。', tailor: '布在架上，價錢在我心裡。', books: '翻頁輕一點。', };
export const TOMES: { title: string; text: string[] }[] = [
  { title: '《年輪小史》', text: ['第一批人在廣場甦醒時，記得怎麼打鐵、怎麼揉麵、怎麼縫衣服，唯獨不記得是誰教的。', '零到四十一紋之間沒有城牆。那段時間的書上只寫著：「夜裡請待在根旁邊。」', '二〇三紋，大凝。琥珀停流九天。第十天光回來的時候，城裡的人數對不上。多了一個。'] },
  { title: '《橋》', text: ['運河上的橋都沒有奠基石，也找不到工匠的名字。', '最老的石匠說，他祖父的祖父第一次過橋時，橋上已經有磨痕。', '書頁邊有人用鉛筆寫：不是我們蓋了橋，是我們住到了橋的旁邊。'] },
  { title: '《照木紋揮斧》', text: ['第一一八紋，一名木匠發現順著紋路下斧，木頭會自己讓開。', '他花了三紋才想通：不是木頭讓開，是他的手臂記起了某個更早的動作。', '後來的人把這件事叫做劍技。他自己一直叫它「借路」。'] },
  { title: '《睡前故事：數燈的人》', text: ['從前有個人每晚數城裡的燈。數到三百一十二盞，就去睡。', '有一晚他數到三百一十三。他穿上鞋，一盞一盞去找，找了一整夜。', '最後他發現多的那一盞，是他自己手裡提的。'] },
  { title: '《草原見聞》，第四頁被裁掉', text: ['草原上的風一天吹兩次，像呼吸。', '往北走三天可以看到高地的石頭，石頭上有磨平的字。', '（這裡少了一頁。裁口很整齊，像是用很利的剪刀。）', '……所以我勸各位，不要在那裡過夜。'] },
  { title: '《燈堂規約》', text: ['一、塔頂的燈不熄。', '二、點燈的人要唸出一個名字。活著的、歸根的都可以。', '三、如果你唸不出任何名字，就唸自己的。燈會記得。'] },
];
