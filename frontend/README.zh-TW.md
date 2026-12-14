# SpaceFlyover 前端

[English](README.md) · 繁體中文

網站的畫面。Vue 3、TypeScript、Vite 和 three.js。

## 開發

需要 Node.js。

```bash
npm ci
npm run dev
```

打開 http://127.0.0.1:5190 。

`/api` 會轉到本機後端 `http://127.0.0.1:3100`。後端在別的位址時，設定 `SPACEMAP_API_URL`：

```bash
SPACEMAP_API_URL=http://127.0.0.1:3200 npm run dev
```

`.env` 的 `VITE_SITE_URL` 是網站網址，用在分享資訊。

## 指令

| 指令 | 用途 |
|---|---|
| `npm run dev` | 開發伺服器 |
| `npm run build` | 型別檢查後建置到 `dist/` |
| `npm run preview` | 預覽建置結果 |
| `npm run typecheck` | 型別檢查 |
| `npm run lint` | ESLint |
| `npm run format` | Prettier 自動排版 |
| `npm test` | Vitest |
| `node scripts/i18n-check.mjs` | 找出缺少的翻譯 |

## 頁面

| 網址 | 檔案 | 內容 |
|---|---|---|
| `/` | `src/views/SatellitesView.vue` | 衛星地圖和各尺度 |
| `/?scale=solar` | 同上 | 直接打開某個尺度 |
| `/stats` | `src/views/SatelliteStatsView.vue` | 衛星統計和衛星目錄 |
| `/about`、`/privacy`、`/terms` | `src/views/DocView.vue` | 關於、隱私權政策、使用條款 |

每個網址都可以加 `?lang=tw`、`?lang=cn` 或 `?lang=en`。

## 尺度

| `scale` | 尺度 | 場景 |
|---|---|---|
| 不加 | 地球 | `src/lib/satGlobe.ts` |
| `sky` | 傳統星空 | `src/lib/spaceScene.ts`，星盤在 `src/lib/skyChart.ts` |
| `solar` | 太陽系 | `src/lib/solarScene.ts`、`src/lib/spaceBodies.ts` |
| `stars` | 近鄰恆星 | `src/lib/spaceScene.ts`、`src/lib/nearStars.ts` |
| `galaxy` | 銀河系 | `src/lib/spaceScene.ts`、`src/lib/milkyWay.ts` |
| `group` | 本星系群 | `src/lib/spaceScene.ts`、`src/lib/groupObjects.ts` |
| `lani` | 拉尼亞凱亞 | `src/lib/laniScene.ts` |
| `web` | 可觀測宇宙 | `src/lib/webScene.ts` |

尺度之間的連續縮放在 `src/lib/scaleFlight.ts`。每個尺度在對數距離上有自己的位置，相鄰兩個尺度在交接處同時畫出來，同一個天體在兩邊一樣大。

## 程式結構

```
src/
  views/                  頁面
  components/             共用元件，語言切換、頁尾、標誌
  components/satellites/  地圖上的選單、面板、時間軸和搜尋
  components/charts/      圖表和數字動畫
  lib/
    satellites.ts         載入軌道根數，交給 Web Worker
    satellites.worker.ts  SGP4 計算衛星位置、地面軌跡和經過時間
    satGlobe.ts           地球、衛星和 3D 模型
    spaceData.ts          行星軌道根數、近鄰恆星和本星系群
    blackHole.ts          黑洞的光線追蹤
    formation.ts          星雲、星團和星系相撞的動畫
  i18n/                   翻譯字典和頁面文字
  assets/                 貼圖、模型、星表、照片
```

衛星位置在 Web Worker 裡計算。畫面每一幀只在兩個預先算好的位置之間插值，不會卡住主執行緒。

3D 模型和大型資料檔都是動態載入，進到那個尺度才下載。

## 多語言

原文是繁體中文，另外有簡體中文和英文。寫法見 [src/i18n/README.md](src/i18n/README.md)。

## 送出前

```bash
npx prettier --write src/
npm run lint
npm run typecheck
node scripts/i18n-check.mjs
npm test
npm run build
```
