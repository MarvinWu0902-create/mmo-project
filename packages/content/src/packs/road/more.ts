import type { Foe, Road } from '../kit.ts';

/** 路上的事。編號以 `more.` 開頭。每一件至少兩種結局，兩邊都有道理；有些會改掉一處小角落（nooks/wild.ts 的 states）。 */
export const roads: Road[] = [
  { id: 'more.two-packs', name: '兩個背包', at: { near: 'place:wild.split-stump', r: 60 }, cast: ['person:n49'], see: ['一個人背著兩個背包，走走停停。', '後面那個，帶子收得很短。'], from: '露丘的隊友走不動了，要他先把背包帶回城。', links: ['person:n49', 'quest:gate.the-missing-one'],
    ends: [
      { id: 'carry', pick: '替他背一個', say: ['他把比較輕的那個給你。', '走到看得見城門的地方，他說：「裡面是別人的，所以我才不敢放下來。」'], after: [{ k: 'bond', who: 'person:n49', n: 2 }, { k: 'give', item: 'thing:keep.other-pack', n: 1 }], later: ['那天謝了。', '另一個背包，你什麼時候拿來都行。'] },
      { id: 'ask', pick: '問他另一個是誰的', say: ['他停下來想了很久。', '「還沒決定要不要還。」'], after: [{ k: 'talk', rumor: 'rumor:wild.two-went' }], later: ['你上次問我的那件事。我還了。', '他媽媽留我吃了飯。'] },
    ] },
  { id: 'more.wardrobe', name: '橋上的衣櫃', at: { near: 'place:river.root-bridge', r: 30 }, cast: ['person:n203', 'person:n468'], see: ['根橋只夠一個人走。橋中間卡著一個衣櫃，兩邊各站一個送貨的。', '「你退。」「你才退。」', '看起來已經退了一個早上。'], from: '栗圓替霜鈴鎮的新娘送衣櫃，蕨雨趕著把信帶回城。兩個人其實都是第一次走這條捷徑，誰也不肯承認走錯了。', links: ['place:river.root-bridge', 'person:n203', 'person:n468', 'road:more.goat-line'],
    ends: [
      { id: 'back', pick: '叫扛衣櫃的先退回去', say: ['他一步一步倒著走，你在後面喊左、右、左。', '退到岸上，栗圓坐在衣櫃上喘氣：「我媽要是看到，會說我終於會讓人了。」'], after: [{ k: 'bond', who: 'person:n468', n: 2 }, { k: 'pay', n: 4 }], later: ['那天的信準時到了！', '收信的人哭了，是好的那種哭。我先走，下次我讓人。'] },
      { id: 'through', pick: '把衣櫃的兩扇門都打開', say: ['前後都有門。蕨雨側著身子，從衣服中間擠過去，出來時頭上多了一條圍巾。', '「裡面有樟木味！」她說。栗圓說：「圍巾還我。」'], after: [{ k: 'bond', who: 'person:n203', n: 2 }, { k: 'give', item: 'thing:ribbon', n: 1 }], later: ['新娘問衣櫃裡為什麼有鞋印。', '我說是祝福。她信了。'] },
    ] },
  { id: 'more.goat-line', name: '插隊', at: { near: 'place:forest.skin-mouth', r: 40 }, cast: ['person:n62'], see: ['六隻岩羊排成一列，在舔樹皮。', '隊伍最後面站著一個石匠，揹著石頭，也在排。'], from: '岩雨要過谷口，羊不讓。他跟牠們耗了三天，已經學會排隊，還沒學會輪到自己時要做什麼。', links: ['nook:wild.licked-bark', 'quest:river.fifth-bridge', 'person:n62'],
    ends: [
      { id: 'lick', pick: '叫他跟羊一樣，舔一口再走', say: ['「舔？」他看看你，看看羊，彎下腰。', '整排羊往旁邊讓開了一步。', '「鹹的！」他喊，「早說啊！我站了三天！」'], after: [{ k: 'bond', who: 'person:n62', n: 2 }, { k: 'give', item: 'thing:raw.salt-ring', n: 2 }], later: ['我現在都帶自己的鹽去。', '最小的那隻會讓我先。你說，這算不算朋友？'] },
      { id: 'climb', pick: '帶他從上面的樹皮堆繞過去', say: ['你們踩著空筒爬，每一步都咚咚響。', '底下的羊抬頭，眼神很失望。', '岩雨走到一半，回頭對牠們鞠了一個躬。'], after: [{ k: 'bond', who: 'person:n62', n: 1 }, { k: 'give', item: 'thing:raw.bridge-grit', n: 1 }], later: ['我繞過去以後，越想越不對。', '隔天又回去排了。這次輪到我，我就讓給後面的。'] },
    ] },
  { id: 'more.sleeping-guard', name: '不要吵醒他', at: { near: 'place:knee', r: 45 }, cast: ['person:n138'], see: ['拱底下睡著一個守衛，長矛倒在一邊。', '一隻狼靠著他的背躺著，抬起眼睛看你。', '牠把尾巴蓋在他手上，又閉上眼。'], from: '葉橋連值了兩班，走到拱底下就睡著了。那隻是不繞的，眼睛看不見，把他當成會呼吸的石頭。', links: ['place:knee', 'person:n138', 'foe:more.goes-straight'],
    ends: [
      { id: 'sit', pick: '在對面坐下，替他們守著', say: ['光慢慢變短。狼先醒，伸了個懶腰，走了。', '守衛坐起來：「我睡了多久？誰給我蓋了東西，好暖。」', '你說，沒有誰。'], after: [{ k: 'bond', who: 'person:n138', n: 2 }, { k: 'give', item: 'thing:raw.wolf-down', n: 1 }], later: ['那件事我想了好幾天。', '我背上都是灰色的毛。你那時候，是不是看見了什麼？'] },
      { id: 'throw', pick: '丟一顆小石頭過去，叫醒他', say: ['他睜開眼，跟狼鼻子對著鼻子。兩個都沒動。', '狼打了個呵欠，慢慢走開。他坐在原地，很久才想起要撿矛。'], after: [{ k: 'bond', who: 'person:n138', n: 1 }, { k: 'pay', n: 3 }], later: ['謝謝你叫我。真的。', '只是牠看起來也很累。我後來帶了一塊餅去，放在同一個地方。'] },
    ] },
  { id: 'more.wind-candle', name: '點不著的那一盞', at: { near: 'place:wild.lee-garden', r: 60 }, cast: ['person:n419'], see: ['有個燈堂的人蹲在石頭旁邊，用身體擋著風。', '火絨一撮一撮滅掉。腳邊已經有十幾撮。'], from: '蘆芽的哥哥在高地歸根。她每紋來點一盞，從來沒有點著過，回燈堂都說點了。', links: ['nook:wild.wind-lamp', 'person:n419', 'quest:lamp.say-a-name', 'place:wild.lee-garden'],
    ends: [
      { id: 'wall', pick: '搬石頭，替她圍半圈', say: ['你搬，她點。第四顆石頭放好的時候，火站住了。', '她唸了一個名字，唸得很大聲，風都停了一下。', '「他以前最會搬石頭。」她說，「搬得比你好看。」'], after: [{ k: 'place', nook: 'nook:wild.wind-lamp', state: 'lit' }, { k: 'bond', who: 'person:n419', n: 2 }], later: ['我終於不用說謊了。', '你排的那些石頭真醜。我每次看到都會笑，那裡以前沒有人笑過。'] },
      { id: 'dark', pick: '勸她不要點了，坐一會兒就好', say: ['她把最後一撮收回盒子裡，坐下來。', '「他怕光。小時候睡覺都用被子蓋住頭。」', '「我怎麼會一直想替他點燈。」'], after: [{ k: 'place', nook: 'nook:wild.wind-lamp', state: 'dark' }, { k: 'give', item: 'thing:candle', n: 2 }], later: ['我跟燈堂說，那一盞不用排我了。', '我帶了茶去。兩個杯子，他那杯我最後倒在地上，地喝得很快。'] },
    ] },
  { id: 'more.half-map-walk', name: '地圖沒有錯', at: { near: 'place:wild.turn-tree', r: 70 }, cast: ['person:n145'], see: ['有人把地圖轉了一圈，又轉一圈。', '「地圖沒有錯。」他看都不看你，「是這片林子放錯了。」'], from: '竹雨手上的是苔根賣的舊地圖，標題印在下面。他已經倒著走了兩天，還真的走到幾個地圖上沒有的地方。', links: ['person:n145', 'place:wild.turn-tree', 'person:n14', 'nook:wild.moth-veil'],
    ends: [
      { id: 'flip', pick: '把他的地圖轉過來', say: ['他盯著看了很久。', '「所以這兩天，我走的都是反的。」', '「……那我昨天睡的那個地方，到底是哪裡？」'], after: [{ k: 'bond', who: 'person:n145', n: 1 }, { k: 'give', item: 'thing:map', n: 1 }], later: ['地圖轉正以後，我準時到了每一個地方。', '無聊透了。你下次不要多嘴。'] },
      { id: 'follow', pick: '跟著他，照反的走一段', say: ['左邊應該是河，你們走進一片發亮的樹。', '右邊應該是城，你們踩到一條沒有人走過的坡。', '「你看。」他說，「我就說它沒有錯。」'], after: [{ k: 'give', item: 'thing:raw.moth-silk', n: 3 }, { k: 'bond', who: 'person:n145', n: 2 }], later: ['我把那張地圖重畫了。倒的。', '年輪書鋪說要賣。我說只准賣給一種人，會跟我走的那種。'] },
    ] },
  { id: 'more.carried-door', name: '扛著門的人', at: { near: 'place:circle', r: 75 }, cast: ['person:n471'], see: ['有個石匠揹著一扇門走在草原上。只有門，沒有房子。', '他走幾步就停下來，把門立在地上，敲兩下，再繼續走。'], from: '銅根的女兒搬去霜鈴鎮，老房子拆了，只剩這扇門。他想找一個地方把它裝上去，走了五天，還沒找到缺門的地方。', links: ['person:n471', 'nook:wild.practice-door', 'place:wild.drill-door', 'quest:gate.standing-in-line'],
    ends: [
      { id: 'hang', pick: '告訴他，北邊有個沒有門的門框', say: ['你們一人扛一頭，走到那個門框前面。', '他比了比，高度、寬度，都剛好。他沒有說話，從口袋裡掏出門軸。', '裝好以後，他開了一次，關了一次，把鑰匙掛在上面。'], after: [{ k: 'place', nook: 'nook:wild.practice-door', state: 'hung' }, { k: 'bond', who: 'person:n471', n: 2 }], later: ['我女兒寫信問，那扇門呢。', '我說裝好了，風景很好，隨時可以進來。她說爸你是不是在騙我。'] },
      { id: 'through', pick: '請他把門立好，你敲兩下', say: ['他愣了一下，把門立直，躲到後面去。「哪位？」', '你說，路過的。門開了一條縫。「鞋子脫掉。」', '你們在草地上坐了一會兒。他說這是拆了以後第一個客人。'], after: [{ k: 'bond', who: 'person:n471', n: 3 }, { k: 'give', item: 'thing:tool.hinge-drop', n: 1 }], later: ['我後來不找地方裝了。', '走到哪裡，立起來，就有人敲。昨天是一隻羊。'] },
    ] },
  { id: 'more.three-sparks', name: '誰帶的火種', at: { near: 'place:camp6', r: 60 }, cast: ['person:n33', 'person:n225', 'person:n273'], see: ['三個登環者蹲在濕掉的柴火旁邊，誰也不看誰。', '「我以為你帶了。」「我以為你帶了。」', '第三個人舉起手，又放下。'], when: { weather: ['rain', 'fog'] }, from: '豆根、麥灰、麥窗第一次湊成一隊。火種在麥窗口袋裡，濕透了，他說不出口，因為上次走散也是他負責帶燈。', links: ['place:camp6', 'person:n273', 'quest:lamp.north-lamps', 'nook:wild.slope-lamps'],
    ends: [
      { id: 'pocket', pick: '小聲跟舉手的那個說：「貼著肚子烘。」', say: ['他轉過身去，把東西塞進衣服裡，背對大家坐著。', '過了很久，他說：「欸，原來在我這裡。」', '火一亮，另外兩個人同時罵他，罵得很高興。'], after: [{ k: 'bond', who: 'person:n273', n: 3 }, { k: 'give', item: 'thing:raw.tumble-burr', n: 2 }], later: ['我後來自己講了。', '他們說早就知道，我的口袋一直在滴水。'] },
      { id: 'move', pick: '別生火了，帶他們去躲進空筒子裡', say: ['四個人擠在樹皮筒裡，雨打在外面，像有人在鼓掌。', '沒有火，只好講話。豆根講到一半睡著了，頭靠在麥灰肩上。', '麥灰一整晚沒敢換姿勢。'], after: [{ k: 'bond', who: 'person:n225', n: 2 }, { k: 'bond', who: 'person:n33', n: 1 }], later: ['那晚講的話，出來以後沒有人再提。', '可是我們現在固定三個人一起走。你要來，就是四個。'] },
    ] },
  { id: 'more.moving-out', name: '去舊環住', at: { near: 'place:climb', r: 70 }, cast: ['person:n434'], see: ['一個老人家提著箱子往北走，箱子上綁著枕頭。', '「我去舊環住！」你還沒問，他就說了，「那裡安靜！」'], from: '藍圓跟全家吵了一架，原因是他耳朵不好，大家都不跟他講話了，說講了也聽不到。他其實聽得到，只是慢一點。', links: ['person:n434', 'place:circle', 'place:camp2', 'foe:more.thirteen-stops'],
    ends: [
      { id: 'walk', pick: '陪他走到舊環', say: ['他把枕頭放在石柱底下，躺好，蓋好被子，閉上眼睛。', '過了一會兒，他睜開一隻眼：「太安靜了。」', '回去的路上他講了一路的話。你講的每一句，他都慢三步回答。'], after: [{ k: 'bond', who: 'person:n434', n: 3 }], later: ['我跟他們說了，不是聽不到，是要等。', '現在吃飯都吃很久，因為大家在等我笑。'] },
      { id: 'camp', pick: '請營地的人收留他一晚', say: ['營地的人讓出一塊地方，還問他以前的事。', '他從塔門還沒關的時候開始講。沒有人睡著，有人還拿筆記。', '三天後，他的孫子自己走來了，手裡拿著他忘記帶的藥。'], after: [{ k: 'bond', who: 'person:n434', n: 1 }, { k: 'bond', who: 'person:n289', n: 1 }, { k: 'talk', rumor: 'rumor:wild.pillar-count' }], later: ['我孫子走了兩天來接我。兩天！', '路上我都沒有講話。我要聽他講，慢慢講。'] },
    ] },
  { id: 'more.hidden-hand', name: '藏在背後的手', at: { near: 'place:camp1', r: 60 }, cast: ['person:n449'], see: ['有個登環者站得很直，一隻手一直藏在背後。', '你看見血從他指縫滴到石頭上。', '「看什麼。」他說。'], from: '葉尾拉繩子時把手心磨開了。隊裡年紀最大的是他，再受一次傷，大家就會叫他留在營地。', links: ['person:n449', 'place:camp1', 'thing:salve', 'foe:more.stiff-neck'],
    ends: [
      { id: 'wrap', pick: '替他包好，什麼都不說', say: ['他伸出手，頭轉到另一邊。你包得很慢。', '「緊一點。」他說。然後：「戴上手套就看不出來了。」', '他走的時候換了一隻手拿繩子，拿得很自然。'], after: [{ k: 'bond', who: 'person:n449', n: 3 }], later: ['疤在這裡。像一條路。', '他們問我，我說是抓魚割的。高地哪來的魚。沒有人拆穿。'] },
      { id: 'team', pick: '去跟他的隊友說', say: ['年輕的那個沒說什麼，把最重的那捆繩子接了過去。', '「我們早就想換你走前面了。」他說，「前面不用拉繩子，要認路。我們都不會。」', '葉尾站了很久，才走到前面去。'], after: [{ k: 'bond', who: 'person:n449', n: -1 }, { k: 'bond', who: 'person:n385', n: 2 }, { k: 'pay', n: 6 }], later: ['多事。', '……他們現在走錯路都會來問我。一天問八次。煩。'] },
    ] },
  { id: 'more.shell-key', name: '鑰匙在牠身上', at: { near: 'place:forest.long-tube', r: 50 }, cast: ['person:n260'], see: ['一個送貨的趴在地上，對著一截樹皮講話。', '「還我。我數到三。」樹皮往後退了一步。', '「一、二、二點五……」'], from: '豆雨的鑰匙掉了，被借殼獸撿去掛在殼口當門鈴。那是他家的鑰匙，家裡現在沒有人，他其實不急著回去。', links: ['person:n260', 'quest:forest.tenant', 'nook:wild.button-pillow', 'thing:keep.odd-buttons'],
    ends: [
      { id: 'swap', pick: '教他拿鈕扣換，要亮的', say: ['他咬著牙扯下自己領口那一顆，放在地上。', '小爪子伸出來，摸一摸，把鈕扣收進去。鑰匙推出來了，還順便推出一根草。', '「……這算找錢？」'], after: [{ k: 'bond', who: 'person:n260', n: 2 }, { k: 'give', item: 'thing:raw.borrowed-bark', n: 1 }], later: ['門開了。家裡還是沒人。', '可是我領口一直漏風，就去找人縫。現在每天都有人問我，扣子怎麼又掉了。'] },
      { id: 'leave', pick: '「牠掛得很好看。你家的門，敲敲看再說。」', say: ['他坐下來，看那把鑰匙在殼口晃，叮，叮。', '「家裡沒有人，敲什麼。」', '過了一會兒：「……隔壁倒是有備用的。我一直沒去拿。」'], after: [{ k: 'bond', who: 'person:n260', n: 1 }, { k: 'bond', who: 'person:n475', n: 1 }, { k: 'pay', n: 4 }], later: ['隔壁把鑰匙給我，還給了我半鍋湯。', '早知道早一點弄丟。別講出去。'] },
    ] },
  { id: 'more.boat-post', name: '水不往那邊流', at: { near: 'place:camp4', r: 70 }, cast: ['person:n241'], see: ['有人從水裡站起來，手上捧著一隻紙船，舉得高高的。', '他看到你，差點又蹲回水裡。', '「這個，你認不認識，寫的人？」'], from: '霧影撿了二十幾艘船，全部讀過。收信的人是岩下營地的蕨雨，水只流到鏡水就停。', links: ['nook:wild.boat-fleet', 'nook:city.boat-nut', 'person:n457', 'person:n468'],
    ends: [
      { id: 'post', pick: '把船全部收好，帶去給蕨雨', say: ['霧影用油布把船一艘一艘包起來，順序沒有亂。', '蕨雨拆到第三艘就不說話了。她平常停不下來的。', '她把回信寫在同一張紙的背面，說：「摺回去。要用尺壓。」'], after: [{ k: 'place', nook: 'nook:wild.boat-fleet', state: 'posted' }, { k: 'bond', who: 'person:n468', n: 3 }], later: ['我兒子說，水會往回流了！', '我沒有跟他解釋。我每紋多回來兩趟，就說是坐水來的！'] },
      { id: 'tell', pick: '回城告訴槐尾，水到不了那裡', say: ['槐尾聽完，看著運河看了很久。', '「我有想過。」他說，「因為船都沒有回來。」', '他又拿出一張紙，比之前的都大。「那我還是想寫。」'], after: [{ k: 'place', nook: 'nook:wild.boat-fleet', state: 'kept' }, { k: 'bond', who: 'person:n457', n: 2 }], later: ['你是那個跟我說真話的人。', '我現在寫兩份。一份放水裡，一份給送貨的。水裡那份可以寫祕密。'] },
    ] },
  { id: 'more.honey-bet', name: '先喊的人輸', at: { near: 'place:meadow.honey-foot', r: 45 }, cast: ['person:n396', 'person:n380'], see: ['兩個孩子站在樹脂裡，面對面，腳都拔不出來。', '「我一點都不怕。」「我也一點都不怕。」', '「那你怎麼不走？」「我在欣賞風景。」'], from: '梧穗和櫟雨打賭，先喊救命的要把彈珠全部給對方。兩個人口袋裡其實各只有一顆。', links: ['nook:wild.honey-stance', 'person:n396', 'person:n380', 'quest:meadow.yellow-shoe'],
    ends: [
      { id: 'shoes', pick: '叫他們脫鞋，數到三一起跳', say: ['一、二——兩個人都在二就跳了。', '他們光著腳站在草地上，回頭看那兩雙鞋。', '「鞋子還在比。」梧穗說，「所以還沒有輸贏。」'], after: [{ k: 'place', nook: 'nook:wild.honey-stance', state: 'barefoot' }, { k: 'bond', who: 'person:n396', n: 2 }], later: ['我們每天都去看鞋子！', '目前還是平手！我媽說再去就真的不買新的了！'] },
      { id: 'wait', pick: '坐下來，陪他們等到凝', say: ['你把餅分成三塊。他們嚼著嚼著，就忘了在比什麼。', '凝的時候，樹脂嗶嗶剝剝地硬了。你拿石頭敲開，一隻腳一隻腳抱出來。', '櫟雨已經睡著了，手上還抓著半塊餅。'], after: [{ k: 'place', nook: 'nook:wild.honey-stance', state: 'cracked' }, { k: 'bond', who: 'person:n380', n: 2 }, { k: 'give', item: 'thing:raw.dull-bead', n: 2 }], later: ['那天晚上，樹脂裡面有光在動。', '我跟梧穗說，他說我在作夢。你也有看到，對不對？'] },
    ] },
  { id: 'more.well-singer', name: '對著井口罵人', at: { near: 'place:wellC', r: 55 }, cast: ['person:n360'], see: ['有個漁夫趴在井邊，朝裡面喊：「音準！音準啊！」', '井裡傳上來一聲，很高，拖得很長。', '「又飄了！」他氣得拍井欄。'], from: '松歌的太太以前跟他合唱，唱高音。她歸根以後，他第一次聽到草井的聲音就罵了它一頓，從此每紋都來。', links: ['person:n360', 'place:wellC', 'legend:b.high-well', 'tune:tunes.last-orders'],
    ends: [
      { id: 'join', pick: '唱低的那一部', say: ['他愣住，然後瞪你：「慢了！」可是他接了下去。', '你低，他在中間，井在最上面。唱到最後一句，三個聲音一起停。', '他沒有再罵，把帽子戴上，遮住眼睛。'], after: [{ k: 'bond', who: 'person:n360', n: 3 }], later: ['你低音還是慢。', '下次起霧我再去。你不來也沒關係，我只是跟你說一聲時間。'] },
      { id: 'hush', pick: '不出聲，聽他罵完', say: ['他罵了很久，罵到沒有話了，就坐在井邊。', '「她以前也這樣。」他說，「越叫她唱準，她越往上飄。」', '「飄得很好聽。我一次都沒有跟她講過。」'], after: [{ k: 'talk', rumor: 'rumor:city.salt-wind' }, { k: 'give', item: 'thing:driedfish', n: 2 }], later: ['我後來對著井講了。就那句。', '它安靜了好久，然後唱得更飄。氣得我笑出來。'] },
    ] },
  { id: 'more.frayed-rope', name: '繩子下面有人', at: { near: 'place:wild.rope-posts', r: 60 }, cast: ['person:n369', 'person:n161'], see: ['崖邊有人趴著，兩手抓著一條繩子，手指都白了。', '「別過來！不對，過來！快過來！」', '繩子上散開的線，一根一根在斷。'], from: '柚遠踩空掛在下面，藍燈一個人拉不動。柚遠背上有葉翼，可是他從來不敢打開。', links: ['person:n369', 'person:n161', 'nook:wild.seventh-rope', 'order:orders.ropes'],
    ends: [
      { id: 'pull', pick: '撲上去，兩個人一起拉', say: ['你抓住斷掉的地方上面一點。一、二！一、二！', '一隻手搭上崖邊，然後是一張沾滿泥的臉。', '三個人躺在草地上，誰也說不出話。繩子只剩三根線。'], after: [{ k: 'place', nook: 'nook:wild.seventh-rope', state: 'home' }, { k: 'bond', who: 'person:n161', n: 2 }, { k: 'bond', who: 'person:n369', n: 1 }], later: ['我把那三根線編成手環了。', '你手伸出來。……好，我們三個人一人一條。'] },
      { id: 'wing', pick: '對下面喊：「打開翼，放手！」', say: ['下面安靜了一下。「我不會！」藍燈喊：「你會！你只是沒有試過！」', '繩子忽然一輕。然後是一聲很長的尖叫，越飄越遠。', '尖叫到後來變成笑聲。'], after: [{ k: 'bond', who: 'person:n161', n: 3 }, { k: 'give', item: 'thing:tool.wing-paste', n: 1 }], later: ['我會飛了！', '我落在一棵樹上，掛了一個下午，風景超好。藍燈還在生我的氣，也在生你的氣。'] },
    ] },
  { id: 'more.lamp-thief', name: '叼走燈的狼', at: { near: 'place:camp0', r: 90 }, cast: ['person:n378'], see: ['一個守衛追著一盞燈跑。燈離地兩尺，晃得很快。', '燈底下是一隻狼，把提把咬得好好的。', '「那、那是借來的！」守衛喊。'], when: { hour: [18, 5] }, from: '叼燈的是一盞，牠的一隻眼睛是混濁的琥珀色。牠把燈叼回窩口，放在還沒睜眼的小狼旁邊。棉鹽借的是露火放在草裡的那盞。', links: ['foe:more.still-lamp', 'nook:wild.lent-lamp', 'person:n378', 'person:n481'],
    ends: [
      { id: 'chase', pick: '一起追，把燈要回來', say: ['你們追過兩個坡。狼停下來，把燈輕輕放在地上，退了三步。', '火沒有滅。棉鹽去提，狼跟著他走了一小段，才停住。', '他一路回頭。「牠是不是，在送它？」'], after: [{ k: 'bond', who: 'person:n378', n: 2 }, { k: 'pay', n: 5 }], later: ['燈我還了。', '可是我每次值夜，都會在牆外多點一盞。沒有人問我為什麼，你也不要問。'] },
      { id: 'let', pick: '拉住他：「讓牠拿走。」', say: ['你們跟在很遠的後面。狼鑽進石頭縫，燈光從縫裡透出來。', '有三個很小的影子在光裡動。', '棉鹽蹲了很久。「那我要怎麼跟人家說？」'], after: [{ k: 'place', nook: 'nook:wild.lent-lamp', state: 'gone' }, { k: 'bond', who: 'person:n481', n: 2 }], later: ['我跟露火說了。我以為他會生氣。', '他只問：「夠亮嗎？」然後又做了一盞。'] },
    ] },
  { id: 'more.three-maps', name: '三張圖吵架', at: { near: 'place:town.forestgate', r: 70 }, cast: ['person:n37', 'person:n42', 'person:n53'], see: ['三個守衛蹲在路中間，地上攤著三張地圖。', '「三輛車寬！」「沒有路，只有樹。」「呃，到溪邊就停了。」', '他們畫的是同一條痕跡。'], from: '孤石往城拖行的痕跡，三個人在不同的晚上看到，所以三張都對。疊在一起就看得出來它在走。', links: ['legend:b.drag-marks', 'place:deep', 'nook:city.three-carts', 'nook:city.treeless-map', 'nook:city.wet-shoes-map'],
    ends: [
      { id: 'stack', pick: '把三張疊起來，對著光看', say: ['三條線接成一條。從林子深處出來，一張比一張近。', '最後一張的盡頭，是你們現在蹲的地方再過去一點。', '三個人同時站起來，往旁邊挪了一步。'], after: [{ k: 'give', item: 'thing:tool.tracing-glass', n: 1 }, { k: 'bond', who: 'person:n42', n: 1 }], later: ['我們現在輪班看著它。', '它都挑我們眨眼睛的時候走。所以我們改成兩個人，輪流眨。'] },
      { id: 'each', pick: '勸他們各留各的，寫上日子', say: ['「寫日子？」露影說，「哪一天？那天我在講話。」', '榛窗翻鞋底的泥，杉澤數樹。最後三個日子都寫出來了。', '差了九天、九天。「所以，再九天就……」沒有人講完。'], after: [{ k: 'bond', who: 'person:n37', n: 2 }, { k: 'bond', who: 'person:n53', n: 1 }], later: ['九天到了，我們三個都去了！', '它沒有來！隔天來了！它是不是知道我們在等？'] },
    ] },
  { id: 'more.door-waiters', name: '還差一個', at: { near: 'place:wild.half-bench', r: 60 }, cast: ['person:n491', 'person:n123'], see: ['兩個人坐在石凳上，中間空了一個位子。', '天色快凝了。她們看著南邊的路，鞋帶都綁好了。', '「再等一下就走。」這句話，她們已經說了三次。'], when: { hour: [16, 20] }, from: '燈蜜和露籃跟弟弟說好在半路凳碰面一起回城。弟弟在沼澤邊看倒影看到忘了時間。', links: ['place:wild.half-bench', 'person:n491', 'person:n123', 'place:mirror'],
    ends: [
      { id: 'search', pick: '「你們別動。我回頭去找。」', say: ['你在水邊找到他。他蹲著，跟水裡的自己比誰先眨眼。', '「它昨天輸我。」他說，「今天換我讓它。」', '你拉他起來。走遠了，他還回頭揮了一下手。'], after: [{ k: 'bond', who: 'person:n491', n: 2 }, { k: 'pay', n: 7 }], later: ['他現在出門，我會在他手上綁一條線。', '他說不用，他會回來。……我知道。我綁的是我自己。'] },
      { id: 'light', pick: '坐進中間的空位，一起把燈舉高', say: ['三盞燈並排舉著，手很痠，沒有人放下來。', '過了很久，南邊的黑裡有人喊：「那麼亮！我以為到城門了！」', '她們罵他，罵到城門口才停。'], after: [{ k: 'bond', who: 'person:n123', n: 2 }, { k: 'bond', who: 'person:n491', n: 1 }, { k: 'give', item: 'thing:honeybun', n: 1 }], later: ['那張凳子，我們現在放了一盞燈。', '有人會點，不知道是誰。我們也沒有問，經過就添一點油。'] },
    ] },
  { id: 'more.slow-mountain', name: '跟著走的人', at: { near: 'place:wind', r: 90 }, cast: ['person:n362', 'person:n80', 'person:n463'], see: ['地面在抖。六個人扔下午餐，往同一個方向跑。', '草往兩邊倒開。有一座長著樹的山，正在慢慢走過去。', '跑在最後面的那個孩子，掉了一隻鞋。'], from: '馱山獸經過的時候，大家都會跟著走一段。沒有人說得出為什麼，木澤說是因為牠走得剛剛好，老的小的都跟得上。', links: ['nook:wild.picnic', 'place:wind', 'person:n80', 'person:n463'],
    ends: [
      { id: 'shoe', pick: '撿起鞋子，揹他追上去', say: ['你揹著麥遠跑。他在你耳朵邊數牠的腳步：「一——」', '你跑了很久，他才數到「二」。', '最前面的人伸手摸到牠的腳跟。整排的人都安靜了。'], after: [{ k: 'bond', who: 'person:n80', n: 3 }], later: ['我現在數到十一了！', '牠走到十一，就會停一下。我覺得牠也在數我們。'] },
      { id: 'cloth', pick: '留下來，替他們顧著午餐', say: ['你坐在布上，把被風掀起來的角壓好。', '他們回來的時候，每個人都紅著臉，沒有人講話。', '木澤掰了最大的一塊給你。「下一次，」他說，「換我顧。」'], after: [{ k: 'place', nook: 'nook:wild.picnic', state: 'shared' }, { k: 'bond', who: 'person:n463', n: 2 }], later: ['那塊布我們不收了。', '誰要跑去看，就坐那裡吃我們的，顧我們的。已經換了五組人。'] },
    ] },
];

