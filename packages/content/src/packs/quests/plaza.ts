import type { Quest } from '../kit.ts';

/** 委託・根心廣場。編號以 `plaza.` 開頭。這一冊的氣味：人多嘴雜，一句話轉三個人就變了樣。 */
export const quests: Quest[] = [
  { id: 'plaza.grow-back', kind: 'quest', name: '長得回來', who: 'person:n22', from: '杉圓嫌隔壁的換牙糖太黏，罵了一句「黏得牙都回不來」。棉籃聽成問句，茶鈴聽成喜訊。三個人都沒有說謊，只是各自少聽了幾個字。', links: ['quest:plaza.blank-slips', 'thing:food.tooth-candy', 'thing:food.moss-jelly', 'quest:plaza.staged-quarrel'],
    ask: ['那個，我的糖，不會讓牙齒長回來。', '可是已經有九位老人家來排隊了。', '你可以幫我問，是誰先說的嗎？我講話太小聲。'], why: '他怕老人家吃完第三天來照鏡子，然後對他笑一笑，什麼都不怪他。', turn: '一路問回去，最早的那一句是在罵他的糖。', snag: 'crowd', plight: 'busy', drop: '好。那我把牌子轉過去，當作賣完了。',
    beats: [
      { id: 'third', do: 'talk', at: 'person:n134', hint: '排第一個的是麥香區的茶鈴。問她聽誰說的。', say: [{ who: 'person:n134', mood: 2, text: ['長得回來！棉籃親口說的。守衛會騙人嗎？不會嘛！', '我三十紋前掉的那顆，你看，這裡，是不是有點癢的樣子？'] }], next: 'second' },
      { id: 'second', do: 'talk', at: 'person:n58', hint: '去問守衛棉籃，他到底說了什麼。', say: [{ who: 'person:n58', mood: 6, text: ['我說的是「掉了會長回來」。孩子的牙！', '杉圓先問我的，問那個糖吃了牙還回不回得來。'] }], next: 'first' },
      { id: 'first', do: 'talk', at: 'person:n20', hint: '再往前一個，是攤販杉圓。', say: [{ who: 'person:n20', mood: 6, text: ['我？我說那個糖黏得要命，牙都回不來。', '那是罵人的話。罵人也會傳成這樣，我以後不罵了。', '問話一枚。算了，你沒買東西，走開。'] }], next: 'sign' },
      { id: 'sign', do: 'choose', at: 'person:n22', hint: '隊伍已經排到第十一位。怎麼跟蕨橋說？', next: [
        { id: 'board', pick: '替他寫一塊牌子：「不會長牙」', to: null, say: [{ mood: 7, text: ['寫得好大。謝謝。', '有人看完還是排。她說，不會長也好吃。'] }], after: [{ k: 'bond', who: 'person:n22', n: 2 }, { k: 'talk', rumor: 'rumor:city.no-new-teeth' }] },
        { id: 'soft', pick: '勸他做一種沒有牙也能吃的', to: null, say: [{ mood: 1, text: ['軟的。像苔凍那種？', '那，第一碗先給茶鈴奶奶。', '今天排隊的都有份。我去煮水！'] }], after: [{ k: 'stock', item: 'thing:food.tooth-candy', n: 6 }, { k: 'bond', who: 'person:n134', n: 2 }] } ] },
    ], after: [{ k: 'pay', n: 5 }] },
  { id: 'plaza.egg-cart', kind: 'quest', name: '三箱蛋', who: 'person:n75', from: '蕨澤第一天送貨時喊過一聲「借過」，聲音大到整個廣場都停下來看他，有個孩子還哭了。從那天起他寧願在人牆外面等到收攤。', links: ['quest:gate.hat-knot', 'person:n0', 'quest:plaza.grow-back', 'gear:wear.courier-vest'], when: { hour: [8, 17] },
    ask: ['三箱蛋，要送到灰麥坊。要穿過廣場。', '我站一早上了。人牆沒有動過。', '你可以，走我前面嗎？'], why: '他嗓子沒有問題，他怕的是自己的嗓子。', turn: '他其實喊得比誰都大聲，所以才不敢喊。', snag: 'crowd', plight: 'afraid', drop: '好。那我等收攤。蛋應該也可以等。',
    beats: [
      { id: 'load', do: 'take', at: 'person:n75', what: 'thing:eggs', n: 3, hint: '跟蕨澤分著拿，先把三箱蛋抱起來。', say: [{ text: ['輕一點。底下墊了灰苔，竹擔教我的。', '前面那一排人，腳都不會動。'] }], next: 'who' },
      { id: 'who', do: 'choose', at: 'place:town.square', hint: '人牆就在面前。誰來開口？', next: [
        { id: 'you', pick: '你揮手喊借過，叫他跟緊', to: 'wave' }, { id: 'him', pick: '站到他後面，等他自己喊', to: 'wait' } ] },
      { id: 'wave', do: 'try', how: 'wave', at: 'place:town.square', hint: '舉起手，讓前面的人看見你。', say: [{ who: 'me', text: ['有人回頭，有人讓開，有人問你蛋怎麼賣。', '走到一半你才發現，後面的車輪聲跟得很緊。'] }, { who: 'me', need: [{ wears: 'gear:wear.courier-vest' }], text: ['你穿著送貨的背心。有人替你喊了一聲：「送貨的！讓！」'] }], after: [{ k: 'title', id: 'title:orders.egg-caller' }], next: 'bake' },
      { id: 'wait', do: 'wait', at: 'place:town.square', n: 8, hint: '抱好蛋，站在他後面。他在吸氣。', say: [{ mood: 7, text: ['借、借過。', '借過！！'] }, { who: 'me', text: ['整個廣場靜下來，往兩邊讓出一條很直的路。', '蕨澤的耳朵紅到脖子。他推車走過去，沒有停。'] }], after: [{ k: 'bond', who: 'person:n75', n: 3 }], next: 'bake' },
      { id: 'bake', do: 'give', at: 'person:n0', what: 'thing:eggs', n: 3, hint: '把蛋交給灰麥坊的木針。', say: [{ who: 'person:n0', mood: 1, text: ['一顆都沒破？平常總要破個四顆。', '剛剛那聲借過是誰喊的？我麵團都塌了。', '叫他天天喊。塌了我再揉就好。'] }], next: null },
    ], after: [{ k: 'pay', n: 7 }] },
  { id: 'plaza.cloth-goes-round', kind: 'quest', name: '藍桌巾', who: 'person:n24', from: '塔門打開那天，菱歌把自己攤子的藍桌巾蓋在第一個醒來的人身上。那個人醒了又蓋給下一個，後來誰剛醒、誰沒地方睡，布就到誰身上，每個人在邊上縫一個記號。', links: ['quest:plaza.no-such-color', 'quest:gate.first-line', 'thing:food.rumor-cake', 'person:heling'], need: [{ did: 'quest:gate.first-line' }],
    ask: ['你醒來那天，我拿一塊布蓋你，藍的，記得嗎？', '那是我的桌巾！你還了沒有？沒有對不對？', '幫我找回來。不用洗，我自己洗！'], why: '她嘴上要布，其實想知道那天躺成一排的人後來都怎麼了。', turn: '那塊布一天都沒有閒著，一直蓋在下一個剛醒來的人身上。', snag: 'debt', plight: 'hopeful', drop: '哎喲，那我只好繼續用我媽那塊綠的。它跟蔥撞色！',
    beats: [
      { id: 'room', do: 'search', at: 'place:inn', hint: '你醒來的頭一晚住在餘燈樓上。先回那裡找。', say: [{ who: 'person:heling', mood: 1, text: ['藍的？你一走，樓下又來一個發抖的，我就拿去給他了。', '是個高高的，叫松錘。東牆邊。快去，我鍋子在叫。'] }], next: 'hammer' },
      { id: 'hammer', do: 'talk', at: 'person:n65', hint: '找東牆邊的登環者松錘，問問那塊布。', say: [{ who: 'person:n65', text: ['布啊，我蓋了九天。還出去的時候，在角落縫了一把小錘子。', '後來它去過北坡，還去過水邊。', '走得比我遠。我有點羨慕一塊布。'] }], next: 'night' },
      { id: 'night', do: 'look', at: 'place:town.square', when: { hour: [20, 5] }, hint: '聽說布又回到廣場了。入夜後去根底下找。', say: [{ who: 'me', text: ['有人縮在根底下睡著了，劍抱在懷裡。藍布蓋到下巴。', '布邊縫滿了記號：錘子、魚、一隻腳、一個你看不懂的圈。'] }], next: 'decide' },
      { id: 'decide', do: 'choose', at: 'person:n24', hint: '菱歌還在等她的桌巾。你怎麼跟她說？', next: [
        { id: 'back', pick: '等他醒了，把布帶回來給她看記號', to: null, say: [{ mood: 3, text: ['這是魚？這是腳？這個是鼻子還是山？', '不鋪桌了。誰把蔥油滴上去，我跟誰急！', '下次又有人躺在地上，你跑快點，來我這裡拿。'] }], after: [{ k: 'bond', who: 'person:n24', n: 2 }, { k: 'give', item: 'thing:food.rumor-cake', n: 1 }] },
        { id: 'leave', pick: '布沒帶回來，把記號一個一個講給她聽', to: null, say: [{ mood: 5, text: ['還有人在蓋啊。到現在還有人睡在那裡啊。', '針線拿去，叫他們縫牢一點。蔥也拿兩根！', '你有沒有縫？沒有？那你還等什麼？'] }], after: [{ k: 'give', item: 'thing:tool.sewing-kit', n: 1 }, { k: 'talk', rumor: 'rumor:city.blue-cloth' }] } ] },
    ], after: [{ k: 'pay', n: 6 }] },
  { id: 'plaza.nails-for-candy', kind: 'quest', name: '拿鐵釘換糖', who: 'person:n19', from: '露安最好的朋友陶芽搬走了，空屋的門被封起來。陶芽走前說「門會開著等你」，露安就每天去拔一根釘，拔痛了手，拿釘子去換糖。其實陶芽沒有搬遠，只是搬到另一條巷子，路他自己不會走。', links: ['place:b139', 'thing:food.rind-candy', 'nook:city.nailed-door'],
    ask: ['有個孩子拿鐵釘跟我換瓜皮糖，換第三次了。', '釘子是用過的。我怕他從哪面牆上拔的，牆會倒。', '糖我照給。你幫我看看釘子從哪裡來，好嗎？'], why: '他自己小時候也偷過東西換糖，當時的攤主也沒有拆穿他。', turn: '孩子一天只拔得動一根。他想把搬走的朋友家的門打開。', snag: 'missing', plight: 'curious', drop: '也好。那我糖切小塊一點，讓他多來幾次，我慢慢問。',
    beats: [
      { id: 'nail', do: 'take', at: 'person:n19', what: 'thing:nails', hint: '跟杉遠拿孩子換來的釘子。', say: [{ text: ['你看，頭是方的，彎過又敲直。', '他敲得很仔細，怕我不收。'] }], next: 'smith' },
      { id: 'smith', do: 'talk', at: 'person:n1', hint: '三聲鐵砧的棉歌認得自己打的釘子。拿給他看。', say: [{ who: 'person:n1', text: ['封門用的。我打的。', '舊根里那間空屋。二十四根。', '嗯。我希望不用再打第二批。'] }], next: 'door' },
      { id: 'door', do: 'search', at: 'place:b139', hint: '去舊根里的空屋，看看門上還剩幾根。', say: [{ who: 'me', text: ['門板上剩九根。拔掉的洞，用麵包屑塞得好好的。', '最下面那兩排全空了。剛好是孩子搆得到的高度。'] }], next: 'kid' },
      { id: 'kid', do: 'talk', at: 'person:n48', hint: '露安蹲在門邊，手藏在背後。', say: [{ who: 'person:n48', mood: 6, text: ['看什麼。不是偷，這是陶芽家的門。', '他說門會開著等我。結果有人把它釘起來，很過分。', '一天只拔得動一根。拔完手會痛，所以要吃糖。'] }], next: 'help' },
      { id: 'help', do: 'choose', at: 'place:b139', hint: '剩下九根都在他搆不到的地方。', next: [
        { id: 'pull', pick: '幫他把九根都拔下來', to: null, say: [{ who: 'person:n48', mood: 7, text: ['裡面都搬光了。', '牆上有他畫的我。頭那麼大，畫得好醜。', '門不要關。說好開著的。'] }], after: [{ k: 'place', nook: 'nook:city.nailed-door', state: 'ajar' }, { k: 'bond', who: 'person:n48', n: 2 }] },
        { id: 'find', pick: '帶他去陶芽的新家，就在隔三條巷子', to: null, say: [{ who: 'person:n48', mood: 3, text: ['這麼近？'] }, { who: 'person:n377', mood: 1, text: ['你走路過來的喔？我以為要坐船。'] }, { who: 'person:n48', mood: 6, text: ['我拔了十五天！釘子還你，糖不還！'] }], after: [{ k: 'bond', who: 'person:n377', n: 2 }, { k: 'give', item: 'thing:nails', n: 5 }] } ] },
    ], after: [{ k: 'pay', n: 9 }, { k: 'give', item: 'thing:food.rind-candy', n: 2 }] },
  { id: 'plaza.tilting-table', kind: 'quest', name: '往東滾的飯糰', who: 'person:n25', from: '廣場的鐘從地裡長出來，還在長，長得很慢。它的根把附近的石板一塊一塊頂起來，蕨鐘的攤子離鐘最近，所以最先歪。', links: ['legend:b.tall-bell', 'thing:raw.bell-green', 'nook:city.tilted-table'],
    ask: ['飯糰一直往東滾。', '我轉了桌子，它還是往東。它有想去的地方。', '你幫我把桌子弄平，再告訴我它想去哪裡。'], why: '他怕有一天自己也會跟著往東滾，而且覺得沒什麼不好。', turn: '桌子沒有壞。是底下的石板每天高一點點。', snag: 'broken', plight: 'bored', drop: '沒關係。我在東邊放一個盤子接著。',
    beats: [
      { id: 'wedge', do: 'mend', at: 'place:town.stalls', what: 'thing:tool.cart-wedge', hint: '跟攤子買一塊車楔，墊在蕨鐘的桌腳下。', say: [{ text: ['平了。飯糰停下來想事情了。', '你等一下再走，它想完會告訴我們。'] }], next: 'roll' },
      { id: 'roll', do: 'wait', at: 'place:town.stalls', n: 15, hint: '在攤子旁邊等一會兒，看桌面會不會再斜。', say: [{ who: 'me', text: ['最圓的那顆先動。往東，滾得很有把握。', '腳底下有一聲悶響，像有人在樓下翻身。'] }], next: 'crack' },
      { id: 'crack', do: 'look', at: 'place:town.square', hint: '反方向是廣場那口鐘。看看鐘腳邊的石板。', say: [{ who: 'me', text: ['石板縫從鐘腳往外裂，一圈一圈，像水紋。', '鐘腳有一截銅是乾淨的，還沒長綠。它昨天應該還在土裡。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n25', hint: '蕨鐘在等飯糰的消息。', next: [
        { id: 'move', pick: '勸他把攤子搬遠一點', to: null, say: [{ text: ['搬了，我就不知道它什麼時候翻身了。', '好吧。我留一顆在原地，讓它替我看著。'] }], after: [{ k: 'place', nook: 'nook:city.tilted-table', state: 'left-one' }, { k: 'give', item: 'thing:food.giant-ball', n: 2 }] },
        { id: 'mark', pick: '教他在桌腳刻線，一天刻一條', to: null, say: [{ mood: 1, text: ['一天一條。像替它量身高。', '芽豆也在量那口鐘。我們可以比誰畫得直。'] }], after: [{ k: 'bond', who: 'person:yadou', n: 1 }, { k: 'talk', rumor: 'rumor:city.tilted-stall' }] } ] },
    ], after: [{ k: 'pay', n: 7 }] },
  { id: 'plaza.same-jar', kind: 'quest', name: '第十次賣出去', who: 'person:n21', from: '竹圓從來不吃甜的。兩個兒子都記得他愛吃蜜，那其實是他們媽媽愛吃。他說不出口，每次等兒子走了，就把蜜拿回攤子賣掉，再買一包炒栗子。', links: ['thing:honeyjar', 'person:n358', 'quest:plaza.nails-for-candy'],
    ask: ['你看這罐樹脂蜜，底下有一道刮痕。', '我賣過它九次。每次都是不同人買走，過幾天又回到我架上。', '我不生氣，我只是很想知道它去哪裡玩。'], why: '他每次收回那罐蜜都裝作沒發現，又怕哪天真的漏了誰的難處。', turn: '兩個兒子輪流買蜜去看爸爸，爸爸不吃甜的，又輪流賣回來。', snag: 'lie', plight: 'lonely', drop: '好，那就讓它再玩一趟。',
    beats: [
      { id: 'jar', do: 'take', at: 'person:n21', what: 'thing:honeyjar', hint: '跟霧安拿那罐有刮痕的蜜。', say: [{ mood: 1, text: ['剛剛有人訂了，一個石匠，叫杉枝。你順便幫我送過去。', '別說我在查。我只是好奇。'] }], next: 'son' },
      { id: 'son', do: 'give', at: 'person:n135', what: 'thing:honeyjar', hint: '把蜜送去給石匠杉枝。', say: [{ who: 'person:n135', mood: 1, text: ['謝謝。帶去給我爸的，他最愛吃這個。', '每次去都空罐了，你說他吃得多快。', '我弟上次也買了。我們兄弟就這點像。'] }], next: 'back' },
      { id: 'back', do: 'look', at: 'place:lane.old-root', when: { hour: [16, 21] }, hint: '他們的爸爸住舊根路。傍晚去那附近看看。', say: [{ who: 'me', text: ['石匠從前門走了。過了一會兒，後門開了一條縫。', '一個老人家抱著罐子出來，左看右看，往廣場去。'] }], next: 'dad' },
      { id: 'dad', do: 'talk', at: 'person:n358', hint: '追上那位老人家竹圓。', say: [{ who: 'person:n358', mood: 6, text: ['噓！看到就看到，叫什麼叫。', '我不吃甜的。愛吃的是他們的媽。', '我講了，他們就不曉得要帶什麼來。空著手，就不來了。'] }], next: 'how' },
      { id: 'how', do: 'choose', at: 'person:n21', hint: '回去找霧安。那罐蜜已經又在架上了。', next: [
        { id: 'loop', pick: '請他把刮痕磨掉，讓它繼續繞', to: null, say: [{ mood: 1, text: ['磨掉？那我會認不得它。', '留著好了。誰說是要給爸爸的，我就拿這罐，少收一枚。'] }], after: [{ k: 'bond', who: 'person:n358', n: 2 }, { k: 'bond', who: 'person:n21', n: 1 }] },
        { id: 'note', pick: '在蓋子裡貼一張紙：「空手來也可以」', to: null, say: [{ mood: 5, text: ['你寫，我貼。字大一點，他兒子眼力不好。', '那我以後就少一罐會回來的蜜了。', '嗯。少得好。'] }], after: [{ k: 'bond', who: 'person:n135', n: 2 }, { k: 'give', item: 'thing:nuts', n: 2 }] } ] },
    ], after: [{ k: 'pay', n: 9 }] },
  { id: 'plaza.blank-slips', kind: 'quest', name: '多出來的空白', who: 'person:n20', from: '椿雨每次出城前都去抽一張木片。他抽過「橋」，那天橋斷了；抽過「鹽」，那天隊友哭了一路。從鏡水回來以後他更不敢不抽，就自己削了空白的木片，洗乾淨手，趁收攤放進去，好多幾次機會抽到「什麼都不會發生」。', links: ['thing:keep.blank-slip', 'quest:river.eight-leaves', 'quest:plaza.same-jar', 'person:n97'],
    ask: ['隔壁抽木片那攤，每晚收攤都多一張空白的。', '她嚇得手抖，找錢找錯，害我要幫她收攤。煩！', '你去抓。抓到了，我那籃蛋算你便宜。不是免費。'], why: '他嘴上嫌煩，已經連著五天幫隔壁收攤，自己的帳都沒算。', turn: '放空白木片的人，是想抽到一張「什麼都不會發生」。', snag: 'doubt', plight: 'cheated', drop: '不抓拉倒。那你手空著，過來搬這籃。',
    beats: [
      { id: 'hide', do: 'guard', at: 'place:town.stalls', n: 15, when: { hour: [19, 24] }, hint: '收攤以後，躲在攤子旁邊等。', say: [{ who: 'me', text: ['攤子都蓋上布了。有人蹲到籤筒旁邊，甩乾手上的水。', '他放進一張木片，搖一搖。搖得很勻，像在拜託誰。'] }], next: 'who' },
      { id: 'who', do: 'talk', at: 'person:n97', hint: '跟那位登環者說話。他叫椿雨，嚇了一大跳。', say: [{ who: 'person:n97', mood: 4, text: ['我沒有偷，我是，我是放進去的。', '出城前我都抽一張。抽到「橋」，我就整天怕橋。', '上次抽到「水」，我的臉就不見了。多幾張空的，也許什麼都不會發生。'] }], next: 'tell' },
      { id: 'tell', do: 'choose', at: 'person:n20', hint: '杉圓抱著手臂聽你講完，沒有說要罰誰。', next: [
        { id: 'keep', pick: '勸他跟隔壁說，空白的就叫「今天沒事」', to: null, say: [{ mood: 6, text: ['「今天沒事」。沒事也能賣一枚，生意比我好。', '行，我去講。她手要是還抖，我再替她收兩天攤。', '不是幫忙。是她找錯錢，吵到我。'] }], after: [{ k: 'bond', who: 'person:n97', n: 2 }, { k: 'give', item: 'thing:keep.blank-slip', n: 1 }] },
        { id: 'carve', pick: '請他刻一張「會回來」放進去', to: null, say: [{ mood: 6, text: ['好話我不刻。好話都是騙錢的。', '「會回來，鞋子會濕。」', '這樣行了吧？去去去，木屑噴到你我不管。'] }], after: [{ k: 'bond', who: 'person:n97', n: 1 }, { k: 'bond', who: 'person:n20', n: 2 }] } ] },
    ], after: [{ k: 'give', item: 'thing:eggs', n: 1 }, { k: 'pay', n: 6 }] },
  { id: 'plaza.staged-quarrel', kind: 'quest', name: '稿子上沒有這句', who: 'person:n58', from: '杉遠跟杉圓是姊弟，吵架是他們的招牌，詞是杉遠前一晚寫的，吵一場能多賣三十包根薯。可是今天傍晚杉遠說想去霜鈴鎮擺攤，那句沒有寫在稿子上。', links: ['person:n19', 'person:n20', 'rumor:city.true-quarrel'],
    ask: ['那兩個攤子又吵。一天兩場，比鐘還準。', '人全圍過去，路就堵了。我講，他們不聽。', '你去聽清楚在吵什麼。回來告訴我該罰誰。'], why: '他其實每場都站在後面聽完，今天忽然聽不下去。', turn: '天天吵的架是演的。今天傍晚那一句是真的。', snag: 'rival', plight: 'busy', drop: '那我兩個都罰。一人一枚。',
    beats: [
      { id: 'show', do: 'listen', at: 'place:town.stalls', when: { hour: [8, 14] }, hint: '早上那一場快開始了。擠進去聽。', say: [{ who: 'person:n20', mood: 6, text: ['你的根薯比石板還硬！'] }, { who: 'person:n19', mood: 2, text: ['你的臉比我的根薯還硬！'] }, { who: 'me', text: ['圍觀的人笑成一團，每個人手上都多了一包根薯。'] }], next: 'script' },
      { id: 'script', do: 'talk', at: 'person:n19', hint: '人散了。杉遠在把一張紙折起來。', say: [{ who: 'person:n19', mood: 1, text: ['被你看到啦。詞是我寫的，弟弟負責兇。', '吵一場賣三十包，不吵賣八包。別跟棉籃說喔。', '他每次都站後面，聽到「比根薯還硬」會偷笑。'] }], next: 'off' },
      { id: 'off', do: 'listen', at: 'place:town.stalls', when: { hour: [15, 20] }, hint: '傍晚還有一場。再去聽一次。', say: [{ who: 'person:n19', mood: 0, text: ['下一紋，我想去霜鈴鎮擺攤。一個人去。'] }, { who: 'person:n20', mood: 3, text: ['稿子上沒有這句。'] }, { who: 'me', text: ['沒有人笑。圍觀的人一個一個低頭走開，路通了。'] }], next: 'fix' },
      { id: 'fix', do: 'choose', at: 'place:town.stalls', hint: '姊弟倆隔著一張桌子，都在擦已經乾淨的地方。', next: [
        { id: 'write', pick: '拿筆把那句寫進明天的稿子', to: null, say: [{ who: 'person:n20', mood: 6, text: ['寫進去？好。', '「你去啊！看誰幫你罵客人！」這句我的。', '後面那句你寫。寫好一點，我不想演太久。'] }], after: [{ k: 'bond', who: 'person:n20', n: 2 }, { k: 'talk', rumor: 'rumor:city.true-quarrel' }] },
        { id: 'pack', pick: '請棉籃來趕人，讓他們早點收攤回家講', to: null, say: [{ who: 'person:n58', mood: 6, text: ['收攤收攤，堵路！', '罰？罰他們回家吃飯。', '……那句「比根薯還硬」，明天還有吧？'] }], after: [{ k: 'bond', who: 'person:n58', n: 2 }, { k: 'bond', who: 'person:n19', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 8 }, { k: 'give', item: 'thing:rootyam', n: 2 }] },
  { id: 'plaza.waiting-for-mother', kind: 'quest', name: '等媽媽的人', who: 'person:n208', from: '霧圓有時候會回到六歲。六歲那時候他在廣場跟媽媽走散，媽媽教過他：走散了，就到會響的東西旁邊坐好，不要亂跑。他一直記得這一句，記得比孫子的名字還牢。', links: ['quest:plaza.tilting-table', 'place:town.clock', 'person:n70', 'quest:gate.walk-beside'],
    ask: ['我把爺爺弄丟了。', '我只放手一下下，去看一條會發光的縫。', '他很大一個，戴灰帽子。你有看到嗎？'], why: '他不敢回家說，因為這已經是第三次，家裡的人說好再一次就不讓爺爺出門。', turn: '坐在鐘樓下的老人以為走丟的是自己，他在等媽媽來接。', snag: 'memory', plight: 'child', drop: '那我在這裡轉圈圈。轉到他看見我。',
    beats: [
      { id: 'ask', do: 'search', at: 'place:town.square', hint: '先在廣場問一圈，有沒有人看到灰帽子的老人。', say: [{ who: 'person:n25', text: ['灰帽子，有。他問我鐘在哪裡。', '我指這口，他搖頭，說要會走的那種。'] }], next: 'tower' },
      { id: 'tower', do: 'listen', at: 'place:town.clock', hint: '會走的鐘，是長街上那座鐘樓。', say: [{ who: 'person:n70', mood: 1, text: ['我沒有亂跑喔。我坐在會響的東西旁邊。', '媽媽穿藍的。你看到穿藍的，跟她說我很乖。'] }], next: 'sit' },
      { id: 'sit', do: 'try', how: 'sit', at: 'place:town.clock', hint: '在他旁邊坐下。', say: [{ who: 'person:n70', mood: 2, text: ['你也走丟了嗎？那你坐這邊，這邊沒有風。', '不要哭。鐘響三次，就會有人來了。'] }], next: 'home' },
      { id: 'home', do: 'choose', at: 'place:town.clock', hint: '鐘響了第三次。銅鈴站在對街，不敢過來。', next: [
        { id: 'soup', pick: '「你媽媽叫我來的，湯煮好了。」', to: null, say: [{ who: 'person:n70', mood: 2, text: ['根薯湯？那要快一點，涼了她會唸。'] }, { mood: 1, text: ['爺爺，你走好快喔。', '等我，牽手。這次換你不要放。'] }], after: [{ k: 'bond', who: 'person:n208', n: 3 }] },
        { id: 'name', pick: '招手叫銅鈴過來，問他這是誰', to: null, say: [{ who: 'person:n70', mood: 3, text: ['這個小孩？我沒有……', '銅鈴。是銅鈴嘛。名字是我取的，會響的那種。', '我們回家。你怎麼可以亂跑呢？'] }], after: [{ k: 'bond', who: 'person:n70', n: 3 }, { k: 'give', item: 'thing:whistle', n: 1 }] } ] },
    ], after: [{ k: 'give', item: 'thing:food.ash-yam', n: 1 }] },
  { id: 'plaza.quarter-late', kind: 'quest', name: '慢一刻', who: 'person:n43', from: '遠征隊出發前說好三天後的滿流回來。那天滿流過了，沒有人回來，當時的鐘匠把鐘撥慢一刻，免得他們一進城就發現自己遲到。傳了三代，沒有人敢撥回去。', links: ['quest:gate.stay-awake', 'gear:charms.slow-watch', 'legend:a.last-slot', 'place:town.tablet'],
    ask: ['那座鐘慢一刻！我一天冤枉多跑一刻的路！', '鐘匠說修不了。三代的手藝，修不了？你信嗎？我不信！', '他看到我就關門。你去問，你臉比較生！'], why: '他答應女兒每天準時回家吃飯，靠那座鐘，天天晚一刻。', turn: '鐘沒有壞，是鐘匠一代一代故意讓它慢著，好等三十六個人。', snag: 'too-late', plight: 'stubborn', board: 'place:town.board', drop: '好，我自己在心裡加一刻。加久了也會累的你知道嗎！',
    beats: [
      { id: 'face', do: 'look', at: 'place:town.clock', hint: '先去看看那座慢一刻的鐘樓。', say: [{ who: 'me', text: ['鐘面擦得很亮，常常有人上來。', '齒輪邊塞著一小片銅，塞得很準。那是故意的。'] }], next: 'smith' },
      { id: 'smith', do: 'talk', at: 'person:n366', hint: '鐘匠銅火在城裡補牆。拿銅片的事問他。', say: [{ who: 'person:n366', mood: 7, text: ['你眼睛真好。別跟栗錘講，他會講給整座城聽。', '銅片是我師傅的師傅塞的。為什麼，他留了字。', '在我家，櫃子最上層。你自己去看，我講不完整。'] }, { who: 'me', need: [{ did: 'quest:gate.stay-awake' }], text: ['木川也在等同一批人。他等了四十六紋的一杯酒。'] }], next: 'note' },
      { id: 'note', do: 'search', at: 'place:b411', hint: '去鐘匠的家，找櫃子最上層。', say: [{ who: 'me', text: ['一只懷鐘，也慢一刻。底下壓著一張紙。', '「說好滿流回來。先撥慢，別讓他們覺得遲了。」', '「人到齊再撥回去。」後面簽了三代人的名字。'] }], next: 'touch' },
      { id: 'touch', do: 'choose', at: 'place:town.clock', hint: '回到鐘樓。那片銅就卡在齒輪邊，手伸得到。', next: [
        { id: 'right', pick: '把銅片拿下來，讓鐘準一天試試', to: 'early' }, { id: 'slow', pick: '不動它，把紙條帶去給栗錘自己唸', to: 'paper' } ] },
      { id: 'early', do: 'talk', at: 'person:n43', hint: '鐘準了。去看看栗錘高不高興。', say: [{ mood: 3, text: ['準了！我準時到家！結果飯還沒煮！', '全城的人都早到一刻，站在門口你看我我看你！', '銅火說明天就塞回去。塞吧塞吧，我求他塞！'] }], after: [{ k: 'bond', who: 'person:n366', n: -1 }, { k: 'give', item: 'thing:raw.clock-tooth', n: 1 }, { k: 'talk', rumor: 'rumor:city.late-clock' }], next: null },
      { id: 'paper', do: 'talk', at: 'person:n43', hint: '把紙條拿給栗錘。他唸字很慢，讓他唸完。', say: [{ mood: 5, text: ['「別讓他們，覺得遲了。」', '等人啊。早說嘛。那我晚一刻出門，晚一刻吃飯。', '叫我女兒也等一下。等人又不丟臉！'] }], after: [{ k: 'bond', who: 'person:n43', n: 2 }, { k: 'bond', who: 'person:n366', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 11 }] },
  { id: 'plaza.borrowed-story', kind: 'quest', name: '五隻狼', who: 'person:n81', from: '苔燈在草原上替一隻被套住的狼解開了繩圈，那隻狼後來坐在原地看著他走遠。他覺得這件事很大，可是一開口手就抖，所以請苔影替他講。苔影每講一次就多一隻狼。', links: ['person:n465', 'thing:keep.snapped-snare', 'foe:more.one-ear'],
    ask: ['今晚我在廣場講「一個人打退五隻狼」！', '總有人問東問西。你坐前排，說你親眼看到就好。', '講完請你吃捲蕈串。兩串！'], why: '這故事不是他的，越有人信，他晚上越睡不好。', turn: '故事的主人就坐在最後一排，是他自己請苔影講的。', snag: 'lie', plight: 'cheating', drop: '沒事沒事，我自己喊「我有看到」，再跑回臺上！',
    beats: [
      { id: 'prop', do: 'take', at: 'person:n81', what: 'thing:raw.shed-horn', hint: '找苔影拿今晚要用的證物。', say: [{ mood: 2, text: ['這支角，等一下你就舉起來說：證物在此！', '對啦狼沒有角。你先別管，氣勢要緊！'] }], next: 'owner' },
      { id: 'owner', do: 'talk', at: 'person:n465', hint: '有個登環者一直看那支角。他叫苔燈，坐在燈堂坡。', say: [{ who: 'person:n465', mood: 7, text: ['那個，是我的事。是我請他講的。', '我自己講，大家都在看我的手抖。', '他講得很好。只是本來，只有一隻。'] }, { who: 'me', need: [{ did: 'quest:gate.the-missing-one' }], text: ['缺了半邊耳朵的那一隻。你見過牠咬著繩子帶路。'] }], next: 'crowd' },
      { id: 'crowd', do: 'try', how: 'cheer', at: 'place:town.square', when: { hour: [18, 23] }, hint: '入夜以後去廣場坐前排，替他起個頭。', say: [{ mood: 3, text: ['說時遲！第五隻從背後撲上來——', '哎，這位朋友當時就在旁邊！你說，是不是五隻？'] }, { who: 'me', text: ['全場轉過來看你。最後一排，苔燈把手藏進袖子。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'place:town.square', hint: '所有人都在等你開口。', next: [
        { id: 'five', pick: '「五隻。我數過。」', to: null, say: [{ mood: 2, text: ['聽到沒有！五隻！人家數過！'] }, { who: 'person:n465', mood: 1, text: ['明天會變七隻吧。', '也好。這樣就不會有人想到我了。'] }], after: [{ k: 'bond', who: 'person:n81', n: 2 }, { k: 'talk', rumor: 'rumor:city.five-wolves' }] },
        { id: 'one', pick: '「一隻。牠被套住了，有人過去解開。」', to: null, say: [{ who: 'me', text: ['全場靜了一下。有人問：「然後呢？」'] }, { who: 'person:n465', mood: 0, text: ['然後，牠坐下來看我走。', '我手抖到現在。就是，這樣。'] }, { mood: 7, text: ['這版好。這版我不敢加東西。'] }], after: [{ k: 'bond', who: 'person:n465', n: 3 }, { k: 'talk', rumor: 'rumor:wild.one-ear' }] } ] },
    ], after: [{ k: 'give', item: 'thing:food.curl-skewer', n: 2 }] },
  { id: 'plaza.no-such-color', kind: 'quest', name: '竿子上的線', who: 'person:n23', from: '那是晾布場半軸沒名字的線剪下來的一截。誰看它，都會把它看成自己弄丟的那樣東西的顏色。綁線的人是杉籃的師妹，她離開裁縫鋪那天把線頭綁在廣場，想看有沒有人認得出來。', links: ['thing:raw.nameless-thread', 'gear:charms.unfound-color', 'person:n4'],
    ask: ['竿子上有一條線，早上就在了。', '杉遠說是橘的，菱歌說是綠的。我看是餃子皮的顏色。', '你幫我去問，看它到底是什麼。'], why: '他看著那條線，想起一個一起包餃子的人，想了一早上，鍋都燒乾了。', turn: '每個人說出來的，都是自己弄丟的那樣東西的顏色。', snag: 'silence', plight: 'curious', drop: '也好。有些東西，問清楚就不見了。像霧。',
    beats: [
      { id: 'first', do: 'look', at: 'place:town.stalls', hint: '線綁在攤子的竹竿上。自己先看一眼。', say: [{ who: 'me', text: ['你看得很清楚。', '要說出來的時候，嘴邊換了三個字，都不對。'] }], next: 'book' },
      { id: 'book', do: 'talk', at: 'person:n4', hint: '剪一小截給缺頁書屋的霧尾看。', say: [{ who: 'person:n4', text: ['書皮的顏色。《初環紀》還新的時候，就是這樣。', '奇怪，我那本已經褪成灰的了。我怎麼會記得。'] }], next: 'thread' },
      { id: 'thread', do: 'talk', at: 'person:n3', hint: '線的事，細線的杉籃最懂。', say: [{ who: 'person:n3', mood: 6, text: ['拿遠一點。我抽屜裡有一條，配不了任何衣服。', '硬要說，像我師妹出師那天穿的。', '她後來沒有做裁縫。你問完了沒有？'] }], next: 'dark' },
      { id: 'dark', do: 'look', at: 'place:town.stalls', when: { hour: [20, 5] }, hint: '入夜後再來看一次，燈光下也許不一樣。', say: [{ who: 'me', text: ['燈照上去，顏色一點都沒有變。', '你忽然想起一件很久沒想的東西，又忘了。'] }], next: 'decide' },
      { id: 'decide', do: 'choose', at: 'person:n23', hint: '栗安拿著一塊木板，等你告訴他要寫什麼。', next: [
        { id: 'write', pick: '照自己看到的，寫一個顏色', to: null, say: [{ text: ['你寫這個啊。', '那你丟掉的東西，應該離這裡很遠。', '沒事，我亂講的。餃子要不要？今天皮有點乾。'] }], after: [{ k: 'talk', rumor: 'rumor:city.color-quarrel' }, { k: 'give', item: 'thing:food.mist-dumpling', n: 1 }] },
        { id: 'untie', pick: '把線解下來，拿去給杉籃收', to: null, say: [{ who: 'person:n3', mood: 6, text: ['又一條。放著，看它們會不會在抽屜裡打架。', '這個結是她打的。繞兩圈，尾巴朝左。', '……她回來過？她站在廣場，沒有進來？'] }], after: [{ k: 'bond', who: 'person:n3', n: 3 }] } ] },
    ], after: [{ k: 'pay', n: 7 }] },
];
