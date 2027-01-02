/** 餘燈街角的文字。語氣依 docs/world：短句、具體、先抱怨天氣再談世界。 */
export type Mood = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export interface Talk { when?: 'early' | 'day' | 'dusk' | 'night' | 'rain' | 'fog' | 'wind' | 'badge' | 'nap' | 'rang'; mood: Mood; text: string[] }

export const NAMES: Record<string, string> = { heling: '禾鈴', muchuan: '木川', zhudan: '竹擔', yadou: '芽豆', azhen: '阿榛' };
export const JOBS: Record<string, string> = { heling: '餘燈老闆', muchuan: '常客', zhudan: '送貨員', yadou: '孩子', azhen: '城鎮守衛' };
export const HAIL: Record<string, { mood: Mood; text: string }[]> = {
  heling: [{ mood: 2, text: '找位子坐，都是空的。' }, { mood: 1, text: '又是你。水自己倒。' }],
  muchuan: [{ mood: 0, text: '嗯。' }, { mood: 1, text: '新來的登環者？' }],
  zhudan: [{ mood: 1, text: '小心腳邊，我剛放了箱子。' }, { mood: 2, text: '今天第三趟了！' }],
  yadou: [{ mood: 2, text: '你有劍！是真的劍！' }, { mood: 3, text: '你會跑嗎？' }],
  azhen: [{ mood: 0, text: '劍收好就行。' }, { mood: 1, text: '外面今天沒事。' }],
};
export const EXCUSE: Record<string, string> = { heling: '借過，湯要灑了。', muchuan: '讓一下。', zhudan: '借過借過，重！', yadou: '你擋到我了！', azhen: '請讓開通道。' };

export const TALK: Record<string, Talk[]> = {
  heling: [
    { when: 'badge', mood: 3, text: ['等等。你手上那個，哪裡來的？', '……這是三十六人的牌子。我奶奶也有一塊，她帶走了。', '你收著吧。別在門口拿出來。', '我一直說想知道她去了哪裡。你真的拿來了，我又不敢問了。'] },
    { when: 'rain', mood: 6, text: ['這種雨一下，地板就黏。', '樹脂雨，乾了會亮亮的。好看，但擦的人是我。'] },
    { when: 'fog', mood: 0, text: ['根又在吐霧了。', '霧重的時候燈要多點一盞。不是怕黑，是讓人找得到門。'] },
    { when: 'early', mood: 1, text: ['門口掃完才算開店。', '昨天的湯還有，今天的還在煮。你要哪一鍋？'] },
    { when: 'dusk', mood: 1, text: ['入夜了，燈要點上。', '大凝那九天，全城就剩這一盞。所以叫餘燈。', '規矩是最後回家的人熄燈。不過我們從來沒熄過。'] },
    { when: 'night', mood: 0, text: ['他們睡著就讓他們睡。', '樓上房間空著，床單是乾淨的。'] },
    { mood: 1, text: ['灰麥餅剛出爐，旁邊那盤自己拿。', '桌上的酒也是給客人的，別客氣。'] },
    { mood: 7, text: ['那邊多一副碗筷，你看到了？', '那是我奶奶的。每天擺，每天收。', '習慣而已。你別坐那個位子就好。'] },
  ],
  muchuan: [
    { when: 'badge', mood: 6, text: ['那塊牌子……', '我年輕時看過三十六個人從那個門走出去。走在最後面那個，回頭看了一眼。'] },
    { when: 'nap', mood: 0, text: ['……', '……魚……別跑……'] },
    { when: 'rain', mood: 2, text: ['下雨好啊，鏡水那邊的魚會浮上來。', '不過浮上來的，不一定都是魚。'] },
    { when: 'early', mood: 0, text: ['太早了，魚都還沒醒。', '我也沒醒。'] },
    { when: 'night', mood: 1, text: ['再一杯就回去。', '這句話我講了三十紋。'] },
    { mood: 6, text: ['你照過鏡水沒有？', '水裡的你會慢半拍。我那次抬手，他沒抬。', '從那天起，我就只坐在岸上釣了。'] },
    { mood: 1, text: ['這張椅子的腳是我弄歪的，所以它歸我。'] },
  ],
  zhudan: [
    { when: 'badge', mood: 3, text: ['哇，老東西。霜鈴鎮那邊有人收這個。', '不過我勸你別賣。那邊點名的時候，會多念一個名字。我送貨時聽過一次。'] },
    { when: 'rain', mood: 5, text: ['灰麥怕濕，我的背也怕。', '雨停之前，我就當這裡是倉庫。'] },
    { when: 'wind', mood: 4, text: ['這風！帽子已經送給草原了。', '風大就是上面那環在喘氣，習慣就好。'] },
    { when: 'night', mood: 1, text: ['收工了。腳不是我的了。', '一天走多少路？我只數箱子，不數路。'] },
    { mood: 2, text: ['麵包坊三箱，餘燈兩箱，攤子一箱。', '順序不能換。換過一次，禾鈴拿掃帚追了我半條街。'] },
    { mood: 6, text: ['千葉密林那條路我不走了。', '早上放在樹下的箱子，晚上離樹半步。箱子沒動，是樹動了。'] },
  ],
  yadou: [
    { when: 'badge', mood: 3, text: ['這個圖案跟石碑上面的一樣！', '左邊第三個名字旁邊也有。我每天都數，所以我知道。'] },
    { when: 'nap', mood: 0, text: ['……', '……我沒有睡……'] },
    { when: 'rang', mood: 2, text: ['是你敲的鐘對不對！', '大人說這個鐘是從地裡長出來的。我澆過水，它沒有變高。'] },
    { when: 'rain', mood: 2, text: ['你舔過雨嗎？甜甜的！', '阿榛說不可以舔。但是他自己也舔過。'] },
    { when: 'dusk', mood: 5, text: ['要回去了。為什麼光一定要變慢？'] },
    { mood: 2, text: ['橘子晚上都睡樓上，你摸牠要先讓牠聞手。', '橘子是貓。不是水果。'] },
    { mood: 1, text: ['門框要敲兩下再出去。', '這樣它才會記得你。你沒敲過對不對？'] },
  ],
  azhen: [
    { when: 'badge', mood: 3, text: ['遠征隊的牌子？這應該在石碑那邊。', '……算了，我沒看到。你小心保管。'] },
    { when: 'night', mood: 0, text: ['凝了以後別出城門。', '鬃尾狼不怕人，牠們怕燈。所以這條街的燈要亮著。'] },
    { when: 'fog', mood: 6, text: ['這種霧，五步外就看不清了。', '有人從門外喊你的名字，先別回。'] },
    { when: 'rain', mood: 5, text: ['盔甲裡也在下雨。', '你有沒有聞到？樹脂雨會有一點甜味。'] },
    { when: 'rang', mood: 6, text: ['剛剛敲鐘的是你？', '沒關係，可以敲。只是敲完會有人從窗戶看你。'] },
    { mood: 0, text: ['塔門開了以後，來的登環者越來越多。', '我負責記人數。出去的，和回來的。', '兩個數字還沒有對起來過。'] },
    { mood: 1, text: ['那塊石碑有三十六個名字。', '常有人在底下放花。我換班時會順便澆水。'] },
  ],
};