/** 有名字的老狼。編號以 `more.` 開頭。每一隻住一個窩，有傷、有習慣，放過以後世界會多一件小事。 */
export const foes: Foe[] = [
  { id: 'more.one-ear', name: '缺耳', at: 'place:den.far', mark: '左耳只剩一半，口子很齊，不是咬的。', wont: '先繞到你看不到的那一邊，坐下來等。', spare: '放下劍，牠會把你看過的路讓出來。之後草原起霧的晚上，偶爾有人說是牠帶回來的。', from: '草原狼群的老母狼，耳朵是木丘的套索夾掉的。高地的人叫牠斷耳，草原的人叫牠缺耳，兩邊都以為是兩隻。牠不再帶隊，專門把人引開，也把迷路的帶回城門。', links: ['place:camp0', 'rumor:wild.one-ear', 'quest:meadow.seven-snares', 'foe:old.far'] },
  { id: 'more.three-beats', name: '三拍', at: 'place:den.fern', mark: '右前腳沒有了，傷口長得很好，很久以前的事。', wont: '走路是咚、咚、咚，空一拍。等你睡著才靠近火堆，天一流就走。撲上來只撲一次，因為第二次站不穩。', spare: '以後你在密林裡升火，草叢裡會多一個呼吸聲。有東西靠近，牠先站起來。', from: '小時候被倒下的樹壓住，是營地的人把樹抬開的。牠記得人的火，不記得哪一個人，所以每個火堆都去看一看。禾蜜睡前會多放一塊柴。', links: ['nook:wild.three-prints', 'person:n113', 'place:camp5', 'foe:more.bare-belly'] },
  { id: 'more.bare-belly', name: '露肚', at: 'place:den.moss', mark: '肚子上一根毛都沒有，皮是粉紅色的，留著牙印。是牠自己拔的。', wont: '絕對不露出肚子。你繞到側面，牠就趴下；牠一趴下，旁邊兩隻就來了。', spare: '換毛的時候，窩口的石頭上會有一團底絨，放得整整齊齊，朝著你上次站的地方。', from: '苔窩的母狼。天冷的紋，牠把肚子上的絨全拔下來蓋小狼，從此沒有再長。栗根縫的小襖，用的就是那一種。', links: ['quest:forest.gathered-down', 'person:n13', 'thing:raw.wolf-down', 'foe:more.still-lamp'] },
  { id: 'more.still-lamp', name: '一盞', at: 'place:den.dusk', mark: '左眼蒙著一層琥珀，夜裡會亮，遠遠看像有人提著燈。', wont: '站在岔路上不動。有人把牠當成燈，自己走過來。牠等到最後一步才閉上那隻眼睛。', spare: '你再走夜路，看見亮著不動的，那是牠。牠會先眨一下，讓你知道別過去。', from: '年輕時追一隻織光蛾，撞進樹脂裡，那隻眼睛就留下來了。牠很喜歡亮的東西，會把燈叼回窩裡給小狼看。', links: ['road:more.lamp-thief', 'person:n481', 'thing:raw.moth-silk', 'place:wild.still-tree'] },
  { id: 'more.thirteen-stops', name: '十三停', at: 'place:den.ring', mark: '右肩禿了一塊，磨得像皮革。', wont: '每到凝，繞著舊環走一圈，在每根石柱前停一下，把肩膀靠上去。十二根，走到中間再靠一次。打起來也一樣，出手十二次，就要退開喘一口氣。', spare: '牠會讓你跟在後面走一圈。走完你會發現，石柱上都有同一個高度的亮痕。', from: '舊環的石柱上有人的肩膀味。牠的媽媽跟著遠征隊吃剩飯長大，教牠每天去報到。櫟鈴守夜時看過很多次，在簿子上畫了一排肩膀。', links: ['place:circle', 'legend:a.thirteenth', 'person:n289', 'nook:wild.shallow-bed'] },
  { id: 'more.still-on-watch', name: '還在值班的', at: 'place:den.north', mark: '脖子上一圈皮帶痕，毛長不回來。帶子早就爛掉了。', wont: '初流往東走，滿流繞到北邊，傍晚回來，一步都不差。你擋在牠的路上，牠才動手；你讓開，牠就當你不在。', spare: '黃昏時抬頭看望城台，邊上會坐著一個影子，臉朝著城。', from: '望城台最後一位守衛養的。守衛下山那天說「你先看著」，牠就一直看著。松橋認得牠走的路線，那是四十紋前的巡邏表。', links: ['place:watch', 'person:n374', 'place:wild.hush-lawn', 'quest:meadow.nothing-post'] },
  { id: 'more.stiff-neck', name: '硬頸', at: 'place:den.ledge', mark: '脖子接歪過，不能轉頭。看你的時候整個身體都要轉過來。', wont: '永遠站在上風，正面對著你。背後的事，牠全部交給另外兩隻。叫牠們的聲音很短，一聲左，兩聲右。', spare: '高地的狼群從此不從背後來。牠們會走到你前面，站好，讓你看見。', from: '從崖上摔下來過。霧錘在崖底守了牠三天，一句話都沒說，牠也沒叫。後來霧錘走哪條路，那條路上就沒有狼。', links: ['person:n337', 'place:wild.hat-nook', 'place:camp1', 'foe:more.one-ear'] },
  { id: 'more.salt-beard', name: '鹽鬍子', at: 'place:den.reed', mark: '嘴邊一圈白白的鹽，結成塊。舌頭裂得像乾掉的泥。', wont: '打到一半會停下來舔地。牠舔的時候別過去，那是假的；牠舔第二次的時候才是真的。', spare: '隔天清早，蘆葦邊會出現一條新踩出來的小路，走到底是一圈圓鹽草。', from: '在石板路上岸的地方喝過一次從水底漫上來的水，從此怎麼喝都不夠鹹。蘆丘聽人說起，問牠朝哪個方向舔，問了三次。', links: ['place:wild.road-head', 'person:n280', 'thing:raw.salt-ring', 'quest:river.salt-hull'] },
  { id: 'more.copycat', name: '學樣', at: 'place:den.pith', mark: '鼻子上三道疤，是灰鬃教牠的時候留下的。', wont: '你做什麼，牠慢一拍做什麼。你退，牠退；你繞，牠繞。你一急，牠比你還急。', spare: '把劍放下，牠會趴下來。下次你經過，牠遠遠地對你做上次你最後做的那個動作。', from: '灰鬃帶大的，灰鬃老了看不清楚，靠牠學給自己看。茶朮每天早上做操，山坡上就有一隻狼跟著伸懶腰，他說煩得很，可是沒有少做過一天。', links: ['foe:old.pith', 'person:n129', 'place:wild.sound-hollow', 'foe:more.goes-straight'] },
  { id: 'more.goes-straight', name: '不繞的', at: 'place:meadow.short-grass', mark: '兩隻眼睛都是白的，看不見。鼻頭被草割出很多細紋。', wont: '所有的獸走到那塊矮草都會繞開，只有牠直直走進去，在正中間趴下。有人靠近那塊草，牠才站起來。', spare: '牠會往旁邊挪，讓出一個人的位子。坐下來，左邊是牠，右邊的草也往你這裡倒。', from: '離了群的老狼，沒有窩。牠看不見，所以不知道別的獸在繞什麼，只知道那裡是溫的，而且有誰會摸牠的頭。柚安站哨時把湯底留給牠，寫在簿子上是「餵鳥」。', links: ['quest:meadow.nothing-post', 'person:n229', 'road:more.sleeping-guard', 'place:town.meadowgate'] },
];
