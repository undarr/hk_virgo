# HKVIRGO 動效元件（Batch A）

位置：`src/components/hkv/`。**目前尚未接入 `App.jsx` 任何場景**，正式整合留待 Batch B／D 經審核後進行。

| 元件 | 對應規格 | 說明 |
|---|---|---|
| `InkBleedText` | Decoder Ink Bleed v3 | DOM 負責排版，Canvas 逐字以不規則墨點遮罩＋暈染＋細墨滴滲出；完成後交回原生 DOM 文字。行與行時間重疊；`complete()` 於 180ms 內收墨成形。 |
| `OrganicInkImageReveal` | Organic Ink Reveal B | 多個墨點落下、有機擴散、伸出分枝交融；前緣濕墨，圖像隨後浮現；完成後交回 `<img>`。 |
| `VintageButton` | Vintage Button | `baked`：透明熱區＋柔邊暖金光，不移動任何東西。`asset`：圖像本身下沉／回彈，光沿 alpha 邊緣。內建連點冷卻、`busy` 鎖、移除矩形點擊高亮。 |
| `LayeredSceneEntrance` / `EntranceLayer` | Layered Entrance | 以 `at`（相對起點）排程，層與層重疊；互動開放時間由計時器決定，不依賴 `animationend`；`skip()` 一次到位。 |
| `StoryNarration` | Story / Narration UI | 第一下補完、第二下繼續；完成後 300ms 內的點擊忽略；拖動捲動不算點擊；「輕按畫面繼續」只在可繼續時出現；繼續只觸發一次。 |

## 參數
所有時間集中在 `motionConfig.js`（`HKV_MOTION`、`ENTRANCE_PRESETS`）。`locationIntro22` 標記為 `pending-review`，不可直接整合。

## 減少動態
`prefers-reduced-motion: reduce` 時：文字與插畫直接顯示（無墨跡）、按鈕無位移、入場無動畫。`HKVMotionContext` 可強制切換（預覽頁 QA 用）。

## 整合注意（給 Batch B）
- 敘事捲動容器帶 `action-paragraph` class，沿用 `App.jsx` 既有的 touchmove 例外，不需改動該邏輯。
- 座標沿用 900×1600 設計單位（`stageBox()` 與 App 現有換算一致）。
- 全域 `* { -webkit-tap-highlight-color: rgba(0,0,0,.2) }` 仍會令現有舊按鈕出現灰色矩形點擊底色；新元件已自行覆蓋。是否改全域規則待 Batch D 決定。

## 預覽
`npm run dev` → `http://localhost:5173/preview.html`（開發用，不在 `vite build` 輸入內，不會打包進 APK）。
