import type { Nook, Quest } from '../kit.ts';

/** 委託・麥香區。編號以 `wheat.` 開頭。氣味：家與吃。每一件都從廚房、門口或晚飯開始。 */
export const quests: Quest[] = [
  { id: 'wheat.two-pies', kind: 'quest', name: '兩個賠罪派', who: 'person:n15', from: '櫟火跟弟弟楓舟隔一條巷子吵了半輩子。兩個人都知道派是對方送的，也都知道對方知道，只是誰都不肯先講。', links: ['quest:wheat.loud-board', 'place:b431'],
    ask: ['送一個派到貓尾巷，楓舟家。', '皮上空的那一格，你別看。看了也別笑。'], why: '他想道歉，又想讓弟弟先道歉。', turn: '楓舟回送的派，也是從櫟火的爐子裡出來的。', snag: 'silence', plight: 'stubborn', drop: '那我自己吃。反正皮也太厚。',
    beats: [
      { id: 'fetch', do: 'take', at: 'person:n15', what: 'thing:food.sorry-pie', hint: '到早起的爐子，跟櫟火拿派。', say: [{ text: ['燙，捧底下。', '今天第一吵是為了誰家的貓先來。第二吵還沒到。'] }], next: 'peek' },
      { id: 'peek', do: 'look', at: 'place:lane.cat-tail', hint: '快到貓尾巷了。派皮那一格到底寫了什麼？', say: [{ who: 'me', text: ['「對不起。還有，是你先的。」'] }], next: 'brother' },
      { id: 'brother', do: 'talk', at: 'person:n82', hint: '把話帶給楓舟。他多半在巷口嫌天氣。', say: [{ text: ['他叫你來的？皮又烤厚了，聞就知道。', '等一下。這個你順便帶回去給他。'] }, { who: 'me', text: ['楓舟從門後拿出另一個派。派底印著同一座爐子的磚紋。'] }], next: 'wall' },
      { id: 'wall', do: 'choose', at: 'place:lane.cat-tail', hint: '兩個派，兩扇關著的門，中間一道矮牆。', next: [
        { id: 'both', pick: '把派並排放在矮牆上，兩邊的門各敲一下', to: 'set' },
        { id: 'tell', pick: '告訴楓舟，他買的派是誰烤的', to: null, say: [{ who: 'person:n82', text: ['我知道。孩子去買，他每次都多放一塊焦糖。', '你不要去跟他說我知道。那個派你吃掉。'] }], after: [{ k: 'bond', who: 'person:n82', n: 2 }, { k: 'stock', item: 'thing:food.sorry-pie', n: 2 }] } ] },
      { id: 'set', do: 'give', at: 'place:lane.cat-tail', what: 'thing:food.sorry-pie', hint: '把派放上矮牆。放正一點。', next: 'hide' },
      { id: 'hide', do: 'wait', at: 'place:lane.cat-tail', n: 8, hint: '躲到轉角去，等一下。', say: [{ who: 'me', text: ['兩扇門同時開了一條縫。', '先伸出來的是兩支叉子。'] }], after: [{ k: 'place', nook: 'nook:wheat.low-wall', state: 'plates' }, { k: 'bond', who: 'person:n15', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 5 }] },
  { id: 'wheat.outgrown-coat', kind: 'quest', name: '等你長大', who: 'person:n18', from: '燈火十紋前收留過一個孩子一個冬天，孩子被家人接走時，燈火只說「長大再來」。孩子就是藍燈，後來成了登環者。燈火最討厭人飛，所以藍燈不敢進門，只敢每紋回來在門框上劃自己的身高。', links: ['quest:wheat.stool-at-dusk', 'place:lane.north-rise'],
    ask: ['徵：肩膀跟你差不多寬的人。', '站著讓我量一下。站著不算工錢。'], why: '他要替一個十紋沒出現的孩子裁衣服，可是不知道這一紋該放多少。', turn: '門框上的身高線，每紋都有人自己來添一道。', snag: 'memory', plight: 'proud', board: 'place:town.board', drop: '走吧。衣服我照猜的裁。猜了十紋了。',
    beats: [
      { id: 'measure', do: 'talk', at: 'person:n18', hint: '到風衣屋，讓燈火量肩膀。', say: [{ text: ['站直。氣也別喘。', '這一紋放兩指。那孩子長得快，門框上看得出來。'] }], next: 'frame' },
      { id: 'frame', do: 'look', at: 'place:b494', hint: '看看風衣屋的門框。', say: [{ who: 'me', text: ['一排身高線，最上面那道還掛著木屑。', '燈火剛才說，那孩子十紋沒有來過。'] }], next: 'night' },
      { id: 'night', do: 'wait', at: 'place:b494', n: 10, when: { hour: [22, 4] }, hint: '劃線的人總要來。凝的時候站在對面屋簷下等。', say: [{ who: 'me', text: ['一個揹葉翼的人貼著門框站好，用指甲劃了一道。', '是藍燈。他看著櫥窗裡的風衣，看到手都放上玻璃了，又拿下來。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n18', hint: '天亮以後回風衣屋。要跟燈火怎麼說？', next: [
        { id: 'name', pick: '「他長大了。他會飛。」', to: null, say: [{ mood: 6, text: ['會飛。誰准他飛的。', '翼是誰補的？叫他拿來，我拉三下。'] }], after: [{ k: 'bond', who: 'person:n369', n: 3 }, { k: 'stock', item: 'thing:tool.wing-paste', n: 4 }] },
        { id: 'hook', pick: '請燈火這一紋把新衣服掛在門外', to: null, say: [{ text: ['掛外面會被偷。', '偷就偷。領子那行字，這一紋先不繡。', '上一紋這件你穿走，省得占架子。'] }], after: [{ k: 'place', nook: 'nook:wheat.coat-hook', state: 'taken' }, { k: 'give', item: 'gear:wear.outgrown-coat', n: 1 }] } ] },
    ], after: [{ k: 'bond', who: 'person:n18', n: 1 }] },
  { id: 'wheat.under-the-red', kind: 'quest', name: '紅線底下', who: 'person:n5', from: '木鹽的太太歸根前託每天來喝湯的榛川：線舊了就替他換一條，別讓他知道。榛川換了很多紋，木鹽其實第一次就看出結不一樣。', links: ['place:b153', 'place:town.dye'],
    ask: ['求：紅線一截。要跟湯匙上的一樣紅。', '差一點我看得出來。別拿橘的來騙我。'], why: '線一斷，他就沒有理由不准別人碰那支湯匙了。', turn: '紅線早就被換過很多次，換的人每天坐在他對面喝湯。', snag: 'weather', plight: 'grieving', board: 'place:town.board', drop: '算了。斷了再說。斷了我用手端。',
    beats: [
      { id: 'spoon', do: 'look', at: 'place:b153', hint: '到第二爐，看清楚湯匙上那條線。', say: [{ who: 'me', text: ['紅線底下還壓著一圈舊的，再底下又一圈。', '結有兩種打法。只有最裡面那圈不一樣。'] }], next: 'dye' },
      { id: 'dye', do: 'give', at: 'person:n7', what: 'thing:raw.red-cling', hint: '雨剛停時，高地的崖上刮得到紅苔。拿一片給櫟籃染線。', say: [{ text: ['這個紅啊，我染過。每一紋都有人來要一小截。', '木鹽沒來過。來的是那個，喝湯很慢的。'] }], next: 'ask' },
      { id: 'ask', do: 'talk', at: 'person:n66', hint: '榛川每天去第二爐喝湯，喝得很慢。去問問他。', say: [{ text: ['小聲點。他太太走之前託我的。', '他罵客人的時候兩手都在動，我就趁那時候換。'] }], next: 'pick' },
      { id: 'pick', do: 'choose', at: 'person:n66', hint: '新線在你手上。這一紋要怎麼換？', next: [
        { id: 'noise', pick: '「我去惹他罵人。你動手。」', to: 'scold' },
        { id: 'give', pick: '把線直接拿給木鹽，說出是誰綁的', to: null, say: [{ who: 'person:n5', text: ['我知道。她打結從來不繞兩圈。', '他手會抖，綁一次要喝三碗。讓他慢慢綁。'] }], after: [{ k: 'bond', who: 'person:n5', n: 3 }, { k: 'stock', item: 'thing:food.red-string-stew', n: 3 }] } ] },
      { id: 'scold', do: 'talk', at: 'person:n5', hint: '跟木鹽說：「今天的湯有點鹹。」', say: [{ mood: 6, text: ['鹹？你再說一次？我這鍋煮得比你還久！', '……今天的線特別紅。別以為我沒看到。'] }], after: [{ k: 'bond', who: 'person:n66', n: 3 }, { k: 'give', item: 'thing:food.red-string-stew', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 14 }] },
  { id: 'wheat.loud-board', kind: 'quest', name: '會叫的地板', who: 'person:n48', from: '露安把自家門口那塊地板的釘子一根一根拔掉，這樣爸爸半夜回來地板會叫，他就能醒來看一眼。爸爸楓灰怕吵醒他，學會了繞路。', links: ['quest:wheat.comb', 'thing:food.rind-candy'],
    ask: ['你會不會修地板。', '會的話不要修。我只是問問。……算了你來聽就知道。'], why: '他想在爸爸回家的那一下醒來，又不想承認。', turn: '地板不叫了，因為爸爸怕吵醒他，每晚都繞過去。', snag: 'rule', plight: 'child', drop: '沒差。反正它也不叫了。',
    beats: [
      { id: 'hear', do: 'listen', at: 'place:lane.barn', when: { hour: [20, 24] }, hint: '入夜後去穀倉路，聽露安家門口的地板。', say: [{ who: 'me', text: ['有人脫了鞋走路。快到門口時停住，繞了一大圈。', '地板一聲都沒有。'] }], next: 'nails' },
      { id: 'nails', do: 'look', at: 'place:lane.barn', hint: '那塊地板的釘子都去哪了？', say: [{ text: ['釘子在我口袋。', '他半夜回來，一大早又走。板子一叫我就會醒。', '最近都不叫。壞掉了吧。'] }], next: 'father' },
      { id: 'father', do: 'talk', at: 'person:n340', hint: '露安的爸爸是送貨的楓灰。找他問問那塊板子。', say: [{ text: ['那塊啊，我補過三次，釘子老是不見。', '現在我會繞過去。吵醒他怎麼行，我看一眼就好。'] }], next: 'board' },
      { id: 'board', do: 'choose', at: 'person:n340', hint: '一個想被吵醒，一個怕吵醒人。', next: [
        { id: 'knock', pick: '「板子釘好。以後進門，敲兩下門框。」', to: 'mend' },
        { id: 'step', pick: '「別補了。今晚直接踩下去。」', to: null, say: [{ who: 'person:n340', text: ['踩下去？', '……他是故意的啊。好。今晚我穿鞋踩。'] }], after: [{ k: 'bond', who: 'person:n48', n: 3 }, { k: 'give', item: 'thing:nails', n: 2 }] } ] },
      { id: 'mend', do: 'mend', at: 'place:lane.barn', what: 'thing:nails', hint: '拿一把鐵釘，把那塊地板釘回去。', say: [{ text: ['他昨天敲了。我假裝在睡。', '他看得出來我假裝。我們都沒講。'] }], after: [{ k: 'bond', who: 'person:n340', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 5 }] },
  { id: 'wheat.palm-nest', kind: 'quest', name: '麥先生的右手', who: 'person:n198', from: '麥先生每次收成後要拆掉重紮。這一紋手心的鳥窩是岩火趁夜搭的，他逢人就罵鳥吵。', links: ['quest:wheat.two-pies', 'thing:food.giant-ball'],
    ask: ['麥先生該重紮了，可是右手有一窩鳥。', '我延了三天了。誰來幫我想個辦法，我眼睛看不清。'], why: '再不紮，下一場雨麥先生就會倒；她又不忍心自己開口趕鳥。', turn: '鳥窩是全街最嫌鳥吵的人編的。', snag: 'broken', plight: 'busy', board: 'place:town.giant', drop: '那再延一天。天看起來還撐得住。',
    beats: [
      { id: 'nest', do: 'look', at: 'place:town.giant', hint: '爬到麥先生手邊，看看那窩鳥。', say: [{ who: 'me', text: ['三張嘴，都開著。', '窩收邊收得很整齊，是編麥稈帽的那種編法。'] }], next: 'who' },
      { id: 'who', do: 'talk', at: 'person:n182', hint: '麥香區最會編帽子的是岩火。他正在罵鳥。', say: [{ mood: 6, text: ['吵！天沒亮就吵！', '我編的又怎樣。掉下來不是更吵？'] }], next: 'hand' },
      { id: 'hand', do: 'choose', at: 'place:town.giant', hint: '右手要拆，鳥還沒長毛。', next: [
        { id: 'prop', pick: '先紮左邊，用車楔把右手撐住', to: 'wedge' }, { id: 'move', pick: '連窩一起搬去養鳥人家', to: 'carry' } ] },
      { id: 'wedge', do: 'mend', at: 'place:town.giant', what: 'thing:tool.cart-wedge', hint: '拿一塊車楔，把麥先生的右手撐起來。', say: [{ text: ['這一紋他一隻手高一隻手低，像在跟誰打招呼。', '飯糰拿著。岩火說他沒空來看，他在對面窗口站很久了。'] }], after: [{ k: 'bond', who: 'person:n182', n: 2 }, { k: 'give', item: 'thing:food.giant-ball', n: 2 }], next: null },
      { id: 'carry', do: 'talk', at: 'person:n111', hint: '捧著窩，慢慢走到養鳥人家，交給岩尾。', say: [{ text: ['放這。小聲。', '會咳嗽的那隻過來了。……牠說牠顧。'] }], after: [{ k: 'bond', who: 'person:n111', n: 2 }, { k: 'give', item: 'thing:raw.bird-down', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 6 }] },
  { id: 'wheat.dont-touch', kind: 'quest', name: '別碰要出門', who: 'person:n17', from: '「別碰」是楓錘的奶奶從林中石台挖回來的。石台上那些是同一條根長出來的，少了一株，其他的就一直朝城的方向長。', links: ['quest:wheat.palm-nest', 'place:b472'],
    ask: ['別碰想出門。這陣子葉子一直朝西。', '林中石台中午有一道光，帶它去照一照。提著盆子，別碰它。'], why: '她怕它是病了，又覺得它像在想家。', turn: '石台上有一個跟花盆一樣大的洞，四周的草都朝著洞長。', snag: 'distance', plight: 'hopeful', drop: '也好。它今天說不想走了。我猜的。',
    beats: [
      { id: 'walk', do: 'go', at: 'place:table', hint: '出林門往西，母根底下那塊石台。得找路上去。', say: [{ who: 'me', text: ['還沒到，盆子裡的葉子就一片一片抬起來了。'] }], next: 'light' },
      { id: 'light', do: 'wait', at: 'place:table', n: 8, when: { hour: [10, 15] }, hint: '等那道光慢慢走到石台中間。', say: [{ who: 'me', text: ['光照到一個圓圓的洞，跟花盆一樣大。', '從這裡往北看，有一塊大石頭孤伶伶地站著。你記得有人說它會動。'] }], next: 'kin' },
      { id: 'kin', do: 'look', at: 'place:table', hint: '洞的旁邊還長著什麼？', say: [{ who: 'me', text: ['同一種草圍了一圈，葉子全朝著洞。', '有一株綁著褪色的布條：「也別碰」。'] }], next: 'put' },
      { id: 'put', do: 'choose', at: 'place:table', hint: '別碰的葉子碰到洞口的土，停住了。', next: [
        { id: 'plant', pick: '把它種回洞裡', to: null, say: [{ who: 'me', text: ['四周的葉子慢慢轉開，像大家各自回去忙了。'] }, { text: ['盆子空著回來啊。', '好。盆子我先不收，它哪天想回來坐坐。'] }], after: [{ k: 'place', nook: 'nook:wheat.empty-pot', state: 'gone' }, { k: 'give', item: 'thing:raw.resin-tear', n: 3 }] },
        { id: 'home', pick: '帶它回家，把那條布條也解下來', to: null, say: [{ text: ['這是我奶奶的字。', '她說她只挖了一株。她沒說剩下的會等。'] }], after: [{ k: 'place', nook: 'nook:wheat.empty-pot', state: 'tag' }, { k: 'bond', who: 'person:n17', n: 3 }] } ] },
    ], after: [{ k: 'pay', n: 16 }] },
  { id: 'wheat.comb', kind: 'quest', name: '是不是木頭的', who: 'person:n134', from: '茶鈴一邊梳頭一邊講故事，梳完就停。銅灰把梳子藏起來，以為這樣她就得一直講下去。故事的後半段茶鈴自己也沒聽過，她母親每次都在同一個地方梳完。', links: ['quest:wheat.thumb', 'legend:a.knock-back'],
    ask: ['我的梳子呢？木頭的，缺兩齒，你有沒有看到？', '剛剛還坐在這裡講到……哎，講到哪了？'], why: '她找的是梳子，真正掛心的是故事斷在哪裡。', turn: '梳子被一個想聽完故事的孩子藏起來了。', snag: 'missing', plight: 'forgetful', drop: '沒關係，我再問下一個。你是不是剛剛那個？',
    beats: [
      { id: 'bench', do: 'search', at: 'place:lane.wheat', hint: '茶鈴常坐在麥香街的長椅上梳頭。', say: [{ who: 'me', text: ['椅子上沒有，椅子下也沒有。', '椅背後面有一小堆瓜子殼，是一個人蹲著聽了很久的量。'] }], next: 'boy' },
      { id: 'boy', do: 'talk', at: 'person:n249', hint: '銅灰走過去的時候，口袋露出兩根木齒。', say: [{ text: ['梳子……在我這。', '她梳完就不講了。每次都停在門打開的地方。'] }], next: 'what' },
      { id: 'what', do: 'choose', at: 'person:n249', hint: '銅灰把梳子握得很緊。', next: [
        { id: 'return', pick: '「走，我們拿去還。你替她梳。」', to: 'brush', after: [{ k: 'give', item: 'thing:tool.lost-comb', n: 1 }] }, { id: 'ask', pick: '「你先藏著。我去把後半段問出來。」', to: 'story' } ] },
      { id: 'brush', do: 'give', at: 'person:n134', what: 'thing:tool.lost-comb', hint: '帶著銅灰，把梳子還給茶鈴。', say: [{ text: ['哎，輕一點，那邊打結。對，就是木頭的。', '講到哪？講到門打開了。坐好，這段我今天用編的。'] }], after: [{ k: 'bond', who: 'person:n249', n: 3 }], next: null },
      { id: 'story', do: 'listen', at: 'person:n134', hint: '坐到茶鈴旁邊，問她門後面是誰。', say: [{ text: ['門後面？我娘每次講到這裡，我的頭就梳好了。', '她只說，裡面的人也敲了兩下。然後就叫我去睡。'] }], after: [{ k: 'bond', who: 'person:n134', n: 2 }, { k: 'give', item: 'thing:food.tooth-candy', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 4 }] },
  { id: 'wheat.thumb', kind: 'quest', name: '底下那個印子', who: 'person:n262', from: '藍蜜的祖母的祖母是從昨日街上來的人之一。第一批在廣場醒來的人記得手藝，不記得來處；麵包底下按拇指印就是其中一樣手藝。', links: ['quest:river.under-address', 'quest:forest.orange-move', 'legend:a.thirteenth'],
    ask: ['祖母烤的麵包，底下都有一個拇指印。', '我想再摸一次。店裡賣的，底下都是平的。'], why: '她快要想不起祖母的手有多大了。', turn: '地底那條街的爐磚上，有一個剛好放得進她拇指的印子。', snag: 'distance', plight: 'old', drop: '不急。我都等到頭髮白了。',
    beats: [
      { id: 'down', do: 'go', at: 'place:old', hint: '有人說舊環北邊埋著一條街。有街，就有麵包爐。', say: [{ who: 'me', text: ['一整條街，門都關著。', '有一家的門楣特別黑，是煙燻出來的。'] }], next: 'tile' },
      { id: 'tile', do: 'take', at: 'place:old', what: 'thing:keep.oven-tile', hint: '爐口有一塊磚鬆了。', say: [{ who: 'me', text: ['「粉兩杯，鹽一把，底下按一下。」', '磚角有個燒進去的拇指印。你的放不進去，太大了。'] }], next: 'bake' },
      { id: 'bake', do: 'make', what: 'thing:food.every-one-loaf', hint: '拿磚去問木針怎麼烤，然後自己烤一爐。底下要按。', say: [{ who: 'person:n0', text: ['按的時候想一個人。', '你想誰都行，麵粉不會說出去。'] }], next: 'loaf' },
      { id: 'loaf', do: 'give', at: 'person:n262', what: 'thing:food.every-one-loaf', hint: '把麵包拿給藍蜜，也讓她看看那塊磚。', say: [{ who: 'me', text: ['藍蜜沒有吃。她把拇指放進磚角的印子裡。', '剛剛好。'] }], next: 'where' },
      { id: 'where', do: 'choose', at: 'person:n262', hint: '她抬頭問你：「這塊磚哪裡來的？」', next: [
        { id: 'street', pick: '「地底下有一條街。人都只是出去一下。」', to: null, say: [{ text: ['祖母說過，門不要鎖，大家只是出去一下。', '我一直以為她在說我們家。'] }], after: [{ k: 'bond', who: 'person:n262', n: 3 }, { k: 'talk', rumor: 'rumor:city.thumb-print' }] },
        { id: 'craft', pick: '「很舊的爐子。手藝大概傳得很遠。」', to: null, say: [{ text: ['手也會傳的。你看，我孫女的也一樣大。', '麵包我們一人一半。底下有印子的那半給你。'] }], after: [{ k: 'bond', who: 'person:n0', n: 2 }, { k: 'give', item: 'thing:food.every-one-loaf', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 20 }] },
  { id: 'wheat.two-dumplings', kind: 'quest', name: '兩份霧餃', who: 'person:n23', from: '棉籃的搭檔某個霧雨天在橋頭街的橋上跟他換班，說去買兩份霧餃就回來，沒有再出現過。栗安只在雨天和霧天出攤，就是為了棉籃。', links: ['quest:wheat.loud-board', 'thing:raw.fog-moss'],
    ask: ['缺一個撐棚子的。下雨或起霧才要來。', '工錢是一顆霧餃。我看它，它也在看我。'], why: '他想讓棉籃吃到熱的，可是當時先看到那個搭檔走掉的人是他，他不敢講。', turn: '棉籃買的第二份，每次都擺在橋欄上，擺到涼。', snag: 'weather', plight: 'lonely', board: 'place:lane.bridgehead', drop: '好。棚子歪一點也能撐。',
    beats: [
      { id: 'stall', do: 'guard', at: 'place:lane.bridgehead', n: 8, when: { weather: ['rain', 'fog'] }, hint: '下雨或起霧的時候，去橋頭街替栗安撐棚子。', say: [{ text: ['第一個來的一定是棉籃。買兩份，罵我一句。', '……你看，往橋那邊走了。'] }], next: 'rail' },
      { id: 'rail', do: 'look', at: 'place:town.bridge3', hint: '跟到橋頭街的橋上看看。', say: [{ who: 'me', text: ['橋欄上擺著一份霧餃，還在冒煙。', '底下的木頭有一圈一圈的油印，全在同一個位置。'] }], next: 'bridge' },
      { id: 'bridge', do: 'choose', at: 'place:town.bridge3', hint: '棉籃站在橋的另一頭，背對著你。', next: [
        { id: 'sit', pick: '在橋欄邊坐下', to: 'share' }, { id: 'hot', pick: '回去拿一份熱的，把涼掉的換下來', to: 'swap' } ] },
      { id: 'share', do: 'try', how: 'sit', at: 'place:town.bridge3', hint: '坐下來，等棉籃開口。', say: [{ who: 'person:n58', text: ['那份是我搭檔的。雨天都在這裡換班。', '人沒來換，我就不算下班。', '涼了難吃。你吃。以前也是分著吃的。'] }], after: [{ k: 'bond', who: 'person:n58', n: 3 }], next: null },
      { id: 'swap', do: 'give', at: 'place:town.bridge3', what: 'thing:food.mist-dumpling', hint: '買一份剛出籠的，放到橋欄上。別出聲。', say: [{ who: 'me', text: ['棉籃沒有回頭。', '過了一會兒，一隻手套伸過來，蓋在熱的那份上面。'] }], after: [{ k: 'bond', who: 'person:n23', n: 2 }, { k: 'stock', item: 'thing:food.mist-dumpling', n: 4 }], next: null },
    ], after: [{ k: 'pay', n: 6 }] },
  { id: 'wheat.cut-string', kind: 'quest', name: '線是自己剪的', who: 'person:n153', from: '露鹽的姊姊楓鈴在望風營地跑信，很少回家。露鹽等順風的日子剪斷風箏線，讓風箏飛到望風丘那棵樹上，姊姊會去拿。', links: ['quest:wheat.outgrown-coat', 'quest:meadow.lamp-ahead', 'gear:wear.kite-wing'],
    ask: ['我的風箏飛走了。線斷的。', '不用撿。你順便看一下它停在哪，就這樣。'], why: '他想知道姊姊有沒有收到。', turn: '風箏線是他自己剪的，背面寫著給姊姊的話。', snag: 'height', plight: 'child', drop: '我就說不用撿。',
    beats: [
      { id: 'hill', do: 'go', at: 'place:wind', when: { weather: ['wind'] }, hint: '起風的日子，順著風一直走到望風丘頂。', say: [{ who: 'me', text: ['丘頂只有一棵樹，樹上掛著半張笑臉。', '草屑從你腳邊往東飄，飄進崖腳一道黑黑的縫。'] }], next: 'back' },
      { id: 'back', do: 'look', at: 'place:wind', hint: '爬上樹，把風箏翻過來看。', say: [{ who: 'me', text: ['尾線的切口很平，是剪的。', '背面寫著：「營地有沒有糖？」', '底下另一種字：「沒有。寫大一點，姊姊看不清。」'] }], next: 'kite' },
      { id: 'kite', do: 'choose', at: 'place:wind', hint: '風還在吹，往營地那邊。', next: [
        { id: 'again', pick: '讓它再飛一次', to: 'fly' },
        { id: 'home', pick: '拿回去給露鹽', to: null, say: [{ text: ['誰叫你拿回來的。', '她寫什麼？唸給我聽。小聲一點。'] }], after: [{ k: 'bond', who: 'person:n153', n: 2 }, { k: 'give', item: 'thing:food.rind-candy', n: 2 }] } ] },
      { id: 'fly', do: 'try', how: 'raise', at: 'place:wind', when: { weather: ['wind'] }, hint: '站到風裡，把它舉高，再放手。', say: [{ who: 'me', text: ['它歪了兩下，朝營地的煙飛過去。'] }], next: 'sister' },
      { id: 'sister', do: 'talk', at: 'person:n356', hint: '楓鈴在望風營地。看看她收到了沒有。', say: [{ text: ['又來了！你看，「糖」字寫得比人還大。', '這包幫我帶回去。就說是路上撿到的。'] }], after: [{ k: 'bond', who: 'person:n356', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 15 }] },
  { id: 'wheat.stool-at-dusk', kind: 'quest', name: '傍晚搬凳子的人', who: 'person:n81', from: '松橋守過根門，改不掉數人頭的習慣。沾白灰的靴子是石碑上刮掉自己名字的那個人：他住在爐灰巷底的夾牆裡，每天傍晚回去，凝最深的時候才出門添油，所以松橋從來沒看過他出來。', links: ['legend:a.last-slot', 'quest:wheat.comb', 'thing:tool.fold-stool'],
    ask: ['隔壁的松橋每天傍晚搬凳子出來，坐一下又搬回去，你說怪不怪？', '我賭他在等人。你去看，我輸了請你喝湯。'], why: '他在巷子裡住了很久，覺得大家都知道一件事，只有他不知道。', turn: '松橋在數靴子。有一雙每天進來，從來沒有出去過。', snag: 'doubt', plight: 'curious', drop: '欸，別走啊，我湯錢都準備好了。',
    beats: [
      { id: 'sit', do: 'try', how: 'sit', at: 'place:lane.ash', when: { hour: [17, 20] }, hint: '傍晚去爐灰巷，在松橋旁邊坐下，看他看什麼。', say: [{ who: 'me', text: ['松橋不看臉，只看靴子。進巷子一雙，他腳尖點一下。', '有一雙沾著白灰的走過去。他沒有點。'] }], next: 'tally' },
      { id: 'tally', do: 'look', at: 'place:lane.ash', hint: '凳子收走了，地上留著兩排短線。', say: [{ who: 'me', text: ['一排是出去的，一排是回來的。', '回來的那排，每天都多一道。'] }], next: 'ask' },
      { id: 'ask', do: 'talk', at: 'person:n374', hint: '問松橋，多的那一道是誰。', say: [{ text: ['白灰那雙。天天進來，沒有一天出去過。', '我守過根門。帳對不起來，我睡不著。'] }], next: 'boots' },
      { id: 'boots', do: 'choose', at: 'person:n374', hint: '巷底傳來靴子聲，很慢，往裡面走。', next: [
        { id: 'follow', pick: '跟著那雙靴子走到巷底', to: 'end' },
        { id: 'bet', pick: '先回去跟苔影說，他賭輸了', to: null, say: [{ who: 'person:n81', text: ['數靴子？我還以為有什麼愛情故事。', '願賭服輸，湯給你。……欸，那雙靴子，多大號？'] }], after: [{ k: 'bond', who: 'person:n374', n: 1 }, { k: 'bond', who: 'person:n81', n: 2 }, { k: 'give', item: 'thing:food.heling-soup', n: 1 }] } ] },
      { id: 'end', do: 'listen', at: 'place:lane.ash', when: { hour: [17, 22] }, hint: '跟在後面，別出聲。', say: [{ who: 'me', text: ['聲音停在巷底那面牆前面。牆邊擺著一雙靴子，還是暖的。', '牆後面，有人把油壺放到地上。'] }], after: [{ k: 'bond', who: 'person:n374', n: 3 }, { k: 'talk', rumor: 'rumor:city.white-boots' }], next: null },
    ], after: [{ k: 'pay', n: 4 }] },
  { id: 'wheat.bowing-wheat', kind: 'quest', name: '低頭的麥子', who: 'person:n16', from: '馱山獸每晚從水門外慢慢走過時，地底的細根會跟著牠的腳步動。麥子倒向牠走的那一邊。種田的棉丘以為田被什麼東西看上了。', links: ['quest:meadow.nothing-post', 'gear:blades.wheat-hook', 'legend:b.drag-marks'],
    ask: ['有人把鐮刀拿來，說下一紋不種了。我把它打成劍。', '打完我睡不著。你去問問棉丘，那塊田怎麼了。'], why: '他覺得自己幫忙毀掉了一件不該毀的東西。', turn: '麥子每晚自己低頭，全朝同一邊，過一會兒又站起來。', snag: 'dark', plight: 'afraid', board: 'place:b452', drop: '沒事，我去掃鐵屑。掃一掃就會想睡。',
    beats: [
      { id: 'why', do: 'talk', at: 'person:n470', hint: '棉丘住在麥香區。問他為什麼不種了。', say: [{ text: ['麥子好得很。你捏捏看，飽的。', '你凝的時候去站一次，就知道我為什麼不敢下刀。'] }], next: 'field' },
      { id: 'field', do: 'wait', at: { near: 'place:town.watergate', r: 45 }, n: 8, when: { hour: [22, 4] }, hint: '水門外的麥田。夜深了去，站在田埂上別動。', say: [{ who: 'me', text: ['沒有風。麥子一株一株低下頭，全朝北。', '腳底震了一下。很久，又一下。'] }], next: 'under' },
      { id: 'under', do: 'listen', at: { near: 'place:town.watergate', r: 45 }, when: { hour: [22, 5] }, hint: '蹲低，把手貼在地上聽。', say: [{ who: 'me', text: ['很慢的東西，從很遠的地方走過去。', '牠走遠了，麥子才一株一株站直。像讓路的人。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n470', hint: '棉丘問你：「你說，該不該割？」', next: [
        { id: 'cut', pick: '「割吧。最後一次，分給整條街。」', to: 'share' },
        { id: 'leave', pick: '「留著。讓路的總要有人當。」', to: null, say: [{ who: 'person:n470', text: ['那我立塊牌子，免得有人去踩。', '寫什麼好？就寫「借過」。'] }], after: [{ k: 'place', nook: 'nook:wheat.field-sign', state: 'pass' }, { k: 'talk', rumor: 'rumor:city.wheat-bows' }] } ] },
      { id: 'share', do: 'talk', at: 'person:n16', hint: '回鐵屑巷，告訴棉根割了。', say: [{ text: ['每戶一把，我門口也有。', '剩的鐵我又打了一把鐮刀。這回刃口朝原來那邊。'] }], after: [{ k: 'bond', who: 'person:n470', n: 2 }, { k: 'stock', item: 'thing:food.second-grind', n: 8 }], next: null },
    ], after: [{ k: 'pay', n: 14 }] },
];

/** 委託做完後，世界上看得到的痕跡。擺在哪裡由擺件器決定，所以寫得讓它出現在同一區的任何一處都說得通。 */
export const nooks: Nook[] = [
  { id: 'wheat.low-wall', set: 'bowl', fits: ['wall', 'corner'], zone: ['麥香區'], rare: 2, from: '櫟火和楓舟兩家中間的矮牆。吵架時東西從上面丟過去，和好時從上面遞過去。', links: ['quest:wheat.two-pies', 'person:n15', 'person:n82'],
    verbs: [{ label: '看牆上的盤子', say: ['一個空盤子，正中間放著一張紙條：「還你。洗過了。」'] }], states: { plates: { verbs: [{ label: '看牆上的盤子', say: ['兩個空盤子疊在一起，兩支叉子也疊在一起。', '紙條換了：「焦糖多放一點。」'] }] } } },
  { id: 'wheat.coat-hook', set: 'cloth', fits: ['door'], zone: ['麥香區'], rare: 3, from: '風衣屋的燈火每紋替同一個孩子做大一號的風衣。', links: ['quest:wheat.outgrown-coat', 'person:n18', 'gear:wear.outgrown-coat'],
    verbs: [{ label: '摸摸那件風衣', say: ['新的，還有漿味。袖子長得誰都不合身。', '領子裡有四個字，線頭藏得很好。'] }], states: { taken: { verbs: [{ label: '看空掉的掛鉤', say: ['衣服不見了。鉤子上換成一包糖，還有一道指甲劃的線。'] }] } } },
  { id: 'wheat.empty-pot', set: 'jar', fits: ['window'], zone: ['麥香區'], rare: 3, from: '綠瓶子每一盆都有名字。最小的那盆叫「別碰」。', links: ['quest:wheat.dont-touch', 'person:n17', 'place:table'],
    verbs: [{ label: '看名牌', say: ['「別碰」。你還沒伸手，它先縮了。'] }], states: { gone: { verbs: [{ label: '看空花盆', say: ['土還濕著。名牌翻到背面，寫著：「出去了，會回來坐。」'] }] }, tag: { verbs: [{ label: '看名牌', say: ['「別碰」旁邊多了一條舊布，寫著「也別碰」。', '葉子這幾天朝裡面長。'] }] } } },
  { id: 'wheat.field-sign', set: 'signpost', fits: ['path', 'clearing'], zone: ['meadow'], rare: 2, from: '棉丘的麥田，在水門外。', links: ['quest:wheat.bowing-wheat', 'person:n470', 'place:town.watergate'],
    verbs: [{ label: '看田邊的木樁', say: ['木樁上掛著一把沒磨的鐮刀。麥子都熟了，沒有人割。'] }], states: { pass: { verbs: [{ label: '讀牌子', say: ['「借過。」', '底下有人用炭添了一行：「請。」'] }] } } },
];
