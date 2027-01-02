/** 你做了什麼，別人怎麼反應。依個性分三層：第一次、第二次、太過分。 */
type Trait = 'warm' | 'grumpy' | 'shy' | 'chatty' | 'dreamy';
type Steps = [string[], string[], string[]];
const BUMP: Record<Trait, Steps> = {
  warm: [['哎喲！沒事沒事，你呢？', '小心，地上滑。', '唉唷，撞這麼大力。'], ['又是你。走慢一點好不好？', '這次有點痛喔。'], ['我真的要生氣了。', '你是故意的吧。我不跟你說話了。']],
  grumpy: [['看路！', '眼睛長哪裡？', '喂！'], ['你再撞一次試試看。', '又來？你是怎樣？'], ['滾遠一點。', '守衛！這裡有人找麻煩！']],
  shy: [['對、對不起！', '啊！', '好痛……沒關係。'], ['那個，可以請你小心一點嗎？', '你、你又撞到我了。'], ['拜託你不要這樣。', '我要回家了。']],
  chatty: [['哇！你撞到我了你知道嗎！', '等等，我的帽子呢？', '你趕著去哪？也帶我去！'], ['第二次了！我有在數！', '大家看，就是這個人！'], ['好，這件事我會講給整條街聽。', '你完了，我記性很好。']],
  dreamy: [['咦？地震嗎？', '喔。你是真的人。', '我還以為是風。'], ['風又來了。這次風有穿鞋子。', '你是不是看不到我？'], ['請你去撞別的東西。牆不會痛。', '我不喜歡這樣。']],
};
const TAIL: Record<Trait, Steps> = {
  warm: [['你也走這邊嗎？', '怎麼了？是不是迷路了？'], ['你一直跟著我，有什麼事就說吧。'], ['你這樣跟著，我有點怕。別跟了。']], grumpy: [['跟什麼跟。', '你走前面。'], ['再跟我就叫守衛。'], ['守衛！這個人從剛剛跟到現在！']],
  shy: [['你、你有事嗎？', '那個，你先走。'], ['你還在……你是不是認錯人了？'], ['我要去人多的地方了。不要過來。']], chatty: [['你跟我同路啊？那一起走！', '你是不是想找人聊天？'], ['跟這麼久都不說話，你很怪耶。'], ['喂！這個人跟了我三條街！']], dreamy: [['我有兩個影子了。', '你也在跟那隻蝴蝶嗎？'], ['影子通常不會踩到我的腳跟。'], ['你走吧。我想一個人。']],
};
const CLOSE: Record<Trait, Steps> = {
  warm: [['怎麼啦？我臉上有東西嗎？'], ['你要說什麼就說，不用客氣。'], ['好了，讓我過一下。']], grumpy: [['站遠一點。'], ['你擋到我呼吸了。'], ['走開。不說第三次。']], shy: [['你、你靠太近了。'], ['我可以往後一點嗎？'], ['不要一直看我。']], chatty: [['你好？喂？怎麼不講話？'], ['比誰先眨眼嗎？我輸了，你贏了。'], ['好啦，我先走囉，你慢慢站。']], dreamy: [['你眼睛裡有兩盞燈。'], ['我們是不是在比誰比較像石頭？'], ['你贏了。讓一讓。']],
};
const TABLE: Record<Trait, Steps> = {
  warm: [['那是桌子喔。下來，下來。'], ['會摔的，快下來，我扶你。'], ['今天先請你出去走走。明天再來。']], grumpy: [['下來！'], ['那張桌子比你貴。下來！'], ['出去。今天不做你生意。']], shy: [['那個……桌子不能站。'], ['拜託你下來，有人要用。'], ['你、你今天不要買東西了。']], chatty: [['你在上面幹嘛？看得到什麼？'], ['下來啦，鞋印等一下是我要擦！'], ['好，你被列入不歡迎的人。第一名。']], dreamy: [['你長高了。喔，是桌子。'], ['桌子說它累了。'], ['請回吧。桌子要休息。']],
};
const EAT: Record<Trait, Steps> = {
  warm: [['試吃的，拿一塊沒關係。', '好吃嗎？剛出爐的。'], ['餓啦？第二塊要算錢喔，兩枚。'], ['你再吃，我今天就沒得賣了。']], grumpy: [['一塊。只有一塊。'], ['要吃就付錢。兩枚。'], ['手拿開。出去。']], shy: [['那個可以試吃……一塊。'], ['第二塊、要兩枚。'], ['你吃太多了。']], chatty: [['怎麼樣怎麼樣，是不是很酥！'], ['你識貨！再來要收兩枚喔。'], ['你是來吃早餐的是不是！']], dreamy: [['你吃到的是昨天的雨。'], ['麵包少了一塊，又少了一塊。兩枚。'], ['再少下去，架子會寂寞。']],
};
const INTRUDE: Record<Trait, Steps> = {
  warm: [['誰啊？是誰在那裡？'], ['你走錯門了吧？這裡有人睡覺。'], ['有話白天再說，你先出去，好嗎？']], grumpy: [['誰！'], ['你半夜跑進我家幹什麼？'], ['出去！現在！']], shy: [['有、有人嗎？'], ['你是誰……我、我有掃把喔。'], ['拜託你出去。']], chatty: [['誰在樓下？貓嗎？貓不會開門啊！'], ['是你！我心跳都停了！'], ['出去出去，明天我再好好罵你。']], dreamy: [['我還在做夢嗎？'], ['你是夢裡的人，還是門沒關好？'], ['不管你是哪一種，都請你回去。']],
};
const SWORD: Record<Trait, Steps> = { warm: [['把那個收好，會嚇到孩子。'], ['有話好說，先收起來。'], ['我去叫守衛了。']], grumpy: [['收起來。'], ['城裡有什麼好砍的？'], ['守衛！']], shy: [['啊！'], ['我、我先走了。'], ['救命……']], chatty: [['哇！真的劍！不要對著我！'], ['你又來了，上次還不夠嗎！'], ['來人啊！就是他！']], dreamy: [['那條琥珀線很漂亮。收起來好嗎？'], ['它不喜歡這裡。太多人了。'], ['會有人哭的。收起來。']] };
const RAIN: Record<Trait, string[]> = { warm: ['你沒有傘嗎？一起跑吧。', '淋濕了，回去記得換衣服。'], grumpy: ['跟著我也不會比較乾。', '嘖，鞋子全濕了。'], shy: ['雨好大……', '你也沒帶傘啊。'], chatty: ['我早上還說今天不會下！', '跑跑跑！前面有屋簷！'], dreamy: ['雨滴落在你頭上，比落在我頭上響。', '反正都濕了，慢慢走吧。'] };
const SHARE: Record<Trait, string[]> = { warm: ['過來一點，傘夠大。', '肩膀進來，會濕。'], grumpy: ['要躲就躲好，不要滴到我。', '靠過來啦，看了就煩。'], shy: ['傘、分你一半。', '你可以站過來。'], chatty: ['來來來，傘下剛好聊天！', '你運氣好，我這把特別大！'], dreamy: ['這把傘下面，雨聲比較好聽。', '你也進來聽。'] };
/** 隔天再見面，先提這件事。 */
const LATER: Record<string, Record<Trait, string>> = {
  bump: { warm: '你昨天撞到我那裡，還有點瘀青呢。', grumpy: '撞我的那個。離我遠一點。', shy: '你今天……不會跑吧？', chatty: '大家注意，撞人的來了！開玩笑的。', dreamy: '昨天的風今天又來了。' }, tail: { warm: '昨天是你跟在我後面吧？下次叫我就好。', grumpy: '今天不准跟。', shy: '昨天那個……是你嗎？', chatty: '你昨天跟了我那麼久，到底想說什麼？', dreamy: '我的第二個影子回來了。' }, close: { warm: '今天有話要說了嗎？', grumpy: '站在那裡就好，不要再靠過來。', shy: '你、你今天站遠一點好不好。', chatty: '昨天瞪眼睛是你贏，今天再比！', dreamy: '石頭今天會說話了。' },
  table: { warm: '今天用椅子坐，好嗎？', grumpy: '腳放地上。', shy: '桌子我擦過了……', chatty: '你的鞋印我擦了三次！', dreamy: '桌子還記得你。' }, eat: { warm: '今天吃飽才來的吧？', grumpy: '手放口袋裡。', shy: '今天試吃的收起來了。', chatty: '昨天少的那幾塊，我都算在你頭上喔！', dreamy: '麵包看到你就變少。' }, intrude: { warm: '昨晚你跑進來，我整晚沒睡好。下次敲門。', grumpy: '半夜闖進來的那個。我換了門閂。', shy: '你昨天晚上……為什麼在我家？', chatty: '我跟整條街說了昨晚的事，你出名了！', dreamy: '我夢到你。後來發現不是夢。' },
};
const WARD: Steps = [['城裡不拔劍，收好。', '怎麼回事？', '那位登環者，慢慢來。'], ['我剛剛說過了。', '第二次了。我有在看。', '別讓我走過去。'], ['再一次，劍就放我這裡。', '你今天先回餘燈待著。', '好了，到此為止。你，離開這條街。']];
const KID: Record<string, Steps> = { bump: [['哎唷！', '你撞到我了！'], ['我要跟我媽說！'], ['嗚……我媽！']], tail: [['你要跟我們玩嗎？', '你是鬼嗎？換你當鬼！'], ['你追不到我！'], ['大人好奇怪，我要回家了。']], sword: [['是真的劍！'], ['再拔一次再拔一次！'], ['守衛在看你喔。']], close: [['幹嘛？'], ['你在玩一二三木頭人嗎？'], ['你動了！你輸了！']] };
const HELING: Record<string, Steps> = { seat: [['……', '那個位子，換一張坐好嗎？'], ['我說過了，那個位子有人。'], ['起來。拜託。']], table: [['桌子是吃飯的。下來。'], ['再站上去，湯錢加倍。'], ['門在那邊。']] };
const pick = <T,>(a: readonly T[], n: number): T => a[Math.abs(Math.floor(n)) % a.length]!;
const BY: Record<string, Record<Trait, Steps>> = { bump: BUMP, tail: TAIL, close: CLOSE, table: TABLE, eat: EAT, intrude: INTRUDE, sword: SWORD };
/** 這個人此刻會說的話；沒有合適的就不說。 */
export function react(who: { id: string; job: string; trait: string }, kind: string, level: 1 | 2 | 3, seed: number): string {
  const t = who.trait as Trait, i = level - 1;
  if (who.id === 'heling' && HELING[kind]) return pick(HELING[kind][i]!, seed);
  if (kind === 'ward') return pick(WARD[i]!, seed);
  if (kind === 'rain' || kind === 'share') return pick((kind === 'rain' ? RAIN : SHARE)[t], seed);
  if (who.job === 'child' && KID[kind]) return pick(KID[kind][i]!, seed);
  return pick(BY[kind]?.[t][i] ?? [''], seed);
}
export const remind = (trait: string, kind: string): string => LATER[kind]?.[trait as Trait] ?? '';
/** 惹過頭之後，老闆不做你的生意。 */
export const REFUSE: Record<Trait, string> = { warm: '今天先不賣你，好嗎？我們都冷靜一下。', grumpy: '不賣。明天再說。', shy: '今、今天不方便賣你。', chatty: '你今天在我的黑名單上！明天就擦掉了。', dreamy: '今天這些東西都不想跟你走。' };
/** 摸黑進門，被從樓上聽見。 */
export const UPSTAIRS = '樓上有人問：';
export const MANNER_NOTES = { shared: '你們共用了一把傘，走了一小段路。', paid: '你付了兩枚銅葉。', ousted: '你被請了出來，門在背後關上。' };
/** 全部的反應句，給測試檢查。 */
export const REACTIONS: string[] = [...Object.values(BY).flatMap((b) => Object.values(b).flat(2)), ...Object.values(RAIN).flat(), ...Object.values(SHARE).flat(), ...Object.values(LATER).flatMap((l) => Object.values(l)), ...WARD.flat(), ...Object.values(KID).flat(2), ...Object.values(HELING).flat(2), ...Object.values(REFUSE), ...Object.values(MANNER_NOTES)];
