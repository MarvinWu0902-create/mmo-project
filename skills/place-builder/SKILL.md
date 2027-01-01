---
name: place-builder
description: 建造《恆木》的建築、街道、室內與可互動場所時使用。
---

# 場所

## 流程

1. 先寫三句話：誰在這裡、正在做什麼、昨天留下什麼痕跡。
2. 在 `tools/blender/models/street.py` 用組件拼出來。組件在 `kit.py`，道具在 `props.py`，植物在 `plants.py`。
3. 以 `with m.at(位置, 角度):` 擺放。正面一律朝 +Z。
4. 每個會擋路的東西加 `m.solid()`；有意義的位置加 `m.spot()`：`seat`、`lamp`、`thing`、`pane`、`smoke`。
5. 居民路線寫在 `NODES` 與 `EDGES`，作息寫在 `packages/core/src/town.ts` 的 `LIVES`。
6. 執行 `python3 tools/blender/build.py street`，再跑 `npx vitest run tests/town.test.ts`。

## 尺寸

| 項目 | 公尺 |
| --- | --- |
| 門寬、門高 | 1.2、2.25 |
| 走道 | 至少 1.1 |
| 樓梯每階 | 高 0.2、深 0.25 |
| 桌高、椅高、吧台高 | 0.77、0.48、1.1 |
| 一樓、二樓淨高 | 3.0、2.5 |

## 規則

- 走得到的門都要能開；開不了的門看起來要像關著的。
- 伸手可及的東西，十件裡至少一件能碰。
- 道具依使用痕跡擺放，不排整齊。掃帚靠牆，杯子在人坐過的地方。
- 牆面切成 0.6 公尺的格子，烘焙陰影才平順。兩個面不可完全重疊，否則會閃爍。

## 整座城

- 地勢、街道走向與分區寫在 `packages/core/src/land.ts`；排房屋與道具在 `city.ts`；地標與道具模型在 `tools/blender/models/city.py`。
- 房屋外觀在 `apps/client/src/town/houses.ts` 即時生成。新增變化時改 `BOOK`（各區建材、配色、窗型）或 `design()`。不要新增可重複貼上的房屋模型。
- 街頭場景寫在 `packages/core/src/scenes.ts`：時段、道具、站位、動作、旁白。新動作在 `person.ts` 補手部位置。
- 每完成一區，站在街上往兩頭各看一次：如果說不出自己在哪一區，就還不夠不同。
- 新增可進入的店：在 `packages/core/src/furnish.ts` 的 `RECIPES` 加一份食譜（大小、櫃檯位置、地板、配色、家具），在 `sights.ts` 的 `CURIOS` 寫那件獨有的東西。新家具加在 `tools/blender/models/decor.py`，並在 `FURN` 登記寬深。
- 新增街頭場景：`scenes.ts` 加場景，`sights.ts` 的 `HELP` 加能幫的忙。它會自動排進每日輪替。
- 新增地標：`landmarks.ts` 登記位置與障礙物，`monuments.ts` 寫外形，`SIGHTS` 寫細看的話。
- 改完執行 `npx vitest run tests/city.test.ts`。它會檢查每扇門都走得到、房屋不重疊、五百人過完一天沒有人卡住。

## 驗收

- 自動測試：路線不穿牆、亂走一小時不卡住、每張椅子都能坐下再站起來。
- 從門口、座位、二樓窗邊各看一次，視線盡頭都有東西可看。
