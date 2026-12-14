# HKVIRGO｜尋謎大角咀 Web App

本分支 `release/web-vercel` 包括 GitHub 遊戲主線、Task 9、八個地點、記憶碎片收藏，以及大同新邨的 1949 年船塢重構影片與重溫功能。建置入口為根目錄的 `index.html`。網頁版使用瀏覽器定位，無需安裝 Capacitor 或 Android SDK。

## Vercel 部署

在 Vercel 連接 `undarr/hk_virgo`，確認部署的來源分支是 **`release/web-vercel`**。如要此分支的後續推送更新正式網站，請在專案設定中選用這條 Production Branch。部署前核對提交版本，避免選到 `main`。

| 設定 | 值 |
| --- | --- |
| Root Directory | `./` |
| Framework Preset | Vite |
| Node.js | 24.x |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| 環境變數 | 無需設定 |

建置及 HTTP 標頭已寫入 [vercel.json](./vercel.json)。保留開發依賴，Vite 和 Sharp 會在建置時使用。部署後以手機直接開啟 HTTPS 網址進行定位測試。可查閱 [Vercel 的 Vite 指引](https://vercel.com/docs/frameworks/frontend/vite) 及 [專案設定](https://vercel.com/docs/project-configuration/vercel-json)。

## 遊戲與現場測試

1. 從首頁完成指南和開場故事。在定位頁按「繼續」並允許瀏覽器使用位置。如果曾拒絕，請在網站設定允許定位，再按「重新定位」。
2. 在大角咀範圍內完成地圖教學，按「進入大角咀」並解開羅盤謎題。Task 9 不計入八塊記憶碎片。GPS 優先判定原有多邊形，再向外容許相當於等面積圓半徑 20% 的誤差。範圍資料位於 [district.js](./src/web/district.js)。
3. 大同新邨的碎片歸位後，按相片頁的「繼續閱讀」會開始放映。影片結束或按「繼續故事」會接回原文。回到地圖後，可在收藏左上角重溫。各站由地圖入口、到達頁接到背景故事。大同新邨和港灣豪庭在閱讀背景故事後直接獲得碎片，其餘六站要先完成謎題。詩歌舞街有兩題。
4. 確認重溫不會重複計算碎片。進度沿用原版的記憶體狀態，重新整理或關閉頁面會重置。

定位只用於裝置上的範圍判定及地圖顯示。離開地圖或將網頁切到背景時停止監察，回到地圖會重新取得位置。遊戲不會把座標寫入儲存空間。地圖需連線向 [OpenStreetMap](https://www.openstreetmap.org/copyright) 請求所顯示範圍的圖磚。大規模活動前請檢視[圖磚使用政策](https://operations.osmfoundation.org/policies/tiles/)。

## 本機開發與驗證

```sh
npm ci
npm test
npm run lint
npm run build
npm run preview
```

- `npm run dev` 啟動開發版。開發預覽 `/preview.html?embed=1&scene=harbour` 可單獨檢查放映流程。正式網站只輸出遊戲入口。
- 自動測試覆蓋八站入口、區域門檻、定位重試和取消、樂群街公園拼圖檔名、影片選檔及邊下載邊播放的檔案格式。外出測試前可先用模擬位置驗證流程。
- 原始 PNG 保留在 `public/`。建置時自動輸出同尺寸 WebP，保留拼圖識別所需的 PNG。地圖程式按需載入。影片在玩家進入放映時才選一個畫質，三個檔案約為 2.6、5.1、9.1 MB。
- 字體子集已提交，部署無需 Python。若新增文字，可在裝有 `fonttools==4.69.1` 和 `brotli==1.2.1` 的 Python 環境執行 `python3 scripts/web-font.py` 後一併提交更新的 WOFF2。

[影片與圖示來源](./public/harbour/credits.md) · [字體授權](./public/licenses/HKVIRGO-Ming.txt) · [Leaflet 授權](./public/licenses/Leaflet.txt)
