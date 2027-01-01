/** 一般居民的談話。由工作、個性、時間、天氣、交情與街坊傳聞組成，語氣依 docs/world。 */
export interface Person { id: string; name: string; job: string; trait: string; work: string; district: string; kin: string[]; friend: string }
export interface Scene { /** 在城外時，是在營火邊還是路上。 */ out?: 'camp' | 'road' | undefined; hour: number; rain: number; fog: number; wind: number; bond: number; times: number; parcel: string | null; badge: boolean; name(id: string): string; shop(): string; street: string; kind(id: string): string }
export interface Line { mood: number; text: string[] }

export const JOB_NAMES: Record<string, string> = { baker: '麵包師', smith: '鐵匠', herbalist: '草藥師', tailor: '裁縫', scholar: '書商', guard: '守衛', carrier: '送貨員', fisher: '漁夫', lampkeeper: '燈堂的人', gardener: '園丁', vendor: '攤販', mason: '石匠', child: '孩子', climber: '登環者', elder: '老人家' };
const JOB: Record<string, string[][]> = {
  baker: [['凝還沒過完我就起來了。爐子不等人。'], ['灰麥今年殼厚，要多磨一次。', '你吃不出來，我手臂知道。'], ['第一爐給送貨的，第二爐才賣。規矩就是規矩。'], ['焦的那幾個給孩子。他們以為是特別留的。']],
  smith: [['鐵要聽。聲音悶了就是裡面有裂。'], ['你的劍不錯，但是刃口有人用它撬過東西。', '……不是你？那就好。'], ['琥珀線要最後嵌。早了會跑，晚了會碎。'], ['炭又漲了。千葉密林的路沒人敢走。']],
  herbalist: [['苔蘚要在霧裡採，曬乾的沒用。'], ['這罐治咳嗽，那罐治話多。', '第二罐賣得比較好。'], ['鏡水那邊的藥草長得快，可是根是空的。我不收。'], ['手伸出來。……嗯，握劍握太緊了。']],
  tailor: [['站直。肩膀一高一低，是背包的關係。'], ['線要用灰麥油泡過，淋雨才不會縮。'], ['霜鈴鎮的人來訂衣服，每次都多訂一件。', '尺寸都一樣，也不說給誰。'], ['布會記得人的形狀。舊衣服不要急著丟。']],
  scholar: [['第一紋以前的書，一本也沒有。', '不是弄丟了，是從來沒有人寫。'], ['年輪一圈一圈往外長，我們卻住在裡面。你想過這件事嗎？'], ['有一頁被人裁掉了。每一本都是同一頁。'], ['要借可以，不要在書上按門框的印子。']],
  guard: [['今天進城四十一人，出城三十九人。', '多出來的兩個，其中一個是你。'], ['角樓的風大，帽子要綁兩道。'], ['看到鬃尾狼在牆外繞，不要丟東西給牠。'], ['巡這條路巡了六紋，我閉著眼也走得完。', '別跟隊長說我試過。']],
  carrier: [['借過，這箱是蛋。'], ['城裡一共九座橋頭，我每天都過。', '最滑的是長街那座。'], ['你也接跑腿嗎？櫃檯問一聲就有。', '腳快的人不怕沒有銅葉。'], ['從西牆走到東牆要多久？空手一首歌，扛東西三首。']],
  fisher: [['噓。'], ['運河的魚認得橋。橋下最肥。'], ['水今天流得慢，上面那環大概也在睡。'], ['釣到一隻靴子。另一隻是上一紋釣到的。', '現在我有一雙了。']],
  lampkeeper: [['塔頂的燈不能熄。大凝那次也沒有。', '你說餘燈也沒熄？那是她們說的。'], ['入夜前記得在門口留一盞。'], ['敲鐘不是報時，是告訴大家還有人醒著。'], ['要點燈嗎？不用付錢，唸一個名字就好。']],
  gardener: [['草往東倒，明天多半有風。'], ['這些樹不是種的，是從下面冒出來的。', '我只負責跟它們商量位置。'], ['不要踩苔。它長一指寬要七紋。'], ['風車轉得太快的那天，地底有聲音。我聽過一次。']],
  vendor: [['來看來看，早上才摘的！'], ['隔壁攤說他的比較甜。你去吃，吃完再回來。'], ['算你便宜。……這是平常的價錢，但是我說得比較誠懇。'], ['根心底下涼，菜放得久。所以大家都擠在這裡。']],
  mason: [['牆會動。一紋動一根頭髮那麼寬。', '所以我永遠不會沒工作。'], ['這塊石頭背面有字，砌牆的人故意朝裡面。'], ['橋是最老的。比第一道城牆還老，沒人承認蓋過它。'], ['敲的時候聽到空的聲音，就換個地方敲。別問。']],
  child: [['你是登環者對不對！你爬過幾環？', '……零環？'], ['我們在玩守衛跟狼。你當狼。'], ['石縫裡有亮亮的東西，我數到三十六顆。'], ['燈堂的塔頂可以看到全部！可是門鎖著。']],
  climber: [['我醒來的時候就在廣場上，手裡拿著這把劍。', '你也是，對吧。'], ['先別急著去塔那邊。我認識的人，去了三個。'], ['住處還沒著落。餘燈樓上好像有空房。'], ['你會不會也覺得，這裡有些人好像在等我們？']],
  elder: [['年輕的時候，這條街沒有這麼長。'], ['我父親說，他小時候抬頭看到的根，比現在低。', '沒人信。我信。'], ['走慢一點。路不會跑。'], ['大凝那九天，我們把家具都燒了。', '只有門框沒有燒。']],
};
const TIME: [(h: number) => boolean, string[]][] = [
  [(h) => h >= 4.5 && h < 9, ['早。光才剛開始流，石板還是涼的。', '這麼早，不是睡不著就是有事做。你是哪一種？', '聞到了嗎？麵包坊開爐了。']],
  [(h) => h >= 9 && h < 16, ['滿流的時候，站在樹蔭下最舒服。', '中午別排麵包坊，要等到緩流。', '光這麼亮，連牆縫裡的字都看得見。']],
  [(h) => h >= 16 && h < 20, ['燈一盞一盞點起來，我最喜歡這個時候。', '收攤前的菜比較便宜。別說是我講的。', '光慢下來了。回家的路上小心階梯。']],
  [(h) => h >= 20 || h < 4.5, ['這麼晚還在外面？跟著有燈的路走。', '凝了以後，聲音傳得特別遠。', '小聲點，樓上都睡了。']],
];
const RAIN = ['樹脂雨乾了會黏，鞋底記得刮一刮。', '我躲一下雨，你也靠過來一點。', '雨是甜的，可是別喝。上一個喝的人唱了一整天的歌。'], FOG = ['霧這麼濃，我是靠石板的裂縫認路的。', '剛才有人跟我打招呼，走近一看是根柱子。', '霧裡聽到鐘聲，就往鐘聲走。'], WIND = ['抓緊你的披風。昨天有一條飛到燈堂塔頂。', '風這麼大，上面那環在打呼。', '旗子都打結了，等一下又要有人爬梯子。'];
const ABOUT: ((n: string, k: string, p: string) => string[])[] = [
  (n, k) => [`你見過${n}嗎？那個${k}。`, '人很好，就是欠我一把傘。'], (n, _k, p) => [`${n}最近老往${p}跑。`, '問他做什麼，他說買東西。可是他每次都空手回來。'],
  (n, k) => [`${n}做${k}做了一輩子。`, '手藝沒話說，脾氣也沒話說。'], (n) => [`昨天聽見${n}在唱歌。`, '從來沒人教過他那首歌。他自己也說不出是哪裡聽來的。'],
  (n, _k, p) => [`下次經過${p}，幫我看看${n}在不在。`, '不用說是我問的。'], (n, k) => [`${n}說昨晚看到塔門口有光。`, `一個${k}，那麼晚去那裡做什麼？`],
];
const FAMILY = [(n: string) => [`${n}跟我住一起。`, '鑰匙只有一把，所以誰先回家誰就倒楣。'], (n: string) => [`家裡的飯是${n}煮的。`, '我負責說好吃。'], (n: string) => [`${n}又把灶台的火弄熄了。`, '我們家的燈倒是從來沒熄。']];
const TRAIT: Record<string, { first: string[]; again: string[]; close: string[] }> = {
  warm: { first: ['你好呀，第一次見到你。', '路過嗎？別急，坐一下也好。'], again: ['又見面了，吃過沒有？', '是你呀，今天氣色不錯。'], close: ['我就在想你今天會不會來。', '朋友，過來這邊站，這裡有光。'] },
  grumpy: { first: ['有事？', '看什麼。'], again: ['又是你。', '嗯，還活蹦亂跳。'], close: ['……站那邊擋光。算了，站著吧。', '你來了，這條街就比較吵。我沒說不好。'] },
  shy: { first: ['啊……你、你好。', '你在跟我說話嗎？'], again: ['你好……你還記得我啊。', '嗯，是我。'], close: ['你來了！……抱歉，太大聲了。', '我有留一句話想跟你說，可是忘了。'] },
  chatty: { first: ['生面孔！從哪來？住哪裡？吃了沒？', '等等等等，你是登環者吧！'], again: ['我跟你說我跟你說！', '剛好，我正缺一個聽眾。'], close: ['你終於來了，我憋了一整天！', '快，趁沒別人，我跟你講一件事。'] },
  dreamy: { first: ['你走過來的時候，影子先到。', '嗯？我剛剛在想別的事。'], again: ['我好像夢過這一段。', '你今天的腳步聲比較輕。'], close: ['我猜到是你。風的味道不一樣。', '你有沒有覺得，今天的天空比較低？'] },
};
const THANKS: Record<string, string[]> = { warm: ['給我的？你也太客氣了。下次換我。', '我會好好留著。'], grumpy: ['……放著吧。', '幹嘛。我可沒有要謝你。……謝了。'], shy: ['這、這個，真的可以嗎？', '謝謝……我會記得的。'], chatty: ['天啊你怎麼知道我想要這個！我要跟整條街說！', '你這個人，我認了！'], dreamy: ['好像很久以前，也有人給過我一樣的東西。', '謝謝。它聞起來像早晨。'] };

