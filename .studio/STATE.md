# 現況

- last_checkpoint：2027-01-02 21:09（台北）
- 輪次：第 1 輪
- 里程碑：M0 未過關。未達條件：沒有伺服器、沒有機器人客戶端、沒有重連、沒有物品帳本
- 分支：studio/main（工作區 /home/claude/wt/integ）；main 停在 d49ad29，不動
- 遊戲能否執行：能。規則測試 167 項、四組瀏覽器試玩都通過（commit c35962c）

## 本輪目標（第 1 輪：早上出門，傍晚回來，有話可說）
證明：使用者再打開遊戲，前 10 分鐘就看得到別的登環者、接得到委託、學得到劍技、換得到裝備、能和人一起出城，並遇到一件沒有解釋的怪事。全文 docs/studio/r1-content100.md 第七節。

## 進行中（各自的工作區都在 /home/claude/wt/）
- M0-S1 看得到別人＋50 機器人：net（studio/m0-s1）
- E1 規則、帳本、線引擎：e1（studio/r1-rules），第 0 步與 act 已併入；剩 local.ts 與整合測試
- E1b 四招新劍技、手感、同伴參戰：fight（studio/r1-fight）
- E2 電腦介面與鍵位：ui（studio/r1-ui）
- E3 擺件器、登環者、出城歸城、town.ts：world（studio/r1-world）
- W7 物品裝備配方：things（studio/r1-things）
- 已交：時間軸工具與基準線（tests/studio、.studio/evidence/baseline）、試玩 R1-D1（docs/studio/r1-d1.md）、三個洞、八片地

## 下一步
1. W7 交件 → 派 W1、W2 委託；之後 W3–W6、W8
2. 合併順序：M0-S1 → E1 → E1b → E2 → E3（town.ts、main.ts 會碰到）
3. 整合 → 換人驗收（同種子同路線，與基準線並排）→ 推 studio/main → 更新試玩頁

## 已知風險
- 工作區是暫時的，每個檢查點都要推 studio/main
- 新對話或中斷超過 90 分鐘，要先問使用者要不要繼續（宗旨第 2 節）
- 審稿跟不上會變成換皮：一包 2 件換皮整包退回
