/** 收到禮物的反應：看送什麼、第幾次、同樣的東西送過幾次、個性，以及熟不熟。 */
type Trait = 'warm' | 'grumpy' | 'shy' | 'chatty' | 'dreamy';
export type Sort = 'food' | 'sweet' | 'burnt' | 'bitter' | 'tool' | 'wear' | 'care' | 'book' | 'wild' | 'green';
const SORT: Record<string, Sort> = { ration: 'food', honeybun: 'sweet', rootpie: 'food', burnt: 'burnt', whetstone: 'tool', buckle: 'tool', nails: 'tool', bellpin: 'wear', mosstea: 'care', salve: 'care', driedbell: 'care', bitter: 'bitter', ribbon: 'wear', gloves: 'wear', patch: 'wear', kerchief: 'wear', map: 'book', songs: 'book', pressed: 'book', riddle: 'book', mane: 'wild', fang: 'wild', dew: 'wild' };
export const sortOf = (good: string): Sort => SORT[good] ?? 'green';
/** 這一行的人特別喜歡、或自己多得是的東西。 */
const LOVE: Record<string, Sort[]> = { baker: ['green', 'care'], smith: ['care', 'food'], herbalist: ['wild', 'book'], tailor: ['wild', 'tool'], scholar: ['book'], guard: ['food', 'wear', 'care'], carrier: ['care', 'food'], fisher: ['food', 'wear'], lampkeeper: ['book', 'sweet'], gardener: ['tool', 'wear'], vendor: ['care', 'wear'], mason: ['tool', 'care'], child: ['sweet', 'burnt', 'wild'], climber: ['food', 'tool', 'book'], elder: ['care', 'wear', 'sweet'] };
const PLENTY: Record<string, Sort[]> = { baker: ['food', 'sweet', 'burnt'], smith: ['tool'], herbalist: ['care', 'bitter'], tailor: ['wear'], vendor: ['green'], child: ['bitter', 'book'] };
const THING: Record<Sort, string[]> = {
  food: ['還是熱的呢。', '我中午還沒吃，剛好。', '這個可以放兩天。', '拿回去大家分。'], sweet: ['是甜的！', '我等一下躲起來吃。', '蜜流到手上了。', '好久沒吃甜的了。'], burnt: ['這……是焦的？', '焦的比較香。有人這麼說。', '我拿去刮一刮。', '你是不是拿錯了？'], bitter: ['這個我知道，很苦。', '你有吃過才送的嗎？', '留著嚇人用。'], tool: ['家裡剛好缺這個。', '這個很實用。', '握起來剛剛好。', '門的那顆可以換了。'],
  wear: ['顏色很好看。', '我現在就戴上。', '摸起來軟軟的。', '過節的時候用。'], care: ['這陣子手一直裂，剛好。', '我睡前用。', '味道好聞。', '老毛病了，謝謝你記得。'], book: ['我晚上慢慢看。', '字有點小，沒關係。', '第一頁就好看。', '我看完再還你。喔，送我的啊。'], wild: ['你從城外帶回來的？', '這是真的嗎？哇。', '我把它放在窗台上。', '拿這個要跑很遠吧。'], green: ['晚上加菜。', '好新鮮。', '這個我會煮。', '切一半給隔壁。'],
};
const FIRST: Record<Trait, string[]> = { warm: ['給我的？你也太客氣了。', '哎呀，怎麼好意思。', '謝謝你。坐一下再走。'], grumpy: ['幹嘛送我東西。', '放著吧。', '你要幹嘛？……謝了。'], shy: ['這、這個，真的可以嗎？', '給我？', '謝、謝謝。'], chatty: ['天啊你怎麼知道我想要這個！', '給我的？給我的！', '我要跟整條街說！'], dreamy: ['好像很久以前，也有人給過我一樣的東西。', '它在你口袋裡待了多久？', '謝謝。它聞起來像早晨。'] };
const SECOND: Record<Trait, string[]> = { warm: ['又帶東西來？下次換我。', '你每次來手都不空。'], grumpy: ['又來了。我可沒東西還你。', '你錢很多是不是。'], shy: ['又、又給我？上次的我還留著。', '我還沒想好要回你什麼。'], chatty: ['第二次了！你是不是有事要拜託我？', '隔壁會嫉妒的！'], dreamy: ['第二次。東西也會來找人。', '你又把口袋裝滿了。'] };
const MANY: Record<Trait, string[]> = { warm: ['真的夠了，人來就好。', '我都不知道怎麼還你了。這樣吧，改天來吃飯。', '你再送，我要生氣囉。'], grumpy: ['家裡放不下了。', '你。坐下。東西放旁邊。', '行了，我知道你的意思了。'], shy: ['我今天有準備。這個……下次給你看。', '你對我真好。', '我有把它們排在架子上。'], chatty: ['大家都知道你是誰了，我說的！', '我收到手軟！', '你這個人，我認了！'], dreamy: ['你送的東西，晚上會自己靠在一起。', '我不缺什麼了。你呢？', '人來的時候，東西就不重要了。'] };
const SAME: Record<Trait, string[]> = { warm: ['又是這個，我還有好幾個呢。', '你是不是買太多了？'], grumpy: ['又是這個。', '你只會買這個嗎？'], shy: ['這個我有了……沒關係，我收下。', '一樣的……可以排一排。'], chatty: ['又一個！我可以開店了！', '你是不是忘記送過了？'], dreamy: ['一樣的東西，今天看起來不太一樣。', '它們可以作伴。'] };
const LOVED: Record<Trait, string> = { warm: '這個我找了好久，謝謝你。', grumpy: '……這個不錯。真的不錯。', shy: '我、我最喜歡這個。', chatty: '你怎麼知道！你是不是偷問別人！', dreamy: '我昨天才想到它，今天它就來了。' };
const OWN: Record<string, string> = { baker: '我自己就是做這個的。不過，別人做的我也想吃吃看。', smith: '這好像是我打的。轉了一圈又回來了。', herbalist: '這罐標籤是我寫的。', tailor: '這針腳我認得，是我們這一行的。', vendor: '你在隔壁攤買的吧？他賣你多少？', child: '這個不好玩。' };
const FRIEND: Record<Trait, string> = { warm: '以後有什麼事，來找我。', grumpy: '有人找你麻煩，報我的名字。', shy: '以後我看到你，會先跟你打招呼。我盡量。', chatty: '從今天起你是我這邊的人！', dreamy: '你走在街上的時候，我會認得你的腳步。' };
const LATER: Record<Trait, (g: string) => string> = { warm: (g) => `你送的${g}，我有在用喔。`, grumpy: (g) => `那個${g}還行。`, shy: (g) => `${g}……我收得好好的。`, chatty: (g) => `我把${g}拿給每個人看過了！`, dreamy: (g) => `我昨晚夢到那${g === '一把鐵釘' ? '把鐵釘' : `個${g}`}。` };
const pick = <T,>(a: readonly T[], n: number): T => a[Math.abs(Math.floor(n)) % a.length]!;
export interface Gift { good: string; nth: number; same: number; bond: number }
/** 收禮的反應，以及交情加多少。 */
export function thanks(p: { id: string; job: string; trait: string }, g: Gift): { text: string[]; bond: number } {
  const t = p.trait as Trait, s = sortOf(g.good), n = Number(p.id.slice(1)) * 7 + g.nth * 3 + g.same, loved = (LOVE[p.job] ?? []).includes(s), plenty = (PLENTY[p.job] ?? []).includes(s), text: string[] = [];
  if (g.same > 1) text.push(pick(SAME[t], g.same)); else text.push(pick(g.nth === 1 ? FIRST[t] : g.nth === 2 ? SECOND[t] : MANY[t], n));
  text.push(g.same > 2 ? pick(MANY[t], g.nth) : loved && g.same === 1 ? LOVED[t] : plenty ? OWN[p.job]! : pick(THING[s], n + g.nth));
  const bond = g.same > 2 ? 0 : loved ? 3 : plenty || g.same > 1 || s === 'burnt' || s === 'bitter' ? 1 : 2; if (g.bond < 4 && g.bond + bond >= 4) text.push(FRIEND[t]);
  return { text, bond };
}
export const gratitude = (trait: string, good: string): string => LATER[trait as Trait](good);
export const GIFT_LINES: string[] = [...Object.values(THING).flat(), ...[FIRST, SECOND, MANY, SAME].flatMap((q) => Object.values(q).flat()), ...Object.values(LOVED), ...Object.values(OWN), ...Object.values(FRIEND), ...Object.values(LATER).map((f) => f('灰麥餅'))];
