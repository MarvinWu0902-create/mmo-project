/** 敲門。有沒有人在、什麼時候、跟你熟不熟，門後面的反應都不一樣。 */
type Trait = 'warm' | 'grumpy' | 'shy' | 'chatty' | 'dreamy';
export const VACANT = ['沒有人應。門縫裡有灰，這間大概很久沒人住了。', '你敲了敲，裡面傳來空空的回音。', '信箱塞滿了。沒有人住。', '門板是涼的，裡面什麼聲音也沒有。'];
export const OUT = ['沒有人應。大概出門了。', '敲了一會兒。爐火的味道還在，人不在。', '隔壁的窗戶推開：「他們白天都不在家啦。」', '門口的鞋子少了一雙。晚一點再來吧。', '裡面有貓叫了一聲，沒有人來開門。'];
export const ASLEEP = '窗簾動了一下，又靜下來。再敲一次，也許會有人醒。';
const HOUR: Record<'early' | 'day' | 'dusk' | 'late', Record<Trait, string[]>> = {
  early: { warm: ['早呀，這麼早。我還沒梳頭呢。', '早。要不要喝口熱水？'], grumpy: ['一大早的，什麼事？', '才剛起來。快說。'], shy: ['早、早安。有什麼事嗎？', '那個……早。'], chatty: ['早！你是今天第一個敲門的！', '哇，這麼早，出事了嗎？'], dreamy: ['早。我剛剛還在夢裡開另一扇門。', '早啊。光進來了。'] },
  day: { warm: ['來了來了。哎，是你，有事嗎？', '你好，找誰呀？'], grumpy: ['什麼事？我不買東西。', '敲那麼大聲，我又沒聾。'], shy: ['請問，你找哪位？', '你好……我們家有欠什麼嗎？'], chatty: ['來了！我正無聊！', '誰呀？喔，稀客！'], dreamy: ['門響了，原來是你。', '你敲的是四下，還是三下？'] },
  dusk: { warm: ['剛好要開飯，你吃了沒？', '天涼了，怎麼站在外面？'], grumpy: ['吃飯時間敲什麼門。', '我湯還在火上，說快一點。'], shy: ['我們在吃飯……怎麼了嗎？', '你好。今天煮得不多。'], chatty: ['你是聞著味道來的吧！', '進來的話要洗碗喔，開玩笑的！'], dreamy: ['你跟燈一起到的。', '我剛剛才把燈點好，你就來了。'] },
  late: { warm: ['這麼晚了，是不是出了什麼事？', '小聲一點，孩子睡了。怎麼了？'], grumpy: ['你知道現在什麼時候嗎！', '明天再來！'], shy: ['誰、誰啊？我不敢開門……', '有事明天說，好不好？'], chatty: ['我睡到一半！什麼事什麼事？', '你最好有大消息，不然我會罵人！'], dreamy: ['你是夢裡那個人嗎？他也在敲門。', '外面還是晚上嗎？'] },
};
const AGAIN: Record<Trait, string[]> = { warm: ['又是你。剛剛忘了說什麼嗎？', '怎麼了？門沒壞，不用一直敲。'], grumpy: ['敲第幾次了？', '再敲我就把門板拆下來送你。'], shy: ['那個，你剛剛不是來過了嗎？', '還、還有事嗎？'], chatty: ['又是你！今天第二回！', '你是不是很喜歡我家的門？'], dreamy: ['同一個聲音又來了。', '我還以為是剛剛的回音。'] };
const ENOUGH: Record<Trait, string> = { warm: '今天就到這裡吧，我也要休息了。', grumpy: '不開了。', shy: '我不開門了，對不起。', chatty: '好了好了，今天說夠了，明天！', dreamy: '門說它睡了。' };
const INVITE: Record<Trait, string[][]> = {
  warm: [['進來坐，門口風大。', '湯還有一碗。拿去，慢慢喝。'], ['站著做什麼，進門口來。', '這個你帶著，路上吃。']], grumpy: [['要進來就進來，別擋著光。', '喝完把杯子放下就好。']], shy: [['你、你要不要進來坐一下？', '家裡有點亂。這杯是熱的。']], chatty: [['進來進來！鞋子不用脫！', '我跟你說，今天早上隔壁發生一件事……你先喝水。']], dreamy: [['進來吧，屋裡的光剛好。', '你坐的這個位子，下午會有一隻貓的影子。']],
};
/** 應門之後說的小事。 */
export const AT_DOOR: string[][] = [['我們家在整理東西，地上很亂，不請你進來了。'], ['你是來收桶子的嗎？不是啊。那沒事。'], ['隔壁不在，他們去河邊了。你要留話嗎？'], ['剛好，你幫我看看，這個門是不是有點歪？'], ['要找人的話去問守衛，他們記得比較清楚。'], ['家裡有人在睡，我出來跟你說。'], ['門口這盆花昨天還好好的。你有看到誰動它嗎？'], ['你也是來問房間的？我們沒有要租。'], ['等我一下，鍋子……好了，你說。'], ['我還以為是送貨的。']];
export const THROUGH: Record<Trait, string> = { warm: '門後有人說：「晚了，明天再聊好嗎？」', grumpy: '門後有人吼：「睡了！」', shy: '門後靜了一下，有人小聲說：「沒、沒有人在家。」', chatty: '門後有人說：「我在睡覺！是真的！」', dreamy: '門後有人迷迷糊糊地說：「等我醒了再敲。」' };
const pick = <T,>(a: readonly T[], n: number): T => a[Math.abs(Math.floor(n)) % a.length]!;
export const slotOf = (h: number): 'early' | 'day' | 'dusk' | 'late' => (h >= 5 && h < 8.5 ? 'early' : h >= 8.5 && h < 17 ? 'day' : h >= 17 && h < 20.5 ? 'dusk' : 'late');
/** 開門之後說的話。invite 表示請你進門口坐一下。 */
export function atDoor(trait: string, hour: number, times: number, seed: number, invite: boolean, child: boolean): string[] {
  const t = trait as Trait; if (child) return [pick(['我媽說不可以開門。', '大人不在！啊，這個不能說。', '你是誰？我數到三你要說喔。'], seed)];
  if (times >= 4) return [ENOUGH[t]]; if (times >= 2) return [pick(AGAIN[t], seed + times)]; if (invite) return [pick(HOUR[slotOf(hour)][t], seed), ...pick(INVITE[t], seed)];
  return [pick(HOUR[slotOf(hour)][t], seed), ...(slotOf(hour) === 'late' ? [] : pick(AT_DOOR, seed * 3 + 1))];
}
export const DOOR_NOTES = { soup: '你在門口喝了一碗熱的，肚子暖起來了。', bread: '你收下了一塊灰麥餅。' };
export const DOOR_LINES: string[] = [...VACANT, ...OUT, ASLEEP, ...Object.values(HOUR).flatMap((h) => Object.values(h).flat()), ...Object.values(AGAIN).flat(), ...Object.values(ENOUGH), ...Object.values(INVITE).flat(2), ...AT_DOOR.flat(), ...Object.values(THROUGH), ...Object.values(DOOR_NOTES)];