/** 在城外遇到時會說的話。camp 是營火邊，road 是路上。 */
export const ABROAD: Record<'camp' | 'road', string[][]> = {
  camp: [
    ['火別讓它滅。滅了以後，第一個來的通常是好奇，第二個才是冷。'], ['坐啊，木頭又不收錢。', '那段有點歪的是我的位置。'], ['我數過，從這裡看得到七堆火。', '哪天晚上變成六堆，我們就會走過去看看。'],
    ['等一下地底會亮。亮到你腳邊的時候，豎起耳朵。', '會回應的東西，平常都躲著。'], ['有人睡在馱山獸背上，醒來已經在另一頭了。', '他說那是他這輩子最貴的一段路，因為靴子還留在這裡。'], ['以前這裡坐得下十個人。', '現在也坐得下。'],
  ],
  road: [
    ['馱山獸來的時候不用躲，牠會等你。', '你要上去的話，從尾巴走。牠不介意。'], ['那群風鬃只要抬頭，就是聽見你了。', '蹲低一點走，牠們會讓你看很久。'], ['看到縮成一團的圓東西別踢。', '……我知道很想踢。'],
    ['我走這條路二十年，沒有一次一模一樣。', '路上那塊石頭，昨天在左邊。'], ['天快凝了就往火光走，總有人在那裡。'], ['你有葉翼吧？高的地方我就不陪你去了，上面有什麼回來跟我說。'],
  ],
};
const pick = <T,>(a: readonly T[], n: number): T => a[((n % a.length) + a.length) % a.length]!;
export const hail = (p: Person, s: Scene, n: number): string => { const t = TRAIT[p.trait]!; return pick(s.bond >= 4 ? t.close : s.times > 0 ? t.again : t.first, n); };
export const thanks = (p: Person, n: number): string => pick(THANKS[p.trait]!, n);

