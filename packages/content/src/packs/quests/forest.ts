import type { Nook, Place, Quest } from '../kit.ts';

/** 委託・千葉密林，還有捲皮谷、舊環、髓道山與底下。編號以 `forest.` 開頭。氣味：聽與藏。每一件都要先安靜下來。 */
export const quests: Quest[] = [
  { id: 'forest.late-echo', kind: 'quest', name: '晚了的那一句', who: 'person:n465', from: '含聲洞會把人已經想好、還沒說出口的話先還回來。苔燈想離開隊伍，還沒跟任何人講。', links: ['quest:forest.tube-name', 'quest:meadow.goodnight', 'thing:tool.ear-horn'],
    ask: ['密林北邊，含聲洞。我喊一句，回來兩句。', '第二句……我摀住耳朵了。請幫我聽。'], why: '他認得出那是自己的聲音，不敢知道自己說了什麼。', turn: '回來的第二句，是他還沒有說出口的話。', snag: 'doubt', plight: 'leaving', board: 'place:town.board', drop: '好。那我就當只有一句。',
    beats: [
      { id: 'cave', do: 'go', at: 'place:hollow', hint: '密林北邊那塊孤石。順著往石頭裡流的小溪走進去。', say: [{ who: 'me', text: ['洞頂開了個口，光照在一小塊草上。草沒有在動。', '你的腳步聲先回來。過了很久，又回來一次。'] }], next: 'hush' },
      { id: 'hush', do: 'try', how: 'hush', at: 'place:hollow', hint: '先別喊。把手指放到嘴上，等洞裡靜下來。', say: [{ who: 'me', text: ['水聲好像也小了一點。'] }], next: 'hear' },
      { id: 'hear', do: 'listen', at: 'place:hollow', hint: '現在聽。', say: [{ who: 'me', text: ['「有人在嗎——」是苔燈的聲音。', '隔了很久，同一個聲音說：「對不起，我先回去了。」'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n465', hint: '苔燈站得遠遠的，用嘴型問你：幾句？', next: [
        { id: 'truth', pick: '照實說出第二句', to: null, say: [{ text: ['那句我沒有喊。', '……我昨晚躺著想的。想這樣跟隊友講。誰都沒聽過。'] }], after: [{ k: 'bond', who: 'person:n465', n: 2 }, { k: 'talk', rumor: 'rumor:wild.unsaid-echo' }] },
        { id: 'one', pick: '「只有一句。」', to: null, say: [{ text: ['一句嗎。', '那我再跟他們走一趟。一趟就好。回來再去喊一次。'] }], after: [{ k: 'bond', who: 'person:n465', n: 3 }, { k: 'give', item: 'thing:raw.fog-moss', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 20 }] },
  { id: 'forest.hammock', kind: 'quest', name: '吊床換了地方', who: 'person:n113', from: '會走的樹每晚往聲音好聽的地方挪半步。禾蜜睡前習慣哼歌，樹就一棵一棵靠過來，掛著吊床的那棵也跟著走。', links: ['quest:forest.rain-beat', 'quest:forest.seventeenth', 'legend:b.half-step', 'person:n299'],
    ask: ['我睡著的時候吊床在火堆左邊，醒來在右邊！', '槐火說是我睡相差。你幫我盯一晚，我要證明給他看！'], why: '她以為營地的人在捉弄她，其實是怕大家嫌她吵。', turn: '樹是自己走過來的，來聽她唱歌。', snag: 'silence', plight: 'lonely', drop: '那我今晚把自己綁起來！綁在哪好呢？',
    beats: [
      { id: 'tie', do: 'give', at: 'place:camp5', what: 'thing:tool.tree-ribbon', hint: '補丁鋪賣綁樹的布條。綁一條在掛吊床的樹上，打活結。', say: [{ who: 'me', text: ['打好結，樹皮在你手底下緊了一下。'] }], next: 'watch' },
      { id: 'watch', do: 'wait', at: 'place:camp5', n: 10, when: { hour: [21, 5] }, hint: '夜裡坐在火堆邊，看著那條布條。', say: [{ who: 'me', text: ['禾蜜哼著歌睡著了。', '綁布條的樹抬起一條根，往歌聲這邊挪了半步。'] }], next: 'ring' },
      { id: 'ring', do: 'listen', at: 'place:camp5', when: { hour: [21, 5] }, hint: '不只一棵在動。閉上眼睛聽。', say: [{ who: 'me', text: ['泥土被拔開，又被踩實。一棵、兩棵，五棵。', '牠們圍成半圈，停住了。歌也停了。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n113', hint: '早上禾蜜看著腳印跟樹根，嘴巴沒合起來。', next: [
        { id: 'lead', pick: '「換你帶路。一邊唱，一邊送它們回去。」', to: 'walk' },
        { id: 'slow', pick: '「它們喜歡聽。今晚唱慢一點就好。」', to: null, say: [{ mood: 2, text: ['它們是來聽歌的？那我昨天唱錯詞怎麼辦！', '好，今晚唱慢的。蕨芽給你，你睡這邊，這邊不會被踩。'] }], after: [{ k: 'bond', who: 'person:n113', n: 3 }, { k: 'give', item: 'thing:raw.crozier', n: 4 }] } ] },
      { id: 'walk', do: 'go', at: 'place:caps', when: { hour: [20, 5] }, hint: '夜裡跟在禾蜜後面，往密林最暗的那塊走。', say: [{ who: 'me', text: ['她在前面唱，樹在後面走，你走在中間。', '到了比房子還高的菇底下，它們一棵一棵挑好了位子。'] }], after: [{ k: 'place', nook: 'nook:forest.ribbon-tree', state: 'walked' }, { k: 'bond', who: 'person:n113', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 16 }] },
  { id: 'forest.seventeenth', kind: 'quest', name: '傘底第十七片', who: 'person:n433', from: '有人持續在密林裡把每一朵書頁蕈的第十七片割走，刀法跟割掉《初環紀》第十七頁的是同一隻手。蕈會把附近的書長成一樣的頁，所以那一頁每紋都會重新長出來一次。', links: ['quest:forest.hammock', 'legend:a.cut-page', 'place:b257', 'place:b95'],
    ask: ['我躺在大蕈底下看它的皺褶，一頁一頁的。', '看到第十七頁就沒了。每一朵都沒有。你不覺得，很想知道嗎？'], why: '他看得懂前十六頁在講什麼，就差那一片。', turn: '第十七片是被刀割走的，刀口還是濕的。', snag: 'missing', plight: 'curious', board: 'place:camp5', drop: '好。那我先從第一頁再看一次。',
    beats: [
      { id: 'lie', do: 'try', how: 'sit', at: 'place:caps', hint: '密林深處，菇比房子高。找個傘底坐下來往上看。', say: [{ who: 'me', text: ['皺褶垂下來，風一過就翻頁。', '盯久了，會覺得那些紋路在往右走，像字。'] }], next: 'cap' },
      { id: 'cap', do: 'take', at: 'place:caps', what: 'thing:raw.page-cap', hint: '倒木上有小朵的。採一朵，數到第十七片。', say: [{ who: 'me', text: ['第十六片。然後是第十八片。', '中間有一道切口，乾乾淨淨。'] }], next: 'cut' },
      { id: 'cut', do: 'look', at: 'place:caps', hint: '切口是怎麼切的？', say: [{ who: 'me', text: ['從下往上，是左手拿刀的人。', '刀口還在滴汁。有人剛走，草都還沒站起來。'] }], next: 'whom' },
      { id: 'whom', do: 'choose', hint: '城裡三家書店都少了同一頁。蕈要拿給誰？', next: [
        { id: 'first', pick: '缺頁書屋的霧尾', to: 'kiri' }, { id: 'old', pick: '舊紙的木灰', to: 'ash' } ] },
      { id: 'kiri', do: 'give', at: 'person:n4', what: 'thing:raw.page-cap', hint: '把蕈放到缺頁書屋的櫃檯上。', say: [{ text: ['第二十四朵。我帳本邊上記著……啊，你沒聽到。', '你說汁還在滴？那個人今天還在城外？'] }], after: [{ k: 'bond', who: 'person:n4', n: 2 }, { k: 'talk', rumor: 'rumor:city.same-knife' }], next: null },
      { id: 'ash', do: 'give', at: 'person:n9', what: 'thing:raw.page-cap', hint: '把蕈拿到舊紙，給木灰看切口。', say: [{ text: ['由下往上。', '先喝茶……不。這次先不喝。', '跟我店裡那本一樣。你有沒有跟別人說？'] }], after: [{ k: 'bond', who: 'person:n9', n: 3 }, { k: 'give', item: 'thing:tool.loose-paper', n: 5 }], next: null },
    ], after: [{ k: 'pay', n: 15 }] },
  { id: 'forest.tube-name', kind: 'quest', name: '筒子裡叫他的人', who: 'person:n21', from: '霧安小時候跟哥哥在捲皮谷比賽鑽筒子。哥哥後來歸根了，最長的那個筒子還留著他那天的喊聲。木頭記得發生過的事。', links: ['quest:forest.tenant', 'quest:forest.late-echo', 'thing:food.curl-skewer'],
    ask: ['幫我去捲皮谷採四朵捲邊蕈，我這攤子走不開。', '裡面要是有人叫我，你就，就當沒聽到。'], why: '他怕的不是回音，是回音裡的那個人。', turn: '筒子裡叫的是他的小名，聲音是個孩子。', snag: 'silence', plight: 'afraid', drop: '沒關係沒關係，今天賣別的。今天風也大。',
    beats: [
      { id: 'mouth', do: 'go', at: 'place:forest.skin-mouth', hint: '出根門一直往北，滿地捲起來的樹皮就是了。', say: [{ who: 'me', text: ['大的樹皮筒走得進去，小的戴得上手指。', '每踩一步，碎皮就應你一聲。'] }], next: 'caps' },
      { id: 'caps', do: 'take', at: 'place:forest.long-tube', what: 'thing:raw.curl-cap', n: 4, hint: '谷的深處有個最長的筒子，蕈都長在它旁邊。', say: [{ who: 'me', text: ['採到第三朵，筒子裡呼了一聲，像有人剛醒。'] }], next: 'voice' },
      { id: 'voice', do: 'listen', at: 'place:forest.long-tube', hint: '把耳朵靠近筒口。', say: [{ who: 'me', text: ['「小安！快點！你會輸的！」', '是孩子的聲音，邊跑邊笑。你從這頭看到那頭，沒有人。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:forest.long-tube', hint: '它又喊了一次，這次近了一點。', next: [
        { id: 'answer', pick: '朝裡面喊：「等我！」', to: 'race' }, { id: 'plug', pick: '拿樹皮把筒口塞起來，讓他以後敢來', to: 'hush', after: [{ k: 'place', nook: 'nook:forest.tube-voice', state: 'plugged' }] } ] },
      { id: 'race', do: 'wait', at: 'place:forest.long-tube', n: 4, hint: '退開一點，聽它跑。', say: [{ who: 'me', text: ['腳步聲從這頭一路響到那頭。', '「你又輸了！」笑聲停在另一邊的筒口，沒有再響。'] }], after: [{ k: 'place', nook: 'nook:forest.tube-voice', state: 'answered' }], next: 'hand' },
      { id: 'hand', do: 'give', at: 'person:n21', what: 'thing:raw.curl-cap', n: 4, hint: '把蕈拿回攤子。霧安會問的。', say: [{ mood: 5, text: ['你袖子上有樹皮粉。你應了它，是不是。', '那是我哥。比誰先鑽到另一頭，那天我輸了。', '後來沒有再比過。下次換我自己去採。'] }], after: [{ k: 'bond', who: 'person:n21', n: 4 }], next: null },
      { id: 'hush', do: 'give', at: 'person:n21', what: 'thing:raw.curl-cap', n: 4, hint: '把蕈拿回攤子，說谷裡很安靜。', say: [{ text: ['安靜？你塞起來了。……也好，也好。多烤兩串給你。', '那個，你塞得緊嗎？他要是想出來怎麼辦。'] }], after: [{ k: 'bond', who: 'person:n21', n: 1 }, { k: 'give', item: 'thing:food.curl-skewer', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 14 }] },
  { id: 'forest.tenant', kind: 'quest', name: '房客', who: 'person:n478', from: '借殼獸下雨時會換乾的殼。蕨朮把工具用帆布捲著放在谷口，一隻剛生產的借殼獸把它當成新家搬走了。', links: ['quest:forest.tube-name', 'quest:forest.rain-beat', 'thing:raw.borrowed-bark'],
    ask: ['我的工具布自己走掉了。對，走掉。四隻腳。', '下雨那天在捲皮谷。你去把它追回來，鎚子算你半根。'], why: '明天要上工，沒有鑿子他得跟隊上低頭借。', turn: '工具布裡住進了一家四口，鑿子被拿去擋風。', snag: 'beast', plight: 'busy', board: 'place:town.rootgate', drop: '行，我用手挖。',
    beats: [
      { id: 'track', do: 'search', at: { near: 'place:forest.skin-mouth', r: 40 }, when: { weather: ['rain'] }, hint: '下雨天到捲皮谷口，找一捲會走路的帆布。', say: [{ who: 'me', text: ['雨打在空筒上，整座谷像有人在敲門。', '一捲帆布從你腳邊走過去，鎚柄拖在後面。'] }], next: 'home' },
      { id: 'home', do: 'look', at: 'place:forest.long-tube', hint: '跟著它，看它停在哪裡。', say: [{ who: 'me', text: ['它鑽進最長的筒子，停在乾的地方，抖了抖。', '裡面探出三個小鼻子。鑿子排成一排，擋著風。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:forest.long-tube', hint: '大的那隻看著你，沒有躲，也沒有讓。', next: [
        { id: 'trade', pick: '拿一塊好樹皮跟牠換', to: 'swap' }, { id: 'leave', pick: '只把工具抽走，布留給牠們', to: 'tell' } ] },
      { id: 'swap', do: 'give', at: 'place:forest.long-tube', what: 'thing:raw.walker-bark', hint: '密林的走樹皮夠大、夠乾。放到牠面前。', say: [{ who: 'me', text: ['牠繞著樹皮走了三圈，敲敲，鑽進去試了試。', '小的一隻一隻搬過去。最後，牠把鎚子推出來還你。'] }], after: [{ k: 'bond', who: 'person:n478', n: 2 }, { k: 'give', item: 'thing:raw.borrowed-bark', n: 1 }], next: null },
      { id: 'tell', do: 'talk', at: 'person:n478', hint: '把工具還給蕨朮。布的事，你自己跟他說。', say: [{ text: ['布呢？', '三隻？……那塊布我太太縫的，裡面還墊了絨。', '哼。很會挑嘛。'] }], after: [{ k: 'place', nook: 'nook:forest.walking-roll', state: 'den' }, { k: 'bond', who: 'person:n478', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 16 }] },
  { id: 'forest.other-half', kind: 'quest', name: '倒下的不是它', who: 'person:n289', from: '斷柱真正的上半截在獨牙頂上，兩邊隔著整座城。那根柱子曾經是背城的獸停下來時繫繩子用的，牠走的時候扯斷了，帶著半截走了一段，放在獨牙上。', links: ['quest:forest.two-knocks', 'quest:meadow.half-way', 'place:circle', 'place:broken'],
    ask: ['斷柱的兩截，斷口對不起來。我量過三次。', '誰願意幫我找它真正的另一半？我守著營地，走不遠。'], why: '她在遺跡待了太久，想確定自己不是在看一堆沒有關係的石頭。', turn: '另一半在獨牙頂上，沒有人搬得上去的地方。', snag: 'height', plight: 'stubborn', board: 'place:camp2', drop: '不要緊。它等得比我久。',
    beats: [
      { id: 'measure', do: 'look', at: 'place:broken', need: [{ has: 'thing:tool.growth-cord' }], hint: '兩尺半有賣量身繩。帶一條，到根門東北的斷柱量它多粗。', say: [{ who: 'me', text: ['繩子繞一圈，打個結。', '柱子上有一道斜斜的凹槽，像有人長年拿它繫繩子。'] }], next: 'top' },
      { id: 'top', do: 'look', at: 'place:fang', need: [{ has: 'thing:tool.growth-cord' }], hint: '聽說南邊獨牙的頂上，也有半截石柱。帶繩子上去比。', say: [{ who: 'me', text: ['繩結碰到繩結。凹槽也接上了。', '你往下看。四面都是直的。誰把它搬上來的？'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n289', hint: '櫟鈴把遺跡的圖攤開，筆遞給你。', next: [
        { id: 'draw', pick: '在圖的最南邊，畫上另外半截', to: null, say: [{ text: ['一半在北邊，一半在南邊，中間是一整座城。', '……那它斷掉的時候，城還不在。'] }], after: [{ k: 'bond', who: 'person:n289', n: 2 }, { k: 'talk', rumor: 'rumor:wild.high-half' }] },
        { id: 'groove', pick: '先不畫。把那道凹槽描給她看', to: null, say: [{ text: ['繫繩子磨的。磨這麼深。', '什麼東西，要用一根柱子來繫？', '今晚不用睡了。藤你拿去，我剛剛扯下來的。'] }], after: [{ k: 'bond', who: 'person:n289', n: 3 }, { k: 'give', item: 'thing:raw.pillar-ivy', n: 3 }] } ] },
    ], after: [{ k: 'pay', n: 26 }] },
  { id: 'forest.seventh-pouch', kind: 'quest', name: '沒有人的那個袋子', who: 'person:n321', from: '第七個袋子是遠征隊一名隊員留在帳口的，說「它滅了再叫醒我」。它跟髓門裡的心跳同一個拍子，四十幾紋沒有滅過。', links: ['quest:meadow.goat-words', 'legend:a.knock-back', 'gear:charms.lamp-pouch'],
    ask: ['我們營地六個人，帳口掛了七個袋子。', '袋子滅了，就要去叫醒那個人。可是第七個，不知道該叫醒誰。'], why: '她怕哪天第七個滅了，而沒有人知道該去哪裡叫人。', turn: '第七個袋子跟著山上那扇門一起亮。', snag: 'crowd', plight: 'busy', board: 'place:camp3', drop: '好，那我睡淺一點。',
    beats: [
      { id: 'watch', do: 'guard', at: 'place:camp3', n: 10, when: { hour: [20, 5] }, hint: '夜裡到髓道營地，坐在帳口看那七個袋子。', say: [{ who: 'me', text: ['六個袋子一明一暗，跟著睡著的人。', '第七個慢得多。你以為它滅了，它才又亮。'] }], next: 'stitch' },
      { id: 'stitch', do: 'look', at: 'place:camp3', hint: '翻過來，看它的針腳。', say: [{ who: 'me', text: ['布都褪色了，角落繡著三圈紋。', '別的袋口朝火堆，只有它朝著山上。'] }], next: 'door' },
      { id: 'door', do: 'go', at: 'place:pith', when: { hour: [20, 5] }, hint: '帶著它上山，走到髓門前面。', say: [{ who: 'me', text: ['門縫裡的琥珀亮了一下。', '你手上的袋子，也在同一下亮了。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:pith', hint: '門上有一個舊鉤子，剛好掛得下一個袋子。', next: [
        { id: 'hang', pick: '掛上去', to: null, say: [{ who: 'me', text: ['門縫亮了很久才暗下去，比剛才都久。', '你下山的時候沒有回頭。背後又亮了一次。'] }], after: [{ k: 'place', nook: 'nook:forest.seventh-pouch', state: 'door' }, { k: 'talk', rumor: 'rumor:wild.door-pulse' }] },
        { id: 'keep', pick: '帶回營地，掛回原來的位子', to: null, say: [{ text: ['門在的那邊也有人醒著，是嗎。', '那就掛著吧。守夜的人看著它，比較不睏。', '我照它的針腳縫了一個，給你。'] }], after: [{ k: 'bond', who: 'person:n321', n: 3 }, { k: 'give', item: 'gear:charms.lamp-pouch', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 26 }] },
  { id: 'forest.count-for-me', kind: 'quest', name: '替我數完', who: 'person:n287', from: '榛安和葉尾年輕時約好：一個留在城裡，一個上高地，每紋各丟一顆石頭到最近的井裡，沒丟就是出事了。三口井通到同一個地方。榛安還在丟，已經忘了為什麼。第三堆不是石頭，是鹽，那是另一件事。', links: ['quest:river.salt-hull', 'legend:b.high-well', 'person:n449'],
    ask: ['我每紋丟一顆石頭到林井裡，等它的聲音。', '每次數到一半，我就去澆花了。你替我數完好不好？'], why: '他隱約記得這件事跟誰有關，怕忘記的是很重要的人。', turn: '另一口井底下也有一堆石頭，跟他的一樣多。', snag: 'distance', plight: 'forgetful', board: 'place:town.park', drop: '喔。……我剛剛說要你做什麼？',
    beats: [
      { id: 'drop', do: 'wait', at: 'place:wellA', n: 5, hint: '到林井邊丟一顆石頭，趴在井欄上開始數。', say: [{ who: 'me', text: ['五十。六十。七十。', '很悶的一聲。它掉在很多石頭中間。'] }], next: 'below' },
      { id: 'below', do: 'go', at: 'place:under', hint: '聲音停在井底。跳下去，記得張開葉翼。', say: [{ who: 'me', text: ['底下很大，黑得沒有邊。頭頂只剩三點光。', '遠遠有一片水在發亮。'] }], next: 'heap' },
      { id: 'heap', do: 'look', at: 'place:under', hint: '照著三點光，一處一處找石頭。', say: [{ who: 'me', text: ['林井底下一堆，一紋一顆。', '高井底下也有一堆，一樣多。最上面那顆還沾著紅土。', '草井底下沒有石頭，只有一圈白白的鹽。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:under', hint: '兩堆石頭，隔著一整片黑。', next: [
        { id: 'pair', pick: '把兩堆最新的那兩顆搬到一起', to: 'side' }, { id: 'take', pick: '帶那顆沾紅土的回去給榛安', to: 'home' } ] },
      { id: 'side', do: 'mend', at: 'place:under', hint: '搬到中間，讓它們靠著。', say: [{ who: 'me', text: ['兩顆靠在一起，剛好都不會滾。', '你在旁邊找到一朵發藍光的菇，就讓它照著。'] }], after: [{ k: 'talk', rumor: 'rumor:wild.two-heaps' }, { k: 'give', item: 'thing:raw.low-light', n: 1 }], next: null },
      { id: 'home', do: 'talk', at: 'person:n287', hint: '榛安多半在根鬚園。把石頭放到他手上。', say: [{ mood: 3, text: ['紅土。高地的。', '葉尾！他說上去以後每紋丟一顆，沒丟就是出事了。', '他還在丟。我也還在丟。我只是忘了為什麼。'] }], after: [{ k: 'bond', who: 'person:n287', n: 3 }, { k: 'bond', who: 'person:n449', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 24 }] },
  { id: 'forest.two-knocks', kind: 'quest', name: '兩下是果子', who: 'person:n305', from: '舊環底下就是昨日街。每天傍晚街上那口鐘會輕輕響三下，傳到地面像有人敲。茶雨其實分得出來，一直拿鈴果當藉口。', links: ['quest:forest.seventh-pouch', 'quest:forest.other-half', 'place:old', 'legend:a.thirteenth'],
    ask: ['鈴果掉下來會響兩下。我被嚇過七次，現在是專家了。', '你陪我守一輪。兩下是果子，三下……三下你就叫我。'], why: '他早就聽過三下，沒有人信，需要第二個人也聽到。', turn: '響了三下，樹上的果子一顆都沒有少。', snag: 'silence', plight: 'proud', board: 'place:camp2', drop: '行，專家自己守。燈留著，謝謝。',
    beats: [
      { id: 'watch', do: 'guard', at: 'place:camp2', n: 8, when: { hour: [16, 22] }, hint: '傍晚到舊環營地，跟茶雨背靠背坐著。', say: [{ who: 'me', text: ['咚、咚。果子。', '咚、咚。果子。茶雨睡著了，頭還跟著點。'] }], next: 'third' },
      { id: 'third', do: 'listen', at: 'place:camp2', when: { hour: [16, 23] }, hint: '又來了。這次數清楚。', say: [{ who: 'me', text: ['咚、咚——咚。', '聲音從地底下來的。樹上的果子一顆都沒少。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:camp2', hint: '茶雨睡得正熟。舊環就在北邊，石柱黑黑的。', next: [
        { id: 'wake', pick: '搖醒茶雨', to: null, say: [{ text: ['三下？你確定是三下？', '我們去！……你站前面。我在後面負責確定。', '簿子上我就寫一個字：「有」。'] }], after: [{ k: 'bond', who: 'person:n305', n: 3 }, { k: 'talk', rumor: 'rumor:wild.third-sound' }] },
        { id: 'alone', pick: '讓他睡，自己走去舊環', to: 'warm' } ] },
      { id: 'warm', do: 'look', at: 'place:circle', hint: '石柱中間的地面，好像比別的地方乾。', say: [{ who: 'me', text: ['手貼上去，是溫的。', '底下又敲了三下。然後停著，像在等。'] }], next: 'reply' },
      { id: 'reply', do: 'try', how: 'knock', at: 'place:circle', hint: '敲回去。', say: [{ who: 'me', text: ['隔了很久，底下回了一下。很輕。', '坡上那片屋瓦底下，有扇窗子晃了晃。'] }], after: [{ k: 'give', item: 'thing:raw.bellfruit', n: 3 }], next: null },
    ], after: [{ k: 'pay', n: 18 }] },
  { id: 'forest.orange-move', kind: 'quest', name: '輪到橘色', who: 'person:n438', from: '昨日街下棋的兩個人是槐線與杉影各自的祖先。「祖傳開局」就是那盤沒下完的棋的前八步，一代教一代，沒有人知道它出自哪裡。', links: ['quest:forest.too-well-hidden', 'quest:wheat.thumb', 'thing:keep.orange-piece'],
    ask: ['聽說地底下那條街，有一盤沒下完的棋。', '去看橘色走到哪。走得爛也要跟我講，我受得住。'], why: '他家一直拿橘色，從來沒有贏過杉影家。', turn: '那盤棋開頭的八步，就是兩家祖傳的開局。', snag: 'too-late', plight: 'rivalrous', drop: '那就別看。反正一定是杉影那種下法，拖拖拉拉。',
    beats: [
      { id: 'table', do: 'go', at: 'place:old', hint: '舊環再往北，屋瓦鋪在草地上。從閣樓的窗下去。', say: [{ who: 'me', text: ['街上有張小桌子，兩把椅子。', '一把拉開著，一把靠得很整齊。'] }], next: 'board' },
      { id: 'board', do: 'look', at: 'place:old', hint: '看棋盤。輪到誰？', say: [{ who: 'me', text: ['輪到橘色。再兩步就贏了。', '開頭那八步你看過。舊根里的棋桌上，每天都有人這樣開。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:old', hint: '橘色那邊的椅子是拉開的。', next: [
        { id: 'move', pick: '坐下來，替橘色走完那兩步', to: 'won' }, { id: 'copy', pick: '不碰它，把整盤棋抄在手心帶回去', to: 'rival' } ] },
      { id: 'won', do: 'talk', at: 'person:n438', hint: '回舊根里，跟槐線說橘色贏了。', say: [{ text: ['贏了？你走的？', '好。好啊。我們家總算贏了一盤。', '……那以後呢？贏了是不是就沒了？'] }], after: [{ k: 'bond', who: 'person:n438', n: 1 }, { k: 'give', item: 'thing:keep.orange-piece', n: 1 }], next: null },
      { id: 'rival', do: 'talk', at: 'person:n326', hint: '回舊根里，先問杉影那八步是跟誰學的。', say: [{ text: ['那八步？我們家祖傳的！不外傳！', '……地底下也有？怎麼可能。那，那桌子朝哪邊？'] }], next: 'play' },
      { id: 'play', do: 'talk', at: 'person:n438', hint: '把手心的棋局給槐線看。', say: [{ text: ['差兩步。這麼近。', '杉影，過來擺。從這裡開始下，一天走一步就好。', '急什麼，都放這麼久了。'] }], after: [{ k: 'bond', who: 'person:n438', n: 3 }, { k: 'bond', who: 'person:n326', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 20 }] },
  { id: 'forest.too-well-hidden', kind: 'quest', name: '躲得太好', who: 'person:n60', from: '石朮很少有人找他玩。他發現只要躲得夠好，就會有人一直找他，所以準備了坐墊和點心，在樹上看木線找了一下午。', links: ['quest:forest.orange-move', 'quest:wheat.two-pies', 'place:mother'],
    ask: ['石朮躲得太好了。我數到四百，找到現在。', '你可以一起找嗎？不可以用猜的，要真的找。'], why: '他怕石朮是回家了，怕這個遊戲早就只剩他一個人在玩。', turn: '石朮一直在樹上看著他們找。', snag: 'missing', plight: 'child', drop: '好。我再數一次四百。',
    beats: [
      { id: 'hear', do: 'listen', at: { near: 'place:town.forestgate', r: 40 }, hint: '林門外。先別跑，站著聽一下。', say: [{ who: 'me', text: ['葉子動了一下。', '有人摀著嘴在笑，笑完又小小聲嘆了一口氣。'] }], next: 'hole' },
      { id: 'hole', do: 'search', at: { near: 'place:town.forestgate', r: 60 }, hint: '往母根那邊找，翻蕨葉，看樹洞。', say: [{ who: 'me', text: ['樹洞裡有坐墊、半塊餅、一本畫到一半的本子。', '畫的都是木線找人的背影，二十幾張。'] }], next: 'shoes' },
      { id: 'shoes', do: 'choose', at: { near: 'place:town.forestgate', r: 60 }, hint: '頭頂的樹枝上有一雙鞋，晃啊晃的。', next: [
        { id: 'yield', pick: '大聲喊：「認輸！你贏了！」', to: null, say: [{ who: 'person:n108', text: ['……真的？是你們找不到喔？', '那明天換我找。我會找很久很久。'] }], after: [{ k: 'bond', who: 'person:n108', n: 2 }, { k: 'bond', who: 'person:n60', n: 1 }] },
        { id: 'play', pick: '找個地方你也躲起來，換他來找', to: 'more' } ] },
      { id: 'more', do: 'wait', at: { near: 'place:town.forestgate', r: 60 }, n: 6, hint: '鑽進那個樹洞，坐上他的坐墊，別出聲。', say: [{ who: 'person:n108', mood: 2, text: ['那是我的洞！你怎麼可以用我的洞！', '好，換我找！你再躲一次！躲難一點！'] }, { mood: 5, text: ['我數了四百，結果變成兩個都不見。', '你是來陪我找的。你怎麼也躲起來了。'] }], after: [{ k: 'bond', who: 'person:n108', n: 4 }, { k: 'bond', who: 'person:n60', n: -2 }, { k: 'give', item: 'thing:eggs', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 3 }] },
  { id: 'forest.gathered-down', kind: 'quest', name: '撿來的絨', who: 'person:n13', from: '苔窩的母狼把換下來的底絨留給還沒睜眼的小狼當被子。栗根以為那是沒人要的。', links: ['quest:meadow.seven-snares', 'recipe:smith.wolf-lining', 'gear:charms.husk-pouch'],
    ask: ['落葉巷下個輪月要多一個孩子，我想縫件小襖。', '狼窩口有換下來的底絨，等牠們出門再去撿，別動劍喔。'], why: '她自己的孩子小時候沒有穿暖，她一直記著。', turn: '那堆絨底下睡著一隻小狼。', snag: 'foe', plight: 'hopeful', board: 'place:b365', drop: '不勉強。我拿舊棉襖拆一拆也行。',
    beats: [
      { id: 'hide', do: 'wait', at: { near: 'place:den.moss', r: 45 }, n: 6, when: { hour: [19, 24] }, hint: '林中營地南邊的狼窩。入夜後趴低，等牠們出門。', say: [{ who: 'me', text: ['三隻狼從你旁邊過去，最後一隻停下來聞了聞。', '牠也走了。窩口的石頭上有一大團絨。'] }], next: 'down' },
      { id: 'down', do: 'take', at: 'place:den.moss', what: 'thing:raw.wolf-down', n: 4, hint: '手腳輕一點，把絨抱起來。', say: [{ who: 'me', text: ['又厚又暖，抱了滿懷。', '底下有個東西打了個噴嚏。'] }], next: 'pup' },
      { id: 'pup', do: 'choose', at: 'place:den.moss', hint: '巴掌大的小狼，眼睛還沒開，鼻子在找被子。', next: [
        { id: 'half', pick: '放回一半，把牠蓋好', to: 'cover' }, { id: 'all', pick: '全部抱走。巷子裡那個孩子也會冷', to: 'mother' } ] },
      { id: 'cover', do: 'give', at: 'place:den.moss', what: 'thing:raw.wolf-down', n: 2, hint: '把絨塞回牠旁邊。', say: [{ who: 'me', text: ['牠把鼻子埋進去，又睡了。', '你退出來時，石頭上坐著一隻大的。牠看著你走遠，沒有叫。'] }], next: 'socks' },
      { id: 'socks', do: 'give', at: 'person:n13', what: 'thing:raw.wolf-down', n: 2, hint: '把剩下的絨拿回補丁鋪。', say: [{ text: ['只夠做雙襪子？', '襪子好啊。孩子都是先長腳的。'] }], after: [{ k: 'bond', who: 'person:n13', n: 3 }, { k: 'give', item: 'gear:charms.husk-pouch', n: 1 }], next: null },
      { id: 'mother', do: 'fight', what: 'foe:wolf', n: 1, hint: '母狼折回來了，站在你跟小狼中間。', say: [{ who: 'me', text: ['牠沒有追你。牠鑽回窩裡，用自己圍成一圈。'] }], next: 'coat' },
      { id: 'coat', do: 'give', at: 'person:n13', what: 'thing:raw.wolf-down', n: 4, hint: '把絨全部交給栗根。', say: [{ text: ['這麼多！連帽子都夠了。', '……這撮有奶味。你從哪裡拿的？'] }], after: [{ k: 'bond', who: 'person:n13', n: 1 }, { k: 'pay', n: 8 }], next: null },
    ], after: [{ k: 'pay', n: 14 }] },
  { id: 'forest.rain-beat', kind: 'quest', name: '下雨的谷', who: 'person:n276', from: '露蜜和豆根在同一個營地，下雨時各自偷偷去谷的一頭拍筒子，都以為是谷在回應自己。', links: ['quest:forest.tenant', 'quest:forest.hammock', 'person:n225', 'tune:tunes.rain-tubes'],
    ask: ['下雨的時候，捲皮谷會跟我打拍子！我拍三下，它就回三下！', '豆根笑我作夢。你去聽，聽完幫我跟她說我沒有！'], why: '她很想有人一起做這件傻事，又怕被笑。', turn: '谷的另一頭真的有人在拍，就是笑她的那個人。', snag: 'weather', plight: 'lonely', board: 'place:camp6', drop: '那我再去拍大聲一點！你在城裡搞不好聽得到！',
    beats: [
      { id: 'rain', do: 'go', at: 'place:forest.skin-mouth', when: { weather: ['rain'] }, hint: '下雨天，出根門往北到捲皮谷口。', say: [{ who: 'me', text: ['雨點打在空筒上，大的低，小的高。', '亂了一會兒，慢慢排成同一個拍子。'] }], next: 'beat' },
      { id: 'beat', do: 'listen', at: 'place:forest.long-tube', when: { weather: ['rain'] }, hint: '走到最長的那個筒子旁邊聽。', say: [{ who: 'me', text: ['咚、咚、答。停一下。咚、咚、答。', '「答」那一下特別準。雨沒有那麼準。'] }], next: 'clap' },
      { id: 'clap', do: 'try', how: 'clap', at: 'place:forest.long-tube', hint: '拍三下手。', say: [{ who: 'me', text: ['筒子的另一頭回了三下，又多送一下。', '你從筒口看過去，那邊露出半頂濕透的帽子。是豆根。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:forest.long-tube', hint: '她還沒看到你。南邊，露蜜也開始拍了。', next: [
        { id: 'join', pick: '站在中間，替兩頭補上空的那一拍', to: null, say: [{ who: 'me', text: ['左邊拍，你拍，右邊拍。', '雨停的時候，兩頭同時喊了一聲好，又同時安靜下來。'] }], after: [{ k: 'bond', who: 'person:n225', n: 2 }, { k: 'bond', who: 'person:n276', n: 1 }, { k: 'talk', rumor: 'rumor:wild.rain-tubes' }] },
        { id: 'meet', pick: '穿過筒子，把豆根帶過來', to: 'both' } ] },
      { id: 'both', do: 'talk', at: 'person:n276', hint: '把豆根推到露蜜面前。', say: [{ mood: 3, text: ['豆根？你笑我作夢，自己跑來拍？', '再拍一次！快點，雨要停了！'] }, { who: 'person:n225', mood: 6, text: ['誰要你拉我過來的。', '我一個人拍得好好的。現在只要下雨，她就來敲我的帳篷。'] }], after: [{ k: 'bond', who: 'person:n276', n: 3 }, { k: 'bond', who: 'person:n225', n: -2 }, { k: 'title', id: 'title:orders.rain-clapper' }], next: null },
    ], after: [{ k: 'pay', n: 15 }] },
];

export const places: Place[] = [
  { id: 'forest.skin-mouth', name: '捲皮谷口', x: 58, z: -142, r: 12, kind: 'wild', from: '根門正北，滿地樹皮開始的地方。', links: ['quest:forest.tube-name', 'thing:raw.curl-cap', 'place:town.rootgate'] },
  { id: 'forest.long-tube', name: '最長的那個筒子', x: 52, z: -226, r: 14, kind: 'wild', from: '捲皮谷深處，兩頭都走得出來的樹皮筒。', links: ['quest:forest.rain-beat', 'quest:forest.tenant', 'place:camp6'] },
];

export const nooks: Nook[] = [
  { id: 'forest.ribbon-tree', set: 'cloth', fits: ['tree'], zone: ['forest'], rare: 2, from: '綁過布條的樹。有人綁了，隔天就不在原地。', links: ['quest:forest.hammock', 'thing:tool.tree-ribbon', 'legend:b.half-step'],
    verbs: [{ label: '看樹上的布條', say: ['活結，綁得很輕。布條寫著「昨天在石頭左邊」。', '石頭在左邊。'] }], states: { walked: { verbs: [{ label: '看樹上的布條', say: ['布條還在，旁邊的樹也各綁了一條，不知道誰綁的。', '最低的樹枝上掛著一張歌詞，錯的字圈起來了。'] }] } } },
  { id: 'forest.tube-voice', set: 'bell', fits: ['tree', 'path'], zone: ['curl'], rare: 3, from: '筒口掛著小鈴，風一過就像有人跑過去。', links: ['quest:forest.tube-name', 'person:n21', 'place:forest.long-tube'],
    verbs: [{ label: '對著筒口喊一聲', say: ['回來的聲音比你的高一點。', '「快點啦。」你沒有喊這句。'] }], states: { plugged: { verbs: [{ label: '看塞住的筒口', say: ['樹皮塞得很緊，裡面有人在敲。', '敲三下，停一下。不急，像在等人想起來。'] }] }, answered: { verbs: [{ label: '對著筒口喊一聲', say: ['裡面先安靜了一下。', '「換你躲！」然後是一個大人的聲音，喘著說：「等我。」'] }] } } },
  { id: 'forest.walking-roll', set: 'bundle', fits: ['tree', 'root'], zone: ['curl'], rare: 2, from: '石匠們把工具捲起來放在谷口，回頭常常換了位置。', links: ['quest:forest.tenant', 'person:n478', 'thing:raw.borrowed-bark'],
    verbs: [{ label: '打開帆布捲', say: ['你伸手，它往旁邊挪了一點。', '你再伸手，它又挪了一點。你決定先不打開。'] }], states: { den: { verbs: [{ label: '打開帆布捲', say: ['布邊多了一圈新縫的釦子，是從裡面扣的。', '旁邊放著一把特別小的鎚子，綁著字條：「給你們。」'] }] } } },
  { id: 'forest.seventh-pouch', set: 'lantern', fits: ['camp', 'rock'], zone: ['pith'], rare: 3, from: '髓道營地的舊帳口。袋子滅了，就去叫醒那個人。', links: ['quest:forest.seventh-pouch', 'place:camp3', 'place:pith'],
    verbs: [{ label: '看第七個袋子', say: ['亮一下。你數到二十，它才亮第二下。', '袋口朝著山上。'] }], states: { door: { verbs: [{ label: '看空著的鉤子', say: ['第七個鉤子空了。底下有人畫了一支箭頭，往上。', '守夜的人每晚朝那邊看一眼，再回去坐下。'] }] } } },
];
