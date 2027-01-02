# 恆木

原創的第一人稱劍術 MMORPG，在瀏覽器遊玩。第一版製作第一層「初環」。

**開發宗旨：** [GAME_STUDIO_PROMPT.md](GAME_STUDIO_PROMPT.md)。開工前先讀 [CLAUDE.md](CLAUDE.md)。

**目前狀態：** 里程碑 M0（連線地基）與「主城到野外的 MMO 日常」進行中。可以走進有五百名居民的根前城、八片各有特色的野外與三個能走進去的洞；還沒有連線。

```
npm install
npm run dev      # 遊戲在 /，樣品展示在 /samples.html
npm run check    # 程式碼檢查、型別、測試與建置
npm run smoke    # 用真正的瀏覽器自動玩一局，需先建置
```

模型與聲音由 `tools` 的程式產生，輸出檔一併放在專案裡，下載後可直接執行。


- [計畫書](docs/PLAN.md)
- [世界元素清單](docs/ELEMENTS.md)
- [美術規範](docs/art/style.md)
- [世界設定集](docs/world/README.md)（含劇透）
- [施工明細與 Git 規則](docs/TASKS.md)
- [決策紀錄](docs/decisions/0001-foundation.md)
- [變更紀錄](CHANGELOG.md)