/** 可以用手做的事。say 為做完後的一句話。 */
export interface Deed { label: string; name: string; say?: string[] }
export const DEEDS: Record<string, Deed> = {
  door: { label: '推開', name: '推門' },
  knock: { label: '敲兩下門框', name: '敲木', say: ['出遠門前敲兩下。意思是：記得我。'] },
  sit: { label: '坐下', name: '坐下' },
  scene: { label: '看看', name: '湊熱鬧' },
  help: { label: '幫忙', name: '街頭幫手' },
  hush: { label: '聽', name: '路過聽見' },
  climb: { label: '爬', name: '攀上去' },
  glide: { label: '飛', name: '張開葉翼' },
  gust: { label: '乘風', name: '被風托起' },
  bounce: { label: '彈', name: '踩彈傘菇' },
  place: { label: '看', name: '走到有名字的地方' },
  rumor: { label: '記', name: '寫下一條路' },
  grain: { label: '找', name: '找到根粒' },
  ride: { label: '乘', name: '站上馱山獸' },
  tide: { label: '看', name: '遇見根潮' },
  hearken: { label: '聽', name: '聽石頭唱歌' },
  song: { label: '敲', name: '敲完一整首石歌' },
  keeper: { label: '聊', name: '拜訪住在獸背上的人' },
  squall: { label: '淋', name: '走進樹脂雲底下' },
  dew: { label: '撿', name: '撿到凝露' },
  craft: { label: '練', name: '練出一階熟練' },
  lamp5: { label: '點', name: '點亮地底的舊燈' },
  pith: { label: '碰', name: '碰到門後的光' },
  spire: { label: '走', name: '走進塔腹' },
  bud: { label: '喚醒', name: '喚醒一層樹架' },
  crown: { label: '飛', name: '從塔頂衝出去' },
  warden: { label: '數', name: '陪數輪者數完' },
  road: { label: '幫忙', name: '插手路上的事' },
  letter: { label: '讀', name: '撿到一封沒有署名的信' },
  friend: { label: '陪', name: '讓風鬃不再怕你' },
  wolves: { label: '戰', name: '擊退一群狼' },
  old: { label: '戰', name: '打倒老狼' },
  curio: { label: '湊近看', name: '店裡的怪東西' },
  landmark: { label: '細看', name: '地標' },
  feast: { label: '過節', name: '過節' },
  talk: { label: '搭話', name: '搭話' },
  lift: { label: '掀開鍋蓋', name: '掀鍋蓋', say: ['根薯、野蔥，還有一點燻肉。', '湯滾著，再等一會兒更好。'] },
  stoke: { label: '添一根柴', name: '添柴', say: ['火往上竄了一下。', '木頭裂開，冒出一小滴樹脂。'] },
  drink: { label: '拿起酒杯', name: '舉杯', say: ['樹脂蜜酒。先甜，後面有一點木頭味。', '杯子自己又滿了。禾鈴裝作沒看見。'] },
  eat: { label: '吃灰麥餅', name: '吃灰麥餅', say: ['外殼很硬，裡面還是熱的。', '有烤過的麥香，配湯更好。'] },
  bowl: { label: '看那副碗筷', name: '多擺的碗筷', say: ['碗是乾淨的，湯匙也是。', '椅子拉開了一點，像是等人坐下。'] },
  lamp: { label: '點燈', name: '點燈' },
  doorlamp: { label: '撥亮門燈', name: '燈禮', say: ['火苗站直了。', '大凝之後，每家門口都留一盞。'] },
  read: { label: '翻開日誌', name: '讀日誌' },
  strum: { label: '撥弦', name: '彈琴' },
  wash: { label: '捧水洗手', name: '洗手', say: ['水很涼，指縫裡的灰洗掉了。'] },
  chest: { label: '打開木箱', name: '開箱' },
  badge: { label: '拿起金屬牌', name: '遠征隊的牌子', say: ['一塊磨亮的圓牌，刻著三圈年輪。', '背面有兩個小字：禾穗。', '也許該拿給樓下的人看看。'] },
  pet: { label: '摸貓', name: '摸貓', say: ['先讓牠聞手。牠蹭了回來。', '呼嚕聲比身體還大。'] },
  draw: { label: '打一桶水', name: '打水', say: ['井很深，水面映著上環的根。'] },
  ring: { label: '拉鐘繩', name: '敲鐘', say: ['鐘聲往下傳，腳底先感覺到。'] },
  notice: { label: '看告示', name: '看告示' },
  touch: { label: '摸石碑', name: '摸石碑' },
  apple: { label: '拿一顆果子', name: '拿果子', say: ['攤子上寫著：登環者請自取，記得回來。'] },
  push: { label: '搖一搖木桶', name: '搖木桶', say: ['還有半桶，晃起來很沉。'] },
  smell: { label: '湊近聞花', name: '聞花', say: ['有點像蜜，又有點像剛鋸開的木頭。'] },
  shop: { label: '看看櫃檯', name: '逛店' },
  buy: { label: '買', name: '買東西' },
  errand: { label: '接跑腿', name: '跑腿' },
  gift: { label: '送東西', name: '送禮' },
  hammer: { label: '敲一下鐵砧', name: '打鐵', say: ['手一震，火星跳到鞋邊。', '聲音很亮，鐵匠點了點頭。'] },
  brew: { label: '攪一攪藥鍋', name: '熬藥', say: ['聞起來像雨後的樹皮。', '底下有一片葉子一直不肯沉。'] },
  cloth: { label: '摸布料', name: '摸布料', say: ['粗的是灰麥布，滑的是水絲。', '布角繡著很小的年輪。'] },
  tome: { label: '翻開一本書', name: '讀書' },
  bridge: { label: '扶著橋欄看水', name: '看運河', say: ['水慢慢往北流，倒影跟不太上。', '橋下有魚，影子比身體大。'] },
  tree: { label: '貼上樹根', name: '聽樹根', say: ['把手貼上去。很慢、很深，有東西在流。', '樹皮是暖的。'] },
};

