---
name: asset-forge
description: 為《恆木》製作或修改任何 3D 模型、角色、髮型、服裝、表情、生物、動作、音效或配樂時使用。說明自製素材的工具、畫風規範與檢查步驟。
---

# 素材製作規範

所有素材都由程式產生。要改模型，改 `tools` 裡的程式再重新輸出，不直接改輸出檔。

先讀 `docs/art/style.md`；有故事背景的物件再讀 `docs/world`。

## 工具

| 要做什麼 | 位置 |
| --- | --- |
| 基本形、倒角、陰影、減面 | `tools/blender/forge/mesh.py` |
| 骨架、關鍵姿勢、手腳定位 | `tools/blender/forge/anim.py` |
| 輸出 GLB | `tools/blender/forge/glb.py` |
| 角色、髮型、服裝 | `tools/blender/models/people.py` |
| 表情貼圖 | `tools/blender/models/faces.py` |
| 音效與配樂 | `tools/audio/build.py` |
| 卡通光影與描邊 | `apps/client/src/look.ts` |

```
pip install bpy numpy scipy cairosvg
npm run assets            # 全部模型
python3 tools/blender/build.py wolf   # 只做一件
npm run audio
```

## 製作步驟

1. 寫下剪影特徵，一句話。例如鬃尾狼是「從頸到尾的一排硬鬃」。
2. 用大形狀抓比例，截圖確認剪影，再加中、小形狀。
3. 硬物用 `bevel`，軟物用 `smooth=True`。薄片可以平面著色。
4. 發光的部分用 `tag='glow'`，髮絲用 `tag='hair'`，讓遊戲端能換色。
5. 從正面、側面、背面、近距離各截一張圖。動作至少看起點、最用力和落地三個瞬間。
6. 四個時段都看過一次，尤其是「凝」。

檢查畫面：啟動 `npm run dev` 後，開啟 `shot.html?m=wolf&az=40&el=5&a=警戒&at=0.5&h=2`。
`az`、`el` 為角度，`d` 為距離，`a` 為動作，`at` 為秒數，`h` 為時段 0–3。

## 做過才知道的事

- 大面積牆面若照常計算縫隙陰影，整面會變髒，所以工具會自動減弱。
- 毛與鬃要貼著身體長。根部離開表面 2 公分就會看起來像飄著。
- 鬃毛的權重要在相鄰關節間過渡，否則豎起時會一撮一撮分開。
- 衣服層與層至少差 5 公釐，護腕與靴筒差 1 公分，才不會在動作時穿出。
- 眉毛內側下壓是生氣，內側上揚是難過。改貼圖後八種表情都要重看。
- 表情靠貼圖切換，眼睛和嘴要分開，才能邊笑邊說話。

## 完成檢查

- [ ] 縮到 64 像素高仍認得出來
- [ ] 沒有穿模、懸空零件或破面
- [ ] 中、遠兩級的輪廓與近看一致
- [ ] 三級面數在規範內，`npm test` 通過
- [ ] 沒有仿製既有作品的造型
