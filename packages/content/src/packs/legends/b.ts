import type { Legend } from '../kit.ts';

/**
 * 傳說・六條小的。編號以 `b.` 開頭。每條揭露之後把問題丟給下一條：
 * wind-keeps → well-hat → high-well →（大傳說）ninth-oil；half-step → drag-marks → tall-bell →（大傳說）cut-page。
 * 後台真相（角色一律不說破）：三口井、風喉、街角的水井通到同一片湖，底下一天吸一次、吐一次，吐在哪裡輪流換。地底的根每紋都把東西往廣場底下收，所以石頭會來、樹要讓、鐘會長。廣場每醒來一個人，鐘就多一指。
 */
export const legends: Legend[] = [
  { id: 'b.well-hat', kind: 'legend', name: '井口的帽子', who: 'person:n274', from: '高井、林井、草井通到根底同一片湖。湖一天吸一次、吐一次，吐氣的井輪流換，所以東西從哪一口上來，跟從哪一口下去沒有關係。椿枝年輕時跟人約好，把帽子丟進高井，帽子要是從林井上來，兩個人就一起搬去林子裡住。椿枝在林井等了九天，沒有等到，以為對方沒有丟。其實帽子是從草井上來的，只是沒有人去看。對方是誰，椿枝不肯說，這裡也不寫。布裡包的石頭來自榛安與葉尾那兩堆。', links: ['place:lake', 'quest:gate.hat-knot', 'rumor:wild.two-heaps', 'letter:wild.hook-list', 'tune:tunes.three-mouths'], why: '椿枝想知道那頂帽子到底有沒有人丟。想了四十紋，不敢自己去問。',
    says: [
      { by: 'person:zhudan', text: ['是風！風拿走，風送回來，講信用得很！', '井？井只是它放東西的架子啦。'], truth: 'no' },
      { by: 'person:n74', text: ['我、我量過三口井的深度。三個數字都不一樣。', '不一樣深，就不會是通的。'], truth: 'no', clash: 'same' },
      { by: 'person:n274', text: ['三口是同一口。它只是有三張嘴。', '高井吞下去的，林井會還。我算過的。'], truth: 'half', clash: 'same' },
      { by: 'person:n30', text: ['我在高井那邊修石頭。帽子，撈過。', '它是從底下往上浮的。井裡明明沒有水。'], truth: 'yes' },
    ], proof: 'thing:keep.wet-hat', turns: [0, 1, 2], opens: { ask: '東西會上來，是因為底下有人在吐氣。那口氣，是誰的？', ref: 'legend:b.high-well' },
    beats: [
      { id: 'hat', do: 'take', what: 'thing:keep.wet-hat', at: 'place:wellA', hint: '密林北邊那口沒有水的井，井欄上擱著一頂草帽。', say: [{ who: 'me', text: ['帽簷一圈白。你舔了一下手指，鹹的。', '帽帶的結，跟城裡人打的方向相反。'] }], next: 'bet' },
      { id: 'bet', do: 'talk', at: 'person:n274', when: { hour: [6, 21] }, hint: '舊根里的椿枝認得各種帽子。拿去問。', say: [{ mood: 7, text: ['高井丟，林井等。以前有人跟我這樣約過。', '我等了九天。上來過一隻鞋、一把湯匙，沒有帽子。', '你丟一樣你自己的。我想看別人等不等得到。'] }], next: 'drop' },
      { id: 'drop', do: 'give', what: 'thing:patch', n: 1, at: 'place:wellB', hint: '帶一塊補丁布上高地，打一個自己的結，丟進第二層那口井。', say: [{ who: 'me', text: ['布翻了兩圈就看不見了。沒有落地的聲音。', '你數到六十，井口吹上來一口氣，頭髮全豎起來。'] }], next: 'nothing' },
      { id: 'nothing', do: 'wait', at: 'place:wellA', n: 60, when: { hour: [5, 11] }, hint: '椿枝說林井會還。隔天初流，去那裡等。', say: [{ who: 'me', text: ['等到鞋子都濕了。井裡一點聲音也沒有。', '井欄上有一道坐出來的凹痕，很舊。有人等得比你久。'] }], next: 'third' },
      { id: 'third', do: 'look', at: 'place:wellC', hint: '三張嘴，你看過兩張。南邊草原盡頭還有一口。', say: [{ who: 'me', text: ['你的布在井欄上，乾的，對摺再對摺。結沒有解開，是剪開的。', '裡面包著一顆磨圓的石頭。你沒有放過石頭。'] }], next: 'keep' },
      { id: 'keep', do: 'choose', at: 'place:wellC', hint: '那顆石頭在你手心裡，溫的。', next: [
        { id: 'back', pick: '把石頭丟回井裡', to: 'tell', say: [{ who: 'me', text: ['這一次你聽見了。很遠的一聲，喀，落在別的石頭上。'] }], after: [{ k: 'talk', rumor: 'rumor:wild.two-heaps' }] },
        { id: 'pocket', pick: '把石頭收進口袋', to: 'tell', say: [{ who: 'me', text: ['走了一段路，口袋裡那一塊一直是暖的。', '井在你背後吐了一口氣，比剛才長。'] }], after: [{ k: 'give', item: 'thing:raw.ring-splinter', n: 1 }] },
      ] },
      { id: 'tell', do: 'talk', at: 'person:n274', when: { hour: [6, 21] }, hint: '椿枝坐在舊根里的門檻上，面前擺了兩杯茶。', say: [{ mood: 3, text: ['草井？'] }, { who: 'me', text: ['椿枝把這兩個字又念了一次。茶涼了。'] }, { mood: 0, text: ['那一紋，南邊的人說草井有頂帽子，問是誰的。', '我還笑他們。我說帽子在林井，我會自己去拿。'] }], next: null },
    ], after: [{ k: 'bond', who: 'person:n274', n: 2 }] },

  { id: 'b.half-step', kind: 'legend', name: '移了半步的樹', who: 'person:zhudan', from: '密林的樹每晚都挪半步。它們聽歌、烤火，可是一紋下來全部的半步加在一起，是往兩旁退開：從深林孤石到林門，讓出一條沒有樹的路。綁了布條的樹不動，因為布條綁得太緊，它記住了人，留下來等。竹擔的箱子是綁在樹上的，所以箱子旁邊那棵也沒走，是地上其他的印子全走了。', links: ['quest:forest.hammock', 'quest:anvil.tree-on-the-road', 'place:table', 'rumor:wild.warm-tree', 'tune:tunes.make-way'], why: '竹擔有一次把客人的箱子放在樹下過夜，早上找不到。那箱東西他賠了三紋，到現在不敢說是樹的關係。',
    says: [
      { by: 'person:zhudan', text: ['我放在樹的左邊，早上在右邊！我發誓！', '樹動了！不然就是我的左邊壞了！'], truth: 'half', clash: 'move' },
      { by: 'person:n79', text: ['樹、樹不會走。走的是影子。', '你早上看跟晚上看，影子換邊，就以為樹換邊。'], truth: 'no', clash: 'move' },
      { by: 'person:n113', text: ['會走啊！我唱歌它們就來！', '所以密林是看誰唱得好聽，就往誰那邊長！'], truth: 'half' },
      { by: 'person:n32', text: ['它們在玩不准動。', '你轉頭，它走。你看它，它就裝沒有。'], truth: 'half' },
    ], proof: 'thing:keep.crate-rub', turns: [0, 1, 2], opens: { ask: '樹讓出了一條路，寬過三輛車。是要讓給誰走？', ref: 'legend:b.drag-marks' },
    beats: [
      { id: 'rub', do: 'take', what: 'thing:keep.crate-rub', at: 'person:zhudan', hint: '竹擔有一片樹皮，上面壓著箱子的印子。他不輕易給人看。', say: [{ mood: 6, text: ['看完就還我，也不要講出去。', '誰要把貨交給一個會弄丟一棵樹的人？'] }], next: 'tie' },
      { id: 'tie', do: 'give', what: 'thing:tool.tree-ribbon', n: 1, at: 'place:table', when: { hour: [15, 23] }, hint: '補丁鋪有賣綁樹的布條。傍晚去林中石台，挑一棵綁上去，記住它站在哪裡。', say: [{ who: 'me', text: ['你用腳跟在地上劃了一道，從石台到這棵樹，剛好九步。', '怕它鬆掉，你多拉緊了一下。'] }], next: 'back' },
      { id: 'back', do: 'look', at: 'place:table', when: { hour: [4, 10] }, hint: '隔天初流，再去走一次那九步。', say: [{ who: 'me', text: ['九步。一步不多，一步不少。', '那棵樹沒有動。你有點失望，抬起頭。', '其他的樹，沒有一棵在昨天的地方。'] }], next: 'wide' },
      { id: 'wide', do: 'go', at: 'place:mother', hint: '在地上看不出來。爬到母根上面，往下看整片林子。', say: [{ who: 'me', text: ['樹往兩邊退，中間空出一條。很直，從北邊的孤石一路到林門。', '只有一棵站在路中間，身上有一小截紅。'] }], next: 'whom' },
      { id: 'whom', do: 'talk', at: 'person:n79', when: { hour: [6, 20] }, hint: '城外小路上的園丁燈安不信樹會走。把那條空地講給他聽。', say: [{ who: 'person:n79', mood: 4, text: ['我每天都掃那條路……我以為是我掃出來的。', '你綁了一棵？那它今晚怎麼辦，別人都走了。'] }], next: 'knot' },
      { id: 'knot', do: 'choose', at: 'place:table', hint: '回到綁了布條的那棵樹旁邊。結勒進樹皮裡了。', next: [
        { id: 'loose', pick: '把布條解開', to: null, say: [{ who: 'me', text: ['結一鬆，整棵樹抖了一下，落葉蓋住你的鞋。', '隔天你再來，石台旁邊只剩一個淺淺的坑。布條掛在坑邊的草上。'] }], after: [{ k: 'give', item: 'thing:raw.walker-bark', n: 2 }, { k: 'bond', who: 'person:n79', n: 1 }] },
        { id: 'leave', pick: '留著它，這樣你認得路', to: null, say: [{ who: 'person:zhudan', mood: 2, text: ['有一棵不會走？太好了！那我以後都約在那棵底下交貨！', '欸，可是它站在路正中間。別的車要怎麼過？', '……管他的，又不是我的車。'] }], after: [{ k: 'bond', who: 'person:zhudan', n: 2 }, { k: 'place', nook: 'nook:forest.ribbon-tree', state: 'walked' }] },
      ] },
    ], after: [{ k: 'talk', rumor: 'rumor:wild.tree-turns' }] },

  { id: 'b.tall-bell', kind: 'legend', name: '廣場的鐘長高了', who: 'person:yadou', from: '廣場的鐘是從地裡長出來的。平常頂多翻個身，把石板頂歪；真正長高，只在廣場有人醒來的那一晚，一個人一指。塔門打開那天，它一口氣長了三十四指，所以芽豆量了兩紋，忽然有一天輸得很慘。鐘埋在石板底下的部分還有三十六指沒有綠鏽，那是 0 紋那天早上長的，要挖開才看得到，沒有人挖過。陶窗那條打結比大人還高的量身繩，是她偷偷替鐘量的。', links: ['tune:tunes.grow-by-one', 'quest:plaza.tilting-table', 'thing:raw.bell-green', 'place:town.square', 'letter:city.wall-marks', 'rumor:city.wake-day'], why: '芽豆本來比鐘高。有一天早上起來，輸了。',
    says: [
      { by: 'person:yadou', text: ['它偷長！我睡覺的時候它偷長！', '我昨天還比它高，今天就只到它的這裡！'], truth: 'yes', clash: 'grow' },
      { by: 'person:n366', text: ['鐘是銅的。銅只會熱了脹一點，涼了縮一點。', '是石板往下沉。老廣場都這樣。'], truth: 'no', clash: 'grow' },
      { by: 'person:n338', text: ['量身高要脫鞋、站直、不准踮。芽豆三樣都沒有做到。', '重量。'], truth: 'no' },
      { by: 'person:n210', text: ['我、我媽媽說，人多，它就高。', '新來的人多的那幾天，你去看看。我亂講的。'], truth: 'half' },
    ], proof: 'thing:keep.growth-stick', turns: [1, 2], opens: { ask: '醒來一個人，鐘長一指。那麼最早的那三十六指，記在哪裡？', ref: 'legend:a.cut-page' },
    beats: [
      { id: 'stick', do: 'take', what: 'thing:keep.growth-stick', at: 'place:town.square', hint: '廣場邊的排水溝裡卡著一根木棍，兩面都刻了線。', say: [{ who: 'me', text: ['一面寫「我」，一面畫了一口鐘。', '鐘那一面，線都擠在一起，然後空了一大段，又擠在一起。'] }], next: 'owner' },
      { id: 'owner', do: 'talk', at: 'person:yadou', hint: '把棍子拿去還給芽豆。問中間那一大段是哪一天。', say: [{ mood: 6, text: ['我不要了！你拿走！', '那天？就是好多人躺在廣場上的那天啊。大人都在跑，沒有人幫我看誰比較高。'] }], next: 'me' },
      { id: 'me', do: 'try', at: 'place:town.square', need: [{ has: 'thing:tool.growth-cord' }], when: { hour: [15, 22] }, hint: '兩尺半有賣量身繩。傍晚站到鐘旁邊，替自己打一個結，也替鐘打一個。', say: [{ who: 'me', text: ['你的結，鐘的結。你比它高出半個頭。', '賣飯糰的蕨鐘抬頭看你，很認真地點了點頭。'] }], next: 'again' },
      { id: 'again', do: 'look', at: 'place:town.square', when: { hour: [5, 10] }, hint: '隔天初流，帶著繩子再比一次。', say: [{ who: 'me', text: ['你還是你。鐘的結，矮了一指。', '鐘腳下的石板是濕的。有人在這裡躺過，形狀還在。'] }], next: 'who' },
      { id: 'who', do: 'talk', at: 'person:heling', when: { hour: [5, 23] }, hint: '半夜從廣場被抬走的人，都會先送去餘燈。', say: [{ who: 'person:heling', mood: 0, text: ['對啊，半夜又來一個。在樓上睡，鞋都沒脫。', '不多啦，最近幾天才一個。你們那天才叫多，我棉被都不夠。'] }], next: 'count' },
      { id: 'count', do: 'try', at: 'place:town.square', need: [{ has: 'thing:tool.growth-cord' }], hint: '回到鐘旁邊，用手指量那一大段空白有幾指。', say: [{ who: 'me', text: ['三十二、三十三、三十四。', '你把手放下來，又把自己那一根手指看了一會兒。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:yadou', hint: '芽豆嘴上說不要了，還是每天經過鐘旁邊都慢下來。', next: [
        { id: 'told', pick: '「有人醒來，它才會長。它沒有在跟你比。」', to: null, say: [{ mood: 3, text: ['那它在跟誰比？', '……那我要去跟它講，有一指是你。你是哪一條線？', '我幫你寫名字。你的名字怎麼寫？'] }], after: [{ k: 'bond', who: 'person:yadou', n: 3 }] },
        { id: 'race', pick: '「你昨天比前天高了。再比一陣子。」', to: null, say: [{ mood: 2, text: ['真的？高多少？這麼多？', '那你每天都要來幫我量！不准偷幫它！'] }, { who: 'person:n8', mood: 1, text: ['你跟芽豆說的？那我可累了，今早來要第二條繩子！'] }], after: [{ k: 'give', item: 'thing:tool.growth-cord', n: 1 }, { k: 'bond', who: 'person:n8', n: 2 }] },
      ] },
    ], after: [{ k: 'talk', rumor: 'rumor:city.tilted-stall' }] },

  { id: 'b.wind-keeps', kind: 'legend', name: '風收走的東西', who: 'person:n292', from: '風喉吸進去的東西，會隔很久才還，還的順序跟收的順序沒有關係，有時候先還後來才收的。玩家放進去的是一張空白紙，吐回來的是一張寫了字的，字是玩家自己的，紙角的點是木灰還沒有開始用的紅墨。所以「不用等回信」這句話是誰先寫的，沒有答案。', links: ['quest:lamp.no-address', 'quest:meadow.wrong-way-flowers', 'thing:tool.loose-paper', 'rumor:wild.throat-breath', 'letter:wild.throat-slip-hat'], why: '梧灰幫人帶信到岩下營地，掉過一封，說是被風搶走的。收信的人等到現在。梧灰想證明真的是風。',
    says: [
      { by: 'person:n292', text: ['那個風，是小偷！只拿不還！', '帽子三頂，信一封。那一封最麻煩，你別問我是誰的。'], truth: 'half', clash: 'return' },
      { by: 'person:n95', text: ['會還的喔。只是還錯人。', '我在營地後面撿過一支湯匙，到現在還不知道是誰家的。'], truth: 'yes', clash: 'return' },
      { by: 'person:n291', text: ['拿走的都送到塔裡去了。燈堂早就說過。', '你問哪一條規矩？……去翻。'], truth: 'no' },
      { by: 'person:n9', text: ['我、我在紙角都點了點。黑的。', '六十張。回來四張。有一張比我早回來。'], truth: 'yes' },
    ], proof: 'thing:keep.no-address', turns: [0, 2], opens: { ask: '紙乾了以後，邊上有一圈白，是鹽。風喉裡面哪來的水？', ref: 'legend:b.well-hat' },
    beats: [
      { id: 'letter', do: 'take', what: 'thing:keep.no-address', at: 'person:n292', hint: '梧灰常跑岩下營地，包裡總有一封沒人肯送的信。', say: [{ mood: 4, text: ['拿去拿去！反正不是我弄丟的那封！', '你去風喉放一張紙，它一定搶。到時候你要幫我作證喔！'] }], next: 'named' },
      { id: 'named', do: 'give', what: 'thing:tool.loose-paper', n: 1, at: 'place:throat', when: { hour: [9, 18] }, hint: '舊紙有賣風口紙。寫上你的名字，白天去風喉口鬆手。', say: [{ who: 'me', text: ['紙在半空轉了一圈，貼回你胸口。', '你又放一次。又貼回來。風不要這一張。'] }], next: 'blank' },
      { id: 'blank', do: 'give', what: 'thing:tool.loose-paper', n: 1, at: 'place:throat', when: { hour: [9, 18] }, hint: '換一張，什麼都不寫。', say: [{ who: 'me', text: ['紙還沒離開手指，就進去了。'] }], next: 'out' },
      { id: 'out', do: 'wait', at: 'place:throat', n: 40, when: { hour: [22, 4] }, hint: '白天吸進去，總要吐出來。凝時再去，在洞口坐著。', say: [{ who: 'me', text: ['石管一根一根低下去。然後是一口很長、很暖的氣。', '一張紙停在你膝蓋上。角是濕的。', '「不用等回信。」是你的字。你沒有寫過。'] }], next: 'dot' },
      { id: 'dot', do: 'talk', at: 'person:n9', hint: '紙角有木灰點的點。拿回舊紙給他認。', say: [{ who: 'person:n9', mood: 3, text: ['是我點的，這個力氣是我。', '可、可是這是紅的。我還沒有買過紅墨。', '昨天才有人來問我，要不要進一瓶。'] }], next: 'write' },
      { id: 'write', do: 'choose', at: 'place:throat', hint: '你手上還有那張紙。風喉也還在那裡。', next: [
        { id: 'same', pick: '照樣寫一張「不用等回信」，讓風拿走', to: null, say: [{ who: 'me', text: ['筆畫你一筆一筆照著描。描到一半，你發現不用看了。', '風很快就收下。這一次沒有退回來。'] }], after: [{ k: 'bond', who: 'person:n9', n: 2 }, { k: 'give', item: 'thing:tool.loose-paper', n: 3 }] },
        { id: 'other', pick: '不寫。把那張紙帶回去給梧灰看', to: null, say: [{ who: 'person:n292', mood: 3, text: ['「不用等回信」？！你從哪裡……', '那封信，就是有人在等回信啊。你、你借我，我拿去給他。', '我不會說是風還的。我說是我找到的。這樣算騙人嗎？'] }], after: [{ k: 'bond', who: 'person:n292', n: 3 }] },
      ] },
    ], after: [{ k: 'talk', rumor: 'rumor:wild.throat-breath' }] },

  { id: 'b.drag-marks', kind: 'legend', name: '往城裡拖的痕跡', who: 'person:n37', from: '深林孤石沒有誰在拖。是地底的根一紋一紋把它往廣場底下收，跟歸根是同一件事，只是這塊石頭太大，收得很慢。三個守衛的圖都沒畫錯：榛窗畫的是三紋前，杉澤是上一紋，露影是塔門打開以後，每張都比上一張近。隊長罵他們偷懶，是因為他自己年輕時畫的那張更遠，他以為記錯的是自己。線一直拉下去，會停在廣場的鐘底下。', links: ['place:deep', 'quest:anvil.short-road', 'quest:meadow.nothing-post', 'quest:wheat.bowing-wheat', 'rumor:wild.short-road'], why: '榛窗被罰重畫過四次。他想知道自己的眼睛有沒有問題，有的話他就不能再守夜了。',
    says: [
      { by: 'person:n37', text: ['我蹲在旁邊畫的，離它不到三步。', '它就在溪邊。我可以把鞋脫給你看，鞋濕過。'], truth: 'half', clash: 'where' },
      { by: 'person:n42', text: ['溪邊沒有石頭。它在一塊沒有樹的地方。', '石頭站著沒動，是樹走開了。'], truth: 'half', clash: 'where' },
      { by: 'person:n53', text: ['寬過三輛車！一定是有東西在拖！', '馱山獸啦，不然是誰，拿石頭回去蓋房子嘛！'], truth: 'no' },
      { by: 'person:n106', text: ['三個都沒去。坐在林門外面亂畫的。', '我以前也是這樣。'], truth: 'no' },
    ], proof: 'thing:keep.patrol-hazel', turns: [1, 2, 3], opens: { ask: '那條線穿過林門，穿過三條街，停在廣場那口鐘底下。是石頭要去找鐘，還是鐘在叫它？', ref: 'legend:b.tall-bell' },
    beats: [
      { id: 'hazel', do: 'take', what: 'thing:keep.patrol-hazel', at: 'person:n37', hint: '巡邏守衛榛窗被罰重畫了好幾次地圖。問他肯不肯借一張。', say: [{ mood: 5, text: ['拿去吧，這張是隊長揉過的，我又攤平了。', '杉澤有一張，露影也有一張。三張都是同一塊石頭。', '你告訴我，誰的眼睛壞了。我的話，也要說喔。'] }], next: 'dream' },
      { id: 'dream', do: 'take', what: 'thing:keep.patrol-dream', at: 'person:n42', hint: '杉澤畫圖不畫路，只畫樹。', say: [{ who: 'person:n42', mood: 0, text: ['第二張我照著第一張描的。描完發現不一樣。', '我沒有改。你看看是紙在動，還是我在動。'] }], next: 'chatty' },
      { id: 'chatty', do: 'take', what: 'thing:keep.patrol-chatty', at: 'person:n53', hint: '還缺露影那張。他會從頭講給你聽，要有時間。', say: [{ who: 'person:n53', mood: 2, text: ['三輛車！不是，五輛！我每講一次就想起更多！', '圖給你，話也給你，我兩樣都還有！'] }], next: 'stack' },
      { id: 'stack', do: 'try', at: 'place:b389', need: [{ has: 'thing:tool.tracing-glass' }], hint: '年輪書鋪有一塊疊圖用的亮板。三張一起放上去，把城門對齊。', say: [{ who: 'me', text: ['城門疊在一起，溪也疊在一起。石頭沒有。', '三塊石頭排成一排，間隔一樣寬。', '圖背面都寫了日子。越新的，離城越近。'] }], next: 'row' },
      { id: 'row', do: 'try', at: 'place:deep', hint: '第四個點，你自己來畫。去孤石前面，貼著它擺一排小石頭。', say: [{ who: 'me', text: ['你擺了十顆，從東到西，每一顆都碰得到大石頭的腳。', '直起腰的時候，你往城的方向退了一步。'] }], next: 'after' },
      { id: 'after', do: 'look', at: 'place:deep', when: { hour: [5, 11] }, hint: '過一夜，再去看那排小石頭。', say: [{ who: 'me', text: ['剩九顆。中間那顆不見了，原來的地方有一個洞，手指那麼粗。', '底下有一條根，正慢慢縮回去。', '你把耳朵貼在地上。它往南邊去了。'] }], next: 'report' },
      { id: 'report', do: 'choose', at: 'person:n37', hint: '榛窗在換班的地方等你，把頭盔拿在手上。', next: [
        { id: 'captain', pick: '把三張圖疊好，交給隊長', to: null, say: [{ mood: 3, text: ['所以我們三個都沒錯？三個都沒錯！', '……隊長看了很久，說從明天開始，孤石旁邊要加一班哨。', '杉澤排第一天。他現在不跟我講話了。'] }], after: [{ k: 'bond', who: 'person:n37', n: 3 }, { k: 'bond', who: 'person:n42', n: -2 }] },
        { id: 'drawer', pick: '只告訴榛窗，圖放回抽屜', to: null, say: [{ mood: 1, text: ['我的眼睛是好的。這樣就夠了。', '你說它要走多久才到？……那時候換我兒子守夜了。', '我得跟他說，那塊石頭不用擋。'] }], after: [{ k: 'bond', who: 'person:n37', n: 2 }, { k: 'bond', who: 'person:n42', n: 1 }, { k: 'pay', n: 12 }] },
      ] },
    ], after: [{ k: 'talk', rumor: 'rumor:wild.three-maps' }] },

  { id: 'b.high-well', kind: 'legend', name: '唱高音的井', who: 'person:n109', from: '凝時底下那口氣往上吐，穿過湖面，湖邊的舊杯子先響，井才跟著響。所以在井口放一只裝水的杯子，先響的永遠是杯子。水面那層油跟餘燈油壺裡的是同一種：昨日街每一盞路燈都漏了一點，三百紋，全浮在湖上。苔鹽在城裡吊一杯水，水吸走了那個音，草井的音就更高，水邊營地整夜睡不著；這件事他不知道。營地的霧影卻是靠那個音，才在霧裡走得回來。', links: ['quest:gate.worn-rope', 'quest:lamp.open-window', 'place:lake', 'place:camp4', 'rumor:city.well-hum', 'tune:tunes.nine-lamps'], why: '苔鹽的杯子裂了一只，鄰居說是他鹽放太多。他想找一個不是鹽的理由。',
    says: [
      { by: 'person:n109', text: ['唱歌啊！井在唱歌！我家杯子都跟著合音！', '最貴的那一只太認真，唱裂了！'], truth: 'half', clash: 'voice' },
      { by: 'person:n389', text: ['是風，從井口吹過去的。像吹瓶子。', '沒有風的晚上？那就是……很小的風。'], truth: 'no', clash: 'voice' },
      { by: 'person:n418', text: ['是底下的人在磨刀。我小時候大人就這麼說。', '聽到就回家，別問。'], truth: 'no' },
      { by: 'person:n241', text: ['我在霧裡都聽那個走。', '越高，離水邊越近。不要、不要把它弄停。'], truth: 'yes' },
    ], proof: 'thing:keep.singing-cup', turns: [0, 1, 2], opens: { ask: '井裡沒有燈。水上那一層油，跟餘燈壺裡的是同一種味道。是誰倒下去的？', ref: 'legend:a.ninth-oil' },
    beats: [
      { id: 'crack', do: 'take', what: 'thing:keep.singing-cup', at: 'person:n109', hint: '漁夫苔鹽有一只自己裂掉的杯子，逢人就拿出來講。', say: [{ mood: 3, text: ['你看這裂痕，一圈一圈往下轉！跟水往下流一樣！', '隔壁說是鹽。鹽會轉圈嗎？你去找一口井問問，拜託！'] }], next: 'place' },
      { id: 'place', do: 'try', at: 'place:wellC', need: [{ has: 'thing:tool.echo-cup' }], when: { hour: [20, 2] }, hint: '廣場的攤子賣井邊杯。水別裝滿，入夜後擱在草井邊，你自己走遠一點。', say: [{ who: 'me', text: ['你走了三十步，蹲在草裡。', '有了。細細的一聲，越拉越高。'] }], next: 'first' },
      { id: 'first', do: 'listen', at: { near: 'place:wellC', r: 45 }, when: { hour: [21, 4] }, hint: '再聽一次。這次只管一件事：杯子跟井，誰先開口？', say: [{ who: 'me', text: ['杯子。然後是井。', '你不相信，又聽了三次。每次都是杯子先響，井慢一口氣才跟上。', '那麼在杯子前面，還有誰？'] }], next: 'film' },
      { id: 'film', do: 'look', at: 'place:wellC', hint: '去把杯子收回來。看看裡面的水。', say: [{ who: 'me', text: ['水面浮著一層很薄的油，會轉顏色。你裝的是河水。', '聞起來不嗆，也沒有渣。你在哪裡聞過，一時想不起來。'] }], next: 'camp' },
      { id: 'camp', do: 'talk', at: 'person:n257', hint: '水邊營地離草井最近。問問登環者竹鈴，晚上聽不聽得到。', say: [{ who: 'person:n257', mood: 5, text: ['聽得到？我們六天沒睡了！', '以前沒這麼高的，這一紋才變尖。像有人把別處的聲音全趕到這裡來。', '你有沒有辦法讓它停？我幫你洗一個輪月的碗。'] }], next: 'choose' },
      { id: 'choose', do: 'choose', at: 'place:wellC', hint: '照街角水井的辦法，吊一杯水下去，它就會停。可是霧影在霧裡是聽著它走的。', next: [
        { id: 'hush', pick: '吊一杯水下去，讓營地睡一覺', to: 'salt', say: [{ who: 'me', text: ['聲音斷在半空。整片草原忽然很大。'] }, { who: 'person:n257', mood: 1, text: ['停了？……停了。', '霧影還沒回來。沒關係，我醒著等。反正睡飽了。'] }], after: [{ k: 'bond', who: 'person:n257', n: 3 }, { k: 'bond', who: 'person:n241', n: -2 }] },
        { id: 'sing', pick: '不動它，讓它唱', to: 'salt', say: [{ who: 'person:n241', mood: 1, text: ['今天霧很重。我聽著它回來的。', '竹鈴沒有跟我說話。枕頭丟在帳篷外面，兩個。'] }], after: [{ k: 'bond', who: 'person:n241', n: 3 }, { k: 'give', item: 'thing:raw.mute-husk', n: 2 }] },
      ] },
      { id: 'salt', do: 'talk', at: 'person:n109', hint: '回運河邊找苔鹽。至少可以告訴他，跟鹽沒有關係。', say: [{ mood: 2, text: ['不是鹽！你們聽到沒有！不是鹽！', '……杯子先響的？那是我的杯子在教井唱歌？', '我要貼一張紙在門口。'] }], next: null },
    ], after: [{ k: 'bond', who: 'person:n109', n: 2 }] },
];
