import type { Quest } from '../kit.ts';

/** 委託・城門與城西。編號以 `gate.` 開頭。 */
export const quests: Quest[] = [
  // 城門這一冊的氣味：出去與回來。前四件給第一天的人，都從餘燈街角開始，不出城。
  { id: 'gate.first-line', kind: 'quest', name: '補一行', who: 'person:azhen', from: '塔門重新打開的那天，一批人在廣場上醒來，手裡握著劍，不記得來處。城裡本來就有揹繩子去爬的登環者，他們有家、有過去；這批新醒的沒有。阿榛那天只顧著數人，簿子上整整一頁都是正字，沒有名字。', links: ['quest:plaza.cloth-goes-round', 'place:town.tablet', 'quest:gate.two-counts', 'legend:a.knock-back'],
    ask: ['塔門打開那天，在廣場醒來的人：', '你們還沒有登記，來找我補一行。', '名字、從哪裡來、要去哪裡。阿榛'], why: '他把那天醒來的人畫成正字，夜裡老是想起那些正字其實都有臉。', turn: '「從哪裡來」那一欄，那天醒來的人整頁都空著，沒有一個人寫得出來。', snag: 'memory', plight: 'busy', board: 'place:town.board', drop: '那我先幫你寫一個「在」。',
    beats: [
      { id: 'saw', do: 'talk', at: 'person:n24', hint: '廣場賣傳話糕的菱歌看到你醒來。先去問她。', say: [{ who: 'person:n24', mood: 3, text: ['你喔？你就躺在我攤子前面，劍抱得比枕頭還緊！', '那天塔轟一聲，關了四十五紋的門自己開了。我再低頭，地上多了一排人！', '問你們哪裡來的，沒有一個講得出來。你呢？講不出來？那要加蔥嗎？'] }], next: 'mark' },
      { id: 'mark', do: 'look', at: 'place:town.square', hint: '菱歌指了指廣場的石板。看看自己醒來的地方。', say: [{ who: 'me', text: ['石板上有一塊沒長苔的印子，剛好一個人躺。再過去還有一排。', '你的鞋底很乾淨，不像走過來的。手心有一道新的繩痕。', '往北看，屋頂後面就是那座塔。你一定在哪裡抓過一條繩子。'] }], next: 'write' },
      { id: 'write', do: 'choose', at: 'person:azhen', hint: '回去找阿榛。來處先空著，他問你要去哪裡。', next: [
        { id: 'tower', pick: '寫「塔」', to: null, say: [{ mood: 6, text: ['塔。好。那天醒來的，來處那欄整頁都空著。', '門關上以前，有一隊人走進去，沒有一個回來。門一開，外面多了你們。', '想知道就上去看。看到門在動，先出來，字可以晚一點寫。'] }], after: [{ k: 'bond', who: 'person:azhen', n: 1 }, { k: 'talk', rumor: 'rumor:city.wake-day' }] },
        { id: 'around', pick: '寫「到處看看」', to: null, say: [{ mood: 1, text: ['沒有人這樣寫過。我幫你留兩行。', '塔你也會看到的，走到哪裡都看得到。那扇門裡面怎樣，還沒有人講得清楚。', '回來的時候，跟我講你看到什麼。'] }], after: [{ k: 'give', item: 'thing:map', n: 1 }, { k: 'bond', who: 'person:azhen', n: 1 }] },
        { id: 'blank', pick: '跟來處一樣，先空著', to: null, say: [{ text: ['空的也算一行，我照樣等你。', '進塔的沒回來，塔開了，你們就在這裡。這兩件事我一直放在一起想。', '這張帶著，想到了再寫。'] }], after: [{ k: 'give', item: 'thing:tool.gate-slip', n: 1 }, { k: 'title', id: 'title:orders.blank-line' }] } ] },
    ], after: [{ k: 'give', item: 'thing:ration', n: 2 }] },
  { id: 'gate.warm-seat', kind: 'quest', name: '那個位子有人', who: 'person:heling', from: '木枝跟你同一天在廣場醒來。他走遍全城，只有餘燈窗邊那個位子擺好了碗筷、拉開了椅子。那是禾鈴替奶奶禾穗留的；禾穗跟著遠征隊進了塔，沒有回來。門打開那天，禾鈴煮了一整鍋湯在門口等。', links: ['story:stories.empty-seat', 'legend:a.last-slot', 'quest:gate.first-line'],
    ask: ['有人坐了我奶奶的位子。', '她四十六紋前走進塔裡，我每天都替她擺碗。', '你跟他一樣是那天醒來的，你去，比較好開口。'], why: '門開那天她以為奶奶會走出來，走出來的卻是一群不認得的人。她氣的是這個。', turn: '坐下的人看過碗底的名字。全城只有這張桌子，像在等一個走丟的人。', snag: 'wrong-person', plight: 'grieving', drop: '算了，我自己去。湯我端了四次，總有一次敢講。',
    beats: [
      { id: 'seat', do: 'look', at: 'place:inn', hint: '進餘燈，看窗邊多擺一副碗筷的那個位子。', say: [{ who: 'me', text: ['有個人坐在那裡，背挺得很直，筷子沒有動。', '碗底刻著「禾穗」。街角的石碑上，也有這個名字。'] }], next: 'ask' },
      { id: 'ask', do: 'talk', at: 'place:inn', what: 'person:n401', hint: '跟那個人說說話。他叫木枝，跟你同一天醒來。', say: [{ who: 'person:n401', text: ['我走了一整天，每張桌子都坐了人。', '只有這張，碗擺好了，椅子也拉開了。', '碗底的名字我看到了。她也忘了怎麼回來嗎？跟我們一樣？'] }], next: 'how' },
      { id: 'how', do: 'choose', at: 'place:inn', hint: '禾鈴在吧台後面，同一個杯子擦了很久。你要怎麼做？', next: [
        { id: 'move', pick: '把椅子推回去，請木枝坐隔壁那張', to: 'bowl' }, { id: 'stay', pick: '拉開對面的椅子，你也坐下', to: 'sit' } ] },
      { id: 'bowl', do: 'talk', at: 'person:heling', hint: '椅子推回原來的角度了。去跟禾鈴說一聲。', say: [{ mood: 5, text: ['他道歉？道了四次？唉唷，這個人。', '再拿一副碗來，擺隔壁。他那副，我明天也擺。', '奶奶那副不動。門都開了，你要是上去，替我看她走到哪裡。'] }], after: [{ k: 'place', nook: 'nook:city.third-bowl', state: 'two' }, { k: 'bond', who: 'person:n401', n: 1 }], next: null },
      { id: 'sit', do: 'try', how: 'sit', at: 'place:inn', hint: '坐下。禾鈴往這邊看過來了。', say: [{ who: 'person:heling', mood: 6, text: ['我叫你去講，你倒坐下了！兩碗，都算你的！', '門開那天我煮了一整鍋。走出來的是你們，沒有她。', '你們上去過的話，總該有人記得她吧？……湯涼了，喝。'] }], after: [{ k: 'bond', who: 'person:heling', n: -1 }, { k: 'bond', who: 'person:n401', n: 3 }, { k: 'give', item: 'thing:food.heling-soup', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 5 }] },
  { id: 'gate.read-aloud', kind: 'quest', name: '念到最後一個', who: 'person:yadou', from: '芽豆會數不會念。大人念到最後一格都會停下來，所以她想找一個不知道要停的人。那時候磨掉名字的人正好提著油壺經過，聽見有人一路念過來，站住了。', links: ['legend:a.last-slot', 'nook:city.worn-slot', 'quest:lamp.say-a-name'],
    ask: ['你會認字對不對！', '石碑上的我只會數，不會念。', '你念給我聽，一個都不可以跳過！'], why: '每個大人念到最後都會看她一眼再停下來，她想知道那裡到底有什麼。', turn: '念到磨掉的那一格，背後有個人跟著停了一拍，然後快步走開。', snag: 'silence', plight: 'child', drop: '你不念，那我自己編喔！',
    beats: [
      { id: 'face', do: 'look', at: 'place:town.tablet', hint: '芽豆站在石碑旁邊等你。先看看上面寫什麼。', say: [{ who: 'me', text: ['「二六六紋，登塔。」底下三十六個名字，一排六個。'] }, { mood: 2, text: ['他們說要爬到最上面，結果門就關起來了！', '過了好久好久，前陣子又自己打開。他們沒有出來，可是地上有你們！', '你去爬的話，幫我看他們在上面幹嘛！'] }], next: 'read' },
      { id: 'read', do: 'try', how: 'point', at: 'place:town.tablet', hint: '一個一個指著念，念到最後一格也要指。', say: [{ mood: 3, text: ['三十三、三十四、三十五。再來呢？再來呢？'] }, { who: 'me', text: ['最後一格磨得很平，手指滑了過去。', '背後有腳步停下來，帶著燈油味。你回頭，巷口沒有人。'] }], next: 'last' },
      { id: 'last', do: 'choose', at: 'person:yadou', hint: '芽豆仰著頭等最後一個。腳步聲還沒走遠。', next: [
        { id: 'chase', pick: '先不念了，追過去看是誰', to: null, say: [{ who: 'me', text: ['石板上有一滴油，還沒乾。往前一滴，再往前一滴。', '到餘燈的後門就沒有了。門是關著的。'] }, { mood: 6, text: ['你跑掉了！說好一個都不可以跳過！', '最後一個我自己念！念什麼，不告訴你！'] }], after: [{ k: 'bond', who: 'person:yadou', n: -1 }, { k: 'talk', rumor: 'rumor:city.oil-jug' }] },
        { id: 'lend', pick: '先借他一個名字：「還沒回來」', to: null, say: [{ mood: 2, text: ['「還沒回來」！四個字！比別人都長！', '我去跟大家說，最後一個叫還沒回來！'] }], after: [{ k: 'bond', who: 'person:yadou', n: 2 }, { k: 'talk', rumor: 'rumor:city.borrowed-name' }] } ] },
    ], after: [{ k: 'give', item: 'thing:raw.bellgrass', n: 1 }, { k: 'give', item: 'thing:raw.dull-bead', n: 2 }] },
  { id: 'gate.walk-beside', kind: 'quest', name: '不用說話', who: 'person:n178', from: '麥丘的眼睛從邊上慢慢暗進來。他想趁還看得見，把從家門到橋頭的路背進腳裡，又不想讓街坊看見他在數步子，所以貼了一張聽起來很怪的紙。', links: ['place:lane.long', 'quest:plaza.staged-quarrel', 'nook:city.corner-knots'],
    ask: ['找一個人，陪我從街角走到橋頭。', '不用扶，不用說話，走慢一點就好。', '麥丘。住餘燈斜對面，門口有兩盆蔥。'], why: '他不想讓女兒知道他已經看不清楚湯滾了沒有。', turn: '他一路在數步子，替以後看不見的自己背路。', snag: 'dark', plight: 'proud', board: 'place:town.board', drop: '紙留著吧。我明天再貼一次，漿糊還有。',
    beats: [
      { id: 'clock', do: 'go', at: 'place:town.clock', hint: '沿長街往東，陪麥丘走到慢一刻鐘樓。', say: [{ text: ['七十四。嗯，鐘樓。', '沒什麼，老人家嘴巴閒不住。你腳步很穩，很好。'] }], next: 'smell' },
      { id: 'smell', do: 'listen', at: 'place:town.square', hint: '廣場人多。站到他旁邊，聽他嘴裡在念什麼。', say: [{ text: ['蕈子在冒煙，是霧安。有人嫌貴，那是杉圓的攤子。', '從這裡偏左一點。再來，腳底會從石頭變成木頭。'] }, { who: 'me', text: ['他說這些話的時候，眼睛是閉著的。'] }], next: 'bridge' },
      { id: 'bridge', do: 'go', at: 'place:town.bridge3', hint: '往東走到橋頭街的橋。', say: [{ mood: 1, text: ['橋欄是涼的。兩百零九步，跟昨天一樣。', '滿流的光，我現在只剩中間這一塊了。', '你看到我女兒，說我是出來散步的。'] }], next: 'way' },
      { id: 'way', do: 'choose', at: 'person:n178', hint: '他想把路背起來。你要怎麼幫他？', next: [
        { id: 'knots', pick: '在每個轉角綁一個繩結，給手認路', to: null, say: [{ mood: 1, text: ['繩結好。別人看了，只當是誰家要晾衣服。', '你綁，我摸。打大一點，天冷我戴手套。'] }], after: [{ k: 'place', nook: 'nook:city.corner-knots', state: 'knotted' }, { k: 'bond', who: 'person:n178', n: 1 }] },
        { id: 'again', pick: '什麼都不綁，跟他約好再走一趟', to: null, say: [{ mood: 2, text: ['再走一趟啊。那下次你走右邊，右邊我還沒背。', '蔥拔兩根去。自己種的，不用跟我客氣。'] }], after: [{ k: 'bond', who: 'person:n178', n: 3 }, { k: 'give', item: 'thing:onion', n: 2 }] } ] },
    ], after: [{ k: 'pay', n: 6 }] },
  // 從這裡開始，紙上寫的跟真正的事會差得比較遠
  { id: 'gate.two-counts', kind: 'quest', name: '兩個數字', who: 'person:azhen', from: '阿榛的登記簿上，出去的比回來的多一個。那天他在門邊睡著了，漏記了一個出去找人的朋友。', links: ['quest:gate.standing-in-line', 'place:town.tablet', 'letter:city.margin-note'],
    ask: ['登記簿的兩個數字對不起來。', '幫我問問那天在門口的人。只是對數字，不用多問。'], why: '他怕是自己那天打瞌睡，漏了一個沒回來的人。', turn: '多出來的那個人，是去替他找另一個人的。', snag: 'shame', plight: 'guilty', board: 'place:town.board', drop: '沒關係，我再數一次。',
    beats: [
      { id: 'count', do: 'look', at: 'place:town.tablet', hint: '阿榛說先到石碑旁邊，照簿子把名字對一遍。', say: [{ who: 'me', text: ['三十六個名字，最後一格是磨掉的。', '簿子上這一天，出去七個，回來六個。'] }], next: 'ask' },
      { id: 'ask', do: 'talk', at: 'person:muchuan', hint: '木川那天也在門口。他傍晚以後都在餘燈。', when: { hour: [17, 24] }, say: [{ who: 'person:muchuan', text: ['那天門邊坐著一個守衛，頭一點一點的。', '有個揹兩捆繩子的跑出去，喊了他一聲。他沒抬頭。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:azhen', hint: '回去找阿榛。要怎麼跟他說？', next: [
        { id: 'tell', pick: '把木川看到的告訴他', to: null, say: [{ text: ['……果然是我。', '揹兩捆繩子的，那是去找露丘他們的。', '那一欄我自己補上。你能不能，替我走一趟？'] }], after: [{ k: 'bond', who: 'person:azhen', n: 2 }, { k: 'open', ref: 'quest:gate.the-missing-one' }, { k: 'talk', rumor: 'rumor:wild.two-went' }] },
        { id: 'hide', pick: '說數字對得起來', to: null, say: [{ text: ['是嗎。那就好。', '他把簿子闔上，手在封面上按了很久。'] }], after: [{ k: 'bond', who: 'person:muchuan', n: -1 }, { k: 'place', nook: 'nook:city.gate-ledger', state: 'closed' }] },
      ] },
    ], after: [{ k: 'pay', n: 8 }] },
  { id: 'gate.the-missing-one', kind: 'quest', name: '揹兩捆繩子的人', who: 'person:azhen', from: '那個人沒有歸根。他把繩子綁在一處斷崖上，守著等人回來，不敢離開。', links: ['order:orders.ropes', 'rumor:wild.two-went'],
    ask: ['他往望風營地那邊去了。', '找到繩子，就找得到人。'], why: '阿榛想親口聽那個人罵他。', turn: '找到的人不肯回來，因為他還在等另外兩個。', snag: 'beast', plight: 'hopeful', drop: '……嗯。我換班以後自己去。', need: [{ did: 'quest:gate.two-counts', pick: 'tell' }],
    beats: [
      { id: 'out', do: 'go', at: 'place:camp0', hint: '出草原門，往望風營地走。', say: [{ who: 'me', text: ['火堆旁邊綁著一截紅繩，往坡下拉。'] }], next: 'wolf' },
      { id: 'wolf', do: 'choose', at: { near: 'place:camp0', r: 40 }, hint: '繩子另一頭坐著一隻缺耳的老狼。', next: [
        { id: 'draw', pick: '拔劍，趕牠走', to: 'fight' }, { id: 'sit', pick: '把劍放在地上，坐下來', to: 'still' } ] },
      { id: 'fight', do: 'fight', what: 'foe:wolf', n: 2, hint: '牠叫了同伴來。打退兩隻。', say: [{ who: 'me', text: ['老的那隻沒有動手。牠看了你一眼，走了。'] }], after: [{ k: 'bond', who: 'person:n49', n: -1 }], next: 'found' },
      { id: 'still', do: 'wait', at: { near: 'place:camp0', r: 40 }, n: 20, hint: '別動。看牠想做什麼。', say: [{ who: 'me', text: ['牠咬起繩子，走幾步，回頭等你。'] }], after: [{ k: 'talk', rumor: 'rumor:wild.one-ear' }], next: 'found' },
      { id: 'found', do: 'listen', at: { near: 'place:camp0', r: 60 }, hint: '坡下有人在唱歌，唱得很難聽。循著聲音過去。', say: [{ who: 'person:n49', text: ['唱歌是給下面的人聽的。聽得到，就知道往哪爬。', '跟阿榛說，簿子先別劃掉。'] }], next: 'back' },
      { id: 'back', do: 'talk', at: 'person:azhen', hint: '把話帶回去給阿榛。', say: [{ text: ['他有沒有罵我？', '……沒有啊。那比罵我還難受。'] }], next: null },
    ], after: [{ k: 'pay', n: 26 }, { k: 'title', id: 'title:orders.door-knocker' }, { k: 'open', ref: 'fellow:teams.rope-second' }] },
  { id: 'gate.worn-rope', kind: 'quest', name: '磨細的地方', who: 'person:n50', from: '沒風的夜裡，水井會唱一個很高的音，整條街的杯子跟著響。漁夫苔鹽家最貴的那只就是這樣裂的。他試了很久，發現把一杯水吊到離水面一個人高的地方，聲音就停。他每晚都來，為的是剩下那五只杯子；岩蜜被全家笑了三十紋，他聽過，沒有去說。', links: ['legend:b.high-well', 'legend:b.well-hat', 'place:town.well'],
    ask: ['水井換下來的舊繩子，我全收著，三十二條！', '每一條都磨細在同一個地方。打水的人有高有矮，你說怪不怪？', '你年輕，不怕冷，幫我去守一晚。'], why: '她年輕時半夜聽過杯子自己響，全家說她做夢。她想在還爬得動樓梯的時候贏回來。', turn: '有人每晚讓井閉嘴，只是心疼自己家的杯子。岩蜜被笑了三十紋，他一直都知道。', snag: 'doubt', plight: 'curious', drop: '不守也行。那你坐下，我從第一條繩子開始跟你講。',
    beats: [
      { id: 'hemp', do: 'take', at: 'person:n50', what: 'thing:raw.well-hemp', hint: '去城門區找岩蜜，拿一截舊井繩。', say: [{ mood: 1, text: ['來，摸這段。細得跟老鼠尾巴一樣，對不對？', '這是第三十二條。第一條換下來那時候，我頭髮還是黑的。'] }], next: 'depth' },
      { id: 'depth', do: 'search', at: 'place:town.well', hint: '拿繩子去水井比一比，看磨細的地方有多深。', say: [{ who: 'me', text: ['磨細的那一段，離水面還有一個人高。', '那裡打不到水。有人每次都故意停在那裡。'] }], next: 'night' },
      { id: 'night', do: 'wait', at: 'place:town.well', n: 20, when: { hour: [21, 3] }, hint: '凝時再來，在井邊站一會兒，別出聲。', say: [{ who: 'me', text: ['井裡有一個音，細得像指甲刮過杯口。附近的窗子在抖。'] }, { who: 'person:n109', mood: 4, text: ['噓，讓開，我吊杯子下去它就不唱了。再唱我家又要裂一只！', '岩蜜婆婆？我知道她被笑啊。可是講出去，大家都要來聽，誰賠我杯子？'] }], next: 'who' },
      { id: 'who', do: 'choose', at: 'place:town.well', hint: '苔鹽手上的杯子還沒放下去。井在唱，岩蜜的窗子亮著。', next: [
        { id: 'bring', pick: '按住他的繩子，讓井唱，去扶岩蜜來', to: 'together' },
        { id: 'rope', pick: '讓他吊。明天替井換一條粗繩', to: null, say: [{ who: 'person:n50', mood: 6, text: ['你鼻子紅紅的。你聽到了，對不對？', '聽到了，你還幫他把繩子換粗？', '好啊。第三十三條。我記著。'] }], after: [{ k: 'bond', who: 'person:n109', n: 3 }, { k: 'bond', who: 'person:n50', n: -2 }, { k: 'give', item: 'thing:tool.echo-cup', n: 1 }] } ] },
      { id: 'together', do: 'listen', at: 'place:town.well', when: { hour: [21, 3] }, hint: '凝時扶著岩蜜，在井邊把那個音聽完。', say: [{ who: 'person:n50', mood: 3, text: ['有了。就是這個音！', '三十紋前就是這個音！我媽說我耳朵進水！'] }, { who: 'person:n109', mood: 6, text: ['裂了。你聽，我家那邊，啪，啪。兩只。', '婆婆贏了，恭喜。杯子誰賠？'] }], after: [{ k: 'bond', who: 'person:n50', n: 3 }, { k: 'bond', who: 'person:n109', n: -2 }, { k: 'talk', rumor: 'rumor:city.well-hum' }], next: null },
    ], after: [{ k: 'pay', n: 9 }] },
  { id: 'gate.standing-in-line', kind: 'quest', name: '幫爸爸排隊', who: 'person:n176', from: '石匠櫟遠欠了三家店的錢，跟孩子說去去就回，隔三天就從根門悄悄回城，躲在東牆邊做工，想湊夠了再進家門。四個城門各有一本簿子，從來沒有人把它們擺在一起看。', links: ['quest:gate.two-counts', 'person:azhen', 'rumor:city.four-ledgers'], when: { hour: [5, 14] },
    ask: ['那個，我沒有插隊。', '我在幫我爸爸排。他說他去一下就回來。', '你比較高。你幫我看，他到了沒有？'], why: '他已經想不太起來爸爸的臉，只記得那句「幫我排著」。', turn: '爸爸早就從另一個城門回來了。四個門，四本簿子，沒有人對過。', snag: 'missing', plight: 'child', drop: '沒關係，排隊我會。',
    beats: [
      { id: 'east', do: 'talk', at: 'person:n122', hint: '問問草原門的守衛栗鐘，菱澤的爸爸是哪一天出去的。', say: [{ who: 'person:n122', text: ['石匠櫟遠，揹一把水平尺。出去，有。回來，沒有。', '那個，我只有這一本。別的門，寫別的門的。'] }], next: 'north' },
      { id: 'north', do: 'go', at: 'place:town.rootgate', hint: '草原門的簿子上沒有他。走一趟根門。', next: 'book' },
      { id: 'book', do: 'talk', at: 'person:n74', hint: '請根門的守衛椿蜜翻一翻她的簿子。', say: [{ who: 'person:n74', mood: 7, text: ['有。隔三天，從我們這邊進來的。', '他叫我不用特別去講。我以為，你們都知道。'] }, { who: 'me', need: [{ did: 'quest:gate.two-counts' }], text: ['阿榛那兩個對不起來的數字，說不定也少看了三本。'] }], next: 'dad' },
      { id: 'dad', do: 'talk', at: 'person:n439', hint: '櫟遠在城裡補牆。他看到你，就開始講天氣。', say: [{ who: 'person:n439', mood: 4, text: ['今天石頭很乾，乾得好！你要不要看我新砌的？', '……還在排？我以為他排到吃飯就回家了。', '我想說湊夠錢再進那扇門。門一天比一天重啊，朋友。'] }], next: 'face' },
      { id: 'face', do: 'choose', at: 'person:n439', hint: '他手上的灰一直拍不乾淨。', next: [
        { id: 'now', pick: '拉著他現在就去草原門', to: null, say: [{ who: 'person:n439', mood: 4, text: ['現在？我全身都是灰，他會認不得！'] }, { mood: 2, text: ['是爸爸。', '那個，後面的人可以往前了。我們排到了。'] }], after: [{ k: 'bond', who: 'person:n176', n: 3 }] },
        { id: 'later', pick: '讓他自己選一天，先替他帶一句話', to: null, say: [{ who: 'person:n439', mood: 7, text: ['你跟他說，位子不用佔了，換我來排他的。', '三天。把這面牆的錢領了，我穿乾淨的去。'] }], after: [{ k: 'bond', who: 'person:n439', n: 2 }, { k: 'talk', rumor: 'rumor:city.four-ledgers' }] } ] },
    ], after: [{ k: 'pay', n: 11 }, { k: 'bond', who: 'person:azhen', n: 1 }] },
  { id: 'gate.name-in-wall', kind: 'quest', name: '有字的那塊石頭', who: 'person:west.ropewright', from: '木安年輕時偷偷刻了一塊寫著自己名字的石頭，想砌進城牆，結果搬錯堆，封進了西牆巷一戶人家的灶後面。那家的女主人生孩子那天盯著它看，就借了下面那個字，把孩子叫做櫟安。', links: ['place:lane.west-wall', 'nook:city.stove-stone', 'quest:anvil.square-ring'],
    ask: ['找一塊石頭。巴掌大，背面有字。', '在誰家我知道，在哪面牆我也知道。字還在不在，我不知道。', '別問我為什麼不自己去。'], why: '他砌了一輩子牆，沒有一面寫著他。唯一寫了的那塊，封在別人家煮飯的地方。', turn: '那家人早就發現了，連孩子的名字都是跟那塊石頭借的。', snag: 'shame', plight: 'old', drop: '不去就不去。牆站得比你久。',
    beats: [
      { id: 'feel', do: 'search', at: 'place:lane.west-wall', hint: '沿西牆巷的牆根摸過去，找灰縫最細的那一戶。', say: [{ who: 'me', text: ['有一戶的灰縫細得像用筆畫的。木安的手藝。', '牆是溫的。裡面有人在煮飯。'] }], next: 'supper' },
      { id: 'supper', do: 'listen', at: { near: 'place:lane.west-wall', r: 25 }, hint: '那戶的窗子開著一條縫。聽聽裡面在說什麼。', say: [{ who: 'me', text: ['「灶後面那個字念什麼？」「安。」「誰的安？」', '「你的。生你那天，我痛得只看得見它。」'] }], next: 'kid' },
      { id: 'kid', do: 'talk', at: 'person:n112', hint: '那家的孩子櫟安出來倒水，在門口看你。', say: [{ who: 'person:n112', mood: 7, text: ['你、你也知道那塊石頭嗎？', '它有兩個字。上面那個是木，我媽說太重了，沒有借。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:west.ropewright', hint: '木安假裝在看牆。要怎麼回他？', next: [
        { id: 'tell', pick: '把那塊石頭的灰縫刮開，讓他自己去補', to: null, say: [{ mood: 6, text: ['誰刮的？口子歪成這樣，我砌了一輩子沒見過。', '我去補的時候，那家在喊孩子吃飯。喊什麼「安」。', '字還在。縫我重勾了。你下次再刮，我拿你去填。'] }], after: [{ k: 'place', nook: 'nook:city.stove-stone', state: 'swept' }, { k: 'bond', who: 'person:west.ropewright', n: 3 }] },
        { id: 'bring', pick: '牽著櫟安，帶來看他砌牆', to: null, say: [{ mood: 6, text: ['小鬼，手別放那裡。放這裡。', '摸得到涼的那一面？嗯。那一面朝北。', '再摸一塊。今天剛好缺人遞石頭。'] }], after: [{ k: 'bond', who: 'person:n112', n: 3 }, { k: 'give', item: 'gear:wear.mason-mitts', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 8 }] },
  { id: 'gate.voice-in-fog', kind: 'quest', name: '先別應', who: 'person:n474', from: '霧天，草原門外的老根會把前一天有人喊過的話再放一次。木頭記得聲音，不記得是誰喊的。棉川上次聽見有人求救，應了一聲，真正迷路的人循著他的聲音走反了，在外面多待了一夜。', links: ['quest:gate.slipped-spear', 'quest:plaza.borrowed-story', 'legend:a.mirror-hand', 'legend:a.knock-back', 'rumor:wild.fog-voice'], when: { weather: ['fog'] },
    ask: ['霧這麼重，陪我站一班好不好？我有帶餅。', '等一下門外要是有人喊你，先別應。', '上次我應了，害一個人多走了一整晚。'], why: '他分不出哪一聲是現在的，哪一聲是昨天的，又不敢跟隊長說。', turn: '霧裡喊你名字的，是你自己昨天的聲音。', snag: 'weather', plight: 'afraid', drop: '好，那你回去把門關好。餅拿著。',
    beats: [
      { id: 'stand', do: 'guard', at: 'place:town.meadowgate', n: 15, when: { weather: ['fog'] }, hint: '起霧的時候，到草原門陪棉川站一班。', say: [{ who: 'me', text: ['霧貼到鼻尖。門燈只照得到自己的手。'] }, { mood: 1, text: ['餅掰一半給你。聽，來了。'] }], next: 'hear' },
      { id: 'hear', do: 'listen', at: 'place:town.meadowgate', when: { weather: ['fog'] }, hint: '有人在喊。先別應，仔細聽。', say: [{ who: 'me', text: ['有人喊你的名字。聲音很熟，熟得不對勁。', '那是你自己。', '再遠一點，還有人在敲東西。兩下，停，兩下。'] }], next: 'which' },
      { id: 'which', do: 'choose', at: 'place:town.meadowgate', hint: '敲擊聲忽左忽右。怎麼讓那個人找到門？', next: [
        { id: 'light', pick: '不出聲，把燈舉高', to: 'raise' }, { id: 'echo', pick: '照他的節奏，敲門框回去', to: 'knock' } ] },
      { id: 'raise', do: 'try', how: 'raise', at: 'place:town.meadowgate', hint: '把手舉高，讓燈離開霧最濃的那一層。', say: [{ who: 'person:n363', mood: 5, text: ['燈！我看到燈了！', '有個聲音一直叫我往回走。我差一點就聽他的了。'] }], after: [{ k: 'bond', who: 'person:n363', n: 2 }, { k: 'talk', rumor: 'rumor:wild.fog-voice' }], next: null },
      { id: 'knock', do: 'try', how: 'knock', at: 'place:town.meadowgate', hint: '敲兩下，停一下，再兩下。', say: [{ who: 'me', text: ['外面停了一下，然後越敲越快，直直往門口來。', '先走出霧的是一隻缺了半邊耳朵的狼。牠看看燈，坐下了。', '送貨員抓著牠的鬃毛跟在後面，還閉著眼睛。'] }], after: [{ k: 'bond', who: 'person:n474', n: 2 }, { k: 'talk', rumor: 'rumor:wild.one-ear' }], next: null },
    ], after: [{ k: 'pay', n: 12 }, { k: 'give', item: 'thing:ration', n: 1 }] },
  { id: 'gate.slipped-spear', kind: 'quest', name: '矛又飛了', who: 'person:n229', from: '規定每五天上一次油，柚安覺得天天上比較勤快，矛桿滑得像魚。這是他這一紋第三次把矛甩出去，前兩次他都說是借給人了。', links: ['quest:gate.voice-in-fog', 'thing:tool.blade-oil', 'person:n16', 'place:town.meadowgate'],
    ask: ['看什麼看，沒看過守衛空手？', '我的矛插在外面，膝蓋拱那邊。你出去，拔起來，拿回來。', '不准喊，不准笑，不准跟棉川說。'], why: '隊長說再丟一次，就讓他回去守糧倉，守一紋。', turn: '圍著矛的狼沒有要攔人，牠們在舔矛桿上的灰麥油。', snag: 'beast', plight: 'stubborn', drop: '行，我自己去。你幫我站這裡，手握成這樣，像拿著矛。',
    beats: [
      { id: 'knee', do: 'go', at: 'place:knee', hint: '出草原門往東北，矛插在膝蓋拱附近。', say: [{ who: 'me', text: ['矛桿亮得滴油。兩隻狼圍著它，一隻扶著，一隻在舔。'] }], next: 'how' },
      { id: 'how', do: 'choose', at: 'place:knee', hint: '牠們舔得很專心，還沒看你。', next: [
        { id: 'draw', pick: '拔劍，把牠們趕開', to: 'chase' }, { id: 'trade', pick: '拿灰麥餅去換', to: 'feed' } ] },
      { id: 'chase', do: 'fight', what: 'foe:wolf', n: 2, hint: '打退那兩隻狼。', say: [{ who: 'me', text: ['狼退到草裡，還在舔嘴。', '矛桿上的牙印很淺，牠們真的只是嘴饞。'] }], after: [{ k: 'give', item: 'thing:mane', n: 2 }], next: 'pull' },
      { id: 'feed', do: 'give', at: 'place:knee', what: 'thing:ration', n: 2, hint: '把兩塊灰麥餅放在草上，退後三步。', say: [{ who: 'me', text: ['狼看看餅，看看矛，想了很久。', '牠們各叼一塊，走之前又回頭舔了一口。'] }], after: [{ k: 'give', item: 'thing:raw.wolf-down', n: 2 }, { k: 'talk', rumor: 'rumor:wild.oil-thieves' }], next: 'pull' },
      { id: 'pull', do: 'search', at: 'place:knee', hint: '把矛拔起來。', say: [{ who: 'me', text: ['矛拔出來了。下一刻，它又從你手裡飛出去五步遠。', '你現在比較懂柚安了。'] }], next: 'back' },
      { id: 'back', do: 'talk', at: 'person:n229', hint: '用衣角包著矛，帶回去給柚安。', say: [{ mood: 6, text: ['有人看到嗎？狼？狼不算人。', '五天一次？誰規定的？那我前面上的都算什麼？', '剩半罐你拿走，省得我手癢。'] }], next: null },
    ], after: [{ k: 'pay', n: 15 }, { k: 'give', item: 'thing:tool.blade-oil', n: 1 }, { k: 'bond', who: 'person:n229', n: 1 }] },
  { id: 'gate.hat-knot', kind: 'quest', name: '帽帶的結', who: 'person:zhudan', from: '風把草帽吹進密林的林井，帽子順著底下的水走，有時候從高地那口井浮上來。高井旁的石匠撈到就換條帶子，託進城的人帶回。沒有一個經手的人知道帽子走的是哪一條路。', links: ['quest:plaza.egg-cart', 'quest:lamp.no-address', 'legend:b.well-hat', 'place:wellB', 'quest:gate.worn-rope'],
    ask: ['那頂草帽找到了！找到三次了！', '風收走，隔天又掛在我推車上。乾的，帽帶還打了別人的結。', '我一天六箱貨，沒空抓。你去看它到底飛去哪裡。'], why: '他怕還帽子的人哪天會來收錢，他一次都沒有道過謝。', turn: '帽子安穩地放在一口沒人用的井邊，他打的結被解開，疊得整整齊齊。', snag: 'distance', plight: 'curious', drop: '好吧，我再送出去一次，看它第四次認不認得路。',
    beats: [
      { id: 'tie', do: 'mend', at: 'person:zhudan', what: 'thing:ribbon', hint: '買一條青綠緞帶，綁在竹擔的帽子上，打一個你認得的結。', say: [{ mood: 2, text: ['這結好醜！醜才好，全城不會有第二個。', '來，掛車把上。下一陣風就歸它了。'] }], next: 'wind' },
      { id: 'wind', do: 'wait', at: 'place:town.corner', n: 10, when: { weather: ['wind'] }, hint: '等起風的日子，在街角盯著那頂帽子。', say: [{ who: 'me', text: ['帽子離開車把，過了屋頂，往西。', '一次都沒有打轉。像有人在另一頭收線。'] }], next: 'well' },
      { id: 'well', do: 'search', at: 'place:wellA', what: 'thing:keep.wet-hat', hint: '出林門往西北，密林裡有一口沒人用的井。', say: [{ who: 'me', text: ['帽子在井欄上，是濕的。你的緞帶解開了，摺成小方塊壓在旁邊。', '往下看，水在很深的地方慢慢轉。'] }], next: 'after' },
      { id: 'after', do: 'choose', at: 'person:zhudan', hint: '拿著帽子回去找竹擔。', next: [
        { id: 'return', pick: '把帽子還他，在裡面塞一塊灰麥餅再飛', to: 'pack' }, { id: 'keep', pick: '帽子先留在你這裡，你想弄清楚', to: null, say: [{ mood: 1, text: ['拿去拿去！我少一頂帽子，多一箱空位。', '不過你晚上睡覺，它要是自己轉向西邊，你別叫。'] }], after: [{ k: 'bond', who: 'person:zhudan', n: 1 }] } ] },
      { id: 'pack', do: 'give', at: 'person:zhudan', what: 'thing:keep.wet-hat', hint: '把帽子交給竹擔，餅由他出。', say: [{ mood: 2, text: ['包餅給它帶，當它去上工喔！', '也對。人家替我綁了三次帶子，連個餅都沒吃到。'] }], after: [{ k: 'bond', who: 'person:zhudan', n: 3 }, { k: 'talk', rumor: 'rumor:city.hat-post' }], next: null },
    ], after: [{ k: 'pay', n: 16 }] },
  { id: 'gate.stay-awake', kind: 'quest', name: '今晚別讓我睡著', who: 'person:muchuan', from: '三十六人出發那天，走在最後的人在根門外回頭看了一眼。大家說他捨不得城，木川知道他看的是自己手上那杯酒。木川答應替他留著。四十六紋來，那杯酒每晚都被木川喝掉，才不用看它一直滿著。', links: ['quest:plaza.quarter-late', 'legend:a.last-slot', 'quest:gate.warm-seat', 'recipe:cook.bell-tea'],
    ask: ['明天初流，我要去根門站一下。', '每一紋都說要去。每一紋都睡過頭。', '今晚你坐我旁邊。'], why: '那天是他們出發的日子。他怕自己到了那裡，會想起答應過什麼。', turn: '他從來沒有睡過頭。他趴在桌上，眼睛一整夜都是開的。', snag: 'lie', plight: 'guilty', drop: '嗯。那就下一紋。',
    beats: [
      { id: 'brew', do: 'make', what: 'thing:food.bell-tea', hint: '楓錘會泡一種喝了不會睡著的鈴穗茶。跟她學，泡一杯。', say: [{ who: 'person:n17', mood: 1, text: ['給木川的？那多放一撮，他喝什麼都像在喝水。'] }], next: 'cup' },
      { id: 'cup', do: 'give', at: 'person:muchuan', what: 'thing:food.bell-tea', hint: '傍晚以後去餘燈，拿茶換掉木川手上的酒。', when: { hour: [17, 23] }, say: [{ mood: 6, text: ['茶。', '會響。嗯。跟魚漂一樣。'] }], next: 'watch' },
      { id: 'watch', do: 'guard', at: 'place:inn', n: 20, when: { hour: [20, 4] }, hint: '坐在他旁邊，陪到凝時。', say: [{ who: 'me', text: ['他趴下去，肩膀一起一伏，很勻。', '你彎腰撿杯墊，看見他的眼睛。是開著的，一直看著門。'] }], next: 'gate' },
      { id: 'gate', do: 'go', at: 'place:town.rootgate', when: { hour: [4, 8] }, hint: '初流了。陪他走到根門。', say: [{ mood: 5, text: ['他走最後。到那塊石頭，回頭。', '大家說他捨不得。他看的是我手上的酒。', '我說，好，給你留著。'] }], next: 'glass' },
      { id: 'glass', do: 'choose', at: 'person:muchuan', hint: '他從懷裡拿出一小瓶酒，不知道該放哪裡。', next: [
        { id: 'pour', pick: '陪他把酒倒在那塊石頭上', to: null, say: [{ mood: 7, text: ['地喝得比我快。'] }, { who: 'me', text: ['石縫裡亮了一下，是一顆扣子，刻著三圈紋。', '木川看了很久，把它塞進你手裡。'] }], after: [{ k: 'give', item: 'thing:keep.cloak-button', n: 1 }, { k: 'bond', who: 'person:muchuan', n: 2 }] },
        { id: 'keep', pick: '帶回餘燈，倒滿，擺在他旁邊的空位', to: null, say: [{ who: 'person:heling', mood: 0, text: ['這杯誰的？不說？好，那我不收，也不算錢。'] }, { mood: 0, text: ['今晚我喝水。', '也不錯。沒有魚味。'] }], after: [{ k: 'bond', who: 'person:heling', n: 1 }, { k: 'bond', who: 'person:muchuan', n: 3 }] } ] },
    ], after: [{ k: 'give', item: 'thing:driedfish', n: 2 }] },
];
