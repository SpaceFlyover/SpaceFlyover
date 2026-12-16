// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { MAIL, type Pages } from './types'

const pages: Pages = {
  nav: { about: '關於', privacy: '隱私權政策', terms: '使用條款', map: '衛星地圖', stats: '統計' },
  about: {
    title: '關於',
    blocks: [
      {
        p: 'SpaceFlyover 是免費的 3D 宇宙地圖。你可以即時看衛星繞著地球轉，再一路縮小到太陽系、銀河系和整個可觀測宇宙。',
      },
      {
        p: 'SpaceFlyover 是[臺灣儀表板](https://dashboard.tw)團隊的延伸應用，也是臺灣儀表板的姐妹網站。由[雲際科技工作室](https://cloudxact.com/)製作和維護。本站跟任何政府機關或太空機構都沒有關係。',
      },
      {
        site: {
          label: '姐妹網站',
          name: '臺灣儀表板',
          desc: '把臺灣的政府開放資料整理成圖表和地圖。',
          href: 'https://dashboard.tw',
        },
      },
      { h: '常見問題' },
      {
        dl: [
          [
            '為什麼暫停後換了尺度，時間又開始走？',
            '每個尺度有自己的時鐘。換到新的尺度時，會從現在重新開始播放。如果裝置開啟了「減少動態效果」，換尺度後會先暫停。',
          ],
          [
            '為什麼每個尺度的時間速度不一樣？',
            '不同尺度的天體，動起來需要的時間差很多。行星繞太陽一圈要幾個月到一百多年。恆星在天空中的位置要幾千年才看得出變化。星系的移動要用百萬年來算。每個尺度用不同的速度，畫面上才看得到東西在動。',
          ],
        ],
      },
      { h: '聯絡我們' },
      { p: '有問題、想指正資料錯誤或是媒體採訪，都歡迎來信。' },
      { mail: MAIL },
      { h: '原始碼' },
      {
        p: '程式碼以 AGPL-3.0 授權公開在 [GitHub](https://github.com/SpaceFlyover/SpaceFlyover)。問題可以到 [GitHub Issues](https://github.com/SpaceFlyover/SpaceFlyover/issues) 或 [Discord](https://discord.gg/gU5gndueZH) 回報，修改請送 Pull Request。',
      },
      { h: '資料來源' },
      {
        dl: [
          ['衛星軌道', 'CelesTrak。太空碎片來自美國太空司令部，經 Space-Track.org 取得。'],
          ['地球影像', 'NASA。'],
          ['恆星', 'HYG Database v4.1，David Nash，CC BY-SA 4.0。星座連線來自 d3-celestial。'],
          ['系外行星', 'NASA 系外行星資料庫。'],
          ['脈衝星', 'ATNF 脈衝星表 v2.6，Manchester 等人 2005。'],
          ['磁星', 'McGill 磁星表，Olausen 與 Kaspi 2014。'],
          ['球狀星團', 'Harris 1996，2010 年版。'],
          ['恆星數值', 'SIMBAD，法國史特拉斯堡天文資料中心。視差來自 ESA Gaia DR3。'],
          ['星系與宇宙結構', '2MASS 紅移巡天、Cosmicflows-4、DESI DR1、Quaia、WMAP。'],
          ['照片', 'NASA、ESA、哈伯與韋伯太空望遠鏡等。每張照片下方附作者和原始頁面連結。'],
          ['Starlink 模型', 'Malacodart，CC BY 4.0。'],
        ],
      },
    ],
  },
  privacy: {
    title: '隱私權政策',
    updated: '制定日期：2026 年 12 月 14 日',
    blocks: [
      {
        p: 'SpaceFlyover 由[雲際科技工作室](https://cloudxact.com/)經營。這份政策說明本站會處理哪些資料。',
      },
      { h: '不需要帳號' },
      { p: '瀏覽本站不需要註冊或登入。本站不會要求你提供姓名、Email 或其他個人資料。' },
      { h: '存在你裝置上的設定' },
      {
        p: '本站用瀏覽器的儲存空間記住你的顯示設定，例如深色模式、字級、圖層和衛星大小。這些設定只存在你的裝置上，不會傳回本站。清除瀏覽器資料就會刪除。',
      },
      { p: '本站沒有廣告。' },
      { h: '流量統計' },
      {
        p: '本站用 Google Analytics 和 Cloudflare Web Analytics 統計瀏覽次數、來源和使用的裝置。Google Analytics 會在你的瀏覽器存放 Cookie。統計結果不會用來辨識你是誰。',
      },
      {
        p: '頁尾的瀏覽人次和在線人數由本站自己計算。瀏覽器會存一組隨機代碼，不含個人資料。',
      },
      {
        p: '不想被 Google Analytics 統計，可以安裝 [Google Analytics 停用外掛程式](https://tools.google.com/dlpage/gaoptout)，或在瀏覽器封鎖 Cookie。',
      },
      { h: '連線紀錄' },
      {
        p: '你連到本站時，主機和 Cloudflare 會記錄 IP 位址、瀏覽器資訊、網址和時間。這些紀錄只用來讓網站正常運作和阻擋攻擊，不會用來辨識你是誰。',
      },
      { h: '第三方服務' },
      {
        ul: [
          'Cloudflare：網路傳輸、防護和流量統計。',
          'Google Analytics：流量統計。',
          '網站主機：存放網站和資料。',
        ],
      },
      { p: '這些服務的伺服器可能位於臺灣以外的地方。' },
      { h: '外部連結' },
      { p: '本站連到其他網站時，適用那些網站的隱私權政策。' },
      { h: '政策修改' },
      { p: '本政策修改時，會在這一頁公告並更新日期。' },
      { h: '聯絡我們' },
      { mail: MAIL },
    ],
  },
  terms: {
    title: '使用條款',
    updated: '制定日期：2026 年 12 月 14 日',
    blocks: [
      {
        p: 'SpaceFlyover 由[雲際科技工作室](https://cloudxact.com/)經營。使用本站前，請先閱讀這份條款。',
      },
      { h: '服務內容' },
      { p: 'SpaceFlyover 是免費的 3D 宇宙地圖，顯示衛星、行星、恆星和星系。' },
      { h: '資料準確性' },
      {
        ul: [
          '衛星位置是依公開的軌道資料推算的，可能和實際位置有誤差。',
          '天體的位置、距離和大小參考公開的科學資料。部分畫面為了看得清楚，有放大或簡化。',
          '本站資料僅供參考。請不要用於導航、飛行、太空任務或跟安全有關的用途。',
        ],
      },
      { h: '截圖與錄影' },
      {
        p: '歡迎截圖或錄影分享。請保留畫面上的 SpaceFlyover 標誌和資料來源。商業使用請先來信。',
      },
      { h: '資料與圖片的授權' },
      {
        p: '各項資料和圖片的版權屬於原作者。來源列在「關於」頁和網站畫面上。轉用時請遵守原作者的授權條件。',
      },
      { h: '程式碼授權' },
      { p: '本站的程式碼採用 AGPL-3.0 授權。' },
      { h: '使用規範' },
      {
        ul: ['不要用程式大量抓取本站，影響其他人使用。', '不要攻擊或干擾本站運作。'],
      },
      { h: '免責聲明' },
      {
        p: '本站依現狀提供，不保證隨時可以使用或沒有錯誤。因為使用本站造成的損失，本站不負賠償責任。法律另有規定的，依法律規定。',
      },
      { h: '條款修改' },
      { p: '本條款修改時，會在這一頁公告並更新日期。修改後繼續使用本站，就代表你同意新的條款。' },
      { h: '準據法' },
      { p: '本條款適用中華民國法律。' },
      { h: '聯絡我們' },
      { mail: MAIL },
    ],
  },
}

export default pages
