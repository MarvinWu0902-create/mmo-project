import type { Quest } from '../kit.ts';

/** 委託・燈堂坡。編號以 `lamp.` 開頭。這一冊的氣味：規矩很多，每一條底下都壓著一件不好意思說的事。 */
export const quests: Quest[] = [
  { id: 'lamp.say-a-name', kind: 'quest', name: '唸一個名字', who: 'person:n51', from: '來點燈的人要唸一個名字。燈原本是點給回不來的人的，櫟枝心軟，說誰的都可以；管規矩的木雨不同意，每晚站在柱子後面聽。廣場上新醒的那批人不記得任何人，輪到自己就卡住。', links: ['quest:lamp.silent-round', 'place:town.chapel', 'quest:gate.warm-seat', 'rumor:city.borrowed-name', 'quest:lamp.same-slip'],
    ask: ['你手空著？來，幫我點一盞。', '規矩就一條，點的時候唸一個名字，要唸出聲。', '誰的都可以。慢慢想，後面沒有人催你。'], why: '他小時候怕黑，有人替他點過一盞，他到現在不知道那個人是誰。', turn: '櫟枝說誰的都可以，管規矩的人卻不這麼想：這裡的燈，是點給回不來的人的。', snag: 'rule', plight: 'lonely', drop: '沒關係，這盞我先擺著。它不會走。',
    beats: [
      { id: 'up', do: 'go', at: 'place:town.chapel', hint: '沿著燈堂坡道走到頂，進燈堂。', say: [{ mood: 1, text: ['左手擋風，右手拿火。燙到就說一聲，沒有人會笑。'] }], next: 'quiet' },
      { id: 'quiet', do: 'try', how: 'hush', at: 'place:town.chapel', hint: '堂裡有人在唸名字。先安靜站一會兒。', say: [{ who: 'me', text: ['前面的人唸得很輕。每唸一個，火苗就直一下。', '最後一排都跟你一樣，那天在廣場醒來的。大家低著頭，都在讓別人先。'] }, { who: 'person:n307', mood: 6, text: ['唸就唸，不要讓來讓去。蠟在燒。'] }], next: 'name' },
      { id: 'name', do: 'choose', at: 'place:town.chapel', hint: '輪到你了。唸木雨的話，他就站在你後面。要唸誰？', next: [
        { id: 'self', pick: '唸你自己的名字', to: null, say: [{ mood: 1, text: ['好聽。再大聲一點也可以。', '以後你出城，這盞我幫你看著。', '它亮著，就表示這裡有人知道你出去了。'] }], after: [{ k: 'bond', who: 'person:n51', n: 2 }] },
        { id: 'hesui', pick: '唸石碑上的「禾穗」', to: null, say: [{ mood: 3, text: ['餘燈的奶奶？她孫女從來不上來，說忙。', '四十六紋前他們進塔，門關上，就沒有人開得了。', '現在門自己開了。嗯，今天她有人唸了。'] }], after: [{ k: 'bond', who: 'person:heling', n: 2 }] },
        { id: 'alive', pick: '唸剛剛罵人的那一位：「木雨」', to: null, say: [{ who: 'person:n307', mood: 6, text: ['你唸誰？', '燈是點給回不來的人的。我人就站在這裡。', '好，很好。你的名字我記住了。'] }, { mood: 4, text: ['我是說過誰的都可以。', '他說，不包括他。'] }], after: [{ k: 'bond', who: 'person:n307', n: -3 }, { k: 'bond', who: 'person:n51', n: 1 }] } ] },
    ], after: [{ k: 'give', item: 'thing:candle', n: 1 }] },
  { id: 'lamp.hundredth-step', kind: 'quest', name: '第一百階', who: 'person:n265', from: '百階連燈堂的門檻算進去才是一百。豆鹽以前天天進去唸太太的名字，最近有幾天走到門口想不起來，不好意思進去，於是改口說只有九十九。', links: ['quest:plaza.waiting-for-mother', 'place:lane.hundred-steps', 'nook:city.last-step', 'quest:lamp.say-a-name'],
    ask: ['百階只有九十九階！我數過六次，六次喔！', '豆鹽爺爺以前說一百，現在也說九十九了。', '他是不是在哄我？你去數！數完來跟我講！'], why: '他跟豆鹽賭過一包栗子。贏得太容易，他覺得怪怪的。', turn: '最後一階在燈堂的門裡面，而老人家這陣子不敢進門。', snag: 'rule', plight: 'child', drop: '你不數，那就是九十九！我宣布的！',
    beats: [
      { id: 'climb', do: 'go', at: 'place:lane.hundred-steps', hint: '從百階底下往上走，一階一階數。', say: [{ who: 'me', text: ['九十七，九十八，九十九。', '再抬腳就踩空了。前面是平的。'] }], next: 'door' },
      { id: 'door', do: 'go', at: 'place:town.chapel', hint: '都走到這裡了，再往前，到燈堂門口看看。', say: [{ who: 'me', text: ['門檻比外面高一截，踩上去剛好一步。', '一百。'] }], next: 'old' },
      { id: 'old', do: 'talk', at: 'person:n454', hint: '豆鹽常在坡上曬腳。問問他怎麼改口了。', say: [{ who: 'person:n454', mood: 7, text: ['被你數出來啦。要進門才算，對，要進門。', '我天天進去唸她的名字，唸了九紋，唸得可順了。', '前幾天走到門口，張嘴，沒有了。空的。你說丟不丟臉？'] }], next: 'how' },
      { id: 'how', do: 'choose', at: 'person:n454', hint: '他看著燈堂的門，腳收在凳子底下。', next: [
        { id: 'in', pick: '扶他走完最後一階', to: null, say: [{ who: 'person:n454', mood: 3, text: ['等一下，等一下，別說話。腳踩到了。', '椿白。椿白！我就說嘛，她還在！', '原來是記在腳底，難怪我躺著想不起來！'] }], after: [{ k: 'bond', who: 'person:n454', n: 3 }] },
        { id: 'out', pick: '把她那盞燈端出來，放在第九十九階', to: null, say: [{ who: 'person:n454', mood: 1, text: ['燈也可以出門啊？那我坐這裡陪她，風還比較好。', '想起來了，我就說給她聽。想不起來，就聊別的。'] }, { mood: 6, text: ['那到底是幾階？我的栗子呢？'] }], after: [{ k: 'place', nook: 'nook:city.last-step', state: 'lamp' }, { k: 'bond', who: 'person:n265', n: 1 }] } ] },
    ], after: [{ k: 'give', item: 'thing:nuts', n: 2 }] },
  { id: 'lamp.same-slip', kind: 'quest', name: '用了九天的紙', who: 'person:n35', from: '松朮跟栗丘是隔壁鄰居，九紋前為了一堵矮牆吵架，再也沒有說話。燈堂的燈是點給回不來的人的，松朮就每晚替好端端的栗丘點一盞，存心咒他；他的說法是，栗丘講過這輩子不再踏進他家門，那不就是回不來了。', links: ['quest:lamp.ring-came-back', 'thing:keep.name-slip', 'person:n146', 'quest:lamp.hundredth-step'],
    ask: ['唸不出口的人，可以寫在紙上，壓在燈下。', '有一張紙，用了九天。摺的地方快斷了。', '可以幫我看看，是誰嗎？我想換一張新的給他。'], why: '他以為那是一個很傷心的人，不敢當面遞一張新的紙。', turn: '紙上那個名字的主人好好的，坐在隔壁剝豆子。點燈的人是在咒他。', snag: 'rule', plight: 'curious', drop: '嗯。那我放一疊新的在旁邊，當作忘了收。',
    beats: [
      { id: 'hide', do: 'guard', at: 'place:town.chapel', n: 12, when: { hour: [18, 23] }, hint: '入夜後在燈堂的柱子旁邊等。', say: [{ who: 'me', text: ['一個老人家走進來，先看左邊，再看右邊。', '他從袖子裡抽出一張紙，用力壓好，點燈，哼了一聲。'] }], next: 'read' },
      { id: 'read', do: 'look', at: 'place:town.chapel', hint: '他彎腰撿柺杖，紙露出一角。', say: [{ who: 'me', text: ['「栗丘。」', '你剛剛上坡，栗丘就坐在自家門口剝豆子，還罵你踩到豆莢。'] }], next: 'him' },
      { id: 'him', do: 'talk', at: 'person:n370', hint: '跟著那位老人家，他叫松朮。', say: [{ who: 'person:n370', mood: 6, text: ['人回不來了才有燈。你們自己的規矩，對不對？', '他九紋前說，這輩子不會再踏進我家門。那不就是回不來了。', '我天天點。點到他自己上來罵我為止。'] }], next: 'way' },
      { id: 'way', do: 'choose', at: 'place:lane.lamp-rise', hint: '坡道上，兩家只隔一堵矮牆。燈還在堂裡燒。', next: [
        { id: 'keeper', pick: '回燈堂，照規矩把那盞燈吹熄', to: null, say: [{ who: 'person:n370', mood: 6, text: ['你吹的？我點了九天，你一口氣就吹了。', '行。明天我換一張新的紙，字寫大一點。'] }, { mood: 0, text: ['我還以為他很傷心。', '沒有人能跟他說不准生氣。紙，我還是放著。'] }], after: [{ k: 'bond', who: 'person:n35', n: 2 }, { k: 'bond', who: 'person:n370', n: -3 }] },
        { id: 'door', pick: '把那張紙塞進栗丘的門縫', to: null, say: [{ who: 'person:n146', mood: 6, text: ['誰塞的？這麼醜的字，全坡只有一個人寫得出來！', '把我寫成「果丘」！咒人還寫錯字！', '叫他自己來改。門我先不閂。'] }], after: [{ k: 'bond', who: 'person:n146', n: 3 }, { k: 'bond', who: 'person:n370', n: -1 }] } ] },
    ], after: [{ k: 'pay', n: 7 }] },
  { id: 'lamp.silent-round', kind: 'quest', name: '九盞不說話', who: 'person:n211', from: '走燈不准說話這條規矩，是很久以前一個走燈的人自己加的。那晚他一路跟朋友聊天，走過一個在哭的孩子旁邊，沒有聽見。規矩傳下來，只剩「不准說話」，沒有人記得是為了聽。', links: ['quest:lamp.three-fake-secrets', 'gear:wear.chapel-white', 'place:lane.stone-steps', 'quest:lamp.rule-forty-two'],
    ask: ['今晚少一個走燈的。你，手穩不穩？', '九盞，照順序。路上不准說話，一個字都不行。', '說了，從第一盞重來。我重來過四次。'], why: '他每一紋都守這條規矩，從來沒有人告訴過他是為了什麼。', turn: '不准說話的規矩，是為了讓走燈的人聽見路上的哭聲。', snag: 'rule', plight: 'stubborn', drop: '那我一個人走。九盞而已。腳又不是紙做的。',
    beats: [
      { id: 'start', do: 'try', how: 'hush', at: 'place:town.chapel', when: { hour: [19, 24] }, hint: '入夜後到燈堂，接過火種，把嘴閉上。', say: [{ who: 'me', text: ['苔穗點點頭，把火種交給你。從這裡開始，一個字都不行。'] }], next: 'fourth' },
      { id: 'fourth', do: 'go', at: 'place:lane.stone-steps', when: { hour: [19, 3] }, hint: '沿石階巷往下，點到第四盞。', say: [{ who: 'me', text: ['第四盞亮了。轉角有人在吸鼻子，很小聲。', '平常你一定走過去了。'] }, { who: 'person:n192', mood: 5, text: ['你是燈堂的人嗎？我鞋子掉了一隻。', '我家，是哪一邊？'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'place:lane.stone-steps', hint: '石歌仰著頭等你。還有五盞。', next: [
        { id: 'speak', pick: '開口告訴他', to: 'walk' }, { id: 'point', pick: '不說話，指給他看', to: 'show' } ] },
      { id: 'walk', do: 'talk', at: 'person:n192', hint: '跟石歌說，是哪一邊。', say: [{ who: 'person:n192', mood: 1, text: ['有貓的那一家？喔，對，我家有貓。', '你講話了，會不會被罵？我幫你跟他們說，是我先講的。'] }], after: [{ k: 'bond', who: 'person:n192', n: 2 }], next: 'again' },
      { id: 'show', do: 'try', how: 'point', at: 'place:lane.stone-steps', hint: '舉起手，指給他看。', say: [{ who: 'person:n192', mood: 1, text: ['那邊？你陪我走到門口嗎？', '你也不會講話喔。沒關係，我平常也不太會。'] }], after: [{ k: 'bond', who: 'person:n192', n: 1 }, { k: 'bond', who: 'person:n51', n: 2 }], next: 'end' },
      { id: 'again', do: 'go', at: 'place:town.chapel', hint: '規矩是規矩。回燈堂，從第一盞重來。', say: [{ mood: 6, text: ['你開口了。重來。', '等等。那孩子回到家沒有？回到了？', '……那第一盞，我替你點好了。你從第五盞走。'] }], after: [{ k: 'bond', who: 'person:n211', n: 2 }], next: null },
      { id: 'end', do: 'go', at: 'place:town.chapel', hint: '把剩下的五盞點完，回燈堂。', say: [{ mood: 0, text: ['九盞都亮。沒說話。比平常晚了一截。', '轉角那個在哭的，你聽見了。', '我走了八紋，從來沒有聽見過誰。規矩是這個意思啊。'] }], after: [{ k: 'talk', rumor: 'rumor:city.why-silent' }], next: null },
    ], after: [{ k: 'pay', n: 10 }] },
  { id: 'lamp.never-blown', kind: 'quest', name: '倒八分', who: 'person:n402', from: '燈禮的規矩：最後回家的人熄燈。三十紋前那晚弟弟先到家，榛舟最後進門，該由他吹。他累了，說明天再吹。弟弟隔天一早出城，沒有再回來。從此他覺得只要燈沒有吹，那一天就還沒有過完。', links: ['quest:lamp.north-lamps', 'thing:tool.door-lamp', 'thing:tool.lamp-oil', 'quest:lamp.same-slip'],
    ask: ['門口那盞燈，今晚的油不夠。', '我膝蓋不好，下不了坡。', '別跟燈堂的人拿。他們會問。'], why: '這三十紋，他沒有讓任何人看過自己倒油。', turn: '該吹熄這盞燈的人三十紋前就到家了。那個人是他自己。', snag: 'too-late', plight: 'grieving', drop: '嗯。還有一點。我把燈芯剪短。',
    beats: [
      { id: 'oil', do: 'give', at: 'person:n402', what: 'thing:tool.lamp-oil', hint: '餘燈和藥鋪有賣一夜份的燈油。買一份給榛舟。', say: [{ text: ['倒到八分就好。滿了，走路會晃。', '哪有人要提著它走。習慣而已。'] }], next: 'sit' },
      { id: 'sit', do: 'wait', at: 'place:lane.lamp-rise', n: 15, when: { hour: [20, 3] }, hint: '陪他在坡道邊坐到凝時，看有沒有人回來。', say: [{ mood: 7, text: ['規矩說，最後回家的人吹燈。', '那天晚上，弟弟先回來，我後回來。', '該吹的是我。我說，明天再吹。他隔天一早就出門了。'] }], next: 'lamp' },
      { id: 'lamp', do: 'choose', at: 'person:n402', hint: '燈芯跳了一下。他看著你。', next: [
        { id: 'blow', pick: '跟他一起，把燈吹熄', to: null, say: [{ mood: 5, text: ['呼。', '原來會這麼黑。', '你看，底下還有那麼多家。我以前都看不到他們的。'] }], after: [{ k: 'bond', who: 'person:n402', n: 3 }, { k: 'give', item: 'thing:tool.door-lamp', n: 1 }] },
        { id: 'fill', pick: '把油加到全滿', to: null, say: [{ mood: 3, text: ['滿了。會晃。', '晃就晃吧。這樣，坡底下也看得到。', '你下坡的時候回個頭，跟我說看不看得到。'] }], after: [{ k: 'bond', who: 'person:n402', n: 2 }, { k: 'give', item: 'thing:woolsock', n: 1 }] } ] },
    ], after: [{ k: 'bond', who: 'person:n35', n: 1 }] },
  { id: 'lamp.clean-jug', kind: 'quest', name: '沒有渣的壺', who: 'person:n99', from: '每一家的油燒完都留黑渣，餘燈的壺底卻乾乾淨淨。有人夜裡來添的那種油，城裡沒有人榨得出來，壺底的印子也不是任何一家的。', links: ['quest:anvil.borrowed-fire', 'legend:a.ninth-oil', 'thing:raw.lamp-dregs', 'quest:gate.read-aloud'],
    ask: ['油燒了就有渣。我刮了十一紋，沒有一家例外。', '上次去餘燈幫忙，壺底乾淨得像新的。', '你去刮一點回來。刮不到，就把壺底的樣子帶來。'], why: '他一輩子只懂渣。有一種油沒有渣，那他這十一紋算什麼。', turn: '那種油沒有人認得，連聞都沒有人聞過。', snag: 'missing', plight: 'stubborn', drop: '不去？行。那就當是我老花眼。我才不老。',
    beats: [
      { id: 'scrape', do: 'search', at: 'place:inn', what: 'thing:keep.jug-mark', hint: '去餘燈，趁早上看看那個油壺的壺底。', say: [{ who: 'me', text: ['指甲刮過壺底，什麼都沒有，滑得像碗。', '壺底濕濕的，在舊紙上印了一個缺口的圈，圈裡三點。'] }], next: 'nose' },
      { id: 'nose', do: 'talk', at: 'person:n2', hint: '苔與根的竹籃鼻子最靈。請他聞聞看。', say: [{ who: 'person:n2', mood: 6, text: ['沒有灰麥味。也沒有樹脂的甜。', '像雨還沒下來，那一下子的味道。', '我架上沒有。我想，城裡都沒有。'] }], next: 'who' },
      { id: 'who', do: 'choose', at: { near: 'place:lane.long', r: 60 }, hint: '印子在你手上。先拿去給誰？', next: [
        { id: 'keeper', pick: '拿去給霧燈', to: null, say: [{ mood: 6, text: ['這是誰家的？全城的壺底我都認得，沒有這個。', '十一紋。我刮了十一紋的黑東西，你拿一個乾淨的給我看。', '……再借我看一下。就一下。'] }], after: [{ k: 'bond', who: 'person:n99', n: 2 }, { k: 'talk', rumor: 'rumor:city.foreign-oil' }] },
        { id: 'owner', pick: '先回頭問禾鈴', to: null, say: [{ who: 'person:heling', mood: 7, text: ['你刮我的壺？下次刮完順便洗一下。', '有人半夜來添，我知道啊。我每天早上看它滿了，就安心開店。', '我沒有去看過。看了，說不定他就不來了。'] }], after: [{ k: 'bond', who: 'person:heling', n: 2 }] } ] },
    ], after: [{ k: 'pay', n: 9 }] },
  { id: 'lamp.open-window', kind: 'quest', name: '自己開的窗', who: 'person:n83', from: '每到凝，塔那邊會有一次很深的吸氣，氣流把城裡的熱往北拉。燈堂最高的窗如果關著，整堂的火會被吸得貼到牆上；窗閂年久鬆了，會自己滑開，反而救了燈。', links: ['quest:lamp.under-the-white', 'legend:a.knock-back', 'thing:tool.cart-wedge', 'nook:city.chapel-window'],
    ask: ['燈堂最高那扇窗，每天晚上會自己打開。', '我關了。我墊了木楔。隔天還是開的。', '你上去看的時候，可以順便說一聲，是風嗎？'], why: '輪到他值夜那天，他是唯一一個坐在窗子底下的人。', turn: '窗外沒有風。窗要是不開，整堂的燈會一起熄掉。', snag: 'height', plight: 'afraid', drop: '那，我值夜的時候，坐門邊就好。',
    beats: [
      { id: 'up', do: 'look', at: 'place:town.chapel', hint: '爬上燈堂的高窗，先看看窗閂。', say: [{ who: 'me', text: ['木楔掉在窗台內側，上面有一道很新的壓痕。', '窗閂磨得發亮。它已經這樣滑開很多很多次了。'] }], next: 'hold' },
      { id: 'hold', do: 'guard', at: 'place:town.chapel', n: 10, when: { hour: [21, 3] }, hint: '凝時用手按住那扇窗，看會怎樣。', say: [{ who: 'me', text: ['北邊傳來很長的一聲，像一個很大的東西在吸氣。', '窗在你手底下發抖。堂裡所有的火都倒向北邊，越來越細。', '剩下一線的時候，你放手了。窗一開，火全站了起來。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n83', hint: '銅枝在樓梯底下，手抓著欄杆。', next: [
        { id: 'bell', pick: '在窗邊掛個小鈴，告訴他響的時候護住火', to: null, say: [{ mood: 3, text: ['所以，不是有人要進來。是燈要喘氣。', '響的時候，我就去站中間那排。那排最小。', '謝謝你沒有說是風。我其實知道那不是風。'] }], after: [{ k: 'place', nook: 'nook:city.chapel-window', state: 'belled' }, { k: 'bond', who: 'person:n83', n: 2 }] },
        { id: 'unlatch', pick: '把窗閂整根拆掉，這扇窗以後都不關', to: null, say: [{ mood: 6, text: ['拆掉了？那它以後連關都不能關了。', '燈是不會熄了。可是值夜的人會冷。我就坐在底下。', '他們要是問誰拆的，我會說是你。'] }], after: [{ k: 'bond', who: 'person:n83', n: -2 }, { k: 'give', item: 'thing:tool.cart-wedge', n: 1 }, { k: 'talk', rumor: 'rumor:city.window-breath' }] } ] },
    ], after: [{ k: 'pay', n: 8 }] },
  { id: 'lamp.ring-came-back', kind: 'quest', name: '井裡的戒指', who: 'person:n86', need: [{ has: 'gear:charms.two-names' }], from: '二十紋前棉灰把刻著自己名字的戒指丟進街角的水井。水井底下通到根底的湖。隔壁的櫟燈常常一個人往地底跑，在湖邊撿到它，認得是誰的，就在旁邊刻上自己的名字，又放回原處，因為他不知道該怎麼開口。他窗台上那朵低光菇就是那次帶回來的。', links: ['person:n34', 'thing:raw.low-light', 'place:lake'],
    ask: ['你手上那個，可以轉過來一點嗎？', '沒事。我看錯了。', '……你說，在哪裡撿到的？'], why: '他認得那道磨平的刻痕，不認得旁邊那道新的。', turn: '丟進城裡水井的戒指，在地底的湖邊被人找到，多刻了一個名字。', snag: 'water', plight: 'in-love', drop: '嗯。老人家眼睛花。你走好。',
    beats: [
      { id: 'story', do: 'talk', at: 'person:n86', hint: '把戒指拿下來，讓棉灰看內側。', say: [{ mood: 3, text: ['磨平的這個是「灰」。是我。', '二十紋前，我把它丟進街角那口水井了。', '旁邊這個字，我沒有刻過。']}], next: 'well' },
      { id: 'well', do: 'look', at: 'place:town.well', hint: '你是在地底的湖邊撿到它的。去水井旁邊看看。', say: [{ who: 'me', text: ['丟一顆小石子下去。你數到三十，還是沒有水聲。', '再聽久一點，底下有風，帶著湖邊那種涼味。'] }], next: 'sill' },
      { id: 'sill', do: 'look', at: 'place:lane.lamp-rise', hint: '新刻的那個字是「燈」，最後一筆往上勾。坡上誰這樣寫字？', say: [{ who: 'me', text: ['棉灰隔壁的門牌，「燈」字最後一筆翹得老高。櫟燈家。', '窗台上擺著一朵低光菇。那種菇只長在地底的湖邊。'] }], next: 'who' },
      { id: 'who', do: 'choose', at: { near: 'place:lane.lamp-rise', r: 45 }, hint: '櫟燈在屋裡哼歌，棉灰在隔壁等你。', next: [
        { id: 'ask', pick: '拿著戒指去敲櫟燈的門', to: 'neighbor' }, { id: 'give', pick: '把戒指還給棉灰，說字是誰寫的自己看', to: 'hand' } ] },
      { id: 'neighbor', do: 'talk', at: 'person:n34', hint: '問櫟燈，那朵菇是哪裡來的。', say: [{ who: 'person:n34', mood: 4, text: ['風吹來的！菇嘛，都是風吹……', '好啦。我撿到的時候，想說刻一個字，放回去，就算講過了。', '誰曉得會有人再撿一次！你還他了沒有？先別還！'] }], after: [{ k: 'bond', who: 'person:n34', n: 3 }, { k: 'give', item: 'thing:raw.low-light', n: 1 }], next: null },
      { id: 'hand', do: 'give', at: 'person:n86', what: 'gear:charms.two-names', hint: '把戒指交給棉灰。', say: [{ mood: 7, text: ['這個勾，往上翹的。', '他寫門牌也這樣。每一紋都跟他說，太翹了。', '你先別走。幫我看一下，我頭髮有沒有亂。'] }], after: [{ k: 'bond', who: 'person:n86', n: 4 }, { k: 'give', item: 'thing:food.hesui-leaf', n: 1 }], next: null },
    ], after: [{ k: 'talk', rumor: 'rumor:city.well-hum' }] },
  { id: 'lamp.under-the-white', kind: 'quest', name: '刷不住的牆', who: 'person:n126', from: '大凝第九天，燈堂的油用完了，點燈的人在牆上寫下「此處無燈」，然後坐在台階上哭。燈堂後來對外都說從來沒有熄過。每紋刷一次白灰，每紋字都浮回來。', links: ['quest:lamp.clean-jug', 'legend:a.ninth-oil', 'thing:food.ninth-day', 'nook:city.lime-wall'],
    ask: ['燈堂後牆要刷白，一紋一次。', '刷不住。底下的東西會自己浮上來。', '帶兩份牆灰來，少說話，看到什麼別唸。'], why: '他爺爺刷，他爸爸刷，輪到他，他開始覺得自己在幫忙說謊。', turn: '白灰底下寫著，燈從不熄的燈堂，也熄過一次。', snag: 'lie', plight: 'guilty', drop: '隨便。它浮它的，我刷我的。',
    beats: [
      { id: 'lime', do: 'give', at: 'person:n126', what: 'thing:raw.wall-lime', n: 2, hint: '西牆巷的石匠常有剩的牆灰。帶兩份給茶澤。', say: [{ mood: 6, text: ['還濕，可以用。', '後牆，由左往右。刷到中間你會想停。別停。'] }], next: 'wall' },
      { id: 'wall', do: 'look', at: 'place:town.chapel', hint: '去燈堂後牆，刷到中間那一段。', say: [{ who: 'me', text: ['舊的白灰底下，透出一行黑字。', '「第九日。油盡。此處無燈。」', '「無」字底下糊了一塊，像是被水滴過。'] }, { who: 'me', need: [{ did: 'quest:anvil.borrowed-fire', pick: 'inn' }], text: ['禾鈴說過，那幾天連餘燈都出門借過火。'] }], next: 'old' },
      { id: 'old', do: 'talk', at: 'person:n34', hint: '坡上的櫟燈愛講古。問他大凝的事，別說你看到什麼。', say: [{ who: 'person:n34', mood: 1, text: ['燈堂的燈從來沒熄過！大家都這樣說，你也要這樣說！', '不過我太奶奶講，第九天晚上，上坡的路黑得像鍋底。', '她說底下只剩一盞，是賣湯的那家。別說是我講的！'] }], next: 'brush' },
      { id: 'brush', do: 'choose', at: 'place:town.chapel', hint: '茶澤站在你背後，刷子還在滴。', next: [
        { id: 'cover', pick: '刷過去，兩層', to: null, say: [{ mood: 7, text: ['好。平了。', '下一紋它還會浮。浮一次，我來一次。', '這樣也算有人記得。工錢多給你一點，你手比我穩。'] }], after: [{ k: 'pay', n: 6 }, { k: 'bond', who: 'person:n126', n: 1 }] },
        { id: 'leave', pick: '刷到那行字旁邊，停手', to: null, say: [{ mood: 3, text: ['你漏了一塊。', '灰用完了？嗯。灰用完了。我也沒看到。', '我爺爺的刷子，終於可以洗乾淨了。'] }], after: [{ k: 'place', nook: 'nook:city.lime-wall', state: 'line' }, { k: 'talk', rumor: 'rumor:city.ninth-dark' }, { k: 'bond', who: 'person:n126', n: 2 }] } ] },
    ], after: [{ k: 'pay', n: 10 }] },
  { id: 'lamp.three-fake-secrets', kind: 'quest', name: '三個假的', who: 'person:n163', from: '陶圓凶巴巴的，沒有人知道他半夜在燈堂練唱，燈堂圓頂的回音最好。茶影躲雨時聽見了，忍了半天，只告訴菱歌一個人。', links: ['quest:lamp.open-window', 'person:n131', 'quest:plaza.grow-back', 'rumor:city.night-singer'],
    ask: ['糟了糟了糟了。我把人家的祕密說出去了！', '我只跟菱歌說！她只跟整個廣場說！', '你幫我放三個假的，把真的蓋過去！快！'], why: '他怕的是陶圓從此不唱了，那他值夜就沒有東西聽。', turn: '祕密的主人聽到大家在傳，第一句問的是「有幾個人說好聽」。', snag: 'crowd', plight: 'guilty', drop: '那我自己去放！我說是我唱的！……會有人信嗎？',
    beats: [
      { id: 'plant', do: 'talk', at: 'person:n24', hint: '把第一個假的告訴菱歌：燈堂養了一條會數錢的魚。', say: [{ who: 'person:n24', mood: 3, text: ['會數錢？那牠幫不幫人算帳？我這裡有一疊！', '等一下。那「有人半夜在燈堂練唱」就沒什麼了嘛。', '不對，那個我還是比較想聽！'] }], next: 'spread' },
      { id: 'spread', do: 'listen', at: 'place:town.square', hint: '過一會兒，到廣場聽聽大家在傳什麼。', say: [{ who: 'me', text: ['「魚數到三千就睡著了。」「燈堂地磚底下有溫泉。」', '「那個唱歌的，昨天換了一首新的。」', '說到最後一個，大家的聲音都放輕了。'] }], next: 'owner' },
      { id: 'owner', do: 'talk', at: 'person:n131', hint: '祕密的主人是點燈的陶圓，全燈堂最凶的那個。', say: [{ who: 'person:n131', mood: 6, text: ['是我。怎樣？那裡回音好。', '誰說出去的？茶影？我就知道。', '……他們說好聽？幾個人說？'] }], next: 'fix' },
      { id: 'fix', do: 'choose', at: 'person:n163', hint: '茶影咬著袖子等消息。', next: [
        { id: 'sorry', pick: '叫他自己去道歉', to: null, say: [{ mood: 4, text: ['我去！我現在去！我跑著去！'] }, { mood: 2, text: ['我道歉到一半，他問我哪一首最好聽！', '我說第二首！他說，那首他也最喜歡！'] }], after: [{ k: 'bond', who: 'person:n163', n: 1 }, { k: 'bond', who: 'person:n131', n: 2 }] },
        { id: 'post', pick: '再放一個：「後天凝時，他還會唱」', to: null, say: [{ mood: 2, text: ['你比我還壞！', '這個不算祕密，這個算告示！我去貼！', '要不要寫自備凳子？要吧！要！'] }], after: [{ k: 'talk', rumor: 'rumor:city.night-singer' }, { k: 'bond', who: 'person:n163', n: 2 }] } ] },
    ], after: [{ k: 'pay', n: 7 }, { k: 'give', item: 'thing:bitter', n: 1 }] },
  { id: 'lamp.no-address', kind: 'quest', name: '送不到的信', who: 'person:n283', from: '信是岩下營地一個人寫給他在風喉口道別的哥哥的，哥哥那天只穿著一隻鞋就走了。風喉會把東西吸進去，過一陣子又從別的地方吐出來，從來不照順序。', links: ['legend:b.wind-keeps', 'nook:city.third-shoe', 'quest:anvil.left-glove'],
    ask: ['這封信退回四次。四次。', '收信人寫「上次站在這裡的」。這裡是哪裡？啊？', '你愛去哪就去哪，帶著它，讓它不要再回到我包裡。'], why: '他每晚把它放回包裡，因為丟掉一封信，他就不算送信的了。', turn: '風收下了信，還回來一隻左腳的鞋。', snag: 'distance', plight: 'stubborn', drop: '拿來。第五次。我就不信。',
    beats: [
      { id: 'letter', do: 'take', at: 'person:n283', what: 'thing:keep.no-address', hint: '跟椿鐘拿那封信。', say: [{ mood: 6, text: ['拿穩。角已經軟了，別再摺。', '唯一沒送過的地方，是風喉。信會被吸走。', '那不叫送，那叫丟。你自己看著辦。'] }], next: 'open' },
      { id: 'open', do: 'choose', hint: '信封沒有黏。要看嗎？', next: [
        { id: 'read', pick: '打開來看', to: 'throat', after: [{ k: 'talk', rumor: 'rumor:city.left-foot' }], say: [{ who: 'me', text: ['「你走得太急，鞋只穿了一隻。」', '「另一隻我放在門口。門沒有鎖。敲兩下我就知道是你。」'] }] },
        { id: 'sealed', pick: '不看，原樣帶去', to: 'throat', after: [{ k: 'bond', who: 'person:n283', n: 2 }], say: [{ who: 'me', text: ['你把信收進最裡面的口袋。', '它很輕，可是走路的時候一直感覺得到。'] }] } ] },
      { id: 'throat', do: 'go', at: 'place:throat', hint: '往東到高地的崖腳，找一道低低哼著的縫。那裡叫風喉。', say: [{ who: 'me', text: ['頭髮全往洞口飄。壁上的石管低低地響。', '地上很乾淨，乾淨得像有人每天掃。'] }], next: 'go' },
      { id: 'go', do: 'give', at: 'place:throat', what: 'thing:keep.no-address', hint: '把信舉起來，鬆手。', say: [{ who: 'me', text: ['信在半空轉了個身，像在認路，然後進去了。', '風停了一拍。接著，洞裡吐出一隻鞋，滾到你腳邊。', '左腳的。鞋帶還綁著。'] }], next: 'shoe' },
      { id: 'shoe', do: 'choose', at: 'person:n283', hint: '回城。椿鐘盯著你手上的鞋。', next: [
        { id: 'deliver', pick: '說鐵砧區有一戶，門口只有左腳的鞋', to: null, say: [{ mood: 3, text: ['三隻鞋那家？兩隻左腳那家？', '這隻鞋，有地址。鞋底寫了。', '拿來。有地址的東西，我今天就送到。'] }], after: [{ k: 'talk', rumor: 'rumor:city.fourth-shoe' }, { k: 'bond', who: 'person:n283', n: 1 }] },
        { id: 'return', pick: '說下次起風，要把鞋再寄回去', to: null, say: [{ mood: 6, text: ['你也瘋了。', '……寄的時候，鞋裡塞張字條。', '寫清楚一點。「這裡」是哪裡，要寫。'] }], after: [{ k: 'give', item: 'thing:tool.loose-paper', n: 3 }, { k: 'bond', who: 'person:n283', n: 2 }] } ] },
    ], after: [{ k: 'pay', n: 22 }] },
  { id: 'lamp.rule-forty-two', kind: 'quest', name: '第四十二條', who: 'person:n371', from: '燈堂有四十一條規矩，每一條都來自一件很小的意外：一塊沒修的磚，一枚被掃掉的戒指，一個沒聽見的孩子。豆朮剛來，開口問了為什麼，偏偏第十二條就是不准問為什麼。', links: ['person:n307', 'place:b389', 'nook:city.rule-board'],
    ask: ['我把「為什麼」說出口了。', '第十二條，不准問為什麼。木雨說要罰我。', '他說，我要是找得到兩條規矩的理由，就不罰。你可以，陪我找嗎？'], why: '他其實最想知道的是第十二條的理由，可是這個不能問。', turn: '規矩的理由都很小：一塊沒修的磚，一枚被當垃圾掃掉的戒指。', snag: 'rule', plight: 'afraid', drop: '好。那我先去掃地，掃到凝之前。',
    beats: [
      { id: 'book', do: 'search', at: 'place:b389', hint: '年輪書鋪收著燈堂最舊的規矩本。去翻翻看。', say: [{ who: 'person:n14', text: ['第一頁，「進門先左腳」。你看旁邊的小字。'] }, { who: 'me', text: ['「右邊那塊磚鬆了。等修。」'] }], next: 'ring' },
      { id: 'ring', do: 'talk', at: 'person:n290', hint: '「凝時不掃地」的理由，坡上的苔丘說他知道。', say: [{ who: 'person:n290', mood: 2, text: ['那是有個點燈的，晚上掃地，把人家的戒指掃掉了！', '全坡的人趴在地上找了三天！三天！', '從那以後，一到凝，掃把就要倒過來放。你沒注意？'] }], next: 'brick' },
      { id: 'brick', do: 'look', at: 'place:town.chapel', hint: '回燈堂，看看門口右邊那塊磚。', say: [{ who: 'me', text: ['踩下去，咔一聲。還是鬆的。', '一百多紋，每個人都記得先踏左腳，沒有人修過它。'] }], next: 'write' },
      { id: 'write', do: 'choose', at: 'person:n307', hint: '木雨聽完，翻到規矩本最後一頁，把筆遞給你。', next: [
        { id: 'brick-rule', pick: '寫：「磚修好那天，左腳那條作廢。」', to: null, say: [{ who: 'person:n307', mood: 6, text: ['那就要有人去修磚。', '豆朮。你。現在。', '……等等，我拿燈。你一個人看不到縫。'] }], after: [{ k: 'bond', who: 'person:n307', n: 3 }, { k: 'place', nook: 'nook:city.rule-board', state: 'brick' }] },
        { id: 'why-rule', pick: '寫：「可以問為什麼，一天一次。」', to: null, say: [{ who: 'person:n307', mood: 6, text: ['一天一次。行。'] }, { mood: 2, text: ['為什麼是一天一次？'] }, { who: 'person:n307', mood: 1, text: ['今天的用掉了。'] }], after: [{ k: 'bond', who: 'person:n371', n: 3 }, { k: 'title', id: 'title:orders.rule-maker' }, { k: 'place', nook: 'nook:city.rule-board', state: 'why' }] },
        { id: 'blank-rule', pick: '把筆還他，留一頁空白', to: null, say: [{ who: 'person:n307', mood: 3, text: ['不寫？給你寫你不寫？', '嗯。四十一條都有人急著寫。', '空一條也好。下一個人會有話要說。'] }], after: [{ k: 'bond', who: 'person:n307', n: 1 }, { k: 'bond', who: 'person:n371', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 8 }] },
  { id: 'lamp.north-lamps', kind: 'quest', name: '往北走的路燈', who: 'person:n435', from: '麥窗那一隊三個人，在北坡最黑的那一段走散，只有他摸到營地。從那以後他每晚從根門外搬一盞路燈，一路往北排過去。城門口亮得看得到螞蟻，那一段卻一盞都沒有。', links: ['place:camp6', 'person:n273', 'quest:lamp.never-blown'],
    ask: ['根門外的路燈，每晚少一盞。', '少的是最靠近城的，不是最遠的。', '燈好像想去北邊。你跟去看看它們睡在哪裡，好嗎？'], why: '他覺得少了燈的地方比較安靜，又覺得自己不該這樣想。', turn: '有個登環者把燈搬去最黑的那一段，給走在後面的人看。', snag: 'dark', plight: 'busy', board: 'place:town.rootgate', drop: '那我明天再去數。反正數字只會變小，很好數。',
    beats: [
      { id: 'base', do: 'search', at: 'place:town.rootgate', hint: '出根門，看看那些空了的燈座。', say: [{ who: 'me', text: ['空了五座。座底擦得乾乾淨淨，油漬都沒留。', '一道獨輪車的印子往北，很淺。一次只載一盞。'] }], next: 'dark' },
      { id: 'dark', do: 'go', at: { near: 'place:camp6', r: 45 }, when: { hour: [19, 5] }, hint: '入夜後沿著輪印往北坡營地走。', say: [{ who: 'me', text: ['兩旁黑得像走在袋子裡。然後前面亮了一盞。', '三十步，又一盞。最後一盞旁邊，草在動。'] }], next: 'pack' },
      { id: 'pack', do: 'fight', what: 'foe:wolf', n: 2, hint: '燈照不到的地方有兩隻狼。別讓牠們靠近那輛獨輪車。', next: 'him' },
      { id: 'him', do: 'talk', at: 'person:n273', hint: '推車的人從燈後面站起來，手裡還抱著第五盞。', say: [{ who: 'person:n273', mood: 6, text: ['搬燈的是我。要抓就抓，等我放好這盞。', '城門口亮得看得到螞蟻。這一段呢？', '我們三個人，就是在這一段散的。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n435', hint: '回燈堂。蘆鐘在數手指頭，數到五。', next: [
        { id: 'back', pick: '請麥窗明天把燈還回來', to: null, say: [{ text: ['那明天就齊了。齊了很好。', '可是我今晚會一直往北邊看。', '看到天慢慢流起來，才想到自己在看什麼。'] }], after: [{ k: 'bond', who: 'person:n435', n: 2 }, { k: 'bond', who: 'person:n273', n: -2 }, { k: 'pay', n: 5 }] },
        { id: 'more', pick: '勸他別追了，再做幾盞補上空座', to: null, say: [{ mood: 1, text: ['再做幾盞。對，燈又不是只有這麼多。', '我在座子上寫：「這一盞出門了，在北坡。」', '這樣它們就不算不見了。'] }], after: [{ k: 'place', nook: 'nook:wild.slope-lamps', state: 'more' }, { k: 'bond', who: 'person:n273', n: 3 }, { k: 'talk', rumor: 'rumor:wild.north-lamps' }] } ] },
    ], after: [{ k: 'pay', n: 20 }] },
];
