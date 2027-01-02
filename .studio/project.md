# 專案知識（所有人先讀這份）

《恆木》：第一人稱、瀏覽器執行的原創世界，第一層。線上試玩頁由製作人更新。

## 技術
- TypeScript、Vite、Three.js、Vitest、ESLint、npm workspaces，Node 22+。沒有遊戲引擎的場景檔，模型由 `tools/blender` 產生，聲音由 `tools/audio` 合成。
- `packages/core` 規則：60 Hz 固定步、種子亂數；禁 `Math.random`、`Date.now`、DOM、three。
- `packages/content` 文字與資料。`apps/client/src/game` 主程式與操作；`apps/client/src/town` 城與野外的畫面。
- 指令：`npm run dev`｜`npm run check`（lint、型別、測試、建置）｜`npm run smoke`（play、town、phone、wild 四組瀏覽器試玩，用的是 dist，改完先 build）。
- 最大的檔案是 `client/town/town.ts` 與 `core/town.ts`，同一時間只能一個人改。

## 世界規則
- 上環樹根是天空，琥珀是光，倒下稱「歸根」。禁用詞（`TABOO`）：太陽、月亮、星星、死、魔法、咒語、手機、等級、玩家。
- 一天四時：初流、滿流、緩流、凝。一天＝現實 42 分鐘。北是 -z。
- 獨立區用 x 分：根底 x>1200、塔腹 2000–2800、昨日街 x>2800。

## 試玩能力（L2，部分 L3）
- `globalThis.game` 有 town、hints、phase 等，可直接進指定座標、時間、天氣：`t.place([x,y,z],yaw)`、`t.setHour(h)`、`t.setWeather()`。
- `/home/claude/ops/shot.sh`、`probe.mjs`：腳本輸入、截圖、狀態輸出。固定路線 `tests/smoke/*`。`tests/bots.ts` 有戰鬥機器人。
- 完全沒有：伺服器、無畫面機器人客戶端、延遲與斷線模擬（M0 主軸）。計畫書選定 Colyseus，新目錄 `apps/server`、`packages/net`。
- 還缺：自動時間軸紀錄、新事物間隔與意圖缺口的統計。

## 現有內容量（2027-01-02 數過或測試斷言過）
- 城 1 座、約 500 名居民、25 間可進的店與屋；野外地名 30、石歌 6、根粒 60 以上、狼窩 9。
- 敵人 2 種（狼、數輪者）；特別區 3（根底、塔腹、昨日街）。

## 慣例
- commit 用繁體中文一句話說玩家感受到什麼或改了什麼；CHANGELOG 寫給玩家看。
- 素材全部自製；不仿製現有作品。畫風：MeshToonMaterial＋描邊。
- 機器 2 核、8 GB、無顯示卡：重工作用 `/home/claude/ops/heavy.sh` 排隊，瀏覽器同時最多 2 個。
