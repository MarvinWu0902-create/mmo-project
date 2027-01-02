import type { Story } from './kit.ts';

/**
 * 故事線。編號以 `stories.` 開頭。兩條都由傳說與委託匯流：有幾章要先揭開某一條傳說才走得下去。
 * 後台真相見 legends/a.ts 開頭。栗穗就是四十六紋前走進塔裡的禾穗，年紀沒有變，自己不記得；這件事只用手藝、歌和一個字來暗示，沒有人說出口。
 */
export const stories: Story[] = [
  { id: 'stories.empty-seat', kind: 'story', name: '餘燈的空位', who: 'person:heling', from: '塔門打開以後，每晚有人閉著眼睛走進餘燈，坐在禾鈴奶奶的位子上喝一口湯，再把椅子推回去。那是登環者栗穗，白天完全不記得。木川看過那個推椅子的樣子，認得，不敢說。那副碗筷其實比奶奶更早：第九夜送油來的人喝完湯，請店家把碗先擺著，說後面還有人會到。', links: ['place:inn', 'tune:tunes.last-orders', 'gear:blades.tab', 'quest:gate.warm-seat', 'title:orders.late-one', 'nook:city.third-bowl', 'story:stories.two-counts'], why: '禾鈴想知道是誰喝的，又怕知道。', need: [{ did: 'legend:a.last-slot' }], chapters: ['湯少了一口', '炭線下面', '少的那一句', '嘴裡有湯味的人', '太鹹了', '碗比奶奶老', '要不要說', '晚到的人'],
    beats: [
      // 一　湯少了一口
      { id: 'less', do: 'talk', at: 'person:heling', chapter: 0, hint: '禾鈴站在窗邊那副碗筷前面，看了很久。', say: [{ mood: 3, text: ['你不要笑喔。奶奶那碗湯，最近早上都少一口。', '橘子嫌燙，木川嫌它不是酒，那是誰？', '你有沒有炭條？我們在碗裡畫條線，抓他。'] }], next: 'line' },
      { id: 'line', do: 'try', at: 'place:inn', when: { hour: [17, 23] }, need: [{ has: 'thing:tool.charcoal' }], chapter: 0, hint: '帶一截炭條，傍晚盛好湯以後，沿著湯面在碗裡畫一條線。', say: [{ who: 'me', text: ['你沿著湯面畫了一圈。線有點抖。'] }, { mood: 1, text: ['很好。歪的更好，他要是擦掉重畫，我認得出來。'] }], next: 'below' },
      // 二　炭線下面
      { id: 'below', do: 'look', at: 'place:inn', when: { hour: [4, 9] }, chapter: 1, hint: '初流的時候去看碗，要趕在禾鈴洗掉以前。', say: [{ who: 'me', text: ['湯在線的下面，低了一指寬。', '椅子跟昨晚一模一樣，連歪的角度都一樣。推它的人很熟。'] }], next: 'seen' },
      { id: 'seen', do: 'talk', at: 'person:muchuan', chapter: 1, hint: '木川每晚趴在旁邊那張桌子上。他一定看見了什麼。', say: [{ who: 'person:muchuan', mood: 7, text: ['有人來。眼睛閉著，走路不撞桌子。', '坐下，一口，起來，椅子推回去。', '那個推法我看過。你自己去聽。我講了你會以為我醉。'] }], next: 'hear' },
      // 三　少的那一句
      { id: 'hear', do: 'wait', at: 'place:inn', n: 40, when: { hour: [22, 3] }, chapter: 2, hint: '凝時在餘燈角落坐著，把燈遮住。聽到什麼都別出聲。', say: [{ who: 'me', text: ['椅子拉開。湯匙碰到碗邊，一下。', '有人在哼禾鈴收杯子的那首歌。哼到她每次停住的地方，沒有停。', '「風喝完了，換我喝。」'] }], next: 'song' },
      { id: 'song', do: 'talk', at: 'person:heling', chapter: 2, hint: '問禾鈴那首歌的後面是什麼。先別說你聽到了。', say: [{ mood: 0, text: ['後面？沒有後面。奶奶教我媽，我媽少記一句。', '我小時候亂接過，接「換橘子喝」。被打。', '你今天怎麼問東問西的？'] }], next: 'hum' },
      // 四　嘴裡有湯味的人
      { id: 'hum', do: 'listen', at: { near: 'place:lane.wheat', r: 40 }, when: { hour: [6, 18] }, chapter: 3, hint: '夜裡的腳步往麥香區去了。白天去麥香街走走，聽聽看誰在哼歌。', say: [{ who: 'me', text: ['麥子的聲音裡夾著一點調子。', '哼到那一句，又接下去了。哼的人好像不知道自己在哼。'] }], next: 'mouth' },
      { id: 'mouth', do: 'talk', at: 'person:n209', when: { hour: [6, 21] }, chapter: 3, hint: '哼歌的是住在麥香區的登環者栗穗。', say: [{ who: 'person:n209', mood: 0, text: ['你也是那天早上躺在地上的嗎？', '我每天早上嘴裡都有湯的味道。我以為大家都這樣。', '名字是攤販幫我湊的。我只記得後面那個「穗」。'] }], next: 'leaf' },
      // 五　太鹹了
      { id: 'leaf', do: 'make', what: 'thing:food.hesui-leaf', chapter: 4, hint: '禾穗有一味醃葉，餘燈很久沒有端出來了。燈堂坡的棉灰藏著做法。先混熟，學會了，做一碟。', say: [{ who: 'me', text: ['棉灰說的每一步你都照做了。', '嚐了一片。酸，鹹，葉梗有點硬。好像少了什麼。'] }], next: 'taste' },
      { id: 'taste', do: 'give', what: 'thing:food.hesui-leaf', at: 'person:n209', when: { hour: [6, 21] }, chapter: 4, hint: '帶去給栗穗嚐嚐看。什麼都別說，看栗穗怎麼吃。', say: [{ who: 'person:n209', mood: 3, text: ['太鹹了。葉子要先燙過，鹽留一半，起缸那天再放。', '梗要斜著切，老人家才咬得動。', '……我沒有做過這個。我怎麼會知道？'] }], next: 'bowl' },
      // 六　碗比奶奶老
      { id: 'bowl', do: 'look', at: 'place:inn', need: [{ did: 'legend:a.ninth-oil' }], chapter: 5, hint: '先弄清楚餘燈的油壺是誰留下的。然後把那副碗筷也翻過來看看。', say: [{ who: 'me', text: ['碗底有個缺了口的圈，裡面三點。跟油壺上的一樣。', '這只碗，比禾鈴的奶奶還老。'] }], next: 'ninth' },
      { id: 'ninth', do: 'talk', at: 'person:n146', when: { hour: [6, 21] }, chapter: 5, hint: '第九夜開門的是栗丘的祖父。去燈堂坡問他，送油的人後來怎麼了。', say: [{ who: 'person:n146', mood: 6, text: ['送油的？喝了一碗湯，坐在窗邊那個位子。', '喝完說碗先別收，後面還有人會到。', '等誰，他自己也講不出來！就這樣擺到現在，莫名其妙。'] }], next: 'set' },
      // 七　要不要說
      { id: 'set', do: 'give', what: 'thing:food.ember-soup', at: 'place:inn', chapter: 6, hint: '跟禾鈴學餘燼湯，自己煮一碗，擺到窗邊那個位子。', say: [{ mood: 1, text: ['你煮的？攪了四圈對不對，三圈就好。', '放那裡。好了，你手也空了，說吧。'] }], next: 'tell' },
      { id: 'tell', do: 'choose', at: 'person:heling', chapter: 6, hint: '禾鈴問你，到底抓到誰了。', next: [
        { id: 'truth', pick: '把那首歌、那碟醃葉，照順序全部告訴她', to: 'door', say: [{ mood: 3, text: ['麥香區那個？前天才來跟我借過鹽。'] }, { who: 'me', text: ['她把鍋蓋打開，蓋上，又打開。湯早就滾了。'] }, { mood: 7, text: ['那個人……睡得好嗎？有沒有吃飽？'] }], after: [{ k: 'bond', who: 'person:heling', n: 3 }] },
        { id: 'guest', pick: '只說：「請栗穗來吃頓飯，坐窗邊。」', to: 'door', say: [{ mood: 1, text: ['窗邊那張？你知道那張是誰的吧。', '……好。反正空著也是空著，它都空到會認人了。', '不過湯要自己端。那是老規矩。'] }], after: [{ k: 'place', nook: 'nook:city.third-bowl', state: 'two' }, { k: 'bond', who: 'person:n209', n: 3 }] },
        { id: 'sleeper', pick: '「是個睡不好的人。湯幫忙溫著就好。」', to: 'door', say: [{ mood: 1, text: ['睡不好喔。那要喝熱的才對。', '我留一盞小火，門也不閂。你別到處講，不然全城都要睡不好了。'] }], after: [{ k: 'title', id: 'title:orders.late-one' }, { k: 'bond', who: 'person:heling', n: 1 }] },
      ] },
      // 八　晚到的人
      { id: 'door', do: 'listen', at: 'place:inn', when: { hour: [5, 10] }, chapter: 7, hint: '找一天初流，去餘燈幫禾鈴開門。', say: [{ who: 'me', text: ['樓上的地板響了一聲。你以為是橘子，橘子在你腳邊。'] }, { mood: 0, text: ['昨晚又抬進來一個。抬的人沒留名字。', '我走不開，鍋子在叫。你去？'] }], next: 'soup' },
      { id: 'soup', do: 'give', what: 'thing:food.heling-soup', at: 'place:inn', chapter: 7, hint: '端一碗根薯湯到樓上去。', say: [{ who: 'me', text: ['門開了一條縫，有隻手把碗接進去，抖得湯都灑了。', '「這裡是哪裡？」門後面的人問，「我睡了多久？」'] }], next: 'first' },
      { id: 'first', do: 'choose', at: 'place:inn', chapter: 7, hint: '你也問過一樣的話。現在換你回答。', next: [
        { id: 'drink', pick: '「先喝。胃暖了再問。」', to: null, say: [{ mood: 2, text: ['欸！樓上的！那句是我的！', '……算了，送你。我聽你講，比我講好聽。'] }], after: [{ k: 'bond', who: 'person:heling', n: 2 }, { k: 'give', item: 'thing:food.heling-soup', n: 2 }] },
        { id: 'seat', pick: '「餘燈。樓下窗邊有你的位子。」', to: null, say: [{ who: 'me', text: ['門後面很久沒有聲音，然後是湯匙刮碗底的聲音。', '樓下，禾鈴又拿了一副碗筷出來。她沒有問是幾個人。'] }], after: [{ k: 'bond', who: 'person:heling', n: 1 }, { k: 'stock', item: 'thing:food.ember-soup', n: 2 }] },
      ] },
    ], after: [{ k: 'pay', n: 30 }, { k: 'bond', who: 'person:muchuan', n: 1 }] },

  { id: 'stories.two-counts', kind: 'story', name: '總簿上的兩個數字', who: 'person:azhen', from: '阿榛每天把出去的與回來的相減，從來沒有對起來過。把每一種漏掉的都補回去之後，帳其實是平的：遠征隊進塔三十五個，一個自己走到霜鈴鎮，剩下三十四個；塔門打開那天，廣場上醒來三十四個；髓門裡另外記著一個，是玩家。平了以後留下的問題更大：四十六紋的簿子裡，沒有玩家出去過的紀錄。', links: ['quest:gate.two-counts', 'quest:gate.first-line', 'quest:gate.standing-in-line', 'legend:a.knock-back', 'legend:a.last-slot', 'nook:city.gate-ledger', 'rumor:city.four-ledgers'], why: '他怕的不是數字錯，是數字對了，而他不知道要去跟誰說。', chapters: ['少算一個', '各記各的', '沒走城門的人', '門內一人', '送到門口', '每次都不一樣的名字', '石板上的印子'],
    beats: [
      // 一　少算一個
      { id: 'ask', do: 'talk', at: 'person:azhen', chapter: 0, hint: '阿榛又在算簿子。問他差多少。', say: [{ mood: 5, text: ['今天差一個。昨天也差一個。', '我數了四遍。會不會是我的眼睛壞了？', '你替我站一會兒草原門，用你的數字跟我比。'] }], next: 'stand' },
      { id: 'stand', do: 'guard', at: 'place:town.meadowgate', n: 20, when: { hour: [6, 18] }, chapter: 0, hint: '站在草原門邊，自己數一次。出去的、回來的，分開數。', say: [{ who: 'me', text: ['出去九個，回來八個。還是差一個。', '你又想了想。有個守衛提著梯子出去掛燈，在門外吃完一塊餅才進來。'] }], next: 'own' },
      { id: 'own', do: 'talk', at: 'person:azhen', chapter: 0, hint: '回去告訴阿榛，少算的是誰。', say: [{ mood: 3, text: ['掛燈的？那是自己人，自己人不用……', '要算。對，他也是走出去的。', '完了，我也每天出去掛燈。我從來沒有算過我。'] }], after: [{ k: 'bond', who: 'person:azhen', n: 1 }], next: 'north' },
      // 二　各記各的
      { id: 'north', do: 'look', at: 'place:town.rootgate', chapter: 1, hint: '別的城門怎麼記？先去根門翻簿子。', say: [{ who: 'me', text: ['根門照飯碗記。回來幾個人，就看用掉幾個碗。', '有個人每天吃兩碗，所以他每天都回來兩次。'] }], next: 'west' },
      { id: 'west', do: 'look', at: 'place:town.forestgate', chapter: 1, hint: '再去林門。', say: [{ who: 'me', text: ['林門的簿子畫滿了貓，貓跟貓中間擠著幾個正字。', '貓畫得很像。正字就不一定了。'] }], next: 'south' },
      { id: 'south', do: 'look', at: 'place:town.watergate', chapter: 1, hint: '最後一本在水門。', say: [{ who: 'me', text: ['水門一條船算一個。', '旁邊有一欄寫船上載了什麼。寫的是魚，人沒寫。'] }], next: 'rule' },
      { id: 'rule', do: 'choose', at: 'person:azhen', chapter: 1, hint: '四本簿子，四種算法。阿榛要你替他選一種。', next: [
        { id: 'face', pick: '畫臉：每個人畫一張小臉，回來就打勾', to: 'wall', say: [{ mood: 1, text: ['我只會畫圓的。', '先畫你。耳朵呢，耳朵要放在哪裡？'] }, { who: 'me', text: ['他畫了很久。看起來像一顆有想法的根薯。'] }], after: [{ k: 'bond', who: 'person:azhen', n: 2 }] },
        { id: 'slip', pick: '發條子：出去撕一半，回來對得上才算', to: 'wall', say: [{ mood: 0, text: ['條子好。條子不會因為吃兩碗就變兩個人。', '舊紙有一批印錯的，多了一格「門內」，便宜賣我。先用。'] }], after: [{ k: 'give', item: 'thing:tool.gate-slip', n: 4 }] },
      ] },
      // 三　沒走城門的人
      { id: 'wall', do: 'wait', at: 'place:lane.charcoal', n: 15, when: { hour: [16, 21] }, chapter: 2, hint: '四個門都對齊了，還是多。傍晚去東邊的炭火路坐坐，那裡緊貼著城牆。聽屋頂。', say: [{ who: 'me', text: ['頭上有布繃緊的聲音，然後是靴子踩到瓦片。', '一下。又一下。第三下踩破了，有人小聲說對不起。'] }], next: 'wings' },
      { id: 'wings', do: 'talk', at: 'person:azhen', chapter: 2, hint: '有人用葉翼從牆上飛回來。你自己可能也這樣做過。', say: [{ mood: 4, text: ['從上面回來的？那、那我站在底下看門，是在看什麼！', '沒關係。我去牆上釘一塊板子：「落地請畫一筆。」', '你上次也是用飛的對不對。畫一筆。現在。'] }], next: 'inside' },
      // 四　門內一人
      { id: 'inside', do: 'give', what: 'thing:tool.gate-slip', at: 'person:azhen', need: [{ did: 'legend:a.knock-back' }], chapter: 3, hint: '髓門那一頁的事查清楚以後，寫一張「門內一人」的出城條，交給阿榛。', say: [{ mood: 7, text: ['印錯的那一格，原來有用。', '人數，一。出去的時辰，不知道。回來的時辰，也不知道。', '我先寫淡一點，好不好？'] }], next: 'old' },
      // 五　送到門口
      { id: 'old', do: 'search', at: 'place:town.rootgate', need: [{ did: 'legend:a.last-slot' }], chapter: 4, hint: '弄清楚石碑最後一格以後，去根門的門房找四十六紋前的舊簿子。', say: [{ who: 'me', text: ['舊簿子墊在門房的桌腳底下。「出去：三十五。」', '下面用同一枝筆補了一行：「送到門口：一。不算。」'] }], next: 'strike' },
      { id: 'strike', do: 'choose', at: 'person:azhen', chapter: 4, hint: '阿榛看著「不算」那兩個字，筆停在半空中。', next: [
        { id: 'count', pick: '請他把「不算」劃掉', to: 'names', say: [{ mood: 0, text: ['在門口站了四十六紋，怎麼會不算。', '我替他開一欄。整本簿子裡，只有一個人的一欄。'] }], after: [{ k: 'bond', who: 'person:muchuan', n: 2 }] },
        { id: 'copy', pick: '請他照原樣抄，一個字都別動', to: 'names', say: [{ mood: 0, text: ['好。寫這行的人，那天一定也想了很久。', '「不算」。這兩個字，他壓得比別的都輕。'] }], after: [{ k: 'bond', who: 'person:azhen', n: 1 }, { k: 'give', item: 'thing:tool.chalk-end', n: 1 }] },
      ] },
      // 六　每次都不一樣的名字
      { id: 'names', do: 'talk', at: 'person:zhudan', when: { hour: [6, 20] }, chapter: 5, hint: '竹擔送貨到過霜鈴鎮，說那裡點名會多念一個名字。問他念的是誰。', say: [{ who: 'person:zhudan', mood: 6, text: ['每趟都不一樣啊！我數箱子數慣了，順便也數。', '數到三十四個，又從頭開始。一個都沒漏。', '點名的是個老人家。這只鈴是他們換下來的，你拿去。'] }], after: [{ k: 'give', item: 'thing:keep.roll-bell', n: 1 }], next: 'ring' },
      { id: 'ring', do: 'try', at: 'place:town.rootgate', need: [{ has: 'thing:keep.roll-bell' }], chapter: 5, hint: '帶著那只錫鈴到根門外面，照點名的規矩搖。', say: [{ who: 'me', text: ['聲音傳得很遠。你等了一會兒，沒有人應。', '念名字的人一定也等過。念了這麼多紋，他從來沒有念他自己的。'] }], next: 'stones' },
      // 七　石板上的印子
      { id: 'stones', do: 'try', how: 'point', at: 'place:town.square', when: { hour: [4, 7] }, chapter: 6, hint: '最後一欄。天剛流、攤子還沒擺的時候去廣場，把石板上沒長苔的人形一個一個指著數。', say: [{ who: 'me', text: ['攤子底下也有，有幾塊已經綠了。一共三十四塊，挨得很近。', '你醒來的那一塊在外面，離它們好幾步。'] }], next: 'sum' },
      { id: 'sum', do: 'talk', at: 'person:azhen', chapter: 6, hint: '把所有的數字帶回去，陪阿榛從頭加一次。', say: [{ mood: 3, text: ['出去，三十五。自己走到霜鈴鎮的，一。', '廣場上，三十四。', '對起來了。……那門內的那個「一」，要寫誰？'] }], next: 'last' },
      { id: 'last', do: 'choose', at: 'person:azhen', chapter: 6, hint: '他把筆遞給你。', next: [
        { id: 'mine', pick: '接過筆，寫上自己的名字', to: null, say: [{ mood: 4, text: ['寫好了？那我補前面那一欄，你是哪一天出去的。', '我翻過了。四十六紋，每一本。', '沒有你出去過的那一行。'] }], after: [{ k: 'bond', who: 'person:azhen', n: 3 }, { k: 'give', item: 'thing:tool.gate-slip', n: 1 }] },
        { id: 'open', pick: '把筆還給他：「先空著。」', to: null, say: [{ mood: 7, text: ['好。空著我就還有事做。', '好奇怪。兩個數字差一個的時候，我睡得比較好。'] }], after: [{ k: 'bond', who: 'person:azhen', n: 2 }, { k: 'give', item: 'thing:map', n: 1 }] },
        { id: 'seal', pick: '請他先別告訴任何人', to: null, say: [{ mood: 7, text: ['我不講。簿子我壓著。', '可是禾鈴每天都會問我，今天回來幾個。', '……我就說，跟昨天一樣。'] }], after: [{ k: 'place', nook: 'nook:city.gate-ledger', state: 'closed' }, { k: 'bond', who: 'person:heling', n: 1 }] },
      ] },
    ], after: [{ k: 'pay', n: 40 }, { k: 'talk', rumor: 'rumor:city.wake-day' }] },
];
