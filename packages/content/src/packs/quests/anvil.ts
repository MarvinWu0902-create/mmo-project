import type { Quest } from '../kit.ts';

/** 委託・鐵砧區。編號以 `anvil.` 開頭。 */
export const quests: Quest[] = [
  // 鐵砧區的氣味：手藝與面子。東西做得好不好，大家都看得出來，只是不一定有人說。前兩件給第一天的人。
  { id: 'anvil.first-edge', kind: 'quest', name: '敲一下，三聲', who: 'person:n1', from: '塔門打開那天，在廣場醒來的人手裡都握著同一種劍，城裡沒有鐵匠承認打過。敲下去會響三聲，那是棉歌的師傅才有的手法。師傅在塔門打開前三紋就離開了，走的時候爐子是滿的，少了三十幾塊料。', links: ['quest:anvil.fourth-strike', 'quest:anvil.left-glove', 'thing:raw.amber-powder', 'rumor:city.no-maker'],
    ask: ['你的劍。', '借我敲一下。不收錢。', '敲完不要跟別人說我敲過。'], why: '他怕別的鐵匠也聽出來，跑來問他師傅去了哪裡。', turn: '那天醒來的人，劍全是同一個人打的，那個人是棉歌不見了的師傅。', snag: 'silence', plight: 'afraid', drop: '好。那你走路的時候，別讓它碰到門框。',
    beats: [
      { id: 'whet', do: 'mend', at: 'place:b29', what: 'thing:whetstone', hint: '到三聲鐵砧買一塊磨刀石，照棉歌說的推一推刃口。', say: [{ text: ['順著琥珀線。對。', '這道線填得很細。城裡填得出來的，兩個人。'] }, { who: 'me', text: ['他說兩個人的時候，眼睛看著牆上一根空的掛釘。'] }], next: 'ring' },
      { id: 'ring', do: 'listen', at: 'place:b29', hint: '棉歌拿起最小的錘子，在劍身上輕輕敲了一下。', say: [{ who: 'me', text: ['叮。叮，叮。', '只敲一下，響了三聲。跟門口那塊招牌寫的一樣。'] }], next: 'gossip' },
      { id: 'gossip', do: 'talk', at: 'person:n38', hint: '棉歌轉身去收釘子，不說話了。隔壁的茶歌話多，去問她。', say: [{ who: 'person:n38', mood: 3, text: ['三聲？那是他師傅嘛！全城只有那個人敲得出來！', '三紋前走的，塔門都還沒開呢。你們一醒來，人手一把。', '大家都問棉歌，棉歌就說，不知道。不知道個鬼！'] }], next: 'mark' },
      { id: 'mark', do: 'choose', at: 'person:n1', hint: '柄底有三個很小的凹點。棉歌在等你開口。', next: [
        { id: 'file', pick: '請他把柄底的記號磨掉', to: null, say: [{ mood: 7, text: ['磨掉了。', '以後沒有人會問你。也沒有人會問我。', '這瓶油給你。早上熬的。'] }], after: [{ k: 'give', item: 'thing:tool.fine-oil', n: 1 }, { k: 'bond', who: 'person:n1', n: 1 }] },
        { id: 'keep', pick: '留著，說不定他想讓人認出來', to: null, say: [{ mood: 3, text: ['認出來要做什麼？', '他走的時候，爐子是滿的。料少了三十幾塊。', '你要是遇到他，跟他說，火我沒讓它熄。'] }], after: [{ k: 'bond', who: 'person:n1', n: 2 }, { k: 'talk', rumor: 'rumor:city.no-maker' }] } ] },
    ], after: [{ k: 'give', item: 'thing:buckle', n: 1 }] },
  { id: 'anvil.cart-race', kind: 'quest', name: '坡底的裁判', who: 'person:n336', from: '石芽跟石安比了九次板車，石芽輸了九次。第十次石安的輪子在終點前飛掉，他用腳把石芽的車往前踹了一下，因為他發現自己不喜歡沒有人過線。', links: ['person:n489', 'place:lane.anvil', 'quest:plaza.nails-for-candy'],
    ask: ['缺一個輪子！跟一個裁判！', '石安說我一定輸。我前面九次都是讓他的！', '你兩個都當，好不好？輪子先！'], why: '他嘴上要贏，心裡怕贏了以後石安就不跟他比了。', turn: '輪子飛掉的那個人，把對手推過了終點線。', snag: 'broken', plight: 'rivalrous', drop: '那我用三個輪子！三個也是輪子！',
    beats: [
      { id: 'round', do: 'search', at: 'place:lane.anvil', hint: '鐵砧街的廢鐵堆裡應該有圓的東西。', say: [{ who: 'me', text: ['半個輪子、一面凹掉的盾、一個鍋蓋。', '鍋蓋最圓。對面有個人正在找他的鍋蓋。'] }], next: 'nail' },
      { id: 'nail', do: 'give', at: 'person:n336', what: 'thing:nails', hint: '拿一把鐵釘給石芽，把輪子釘上去。', say: [{ mood: 2, text: ['會滾！會滾耶！', '而且有湯的味道！石安的車只有石安的味道！'] }], next: 'start' },
      { id: 'start', do: 'try', how: 'raise', at: 'place:lane.anvil', hint: '站到坡底。舉手，就是開始。', say: [{ who: 'me', text: ['兩台車一起衝下來，石安在前面。', '離線三步，他的輪子飛進水溝。鍋蓋也慢下來了。', '石安跳下車，一腳把石芽踹過了線。'] }], next: 'call' },
      { id: 'call', do: 'choose', at: 'place:lane.anvil', hint: '兩個人都看著你。誰贏？', next: [
        { id: 'pot', pick: '石芽贏。先過線的是他的車', to: null, say: [{ mood: 3, text: ['我贏了！我贏，我……', '可是是他踹的。那不算我的吧？', '石安！明天再一次！這次你不准踹！'] }], after: [{ k: 'bond', who: 'person:n336', n: 2 }, { k: 'give', item: 'thing:nuts', n: 1 }] },
        { id: 'foot', pick: '石安贏。沒有他，就沒有人過線', to: null, say: [{ who: 'person:n489', mood: 6, text: ['誰幫他了。我是踢到。', '……下次裁判還是你。別人會亂判。'] }], after: [{ k: 'bond', who: 'person:n489', n: 3 }, { k: 'title', id: 'title:orders.slope-judge' }] } ] },
    ], after: [{ k: 'give', item: 'thing:raw.dull-bead', n: 2 }] },
  { id: 'anvil.left-glove', kind: 'quest', name: '只剩左手', who: 'person:n1', from: '棉歌的師傅離開前，只留下一隻手套，說「右手的還沒教完」。棉歌一直不敢承認自己早就學會了。', links: ['place:b29', 'recipe:smith.fine-oil'],
    ask: ['徵：會縫東西的人，補一隻鐵匠手套。', '只有左手。不用問右手在哪。'], why: '他想把手套補好，好在師傅回來時還給他，又怕師傅真的回來。', turn: '手套裡縫著一張字條，師傅早就說不用還了。', snag: 'doubt', plight: 'stubborn', board: 'place:town.board', drop: '我就說不用補了。放著吧。',
    beats: [
      { id: 'fetch', do: 'take', at: 'person:n1', what: 'gear:wear.left-glove', hint: '到三聲鐵砧，跟棉歌拿那隻手套。', say: [{ text: ['拿去。破的是虎口那邊。', '裡面有東西硬硬的，我沒拆過。'] }], next: 'learn' },
      { id: 'learn', do: 'make', what: 'gear:wear.warm-wraps', hint: '杉籃說先學會做暖手布，再來談補手套。找她請教，在裁縫鋪做一副。', say: [{ who: 'person:n3', text: ['針腳還行。', '手套給我看看……裡面縫了張紙，你自己拆。'] }], next: 'read' },
      { id: 'read', do: 'choose', hint: '字條上寫著：「不用還。你早就會了。」要怎麼辦？', next: [
        { id: 'return', pick: '連字條一起拿回去給他', to: 'show' }, { id: 'quiet', pick: '把字條縫回去，當作沒看到', to: 'hand' } ] },
      { id: 'show', do: 'give', at: 'person:n1', what: 'gear:wear.left-glove', hint: '把手套和字條交給棉歌。', say: [{ text: ['……他什麼時候縫的。', '手套你留著。我用不到左手的了。'] }], after: [{ k: 'give', item: 'gear:wear.left-glove', n: 1 }, { k: 'open', ref: 'recipe:smith.fine-oil' }, { k: 'stock', item: 'thing:tool.fine-oil', n: 6 }], next: null },
      { id: 'hand', do: 'give', at: 'person:n1', what: 'gear:wear.left-glove', hint: '把補好的手套還給棉歌。', say: [{ text: ['補得很好。硬硬的那個還在嗎？', '還在就好。哪天我再拆。'] }], after: [{ k: 'bond', who: 'person:n1', n: 3 }, { k: 'talk', rumor: 'rumor:city.left-foot' }], next: null },
    ], after: [{ k: 'pay', n: 14 }] },
  { id: 'anvil.fourth-strike', kind: 'quest', name: '第四聲', who: 'person:n118', from: '燈錘每晚溜進三聲鐵砧，只敲砧上第四個凹痕，因為那個凹痕沒有人用。棉歌第一晚就發現了。上一個學徒是被他的沉默嚇跑的，這次他不敢出聲，只把小錘子往下挪了一格，旁邊放一塊餅。', links: ['quest:anvil.cart-race', 'place:b29', 'thing:keep.first-nail', 'gear:blades.fourth-dent'],
    ask: ['我睡得淺。', '那間鋪子，打鐵都是三聲。這幾晚，凝了以後，有第四聲。', '很小聲。我不想吵到誰，你去聽一下就好。'], why: '她丈夫以前也是學徒，也是半夜偷偷練。她聽得出那是初學的手。', turn: '鐵匠早就知道有個孩子半夜來敲，還替他把小錘放低了。', snag: 'dark', plight: 'old', drop: '沒事。我數到第四聲再睡也可以。',
    beats: [
      { id: 'night', do: 'listen', at: 'place:b29', when: { hour: [21, 2] }, hint: '凝時去三聲鐵砧外面聽。', say: [{ who: 'me', text: ['爐子蓋著灰。黑裡頭，鐵砧輕輕響了一下。', '隔很久，又一下。每一次都落在同一個地方。'] }], next: 'door' },
      { id: 'door', do: 'choose', at: { near: 'place:b29', r: 14 }, hint: '門沒有關緊，裡面有個很矮的影子。', next: [
        { id: 'in', pick: '推門進去', to: 'kid' }, { id: 'out', pick: '在窗外等他敲完', to: 'watch' } ] },
      { id: 'kid', do: 'talk', at: 'person:n492', hint: '是隔壁的孩子燈錘。他把錘子藏到背後。', say: [{ who: 'person:n492', mood: 4, text: ['我、我沒有拿東西！', '我只敲第四個凹。那個凹沒有人用，我問過它了。'] }], after: [{ k: 'bond', who: 'person:n492', n: 1 }], next: 'smith' },
      { id: 'watch', do: 'wait', at: { near: 'place:b29', r: 14 }, n: 10, hint: '別動，等他敲完。', say: [{ who: 'me', text: ['孩子敲了九下，把小錘子擦乾淨，掛回最低的那根釘子。', '釘子旁邊有一塊還溫的餅。他咬了一口，留了一半。'] }], next: 'smith' },
      { id: 'smith', do: 'talk', at: 'person:n1', hint: '隔天問問棉歌，少了什麼東西沒有。', say: [{ mood: 7, who: 'person:n1', text: ['沒少。餅少一半。', '錘子是我放低的。上一個，我沒跟他講話，他就跑了。', '這個也怕。可是還來。你別說我知道。'] }], next: 'tell' },
      { id: 'tell', do: 'choose', at: 'person:n118', hint: '茶線坐在窗邊等。第四聲是什麼？', next: [
        { id: 'mouse', pick: '說是老鼠', to: null, say: [{ mood: 1, text: ['老鼠敲得很準呢。', '那就好。老鼠也會長大的。'] }], after: [{ k: 'bond', who: 'person:n492', n: 3 }] },
        { id: 'child', pick: '說是隔壁的孩子在學', to: null, say: [{ mood: 1, text: ['燈錘啊。頭兩晚是歪的，第三晚就正了。', '我去跟他媽媽說，這幾天我睡得很好。', '這樣她才不會半夜起來找人。'] }], after: [{ k: 'bond', who: 'person:n118', n: 2 }, { k: 'give', item: 'thing:salve', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 8 }] },
  { id: 'anvil.squeaking-hinge', kind: 'quest', name: '我打的不會叫', who: 'person:n98', from: '林門的門軸其實是陶鈴打的。以前兩個人打賭誰的門軸先叫，陶鈴贏了，葉川卻先報了自己的名字。輸的人要掃一紋的地，陶鈴以為自己輸，就真的掃了。', links: ['quest:anvil.better-fake', 'person:n322', 'place:town.forestgate', 'thing:tool.hinge-drop'],
    ask: ['林門的門軸在叫。', '那是我打的。我打的東西不會叫。', '你晚上去上油。有人問，就說你在散步。'], why: '全鐵砧區都當那門軸是他的，他說了三十紋，說到自己都快信了。', turn: '軸底刻的名字是別人的，而那個人從來沒有說出來過。', snag: 'shame', plight: 'proud', drop: '那就讓它叫。反正耳朵不好的是我。',
    beats: [
      { id: 'oil', do: 'mend', at: 'place:town.forestgate', what: 'thing:tool.hinge-drop', when: { hour: [20, 5] }, hint: '帶一瓶門軸油，入夜後去林門。', say: [{ who: 'me', text: ['油一滲進去，門就安靜了。', '軸底露出兩個字：陶鈴。字很小，像是不想打擾誰。'] }], next: 'her' },
      { id: 'her', do: 'talk', at: 'person:n322', hint: '陶鈴也住鐵砧區，常在街上低頭走路。問問她。', say: [{ who: 'person:n322', mood: 1, text: ['那扇門啊，打的時候我在想一隻蜻蜓。', '我們打過賭。他說他贏了，我就掃了一紋的地。', '掃地很好。地上常常有鈕扣。'] }], next: 'name' },
      { id: 'name', do: 'choose', at: 'place:town.forestgate', hint: '回到門邊。那兩個字還沾著油，路過的人低頭就看得到。', next: [
        { id: 'shine', pick: '用袖子把字擦亮', to: 'sweep' }, { id: 'smear', pick: '多抹一層油，把字蓋回去', to: 'pretend' } ] },
      { id: 'sweep', do: 'talk', at: 'person:n98', hint: '第二天，葉川自己走到林門去看了。去找他。', say: [{ mood: 7, text: ['誰擦的。……擦得好。', '那一紋她的軸比我的好。我嘴快，先報了我的名字。', '掃把在門後。拿來。一紋的地，我從今天開始掃。'] }], after: [{ k: 'bond', who: 'person:n322', n: 2 }, { k: 'give', item: 'thing:broomlet', n: 1 }], next: null },
      { id: 'pretend', do: 'talk', at: 'person:n98', hint: '回去告訴葉川，門不叫了。', say: [{ mood: 6, text: ['我就說嘛。我打的東西。', '等等。你袖口那塊油，是軸底的油。', '……洗掉。多拿四枚，買你一件新袖子。'] }], after: [{ k: 'pay', n: 4 }, { k: 'bond', who: 'person:n98', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 8 }] },
  { id: 'anvil.borrowed-fire', kind: 'quest', name: '沒熄過的火', who: 'person:n422', from: '老紅爐、三聲鐵砧、餘燈都說自己的火從來沒有熄過。其實三家的火一直在互相借：誰家快滅了，就半夜去另一家夾一塊炭回來。每一家都以為只有自己丟過這個臉。', links: ['quest:anvil.tree-on-the-road', 'place:town.furnace', 'person:heling', 'rumor:city.fire-lent'],
    ask: ['今天炭車沒有來。槐火說路上長了一棵樹，這孩子。', '這爐火從我曾祖父那一代燒到現在，沒有熄過。', '拜託你，先去湊三包灰木炭。錢我晚點補。'], why: '他答應過爸爸，爐子不會斷在自己手上，而他今天下午睡著了。', turn: '三家「從沒熄過」的火，這些紋來一直在互相借。', snag: 'too-late', plight: 'old', drop: '不要緊，我把椅子劈了。這張本來就會晃。',
    beats: [
      { id: 'coal', do: 'give', at: 'person:n422', what: 'thing:raw.grey-charcoal', n: 3, hint: '鐵匠鋪有賣灰木炭。買三包，送到老紅爐給麥鹽。', say: [{ mood: 5, text: ['哎呀，是濕的。不怪你，這一批都濕。', '陪我顧一會兒好不好？我一個人，眼皮會重。'] }], next: 'watch' },
      { id: 'watch', do: 'guard', at: 'place:town.furnace', n: 20, when: { hour: [20, 4] }, hint: '凝時陪麥鹽顧著爐火。', say: [{ who: 'me', text: ['火越縮越小，最後剩下一顆紅的，跟指甲一樣大。', '麥鹽脫下帽子擋在風口，手一直在抖。'] }], next: 'where' },
      { id: 'where', do: 'choose', at: 'place:town.furnace', hint: '得去別人家夾一塊火回來。跟誰借？', next: [
        { id: 'inn', pick: '去餘燈，那裡的燈也沒熄過', to: 'lamp' }, { id: 'forge', pick: '去三聲鐵砧，鐵匠總有火', to: 'smith' } ] },
      { id: 'lamp', do: 'talk', at: 'person:heling', hint: '跟禾鈴借一塊火。', say: [{ who: 'person:heling', mood: 3, text: ['老紅爐？跟我借？你小聲一點說！', '拿去，用這個鍋子裝。還有，別說是我說的。', '大凝第三天，我們的燈也是去你們那裡點的。'] }], after: [{ k: 'bond', who: 'person:heling', n: 1 }, { k: 'talk', rumor: 'rumor:city.fire-lent' }], next: 'light' },
      { id: 'smith', do: 'talk', at: 'person:n1', hint: '跟棉歌借一塊火。', say: [{ who: 'person:n1', text: ['拿。', '師傅的帳本，第一頁：「火，借自老紅爐。」', '第六頁：「火，還老紅爐。」後面還有很多頁。'] }], after: [{ k: 'bond', who: 'person:n1', n: 2 }], next: 'light' },
      { id: 'light', do: 'mend', at: 'place:town.furnace', hint: '把火放回爐心，吹一口氣。', say: [{ mood: 2, text: ['接上了！你看，顏色一模一樣。', '這把火沒有熄過。嗯，這樣說沒有錯，對不對？', '它只是偶爾，出去住一晚。'] }], next: null },
    ], after: [{ k: 'pay', n: 12 }, { k: 'stock', item: 'thing:raw.grey-charcoal', n: 6 }] },
  { id: 'anvil.tree-on-the-road', kind: 'quest', name: '路中間的樹', who: 'person:n299', from: '密林的樹每晚挪半步。其中一棵每晚都往炭車路挪，因為車夫習慣把燒剩的餘燼倒在路中間。它是來烤火的。', links: ['quest:anvil.short-road', 'legend:b.half-step', 'thing:tool.tree-ribbon', 'nook:wild.warm-stone'],
    ask: ['炭為什麼漲價？我告訴你，因為路中間長了一棵樹！', '昨天沒有，今天有！我車停在那裡跟它大眼瞪小眼！', '你去幫我看，是它真的有問題，還是我喝太多！'], why: '大家都說他編故事躲懶，他想帶一個清醒的人去看。', turn: '樹是自己走到路中間的，它想靠近車夫倒在路上的餘燼。', snag: 'beast', plight: 'stubborn', board: 'place:town.board', drop: '好，那我明天帶鋸子去。它要是再走一步，我就改行！',
    beats: [
      { id: 'road', do: 'go', at: { near: 'place:camp5', r: 40 }, hint: '出林門往西，快到林中營地的那段炭車路。', say: [{ who: 'me', text: ['一棵比你粗三倍的樹，端端正正站在兩道車轍中間。', '根邊的土是鬆的，像剛把腳放下來。'] }], next: 'wolves' },
      { id: 'wolves', do: 'fight', what: 'foe:wolf', n: 2, hint: '樹根邊的草裡有兩隻狼。牠們也不想讓位子。', say: [{ who: 'me', text: ['狼走了以後，你摸到牠們趴過的地方。', '土是暖的。下面埋著車夫倒掉的餘燼。'] }], next: 'night' },
      { id: 'night', do: 'look', at: { near: 'place:camp5', r: 40 }, when: { hour: [19, 5] }, hint: '等入夜，再看那棵樹一次。', say: [{ who: 'me', text: ['你眨了一下眼，樹往餘燼那邊傾了一點。', '再眨一下，又一點。枝子全伸出來，像在烤手。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: { near: 'place:camp5', r: 40 }, hint: '餘燼快涼了。你想怎麼做？', next: [
        { id: 'move', pick: '把餘燼搬到路邊的石頭旁', to: 'tell', after: [{ k: 'place', nook: 'nook:wild.warm-stone', state: 'moved' }, { k: 'stock', item: 'thing:raw.grey-charcoal', n: 8 }] },
        { id: 'tie', pick: '在樹上綁布條，叫大家繞著它走', to: 'tell', after: [{ k: 'talk', rumor: 'rumor:wild.warm-tree' }, { k: 'give', item: 'thing:tool.tree-ribbon', n: 1 }] } ] },
      { id: 'tell', do: 'talk', at: 'person:n299', hint: '回去告訴槐火，他沒有喝醉。', say: [{ mood: 2, text: ['我就說嘛！我就說我沒喝！……沒喝那麼多！', '它怕冷啊？早講啊！樹又不會講。', '以後我多帶一塊炭，算它的過路錢！'] }], next: null },
    ], after: [{ k: 'pay', n: 18 }, { k: 'bond', who: 'person:n299', n: 2 }] },
  { id: 'anvil.better-fake', kind: 'quest', name: '比真的還緊', who: 'person:n38', from: '蕨錘白天是根鬚園的園丁，晚上在花圃角落打扣環。他試過賣自己的東西，沒有人肯試；刻上三聲的記號，一天就賣光了。', links: ['quest:anvil.other-hand', 'quest:anvil.bird-haggles', 'thing:buckle', 'place:town.park', 'quest:anvil.first-edge'],
    ask: ['有人賣假的三聲！銅扣環，記號刻得有模有樣！', '棉歌那個悶葫蘆不敢吭聲，我敢！', '這個是我買到的。你去給我查出來！'], why: '她氣的是自己用了半紋才發現，而且捨不得換掉。', turn: '假的那個做得比真的還緊，只是刻自己的記號沒有人肯買。', snag: 'lie', plight: 'cheated', drop: '你不查，我就坐在廣場罵，罵到他自己出來！',
    beats: [
      { id: 'clue', do: 'take', at: 'person:n38', what: 'thing:buckle', hint: '跟茶歌拿那個假的銅扣環。', say: [{ mood: 6, text: ['看這三點！真的那種，第三點會偏一點點。', '這個沒有偏。做得太好了，好得很可惡！'] }], next: 'stall' },
      { id: 'stall', do: 'talk', at: 'person:n20', hint: '扣環是在杉圓的攤子買的。', say: [{ who: 'person:n20', mood: 6, text: ['進貨我不問爹娘。', '一個戴手套的，袖口都是土，講話像蚊子。', '假的？我褲子扣的就是這個，半紋沒鬆過。走開。'] }], next: 'pot' },
      { id: 'pot', do: 'search', at: 'place:town.park', hint: '袖口都是土的人，會在根鬚園嗎？去花圃找找。', say: [{ who: 'me', text: ['花圃角落有個小爐，用花盆圍起來，還是溫的。', '土裡埋著打壞的扣環。每一個都先刻了一片葉子，又磨掉。'] }], next: 'him' },
      { id: 'him', do: 'talk', at: 'person:n351', hint: '園丁蕨錘放下澆水壺，臉都白了。', say: [{ who: 'person:n351', mood: 7, text: ['我賣過刻葉子的。擺了九天，沒有人拿起來看。', '刻三點的，一個早上就賣完了。', '我去跟他道歉。可是，他會不會都不說話？'] }], next: 'way' },
      { id: 'way', do: 'choose', at: 'person:n351', hint: '他手裡還握著一個沒刻記號的扣環。', next: [
        { id: 'face', pick: '陪他去三聲鐵砧，當面說', to: null, say: [{ who: 'person:n1', text: ['嗯。', '扣舌彎這個角度，怎麼想到的？', '教我。'] }, { who: 'person:n351', mood: 3, text: ['他、他說了三句話。'] }], after: [{ k: 'bond', who: 'person:n1', n: 2 }, { k: 'bond', who: 'person:n351', n: 1 }] },
        { id: 'leaf', pick: '勸他刻回葉子，你去跟杉圓說', to: null, say: [{ who: 'person:n20', mood: 6, text: ['葉子？可以。這個我說是新貨，貴一枚。', '人家問我為什麼貴，我就說，因為我自己在用。'] }, { who: 'person:n351', mood: 1, text: ['貴一枚？我的嗎？'] }], after: [{ k: 'stock', item: 'thing:buckle', n: 8 }, { k: 'bond', who: 'person:n351', n: 3 }] } ] },
    ], after: [{ k: 'pay', n: 11 }] },
  { id: 'anvil.other-hand', kind: 'quest', name: '差十一枚', who: 'person:east.cold-bellows', from: '訂甲的登環者六紋前付了一半，之後每站一班夜就存兩枚。他把甲的一隻手套先借走試戴，怕刮壞，用布包好藏在髓道山下的舊營地。錢差十一枚的時候他就不見了。那十一枚是竹蜜自己算錯的尾款，後來才發現，已經找不到人說。', links: ['gear:wear.half-armor', 'gear:blades.half-paid', 'place:b189'],
    ask: ['那套甲，少一隻手套。', '訂的人說，錢湊齊就來拿。六紋了。', '你要是往北走，幫我看一眼。不順路，也沒關係。'], why: '他每天擦那套甲，擦到鋪子裡的人都以為是他自己要穿。', turn: '那個人只差十一枚。而那十一枚，是竹蜜當初算錯多要的。', snag: 'debt', plight: 'lonely', drop: '嗯，放著就好。甲不會跑。',
    beats: [
      { id: 'camp', do: 'go', at: 'place:camp3', hint: '往北過髓道山，到髓道營地問問。', next: 'mate' },
      { id: 'mate', do: 'talk', at: 'person:n129', hint: '茶朮在這個營地待最久。問他認不認得那個人。', say: [{ who: 'person:n129', mood: 6, text: ['認得。每晚替別人站班，一班兩枚，煩得很。', '問他存錢幹嘛，他說要買兩隻手。', '最後一次他說，差十一枚。隔天鋪蓋就空了。'] }], next: 'bundle' },
      { id: 'bundle', do: 'search', at: { near: 'place:camp3', r: 60 }, what: 'gear:wear.lone-gauntlet', hint: '山腳有個沒人用的舊營地。找一包用布裹起來的東西。', say: [{ who: 'me', text: ['布裹了三層，裡面是一隻鐵手套，亮得像沒戴過。', '手心寫著數目，劃掉，再寫，越寫越小。最後一個是十一。'] }], next: 'count' },
      { id: 'count', do: 'choose', at: 'person:east.cold-bellows', hint: '回冷鋼鋪。竹蜜看見布包，把錘子放下了。', next: [
        { id: 'full', pick: '「錢齊了。他託我先送手套來。」', to: 'lay' },
        { id: 'true', pick: '「差十一枚。他到最後還在存。」', to: null, say: [{ mood: 5, text: ['十一枚。', '那是我算錯的。本來就不用那十一枚。', '手套你戴著。它包太久了，讓它出去走走。'] }], after: [{ k: 'bond', who: 'person:n6', n: 2 }, { k: 'talk', rumor: 'rumor:city.eleven-short' }] } ] },
      { id: 'lay', do: 'give', at: 'person:east.cold-bellows', what: 'gear:wear.lone-gauntlet', hint: '把手套交給竹蜜。', say: [{ mood: 1, text: ['齊了。齊了啊。', '我把甲裝起來，手套放最上面。他一開門就看得到。', '今天不做生意了。門，麻煩你幫我帶上。'] }], after: [{ k: 'bond', who: 'person:n6', n: 3 }, { k: 'give', item: 'thing:tool.rivet-tin', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 28 }] },
  { id: 'anvil.short-road', kind: 'quest', name: '少了十步', who: 'person:n494', from: '楓尾在往深林孤石的小徑上立了一塊路石，刻著「到林門三百八十步」。孤石每紋往城的方向拖行一點，拖過的土把路石也一起往前帶。數字沒有刻錯，是石頭自己走近了。', links: ['legend:b.drag-marks', 'place:town.forestgate', 'quest:anvil.squeaking-hinge'],
    ask: ['我刻了一塊路石：「到林門三百八十步」。', '有人說是三百七十。上次有人說三百七十五。', '你幫我走一次。走平常的步子，不要幫我走大步。'], why: '石匠刻錯一個字，別人會記他三十紋。', turn: '字沒有刻錯。是路石自己往城裡的方向挪了。', snag: 'doubt', plight: 'proud', drop: '那就先當作，大家腿變長了。',
    beats: [
      { id: 'stone', do: 'go', at: 'place:deep', hint: '路石立在密林北邊，深林孤石的旁邊。從那裡開始走。', say: [{ who: 'me', text: ['路石站得很直，字刻得很深。三百八十步。', '大石頭蹲在它後面，近得像在看它寫什麼。'] }], next: 'behind' },
      { id: 'behind', do: 'look', at: { near: 'place:deep', r: 20 }, hint: '先看看路石的背面。', say: [{ who: 'me', text: ['背面的土翻起來，新的，一道很寬的溝。', '溝從大石頭底下來，把路石往前推了一截。'] }], next: 'walk' },
      { id: 'walk', do: 'go', at: 'place:town.forestgate', hint: '從路石走回林門，一步一步數。', say: [{ who: 'me', text: ['三百六十八，六十九，七十。到了。', '你又數了一次最後那段。沒有錯。'] }], next: 'tell' },
      { id: 'tell', do: 'choose', at: 'person:n494', hint: '楓尾拿著鑿子，等你的數字。', next: [
        { id: 'carve', pick: '請他重刻成三百七十', to: null, say: [{ text: ['好。我留寬一點。', '最後那個字我刻淺淺的，它下次來，我好改。', '原來路是會走的。那我們站著的人怎麼辦？'] }], after: [{ k: 'talk', rumor: 'rumor:wild.short-road' }, { k: 'bond', who: 'person:n494', n: 1 }] },
        { id: 'chalk', pick: '給他一截粉筆，數字用寫的', to: null, say: [{ mood: 1, text: ['粉筆。對，路還沒決定好，我急什麼。', '那我每天去問它一次：今天幾步？', '你放心，它回答之前我不會眨眼。'] }], after: [{ k: 'bond', who: 'person:n494', n: 3 }, { k: 'give', item: 'thing:map', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 20 }] },
  { id: 'anvil.bird-haggles', kind: 'quest', name: '會講價的鳥', who: 'person:n111', from: '岩尾家的綠鳥每天站在窗邊，聽三聲鐵砧討價還價，連棉歌小聲說的底價都學起來了。客人路過一聽，進門就喊底價。岩尾怕棉歌以為是他教的。', links: ['place:b566', 'gear:charms.cough-feather', 'thing:tool.bird-call'],
    ask: ['我家那隻綠的，會講價了。', '牠學鐵匠鋪的人說話。一個字都沒學錯，這樣很糟。', '你能不能，趁牠還沒學會別家的，來一下？'], why: '他一紋跟人說不到幾句話，現在整條街都聽得見他家在講話。', turn: '鳥學到的那句底價，是棉歌自己想賣、又不敢改的價錢。', snag: 'crowd', plight: 'guilty', drop: '那我把窗關起來。牠會敲玻璃，也是十三下。',
    beats: [
      { id: 'hear', do: 'listen', at: 'place:b566', hint: '去養鳥人的家，站在窗邊聽。', say: [{ who: 'me', text: ['「十六。」「十二。」「……十三，你別跟別人說。」', '綠鳥咳了一聲，又從頭講一遍。'] }], next: 'smith' },
      { id: 'smith', do: 'talk', at: 'person:n1', hint: '最好先跟棉歌說一聲。', say: [{ who: 'person:n1', mood: 3, text: ['難怪。這幾天大家一進門就說十三。', '十六是師傅定的。', '我一直覺得，十三剛好。'] }], next: 'teach' },
      { id: 'teach', do: 'choose', at: 'place:b566', hint: '岩尾說牠一天只肯學一句。要教什麼？', next: [
        { id: 'firm', pick: '「十六，不二價！」', to: 'firm-try' }, { id: 'thanks', pick: '「謝謝，慢走。」', to: 'thanks-try' } ] },
      { id: 'firm-try', do: 'try', how: 'clap', at: 'place:b566', hint: '拍一下手，牠就會開始學。', say: [{ who: 'me', text: ['「十六，不二價！」學得真快。', '停了一會兒，牠湊過來小聲說：「……十三。」'] }, { mood: 7, text: ['兩句，牠都要。', '隨牠吧。客人至少會笑。'] }], after: [{ k: 'talk', rumor: 'rumor:city.bird-price' }, { k: 'give', item: 'thing:raw.bird-down', n: 2 }], next: null },
      { id: 'thanks-try', do: 'try', how: 'bow', at: 'place:b566', hint: '邊說邊鞠躬，示範給牠看。', say: [{ who: 'me', text: ['「謝謝，慢走。」聲音跟棉歌一模一樣。', '隔著街，傳來錘子掉在地上的聲音。'] }, { who: 'person:n1', mood: 7, text: ['我平常，有這樣說嗎？', '……沒有。好，我學。'] }], after: [{ k: 'bond', who: 'person:n1', n: 2 }, { k: 'give', item: 'gear:charms.cough-feather', n: 1 }], next: null },
    ], after: [{ k: 'bond', who: 'person:n111', n: 1 }] },
  { id: 'anvil.square-ring', kind: 'quest', name: '方的戒指', who: 'person:n26', from: '木鐘巡邏時每天經過西牆巷兩次，遇見補牆的棉朮以後，變成六次。棉朮那面牆本來三天就補好，她每晚偷偷挖掉一點，已經補了半紋。兩個人到現在只說過「辛苦了」。', links: ['gear:charms.nail-ring', 'person:n87', 'quest:gate.name-in-wall'],
    ask: ['請問你，會彎釘子嗎？', '我想彎一個圈。彎了九個，都是方的。', '可以先不要問，要給誰嗎？'], why: '他想在霜月以前跟那個人多說一句話，一句就好。', turn: '那面牆早該補好了。她每晚挖掉一點，好等他明天再經過。', snag: 'shame', plight: 'in-love', drop: '沒關係。我再彎一個。第十個說不定會圓。',
    beats: [
      { id: 'nails', do: 'give', at: 'person:n26', what: 'thing:nails', n: 2, hint: '鐵匠鋪賣一把一把的鐵釘。帶兩把給木鐘。', say: [{ mood: 7, text: ['謝謝。這次我慢慢彎。', '那個，我等一下要巡西牆巷。你可以，替我走一趟嗎？', '手上有血，不好看。'] }], next: 'beat' },
      { id: 'beat', do: 'guard', at: 'place:lane.west-wall', n: 10, when: { hour: [9, 18] }, hint: '白天替木鐘在西牆巷站一會兒。', say: [{ who: 'person:n87', mood: 4, text: ['今天，怎麼是你？他病了嗎？', '沒有啊，那就好。這面牆快好了。快好很久了。'] }, { who: 'me', text: ['她腳邊有一小堆灰，是剛從牆上挖下來的。'] }], next: 'which' },
      { id: 'which', do: 'choose', at: 'person:n26', hint: '木鐘把第十個圈藏在手心。還是有點方。', next: [
        { id: 'push', pick: '跟他說，那面牆她補了半紋', to: null, say: [{ mood: 3, text: ['半紋？可是那面牆，沒有那麼破啊。', '喔。', '喔！那個，我先走了。前面九個你幫我處理掉！'] }], after: [{ k: 'bond', who: 'person:n26', n: 3 }, { k: 'give', item: 'gear:charms.nail-ring', n: 1 }] },
        { id: 'place', pick: '替他把戒指放在她的灰桶旁邊', to: 'leave' } ] },
      { id: 'leave', do: 'go', at: 'place:lane.west-wall', hint: '回西牆巷，把戒指放在灰桶旁。', say: [{ who: 'person:n87', mood: 1, text: ['這個圈，有一邊是方的。', '剛好。我這根手指，磨石頭也磨成方的了。', '你跟他說，牆明天就好。叫他來看。'] }], after: [{ k: 'bond', who: 'person:n87', n: 2 }, { k: 'bond', who: 'person:n26', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 7 }] },
];
