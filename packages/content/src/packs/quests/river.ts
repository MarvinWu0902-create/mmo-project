import type { Nook, Place, Quest } from '../kit.ts';

/** 委託・河岸區。編號以 `river.` 開頭。氣味：水與買賣。每一件都有人在算數目，算著算著算到別的事。 */
export const quests: Quest[] = [
  { id: 'river.three-forks', kind: 'quest', name: '第三把叉子', who: 'person:n168', from: '榛錘發現運河一紋比一紋淺。他把雙齒叉插在水底當刻度，對外只說是手滑掉下去的。水是從鏡水沼澤底下漏進根底的。', links: ['quest:river.salt-hull', 'quest:wheat.bowing-wheat', 'thing:tool.tide-stick'],
    ask: ['掉了三把叉子，撈回一把。', '還有兩把在穀倉路的橋下。看到了跟我講，不要下手摸。'], why: '他算出水在變少，不敢一個人知道，又不敢讓大家知道。', turn: '叉子是他故意插下去量水的。', snag: 'lie', plight: 'afraid', board: 'place:town.board', drop: '走走走，魚都給你講跑了。',
    beats: [
      { id: 'rail', do: 'look', at: 'place:town.bridge4', hint: '到穀倉路的橋，趴在橋欄上往下看。', say: [{ who: 'me', text: ['水底插著兩把叉子，站得直直的，排成一線。', '掉下去的東西不會站著。'] }], next: 'depth' },
      { id: 'depth', do: 'search', at: 'place:town.bridge4', need: [{ has: 'thing:tool.tide-stick' }], hint: '廣場的攤子有賣水位桿。買一支，伸下去量量看。', say: [{ who: 'me', text: ['叉柄上刻著一格一格的線，旁邊還有日子。', '水面離最早那條線，差了三指。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n168', hint: '榛錘在收線，收得很慢，在等你開口。', next: [
        { id: 'report', pick: '「水在變少。該讓守衛知道。」', to: 'gate' },
        { id: 'keep', pick: '「叉子留著。我有空也來看一眼。」', to: null, say: [{ text: ['……嗯。', '明天這個時候來。帶一條魚，人家才不會問你在看什麼。'] }], after: [{ k: 'place', nook: 'nook:river.depth-line', state: 'third' }, { k: 'bond', who: 'person:n168', n: 3 }] } ] },
      { id: 'gate', do: 'talk', at: 'person:n234', hint: '椿朮守水門，河水出城都從他腳邊過。', say: [{ text: ['變少？我還以為是橋長高了！', '好，我記下來，先不講。一講全城都來趴橋。'] }], after: [{ k: 'bond', who: 'person:n234', n: 2 }, { k: 'bond', who: 'person:n168', n: -1 }, { k: 'talk', rumor: 'rumor:city.river-finger' }], next: null },
    ], after: [{ k: 'pay', n: 7 }] },
  { id: 'river.short-stool', kind: 'quest', name: '矮了一截', who: 'person:n312', from: '餘燈窗邊那張空椅子少了一截腳，木川把借來的摺凳鋸了三塊去墊。這件事河岸的人都猜得到，所以人人勸竹線算了。竹線氣的是木川不肯開口，旁人替他開口更氣。', links: ['quest:river.hollow-weight', 'story:stories.empty-seat'],
    ask: ['木川借我的摺凳，還回來矮兩指。', '他說木頭會縮。你去問，問到他講人話。'], why: '整條河岸都替木川找理由，沒有人問過那張凳子是誰的。', turn: '木頭墊在那張空椅子底下，竹線老早就知道。他要的是木川親口說一聲。', snag: 'debt', plight: 'cheated', drop: '算了。我坐地上。',
    beats: [
      { id: 'stool', do: 'look', at: 'place:lane.west-bank', hint: '凳子就擺在西河岸。看看它怎麼縮的。', say: [{ who: 'me', text: ['三隻腳都短了兩指，鋸口還是白的。'] }], next: 'ask' },
      { id: 'ask', do: 'talk', at: 'person:muchuan', when: { hour: [17, 24] }, hint: '木川傍晚以後在餘燈，坐老位子。', say: [{ text: ['喔，那個。濕氣重，縮了。', '看我就好，別看窗邊那桌。'] }], next: 'chair' },
      { id: 'chair', do: 'look', at: 'place:inn', hint: '窗邊那桌有一張沒人坐的椅子。看看它的腳。', say: [{ who: 'me', text: ['椅腳墊著三小塊木頭，每塊兩指高。', '桌上一副乾淨的碗筷。椅子不晃了。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n312', hint: '竹線打斷你：「墊那張椅子，我知道。全城都知道。我問的是我的凳子。」', next: [
        { id: 'pull', pick: '去餘燈，把那三塊木頭抽回來', to: 'out' },
        { id: 'pay', pick: '「我賠你一張新的。」', to: 'fresh' } ] },
      { id: 'out', do: 'search', at: 'place:inn', hint: '蹲到窗邊那張椅子底下，把三塊木頭抽出來。', say: [{ who: 'me', text: ['椅子歪了一下，像有人剛站起來。', '木川看著你抽，沒有攔。禾鈴把臉轉過去洗杯子。'] }], after: [{ k: 'bond', who: 'person:muchuan', n: -2 }, { k: 'bond', who: 'person:heling', n: -1 }], next: 'glue' },
      { id: 'glue', do: 'talk', at: 'person:n312', hint: '把三塊木頭拿回去給竹線。', say: [{ text: ['三塊，都在。我自己黏。', '他說什麼？什麼都沒說？連一句「借的」都沒有？', '好。凳子高了。坐起來也沒有比較舒服。'] }], after: [{ k: 'bond', who: 'person:n312', n: 2 }], next: null },
      { id: 'fresh', do: 'give', at: 'person:n312', what: 'thing:tool.fold-stool', hint: '去攤子買一張新的摺凳賠他。', say: [{ mood: 6, text: ['新的。哼，新的就不會縮。', '你賠的，又不是他賠的。他還是不用開口。', '這個你收著，釣到的。下次別替他付。'] }], after: [{ k: 'bond', who: 'person:n312', n: -1 }, { k: 'give', item: 'thing:raw.mirror-scale', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 5 }] },
  { id: 'river.hollow-weight', kind: 'quest', name: '秤錘裡簽了名', who: 'person:n130', from: '榛影和蘆火的魚攤隔著河對望。蘆火挖空榛影的秤錘，讓他賣一斤虧半斤；榛影灌鉛到蘆火的秤錘裡，讓他被客人罵。兩個人都以為只有自己動過手。', links: ['quest:wheat.under-the-red', 'thing:driedfish', 'person:n77'],
    ask: ['榛影的秤有鬼！我買半尾，提回家比隔壁一尾還重！', '數目不對就是不對。你去買一份，我們拿回來比。'], why: '她沒吃虧，就是覺得整條河岸在瞞她什麼，日子太閒。', turn: '兩個攤子互相在對方的秤上動手腳，一邊多，一邊少。', snag: 'rival', plight: 'bored', board: 'place:lane.east-bank', drop: '你們年輕人就是沒耐性。我自己去跟他吵。',
    beats: [
      { id: 'buy', do: 'take', at: 'person:n77', what: 'thing:driedfish', n: 2, hint: '到運河邊找榛影買小魚乾，看他怎麼秤。', say: [{ text: ['來來來，秤給你看，公道！', '奇怪，今天又賣得特別快，錢怎麼沒有變多？'] }], next: 'weight' },
      { id: 'weight', do: 'look', at: 'place:lane.east-bank', hint: '趁他招呼別人，掂一掂那顆秤錘。', say: [{ who: 'me', text: ['輕得不像鐵。底下塞著軟木，裡面挖空了。', '軟木上刻了個「火」字。動手的人還簽了名。'] }], next: 'rival' },
      { id: 'rival', do: 'talk', at: 'person:n488', hint: '對岸也有一攤賣魚的，叫蘆火。', say: [{ mood: 2, text: ['我挖的！漂亮吧？他賣一尾虧半尾！', '……可是最近我的客人都說我少給。我的秤明明沒動過。'] }], next: 'do' },
      { id: 'do', do: 'choose', at: 'place:lane.east-bank', hint: '蘆火的秤錘重得拿不起來，裡面灌了鉛。兩攤都在收錢。', next: [
        { id: 'swap', pick: '趁他們隔著河對罵，把兩顆秤錘調過來', to: null, say: [{ who: 'me', text: ['空的到了蘆火那邊，灌鉛的到了榛影那邊。', '整個下午，兩個人都說今天的魚怪怪的。'] }], after: [{ k: 'bond', who: 'person:n77', n: 1 }, { k: 'bond', who: 'person:n488', n: -1 }, { k: 'give', item: 'thing:driedfish', n: 2 }] },
        { id: 'both', pick: '跟梧線說：「兩攤各買半尾，加起來就準。」', to: null, say: [{ text: ['一邊多一邊少，加起來剛好？', '那我以後兩邊都要罵！罵得比較均勻。'] }], after: [{ k: 'bond', who: 'person:n130', n: 3 }, { k: 'stock', item: 'thing:driedfish', n: 6 }] } ] },
    ], after: [{ k: 'pay', n: 3 }] },
  { id: 'river.fifth-bridge', kind: 'quest', name: '第五座橋', who: 'person:n338', from: '考題問城裡有幾座橋，答案是四。豆澤畫了一隻羊站在橋上。高地的岩羊真的會在初流時排隊過根橋，去捲皮谷舔樹皮上的鹽。', links: ['quest:river.who-mended', 'quest:meadow.goat-words', 'place:b545'],
    ask: ['考題：「城裡有幾座橋。」有人交來一隻羊。', '去查。那孩子不會亂畫羊。'], why: '他教了一輩子標準答案，很想被推翻一次。', turn: '羊真的會過橋，還會排隊。', snag: 'rule', plight: 'curious', board: 'place:town.board', drop: '那就先扣分。用鉛的寫，擦得掉。',
    beats: [
      { id: 'kid', do: 'talk', at: 'person:n476', hint: '畫羊的是鐵砧區的豆澤。問他在哪看到的。', say: [{ text: ['根門出去那座，樹根做的！', '要很早很早。牠們一次只過一隻，會排隊喔。'] }], next: 'there' },
      { id: 'there', do: 'go', at: 'place:river.root-bridge', hint: '出根門往北，小路過水的地方有一座根做的橋。', say: [{ who: 'me', text: ['橋面中間磨得發亮，是蹄子磨的。', '對岸那條長谷裡，滿地都是捲起來的樹皮。'] }], next: 'queue' },
      { id: 'queue', do: 'wait', at: 'place:river.root-bridge', n: 8, when: { hour: [4, 8] }, hint: '初流的時候，躲在橋邊別動。', say: [{ who: 'me', text: ['六隻岩羊排在橋頭。前一隻踏上對岸，後一隻才抬腳。', '最小的那隻走到一半，停下來看了你一眼。'] }], next: 'mark' },
      { id: 'mark', do: 'choose', at: 'person:n338', hint: '柚根的紅筆停在那隻羊上面。', next: [
        { id: 'all', pick: '「那題改成五座。全班都算對。」', to: null, say: [{ text: ['城裡的橋，城外的羊。勉強。', '明天全班去數羊。數錯的，把橋抄十遍。'] }], after: [{ k: 'place', nook: 'nook:river.chalk-bridge', state: 'five' }, { k: 'bond', who: 'person:n476', n: 2 }] },
        { id: 'note', pick: '「他答的是另一題。替那隻羊出一張新考卷。」', to: null, say: [{ text: ['題目有了：「羊過橋，為什麼要排隊？」', '答案我不知道。不知道才值得考。這張你留著。'] }], after: [{ k: 'bond', who: 'person:n338', n: 3 }, { k: 'give', item: 'thing:keep.fifth-question', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 15 }] },
  { id: 'river.third-cap', kind: 'quest', name: '第三步別踩', who: 'person:n241', from: '蕈盤步道的第三片傘快斷了。霧影每天傍晚下水用肩膀頂住，因為竹鈴那時候會唱著歌走過去。', links: ['quest:river.eight-leaves', 'thing:food.step-jam'],
    ask: ['第三步別踩。傍晚以前別踩。', '（字很小。旁邊又擠了一行：傍晚以後可以。）'], why: '他喜歡竹鈴，講話又太小聲，只好把橋撐起來。', turn: '第三步到了傍晚特別穩，因為底下有人。', snag: 'broken', plight: 'in-love', board: 'place:camp4', drop: '……（他點了一下頭，把紙轉回去）',
    beats: [
      { id: 'cap', do: 'look', at: 'place:river.cap-walk', hint: '水邊營地往南，蕈盤鋪成的步道。看看第三片。', say: [{ who: 'me', text: ['第三片傘裂了一半，比別的低。', '傘底有兩個肩膀寬的印子，還是濕的。'] }], next: 'dusk' },
      { id: 'dusk', do: 'wait', at: 'place:river.cap-walk', n: 8, when: { hour: [16, 20] }, hint: '傍晚躲進蘆葦，看誰要過橋。', say: [{ who: 'me', text: ['有人唱著歌走過來。霧影先下了水，把第三片頂平。', '歌聲過去很遠，他才敢喘氣。'] }], next: 'singer' },
      { id: 'singer', do: 'talk', at: 'person:n257', hint: '唱歌的是竹鈴。問她這座橋好不好走。', say: [{ text: ['好走啊！第三步最好，踩下去暖暖的。', '我每天繞這條路，就為了踩那一步。好笑吧？'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n241', hint: '霧影在擰衣服，擰得很仔細。', next: [
        { id: 'mend', pick: '「我去把傘綁牢。你不用再下水了。」', to: 'tie' },
        { id: 'stand', pick: '「明天別下水。站在第三步上等。」', to: null, say: [{ mood: 4, text: ['站在……上面。', '那衣服要是乾的。……我去借一件。'] }], after: [{ k: 'bond', who: 'person:n241', n: 2 }, { k: 'bond', who: 'person:n257', n: 2 }] } ] },
      { id: 'tie', do: 'mend', at: 'place:river.cap-walk', what: 'thing:raw.trip-vine', n: 2, hint: '草原的絆腳藤最韌。拿兩條，把第三片傘綁牢。', say: [{ text: ['很牢。謝謝。', '……那我傍晚要做什麼。'] }], after: [{ k: 'place', nook: 'nook:river.third-step', state: 'tied' }, { k: 'give', item: 'thing:food.step-jam', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 12 }] },
  { id: 'river.who-mended', kind: 'quest', name: '誰先補好的', who: 'person:n455', from: '最北邊的老根橋不是城裡人蓋的。橋縫裡住著吐水絲的小蟲，每晚把裂開的地方重新縫上；蕨安每紋刮掉牠們的絲，再填自己的灰泥。', links: ['quest:river.fifth-bridge', 'thing:raw.water-silk'],
    ask: ['有人半夜補我的橋。最北邊那座。', '補得比我好。我要知道是哪個混帳。'], why: '他怕城裡已經不需要他這個補橋的。', turn: '縫是蟲補的，而他每紋刮掉的正是撐住橋的東西。', snag: 'dark', plight: 'rivalrous', board: 'place:town.bridge1', drop: '哼，我自己守。上次睡著是因為風舒服。',
    beats: [
      { id: 'watch', do: 'guard', at: 'place:town.bridge1', n: 10, when: { hour: [20, 4] }, hint: '凝的時候，到最北邊的橋上守著。', say: [{ who: 'me', text: ['一個人也沒有來。', '橋縫裡有很細的聲音，像誰在嘴裡抿線頭。'] }], next: 'seam' },
      { id: 'seam', do: 'look', at: 'place:town.bridge1', hint: '拿燈湊近橋縫。', say: [{ who: 'me', text: ['小蟲一隻挨著一隻，吐絲，拉緊，再吐。', '刮過灰泥的地方，斷掉的絲有好幾層。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n455', hint: '蕨安扛著灰桶，問你是誰。', next: [
        { id: 'stop', pick: '「把鏟子收起來。你刮掉的才是橋。」', to: null, say: [{ text: ['我刮了八紋。', '牠們補了八紋，也沒罵過我一句。……這捲是早上掉下來的，你拿去。'] }], after: [{ k: 'give', item: 'thing:raw.water-silk', n: 1 }, { k: 'stock', item: 'thing:raw.water-silk', n: 3 }] },
        { id: 'move', pick: '「借幾隻去別座橋。看牠們肯不肯。」', to: 'carry' } ] },
      { id: 'carry', do: 'wait', at: 'place:town.bridge4', n: 6, when: { hour: [20, 5] }, hint: '捧著蟲，到穀倉路的橋上，放在裂縫旁邊等。', say: [{ who: 'me', text: ['牠們在縫口繞了一圈，又全部爬回你手上。'] }, { text: ['不肯？', '那座橋是誰蓋的，為什麼只補那一座？……我明天去問阿公。'] }], after: [{ k: 'bond', who: 'person:n455', n: 3 }], next: null },
    ], after: [{ k: 'pay', n: 8 }] },
  { id: 'river.salt-hull', kind: 'quest', name: '船底有鹽', who: 'person:n280', from: '蘆丘小時候被人從草井裡抱出來，身上全是鹽，手裡抓著一條船模。根底的湖以前跟更外面的水相通。他只記得搖晃和鹹味，大家都笑他編故事。', links: ['quest:river.three-forks', 'quest:forest.count-for-me', 'legend:b.well-hat', 'place:lake'],
    ask: ['你別笑。', '鏡水心，草井。這兩個地方，哪裡是鹹的，回來跟我說。'], why: '他想證明自己記得的那片大水不是作夢。', turn: '沼澤是淡的，鹹的是草井底下吹上來的風。', snag: 'memory', plight: 'returning', drop: '嗯。大家都很忙。',
    beats: [
      { id: 'mirror', do: 'search', at: 'place:mirror', hint: '沿著河一直往南，到水不動的地方，舀一口嚐。', say: [{ who: 'me', text: ['淡的。', '水裡的你還沒喝，先皺了眉頭。'] }], next: 'well' },
      { id: 'well', do: 'listen', at: 'place:wellC', hint: '再去草井。井裡舀不到水，就嚐嚐它吹上來的風。', say: [{ who: 'me', text: ['風是暖的，一陣一陣，像有人在很遠的地方推水。', '你舔了舔嘴唇。鹹的。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n280', hint: '蘆丘沒有抬頭，手停在船模上。', next: [
        { id: 'sea', pick: '「草井底下吹上來的風，是鹹的。」', to: null, say: [{ text: ['我就說吧。我就說吧。'] }, { who: 'me', text: ['他拿袖子擦船身上刮掉的名字，擦了很久，擦出第二個字。', '「歸」的後面是「汐」。你們都不認得這個字。'] }], after: [{ k: 'bond', who: 'person:n280', n: 3 }, { k: 'talk', rumor: 'rumor:city.salt-wind' }] },
        { id: 'rope', pick: '什麼都不說，把垂過草井的繩子放到他手上', to: 'hand' } ] },
      { id: 'hand', do: 'give', at: 'person:n280', what: 'thing:tool.double-rope', hint: '一條雙回頭繩，在井口掛過，沾了一層白。', say: [{ text: ['這個結是我教的。這個鹽不是我的。', '你先別說是哪裡。讓我猜一晚上。好久沒有東西可以猜了。'] }], after: [{ k: 'bond', who: 'person:n280', n: 2 }, { k: 'give', item: 'thing:food.salt-fish', n: 1 }], next: null },
    ], after: [{ k: 'pay', n: 20 }] },
  { id: 'river.under-address', kind: 'quest', name: '水底第三戶', who: 'person:n155', from: '苔枝的祖母說過「等水退了就搬回去」，苔枝每紋寄一包家用到那條淹在鏡水底下的街。有誰把包裹整齊疊好，也把路掃乾淨，沒有人看過。', links: ['quest:river.salt-hull', 'quest:river.eight-leaves', 'place:old'],
    ask: ['地址：水底那條路，第三戶。', '我送九紋了，沒有一次有人簽收。這一紋換你去被笑。'], why: '他嘴上抱怨，其實九次都親自走到水上根。', turn: '第三戶門口的包裹，疊得比他丟的整齊。', snag: 'water', plight: 'hopeful', board: 'place:town.watergate', drop: '給我。我自己跑。反正鞋本來就是濕的。',
    beats: [
      { id: 'span', do: 'go', at: 'place:span', when: { hour: [5, 10] }, hint: '初流的水最清。走到水上根最高的地方往下看。', say: [{ who: 'me', text: ['石板路乾乾淨淨，連水草都沒有。', '第三戶的門口，方方正正疊著九包。'] }], next: 'label' },
      { id: 'label', do: 'look', at: 'place:span', hint: '這一紋這一包，寄件人是誰？', say: [{ who: 'me', text: ['寄件人：河岸區，苔枝。', '備註：「水退了請直接搬進去。門軸要上油。」'] }], next: 'send' },
      { id: 'send', do: 'choose', at: 'place:span', hint: '包裹在手上。底下那扇門關著。', next: [
        { id: 'drop', pick: '照地址，放手讓它沉下去', to: 'sink' }, { id: 'back', pick: '不投了，帶回去還給苔枝', to: 'ask' } ] },
      { id: 'sink', do: 'wait', at: 'place:span', n: 5, hint: '看著它到底。', say: [{ who: 'me', text: ['它斜斜地沉，落在路中間。', '你眨了一下眼。它端端正正疊在第九包上面。'] }], after: [{ k: 'talk', rumor: 'rumor:wild.under-sweeper' }, { k: 'bond', who: 'person:n155', n: 2 }], next: null },
      { id: 'ask', do: 'talk', at: 'person:n214', hint: '苔枝住河岸區。問問這包裡是什麼。', say: [{ text: ['哎呀，害你白跑。是門簾，照那扇門的尺寸做的。', '祖母說我們家在那裡，總要搬回去的。東西先到，人再到。'] }], after: [{ k: 'bond', who: 'person:n214', n: 3 }, { k: 'give', item: 'thing:raw.wheat-cloth', n: 2 }], next: null },
    ], after: [{ k: 'pay', n: 16 }] },
  { id: 'river.two-claims', kind: 'quest', name: '兩個人都說是他的', who: 'person:n72', from: '麥橋的孩子小時候掉進運河，被水推回岸邊。麥橋答應過河，等孩子長大就還它，存了半輩子，昨晚才丟下去，今早就被石鈴釣到。', links: ['quest:river.short-stool', 'quest:river.wheel-plank', 'place:town.wheel'],
    ask: ['我釣到一個錢袋！四十枚！', '兩個人說是他的。我只會審魚，你來審。'], why: '他其實想留著，越講越大聲是怕自己真的留著。', turn: '真正的主人說，錢袋沒有掉，是丟的。', snag: 'crowd', plight: 'guilty', board: 'place:town.board', drop: '那我先掛回魚鉤上，誰咬就是誰的。',
    beats: [
      { id: 'one', do: 'talk', at: 'person:n437', hint: '第一個來認的是守衛茶遠。問他裡面有什麼。', say: [{ text: ['我的！棕色的！濕的！四十枚！', '……石鈴喊得那麼大聲，誰都知道四十枚。好啦，我鬧他的。'] }], next: 'two' },
      { id: 'two', do: 'talk', at: 'person:n226', hint: '第二個是麥橋。他站在最後面，一直沒有往前。', say: [{ text: ['是我的。可是，我沒有要拿回來。', '孩子小時候掉下去，河把他推上來。我說等他長大就還。', '他昨天成家了。'] }], next: 'judge' },
      { id: 'judge', do: 'choose', at: 'person:n72', hint: '石鈴把錢袋塞給你：「你說，給誰？」', next: [
        { id: 'river', pick: '「是河的。」', to: 'toss' },
        { id: 'wheel', pick: '「河也要修輪子。拿去換汲水輪的板子。」', to: null, say: [{ text: ['四十枚全換？……好好好，全換！', '你審得比隊長快。他審一隻雞審了兩天。'] }], after: [{ k: 'bond', who: 'person:n72', n: 2 }, { k: 'stock', item: 'thing:nails', n: 6 }] } ] },
      { id: 'toss', do: 'try', how: 'raise', at: 'place:town.bridge3', hint: '到橋頭街的橋上，把錢袋舉高，放手。', say: [{ who: 'me', text: ['撲通。橋那一頭，麥橋朝水面點了一下頭。', '石鈴捂著眼睛，從指縫裡看。'] }], after: [{ k: 'bond', who: 'person:n226', n: 3 }], next: null },
    ], after: [{ k: 'pay', n: 4 }] },
  { id: 'river.fourth-bitter', kind: 'quest', name: '第四味', who: 'person:n12', from: '椿芽的第四味能讓苦留久一點，是為了記住一個搬走的人。她每次都故意白天去蜜階，鞋子被黏住就有理由回頭，這樣就不必決定要不要繼續記著。', links: ['quest:meadow.yellow-shoe', 'thing:bitter'],
    ask: ['第四味用完了。要蜜階邊上的痂菇。', '晚一點再去，等它硬了。……早去的話，鞋子要算你的。'], why: '她怕採到了就得繼續記得，採不到就要開始忘記。', turn: '樹脂裡黏著三雙她的鞋，鞋尖都朝著回家的方向。', snag: 'shame', plight: 'grieving', board: 'place:b344', drop: '好。那這個輪月的苦，就短一點。',
    beats: [
      { id: 'crust', do: 'go', at: 'place:meadow.honey-crust', when: { hour: [20, 5] }, hint: '水門往西南，小路走到底就是蜜階。等它凝住再上去。', say: [{ who: 'me', text: ['腳下的殼裂了幾道細紋，沒有黏住你。', '整片階梯透著光，像裡面還留著一點白天。'] }], next: 'shoes' },
      { id: 'shoes', do: 'look', at: 'place:meadow.honey-crust', hint: '樹脂裡有東西。湊近看。', say: [{ who: 'me', text: ['三雙鞋，鞋底都沾著七種苦味門口的白粉。', '每一雙的鞋尖，都朝著回城的路。'] }], next: 'pick' },
      { id: 'pick', do: 'take', at: 'place:meadow.honey-crust', what: 'thing:raw.crust-cap', n: 2, when: { hour: [20, 5] }, hint: '痂菇長在殼的邊緣。用刀尖挑。', say: [{ who: 'me', text: ['切下來的時候還是溫的。', '更下面一階，有兩隻很小的黃鞋。'] }], next: 'hand' },
      { id: 'hand', do: 'choose', at: 'person:n12', hint: '椿芽伸出手，眼睛看著你的鞋。', next: [
        { id: 'all', pick: '全部給她', to: 'brew' }, { id: 'one', pick: '只放一朵在她手上，問那三雙鞋', to: 'half' } ] },
      { id: 'brew', do: 'give', at: 'person:n12', what: 'thing:raw.crust-cap', n: 2, hint: '把兩朵痂菇交給椿芽。', say: [{ text: ['放進去，苦就會留著。', '那個人的聲音我記不得了。喝到這個的時候，還有一點點。'] }], after: [{ k: 'bond', who: 'person:n12', n: 2 }, { k: 'stock', item: 'thing:bitter', n: 6 }], next: null },
      { id: 'half', do: 'give', at: 'person:n12', what: 'thing:raw.crust-cap', hint: '給她一朵，另一朵你收著。', say: [{ text: ['你看到了。……我都白天去。', '黏住了就可以回頭，回頭就不用選。', '一朵就好。苦短一點，也許嚐得出別的。'] }], after: [{ k: 'bond', who: 'person:n12', n: 4 }], next: null },
    ], after: [{ k: 'pay', n: 18 }] },
  { id: 'river.wheel-plank', kind: 'quest', name: '修過了，別謝我', who: 'person:n124', from: '汲水輪十二個水斗都換過。十一片是半夜來修的人換的；第七片是棉鐘自己釘的，因為弄壞它的就是他。輪子轉快了魚不上鉤，他下雨天往輪軸塞石頭，塞壞了，再趁黑補回去，照樣刻上那句話。', links: ['quest:river.two-claims', 'quest:river.three-forks', 'place:town.wheel'],
    ask: ['輪子壞掉都是半夜有人修好！我要抓到他，跟他說謝謝！', '下雨天輪子轉最快，最容易壞。你跟我一起抓！'], why: '他想道謝，也想趁道謝的時候問人家收不收徒弟。', turn: '十二片裡有一片，是弄壞輪子的人自己釘的。', snag: 'rival', plight: 'child', board: 'place:town.wheel', drop: '那我自己抓！你走路小聲一點，不要把他嚇跑！',
    beats: [
      { id: 'spin', do: 'look', at: 'place:town.wheel', when: { weather: ['rain'] }, hint: '下雨時去看汲水輪，數一數哪幾片是換過的。', say: [{ who: 'me', text: ['十二片都刻著「修過了，別謝我」。第七片最新，釘子還亮著。', '輪軸裡卡著一顆圓石頭，中間有洞，是釣魚的人壓線用的。'] }], next: 'ask' },
      { id: 'ask', do: 'talk', at: 'person:n136', hint: '棉鐘天天坐在輪子對面釣魚。問他看到誰。', say: [{ mood: 6, text: ['沒看到。', '輪子轉那麼快，魚全跑到上游去。我是說，塞石頭的人也有他的道理。', '壞了不是有修嗎。修得比原來還牢。'] }], next: 'loose' },
      { id: 'loose', do: 'mend', at: 'place:town.wheel', what: 'thing:nails', hint: '把石頭挖出來，鬆掉的水斗拿鐵釘釘回去。', say: [{ who: 'me', text: ['石頭一拿掉，輪子轟地轉起來，濺了你一臉水。', '對岸的浮標全部亂晃。有人嘆了一口氣。'] }], next: 'rule' },
      { id: 'rule', do: 'choose', at: 'place:town.wheel', hint: '棉鐘提著空魚簍走過來。孩子在輪子底下拍手。石頭在你手上。', next: [
        { id: 'free', pick: '石頭丟進河裡，讓輪子愛轉多快就多快', to: null, say: [{ mood: 2, text: ['好快！比上次還快！', '是不是你半夜來修的？你收不收徒弟？'] }, { who: 'person:n136', mood: 6, text: ['十一紋的老位子。', '好，我搬去上游。那邊沒有輪子，也沒有魚。'] }], after: [{ k: 'place', nook: 'nook:river.wheel-board', state: 'free' }, { k: 'bond', who: 'person:n124', n: 2 }, { k: 'bond', who: 'person:n136', n: -3 }] },
        { id: 'rest', pick: '跟棉鐘說好：下雨天下午停一次，平常不准碰', to: null, say: [{ who: 'person:n136', text: ['一個下午。夠了，夠釣兩尾。一尾算你的。'] }, { mood: 6, text: ['可是下雨天它轉得最好看！', '你們大人都講好了，才來跟我講。'] }], after: [{ k: 'place', nook: 'nook:river.wheel-board', state: 'rest' }, { k: 'bond', who: 'person:n136', n: 2 }, { k: 'bond', who: 'person:n124', n: -2 }, { k: 'give', item: 'thing:driedfish', n: 1 }] } ] },
    ], after: [{ k: 'pay', n: 4 }] },
  { id: 'river.eight-leaves', kind: 'quest', name: '八枚買一張臉', who: 'person:n97', from: '鏡水記得前一天。椿雨有一天坐在岸邊，想著乾脆不要回城了，想了一整天才起來。倒影記住的是那一天，從此一直坐在那裡，沒有跟他走。', links: ['quest:river.third-cap', 'legend:a.mirror-hand', 'thing:raw.shadow-root'],
    ask: ['收購：你在鏡水裡的臉，一張八枚。', '站著讓水照一下就好。照到幾個，回來告訴我。'], why: '他自己的倒影不見了，他想知道是水壞了，還是他壞了。', turn: '椿雨不見的倒影，一直坐在岸邊的水裡。', snag: 'memory', plight: 'leaving', board: 'place:town.board', drop: '沒關係。……別在那裡丟石頭就好。',
    beats: [
      { id: 'why', do: 'talk', at: 'person:n97', hint: '找椿雨問清楚，臉要怎麼賣。', say: [{ text: ['我的不見了。', '往水裡看，有樹，有上面的根。沒有我。', '你去照。看你的還在不在。'] }], next: 'wave' },
      { id: 'wave', do: 'try', how: 'wave', at: 'place:mirror', hint: '到鏡水心，對著水面揮揮手。', say: [{ who: 'me', text: ['你揮手。水裡的你等了一下，才揮。'] }], next: 'two' },
      { id: 'two', do: 'look', at: 'place:mirror', hint: '別急著走。看看倒影的旁邊。', say: [{ who: 'me', text: ['水裡還有一個人，抱著膝蓋坐在你旁邊。是椿雨。', '岸上只有你。它抬頭看了看，往旁邊挪了半步。'] }], next: 'say' },
      { id: 'say', do: 'choose', at: 'person:n97', hint: '椿雨把八枚銅葉排在桌上，問你照到幾個。', next: [
        { id: 'tell', pick: '「兩個。你的還坐在那裡，不肯走。」', to: null, say: [{ text: ['坐著。', '……那天我坐了很久，想說不要回城了。', '後來我起來走了。我沒有跟它講。'] }], after: [{ k: 'bond', who: 'person:n97', n: 3 }, { k: 'talk', rumor: 'rumor:wild.sitting-shadow' }] },
        { id: 'go', pick: '「明天帶兩份午餐去。坐它旁邊，別盯著它。」', to: null, say: [{ text: ['它吃什麼。……跟我一樣吧。', '樹皮給你。晚上用石頭壓著，它會走。會走的東西我都留不住。'] }], after: [{ k: 'bond', who: 'person:n97', n: 1 }, { k: 'give', item: 'thing:raw.walker-bark', n: 2 }] } ] },
    ], after: [{ k: 'pay', n: 8 }] },
];

/** 兩座過水的橋原本就蓋好了，只是還沒有名字可以指。 */
export const places: Place[] = [
  { id: 'river.root-bridge', name: '根橋', x: 106, z: -163, r: 15, kind: 'wild', from: '根門外小路過水的地方，樹根編成的橋。', links: ['quest:river.fifth-bridge', 'quest:river.who-mended', 'place:town.rootgate'] },
  { id: 'river.cap-walk', name: '蕈盤步道', x: 85, z: 304, r: 14, kind: 'wild', from: '水邊營地往南，踩著大蕈盤過水的路。', links: ['quest:river.third-cap', 'place:camp4', 'place:mirror'] },
];

export const nooks: Nook[] = [
  { id: 'river.depth-line', set: 'carving', fits: ['bridge', 'water'], zone: ['河岸區'], rare: 3, from: '榛錘偷偷記的水位。', links: ['quest:river.three-forks', 'person:n168', 'thing:tool.tide-stick'],
    verbs: [{ label: '看橋墩上的刻線', say: ['一條一條的短線，越往下刻得越新。', '旁邊沒有寫這是什麼。'] }], states: { third: { verbs: [{ label: '看橋墩上的刻線', say: ['最下面多了一條，兩種刀痕，兩個人刻的。', '水面在它下面半指。'] }] } } },
  { id: 'river.chalk-bridge', set: 'chalk', fits: ['wall', 'bridge'], zone: ['河岸區'], rare: 2, from: '柚根的學生抄橋抄到牆上來了。', links: ['quest:river.fifth-bridge', 'person:n338', 'person:n476'],
    verbs: [{ label: '看牆上的粉筆字', say: ['「城裡有幾座橋：四。四。四。四。」抄了十遍。'] }], states: { five: { verbs: [{ label: '看牆上的粉筆字', say: ['「四」全部改成「五」。最後一個旁邊站著一隻羊。', '羊的前面還畫了一隻，再前面還有一隻。'] }] } } },
  { id: 'river.third-step', set: 'mushrooms', fits: ['water', 'shore'], zone: ['marsh'], rare: 3, from: '蕈盤步道旁的水邊，霧影每天下水的地方。', links: ['quest:river.third-cap', 'person:n241', 'place:river.cap-walk'],
    verbs: [{ label: '看水邊的鞋子', say: ['一雙鞋好好擺在傘底下，襪子摺在裡面。', '人在水裡，只露出頭頂。你假裝沒看見。'] }], states: { tied: { verbs: [{ label: '看水邊的鞋子', say: ['鞋子還在，是乾的。', '旁邊多了一雙比較小的，也是乾的。'] }] } } },
  { id: 'river.wheel-board', set: 'notice', fits: ['water', 'wall'], zone: ['河岸區'], rare: 3, from: '汲水輪換下來的舊板子，釘在河邊的牆上。', links: ['quest:river.wheel-plank', 'person:n124', 'place:town.wheel'],
    verbs: [{ label: '讀舊水斗的板子', say: ['「修過了，別謝我。」', '底下一個孩子的字：「偏要。」'] }], states: { free: { verbs: [{ label: '讀舊水斗的板子', say: ['「修過了，別謝我。」底下是孩子的字：「收徒弟嗎？」', '再底下釘著一枚魚鉤，鉤尖朝裡。沒有字。'] }] }, rest: { verbs: [{ label: '讀舊水斗的板子', say: ['「下雨天，下午停。」旁邊畫了一張哭臉。', '哭臉被雨淋糊了，有人又描了一次，描得更大。'] }] } } },
];