export const PAGES: Record<string, { title: string; text: string[] }[]> = {
  read: [
    { title: '房客留下的日誌', text: ['第三天。這裡的人把白天叫做「流」，把夜晚叫做「凝」。我問為什麼，他們反問我不然要叫什麼。', '老闆會在樓下多擺一副碗筷。我以為是我的，坐下去，整間店忽然安靜了。', '第九天。明天出發去髓道。箱子裡的東西是在床底找到的，不是我的，我放回去了。希望下一個人比我勇敢，拿下去給她看。'] },
  ],
  notice: [
    { title: '城門告示', text: ['【守衛】凝時之後請勿出城。鬃尾狼近日靠近草原東側。', '【麵包坊】每天第一爐給送貨的人，第二爐才賣。請不要再問。', '【尋物】草帽一頂，被風帶走。拾獲請交給竹擔。'] },
    { title: '角落的小紙條', text: ['字很大，也很歪：', '「橘子不見了！！」', '下面又補一行：「找到了。在睡覺。」'] },
  ],
  touch: [{ title: '遠征隊石碑', text: ['初環曆二六六紋，三十六人由此出發。', '名字刻得很深，邊緣已經被摸圓了。左邊第三個是「禾穗」。', '最後一格是空的。那裡原本有字，被人用刀仔細磨掉了。'] }],
};
/** 居民從不說的詞。自動測試會檢查。 */
export const TABOO = ['太陽', '月亮', '星星', '死', '魔法', '咒語', '手機', '等級', '玩家'];
