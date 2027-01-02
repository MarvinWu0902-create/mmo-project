import type { Nook, Place, Quest } from '../kit.ts';

/** 委託・琥珀草原與東邊的路。編號以 `meadow.` 開頭。氣味：路上與等待。走到之後，總看得到下一個想去的地方。 */
export const quests: Quest[] = [
  { id: 'meadow.other-side', kind: 'quest', name: '右邊有什麼', who: 'person:n203', from: '寫信的人一個人走遍了兩條岔路，還是把信寫成在問路，因為他想要有人跟他一起走。栗圓撿到信三紋了，沒有回，也沒有丟。', links: ['quest:meadow.one-pot', 'quest:wheat.cut-string', 'place:camp0'],
    ask: ['撿到一封信。寫的人在岔路走左邊，想知道右邊有什麼。', '我撿到三紋了。每天送貨都經過，每天都沒去看。'], why: '他覺得欠那個寫信的人一個回答，拖得越久越不敢去。', turn: '寫信的人兩邊都去過了，他要的不是答案。', snag: 'doubt', plight: 'curious', board: 'place:camp0', drop: '嗯。那我再放回口袋。這口袋就是放它的。',
    beats: [
      { id: 'fork', do: 'look', at: 'place:wild.split-stump', hint: '草原門出去，小路在一棵劈成兩半的樹頭分開。找他留下的石頭。', say: [{ who: 'me', text: ['路中間疊著三顆石頭，頂上那顆的尖端朝左。', '草底下還蓋著第四顆。'] }], next: 'way' },
      { id: 'way', do: 'choose', at: 'place:wild.split-stump', hint: '左邊的路往望風丘，右邊的往高地。先走哪邊？', next: [
        { id: 'left', pick: '走左邊，看那個人走到哪', to: 'hill', after: [{ k: 'place', nook: 'nook:meadow.fork-stones', state: 'left' }] },
        { id: 'right', pick: '走右邊，替他看一眼', to: 'root', after: [{ k: 'place', nook: 'nook:meadow.fork-stones', state: 'right' }] } ] },
      { id: 'hill', do: 'go', at: 'place:wind', hint: '沿左邊的小路，一直走到丘頂那棵樹。', say: [{ who: 'me', text: ['樹下疊著一樣的三顆石頭。', '最底下那顆刻著：「右邊我後來也去了。有一條根可以走到天上。」'] }], next: 'tell' },
      { id: 'root', do: 'go', at: 'place:cross', hint: '右邊的路旁有條巨根從草裡鑽出來。踩上去一直走。', say: [{ who: 'me', text: ['根上疊著一樣的三顆石頭，苔都長滿了。', '他先走了右邊。最上面那顆，朝著那座只有一棵樹的丘。'] }], next: 'tell' },
      { id: 'tell', do: 'talk', at: 'person:n203', hint: '回望風營地，告訴栗圓你看到的石頭。', say: [{ text: ['所以兩邊他都走過了，還寫信問。', '喔。他想找人一起走吧。', '你明天還出城嗎？我那時候剛好也要送貨。'] }], after: [{ k: 'bond', who: 'person:n203', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 14 }] },
  { id: 'meadow.lamp-ahead', kind: 'quest', name: '走在前面的燈', who: 'person:n362', from: '露火不敢跟人講話，又知道夜裡的路難走。他每晚提著燈走在趕路人前面二十步，把他們一個一個帶到望風營地，自己再躲到黑的地方。', links: ['quest:meadow.other-side', 'thing:tool.bark-lantern', 'rumor:wild.two-went'],
    ask: ['簿子上……沒有這個人。', '每晚有一盞燈出去。沒有回來過。'], why: '他怕自己漏記了一個人，像上次那樣。', turn: '提燈的人每晚都平安回城，走的是沒有守衛的那一邊，就怕有人問他名字。', snag: 'dark', plight: 'afraid', board: 'place:town.meadowgate', drop: '好。那我把燈也算一個人。',
    beats: [
      { id: 'gate', do: 'guard', at: 'place:town.meadowgate', n: 8, when: { hour: [20, 3] }, hint: '入夜後陪苔安站在草原門，看那盞燈。', say: [{ who: 'me', text: ['燈在門外二十步的地方亮起來，停住不動。', '一個趕夜路的販子走出門，燈才往前走。'] }], next: 'follow' },
      { id: 'follow', do: 'go', at: 'place:camp0', when: { hour: [20, 5] }, hint: '跟著燈，看它把人帶到哪裡。', say: [{ who: 'me', text: ['你走快，它也快。你停，它等你。', '看到營地的火光，它就熄了。有人蹲在火照不到的地方。'] }], next: 'who' },
      { id: 'who', do: 'choose', at: 'person:n481', hint: '是露火。他抱著燈，嘴巴動了動，沒有聲音。', next: [
        { id: 'book', pick: '要他跟你回城門，在簿子上記一筆', to: 'entry' }, { id: 'stay', pick: '簿子的事先放著，接手帶下一個人', to: 'next' } ] },
      { id: 'entry', do: 'talk', at: 'person:n362', hint: '帶露火回草原門。苔安把簿子翻到今天那一頁。', say: [{ text: ['名字呢？……不說也沒關係。', '「一盞燈，出。一盞燈，回。」以後每晚來按個手印，數字就對了。'] }, { who: 'me', text: ['露火看看你，又看看那一頁，把燈往背後藏。'] }], after: [{ k: 'bond', who: 'person:n362', n: 3 }, { k: 'bond', who: 'person:n481', n: -2 }, { k: 'talk', rumor: 'rumor:wild.lamp-ahead' }], next: null },
      { id: 'next', do: 'wait', at: 'place:camp0', n: 6, when: { hour: [20, 5] }, hint: '跟他一起等下一個走夜路的人。', say: [{ who: 'me', text: ['又有人從黑裡走出來，朝火堆跑過去，沒有回頭。', '露火把燈塞到你手上，比了比回城的方向。換你了。'] }], after: [{ k: 'bond', who: 'person:n481', n: 3 }, { k: 'give', item: 'thing:tool.bark-lantern', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 14 }] },
  { id: 'meadow.wrong-way-flowers', kind: 'quest', name: '花在看誰', who: 'person:n95', from: '風喉會吸氣。倒向花其實一直朝著最近的一口氣，只是別的地方那口氣剛好就是風。風喉後面通到哪裡，沒有人知道。', links: ['quest:meadow.goodnight', 'quest:wheat.dont-touch', 'legend:b.wind-keeps', 'place:camp0'],
    ask: ['倒向花背著風開，大家都曉得。', '營地後面那一叢偏偏反過來。起風的時候替我看一眼，別摘喔。'], why: '他種了一輩子花，受不了有一叢不照規矩。', turn: '那叢花朝著一道會吸氣的縫。', snag: 'distance', plight: 'stubborn', drop: '好，那我明天再去跟它們講道理。',
    beats: [
      { id: 'patch', do: 'look', at: { near: 'place:camp0', r: 45 }, when: { weather: ['wind'] }, hint: '起風時去望風營地後面的坡，找那叢反過來的花。', say: [{ who: 'me', text: ['整片坡的花都背著風，只有這一叢迎著。', '它們看著的地方，是崖腳一條黑縫。'] }], next: 'crack' },
      { id: 'crack', do: 'go', at: 'place:throat', hint: '迎著花的臉走，走到崖腳那條縫。', say: [{ who: 'me', text: ['草屑和絨毛貼著你的臉飛過去，全都進了縫裡。', '它在吸。'] }], next: 'pipes' },
      { id: 'pipes', do: 'listen', at: 'place:throat', hint: '裡面有一排石管。別出聲，聽它響完。', say: [{ who: 'me', text: ['石管從短的響到長的。', '最後一根響完，停住了。像話到了嘴邊。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:throat', hint: '風還在往裡面走。', next: [
        { id: 'petal', pick: '放一朵倒向花進去', to: 'offer' }, { id: 'block', pick: '用背擋住縫口，看看會怎樣', to: 'stop' } ] },
      { id: 'offer', do: 'give', at: 'place:throat', what: 'thing:raw.wind-flower', hint: '把花舉到縫口，鬆手。', say: [{ who: 'me', text: ['花飛進去，貼在最裡面那根石管上。', '風停了一下，然後輕輕往外吐了一口。暖的。'] }], after: [{ k: 'talk', rumor: 'rumor:wild.throat-breath' }, { k: 'give', item: 'thing:raw.puff-down', n: 3 }], next: null },
      { id: 'stop', do: 'guard', at: 'place:throat', n: 5, hint: '背貼緊，站穩。', say: [{ who: 'me', text: ['衣服鼓起來，耳朵裡嗡嗡響。', '遠遠的坡上，那一叢花垂下了頭。'] }], next: 'back' },
      { id: 'back', do: 'talk', at: 'person:n95', hint: '去跟藍鐘說，花在等誰。', say: [{ text: ['難怪！今早它們站得特別挺，像等了一夜沒等到人。', '下次要擋先講一聲，我好先哄它們。'] }], after: [{ k: 'bond', who: 'person:n95', n: 3 }], next: null },
    ], after: [{ k: 'pay', n: 18 }] },
  { id: 'meadow.one-pot', kind: 'quest', name: '同一個鍋', who: 'person:n123', from: '望風營地和岩下營地本來是一個營地，為了誰洗鍋子吵到分家，把鍋蓋鋸成兩半各拿一片。吵的人早就不在了，兩邊還在吵粥是誰發明的。', links: ['quest:meadow.crooked-nail', 'recipe:cook.camp-porridge', 'place:camp1'],
    ask: ['岩下營地的人說，糊粥是他們先煮的。', '你照我教的煮一碗帶過去。讓他們吃，吃完叫他們道歉。'], why: '她怕自己接手的這一鍋，真的是偷來的。', turn: '兩個營地的半片鍋蓋，合起來是一個。', snag: 'rival', plight: 'rivalrous', board: 'place:camp0', drop: '行，那我自己喝。喝完火氣更大。',
    beats: [
      { id: 'cook', do: 'make', what: 'thing:food.camp-porridge', hint: '跟露籃學煮營地糊粥，在營地的火上煮一碗。', say: [{ text: ['魚頭要放，不放就不叫粥。', '趁熱。過了岩拱就涼一半。'] }], next: 'serve' },
      { id: 'serve', do: 'give', at: 'person:n187', what: 'thing:food.camp-porridge', hint: '端去岩下營地，給最會挑剔的石丘。', say: [{ text: ['嗯。有魚頭。少一撮鹽。嗯。', '跟我們的一模一樣！你看，就是他們抄的！'] }], next: 'lid' },
      { id: 'lid', do: 'look', at: 'place:camp1', hint: '岩下營地的鍋蓋怎麼只有半片？', say: [{ who: 'me', text: ['鋸口很舊，都磨圓了。', '你想起望風營地那口鍋，蓋著的也是半片。'] }], next: 'plan' },
      { id: 'plan', do: 'choose', at: 'place:camp1', hint: '石丘還在數他們抄了幾樣東西。', next: [
        { id: 'fit', pick: '借走半片鍋蓋，帶回去給露籃對', to: 'whole' }, { id: 'arch', pick: '約兩邊的人到膝蓋拱，各端一鍋來', to: 'feast' } ] },
      { id: 'whole', do: 'talk', at: 'person:n123', hint: '把半片鍋蓋放到望風營地的鍋上。', say: [{ text: ['等等。合起來了。', '那以前到底為什麼分開？不要跟我說是洗鍋子。'] }, { who: 'me', text: ['鍋蓋內側刻著一行字，剛好被鋸成兩半：「今天輪到你洗」。'] }], after: [{ k: 'bond', who: 'person:n123', n: 3 }], next: null },
      { id: 'feast', do: 'go', at: 'place:knee', when: { hour: [17, 21] }, hint: '傍晚到膝蓋拱底下等兩邊的人。', say: [{ who: 'me', text: ['兩鍋擺在一起，兩邊的人輪流嫌了一遍。', '最後剩的倒成一鍋，沒有人講得出哪一口是誰的。'] }], after: [{ k: 'bond', who: 'person:n187', n: 2 }, { k: 'bond', who: 'person:n123', n: 1 }, { k: 'give', item: 'thing:food.camp-porridge', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 15 }] },
  { id: 'meadow.seven-snares', kind: 'quest', name: '七個套', who: 'person:n405', from: '斷耳就是被木丘的套索夾掉半邊耳朵的。牠把剩下的套一個一個咬開，叼到窩口排好，讓小狼認得這個東西。', links: ['quest:forest.gathered-down', 'foe:more.one-ear', 'foe:old.far'],
    ask: ['遠丘那邊有七個套，放很久了。去收回來。', '別人放的。我只是剛好知道有七個。'], why: '那是他放的，傷到了誰他心裡有數。', turn: '七個套都被咬開，整整齊齊排在狼窩口。', snag: 'beast', plight: 'guilty', board: 'place:town.rootgate', drop: '……嗯。反正套子自己會爛。會吧。',
    beats: [
      { id: 'find', do: 'search', at: { near: 'place:den.far', r: 45 }, hint: '草原東南的遠丘，沿著獸徑找套子。', say: [{ who: 'me', text: ['第一個木樁上只剩半截繩。第二個也是。', '第七個不用找了。七個都排在窩口，一個挨著一個。'] }], next: 'ear' },
      { id: 'ear', do: 'choose', at: { near: 'place:den.far', r: 30 }, hint: '一隻缺了半邊耳朵的狼，坐在那排套子後面。', next: [
        { id: 'draw', pick: '拔劍，把套子搶回來', to: 'fight' }, { id: 'fish', pick: '放下一個魚頭，退後十步', to: 'feed' } ] },
      { id: 'fight', do: 'fight', what: 'foe:wolf', n: 2, hint: '年輕的先衝上來了。打退兩隻。', say: [{ who: 'me', text: ['缺耳的那隻一直沒有動。', '牠看著你撿，撿一個，眨一下眼。像在點數。'] }], after: [{ k: 'bond', who: 'person:n405', n: -1 }], next: 'back' },
      { id: 'feed', do: 'give', at: { near: 'place:den.far', r: 30 }, what: 'thing:food.fish-head', hint: '包魚頭的紙打開，放在地上，慢慢往後退。', say: [{ who: 'me', text: ['牠沒有吃，把魚頭推給後面一隻小的。', '然後讓開。第七個套裡，還夾著一撮毛。'] }], after: [{ k: 'give', item: 'thing:keep.snapped-snare', n: 1 }], next: 'back' },
      { id: 'back', do: 'talk', at: 'person:n405', hint: '回根門找木丘。', say: [{ text: ['排好的？……七個都在？', '那隻的耳朵，是我。以後那一段我巡，我不帶繩子。'] }], after: [{ k: 'bond', who: 'person:n405', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 18 }] },
  { id: 'meadow.goat-words', kind: 'quest', name: '羊還沒磨完', who: 'person:n110', from: '高地之頂的石板刻過兩層字。上面那層是後來的人蓋上去的禁令，底下是建塔的人留給登塔者的話。岩羊一代一代去磨上面那層。', links: ['quest:forest.seventh-pouch', 'quest:river.fifth-bridge', 'gear:wear.tower-wraps'],
    ask: ['高地之頂有塊平石，刻著字，羊天天去磨角。', '再不抄就沒了。我腳不好，上不去第三層。'], why: '他修路修了一輩子，想在字沒了以前知道那條路通到哪。', turn: '羊磨掉的字底下，還有一行更舊的字。', snag: 'too-late', plight: 'stubborn', board: 'place:town.board', drop: '那就讓羊先讀吧。',
    beats: [
      { id: 'climb', do: 'go', at: 'place:top', hint: '從橫渡根走上高地，第一層、第二層、第三層。', say: [{ who: 'me', text: ['第三層一點風都沒有。', '東邊的年輪壁近得像一面牆。北邊，塔在看你。'] }], next: 'slab' },
      { id: 'slab', do: 'look', at: 'place:top', hint: '找那塊有羊站著的平石。', say: [{ who: 'me', text: ['只剩半行：「往上的路，不」。', '一隻岩羊站在旁邊等，角上都是石粉。'] }], next: 'goat' },
      { id: 'goat', do: 'choose', at: 'place:top', hint: '羊用角敲了敲石板，看你要不要讓開。', next: [
        { id: 'shoo', pick: '把羊趕開，剩下的先抄起來', to: 'copy' }, { id: 'let', pick: '坐下，讓牠磨完', to: 'grind' } ] },
      { id: 'copy', do: 'search', at: 'place:top', hint: '照著淺淺的凹痕，一筆一筆抄。', say: [{ who: 'me', text: ['「往上的路，不准走。」刻得很匆忙，歪歪斜斜。', '羊嘆了一口氣，留下一截角，走了。'] }], after: [{ k: 'give', item: 'thing:raw.shed-horn', n: 1 }, { k: 'bond', who: 'person:n110', n: 2 }], next: 'back' },
      { id: 'grind', do: 'wait', at: 'place:top', n: 8, hint: '等羊磨完最後一個字。', say: [{ who: 'me', text: ['磨平的地方露出另一行，刻得又深又穩：', '「慢慢上，別數。」', '羊舔了舔那行字，走了。'] }], after: [{ k: 'place', nook: 'nook:meadow.goat-slab', state: 'older' }, { k: 'talk', rumor: 'rumor:wild.goat-words' }], next: 'back' },
      { id: 'back', do: 'talk', at: 'person:n110', hint: '回小路上找栗雨，把讀到的唸給他聽。', say: [{ text: ['我以前只心疼字不見了。', '你說牠在等？那牠們到底是在磨，還是在找？'] }], next: null },
    ], after: [{ k: 'pay', n: 22 }] },
  { id: 'meadow.yellow-shoe', kind: 'quest', name: '黃色的那一隻', who: 'person:n10', from: '藍鹽和姊姊小時候偷跑去蜜階拉糖，姊姊一隻鞋被黏住，叫藍鹽別回頭。藍鹽那天也掉了一隻，以為掉在路上。樹脂白天慢慢流，幾十紋把兩隻鞋流到了一起。', links: ['quest:river.fourth-bitter', 'thing:food.taffy', 'place:south'],
    ask: ['我姊姊有一隻鞋留在蜜階，黃的，小小一隻！', '她那時候拉著我跑，一直叫我別回頭。你幫我看它流到哪了？'], why: '姊姊在霜鈴鎮，他一直在等一個去看她的理由。', turn: '黃鞋旁邊還有一隻更小的，是藍鹽自己的。', snag: 'water', plight: 'returning', board: 'place:b299', drop: '沒事沒事！它走得比你慢，跑不掉的！',
    beats: [
      { id: 'foot', do: 'go', at: 'place:meadow.honey-foot', hint: '水門出去往西南，小路走到底，一階一階會發光的地方。', say: [{ who: 'me', text: ['樹脂很慢地往下淌，踩上去腳跟會牽絲。', '裡面嵌著一把湯匙、一頂帽子、一隻紙船。都朝著同一個方向流。'] }], next: 'night' },
      { id: 'night', do: 'look', at: 'place:meadow.honey-foot', when: { hour: [19, 6] }, hint: '等它凝住再走上去，從最底下那一階找起。', say: [{ who: 'me', text: ['黃鞋在最底下。', '旁邊挨著一隻更小的，也是黃的，鞋帶打著同一種結。'] }], next: 'dig' },
      { id: 'dig', do: 'choose', at: 'place:meadow.honey-foot', hint: '兩隻鞋中間只隔一根手指。', next: [
        { id: 'both', pick: '趁凝住，把兩隻一起挖出來', to: 'bring' }, { id: 'leave', pick: '別動它們，回去跟藍鹽說', to: 'tell' } ] },
      { id: 'bring', do: 'talk', at: 'person:n10', hint: '把兩隻鞋帶回麥穗與蜜。', say: [{ mood: 3, text: ['兩隻？小的那隻是我的！我以為掉在路上！', '所以她叫我別回頭……是我的鞋也掉了。'] }, { who: 'me', text: ['藍鹽把兩隻鞋擺在店門口，鞋尖朝北。'] }], after: [{ k: 'bond', who: 'person:n10', n: 3 }, { k: 'give', item: 'thing:food.bitter-toast', n: 2 }], next: null },
      { id: 'tell', do: 'talk', at: 'person:n10', hint: '回麥穗與蜜，跟藍鹽說兩隻鞋的事。', say: [{ text: ['自己走到一起了？走了幾十紋？', '那我還在這裡等什麼！我今晚就熬糖，帶去霜鈴鎮！'] }], after: [{ k: 'place', nook: 'nook:meadow.stuck-shoes', state: 'pair' }, { k: 'stock', item: 'thing:food.taffy', n: 4 }, { k: 'give', item: 'thing:food.taffy', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 17 }] },
  { id: 'meadow.nothing-post', kind: 'quest', name: '站在那裡看什麼', who: 'person:n229', from: '草原上有一小塊草長得比較矮，中間總是溫的，所有的獸都繞開它。從大凝那紋起就有守衛站哨，理由早就沒有人記得。到底是誰坐在那裡，留著不說。', links: ['quest:wheat.bowing-wheat', 'quest:wheat.two-dumplings', 'legend:b.drag-marks'],
    ask: ['門外有個哨，站的是一塊空草地。規矩。不要問我。', '我的湯要涼了。你去站一下，看到什麼都別寫。'], why: '他站那個哨的時候，總覺得旁邊有人，不敢跟隊上說。', turn: '所有的獸走到那塊草前面，都會繞開。', snag: 'rule', plight: 'bored', board: 'place:town.meadowgate', drop: '那湯涼了算你的。',
    beats: [
      { id: 'post', do: 'guard', at: 'place:meadow.short-grass', n: 8, hint: '草原門外偏南，一塊草比較矮的地方。站著別走開。', say: [{ who: 'me', text: ['一群風鬃走過來，到你面前分成兩邊，繞過去，又合起來。', '中間什麼都沒有。'] }], next: 'grass' },
      { id: 'grass', do: 'look', at: 'place:meadow.short-grass', hint: '草為什麼特別矮？', say: [{ who: 'me', text: ['這一圈草是壓平的，中間最平。', '手放上去，溫的。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:meadow.short-grass', hint: '哨位在旁邊三步。', next: [
        { id: 'seat', pick: '坐進那一圈裡', to: 'sit' },
        { id: 'stand', pick: '退回哨位，站直', to: null, say: [{ text: ['你沒踩進去吧？', '我踩過一次。從那次以後，我站得比誰都直。', '湯給你留了一半。別跟人家說是我留的。'] }], after: [{ k: 'bond', who: 'person:n229', n: 3 }, { k: 'give', item: 'thing:food.second-bowl', n: 1 }] } ] },
      { id: 'sit', do: 'try', how: 'sit', at: 'place:meadow.short-grass', hint: '坐下來看看。', say: [{ who: 'me', text: ['剛好坐得下。面前是整片草原，和塔。', '右手邊的草往你這裡倒了一下，又慢慢站起來。'] }], after: [{ k: 'talk', rumor: 'rumor:wild.short-grass' }], next: 'soup' },
      { id: 'soup', do: 'talk', at: 'person:n229', hint: '柚安的湯喝完了嗎？', say: [{ text: ['你坐了。看你褲子就知道。', '它有沒有往你這邊靠？……好。我還以為只有我。'] }], after: [{ k: 'bond', who: 'person:n229', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 10 }] },
  { id: 'meadow.downwind', kind: 'quest', name: '順風的人', who: 'person:n177', from: '棉橋替藍芽擋過一次滾甲獸，膝蓋從此不能逆風跑。他真的以為順風這一段自己最快。藍芽每次都來，逆著風跑，比他早到，躲著看他跑完才走；藍芽怕的是他跑到一半膝蓋壞掉，旁邊沒有人。', links: ['quest:meadow.goodnight', 'quest:meadow.other-side', 'person:n385'],
    ask: ['望風丘到草原門，順風，沒有人比我快。', '起風的時候來，站在終點給我看清楚。'], why: '膝蓋壞了以後，他只剩這一段路還敢說自己是第一。', turn: '有人逆著風跑都比他快，而棉橋一點都不知道。', snag: 'rival', plight: 'proud', board: 'place:town.board', drop: '怕了就說。膝蓋痛的是我又不是你。',
    beats: [
      { id: 'start', do: 'go', at: 'place:wind', when: { weather: ['wind'] }, hint: '起風的日子，到望風丘的樹下找他。', say: [{ text: ['風還不夠。再等一下。'] }, { who: 'me', text: ['他右邊的膝蓋纏著布，纏得很緊。'] }], next: 'finish' },
      { id: 'finish', do: 'go', at: 'place:town.meadowgate', hint: '先跑回草原門，站在門邊等。', say: [{ mood: 2, text: ['看到沒有！沒有人！後面一個人都沒有！'] }, { who: 'me', text: ['他說得對，後面沒有人。', '前面有。路上一排很大步的腳印，逆著風，比他早到，繞到牆後面去了。'] }], next: 'ask' },
      { id: 'ask', do: 'choose', at: 'person:n385', hint: '腳印往岩下營地去了。營地裡鞋底最薄的是藍芽。他問你：「我下次還要不要來？」', next: [
        { id: 'race', pick: '「來。站到他旁邊，跟他一起起跑。」', to: null, say: [{ who: 'person:n177', mood: 7, text: ['他站到我旁邊。我說好啊，來。', '到門口，我連他的背影都沒看到。', '膝蓋的布我拆了。不跑了。你也不用再來站終點。'] }, { who: 'person:n385', mood: 5, text: ['我有放慢。我已經放得很慢了。'] }], after: [{ k: 'bond', who: 'person:n177', n: -3 }, { k: 'bond', who: 'person:n385', n: 1 }] },
        { id: 'away', pick: '「別來了。腳印他遲早會看到。」', to: null, say: [{ who: 'person:n385', mood: 6, text: ['你講得輕鬆。', '他膝蓋是替我擋的。哪天他跑到一半倒在路上，你去扶？'] }, { who: 'person:n177', mood: 0, text: ['今天還是我最快。', '就是牆後面太安靜了。以前那邊好像都有隻貓還是什麼的。'] }], after: [{ k: 'bond', who: 'person:n385', n: -2 }, { k: 'bond', who: 'person:n177', n: 2 }] } ] },
    ], after: [{ k: 'pay', n: 15 }] },
  { id: 'meadow.crooked-nail', kind: 'quest', name: '歪的比較牢', who: 'person:n353', from: '蘆舟是三聲鐵砧跑掉的學徒。棉歌只說過一句「歪的」，他就走了。他替岩下營地打的掛繩釘全是歪的，在風蝕的石縫裡反而拔不出來。', links: ['quest:meadow.one-pot', 'quest:meadow.half-way', 'thing:keep.first-nail'],
    ask: ['求：城裡的直釘，一把。', '崖上的都是我打的。歪的。掛繩子的人會怕。'], why: '他覺得自己打壞的東西正吊著別人。', turn: '崖上那根直的最先鬆掉，歪的一根都沒動。', snag: 'shame', plight: 'leaving', board: 'place:camp1', drop: '嗯。那我再打一次。直一點。',
    beats: [
      { id: 'bring', do: 'give', at: 'person:n353', what: 'thing:nails', hint: '帶一把鐵釘，到岩下營地給蘆舟。', say: [{ text: ['好直。', '你會爬嗎。三指岩那邊的舊釘，哪些該換，幫我看。'] }], next: 'cliff' },
      { id: 'cliff', do: 'look', at: 'place:fingers', hint: '營地旁邊就是三指岩。摸摸石縫裡的釘子。', say: [{ who: 'me', text: ['歪的釘子卡在縫裡，你用全身的重量拉，動都不動。', '有一根直的。你一碰，它就掉下來了。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n353', hint: '蘆舟手上拿著直釘，在比角度。', next: [
        { id: 'stay', pick: '「別換。石頭要的就是歪的。」', to: null, say: [{ text: ['可是師傅說……', '城裡是木頭。這裡是石頭。他沒說錯，我也沒有。', '這個給你。我第一天彎的，很圓。'] }], after: [{ k: 'bond', who: 'person:n353', n: 2 }, { k: 'give', item: 'gear:charms.nail-ring', n: 1 }] },
        { id: 'show', pick: '「給我一根歪的。我拿去給棉歌看。」', to: 'master' } ] },
      { id: 'master', do: 'talk', at: 'person:n1', hint: '把歪釘放到三聲鐵砧的砧上。', say: [{ text: ['他打的？……掛得住人？', '我那時候只說歪，沒說不好。', '跟他說，鉗子還掛在原來那裡。不用急。'] }], after: [{ k: 'bond', who: 'person:n1', n: 3 }, { k: 'bond', who: 'person:n353', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 15 }] },
  { id: 'meadow.goodnight', kind: 'quest', name: '傍晚的晚安', who: 'person:n426', from: '風會把高地的話原封不動帶到草原門。豆燈每天對著風跟家裡的老人家槐根說晚安，槐根耳朵不好又關著窗，所以聽到的一直是門口的守衛。', links: ['quest:meadow.wrong-way-flowers', 'quest:forest.late-echo', 'quest:meadow.downwind', 'place:lane.lamp-rise'],
    ask: ['傍晚起風的時候，有人在跟我說晚安。', '我每次都回頭，每次都沒有人。你耳朵年輕，幫我聽聽？'], why: '她一個人值傍晚的班，已經開始等那句話了。', turn: '晚安是說給別人的，只是剛好經過她站的地方。', snag: 'wrong-person', plight: 'lonely', board: 'place:town.meadowgate', drop: '沒關係呀，那我繼續聽。挺好聽的。',
    beats: [
      { id: 'hear', do: 'listen', at: 'place:town.meadowgate', when: { hour: [16, 21], weather: ['wind'] }, hint: '傍晚起風時，站在草原門的門洞裡聽。', say: [{ who: 'me', text: ['風從高地那邊來。', '「晚安。今天有吃嗎？窗戶記得關。」聲音很年輕，也很累。'] }], next: 'source' },
      { id: 'source', do: 'talk', at: 'person:n436', hint: '高地腳下是岩下營地。誰每天傍晚站在風口？', say: [{ text: ['有人聽到了？真的到得了啊……', '我是說給槐根的。我們家的老人家，住燈堂坡。', '這裡的風，會經過那邊吧？'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n426', hint: '槐根耳朵不好，傍晚都關著窗。露歌還在門口等風。', next: [
        { id: 'tell', pick: '請露歌換班以後，替風把話送上坡', to: null, say: [{ text: ['啊，是別人的呀。', '好，我走一趟。話都到門口了，總要有人送進去。', '他開門的時候，我要說是誰講的呢？'] }], after: [{ k: 'bond', who: 'person:n426', n: 2 }, { k: 'bond', who: 'person:n114', n: 2 }] },
        { id: 'window', pick: '去請槐根傍晚留一扇窗，讓風自己進去', to: 'open' } ] },
      { id: 'open', do: 'talk', at: 'person:n114', hint: '槐根住燈堂坡。敲門要敲大聲一點。', say: [{ text: ['開窗？風大。冷。', '誰說的晚安？你再說一次。再大聲一點。', '好。開一點點。'] }, { who: 'person:n426', mood: 5, text: ['這幾天都沒聽到了。風好像改走坡上。', '你是不是跟誰講了什麼？……沒事，本來也不是說給我的嘛。'] }], after: [{ k: 'bond', who: 'person:n436', n: 3 }, { k: 'bond', who: 'person:n426', n: -1 }, { k: 'talk', rumor: 'rumor:city.goodnight' }], next: null },
    ], after: [{ k: 'pay', n: 14 }] },
  { id: 'meadow.half-way', kind: 'quest', name: '爬到一半', who: 'person:n401', from: '木枝跟榛尾借了水壺，兩個人都吹牛說爬上過獨牙頂，其實都停在同一個高度。水壺是誰放上牙頂的，兩人都不知道。', links: ['quest:forest.other-half', 'quest:meadow.left-turning', 'place:fang'],
    ask: ['幫我拿一個水壺。在獨牙頂上。', '我有去爬喔。爬到……滿高的地方。'], why: '他欠榛尾一個水壺，又欠自己一次真的爬上去。', turn: '借的人跟要債的人，都只爬到一半。木枝還打算說水壺是他自己拿下來的。', snag: 'height', plight: 'cheating', board: 'place:inn', drop: '好。那我再想一個說法。',
    beats: [
      { id: 'inside', do: 'go', at: 'place:tooth', hint: '別從外面爬。繞到獨牙東側，找發暖光的洞。', say: [{ who: 'me', text: ['牙是空的，一層疊著一層。', '每隔一陣，底下就吐一口暖氣上來，把你的衣角掀起來。'] }], next: 'marks' },
      { id: 'marks', do: 'look', at: 'place:tooth', hint: '牆上好像有人刻字。', say: [{ who: 'me', text: ['三個人高的地方：「木枝到此。」', '再高一個手掌：「榛尾到此。」就是那個催他還水壺的。'] }], next: 'flask' },
      { id: 'flask', do: 'take', at: 'place:fang', what: 'thing:keep.borrowed-flask', hint: '底下要吐氣了。葉翼張開，讓它把你送上去。', say: [{ who: 'me', text: ['水壺擺在一圈灰的正中間，壺嘴朝著塔。', '旁邊有半截石柱。這兩樣，都不是他們搬上來的。'] }], next: 'say' },
      { id: 'say', do: 'choose', hint: '水壺上刻著「借的」。要拿去給誰？', next: [
        { id: 'branch', pick: '給木枝，讓他自己去還', to: 'give' }, { id: 'tail', pick: '直接還給榛尾', to: 'owner' } ] },
      { id: 'give', do: 'give', at: 'person:n401', what: 'thing:keep.borrowed-flask', hint: '木枝住城門區。把水壺交給他。', say: [{ mood: 2, text: ['拿到了！上面……上面很高，對吧。', '榛尾問起來，你就說是我拿的，你在下面看。我已經這樣跟他講了。'] }, { who: 'person:n417', mood: 6, text: ['聽說你可以作證，他爬到頂了？', '好啊。你們一起騙我。'] }], after: [{ k: 'bond', who: 'person:n401', n: 3 }, { k: 'bond', who: 'person:n417', n: -2 }], next: null },
      { id: 'owner', do: 'give', at: 'person:n417', what: 'thing:keep.borrowed-flask', hint: '榛尾住麥香區。替木枝還水壺。', say: [{ mood: 6, text: ['哼。木枝剛剛才說，他爬上去拿的，馬上就送來。', '你放著。我等他來，看他兩手空空怎麼編。', '上面風景怎麼樣？我是說，跟我那次比。'] }], after: [{ k: 'bond', who: 'person:n417', n: 3 }, { k: 'bond', who: 'person:n401', n: -2 }, { k: 'give', item: 'thing:tool.double-rope', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 24 }] },
  { id: 'meadow.left-turning', kind: 'quest', name: '往左轉的鞋', who: 'person:n8', from: '南台以前是跳雙人舞的。陶窗的祖母跳外圈往左轉，另一個人貼著內圈倒著走。那個人後來進了遠征隊，祖母從來沒有跟家裡提過。', links: ['quest:wheat.under-the-red', 'gear:wear.south-sandals', 'legend:a.last-slot'],
    ask: ['我照祖母那雙舞鞋做了三雙，客人都說走路會往左轉！', '你去南台走一圈，看是鞋子的錯還是地的錯。快去快去！'], why: '她做了好幾紋才敢賣，怕自己把祖母的手藝做壞了。', turn: '舞步的印子有兩圈，裡面那圈是倒著走的。', snag: 'memory', plight: 'hopeful', board: 'place:b235', drop: '哎唷那算了！反正左邊也有路嘛。',
    beats: [
      { id: 'stage', do: 'go', at: 'place:south', when: { after: 'rain', within: 900 }, hint: '水門往西南的石台。雨剛停就去，磨痕會積水。', say: [{ who: 'me', text: ['石台上的磨痕積著水，一圈一圈亮起來。', '剩下的那根柱子，影子指著圈的正中間。'] }], next: 'dance' },
      { id: 'dance', do: 'try', how: 'dance', at: 'place:south', hint: '踩著水痕，跳一圈看看。', say: [{ who: 'me', text: ['你跟著轉，一直往左。', '轉到一半，腳尖碰到另一排印子。'] }], next: 'pair' },
      { id: 'pair', do: 'look', at: 'place:south', hint: '蹲下來，看裡面那一圈。', say: [{ who: 'me', text: ['腳跟在前，腳尖在後。有人是倒著走的。', '他一直面向著外圈那個人。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n8', hint: '陶窗剪刀都放下了，等你說。', next: [
        { id: 'two', pick: '「少做了一雙。往右轉的那雙。」', to: null, say: [{ text: ['往右的？祖母沒說過有別人啊！', '難怪她收攤以後，門口都多擺一雙鞋。我做！今天就做！'] }], after: [{ k: 'stock', item: 'gear:wear.south-sandals', n: 1 }, { k: 'give', item: 'thing:ribbon', n: 2 }] },
        { id: 'floor', pick: '「是地的錯。你的鞋沒問題。」', to: null, say: [{ text: ['我就說嘛！我的針腳怎麼會歪！', '可是你講話的時候腳一直在動欸。這包鈕扣給你。'] }], after: [{ k: 'bond', who: 'person:n8', n: 2 }, { k: 'give', item: 'thing:keep.odd-buttons', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 15 }] },
];

/** 原本就走得到、只是沒有名字的地方。 */
export const places: Place[] = [
  { id: 'meadow.short-grass', name: '草比較矮的地方', x: 236, z: 46, r: 9, kind: 'wild', from: '守衛從大凝那紋起就在這裡站哨，理由沒有人記得。', links: ['quest:meadow.nothing-post', 'person:n229', 'place:town.meadowgate'] },
  { id: 'meadow.honey-foot', name: '蜜階第一階', x: -98, z: 168, r: 12, kind: 'wild', from: '西南小路的盡頭，樹脂從這裡開始。', links: ['quest:meadow.yellow-shoe', 'thing:raw.wick-stem', 'place:town.watergate'] },
  { id: 'meadow.honey-crust', name: '蜜階結殼的地方', x: -134, z: 188, r: 14, kind: 'wild', from: '蜜階中段，夜裡最先結殼、也最早長出痂菇的那一圈。', links: ['quest:river.fourth-bitter', 'thing:raw.crust-cap', 'place:wellC'] },
];

export const nooks: Nook[] = [
  { id: 'meadow.fork-stones', set: 'cairn', fits: ['path'], zone: ['meadow'], rare: 2, from: '寫信的人沿路留下的石頭。', links: ['quest:meadow.other-side', 'person:n203', 'place:wild.split-stump'],
    verbs: [{ label: '看疊起來的石頭', say: ['三顆，最上面那顆尖的指著路。', '底下壓著乾掉的花，換過很多次。'] }], states: { left: { verbs: [{ label: '看疊起來的石頭', say: ['有人添了一顆新的，還帶著泥。尖端朝左。', '有人用炭寫：「我也走左邊。」'] }] }, right: { verbs: [{ label: '看疊起來的石頭', say: ['疊到第四層了。尖的換了邊，朝高地那頭。', '有人用炭寫：「右邊有一條走得上去的根。」'] }] } } },
  { id: 'meadow.goat-slab', set: 'carving', fits: ['rock', 'cliff'], zone: ['high'], rare: 3, from: '岩羊磨角的平石。高地上不只一塊。', links: ['quest:meadow.goat-words', 'thing:raw.horn-dust', 'place:top'],
    verbs: [{ label: '摸石頭上的字', say: ['磨得只剩一個「不」字。', '石粉還是溫的，羊剛走。'] }], states: { older: { verbs: [{ label: '摸石頭上的字', say: ['「不」磨掉了。底下那一行露出來：「慢慢上，別數。」'], tells: 'place:pith' }] } } },
  { id: 'meadow.stuck-shoes', set: 'shoes', fits: ['shore', 'slope'], zone: ['honey'], rare: 2, from: '白天走進蜜階的人留下的鞋。', links: ['quest:meadow.yellow-shoe', 'quest:river.fourth-bitter', 'person:n10'],
    verbs: [{ label: '看黏住的鞋', say: ['單隻的靴子，鞋口積了一層灰。', '它的主人是用跳的回去的，腳印只有左邊。'] }], states: { pair: { verbs: [{ label: '看黏住的鞋', say: ['單隻的靴子旁邊，放著一顆包好的拉糖。', '字條寫：「給下一個回來找的人。——藍鹽」'] }] } } },
];
