<p align="center">
  <a href="https://spaceflyover.com"><img src="docs/banner.jpg" alt="SpaceFlyover" width="100%"></a>
</p>

<p align="center"><a href="README.md">English</a> · 繁體中文</p>

<p align="center">即時看衛星繞著地球轉，再一路縮小到可觀測宇宙。</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-orange" alt="License: AGPL-3.0"></a>
  <a href="https://spaceflyover.com"><img src="https://img.shields.io/website?url=https%3A%2F%2Fspaceflyover.com&label=spaceflyover.com" alt="Website"></a>
  <a href="https://discord.gg/gU5gndueZH"><img src="https://img.shields.io/badge/Discord-%E5%8A%A0%E5%85%A5%E8%A8%8E%E8%AB%96-5865f2?logo=discord&logoColor=white" alt="Discord"></a>
  <br>
  <a href="backend/go.mod"><img src="https://img.shields.io/badge/Go-1.27-00add8?logo=go&logoColor=white" alt="Go"></a>
  <a href="frontend/package.json"><img src="https://img.shields.io/badge/Vue-3-42b883?logo=vuedotjs&logoColor=white" alt="Vue 3"></a>
  <a href="frontend/package.json"><img src="https://img.shields.io/badge/three.js-r187-black?logo=threedotjs&logoColor=white" alt="three.js"></a>
  <a href="backend/migrations"><img src="https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&logoColor=white" alt="PostgreSQL"></a>
</p>

<p align="center">
  <a href="https://spaceflyover.com">網站</a> ·
  <a href="https://spaceflyover.com/stats">衛星統計</a> ·
  <a href="https://spaceflyover.com/about">關於</a> ·
  <a href="https://dashboard.tw">臺灣儀表板</a> ·
  <a href="https://discord.gg/gU5gndueZH">Discord</a>
</p>

<p align="center">
  <a href="https://spaceflyover.com"><img src="frontend/public/og/earth-tw.jpg" alt="SpaceFlyover 的地球畫面" width="720"></a>
</p>

## 目錄

