// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

// 發射和墜落日期取自本站的 SATCAT 資料，簡介由本站撰寫
export interface Notable {
  norad: number
  name: string
  launch: string
  decay: string
  blurb: string
}

export const NOTABLE: Notable[] = [
  {
    norad: 2,
    name: '史普尼克 1 號',
    launch: '1957-10-04',
    decay: '1958-01-03',
    blurb: '人類第一顆人造衛星。它只會發出嗶嗶的無線電訊號，三個月後墜入大氣層。',
  },
  {
    norad: 3,
    name: '史普尼克 2 號',
    launch: '1957-11-03',
    decay: '1958-04-14',
    blurb: '載著小狗萊卡升空，是第一隻進入軌道的動物。萊卡沒有活著回來。',
  },
  {
    norad: 4,
    name: '探險家 1 號',
    launch: '1958-02-01',
    decay: '1970-03-31',
    blurb: '美國第一顆衛星。它的儀器發現了包圍地球的范艾倫輻射帶。',
  },
  {
    norad: 5,
    name: '先鋒 1 號',
    launch: '1958-03-17',
    decay: '',
    blurb: '還在軌道上最老的人造物體。訊號早就停了，但它還會再繞地球幾百年。',
  },
  {
    norad: 29,
    name: '泰洛斯 1 號',
    launch: '1960-04-01',
    decay: '',
    blurb: '第一顆成功的氣象衛星，傳回第一批從太空拍的雲圖。',
  },
  {
    norad: 49,
    name: '回聲 1 號',
    launch: '1960-08-12',
    decay: '1968-05-24',
    blurb: '一顆鍍鋁的大氣球。地面把訊號打上去再反彈回來，是早期的通訊實驗。',
  },
  {
    norad: 103,
    name: '東方 1 號',
    launch: '1961-04-12',
    decay: '1961-04-12',
    blurb: '加加林搭乘它繞地球一圈，成為第一個上太空的人。',
  },
  {
    norad: 240,
    name: '友誼 7 號',
    launch: '1962-02-20',
    decay: '1962-02-20',
    blurb: '葛倫搭乘它繞地球三圈，是第一個進入軌道的美國人。',
  },
  {
    norad: 340,
    name: '電星 1 號',
    launch: '1962-07-10',
    decay: '',
    blurb: '第一顆轉播跨大西洋電視的衛星。它早已失效，但還在軌道上。',
  },
  {
    norad: 424,
    name: '雲雀 1 號',
    launch: '1962-09-29',
    decay: '',
    blurb: '加拿大第一顆衛星，用來研究電離層。',
  },
  {
    norad: 595,
    name: '東方 6 號',
    launch: '1963-06-16',
    decay: '1963-06-19',
    blurb: '泰勒斯可娃搭乘它升空，成為第一位上太空的女性。',
  },
  {
    norad: 858,
    name: '辛康 3 號',
    launch: '1964-08-19',
    decay: '',
    blurb: '第一顆地球同步衛星。1964 年東京奧運的電視畫面就是透過它送到美國。',
  },
  {
    norad: 1317,
    name: '晨鳥',
    launch: '1965-04-06',
    decay: '',
    blurb: '第一顆商用通訊衛星，在赤道上空連接北美和歐洲。',
  },
  {
    norad: 1778,
    name: '阿斯特克斯',
    launch: '1965-11-26',
    decay: '',
    blurb: '法國第一顆衛星。法國成為第三個用自己的火箭發射衛星的國家。',
  },
  {
    norad: 4330,
    name: '大隅',
    launch: '1970-02-11',
    decay: '2003-08-02',
    blurb: '日本第一顆衛星。它在軌道上待了三十多年才墜落。',
  },
  {
    norad: 4382,
    name: '東方紅一號',
    launch: '1970-04-24',
    decay: '',
    blurb: '中國第一顆衛星，在軌道上播放《東方紅》樂曲。現在沒有訊號，但還在軌道上。',
  },
  {
    norad: 5160,
    name: '禮炮 1 號',
    launch: '1971-04-19',
    decay: '1971-10-11',
    blurb: '世界第一座太空站。',
  },
  {
    norad: 5580,
    name: '普羅斯佩羅',
    launch: '1971-10-28',
    decay: '',
    blurb: '英國用自己的黑箭火箭發射的唯一一顆衛星。',
  },
  {
    norad: 6073,
    name: '宇宙 482 號降落艙',
    launch: '1972-03-31',
    decay: '2025-05-10',
    blurb: '原本要飛往金星，結果困在地球軌道上五十多年，2025 年才墜回地球。',
  },
  {
    norad: 6126,
    name: 'Landsat 1',
    launch: '1972-07-23',
    decay: '',
    blurb: '第一顆地球資源衛星。之後的 Landsat 系列持續拍攝地表超過五十年。',
  },
  {
    norad: 6633,
    name: '天空實驗室',
    launch: '1973-05-14',
    decay: '1979-07-11',
    blurb: '美國第一座太空站。1979 年墜落時，碎片散落在澳洲西部。',
  },
  {
    norad: 7646,
    name: 'Starlette',
    launch: '1975-02-06',
    decay: '',
    blurb: '表面布滿反射鏡的小球。地面用雷射測距，研究地球的重力場。',
  },
  {
    norad: 7752,
    name: '阿耶波多',
    launch: '1975-04-19',
    decay: '1992-02-11',
    blurb: '印度第一顆衛星，名字來自古代的天文學家。',
  },
  {
    norad: 8820,
    name: 'LAGEOS 1',
    launch: '1976-05-04',
    decay: '',
    blurb: '表面裝滿反射鏡的金屬球。雷射測距的結果讓科學家量出大陸板塊的移動。',
  },
  {
    norad: 10361,
    name: '宇宙 954 號',
    launch: '1977-09-18',
    decay: '1978-01-24',
    blurb: '帶著核反應爐的偵察衛星。1978 年墜落在加拿大北部，散落了放射性碎片。',
  },
  {
    norad: 10684,
    name: 'NAVSTAR 1',
    launch: '1978-02-22',
    decay: '',
    blurb: '第一顆 GPS 實驗衛星。',
  },
  {
    norad: 13552,
    name: '宇宙 1408 號',
    launch: '1982-09-16',
    decay: '2024-10-27',
    blurb: '2021 年被俄羅斯的反衛星飛彈擊毀，產生大量碎片。',
  },
  {
    norad: 13969,
    name: 'TDRS 1',
    launch: '1983-04-04',
    decay: '',
    blurb: 'NASA 第一顆中繼衛星，讓太空梭和地面隨時保持聯絡。',
  },
  {
    norad: 16609,
    name: '和平號',
    launch: '1986-02-19',
    decay: '2001-03-23',
    blurb: '俄羅斯的太空站，運作了十五年，2001 年受控墜入南太平洋。',
  },
  {
    norad: 20580,
    name: '哈伯太空望遠鏡',
    launch: '1990-04-24',
    decay: '',
    blurb: '由太空梭送上軌道。太空人前後五次上去維修。',
  },
  {
    norad: 21701,
    name: 'UARS',
    launch: '1991-09-12',
    decay: '2011-09-24',
    blurb: '研究臭氧層的衛星。2011 年無控制墜落，最後落在太平洋。',
  },
  {
    norad: 22195,
    name: 'LAGEOS 2',
    launch: '1992-10-22',
    decay: '',
    blurb: '義大利和美國合作的雷射測距衛星，和 LAGEOS 1 一起量測地球的形狀。',
  },
  {
    norad: 22675,
    name: '宇宙 2251 號',
    launch: '1993-06-16',
    decay: '',
    blurb: '2009 年和銥 33 號在西伯利亞上空相撞。這是第一次兩顆完整的衛星意外相撞。',
  },
  {
    norad: 24946,
    name: '銥 33 號',
    launch: '1997-09-14',
    decay: '',
    blurb: '2009 年和宇宙 2251 號相撞，兩顆衛星都碎成上千塊碎片。',
  },
  {
    norad: 25544,
    name: '國際太空站',
    launch: '1998-11-20',
    decay: '',
    blurb: '第一個艙段曙光號在 1998 年發射。之後多國接力組裝，從 2000 年起一直有人住在上面。',
  },
  {
    norad: 25616,
    name: '福衛一號',
    launch: '1999-01-27',
    decay: '2023-05-21',
    blurb: '臺灣第一顆衛星，2023 年墜入大氣層。',
  },
  {
    norad: 25730,
    name: '風雲一號 C',
    launch: '1999-05-10',
    decay: '',
    blurb: '2007 年被中國的反衛星飛彈擊毀，留下數千塊碎片，很多到現在還在軌道上。',
  },
  {
    norad: 25867,
    name: '錢德拉 X 射線天文台',
    launch: '1999-07-23',
    decay: '',
    blurb: '由太空梭送上軌道，觀測黑洞和超新星殘骸發出的 X 射線。',
  },
  {
    norad: 25994,
    name: 'Terra',
    launch: '1999-12-18',
    decay: '',
    blurb: '每天拍下整個地球，記錄森林、冰層和野火的變化。',
  },
  {
    norad: 27386,
    name: 'Envisat',
    launch: '2002-03-01',
    decay: '',
    blurb: '歐洲最大的地球觀測衛星。2012 年突然失聯，現在成了大型太空垃圾。',
  },
  {
    norad: 27424,
    name: 'Aqua',
    launch: '2002-05-04',
    decay: '',
    blurb: '專門觀測地球上的水，包括雲、雨、海冰和海面溫度。',
  },
  {
    norad: 28043,
    name: '神舟五號',
    launch: '2003-10-15',
    decay: '2003-10-16',
    blurb: '楊利偉搭乘它繞地球十四圈，是中國第一次載人太空飛行。',
  },
  {
    norad: 28254,
    name: '福衛二號',
    launch: '2004-05-20',
    decay: '',
    blurb: '臺灣的遙測衛星，每天經過臺灣上空拍照，2016 年退役。',
  },
  {
    norad: 33053,
    name: '費米伽瑪射線太空望遠鏡',
    launch: '2008-06-11',
    decay: '',
    blurb: '觀測宇宙中能量最高的光。',
  },
  {
    norad: 36395,
    name: '太陽動力學天文台',
    launch: '2010-02-11',
    decay: '',
    blurb: '每 12 秒拍一次太陽的高解析影像。',
  },
  {
    norad: 37755,
    name: 'Spektr-R',
    launch: '2011-07-18',
    decay: '',
    blurb: '俄羅斯的電波望遠鏡，離地球最遠超過 30 萬公里。它和地面天線一起組成比地球還大的望遠鏡。',
  },
  {
    norad: 37820,
    name: '天宮一號',
    launch: '2011-09-29',
    decay: '2018-04-02',
    blurb: '中國第一座太空實驗室，2018 年墜入南太平洋。',
  },
  {
    norad: 39084,
    name: 'Landsat 8',
    launch: '2013-02-11',
    decay: '',
    blurb: '延續 Landsat 系列，每 16 天拍遍一次全球陸地。',
  },
  {
    norad: 40267,
    name: '向日葵 8 號',
    launch: '2014-10-07',
    decay: '',
    blurb: '日本的氣象衛星，每 10 分鐘拍一次整個地球。臺灣的衛星雲圖也常用它。',
  },
  {
    norad: 41765,
    name: '天宮二號',
    launch: '2016-09-15',
    decay: '2019-07-19',
    blurb: '中國第二座太空實驗室，2019 年受控墜落。',
  },
  {
    norad: 41836,
    name: '向日葵 9 號',
    launch: '2016-11-02',
    decay: '',
    blurb: '向日葵 8 號的接班衛星，2022 年起負責正式觀測。',
  },
  {
    norad: 41866,
    name: 'GOES 16',
    launch: '2016-11-19',
    decay: '',
    blurb: '美國新一代氣象衛星，負責監看美洲的天氣。',
  },
  {
    norad: 42920,
    name: '福衛五號',
    launch: '2017-08-24',
    decay: '',
    blurb: '臺灣第一顆自主研發的光學遙測衛星。',
  },
  {
    norad: 43435,
    name: 'TESS',
    launch: '2018-04-18',
    decay: '',
    blurb: '盯著鄰近的亮星看，從星光變暗找出繞著它們的行星。',
  },
  {
    norad: 44235,
    name: '第一批 Starlink',
    launch: '2019-05-24',
    decay: '2020-10-01',
    blurb: 'SpaceX 第一次一口氣發射 60 顆 Starlink 衛星。',
  },
  {
    norad: 44343,
    name: '福衛七號',
    launch: '2019-06-25',
    decay: '',
    blurb: '六顆一組的氣象衛星，用 GPS 訊號量測大氣的溫度和濕度。',
  },
  {
    norad: 48274,
    name: '天和核心艙',
    launch: '2021-04-29',
    decay: '',
    blurb: '中國太空站的核心艙，之後的艙段都接在它上面。',
  },
]

const BY_NORAD = new Map(NOTABLE.map((n) => [n.norad, n]))

export function notableOf(norad: number): Notable | null {
  return BY_NORAD.get(norad) ?? null
}

export interface DayEvent {
  norad: number
  year: number
  kind: 'launch' | 'decay'
  name: string
}

// eventsOn 回傳某個月日發射或墜落的知名衛星，年份由舊到新
export function eventsOn(md: string): DayEvent[] {
  const out: DayEvent[] = []
  for (const n of NOTABLE) {
    if (n.launch.slice(5) === md)
      out.push({ norad: n.norad, year: Number(n.launch.slice(0, 4)), kind: 'launch', name: n.name })
    if (n.decay && n.decay !== n.launch && n.decay.slice(5) === md)
      out.push({ norad: n.norad, year: Number(n.decay.slice(0, 4)), kind: 'decay', name: n.name })
  }
  return out.sort((a, b) => a.year - b.year)
}
