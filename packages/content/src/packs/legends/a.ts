import type { Legend } from '../kit.ts';

/**
 * 傳說・六條大的。編號以 `a.` 開頭。六條圍成一圈，每條揭露之後把問題丟給下一條：
 * last-slot → knock-back → mirror-hand → cut-page → ninth-oil → thirteenth → last-slot。
 * 後台真相（角色一律不說破）：走進髓門的人會在廣場醒來，手藝還在，來處忘了，而且醒來的時候不一定是「後來」。0 紋的第一批人、二六六紋的遠征隊、三一二紋的登環者，是同一件事。
 * 數字對得起來：碑上三十六格＝走進去三十五個＋沒走成的木川；三十五＝獨自回到霜鈴鎮的一個＋塔門打開那天在廣場醒來的三十四個；髓道營地記下的「門內一人」是玩家。
 * 畫面上沒有的人，只寫聽到的與留下的痕跡，不寫「你看見他走過來」。
 */
export const legends: Legend[] = [
  { id: 'a.last-slot', kind: 'legend', name: '最後一格', who: 'person:heling', from: '石碑是先刻好、人才出發的，所以有三十六格。走進塔裡的只有三十五個。第三十六個是木川：他負責數人，數完三十五個，輪到自己，腳沒有動。禾穗叫他回去幫忙看店。隔一紋塔門自己關上，他夜裡用刮魚的刀把自己的名字刮掉，從此對誰都說「三十六個都走了」。他現在夜裡也偷偷替餘燈添油。', links: ['place:town.tablet', 'gear:blades.tab', 'quest:gate.stay-awake', 'quest:gate.read-aloud', 'nook:city.worn-slot'], why: '禾鈴想知道那一格是誰，又怕那個人的運氣比奶奶好。',
    says: [
      { by: 'person:heling', text: ['那格本來就是空的。奶奶說要留給半路才想跟上的人。', '所以有人要來補字，我都請他喝湯，喝完送他出去。'], truth: 'no' },
      { by: 'person:muchuan', text: ['三十六個。我站在門邊，一個一個看著走的。', '魚會少算，人我不會。'], truth: 'no', clash: 'count' },
      { by: 'person:azhen', text: ['根門的舊簿子我翻過，那天出去三十五個。', '所以是工匠多刻一格，自己磨掉的。一定是這樣。'], truth: 'half', clash: 'count' },
      { by: 'person:n50', text: ['夜裡有人拿刀去刮的！我家窗戶就對著碑。', '一下、一下，都往同一邊。欸，你聽過人家刮魚鱗沒有？'], truth: 'yes' },
      { by: 'person:yadou', text: ['我摸過！裡面還有字，淺淺的！', '最下面有三條，像三條腿站著！'], truth: 'yes' },
    ], proof: 'thing:keep.rubbing', turns: [0, 1, 2], opens: { ask: '走進塔裡的是三十五個。那麼門裡面敲門的，是第幾個？', ref: 'legend:a.knock-back' },
    beats: [
      { id: 'rub', do: 'make', what: 'thing:keep.rubbing', hint: '磨平的地方，蓋上紙也許還拓得出來。缺頁書屋的簿子邊上畫過做法。', say: [{ who: 'me', text: ['最底下還留著三筆，都是直的，由上往下。', '刮痕往左邊收。動手的人用左手。'] }], next: 'three' },
      { id: 'three', do: 'talk', at: 'person:n338', hint: '教書人柚根教過全城的人寫名字。拿拓片去問他。', say: [{ who: 'person:n338', mood: 6, text: ['你拿反了。這樣才對。三豎，是「川」字。', '名字裡有川，年紀又對得上的，城裡還剩三個。', '鐵砧區一個，東牆邊一個。第三個，當作業。'] }], next: 'whom' },
      { id: 'whom', do: 'choose', hint: '葉川在鐵砧區，榛川在東牆邊。先找哪一位老人家？', next: [{ id: 'ye', pick: '去鐵砧區找葉川', to: 'anvil' }, { id: 'zhen', pick: '去東牆邊找榛川', to: 'east' }] },
      { id: 'anvil', do: 'talk', at: 'person:n98', when: { hour: [6, 21] }, hint: '葉川脾氣不好。早點去，趁他還沒罵過人。', say: [{ who: 'person:n98', mood: 6, text: ['看我做什麼。我那時候才到你腰這麼高，鞋還是我媽綁的！', '你去問，隔天是誰不出船了。整整一紋，街上沒有魚賣。'] }], after: [{ k: 'bond', who: 'person:n98', n: 1 }], next: 'cup' },
      { id: 'east', do: 'talk', at: 'person:n66', when: { hour: [6, 21] }, hint: '榛川喜歡有人陪。坐下來再問。', say: [{ who: 'person:n66', mood: 1, text: ['報名我報了兩次。他們說膝蓋會響，塔裡太安靜。', '頂了我那個位子的人，到現在看到我還會繞路走。', '名字我不說。你去看他喝酒用哪隻手。'] }], after: [{ k: 'bond', who: 'person:n66', n: 1 }], next: 'cup' },
      { id: 'cup', do: 'try', how: 'raise', at: { near: 'place:inn', r: 9 }, when: { hour: [17, 23] }, hint: '傍晚以後去餘燈，對著喝酒的人舉一舉手，看他們用哪隻手回你。', say: [{ who: 'me', text: ['整間店都舉了右手。只有壁爐邊那一杯，是左手舉起來的。', '袖口上黏著一片魚鱗。'] }], next: 'well' },
      { id: 'well', do: 'look', at: 'place:town.well', need: [{ has: 'thing:keep.rubbing' }], hint: '常有人在街角的水井邊刮魚。帶著拓片，去比一比井欄上的刀痕。', say: [{ who: 'me', text: ['井欄上一排短短的刮痕，也往左邊收。', '你把拓片蓋上去。長短、斜度、缺角的位置，全部一樣。'] }], next: 'end' },
      { id: 'end', do: 'choose', at: 'person:muchuan', when: { hour: [17, 24] }, hint: '木川坐在老位子。拓片在你口袋裡。', next: [
        { id: 'show', pick: '把拓片攤在他的杯子旁邊', to: null, say: [{ mood: 7, text: ['那天我負責數。數到三十五，輪到我，腳沒動。', '禾穗回頭說，那你幫我看著店。', '嗯。還在看。'] }], after: [{ k: 'bond', who: 'person:muchuan', n: 3 }, { k: 'place', nook: 'nook:city.worn-slot', state: 'line' }] },
        { id: 'fill', pick: '什麼都不拿出來，替他把杯子倒滿', to: null, say: [{ mood: 0, text: ['你沒有要問的？', '那坐。魚還有半條。'] }, { who: 'me', text: ['收店的時候，他從桌子底下摸出一塊刻滿線的門板角，推到你面前。', '三十五道往下，最後一道往上。'] }], after: [{ k: 'give', item: 'thing:keep.door-tally', n: 1 }, { k: 'bond', who: 'person:muchuan', n: 2 }] },
      ] },
    ], after: [{ k: 'open', ref: 'story:stories.empty-seat' }] },

  { id: 'a.knock-back', kind: 'legend', name: '回敲的門', who: 'person:azhen', from: '木頭記得發生過的事。遠征隊進塔前每人在髓門上敲了兩下，門每晚把那三十五對照原樣敲一遍。第三十六對是塔門打開前一夜才有的，是玩家從裡面敲的，輕一下、重一下。茶朮那晚守夜，記下「門內一人」，害怕了，下山把頁子夾進阿榛的簿子。', links: ['place:pith', 'place:town.meadowgate', 'thing:tool.gate-slip', 'quest:gate.voice-in-fog', 'story:stories.two-counts'], why: '阿榛半夜會想起那一頁，想到睡不著，就起來把簿子重算一遍。',
    says: [
      { by: 'person:azhen', text: ['我上山聽過，耳朵貼著門。是回音。', '山那麼大，你敲什麼它就還你什麼。很正常，真的。'], truth: 'no', clash: 'inside' },
      { by: 'person:n38', text: ['你敲兩下，它也兩下。我年輕時試過，跑得鞋都掉了！', '回音？回音怎麼會比我敲得還有禮貌。'], truth: 'half', clash: 'inside' },
      { by: 'person:n26', text: ['我們守過一晚。沒、沒有人去碰門。', '它自己敲的。隊長說別寫進去。'], truth: 'yes' },
      { by: 'person:yadou', text: ['門又沒有手！是門框記得大家啦！', '你出門敲兩下，它晚上會練習！'], truth: 'yes' },
    ], proof: 'thing:keep.inside-entry', turns: [0, 1], opens: { ask: '最後那一對的敲法，你的手比你先認出來。可是你沒有來過這裡，對吧？', ref: 'legend:a.mirror-hand' },
    beats: [
      { id: 'entry', do: 'take', what: 'thing:keep.inside-entry', at: 'place:town.meadowgate', hint: '草原門的登記簿裡夾著一頁，不是阿榛的字。', say: [{ who: 'me', text: ['紙摺得很小，邊上有松脂，是山上帶下來的。', '日期是塔門打開的前一夜。'] }], next: 'frame' },
      { id: 'frame', do: 'try', how: 'knock', at: { near: 'place:town.meadowgate', r: 10 }, hint: '芽豆說門框會記得。先在城門試：敲兩下，手掌留在木頭上。', say: [{ who: 'me', text: ['等了很久，掌心底下有兩下，很輕，很急。', '那是剛剛跑出城的人敲的。你敲得沒有那麼急。'] }], next: 'climb' },
      { id: 'climb', do: 'go', at: 'place:pith', hint: '城門只記得剛走的人。髓門關了四十五紋，它記得什麼？上山去，先別敲。', next: 'pairs' },
      { id: 'pairs', do: 'wait', at: 'place:pith', n: 40, when: { hour: [20, 4] }, hint: '等到凝時。手貼著髓門，從第一下開始數。', say: [{ who: 'me', text: ['兩下，停一停，又兩下。有人重，有人輕，有人故意敲得很響。', '三十五對。然後安靜了很久。', '又來一對。第一下輕，第二下重。'] }], next: 'own' },
      { id: 'own', do: 'try', how: 'knock', at: 'place:pith', hint: '換你。不要想，照平常那樣敲兩下。', say: [{ who: 'me', text: ['第一下輕，第二下重。', '你把手收回來，看了它一會兒。'] }], next: 'writer' },
      { id: 'writer', do: 'talk', at: 'person:n129', when: { hour: [5, 22] }, hint: '寫那一頁的人在髓道營地守過夜。去問問茶朮。', say: [{ who: 'person:n129', mood: 6, text: ['是我寫的，怎樣。三十五對我聽了三紋，當它是蟲。', '那晚多一對。很近，像有人靠著門敲。', '隔天門就開了。我不寫「三十六」，我寫「一人」。'] }], next: 'end' },
      { id: 'end', do: 'choose', at: 'person:azhen', hint: '帶著那一頁回去找阿榛。他其實一直在等有人提。', next: [
        { id: 'log', pick: '請他把「門內一人」抄進正本', to: null, say: [{ mood: 4, text: ['抄進去，它就是真的了。', '……好，抄。那回來的那一欄，也要給這個人留一格。'] }], after: [{ k: 'bond', who: 'person:azhen', n: 2 }, { k: 'give', item: 'thing:tool.gate-slip', n: 2 }] },
        { id: 'fold', pick: '把紙照原樣摺好，讓他自己決定', to: null, say: [{ mood: 7, text: ['你也覺得是玩笑，對不對？', '那我先闔上。就今天。'] }], after: [{ k: 'place', nook: 'nook:city.gate-ledger', state: 'closed' }, { k: 'bond', who: 'person:n129', n: 2 }] },
      ] },
    ], after: [{ k: 'talk', rumor: 'rumor:wild.door-pulse' }] },

  { id: 'a.mirror-hand', kind: 'legend', name: '先放下手的人', who: 'person:muchuan', from: '鏡水記得前一天，所以倒影是昨天站在那裡的人。鏡水凝成的樹脂可以磨成鏡子，照出來也慢一天。木川年輕時第一次去，看到的是前一天坐在水邊的別人，從此不敢近水。玩家第一次去，水裡已經有一個繞著繩子的人在揮手，那是玩家自己：忘掉來處以前來過。', links: ['place:mirror', 'place:lane.burl', 'thing:raw.mirror-scale', 'gear:blades.half-beat'], why: '木川想知道那天坐在水裡的是誰。他猜過很多名字，沒有一個敢念出聲。',
    says: [
      { by: 'person:muchuan', text: ['別跟鏡水打招呼。', '我招過。水裡那個坐著，看我招完，沒理我。'], truth: 'half', clash: 'who' },
      { by: 'person:n40', text: ['水底住著人啦。他們學我們，學得慢，所以跟不上。', '我收網都會說一聲借過，不吃虧。'], truth: 'no', clash: 'who' },
      { by: 'person:n29', text: ['是我。水裡那個，是我沒有錯。', '只是他做的事，我都做過了。'], truth: 'yes', clash: 'who' },
      { by: 'person:n448', text: ['我家以前有一面那種鏡子。', '媽媽說，掀布以前要先想一想，昨天有沒有哭。'], truth: 'yes' },
    ], proof: 'thing:keep.veiled-mirror', turns: [0, 1], opens: { ask: '昨天你沒有來過。那麼先站在水邊的那個人，要去哪裡查？', ref: 'legend:a.cut-page' },
    beats: [
      { id: 'mirror', do: 'take', what: 'thing:keep.veiled-mirror', at: 'place:lane.burl', hint: '樹瘤巷有戶人家搬走了，牆上的釘子還掛著一面蒙布的鏡子。', say: [{ who: 'me', text: ['你湊近那道縫往裡看。黑的。', '等了一會兒，還是沒有你的臉。'] }], next: 'raise' },
      { id: 'raise', do: 'try', how: 'raise', at: 'place:inn', when: { hour: [16, 20] }, hint: '傍晚帶回餘燈，把布拆掉，靠牆放好。對著它舉起手。', say: [{ who: 'me', text: ['鏡子還是黑的。你舉著手站了一會兒，又放下來。', '旁邊桌的人以為你要點菜。'] }], next: 'morning' },
      { id: 'morning', do: 'look', at: 'place:inn', when: { hour: [5, 10] }, hint: '先別收。隔天初流，再去看它一眼。', say: [{ who: 'me', text: ['鏡子裡是傍晚的光。有一隻手舉起來，停了一會兒，又放下。', '是你的袖子，昨天那件。'] }], next: 'water' },
      { id: 'water', do: 'try', how: 'wave', at: 'place:mirror', hint: '鏡水沼澤最深的地方，水平得像一張桌子。去對它揮揮手。', say: [{ who: 'me', text: ['水裡有人在揮手。你還沒停，他先把手放下了。', '他手腕上繞著一截繩子。你低頭看自己的，什麼都沒有。'] }], next: 'think' },
      { id: 'think', do: 'wait', at: 'place:mirror', n: 15, hint: '坐下來。照那面鏡子的規矩，想一想昨天這個時候，是誰站在這裡。', say: [{ who: 'me', text: ['昨天你沒有站在這裡，前天也沒有。', '水裡的人也坐下了。他看起來像在等人。'] }], next: 'old' },
      { id: 'old', do: 'talk', at: 'person:muchuan', when: { hour: [17, 24] }, hint: '木川說過，他招手那次，水裡的人是坐著的。去問他那天的前一天。', say: [{ mood: 7, text: ['那是我頭一次去。前一天，我沒去過。', '所以坐在那裡的是別人。領口有顆扣子，三圈紋的。', '你別問是誰。我也沒有問。'] }], next: 'end' },
      { id: 'end', do: 'choose', at: 'place:lane.burl', hint: '鏡子還在你手上。樹瘤巷那根釘子也還在。', next: [
        { id: 'hang', pick: '把它掛回去，不蒙布，讓路過的人看昨天', to: null, say: [{ who: 'person:n210', mood: 7, text: ['我、我只是路過。', '她昨天站在這裡，等我繫鞋帶。', '你先走沒關係。我再看一下。'] }], after: [{ k: 'bond', who: 'person:n210', n: 2 }, { k: 'pay', n: 16 }] },
        { id: 'sew', pick: '把布縫回去，照舊留一指寬', to: null, say: [{ who: 'person:n448', mood: 1, text: ['你縫得比我媽媽歪。', '這樣好。想看的人，要自己彎腰。'] }], after: [{ k: 'bond', who: 'person:n448', n: 2 }, { k: 'give', item: 'thing:raw.mirror-scale', n: 3 }] },
      ] },
    ], after: [{ k: 'bond', who: 'person:n29', n: 1 }] },

  { id: 'a.cut-page', kind: 'legend', name: '裁掉的那一頁', who: 'person:n4', from: '《初環紀》第十七頁寫 0 紋那天早上：廣場上醒來三十六個人，手藝都在，來處都忘了，身邊一盞滿油的燈，其中一個手裡抓著一截繩子，說上面還有人。遠征隊派三十六個人，就是照這個數字。三家書店的同一頁由三個人、為三個不同的理由裁走：教書人柚根答不出學生的問題；燈堂坡的茶暖在上面找到祖父的名字，裁的時候一直哭；編織者苔芽要照著它織毯子，她用左手，後來為了補另外半張的圖，還去密林裁書頁蕈的第十七片。', links: ['place:b95', 'place:b389', 'place:b257', 'quest:forest.seventeenth', 'rumor:city.wake-day'], why: '霧尾為了那一頁改了店名。他怕的不是找不到，是找到以後發現只是印壞了。',
    says: [
      { by: 'person:n4', text: ['有人在收集它。三家店，同一本，同一頁。', '一定是同一隻手。我連他的樣子都想好了。'], truth: 'no', clash: 'hand' },
      { by: 'person:n14', text: ['蟲啊。蟲也會挑字的。', '牠們嫌前面十六頁太乾。'], truth: 'no' },
      { by: 'person:n9', text: ['三、三種切口。我量過，是三個人。', '你要不要先喝茶？'], truth: 'yes', clash: 'hand' },
      { by: 'person:n163', text: ['我跟你說，那頁是第六首歌，唱了塔會塌！', '所以燈堂派人去裁的。這是祕密，我只跟你們四個說。'], truth: 'no' },
      { by: 'person:n338', text: ['第十七頁是空白頁。印刷的事，你們不懂。', '下一題。'], truth: 'no' },
    ], proof: 'thing:keep.stub-first', turns: [0, 1, 3, 4], opens: { ask: '三十六個人醒來的時候，有一盞燈已經亮著，油是滿的。是誰先到的？', ref: 'legend:a.ninth-oil' },
    beats: [
      { id: 'first', do: 'take', what: 'thing:keep.stub-first', at: 'place:b95', hint: '缺頁書屋那本《初環紀》，第十七頁只剩一條紙邊。請霧尾讓你取下來。', say: [{ mood: 0, text: ['小心，它很輕。我怕它想起來自己是一整頁。', '年輪書鋪和舊紙也有同一本。你去翻翻看。'] }], next: 'second' },
      { id: 'second', do: 'take', what: 'thing:keep.stub-second', at: 'place:b389', hint: '年輪書鋪在舊根里。翻到同一頁。', say: [{ who: 'me', text: ['這一條邊緣歪歪扭扭，中間斷過。', '紙皺起來一小圈，是濕過又乾的。這裡沒有漏水。'] }], next: 'third' },
      { id: 'third', do: 'take', what: 'thing:keep.stub-third', at: 'place:b257', hint: '還有染坊里的舊紙。木灰會先請你喝茶，記得喝完還要問。', say: [{ who: 'person:n9', mood: 7, text: ['你、你還記得要問。', '給你。我夾著它，不是要藏。沒有人問第二次。'] }], next: 'measure' },
      { id: 'measure', do: 'try', at: 'place:b95', need: [{ has: 'thing:tool.feather-rule' }], hint: '把三條紙邊並排，用量裁痕的尺一條一條量。霧尾店裡有賣那把尺。', say: [{ who: 'me', text: ['第一條，刀口有粉筆灰。第二條是用鈍刀慢慢割的。', '第三條勾著半根毛線，下刀的方向跟別人相反。'] }, { who: 'person:n4', mood: 3, text: ['三個人？那我想好的那張臉，要分給三個人用。'] }], next: 'whose' },
      { id: 'whose', do: 'choose', hint: '粉筆灰，或者左手。先追哪一條？', next: [{ id: 'chalk', pick: '追粉筆灰：去找教書人', to: 'teacher' }, { id: 'left', pick: '追左手：去餘燈，看誰用左手拿杯子', to: 'lefty' }] },
      { id: 'teacher', do: 'talk', at: 'person:n338', hint: '教書人柚根說過那頁是空白的。他怎麼知道？', say: [{ who: 'person:n338', mood: 7, text: ['第一條是我的。學生問我，第一天以前的人在哪裡。', '我教了三十紋書，答不出來，就把題目裁了。', '在粉筆盒底下。看完放回去，字朝上。'] }], next: 'box' },
      { id: 'box', do: 'look', at: 'place:b545', hint: '去教書人的家，看看粉筆盒底下那一頁。', say: [{ who: 'me', text: ['「那天早上，廣場上醒來三十六個人。手藝都在，來處都忘了。」', '「旁邊有一盞燈，油是滿的。沒有人承認點過。」'] }], after: [{ k: 'bond', who: 'person:n338', n: 1 }], next: 'end' },
      { id: 'lefty', do: 'talk', at: 'person:muchuan', hint: '餘燈壁爐邊那位漁夫，杯子總是拿在左手。問他裁不裁紙。', say: [{ who: 'person:muchuan', mood: 6, text: ['我那把刀裁紙？紙會有魚味。你聞聞看，有沒有。', '東牆邊有個織毯子的，梭子也是磨左邊。'] }], next: 'weaver' },
      { id: 'weaver', do: 'talk', at: 'person:n386', hint: '沒有魚味，倒是勾著毛線。去東牆邊找編織者苔芽。', say: [{ who: 'person:n386', mood: 0, text: ['字會褪色，線比較慢，所以我照著那頁織。', '織到一半塔門開了。我去廣場買線，差點踩到人。', '後半張我就不敢織了。你那天躺在哪一邊？'] }], next: 'loom' },
      { id: 'loom', do: 'look', at: 'place:b279', hint: '去編織者的家，看看織到一半的毯子，還有釘在旁邊的那一頁。', say: [{ who: 'me', text: ['毯子上是廣場，躺著三十六個人，一個挨著一個。', '最邊上那個抓著一截繩子。書上說，問他，他說上面還有人。'] }], after: [{ k: 'bond', who: 'person:n386', n: 1 }], next: 'end' },
      { id: 'end', do: 'choose', at: 'person:n4', hint: '霧尾把第十七頁的位置空出來，壓平了，在等你。', next: [
        { id: 'aloud', pick: '把記得的句子念給他聽', to: null, say: [{ mood: 3, text: ['三十六。跟後來走進塔裡的人一樣多。', '這兩件事隔了兩百六十六紋。是誰抄誰的？', '你走的時候幫我關門。我今天不賣書了。'] }], after: [{ k: 'bond', who: 'person:n4', n: 3 }, { k: 'give', item: 'thing:keep.blank-leaf', n: 3 }] },
        { id: 'kept', pick: '告訴他：裁走的人都還留著，沒有人丟掉', to: null, say: [{ mood: 1, text: ['都留著啊。那它其實沒有缺，只是分開住。', '第二條我大概知道是誰。有位客人每次翻到那裡都要擤鼻子。', '我不去問。店名也不改了。'] }], after: [{ k: 'bond', who: 'person:n4', n: 2 }, { k: 'bond', who: 'person:n9', n: 1 }, { k: 'give', item: 'thing:pressed', n: 1 }] },
      ] },
    ], after: [{ k: 'talk', rumor: 'rumor:city.wake-day' }] },

  { id: 'a.ninth-oil', kind: 'legend', name: '第九夜的燈油', who: 'person:heling', from: '餘燈的油壺從不見底，因為每晚有好幾個人各自偷偷來添一點：夜巡的槐鹽、燈堂的棉窗、踩木屐的老人家、光腳的芽豆、木川，每個人都以為只有自己。大凝第九天全城油盡，連燈堂都黑了。那一夜有個陌生人提著這只壺來敲門，壺是沉在舊環底下那條街的東西，底下刻著「給最後到的人」。他也是從髓門出來的，喝完湯就忘了自己從哪裡來。', links: ['place:inn', 'place:town.chapel', 'place:old', 'thing:raw.lamp-dregs', 'quest:lamp.clean-jug', 'order:orders.night-oil'], why: '禾鈴怕說破了，來添油的人會不好意思再來。',
    says: [
      { by: 'person:heling', text: ['油？我這陣子一滴都沒買，你信不信？', '我以為是木川，木川以為是我。反正有人就是了。'], truth: 'half' },
      { by: 'person:n51', text: ['第九天油就用完了，全城都黑了，只有餘燈還亮著。', '我師傅說，是火自己捨不得走。我喜歡這個說法。'], truth: 'no', clash: 'ninth' },
      { by: 'person:n146', text: ['火會捨不得？胡說八道。第九夜有人提著壺來敲門。', '門是我祖父開的。他講了一輩子，沒有人要聽。'], truth: 'yes', clash: 'ninth' },
      { by: 'person:n85', text: ['是、是我。每晚巡到那裡，就添一點。', '你別告訴禾鈴。她會跟我算錢，還會請我喝湯。'], truth: 'half' },
    ], proof: 'thing:keep.jug-mark', turns: [0, 1, 3], opens: { ask: '一個圈，缺了一口，裡面有點。你好像在城外哪裡，走進過這個圖案。', ref: 'legend:a.thirteenth' },
    beats: [
      { id: 'mark', do: 'take', what: 'thing:keep.jug-mark', at: 'place:inn', when: { hour: [5, 11] }, hint: '早上去餘燈，把櫃檯那只油壺提起來，看看底下。', say: [{ who: 'me', text: ['提把是涼的，剛有人放下不久。', '墊在下面的舊紙上，印著一個沒見過的記號。'] }], next: 'scraper' },
      { id: 'scraper', do: 'talk', at: 'person:n99', hint: '燈堂的霧燈每半紋替全城刮一次油壺。讓他看那個印子。', say: [{ who: 'person:n99', mood: 6, text: ['不認得。全城的壺底我都認得，就這個不認得。', '還有，髒的油壺才正常。餘燈那只乾淨得很討厭。'] }], next: 'dark' },
      { id: 'dark', do: 'wait', at: 'place:inn', n: 40, when: { hour: [22, 3] }, hint: '凝時去餘燈坐著，背對櫃檯。只用聽的，別回頭，別嚇跑人。', say: [{ who: 'me', text: ['門開了一條縫。油倒下去，很小一聲。門又關上。', '過一會兒，又一次。再過一會兒，又一次。', '每一次的腳步都不一樣。'] }], next: 'prints' },
      { id: 'prints', do: 'look', at: 'place:inn', when: { hour: [4, 8] }, hint: '初流了。趁還沒掃地，看看櫃檯前面留下什麼。', say: [{ who: 'me', text: ['巡靴、木屐、沾著白灰的布鞋，還有一雙很小的光腳印。', '四個人，四個方向。每一雙都踮著腳。'] }], next: 'pour' },
      { id: 'pour', do: 'give', what: 'thing:tool.lamp-oil', at: 'place:inn', when: { hour: [20, 4] }, hint: '今晚你也帶一份燈油來。倒的時候輕一點。', say: [{ who: 'me', text: ['壺幾乎是滿的，你只倒得進一口。', '身後的樓梯響了半聲，又停住。有人在等你先走。'] }], next: 'base' },
      { id: 'base', do: 'choose', at: 'place:inn', hint: '壺從來沒有空過，所以沒有人看過壺的裡面。', next: [
        { id: 'empty', pick: '把油分到幾個碗裡，倒乾，看個清楚', to: 'inside', say: [{ mood: 3, text: ['你倒空它？全部？', '好啦，那你看快一點，等一下又有人要來添了。'] }] },
        { id: 'full', pick: '別動它，讓它滿著', to: 'ask' },
      ] },
      { id: 'inside', do: 'look', at: 'place:inn', hint: '油倒乾了。拿燈照照壺底。', say: [{ who: 'me', text: ['裡面也刻著那個記號，旁邊一行字，筆畫很舊。', '「給最後到的人。」'] }], after: [{ k: 'bond', who: 'person:heling', n: -1 }], next: 'street' },
      { id: 'street', do: 'look', at: 'place:old', hint: '舊環北邊有個長在地上的屋頂，底下是一條街。那裡的路燈也要添油。', say: [{ who: 'me', text: ['你蹲下來擦掉灰。燈腳上有一個圈，缺了一口，裡面有點。', '下一盞也有。再下一盞，記號上留著新擦過的手印。'] }], after: [{ k: 'give', item: 'thing:tool.fine-oil', n: 1 }], next: null },
      { id: 'ask', do: 'talk', at: 'person:heling', hint: '禾鈴從樓梯上看著你。去跟她說，你沒有碰。', say: [{ mood: 1, text: ['謝了。那幾個人臉皮很薄，壺要是空了，會以為被發現。', '它只空過一次，就是第九夜。', '奶奶說，那晚來送油的人喝了一碗湯，還說後面有人。'] }], after: [{ k: 'bond', who: 'person:heling', n: 3 }], next: null },
    ], after: [{ k: 'talk', rumor: 'rumor:city.oil-jug' }] },

  { id: 'a.thirteenth', kind: 'legend', name: '第十三根', who: 'person:n4', from: '舊環是遠征隊出發前的訓練場。圈上十二根石柱，十一根各靠三個人，剩下一根只靠兩個，一共三十五個；正中間那根是給數人的那個人靠的，加起來三十六。少掉的那塊肩膀本來是他的，他坐去中間了。靠著它數，只數得到十二，走出圈子才看得到十三。沿著圈站，會把背後那根漏掉；連倒在地上的也算，就會更多。坐在中間數人的是木川，石縫裡留著他的魚鱗。', links: ['place:circle', 'place:camp2', 'thing:raw.pillar-ivy', 'letter:wild.pillar-sketch', 'rumor:wild.pillar-count'], why: '霧尾賣的書上寫二十四。那個數字是他自己填的。',
    says: [
      { by: 'person:muchuan', text: ['舊環？十二根。', '我靠著石頭，坐著數過幾百遍。比數魚還熟。'], truth: 'half', clash: 'pillars' },
      { by: 'person:yadou', text: ['十三根！有一根會躲到你背後！', '你一轉身，它就又躲！'], truth: 'yes', clash: 'pillars' },
      { by: 'person:n42', text: ['十一根吧。我站著沒動，畫了一下午。', '後來想到，我自己好像也靠著什麼。'], truth: 'half' },
      { by: 'person:n4', text: ['書上是二十四。', '你看，印得這麼清楚，墨也很黑。'], truth: 'no', clash: 'pillars' },
    ], proof: 'thing:keep.pillars-eleven', turns: [0, 2, 3], opens: { ask: '圈上少了一塊肩膀，中間多了一個坐著的人。出發那天，他有沒有站回去？', ref: 'legend:a.last-slot' },
    beats: [
      { id: 'eleven', do: 'take', what: 'thing:keep.pillars-eleven', at: 'place:town.board', hint: '餘燈街角的布告欄，最底層壓著一張石柱的圖，邊角都黃了。', say: [{ who: 'me', text: ['十一根，每根都標了高矮。', '底下有人用別的筆寫：「畫錯了啦。」再底下：「你才畫錯。」'] }], next: 'fourteen' },
      { id: 'fourteen', do: 'take', what: 'thing:keep.pillars-fourteen', at: 'place:camp2', hint: '舊環營地的人也輪流畫過。去看看他們畫了幾根。', say: [{ who: 'me', text: ['這張有十四根。你把兩張疊起來對。', '多出來的那幾根裡，有一根畫得特別長，是躺著的。'] }], next: 'inside' },
      { id: 'inside', do: 'try', how: 'point', at: { near: 'place:circle', r: 8 }, hint: '走到舊環正中間，背靠著石柱，一根一根指著數站著的。', say: [{ who: 'me', text: ['十、十一、十二。繞了一圈，一根不多。', '背後的石頭有點暖，靠著很舒服。'] }], next: 'outside' },
      { id: 'outside', do: 'try', how: 'point', at: { near: 'place:circle', r: 48 }, hint: '現在走到圈子外面，回頭再數一次。', say: [{ who: 'me', text: ['十一、十二、十三。', '你又數了一次，才伸手去拍自己背上的灰。剛剛靠著的那一根，你沒有算。'] }], next: 'shoulder' },
      { id: 'shoulder', do: 'search', at: { near: 'place:circle', r: 36 }, hint: '圈上的石柱都有磨亮的地方。沿著圈子摸一遍。', say: [{ who: 'me', text: ['一根有三塊，高的、中的、矮的，剛好三個人的肩膀。', '十一根都這樣。最靠近門的那根只有兩塊，第三塊的地方還是粗的。', '十一乘三，再加二。你數到三十五，卡住了。'] }], next: 'middle' },
      { id: 'middle', do: 'look', at: { near: 'place:circle', r: 8 }, hint: '石碑上是三十六個名字。再回去看中間那一根，少的那塊會不會在那裡？', say: [{ who: 'me', text: ['有，只有一塊，很低，坐著的人才靠得到。三十六。', '石縫裡卡著幾片乾掉的魚鱗。這裡離水很遠。'] }], next: 'tell' },
      { id: 'tell', do: 'choose', at: 'person:n4', hint: '霧尾拿著筆，在二十四旁邊留了位置。', next: [
        { id: 'answer', pick: '「靠著數是十二，走出來是十三。」', to: null, say: [{ mood: 3, text: ['所以每個人都沒數錯，只是都忘了說自己站在哪裡。', '這句我要寫大一點。'] }], after: [{ k: 'bond', who: 'person:n4', n: 2 }, { k: 'give', item: 'thing:keep.blank-leaf', n: 2 }] },
        { id: 'who', pick: '「二十四是誰數的？」', to: null, say: [{ mood: 7, text: ['我填的。那一行原本空著，我每天經過它，很難受。', '你拿去，這把尺你比較用得到。我以後只量，不填。'] }], after: [{ k: 'give', item: 'thing:tool.feather-rule', n: 1 }, { k: 'bond', who: 'person:n9', n: 1 }] },
      ] },
    ], after: [{ k: 'talk', rumor: 'rumor:wild.pillar-count' }, { k: 'bond', who: 'person:yadou', n: 1 }] },
];