- [簡介](#簡介)
- [畫面](#畫面)
- [功能](#功能)
- [架構](#架構)
- [天文計算](#天文計算)
- [快速開始](#快速開始)
- [專案結構](#專案結構)
- [參與開發](#參與開發)
- [致謝](#致謝)
- [授權](#授權)

## 簡介

SpaceFlyover 是免費的 3D 宇宙地圖。

SpaceFlyover 是[臺灣儀表板](https://dashboard.tw)團隊的延伸應用，也是臺灣儀表板的姐妹網站。由[雲際科技工作室](https://cloudxact.com/)製作和維護，不隸屬於任何政府機關或太空機構。

從地球開始，可以看上萬顆衛星的即時位置。往外縮小會經過太陽系、近鄰恆星、銀河系、本星系群和拉尼亞凱亞超星系團，最後到整個可觀測宇宙。

網站支援繁體中文、簡體中文和英文。

## 畫面

<table>
  <tr>
    <td width="50%"><img src="frontend/public/og/solar-tw.jpg" alt="太陽系"><br><sub>太陽系</sub></td>
    <td width="50%"><img src="frontend/public/og/stars-tw.jpg" alt="近鄰恆星"><br><sub>近鄰恆星</sub></td>
  </tr>
  <tr>
    <td><img src="frontend/public/og/galaxy-tw.jpg" alt="銀河系"><br><sub>銀河系</sub></td>
    <td><img src="frontend/public/og/group-tw.jpg" alt="本星系群"><br><sub>本星系群</sub></td>
  </tr>
  <tr>
    <td><img src="frontend/public/og/lani-tw.jpg" alt="拉尼亞凱亞超星系團"><br><sub>拉尼亞凱亞超星系團</sub></td>
    <td><img src="frontend/public/og/web-tw.jpg" alt="可觀測宇宙"><br><sub>可觀測宇宙</sub></td>
  </tr>
</table>

## 功能

- 衛星地圖：運作中的衛星、火箭殘骸和碎片，可以搜尋名稱或 NORAD 編號
- 衛星資訊：軌道、地面軌跡、經過臺灣上空的時間，太空站和知名衛星有 3D 模型
- 時間軸：可以往前或往後三天，也可以看歷年在軌道上的數量
- 從地面看天空：星座、二十八宿、黃道十二星座和星盤
- 八個尺度：地球、傳統星空、太陽系、近鄰恆星、銀河系、本星系群、拉尼亞凱亞、可觀測宇宙，尺度之間連續縮放
- 太陽系：行星、矮行星、衛星和彗星照軌道根數移動，可以切換真實比例
- 銀河系：旋臂照實際量測，黑洞、星雲和星團有形成過程的動畫
- 本星系群：銀河系和仙女座星系相撞的模擬
- 衛星統計：各國衛星數量、軌道分布、歷年在軌數量和可以搜尋的衛星目錄
- 分享：每個尺度和語言都有自己的分享圖

## 架構

```mermaid
flowchart LR
  ct[CelesTrak] --> worker[資料抓取 worker]
  st[Space-Track] --> worker
  worker --> db[(PostgreSQL)]
  db --> serve[API 伺服器 serve]
  serve --> web[網站 Vue 3 + three.js]
  web --> calc[瀏覽器的 Web Worker 計算衛星位置]
```

後端是同一個 Go 程式。`worker` 照排程抓軌道資料，`serve` 提供 API 和網頁。

伺服器只送軌道根數。衛星位置都在瀏覽器裡用 SGP4 計算，伺服器不用每秒更新。

太陽系以外的天體資料都是靜態檔案，跟網頁一起發布。

| 部分 | 使用 |
|---|---|
| 後端 | Go 標準函式庫、pgx |
| 資料庫 | PostgreSQL 16 |
| 前端 | Vue 3、TypeScript、Vite、three.js、satellite.js |
| 圖表 | ApexCharts |

## 天文計算

| 內容 | 方法 | 出處 |
|---|---|---|
| 衛星位置 | SGP4/SDP4 軌道傳播 | CelesTrak 和 Space-Track 的 GP 軌道根數，[satellite.js](https://github.com/shashwatak/satellite-js) |
| 根數太舊的衛星 | 平均軌道根數的克卜勒運動 | |
| 衛星是否照到太陽 | 地球圓柱陰影 | |
| 地球自轉 | 格林威治平恆星時 | |
| 太陽和月亮 | 簡化的太陽與月球位置公式 | |
| 行星 | 克卜勒軌道根數和每世紀變化量 | E. M. Standish, Keplerian Elements for Approximate Positions of the Major Planets, JPL |
| 矮行星和哈雷彗星 | 克卜勒軌道根數 | JPL Small-Body Database |
| 航海家號 | 日心黃道座標插值 | JPL Horizons |
| 星盤 | 上升點、天頂和 Placidus 宮位 | 以 JPL Horizons 的黃經測試 |
| 近鄰恆星的移動 | 自行和視向速度 | HYG Database v4.1 |
| 太陽在銀河系的運動 | 本動和周轉近似 | Schönrich 2010、Bovy 2017、McKee 2015、Bennett 和 Bovy 2019 |
| 銀河系旋臂和棒 | 對數螺旋和量測位置 | Reid 2019、Wegg 2015、Dias 2019、GRAVITY |
| 黑洞 | 史瓦西度規的光線追蹤 | GRAVITY 2018 的閃焰位置 |
| 本星系群 | 星系位置、形狀和傾角 | McConnachie 2012 等 |
| 銀河系和仙女座相撞 | 兩個星系中心互相吸引，恆星只受中心重力 | |
| 拉尼亞凱亞 | 紅移換算距離，速度場算出流線 | 2MASS Redshift Survey、Cosmicflows-4 |
| 可觀測宇宙 | 平坦 ΛCDM 共動距離，H0 = 70、Ωm = 0.3 | DESI DR1、Quaia、WMAP |
| 尺度之間的縮放 | 對數距離上的連續鏡頭路徑 | |

各天體資料與照片的來源和授權列在 [NOTICE](NOTICE)。

## 快速開始

需要 Go 1.27.5 以上、Node.js 和 PostgreSQL 16.16 以上。

```bash
git clone https://github.com/SpaceFlyover/SpaceFlyover.git
cd SpaceFlyover
```

```bash
# 後端，預設在 http://127.0.0.1:3100
cd backend
export DATABASE_URL="postgres://postgres:postgres@localhost:5432/spaceflyover?sslmode=disable"
go run ./cmd/spacemap migrate
go run ./cmd/spacemap fetch gp
go run ./cmd/spacemap serve
```

```bash
# 前端，打開 http://127.0.0.1:5190
cd frontend
npm ci
npm run dev
```

`fetch gp` 會從 CelesTrak 抓一次運作中衛星的軌道根數。CelesTrak 每兩小時更新一次，請不要重複抓。

更多設定：

- [後端](backend/README.zh-TW.md)：指令、環境變數、API 和排程
- [前端](frontend/README.zh-TW.md)：開發方式、程式結構、尺度和多語言

## 專案結構

```
backend/
  cmd/spacemap/         程式進入點，serve、worker、migrate、fetch
  internal/api/         衛星 API
  internal/sources/     CelesTrak 和 Space-Track 的資料管線
  internal/web/         網頁和每頁的分享資訊
  migrations/           資料表
frontend/
  src/views/            頁面
  src/components/       選單、面板和介面元件
  src/lib/              3D 場景、天體資料和天文計算
  src/i18n/             繁體中文、簡體中文和英文
  src/assets/           貼圖、模型、星表和照片
docs/                   README 用的圖片
```

## 參與開發

- 回報問題：到 [GitHub Issues](https://github.com/SpaceFlyover/SpaceFlyover/issues) 或 [Discord](https://discord.gg/gU5gndueZH)
- 修改程式或資料：送 Pull Request，流程見[參與開發](CONTRIBUTING.md)
- 資安問題：不要公開回報，請見[資安政策](SECURITY.md)
- 參與時請遵守[行為準則](CODE_OF_CONDUCT.md)

## 致謝

- 衛星軌道資料來自 [CelesTrak](https://celestrak.org) 和 [Space-Track.org](https://www.space-track.org)
- 地球影像、太陽系天體和太空船模型多數來自 NASA
- 恆星、星系和宇宙結構的資料與照片來自 ESA、ESO、DESI 等機構和研究團隊
- 完整清單見 [NOTICE](NOTICE)

## 授權

程式碼採用 [AGPL-3.0](LICENSE) 授權。修改後對外提供服務，也要公開修改後的原始碼。

圖片、模型和天體資料依各自的授權使用，詳見 [NOTICE](NOTICE)。

統計頁的圖表使用 ApexCharts 與 vue3-apexcharts。這兩個套件不是開源授權，也沒有包含在本倉庫中。自行架設前，請先確認你的組織符合 [ApexCharts 授權](https://apexcharts.com/license)的條件。

---

<p align="center">
  <sub>雲際科技工作室 · <a href="mailto:support@spaceflyover.com">support@spaceflyover.com</a></sub>
</p>
