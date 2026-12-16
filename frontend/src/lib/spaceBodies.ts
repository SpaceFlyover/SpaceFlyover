// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { PLANETS, planetXYZ, type Planet } from './spaceData'
import { VOYAGER_1, VOYAGER_2 } from './voyagerPath'
import { t } from '../i18n'
import { bigNum, num } from '../i18n/units'
import { photoLink } from './photoLinks'

const files = import.meta.glob('../assets/solar/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

function asset(name: string): string | undefined {
  return files[`../assets/solar/${name}.webp`]
}

export type BodyKind =
  | '恆星'
  | '類地行星'
  | '氣態巨行星'
  | '冰巨行星'
  | '矮行星'
  | '小行星'
  | '衛星'
  | '彗星'
  | '星際天體'
  | '區域'
  | '探測器'

export interface Photo {
  file: string
  credit: string
  caption: string
}

export interface Body {
  id: string
  name: string
  en: string
  kind: BodyKind
  color: string
  radiusKm: number
  tilt?: number
  rotH?: number
  shape?: [number, number, number]
  model?: string
  mass?: number
  massNote?: string
  orbit?: Planet
  path?: number[]
  parent?: string
  moon?: { km: number; days: number }
  facts: [string, string][]
  text: string[]
  photo?: string
  photoCredit?: string
  photoCaption?: string
  more?: Photo[]
  tex?: string
  texCredit?: string
  texNote?: string
  jump?: { at: string; label: string }
}

const SSS = 'Solar System Scope'

function planet(name: string): Planet {
  return PLANETS.find((p) => p.name === name)!
}

// 矮行星和哈雷彗星的軌道根數，由 JPL 小天體資料庫換算成 J2000 的平經度
function small(
  name: string,
  radiusKm: number,
  el: Planet['el'],
  perCentury: number,
  color: string,
): Planet {
  return { name, color, radiusKm, el, rate: [0, 0, 0, perCentury, 0, 0] }
}

export const BODIES: Body[] = [
  {
    id: 'sun',
    mass: 1.988e30,
    name: '太陽',
    en: 'Sun',
    kind: '恆星',
    color: '#ffcf6b',
    radiusKm: 696_000,
    tilt: 7.25,
    rotH: 609,
    facts: [
      ['直徑', '139 萬公里'],
      ['表面溫度', '約 5,500°C'],
      ['年齡', '約 46 億年'],
      ['自轉一圈', '約 25 天'],
    ],
    text: [
      '太陽占了整個太陽系 99.8% 的質量。',
      '太陽中心約 1,500 萬°C。氫在那裡融合成氦，放出光和熱。',
      '陽光從太陽表面到地球，大約要 8 分 20 秒。',
    ],
    photo: 'sun',
    photoCredit: 'NASA/SDO',
    more: [
      {
        file: 'sun-2',
        credit: 'NASA/SDO/AIA/GSFC',
        caption: '2012 年太陽表面噴出的日珥，比地球大很多倍。',
      },
      { file: 'sun-3', credit: 'NASA/SDO', caption: '會產生閃焰的黑子群。黑色斑點比地球還大。' },
      {
        file: 'sun-4',
        credit: 'NASA Armstrong',
        caption: '2017 年日全食，月球擋住太陽，才看得到外圍的日冕。',
      },
    ],
    tex: 'sun',
    texCredit: SSS,
  },
  {
    id: 'mercury',
    mass: 3.3e23,
    name: '水星',
    en: 'Mercury',
    kind: '類地行星',
    color: '#b7a99a',
    radiusKm: 2440,
    tilt: 0.03,
    rotH: 1407.6,
    orbit: planet('水星'),
    facts: [
      ['直徑', '4,879 公里'],
      ['平均離太陽', '5,790 萬公里'],
      ['一年', '88 天'],
      ['自轉一圈', '59 天'],
      ['衛星', '0 顆'],
    ],
    text: [
      '水星是離太陽最近，也是最小的行星。',
      '白天約 430°C，晚上降到約 −180°C。它幾乎沒有大氣，熱量留不住。',
      '在水星上，從日出到下一次日出要 176 個地球日。',
    ],
    photo: 'mercury',
    photoCredit: 'NASA/JHUAPL/Arizona State University/Carnegie Institution of Washington',
    more: [
      {
        file: 'mercury-2',
        credit: 'NASA/JHUAPL/Carnegie Institution of Washington',
        caption: '信使號拍的德布西撞擊坑，周圍有放射狀的亮紋。',
      },
      {
        file: 'mercury-3',
        credit: 'NASA/JHUAPL/Carnegie Institution of Washington',
        caption: '加強顏色後，可以看出不同的岩石成分。',
      },
    ],
    tex: 'mercury',
    texCredit: SSS,
  },
  {
    id: 'venus',
    mass: 4.87e24,
    name: '金星',
    en: 'Venus',
    kind: '類地行星',
    color: '#e8cf9a',
    radiusKm: 6052,
    tilt: 177.4,
    rotH: 5832.5,
    orbit: planet('金星'),
    facts: [
      ['直徑', '12,104 公里'],
      ['平均離太陽', '1.08 億公里'],
      ['一年', '225 天'],
      ['自轉一圈', '243 天'],
      ['衛星', '0 顆'],
    ],
    text: [
      '金星是夜空中除了月亮以外最亮的天體。清晨出現時叫啟明星，傍晚叫長庚星。',
      '濃厚的二氧化碳大氣把熱留住，地表約 465°C，比水星還熱。',
      '金星自轉的方向和大多數行星相反。在金星上，太陽從西邊升起。',
    ],
    photo: 'venus',
    photoCredit: 'NASA/JPL-Caltech',
    more: [
      {
        file: 'venus-2',
        credit: 'NASA/JPL',
        caption: '用麥哲倫號的雷達資料畫出的瑪阿特火山，高度有放大。',
      },
      { file: 'venus-3', credit: 'NASA/JPL', caption: '用雷達穿過雲層，畫出金星表面的樣子。' },
      {
        file: 'venus-4',
        credit: 'NASA/GSFC/SDO',
        caption: '2012 年金星凌日，一排黑點是金星從太陽前面經過的路線。下一次要等到 2117 年。',
      },
    ],
    tex: 'venus',
    texCredit: SSS,
    texNote: '球上看到的是雲層。',
  },
  {
    id: 'earth',
    mass: 5.97e24,
    name: '地球',
    en: 'Earth',
    kind: '類地行星',
    color: '#5c9cff',
    radiusKm: 6371,
    tilt: 23.44,
    rotH: 23.934,
    orbit: planet('地球'),
    facts: [
      ['直徑', '12,756 公里'],
      ['平均離太陽', '1.5 億公里'],
      ['一年', '365.25 天'],
      ['自轉一圈', '23 小時 56 分'],
      ['衛星', '1 顆'],
    ],
    text: [
      '地球是目前唯一已知有生命的星球。表面約 71% 是海洋。',
      '自轉軸傾斜約 23.4 度，所以有四季。',
      '北回歸線經過嘉義和花蓮。夏至中午，太陽會在這條線的正上方。',
    ],
    photo: 'earth',
    photoCredit: 'NASA/Apollo 17',
    more: [
      {
        file: 'earth-2',
        credit: 'NASA/Bill Anders',
        caption: '1968 年阿波羅 8 號在月球軌道上拍下地球升起。',
      },
      {
        file: 'earth-3',
        credit: 'NASA/JPL-Caltech',
        caption: '1990 年航海家 1 號在 60 億公里外回頭拍地球，地球只是光線中的一個小點。',
      },
      {
        file: 'earth-4',
        credit: 'NASA Earth Observatory/NOAA NGDC',
        caption: '夜晚的地球，亮的地方是城市的燈光。',
      },
      { file: 'earth-5', credit: 'NASA/ISS Expedition 23', caption: '從國際太空站看到的南極光。' },
    ],
    tex: 'earth',
    texCredit: 'NASA Blue Marble',
  },
  {
    id: 'moon',
    mass: 7.35e22,
    name: '月球',
    en: 'Moon',
    kind: '衛星',
    color: '#c8c8c8',
    radiusKm: 1737,
    tilt: 6.7,
    rotH: 655.7,
    parent: 'earth',
    moon: { km: 384_400, days: 27.32 },
    facts: [
      ['直徑', '3,475 公里'],
      ['離地球', '38.4 萬公里'],
      ['繞地球一圈', '27.3 天'],
      ['月相變化一輪', '29.5 天'],
    ],
    text: [
      '月球自轉和公轉的時間一樣，所以總是同一面對著地球。',
      '1969 年，阿波羅 11 號的太空人第一次踏上月球。到 1972 年，一共有 12 人走上月球。',
      '月球每年離地球遠約 3.8 公分。',
    ],
    photo: 'moon',
    photoCredit: 'NASA/GSFC/Arizona State University',
    more: [
      {
        file: 'moon-2',
        credit: 'NASA/Neil A. Armstrong',
        caption: '1969 年阿波羅 11 號，艾德林站在月球表面。',
      },
      {
        file: 'moon-3',
        credit: 'NASA/GSFC/Arizona State University',
        caption: '月球背面，從地球永遠看不到這一面。',
      },
      {
        file: 'moon-4',
        credit: 'NASA/Buzz Aldrin',
        caption: '艾德林在月球上的鞋印。月球沒有風，鞋印會留很久。',
      },
    ],
    tex: 'moon',
    texCredit: SSS,
  },
  {
    id: 'mars',
    mass: 6.42e23,
    name: '火星',
    en: 'Mars',
    kind: '類地行星',
    color: '#d9714b',
    radiusKm: 3390,
    tilt: 25.19,
    rotH: 24.623,
    orbit: planet('火星'),
    facts: [
      ['直徑', '6,779 公里'],
      ['平均離太陽', '2.28 億公里'],
      ['一年', '687 天'],
      ['一天', '24 小時 37 分'],
      ['衛星', '2 顆'],
    ],
    text: [
      '火星看起來是紅色的。地表有很多氧化鐵，就像生鏽的鐵。',
      '奧林帕斯山是太陽系最高的火山，高約 22 公里，大約是玉山的 5 倍半。',
      '好奇號和毅力號兩輛探測車還在火星表面工作。',
    ],
    photo: 'mars',
    photoCredit: 'NASA/USGS',
    more: [
      {
        file: 'mars-2',
        credit: 'NASA/JPL-Caltech/MSSS',
        caption: '好奇號在火星上的自拍，它從 2012 年工作到現在。',
      },
      { file: 'mars-3', credit: 'NASA/JPL', caption: '奧林帕斯山是太陽系最高的火山。' },
      {
        file: 'mars-4',
        credit: 'NASA/JPL/Texas A&M/Cornell',
        caption: '精神號拍的火星日落，天空是藍色的。',
      },
    ],
    tex: 'mars',
    texCredit: SSS,
  },
  {
    id: 'phobos',
    mass: 1.06e16,
    name: '火衛一',
    en: 'Phobos',
    kind: '衛星',
    color: '#8a7f74',
    radiusKm: 11.1,
    parent: 'mars',
    moon: { km: 9_375, days: 0.3187 },
    facts: [
      ['直徑', '約 22 公里'],
      ['離火星', '9,375 公里'],
      ['繞火星一圈', '7.6 小時'],
    ],
    text: ['火衛一形狀不規則，像一顆馬鈴薯。', '它離火星很近，一天繞火星 3 圈多。'],
    model: 'moon-phobos',
    texCredit: 'NASA/JPL-Caltech',
    photo: 'phobos',
    photoCredit: 'NASA / JPL-Caltech / University of Arizona',
    photoCaption: '火星偵察軌道衛星拍的火衛一，顏色經過強化。',
  },
  {
    id: 'deimos',
    mass: 1.44e15,
    name: '火衛二',
    en: 'Deimos',
    kind: '衛星',
    color: '#9a8f80',
    radiusKm: 6.2,
    parent: 'mars',
    moon: { km: 23_457, days: 1.2625 },
    facts: [
      ['直徑', '約 12 公里'],
      ['離火星', '2.3 萬公里'],
      ['繞火星一圈', '1.3 天'],
    ],
    text: ['火衛二是火星比較小、比較遠的衛星。', '兩顆火星衛星可能都是被火星抓住的小行星。'],
    model: 'moon-deimos',
    texCredit: 'NASA/JPL-Caltech',
    photo: 'deimos',
    photoCredit: 'NASA/JPL-caltech/University of Arizona',
    photoCaption: '火星偵察軌道衛星拍的火衛二，顏色經過強化。',
  },
  {
    id: 'ceres',
    mass: 9.38e20,
    name: '穀神星',
    en: 'Ceres',
    kind: '矮行星',
    color: '#9a948c',
    radiusKm: 470,
    tilt: 4,
    rotH: 9.074,
    orbit: small(
      '穀神星',
      470,
      [2.765553, 0.079692, 10.58803, 158.74556, 153.54284, 80.24863],
      7827.47006,
      '#9a948c',
    ),
    facts: [
      ['直徑', '939 公里'],
      ['平均離太陽', '4.14 億公里'],
      ['一年', '4.6 年'],
      ['一天', '9 小時 4 分'],
      ['衛星', '0 顆'],
    ],
    text: [
      '穀神星是小行星帶裡最大的天體，也是離太陽最近的矮行星。',
      '黎明號在 2015 年抵達。它發現奧卡托隕石坑裡有很亮的鹽類沉積。',
    ],
    photo: 'ceres',
    photoCredit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',
    more: [
      {
        file: 'ceres-2',
        credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',
        caption: '奧卡托撞擊坑裡的亮斑是鹽類沉積。',
      },
      {
        file: 'ceres-3',
        credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA/PSI',
        caption: '阿胡納山是一座冰火山，高約 4 公里。',
      },
    ],
    tex: 'ceres',
    texCredit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',
  },
  {
    id: 'belt',
    name: '小行星帶',
    en: 'Asteroid belt',
    kind: '區域',
    color: '#8c8270',
    radiusKm: 0,
    facts: [
      ['位置', '火星和木星之間'],
      ['平均離太陽', '3.3 到 4.8 億公里'],
    ],
    text: [
      '這裡有上百萬顆小行星。',
      '小行星彼此相隔很遠。探測器穿過這裡，不需要閃避。',
      '所有小行星加起來，質量還不到月球的 5%。',
    ],
    photo: 'vesta',
    photoCredit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',
    photoCaption: '照片是灶神星，小行星帶裡第二大的天體。黎明號在 2011 年拍下它。',
    more: [
      {
        file: 'belt-2',
        credit: 'NASA/JPL',
        caption: '伽利略號拍到的小行星艾達，右邊的小點是它的衛星，這是第一次發現小行星有衛星。',
      },
      {
        file: 'belt-3',
        credit: 'NASA/JPL',
        caption: '1991 年伽利略號飛過小行星加斯普拉，這是第一張近拍小行星的照片。',
      },
      {
        file: 'belt-4',
        credit: 'NASA/JPL/JHUAPL',
        caption: '近地小行星會合號飛過的小行星瑪蒂爾德，表面有很多大坑。',
      },
    ],
  },
  {
    id: 'jupiter',
    mass: 1.898e27,
    name: '木星',
    en: 'Jupiter',
    kind: '氣態巨行星',
    color: '#d8b48a',
    radiusKm: 69911,
    tilt: 3.13,
    rotH: 9.925,
    orbit: planet('木星'),
    facts: [
      ['直徑', '142,984 公里'],
      ['平均離太陽', '7.78 億公里'],
      ['一年', '11.9 年'],
      ['一天', '9 小時 56 分'],
      ['衛星', '超過 90 顆'],
    ],
    text: [
      '木星是最大的行星，裡面可以裝進約 1,300 個地球。',
      '大紅斑是一個比地球還大的風暴，至少已經被觀測了 150 年。',
      '1610 年，伽利略用望遠鏡發現了木星最大的四顆衛星。',
    ],
    photo: 'jupiter',
    photoCredit: 'NASA, ESA, A. Simon (GSFC), M.H. Wong (UC Berkeley)',
    more: [
      {
        file: 'jupiter-2',
        credit: 'NASA/JPL-Caltech/SwRI/MSSS/Kevin M. Gill',
        caption: '朱諾號從正下方看木星南極，上面布滿氣旋。',
      },
      {
        file: 'jupiter-3',
        credit: 'NASA/JPL-Caltech/SwRI/MSSS/Kevin M. Gill',
        caption: '朱諾號近拍大紅斑。',
      },
      {
        file: 'jupiter-4',
        credit: 'NASA/JPL/DLR',
        caption: '木星最大的四顆衛星，從左到右是木衛一、木衛二、木衛三、木衛四。',
      },
    ],
    tex: 'jupiter',
    texCredit: SSS,
  },
  {
    id: 'io',
    mass: 8.93e22,
    name: '木衛一',
    en: 'Io',
    kind: '衛星',
    color: '#e3c25a',
    radiusKm: 1822,
    rotH: 42.46,
    parent: 'jupiter',
    moon: { km: 421_700, days: 1.769 },
    facts: [
      ['直徑', '3,643 公里'],
      ['離木星', '42.2 萬公里'],
      ['繞木星一圈', '1.8 天'],
    ],
    text: [
      '木衛一是太陽系火山活動最旺盛的天體，有好幾百座活火山。',
      '木星和其他衛星的引力不停拉扯它，讓內部受擠壓而發熱。',
    ],
    photo: 'io',
    photoCredit: 'NASA/JPL/University of Arizona',
    more: [
      {
        file: 'io-2',
        credit: 'NASA/JHUAPL/SwRI',
        caption: '2007 年新視野號拍到木衛一北極的火山噴發，噴到 300 多公里高。',
      },
    ],
    tex: 'io',
    texCredit: 'NASA/JPL/USGS',
  },
  {
    id: 'europa',
    mass: 4.8e22,
    name: '木衛二',
    en: 'Europa',
    kind: '衛星',
    color: '#d9cfbf',
    radiusKm: 1561,
    rotH: 85.23,
    parent: 'jupiter',
    moon: { km: 671_000, days: 3.551 },
    facts: [
      ['直徑', '3,122 公里'],
      ['離木星', '67.1 萬公里'],
      ['繞木星一圈', '3.6 天'],
    ],
    text: [
      '木衛二的表面是一層冰。冰層底下很可能有液態的海洋。',
      '科學家認為，這裡是太陽系最可能有生命的地方之一。',
      '歐羅巴快艇號在 2024 年出發，預計 2030 年抵達。',
    ],
    photo: 'europa',
    photoCredit: 'NASA/JPL/DLR',
    more: [
      {
        file: 'europa-2',
        credit: 'NASA/JPL/University of Arizona',
        caption: '冰殼裂開又重新凍結，形成一塊塊的混沌地形。',
      },
      { file: 'europa-3', credit: 'NASA/JPL/ASU', caption: '冰殼裂成一塊塊的冰筏，像海上浮冰。' },
    ],
    tex: 'europa',
    texCredit: 'NASA/JPL/USGS',
  },
  {
    id: 'ganymede',
    mass: 1.48e23,
    name: '木衛三',
    en: 'Ganymede',
    kind: '衛星',
    color: '#a99f92',
    radiusKm: 2634,
    rotH: 171.7,
    parent: 'jupiter',
    moon: { km: 1_070_400, days: 7.155 },
    facts: [
      ['直徑', '5,268 公里'],
      ['離木星', '107 萬公里'],
      ['繞木星一圈', '7.2 天'],
    ],
    text: ['木衛三是太陽系最大的衛星，比水星還大。', '它是目前唯一已知有自己磁場的衛星。'],
    photo: 'ganymede',
    photoCredit: 'NASA/JPL',
    more: [
      {
        file: 'ganymede-2',
        credit: 'NASA/JPL-Caltech/SwRI/MSSS',
        caption: '2021 年朱諾號飛過木衛三時拍下的照片。',
      },
    ],
    tex: 'ganymede',
    texCredit: 'NASA/Björn Jónsson',
  },
  {
    id: 'callisto',
    mass: 1.08e23,
    name: '木衛四',
    en: 'Callisto',
    kind: '衛星',
    color: '#7d7468',
    radiusKm: 2410,
    rotH: 400.5,
    parent: 'jupiter',
    moon: { km: 1_882_700, days: 16.69 },
    facts: [
      ['直徑', '4,821 公里'],
      ['離木星', '188 萬公里'],
      ['繞木星一圈', '16.7 天'],
    ],
    text: ['木衛四布滿隕石坑，是太陽系坑洞最密集的天體之一。', '它的表面幾十億年來幾乎沒有改變。'],
    photo: 'callisto',
    photoCredit: 'NASA/JPL/DLR',
    more: [
      {
        file: 'callisto-2',
        credit: 'NASA/JPL',
        caption: '瓦爾哈拉是一圈圈的巨大撞擊盆地，寬約 3,800 公里。',
      },
    ],
    tex: 'callisto',
    texCredit: 'NASA/JPL/USGS',
  },
  {
    id: 'saturn',
    mass: 5.68e26,
    name: '土星',
    en: 'Saturn',
    kind: '氣態巨行星',
    color: '#e6d39c',
    radiusKm: 58232,
    tilt: 26.73,
    rotH: 10.56,
    orbit: planet('土星'),
    facts: [
      ['直徑', '120,536 公里'],
      ['平均離太陽', '14.3 億公里'],
      ['一年', '29.5 年'],
      ['一天', '10 小時 34 分'],
      ['衛星', '超過 270 顆'],
    ],
    text: [
      '土星環主要由冰塊和岩石組成。直徑約 27 萬公里，厚度大多不到 1 公里。',
      '土星的平均密度比水還低。',
      '卡西尼號從 2004 年到 2017 年繞著土星觀測了 13 年。',
    ],
    photo: 'saturn',
    photoCredit: 'NASA/JPL/Space Science Institute',
    more: [
      {
        file: 'saturn-2',
        credit: 'NASA/JPL-Caltech/Space Science Institute',
        caption: '卡西尼號在土星背後，太陽被土星擋住，土星環亮了起來。',
      },
      {
        file: 'saturn-3',
        credit: 'NASA/JPL-Caltech/Space Science Institute',
        caption: '土星北極有一個六角形的風暴。',
      },
      {
        file: 'saturn-4',
        credit: 'NASA/JPL-Caltech/Space Science Institute',
        caption: '2017 年卡西尼號從土星環縫隙看地球，就是中間那個亮點。',
      },
      {
        file: 'saturn-5',
        credit: 'NASA/JPL/Space Science Institute',
        caption: '土星的衛星土衛二，南極噴出水氣和冰粒。冰殼下面可能有海洋。',
      },
    ],
    tex: 'saturn',
    texCredit: SSS,
  },
  {
    id: 'titan',
    mass: 1.35e23,
    name: '土衛六',
    en: 'Titan',
    kind: '衛星',
    color: '#d9a55a',
    radiusKm: 2575,
    rotH: 382.7,
    parent: 'saturn',
    moon: { km: 1_221_900, days: 15.95 },
    facts: [
      ['直徑', '5,150 公里'],
      ['離土星', '122 萬公里'],
      ['繞土星一圈', '15.9 天'],
    ],
    text: [
      '土衛六有濃厚的大氣，主要是氮。地表的氣壓比地球高約五成。',
      '地表有甲烷和乙烷形成的湖泊和河流。',
      '2005 年，惠更斯號降落在土衛六。這是人類在離地球最遠的地方完成的著陸。',
    ],
    photo: 'titan',
    photoCredit: 'NASA/JPL-Caltech/Space Science Institute',
    more: [
      {
        file: 'titan-2',
        credit: 'ESA/NASA/JPL/University of Arizona',
        caption: '2005 年惠更斯號降落在土衛六，拍下地面上的石頭。',
      },
    ],
    tex: 'titan',
    texCredit: 'NASA/JPL-Caltech/Space Science Institute',
    texNote: '球上是紅外線拍到的地表，顏色是後製的。',
  },
  {
    id: 'mimas',
    mass: 3.75e19,
    name: '土衛一',
    en: 'Mimas',
    kind: '衛星',
    color: '#bdbab4',
    radiusKm: 198.2,
    parent: 'saturn',
    moon: { km: 186_000, days: 0.9424 },
    facts: [
      ['直徑', '396 公里'],
      ['離土星', '18.6 萬公里'],
      ['繞土星一圈', '22.6 小時'],
    ],
    text: ['土衛一上有一個很大的撞擊坑，讓它看起來像一隻眼睛。'],
    model: 'moon-mimas',
    texCredit: 'NASA/JPL-Caltech/Space Science Institute',
    photo: 'mimas',
    photoCredit: 'NASA / JPL-Caltech / Space Science Institute',
    photoCaption: '卡西尼號拍的土衛一，大坑是赫歇爾撞擊坑。',
  },
  {
    id: 'enceladus',
    mass: 1.08e20,
    name: '土衛二',
    en: 'Enceladus',
    kind: '衛星',
    color: '#eef2f5',
    radiusKm: 252.1,
    parent: 'saturn',
    moon: { km: 238_400, days: 1.3702 },
    facts: [
      ['直徑', '504 公里'],
      ['離土星', '23.8 萬公里'],
      ['繞土星一圈', '1.4 天'],
    ],
    text: ['土衛二表面是很白的冰。', '卡西尼號在它的南極拍到噴出水氣的冰泉。'],
    tex: 'enceladus',
    texCredit: 'NASA/JPL-Caltech/Space Science Institute',
    photo: 'enceladus',
    photoCredit:
      'National Aeronautics and Space Administration (NASA) / Jet Propulsion Laboratory (JPL)',
    photoCaption: '卡西尼號拍的土衛二。',
  },
  {
    id: 'tethys',
    mass: 6.17e20,
    name: '土衛三',
    en: 'Tethys',
    kind: '衛星',
    color: '#d9d6cf',
    radiusKm: 531.1,
    parent: 'saturn',
    moon: { km: 295_000, days: 1.8878 },
    facts: [
      ['直徑', '1,062 公里'],
      ['離土星', '29.5 萬公里'],
      ['繞土星一圈', '1.9 天'],
    ],
    text: ['土衛三幾乎全部由冰組成，表面有一道很長的峽谷。'],
    tex: 'tethys',
    texCredit: 'NASA/JPL-Caltech/Space Science Institute',
    photo: 'tethys',
    photoCredit: 'NASA/JPL-Caltech/Space Science Institute',
    photoCaption: '卡西尼號拍的土衛三，顏色經過強化。',
  },
  {
    id: 'dione',
    mass: 1.1e21,
    name: '土衛四',
    en: 'Dione',
    kind: '衛星',
    color: '#cfcbc4',
    radiusKm: 561.4,
    parent: 'saturn',
    moon: { km: 377_700, days: 2.7369 },
    facts: [
      ['直徑', '1,123 公里'],
      ['離土星', '37.8 萬公里'],
      ['繞土星一圈', '2.7 天'],
    ],
    text: ['土衛四表面有許多明亮的冰崖。'],
    tex: 'dione',
    texCredit: 'NASA/JPL-Caltech/Space Science Institute',
    photo: 'dione',
    photoCredit: 'NASA',
    photoCaption: '卡西尼號拍的土衛四。',
  },
  {
    id: 'rhea',
    mass: 2.31e21,
    name: '土衛五',
    en: 'Rhea',
    kind: '衛星',
    color: '#c8c4bd',
    radiusKm: 763.5,
    parent: 'saturn',
    moon: { km: 527_200, days: 4.5175 },
    facts: [
      ['直徑', '1,527 公里'],
      ['離土星', '52.7 萬公里'],
      ['繞土星一圈', '4.5 天'],
    ],
    text: ['土衛五是土星第二大的衛星，表面布滿撞擊坑。'],
    tex: 'rhea',
    texCredit: 'NASA/JPL-Caltech/Space Science Institute',
    photo: 'rhea',
    photoCredit: 'NASA/JPL/Space Science Institute',
    photoCaption: '卡西尼號拼接的土衛五。',
  },
  {
    id: 'iapetus',
    mass: 1.81e21,
    name: '土衛八',
    en: 'Iapetus',
    kind: '衛星',
    color: '#8f8576',
    radiusKm: 734.3,
    parent: 'saturn',
    moon: { km: 3_561_700, days: 79.331 },
    facts: [
      ['直徑', '1,469 公里'],
      ['離土星', '356 萬公里'],
      ['繞土星一圈', '79.3 天'],
    ],
    text: ['土衛八一半很暗、一半很亮。', '它離土星很遠，繞一圈要將近 80 天。'],
    tex: 'iapetus',
    texCredit: 'NASA/JPL-Caltech/Space Science Institute',
    photo: 'iapetus',
    photoCredit: 'NASA / JPL / Space Science Institute',
    photoCaption: '卡西尼號拍的土衛八，一半亮一半暗。',
  },
  {
    id: 'uranus',
    mass: 8.68e25,
    name: '天王星',
    en: 'Uranus',
    kind: '冰巨行星',
    color: '#9fdde6',
    radiusKm: 25362,
    tilt: 97.77,
    rotH: 17.24,
    orbit: planet('天王星'),
    facts: [
      ['直徑', '51,118 公里'],
      ['平均離太陽', '28.7 億公里'],
      ['一年', '84 年'],
      ['一天', '17 小時 14 分'],
      ['衛星', '28 顆以上'],
    ],
    text: [
      '天王星幾乎是躺著自轉，自轉軸傾斜約 98 度。',
      '大氣裡的甲烷吸收紅光，所以它看起來是藍綠色。',
      '航海家 2 號在 1986 年飛過天王星，是唯一造訪過它的探測器。',
    ],
    photo: 'uranus',
    photoCredit: 'NASA/JPL-Caltech',
    more: [
      {
        file: 'uranus-2',
        credit: 'NASA/JPL/Ted Stryk',
        caption: '天王星的衛星天衛五，上面有高約 20 公里的懸崖。',
      },
    ],
    tex: 'uranus',
    texCredit: SSS,
  },
  {
    id: 'miranda',
    mass: 6.44e19,
    name: '天衛五',
    en: 'Miranda',
    kind: '衛星',
    color: '#b9b7b3',
    radiusKm: 235.8,
    parent: 'uranus',
    moon: { km: 129_846, days: 1.4135 },
    facts: [
      ['直徑', '472 公里'],
      ['離天王星', '13 萬公里'],
      ['繞天王星一圈', '1.4 天'],
    ],
    text: ['天衛五表面有很深的峽谷和形狀奇特的地形。'],
    tex: 'miranda',
    texCredit: 'NASA/JPL',
    texNote: '航海家 2 號只拍到南半球，沒有拍到的區域用灰色補上。',
    photo: 'miranda',
    photoCredit: 'NASA',
    photoCaption: '1986 年航海家 2 號拍的天衛五。',
  },
  {
    id: 'ariel',
    mass: 1.25e21,
    name: '天衛一',
    en: 'Ariel',
    kind: '衛星',
    color: '#c7c5c1',
    radiusKm: 578.9,
    parent: 'uranus',
    moon: { km: 190_929, days: 2.5204 },
    facts: [
      ['直徑', '1,158 公里'],
      ['離天王星', '19.1 萬公里'],
      ['繞天王星一圈', '2.5 天'],
    ],
    text: ['天衛一是天王星大衛星裡表面最亮的一顆。'],
    tex: 'ariel',
    texCredit: 'NASA/JPL',
    texNote: '航海家 2 號只拍到南半球，沒有拍到的區域用灰色補上。',
    photo: 'ariel',
    photoCredit: 'NASA/JPL',
    photoCaption: '1986 年航海家 2 號拍的天衛一。',
  },
  {
    id: 'umbriel',
    mass: 1.28e21,
    name: '天衛二',
    en: 'Umbriel',
    kind: '衛星',
    color: '#7d7b78',
    radiusKm: 584.7,
    parent: 'uranus',
    moon: { km: 265_986, days: 4.1442 },
    facts: [
      ['直徑', '1,169 公里'],
      ['離天王星', '26.6 萬公里'],
      ['繞天王星一圈', '4.1 天'],
    ],
    text: ['天衛二是天王星大衛星裡表面最暗的一顆。'],
    tex: 'umbriel',
    texCredit: 'NASA/JPL',
    texNote: '航海家 2 號只拍到南半球，沒有拍到的區域用灰色補上。',
    photo: 'umbriel',
    photoCredit: 'NASA',
    photoCaption: '航海家 2 號拍的天衛二，上方的亮環是汪達撞擊坑。',
  },
  {
    id: 'titania',
    mass: 3.4e21,
    name: '天衛三',
    en: 'Titania',
    kind: '衛星',
    color: '#b3aea8',
    radiusKm: 788.9,
    parent: 'uranus',
    moon: { km: 436_298, days: 8.7059 },
    facts: [
      ['直徑', '1,578 公里'],
      ['離天王星', '43.6 萬公里'],
      ['繞天王星一圈', '8.7 天'],
    ],
    text: ['天衛三是天王星最大的衛星。'],
    tex: 'titania',
    texCredit: 'NASA/JPL',
    texNote: '航海家 2 號只拍到南半球，沒有拍到的區域用灰色補上。',
    photo: 'titania',
    photoCredit: 'NASA/JPL',
    photoCaption: '1986 年航海家 2 號拍的天衛三。',
  },
  {
    id: 'oberon',
    mass: 3.08e21,
    name: '天衛四',
    en: 'Oberon',
    kind: '衛星',
    color: '#a59e96',
    radiusKm: 761.4,
    parent: 'uranus',
    moon: { km: 583_511, days: 13.4632 },
    facts: [
      ['直徑', '1,523 公里'],
      ['離天王星', '58.4 萬公里'],
      ['繞天王星一圈', '13.5 天'],
    ],
    text: ['天衛四是天王星最外側的大衛星，表面有很多撞擊坑。'],
    tex: 'oberon',
    texCredit: 'NASA/JPL',
    texNote: '航海家 2 號只拍到南半球，沒有拍到的區域用灰色補上。',
    photo: 'oberon',
    photoCredit: 'NASA',
    photoCaption: '1986 年航海家 2 號拍的天衛四。',
  },
  {
    id: 'neptune',
    mass: 1.02e26,
    name: '海王星',
    en: 'Neptune',
    kind: '冰巨行星',
    color: '#5f86e8',
    radiusKm: 24622,
    tilt: 28.32,
    rotH: 16.11,
    orbit: planet('海王星'),
    facts: [
      ['直徑', '49,528 公里'],
      ['平均離太陽', '45 億公里'],
      ['一年', '165 年'],
      ['一天', '16 小時 6 分'],
      ['衛星', '16 顆'],
    ],
    text: [
      '海王星是先用數學算出位置，1846 年才用望遠鏡找到的行星。',
      '海王星的風速可以超過每小時 2,000 公里，是太陽系最強的風。',
      '航海家 2 號在 1989 年飛過海王星，是唯一造訪過它的探測器。',
    ],
    photo: 'neptune',
    photoCredit: 'NASA/JPL',
    more: [
      {
        file: 'neptune-2',
        credit: 'NASA/JPL',
        caption: '1989 年航海家 2 號拍到的大暗斑，大小和地球差不多。',
      },
      {
        file: 'neptune-3',
        credit: 'NASA/ESA/CSA/STScI',
        caption: '2022 年韋伯望遠鏡拍到海王星的環。',
      },
    ],
    tex: 'neptune',
    texCredit: SSS,
  },
  {
    id: 'triton',
    mass: 2.14e22,
    name: '海衛一',
    en: 'Triton',
    kind: '衛星',
    color: '#c9c2b8',
    radiusKm: 1353,
    rotH: 141.04,
    parent: 'neptune',
    moon: { km: 354_800, days: -5.877 },
    facts: [
      ['直徑', '2,707 公里'],
      ['離海王星', '35.5 萬公里'],
      ['繞海王星一圈', '5.9 天'],
    ],
    text: [
      '海衛一繞行的方向和海王星自轉相反。它可能是被海王星抓住的古柏帶天體。',
      '航海家 2 號在這裡拍到噴出氮氣的間歇泉。',
    ],
    photo: 'triton',
    photoCredit: 'NASA/JPL/USGS',
    more: [
      {
        file: 'triton-2',
        credit: 'NASA/JPL',
        caption: '1989 年航海家 2 號離開時回頭拍下海王星和海衛一。',
      },
      {
        file: 'triton-3',
        credit: 'NASA',
        caption: '航海家 2 號最後一眼看到的海衛一，只剩一道細細的弧線。',
      },
    ],
    tex: 'triton',
    texCredit: 'NASA/JPL/USGS',
    texNote: '沒有拍到的區域用平均顏色補上。',
  },
  {
    id: 'pluto',
    mass: 1.3e22,
    name: '冥王星',
    en: 'Pluto',
    kind: '矮行星',
    color: '#d8c3a5',
    radiusKm: 1188,
    tilt: 122.5,
    rotH: 153.29,
    orbit: small(
      '冥王星',
      1188,
      [39.588629, 0.251838, 17.14771, 238.77189, 224.00139, 110.29238],
      144.523543,
      '#d8c3a5',
    ),
    facts: [
      ['直徑', '2,377 公里'],
      ['平均離太陽', '59 億公里'],
      ['一年', '248 年'],
      ['一天', '6.4 天'],
      ['衛星', '5 顆'],
    ],
    text: [
      '冥王星在 1930 年被發現，2006 年改列為矮行星。',
      '2015 年新視野號飛過冥王星，拍到一片心形的冰原。',
      '它最大的衛星冥衛一，直徑約是冥王星的一半。',
    ],
    photo: 'pluto',
    photoCredit: 'NASA/JHUAPL/SwRI',
    more: [
      { file: 'pluto-2', credit: 'NASA/JHUAPL/SwRI', caption: '冰山旁邊是一大片平坦的冰原。' },
      {
        file: 'pluto-3',
        credit: 'NASA/JHUAPL/SwRI',
        caption: '新視野號飛過後回頭看，冥王星的大氣層透出藍光。',
      },
      {
        file: 'pluto-4',
        credit: 'NASA/JHUAPL/SwRI',
        caption: '冥王星最大的衛星凱倫，直徑約是冥王星的一半。',
      },
    ],
    tex: 'pluto',
    texCredit: 'NASA/JHUAPL/SwRI',
    texNote: '沒有拍到的區域用平均顏色補上。',
  },
  {
    id: 'charon',
    mass: 1.59e21,
    name: '冥衛一',
    en: 'Charon',
    kind: '衛星',
    color: '#a9a49d',
    radiusKm: 606,
    rotH: 153.29,
    parent: 'pluto',
    moon: { km: 19_591, days: 6.387 },
    facts: [
      ['直徑', '1,212 公里'],
      ['離冥王星', '1.96 萬公里'],
      ['繞冥王星一圈', '6.4 天'],
    ],
    text: [
      '冥衛一在 1978 年被發現，是冥王星最大的衛星。',
      '冥衛一和冥王星總是用同一面對著彼此。',
      '冥王星還有 4 顆很小的衛星，直徑大約 10 到 40 公里。',
    ],
    photo: 'charon',
    photoCredit: 'NASA/JHUAPL/SwRI',
    photoCaption: '2015 年新視野號拍的冥衛一，北極有一塊紅褐色的區域。',
    tex: 'charon',
    texCredit: 'NASA/JHUAPL/SwRI',
    texNote: '沒有拍到的區域用平均顏色補上。',
  },
  {
    id: 'styx',
    massNote: '還沒有量到',
    name: '冥衛五',
    en: 'Styx',
    kind: '衛星',
    color: '#a8a8a8',
    radiusKm: 5.2,
    parent: 'pluto',
    moon: { km: 43_200, days: 20.16 },
    facts: [
      ['直徑', '約 10 公里'],
      ['離冥王星', '4.3 萬公里'],
      ['繞冥王星一圈', '20.2 天'],
    ],
    text: ['冥衛五在 2012 年被發現，是冥王星最小的衛星。'],
    photo: 'styx',
    photoCredit: 'NASA/JHUAPL/SwRI',
    photoCaption: '新視野號拍的冥衛五，只有幾個像素。',
  },
  {
    id: 'nix',
    mass: 2.25e16,
    name: '冥衛二',
    en: 'Nix',
    kind: '衛星',
    color: '#bdbdbd',
    radiusKm: 18,
    parent: 'pluto',
    moon: { km: 49_300, days: 24.85 },
    facts: [
      ['直徑', '約 36 公里'],
      ['離冥王星', '4.9 萬公里'],
      ['繞冥王星一圈', '24.9 天'],
    ],
    text: ['冥衛二在 2005 年被發現，形狀不規則。'],
    photo: 'nix',
    photoCredit: 'NASA',
    photoCaption: '新視野號拍的冥衛二。',
  },
  {
    id: 'kerberos',
    massNote: '還沒有量到',
    name: '冥衛四',
    en: 'Kerberos',
    kind: '衛星',
    color: '#9e9e9e',
    radiusKm: 6,
    parent: 'pluto',
    moon: { km: 58_300, days: 32.17 },
    facts: [
      ['直徑', '約 12 公里'],
      ['離冥王星', '5.8 萬公里'],
      ['繞冥王星一圈', '32.2 天'],
    ],
    text: ['冥衛四在 2011 年被發現，看起來像兩顆小球黏在一起。'],
    photo: 'kerberos',
    photoCredit: 'NASA/JHUAPL/SwRI',
    photoCaption: '新視野號疊合四張影像拍到的冥衛四。',
  },
  {
    id: 'hydra',
    mass: 3e16,
    name: '冥衛三',
    en: 'Hydra',
    kind: '衛星',
    color: '#c4c4c4',
    radiusKm: 18.5,
    parent: 'pluto',
    moon: { km: 65_200, days: 38.2 },
    facts: [
      ['直徑', '約 37 公里'],
      ['離冥王星', '6.5 萬公里'],
      ['繞冥王星一圈', '38.2 天'],
    ],
    text: ['冥衛三在 2005 年被發現，是冥王星最外側的衛星。'],
    photo: 'hydra',
    photoCredit: 'NASA/JHUAPL/SWRI',
    photoCaption: '新視野號在 23 萬公里外拍的冥衛三。',
  },
  {
    id: 'haumea',
    mass: 3.95e21,
    name: '妊神星',
    en: 'Haumea',
    kind: '矮行星',
    color: '#d6d2cc',
    radiusKm: 800,
    rotH: 3.915,
    shape: [1.45, 0.65, 1.05],
    orbit: small(
      '妊神星',
      800,
      [43.06029, 0.194443, 28.20847, 192.00769, 2.4766, 121.78606],
      127.40277,
      '#d6d2cc',
    ),
    facts: [
      ['長軸', '約 2,300 公里'],
      ['平均離太陽', '64 億公里'],
      ['一年', '283 年'],
      ['一天', '3.9 小時'],
      ['衛星', '2 顆'],
    ],
    text: [
      '妊神星自轉一圈不到 4 小時。轉得太快，被拉成像橄欖球的形狀。',
      '2017 年，科學家發現它有一圈環。',
    ],
    photo: 'haumea',
    photoCredit: 'NASA/ESA/Hubble，Renerpho 處理',
    photoCaption: '照片是哈伯望遠鏡拍的妊神星，旁邊兩個小點是它的衛星。',
    tex: 'haumea',
    texCredit: SSS,
    texNote: '還沒有探測器去過。球上的表面是想像的。',
  },
  {
    id: 'namaka',
    mass: 1.18e18,
    name: '妊衛二',
    en: 'Namaka',
    kind: '衛星',
    color: '#b8b2aa',
    radiusKm: 85,
    parent: 'haumea',
    moon: { km: 25_657, days: 18.28 },
    facts: [
      ['直徑', '約 170 公里'],
      ['離妊神星', '2.6 萬公里'],
      ['繞妊神星一圈', '18.3 天'],
    ],
    text: ['妊衛二是妊神星比較小、比較近的衛星。'],
    photo: 'namaka',
    photoCredit: 'Renerpho, from Hubble WFC3 exposures (HST Proposal 13873, D. Ragozzine)',
    photoCaption: '哈伯拍的妊神星，旁邊兩個光點是它的衛星。',
  },
  {
    id: 'hiiaka',
    mass: 1.6e19,
    name: '妊衛一',
    en: 'Hiʻiaka',
    kind: '衛星',
    color: '#c8c2ba',
    radiusKm: 160,
    parent: 'haumea',
    moon: { km: 49_880, days: 49.12 },
    facts: [
      ['直徑', '約 320 公里'],
      ['離妊神星', '5 萬公里'],
      ['繞妊神星一圈', '49.1 天'],
    ],
    text: ['妊衛一是妊神星比較大的衛星，表面可能有水冰。'],
    photo: 'namaka',
    photoCredit: 'Renerpho, from Hubble WFC3 exposures (HST Proposal 13873, D. Ragozzine)',
    photoCaption: '哈伯拍的妊神星，旁邊兩個光點是它的衛星。',
  },
  {
    id: 'makemake',
    mass: 2.69e21,
    name: '鳥神星',
    en: 'Makemake',
    kind: '矮行星',
    color: '#c99a7a',
    radiusKm: 715,
    rotH: 22.83,
    orbit: small(
      '鳥神星',
      715,
      [45.570933, 0.158889, 29.02786, 155.39033, 16.38711, 79.29483],
      117.020626,
      '#c99a7a',
    ),
    facts: [
      ['直徑', '約 1,430 公里'],
      ['平均離太陽', '68 億公里'],
      ['一年', '308 年'],
      ['一天', '22.8 小時'],
      ['衛星', '1 顆'],
    ],
    text: ['鳥神星在 2005 年被發現，是古柏帶裡第二亮的天體。', '表面有凍結的甲烷，顏色偏紅。'],
    photo: 'makemake',
    photoCredit: 'NASA/ESA/A. Parker/M. Buie/SwRI，CC BY 4.0',
    photoCaption: '照片是哈伯望遠鏡在 2015 年拍的鳥神星，左上方的小點是它的衛星。',
    tex: 'makemake',
    texCredit: SSS,
    texNote: '還沒有探測器去過。球上的表面是想像的。',
  },
  {
    id: 'eris',
    mass: 1.64e22,
    name: '鬩神星',
    en: 'Eris',
    kind: '矮行星',
    color: '#e4e4e4',
    radiusKm: 1163,
    rotH: 378,
    orbit: small(
      '鬩神星',
      1163,
      [67.933947, 0.438239, 43.92583, 21.57806, 186.79969, 36.00477],
      64.29305,
      '#e4e4e4',
    ),
    facts: [
      ['直徑', '2,326 公里'],
      ['平均離太陽', '102 億公里'],
      ['一年', '560 年'],
      ['衛星', '1 顆'],
    ],
    text: [
      '鬩神星在 2005 年被發現。它和冥王星差不多大，促成 2006 年矮行星的分類。',
      '目前還沒有探測器去過，表面的樣子還不清楚。',
    ],
    photo: 'eris',
    photoCredit: 'NASA/ESA/M. Brown',
    photoCaption: '照片是哈伯望遠鏡在 2006 年拍的鬩神星，左下的小點是它的衛星。',
    tex: 'eris',
    texCredit: SSS,
    texNote: '還沒有探測器去過。球上的表面是想像的。',
  },
  {
    id: 'dysnomia',
    mass: 8.2e19,
    name: '鬩衛一',
    en: 'Dysnomia',
    kind: '衛星',
    color: '#8e8a85',
    radiusKm: 307.5,
    parent: 'eris',
    moon: { km: 37_273, days: 15.79 },
    facts: [
      ['直徑', '約 600 到 700 公里'],
      ['離鬩神星', '3.7 萬公里'],
      ['繞鬩神星一圈', '15.8 天'],
    ],
    text: ['鬩衛一在 2005 年被發現。', '天文學家用它的軌道算出鬩神星的質量。'],
    photo: 'dysnomia',
    photoCredit: 'NASA, ESA, and M. Brown (California Institute of Technology)',
    photoCaption: '哈伯拍的鬩神星，旁邊的小光點是鬩衛一。',
  },
  {
    id: 'kuiper',
    name: '古柏帶',
    en: 'Kuiper belt',
    kind: '區域',
    color: '#7f8fa6',
    radiusKm: 0,
    facts: [
      ['位置', '海王星外面'],
      ['平均離太陽', '45 到 75 億公里'],
    ],
    text: [
      '古柏帶裡有很多冰質小天體，冥王星就是其中之一。',
      '很多短週期彗星來自這裡。',
      '2019 年新視野號飛過天涯海角，這是人類近距離拍過最遠的天體。',
    ],
    photo: 'arrokoth',
    photoCredit: 'NASA/JHUAPL/SwRI/Roman Tkachenko',
    photoCaption: '照片就是天涯海角。它長約 36 公里，像兩顆黏在一起的雪球。',
    more: [
      {
        file: 'kuiper-2',
        credit: 'NASA/JHUAPL/SwRI',
        caption: '古柏帶裡的冥王星和它的衛星凱倫。兩張照片合在一起，距離拉近了。',
      },
    ],
  },
  {
    id: 'vesta',
    mass: 2.59e20,
    name: '灶神星',
    en: 'Vesta',
    kind: '小行星',
    color: '#b0a898',
    radiusKm: 263,
    rotH: 5.342,
    orbit: small(
      '灶神星',
      263,
      [2.361366, 0.090204, 7.14393, 233.74901, 255.16994, 103.70129],
      9920.860649,
      '#b0a898',
    ),
    facts: [
      ['直徑', '約 525 公里'],
      ['平均離太陽', '3.53 億公里'],
      ['一年', '3.6 年'],
      ['一天', '5 小時 20 分'],
    ],
    text: [
      '灶神星是小行星帶裡第二大的天體。',
      '黎明號在 2011 到 2012 年繞著它觀測，之後才飛去穀神星。',
      '它是從地球看最亮的小行星，條件好的時候肉眼勉強看得到。',
    ],
    model: 'body-vesta',
    texCredit: 'NASA Visualization Technology Applications and Development (VTAD)',
    photo: 'vesta',
    photoCredit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',
    photoCaption: '黎明號在 2011 年拍下的灶神星。',
  },
  {
    id: 'bennu',
    mass: 7.33e10,
    name: '貝努',
    en: 'Bennu',
    kind: '小行星',
    color: '#6f6a64',
    radiusKm: 0.245,
    rotH: 4.296,
    orbit: small(
      '貝努',
      0.245,
      [1.126391, 0.203745, 6.03494, 97.7144, 68.28393, 2.06087],
      30113.450821,
      '#6f6a64',
    ),
    facts: [
      ['直徑', '約 490 公尺'],
      ['一年', '1.2 年'],
      ['一天', '4.3 小時'],
    ],
    text: [
      '奧西里斯-REx 在 2020 年從貝努採了樣本，2023 年送回地球。',
      '它是撞擊地球機率最高的小行星之一。最有可能的是 2182 年，機率大約 2,700 分之 1。',
    ],
    model: 'body-bennu',
    texCredit: 'NASA Visualization Technology Applications and Development (VTAD)',
    photo: 'bennu',
    photoCredit: 'NASA/Goddard/University of Arizona',
    photoCaption: 'OSIRIS-REx 拼接的貝努。',
  },
  {
    id: 'apophis',
    massNote: '還沒有量到',
    name: '阿波菲斯',
    en: 'Apophis',
    kind: '小行星',
    color: '#8a837a',
    radiusKm: 0.17,
    rotH: 30.56,
    orbit: small(
      '阿波菲斯',
      0.17,
      [0.922359, 0.191149, 3.341, 202.8263, 330.57322, 203.89365],
      40639.10716,
      '#8a837a',
    ),
    facts: [
      ['直徑', '約 340 公尺'],
      ['一年', '0.89 年'],
      ['最接近地球', '2029 年 4 月 13 日'],
    ],
    jump: { at: '2029-04-13T21:46:00Z', label: '跳到最接近地球的那天' },
    text: [
      '2029 年 4 月 13 日，阿波菲斯會從離地面約 3.2 萬公里的地方飛過，比地球同步衛星還近。',
      '天文學家已經排除它在未來 100 年撞上地球的可能。',
    ],
    photo: 'apophis',
    photoCredit: 'NASA/JPL-Caltech and NSF/AUI/GBO',
    photoCaption: '2021 年用雷達拍到的阿波菲斯。',
  },
  {
    id: 'c67p',
    mass: 1e13,
    name: '67P 彗星',
    en: 'Comet 67P/Churyumov–Gerasimenko',
    kind: '彗星',
    color: '#bfe3ff',
    radiusKm: 2,
    rotH: 12.76,
    orbit: small(
      '67P 彗星',
      2,
      [3.462249, 0.640908, 7.04029, 270.48778, 62.93382, 50.13557],
      5588.004646,
      '#bfe3ff',
    ),
    facts: [
      ['彗核', '約 4 公里'],
      ['繞太陽一圈', '6.4 年'],
    ],
    jump: { at: '2015-08-13T00:00:00Z', label: '跳到羅塞塔號在旁邊的時候' },
    text: [
      '羅塞塔號在 2014 到 2016 年繞著 67P 彗星飛。',
      '它帶的菲萊登陸器是第一個降落在彗星上的探測器。',
      '它的形狀像一隻橡皮鴨。',
    ],
    model: 'body-67p',
    texCredit: 'ESA/Rosetta/NAVCAM, CC BY-SA 3.0 IGO',
    photo: 'c67p',
    photoCredit: 'ESA/Rosetta/NAVCAM, CC BY-SA IGO 3.0',
    photoCaption: '羅塞塔號在 28.6 公里外拍的 67P 彗星。',
  },
  {
    id: 'oumuamua',
    massNote: '還沒有量到',
    name: '奧陌陌',
    en: "'Oumuamua",
    kind: '星際天體',
    color: '#b9886a',
    radiusKm: 0.1,
    shape: [3, 0.6, 0.6],
    orbit: {
      name: '奧陌陌',
      color: '#b9886a',
      radiusKm: 0.1,
      el: [0.255912, 1.201134, 122.74171, 0, 266.4074, 24.59691],
      rate: [0, 0, 0, 0, 0, 0],
      tp: 2458006.007321,
    },
    facts: [
      ['長度', '約 100 到 400 公尺'],
      ['發現', '2017 年 10 月'],
      ['離太陽最近', '2017 年 9 月 9 日'],
    ],
    text: [
      '奧陌陌是第一個被發現從太陽系外飛來的天體。',
      '它的軌道不是封閉的橢圓，飛過太陽後就離開了，不會再回來。',
      '它的形狀很細長。離開時速度有一點點加快，原因還在爭論。',
    ],
    jump: { at: '2017-10-19T00:00:00Z', label: '跳到被發現的那天' },
    photo: 'oumuamua',
    photoCredit: 'ESO/K. Meech et al.',
    photoCaption: '圓圈裡的光點就是奧陌陌，其他線條是被拉長的背景星。',
  },
  {
    id: 'atlas3i',
    massNote: '還沒有量到',
    name: '3I/ATLAS',
    en: '3I/ATLAS',
    kind: '彗星',
    color: '#9fd8ff',
    radiusKm: 1,
    orbit: {
      name: '3I/ATLAS',
      color: '#9fd8ff',
      radiusKm: 1,
      el: [1.351999, 6.123467, 175.24031, 0, 91.82208, 323.02518],
      rate: [0, 0, 0, 0, 0, 0],
      tp: 2460977.941796,
    },
    facts: [
      ['彗核', '不到 5.6 公里'],
      ['發現', '2025 年 7 月'],
      ['離太陽最近', '2025 年 10 月 29 日'],
    ],
    text: [
      '3I/ATLAS 是第三個被發現的星際天體，也是一顆彗星。',
      '它的速度比奧陌陌快很多，太陽的重力幾乎拉不彎它的路線。',
    ],
    jump: { at: '2025-10-29T00:00:00Z', label: '跳到離太陽最近的那天' },
    photo: 'atlas3i',
    photoCredit: 'NASA, ESA, D. Jewitt (UCLA); Image Processing: J. DePasquale (STScI)',
    photoCaption: '2025 年 7 月哈伯拍的 3I/ATLAS，周圍是塵埃。',
    more: [
      {
        file: 'atlas3i-2',
        credit:
          'NASA, ESA, STScI, D. Jewitt (UCLA), M.-T. Hui (Shanghai Astronomical Observatory). Image Processing: J. DePasquale (STScI)',
        caption: '2025 年 11 月過近日點後，哈伯再拍一次。',
      },
    ],
  },
  {
    id: 'halley',
    mass: 2.2e14,
    name: '哈雷彗星',
    en: "Halley's Comet",
    kind: '彗星',
    color: '#bfe3ff',
    radiusKm: 6,
    rotH: 52.8,
    model: 'comet-halley',
    texCredit: 'Void，CC BY 4.0',
    orbit: small(
      '哈雷彗星',
      6,
      [17.928635, 0.967936, 162.19053, 237.23069, 171.34038, 59.09895],
      474.213003,
      '#bfe3ff',
    ),
    facts: [
      ['彗核', '約 15 × 8 公里'],
      ['繞太陽一圈', '約 76 年'],
      ['上次回來', '1986 年 2 月'],
      ['下次回來', '2061 年 7 月'],
    ],
    jump: { at: '2061-07-28T00:00:00Z', label: '跳到下次回來' },
    text: [
      '哈雷彗星是第一顆被預測會回來的彗星。哈雷算出它會在 1758 年回來，後來真的出現了。',
      '彗星靠近太陽時，冰會變成氣體，拖出長長的彗尾。',
    ],
    photo: 'halley',
    photoCredit: 'NASA/W. Liller',
    more: [
      {
        file: 'halley-2',
        credit: 'Edward Emerson Barnard/Yerkes Observatory',
        caption: '1910 年哈雷彗星回來時，天文台拍下的照片。',
      },
      {
        file: 'halley-3',
        credit: 'NASA/Kuiper Airborne Observatory',
        caption: '1986 年哈雷彗星和銀河，在紐西蘭上空拍到。',
      },
    ],
  },
  {
    id: 'voyager1',
    name: '航海家 1 號',
    en: 'Voyager 1',
    kind: '探測器',
    color: '#ffe08a',
    radiusKm: 0.002,
    path: VOYAGER_1,
    facts: [
      ['發射', '1977 年 9 月 5 日'],
      ['經過木星', '1979 年 3 月'],
      ['經過土星', '1980 年 11 月'],
      ['進入星際空間', '2012 年 8 月'],
    ],
    text: [
      '航海家 1 號是離地球最遠的人造物體。',
      '它拍過木星和土星，之後一路往太陽系外飛。2012 年離開太陽風吹得到的範圍，進入星際空間。',
      '1990 年它回頭拍下地球，地球在照片裡只是一個小亮點，就是有名的「暗淡藍點」。',
    ],
    photo: 'voyager',
    photoCredit: 'NASA/JPL',
    more: [
      {
        file: 'voyager-2',
        credit: 'NASA/JPL',
        caption: '兩艘航海家號都帶著一張金唱片，裡面錄了地球的聲音、音樂和照片。',
      },
      {
        file: 'voyager-3',
        credit: 'NASA',
        caption: '1977 年 9 月 5 日，泰坦 3E 火箭載著航海家 1 號升空。',
      },
    ],
  },
  {
    id: 'voyager2',
    name: '航海家 2 號',
    en: 'Voyager 2',
    kind: '探測器',
    color: '#9fd8ff',
    radiusKm: 0.002,
    path: VOYAGER_2,
    facts: [
      ['發射', '1977 年 8 月 20 日'],
      ['經過天王星', '1986 年 1 月'],
      ['經過海王星', '1989 年 8 月'],
      ['進入星際空間', '2018 年 11 月'],
    ],
    text: [
      '航海家 2 號比 1 號早半個月出發，飛得比較慢。',
      '它依序經過木星、土星、天王星和海王星。到現在為止，天王星和海王星只有它近距離看過。',
    ],
    photo: 'voyager',
    photoCredit: 'NASA/JPL',
    more: [
      {
        file: 'voyager-2',
        credit: 'NASA/JPL',
        caption: '航海家號帶著的金唱片封面。上面刻著播放方法和太陽系的位置。',
      },
    ],
  },
]

export const BODY = new Map(BODIES.map((b) => [b.id, b]))

export function thumbURL(b: Body): string | undefined {
  return asset(`thumb-${b.id}`)
}

export function photoURL(b: Body): string | undefined {
  return b.photo ? asset(`photo-${b.photo}`) : undefined
}

type GalleryPhoto = { url: string; credit: string; caption?: string; link?: string }

export function gallery(b: Body): GalleryPhoto[] {
  const out: GalleryPhoto[] = []
  const main = photoURL(b)
  if (main)
    out.push({
      url: main,
      credit: b.photoCredit ?? '',
      caption: b.photoCaption,
      link: b.photo ? photoLink('solar', b.photo) : undefined,
    })
  for (const p of b.more ?? []) {
    const url = asset(`photo-${p.file}`)
    if (url)
      out.push({ url, credit: p.credit, caption: p.caption, link: photoLink('solar', p.file) })
  }
  return out
}

export function thumbStyle(b: Body): Record<string, string> {
  const own = thumbURL(b)
  if (own) return { backgroundImage: `url(${own})`, backgroundSize: 'cover' }
  const url = photoURL(b) ?? texURL(b)
  if (url) return { backgroundImage: `url(${url})`, backgroundSize: photoURL(b) ? '118%' : 'cover' }
  if (b.kind !== '區域')
    return { background: `radial-gradient(circle at 35% 30%, ${b.color}, #1a1a1a 85%)` }
  return {
    background: `radial-gradient(circle at 30% 30%, ${b.color} 0 1px, transparent 1.5px) 0 0 / 0.4rem 0.4rem, rgba(255, 255, 255, 0.06)`,
  }
}

export function texURL(b: Body): string | undefined {
  return b.tex && b.tex !== 'earth' ? asset(`tex-${b.tex}`) : undefined
}

export const RING_URL = asset('tex-saturn-ring')

export const KM_PER_AU = 149_597_870.7

// helio 回傳天體在黃道座標的位置，單位是天文單位。衛星用母星的位置
export function helio(b: Body, t: number): [number, number, number] | null {
  if (b.id === 'sun') return [0, 0, 0]
  if (b.orbit) return planetXYZ(b.orbit, t)
  if (b.path) return along(b.path, t)
  if (b.parent) return helio(BODY.get(b.parent)!, t)
  return null
}

function along(path: number[], t: number): [number, number, number] {
  const d = (t - Date.UTC(2000, 0, 1, 12)) / 86400_000
  const n = path.length / 4
  if (d <= path[0]!) return planetXYZ(BODY.get('earth')!.orbit!, t)
  let i = 0
  while (i < n - 2 && path[(i + 1) * 4]! < d) i++
  const a = i * 4
  const b = a + 4
  const k = Math.min(1, (d - path[a]!) / (path[b]! - path[a]!))
  return [1, 2, 3].map((j) => path[a + j]! + (path[b + j]! - path[a + j]!) * k) as [
    number,
    number,
    number,
  ]
}

// fromEarth 回傳離地球的距離，單位是公里
export function fromEarth(b: Body, t: number): number | null {
  if (b.id === 'earth' || b.parent === 'earth') return b.parent ? b.moon!.km : null
  const p = helio(b, t)
  if (!p) return null
  const e = planetXYZ(BODY.get('earth')!.orbit!, t)
  return Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) * KM_PER_AU
}

export function kmLabel(km: number): string {
  if (km >= 1e8) return t('{n}公里', { n: bigNum(km, km >= 1e9 ? 1 : 2) })
  if (km >= 1e4) return t('{n}公里', { n: bigNum(km, 0) })
  return t('{n} 公里', { n: num(km) })
}

const EARTH_KG = 5.97e24
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'

export function sciKg(kg: number): string {
  const e = Math.floor(Math.log10(kg))
  const m = kg / 10 ** e
  const exp = String(e)
    .split('')
    .map((d) => SUP[Number(d)])
    .join('')
  return t('{m} × 10{exp} 公斤', { m: m.toFixed(2), exp })
}

export function vsEarth(kg: number): string | null {
  const r = kg / EARTH_KG
  if (r >= 1e4) return t('地球的 {n}倍', { n: bigNum(r, 0) })
  if (r >= 10) return t('地球的 {n} 倍', { n: num(r) })
  if (r >= 0.995) return t('地球的 {n} 倍', { n: r.toFixed(1) })
  if (r >= 0.001) return t('地球的 {n} 倍', { n: r.toPrecision(2) })
  return null
}