/** 組出這一次要說的話。n 為這位居民被搭話的次數，相同條件下內容不會連續重複。 */
export function converse(p: Person, s: Scene, seed: number): Line {
  const n = s.times + seed, out: string[] = [], mood = { warm: 1, grumpy: 6, shy: 7, chatty: 2, dreamy: 0 }[p.trait] ?? 0;
  if (s.badge && p.job === 'elder' && s.times < 2) return { mood: 3, text: ['那塊圓牌，你從哪裡拿到的？', '三十六個人，三十六塊。我只見過一塊，是在一個女孩的圍裙口袋裡。', '她現在應該在開酒館吧。'] };
  if (s.times === 0) out.push(hail(p, s, seed), p.job === 'child' ? `我叫${p.name}！` : `我叫${p.name}，${JOB_NAMES[p.job]}。${p.work === p.district || p.job === 'child' ? '' : `平常在${p.work}。`}`);
  const topics: string[][] = [];
  const weather = s.rain > 0.4 ? RAIN : s.fog > 0.5 ? FOG : s.wind > 0.7 ? WIND : null;
  if (weather) topics.push([pick(weather, n)]);
  topics.push(pick(JOB[p.job]!, n));
  topics.push([pick(TIME.find(([f]) => f(s.hour))![1], n)]);
  if (s.bond >= 1 || p.trait === 'chatty') topics.push(pick(ABOUT, n + seed)(s.name(p.friend), s.kind(p.friend), s.shop()));
  if (p.kin.length && s.times > 0) topics.push(pick(FAMILY, n)(s.name(pick(p.kin, n))));
  topics.push(pick(JOB[p.job]!, n + 1), pick(JOB[p.job]!, n + 2));
  if (s.out) { topics.length = 0; topics.push(...Array.from({ length: 6 }, (_, k) => ABROAD[s.out!][(k + seed) % 6]!)); }
  out.push(...pick(topics, s.times));
  return { mood, text: out.slice(0, 4) };
}

