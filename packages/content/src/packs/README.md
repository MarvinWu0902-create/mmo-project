# 給寫手：填資料，就會長出委託、傳說、裝備
**一個人只改自己的分冊。** 編號＝`檔名最後一段.英文短名`（`quests/gate.ts` → `gate.lamp-oil`），只用小寫英文、數字、連字號。欄位說明都在 `packages/core/src/daily/types.ts` 的註解。能挑的清單（圖示 ICONS、模型 SETS、特性 QUIRKS、動作 EMOTES、阻礙 SNAGS、處境 PLIGHTS、款式 SHAPES3）也在那裡，**只能挑，不能自創**。
## 去哪裡查
- **地名、店、房間編號、500 位居民、舊物品、狼窩**：同資料夾的 `IDS.md`。店寫 `place:b29`，街寫 `place:lane.anvil`，城門寫 `place:town.meadowgate`，居民寫 `person:heling` 或 `person:n37`，舊物品寫 `thing:ration`。
- **別人的分冊**：`grep -rn "id: '" packages/content/src/packs`。還沒交的可以先引用，前綴對就只算「待補」，整合前要歸零。
- 已有的世界：`docs/world/README.md`。**不可寫**「以前不只一隻馱山獸」；不可有等級、力量、敏捷、限時、簽到。
## 怎麼自己驗
`/home/claude/ops/heavy.sh npm run content`（九項，約十秒）。紅字會寫出是哪一件、為什麼；黃字是「有點像」與「待補」，請自己看一眼。交稿前全綠，並附上輸出。`reach` 會派機器人走完每條線的每一種走法，所以接不起來的線交不出去。
- 寫人或登環者，再加跑 `npx vitest run tests/daily-ids.test.ts`（名字、工作對不對得上身體）。整合者用 `STRICT=1 npm run content`（待補必須是 0）；遮名配對的題目用 `VOICE=/tmp/voice.txt npm run content` 出。
- 每本分冊裡標「示範」的幾件是走得通的範例，可以改寫或刪掉；刪之前 `grep` 一下有沒有人指向它。
## 用字
- 角色嘴裡不准出現 `TABOO`：太陽、月亮、星星、死、魔法、咒語、手機、等級、玩家。光＝琥珀，倒下＝歸根，一天＝初流／滿流／緩流／凝，年＝紋。也不准系統腔：任務、獎勵、解鎖、經驗值、NPC、副本、點擊、按鍵、道具。
- 一個對話框 42 字內，一次最多 3 框。短句、具體、先講眼前的事。不要每句都「……」，不要一直「不是 A，是 B」。
- 遮住名字要認得出是誰說的。看不懂的事可以不解釋，但 `from` 要寫清楚真相給審稿看。
## 每一件都要有
`id`、`from`（來歷）、`links`（連同本文引用，合計至少 3 件**不同的**東西；而且要有人指向它，小角落除外）。可加 `when`（`{ hour: [20, 5], weather: ['rain'] }`）與 `need`（`{ has } { leaf } { did, pick } { bond: [誰, 幾分] } { wears } { with } { not }`）。
## 委託 `quests/*`：動機、轉折、抉擇、餘波，四樣都要
```ts
{ id: 'gate.two-counts', kind: 'quest', name: '兩個數字', who: 'person:azhen', from: '阿榛的登記簿上，出去的比回來的多一個；多的那個是他自己漏記的。', links: ['place:town.tablet'],
  ask: ['幫我把登記簿拿去給石碑旁的人對一對。', '只是對數字，不用多問。'], why: '他怕是自己那天打瞌睡，漏了一個沒回來的人。', turn: '多出來的那個人，是他當時放出去找人的朋友。', snag: 'shame', plight: 'guilty', board: 'place:town.board', drop: '沒關係，我再數一次。',
  beats: [
    { id: 'count', do: 'look', at: 'place:town.tablet', hint: '到石碑底下，把名字數一遍。', say: [{ who: 'me', text: ['三十六個，最後一格是磨掉的。'] }], next: 'ask' },
    { id: 'ask', do: 'talk', at: 'person:muchuan', what: 'person:muchuan', when: { hour: [17, 24] }, hint: '木川傍晚以後都在餘燈。他那天也在門口。', say: [{ who: 'person:muchuan', text: ['那天門邊坐著一個守衛，頭一點一點的。', '後來有人跑出去，他沒抬頭。'] }], next: 'say' },
    { id: 'say', do: 'choose', at: 'person:azhen', hint: '回去找阿榛。要怎麼說？', next: [
      { id: 'tell', pick: '把木川看到的告訴他', to: null, say: [{ text: ['……果然是我。', '那一欄，我自己補上。'] }], after: [{ k: 'bond', who: 'person:azhen', n: 2 }, { k: 'open', ref: 'quest:gate.the-missing-one' }] },
      { id: 'hide', pick: '說數字對得起來', to: null, say: [{ text: ['是嗎。那就好。', '他把簿子闔上，沒有再打開。'] }], after: [{ k: 'bond', who: 'person:muchuan', n: -1 }] }] }],
  after: [{ k: 'pay', n: 8 }] }
```
- `beats` 第一項是起點；`next` 是下一拍的 id、選項、或 `null`（結束）。選項各自的 `after` 要不同。`fight` 寫 `what: 'foe:wolf', n: 2`；`take`／`give` 寫 `what`＋`n`；`wait`／`guard` 的 `n` 是遊戲分鐘（一天＝1440）；`try` 可寫 `how: 'knock'`。`at` 可以是圈：`{ near: 'place:circle', r: 30 }`。
- ❌「灰麥坊的麵包沒人送，請送去城門。」拿、給、收錢。沒有轉折、沒有選擇，`fetch` 會擋。純跑腿全部加起來不准超過一成。
- ❌ 跟另一件比，動詞順序、場所、阻礙、抉擇、餘波、處境六格有五格一樣：`reskin` 會擋。換人名不算新的。
## 傳說 `legends/*`：格式同委託，另加說法。至少三種、一對矛盾（同樣的 `clash`）、一種全錯
```ts
{ id: 'a.thirteenth', kind: 'legend', …, says: [{ by: 'person:muchuan', text: ['舊環的柱子十二根，我數過。'], truth: 'half', clash: 'n' }, { by: 'person:yadou', text: ['十三根！有一根會躲。'], truth: 'yes', clash: 'n' }, { by: 'person:n4', text: ['書上寫二十四。書不會錯。'], truth: 'no' }],
  proof: 'letter:wild.pillar-sketch', turns: [0, 2], opens: { ask: '那多出來的一根，是誰搬來的？', ref: 'legend:a.last-slot' }, beats: [/* 風聲 → 物證 → 自己試 → 揭露 */], after: [/* 世界變一處 */] }
```
- ❌ 三個人說同一件事、只是語氣不同。❌ 走到地點跳出一段真相：一定要有一拍是玩家**自己試**（`try`、`wait`、`listen`、`look`＋`when`）。
## 故事 `stories.ts`：同委託，另加 `chapters: ['空位', '油壺', …]`，每一拍寫 `chapter: 0`。❌ 一章只有對話。
## 一行一件的格式（✅ 可以　❌ 不行）
- **東西** ✅ `{ id: 'raw.resin-tear', name: '樹脂淚', icon: 'drop', tint: 36, stack: 20, price: 3, buys: ['herbs'], uses: [{ k: 'light', hours: 1 }, { k: 'craft', for: 'recipe:smith.warm-wraps' }], grow: { zone: ['meadow'], fits: ['tree'], by: 'hand', n: [1, 3], when: { weather: ['rain'] } }, say: '握久了會軟。', from, links }`　❌ `uses` 只有一種、或只能賣。有店賣的（`sold`）賣回去拿一半；撿來的寫 `buys`，`price` 是收購價。
- **裝備** ✅ `{ id: 'blades.long-breath', slot: 'blade', name: '慢燕', look: { shape: 'thin', tint: 200, trim: 'hem' }, feel: { windup: 0.03, recover: -0.06, weight: -1 }, quirk: 'quiet', wear: 200, price: 48, sold: ['b29'], say: '上一位主人說，它比他先回家。', from, links }`　❌ `feel: { weight: 0 }` 又沒有 `quirk`：跟別把一樣，不收。
- **配方** ✅ `{ id: 'smith.warm-wraps', name: '暖手布', at: 'loom', in: [['thing:patch', 2], ['thing:mane', 1]], out: ['gear:wear.warm-wraps', 1], craft: '鬃毛要逆著放，不然會扎。', teacher: 'person:n3', from, links }`　❌ 材料買齊、做好、賣掉會賺錢：`purse` 會擋。
- **風聲** ✅ `{ id: 'city.oil-jug', by: ['lampkeeper'], say: ['餘燈的油壺，每天早上都是滿的。', '禾鈴說她沒添過。'], note: '餘燈的油壺不用人添。', about: 'legend:a.ninth-oil', truth: 'half', wrong: '有人添，只是在凝時。', told: ['餘燈的油會自己長出來。'], from, links }`　❌「聽說東邊有寶物。」沒有指向任何一件東西；`truth` 不是 yes 卻沒寫 `wrong`。
- **書信** ✅ `{ id: 'city.short-list', title: '夾在門縫的單子', sort: 'list', by: 'person:n0', at: 'place:b2', text: ['鹽。蛋。別再買燭台。', '（最後一行被劃掉三次：問他要不要回來吃飯）'], from, links }`　❌ 沒署名也查不到是誰寫的；整篇在解釋世界設定。
- **人** ✅ `{ id: 'west.ropewright', body: 'n46', name: '木安', job: 'mason', want: '在牆裡留一塊刻自己名字的石頭。', hides: '那塊石頭已經放了，放錯了牆。', knows: [3 件以上], lines: { hail: [{ mood: 6, text: ['別靠牆，灰還沒乾。'] }], again, close, night, rain, secret }, from, links }`　❌ `name`、`job` 跟 `IDS.md` 上那個 `body` 對不起來；六個時刻說的話換誰講都可以。
- **登環者** ✅ `{ id: 'lone.half-map', body: 'n33', aim: '畫完缺的那半張地圖。', wont: '不肯先走第二步。', shuns: ['place:wellA'], style: 'calm', kit: ['gear:blades.long-breath'], day: [{ from: 6, at: 'place:inn', do: '把地圖攤在兩張桌上' }, …], lines: { hail, ready, road, fight, hurt, swap, rest, home, refuse }, … }`　❌ 一天只站在同一個地方；說自己是真人。
- **組織、稱號** ✅ `{ id: 'orders.ropes', name: '回繩會', seat: 'place:lane.west-wall', aim: '把繩子留在每一個回得來的地方。', people: [3 位以上], grudge: [{ with: 'order:orders.first-foot', why: '他們剪過一條。' }], lines, … }`；`{ id: 'orders.door-knocker', name: '敲門的', who: 'person:azhen', say: '欸，敲門的，今天也要出去？', … }`　❌ 稱號叫「勇者」，沒有人會這樣喊人。
- **小角落** ✅ `{ id: 'city.third-shoe', set: 'shoes', fits: ['door'], zone: ['鐵砧區'], rare: 1, verbs: [{ label: '把鞋擺正', say: ['三隻鞋。兩隻左腳。'], tells: 'rumor:city.left-foot' }], … }`　❌「一個木箱，裡面有銅葉。」不知道誰放的、也看不出發生過什麼。
- **野外新地名** ✅ `{ id: 'wild.split-stump', name: '兩半樹頭', x: 262, z: 96, r: 12, kind: 'wild', … }`（座標由 `reach` 檢查走不走得到）　❌ 跟現有地名相距不到 25 公尺。
- **場景** ✅ `{ id: 'more.wrong-delivery', name: '送錯的椅子', at: 'place:lane.cloth', cast: [{ who: 'carrier', does: '扛著椅子敲第三扇門' }, …], lines: [{ who: 'me', text: ['椅子上還貼著別人的名字。'] }], next: '隔天那張椅子擺在對面窗下，有人坐過。', … }`　❌ 沒有 `next`。
- **路上的事** ✅ `{ id: 'more.two-packs', name: '兩個背包', at: { near: 'place:camp0', r: 60 }, cast: ['climber'], see: ['一個人背著兩個背包，走走停停。'], ends: [{ id: 'carry', pick: '替他背一個', say, after: [{ k: 'bond', who: 'person:n49', n: 1 }], later: ['那天謝了。另一個背包，我還給他家了。'] }, { id: 'ask', … }], … }`　❌ 兩個結局的 `after` 一樣。
- **有名字的敵人** ✅ `{ id: 'more.one-ear', name: '缺耳', at: 'place:den.far', mark: '左耳只剩一半，口子很齊。', wont: '先繞到你看不到的那一邊，坐下來等。', spare: '放下劍，牠會把你看過的路讓出來。', … }`　❌「比較強的狼」。
- **樂句** ✅ `{ id: 'tunes.last-orders', name: '收杯子的人', notes: "5 5 6 - 3 _ 2 1 -", by: 'person:heling', words: ['最後一個杯子留給門'], … }`　❌ 借用現有的曲子。