// ---- 商品 ----
export interface Good { id: string; name: string; price: number; shop: string; note: string; eat?: boolean; /** 只在野外撿得到，不在店裡賣；shop 是收購的店。 */ found?: boolean }
export const GOODS: Good[] = [
  { id: 'mane', name: '狼鬃毛', price: 3, shop: 'tailor', note: '很硬，風吹過會輕輕響。', found: true }, { id: 'fang', name: '老狼牙', price: 14, shop: 'smithy', note: '缺了一角。牠咬過比你更硬的東西。', found: true }, { id: 'dew', name: '凝露', price: 4, shop: 'herbs', note: '樹脂雲走過的地方才有，隔天就乾了。', found: true },
  { id: 'ration', name: '灰麥餅', price: 2, shop: 'bakery', note: '耐放，咬起來要用力。', eat: true }, { id: 'honeybun', name: '蜜心麵包', price: 4, shop: 'bakery', note: '中間有一小口樹脂蜜。', eat: true }, { id: 'rootpie', name: '根薯派', price: 5, shop: 'bakery', note: '熱的時候最好。', eat: true }, { id: 'burnt', name: '烤焦的邊邊', price: 1, shop: 'bakery', note: '孩子們搶著要。', eat: true },
  { id: 'whetstone', name: '磨刀石', price: 6, shop: 'smithy', note: '細面朝上，水要多。' }, { id: 'buckle', name: '銅扣環', price: 4, shop: 'smithy', note: '背帶鬆了就換這個。' }, { id: 'nails', name: '一把鐵釘', price: 2, shop: 'smithy', note: '三十六根，少一根不收錢。' }, { id: 'bellpin', name: '小鈴別針', price: 7, shop: 'smithy', note: '走路時會輕輕響。' },
  { id: 'mosstea', name: '苔茶', price: 3, shop: 'herbs', note: '第一口苦，第二口就懂了。', eat: true }, { id: 'salve', name: '松脂膏', price: 5, shop: 'herbs', note: '擦在握劍的手上。' }, { id: 'driedbell', name: '乾燥鐘花', price: 4, shop: 'herbs', note: '放在枕邊會睡得沉。' }, { id: 'bitter', name: '七苦糖', price: 2, shop: 'herbs', note: '名字沒有騙人。', eat: true },
  { id: 'ribbon', name: '青綠緞帶', price: 3, shop: 'tailor', note: '可以綁頭髮，也可以綁劍柄。' }, { id: 'gloves', name: '羊毛手套', price: 8, shop: 'tailor', note: '霜鈴鎮的織法。' }, { id: 'patch', name: '補丁布', price: 1, shop: 'tailor', note: '剪成葉子的形狀。' }, { id: 'kerchief', name: '橘紅領巾', price: 5, shop: 'tailor', note: '遠遠就看得到你。' },
  { id: 'map', name: '手抄地圖', price: 6, shop: 'books', note: '東邊畫錯了，老闆知道。' }, { id: 'songs', name: '舊歌本', price: 5, shop: 'books', note: '最後一首沒有歌詞。' }, { id: 'pressed', name: '押花書籤', price: 2, shop: 'books', note: '夾著一朵琥珀菇。' }, { id: 'riddle', name: '謎語集', price: 4, shop: 'books', note: '答案印在另一本書裡。' },
];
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
