// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { t } from '../i18n'
import { bigNum } from '../i18n/units'
import { ARMS, ARM_PERIOD, R0_LY, SUN_PERIOD, armRadius } from './milkyWay'
import { photoLink } from './photoLinks'

export type GalaxyGroup = 'main' | 'nebula' | 'star' | 'arm'
export type Frame = 'center' | 'local' | 'halo' | 'arm'

export interface GalaxyObject {
  id: string
  name: string
  en: string
  kind: string
  group: GalaxyGroup
  frame: Frame
  ra?: number
  dec?: number
  dist?: number
  color: string
  facts: [string, string][]
  text: string[]
  view: number
  since?: number
  minor?: boolean
  // blink 是畫面上閃一次的秒數
  blink?: number
  photo?: { file: string; credit: string; caption: string }
}

const hms = (h: number, m: number, s: number) => (h + m / 60 + s / 3600) * 15
const dms = (d: number, m: number, s: number) =>
  Math.sign(d || -1) * (Math.abs(d) + m / 60 + s / 3600)

const BODIES: GalaxyObject[] = [
  {
    id: 'sgra',
    name: '人馬座 A*',
    en: 'Sagittarius A*',
    kind: '超大質量黑洞',
    group: 'main',
    frame: 'center',
    color: '#ffb35c',
    view: 9,
    facts: [
      ['離太陽', '26,996 光年'],
      ['質量', '太陽的 430 萬倍'],
      ['發現', '1974 年'],
    ],
    text: [
      '人馬座 A* 在銀河系的正中心。',
      '2022 年事件視界望遠鏡公布了它的第一張照片。',
      '它大約每天會有一次 X 射線閃焰。最亮的一次比平常亮約 400 倍。',
    ],
    photo: {
      file: 'sgra',
      credit: 'EHT Collaboration',
      caption: '事件視界望遠鏡拍的人馬座 A*。中間暗的地方是黑洞的影子。',
    },
  },
  {
    id: 'sun',
    name: '太陽',
    en: 'Sun',
    kind: '恆星',
    group: 'main',
    frame: 'local',
    color: '#ffd27a',
    view: 7,
    get facts(): [string, string][] {
      return [
        ['離銀河中心', t('{n} 光年', { n: bigNum(R0_LY) })],
        ['繞銀河中心的速度', '每秒約 247 公里'],
        ['繞一圈要', t('約 {n} 年', { n: bigNum(SUN_PERIOD) })],
        ['出生以來繞了', t('約 {n} 圈', { n: Math.round(4.6e9 / SUN_PERIOD) })],
      ]
    },
    text: ['太陽在獵戶支臂的內側。', '旋臂轉得跟太陽差不多快，所以太陽會在旋臂附近待很久。'],
  },
  {
    id: 'lmc',
    name: '大麥哲倫雲',
    en: 'Large Magellanic Cloud',
    kind: '衛星星系',
    group: 'main',
    frame: 'halo',
    ra: hms(5, 23, 34.5),
    dec: dms(-69, 45, 22),
    dist: 163_000,
    color: '#cfd8ff',
    view: 45,
    facts: [
      ['離太陽', '16.3 萬光年'],
      ['直徑', '約 3.2 萬光年'],
      ['恆星', '約 200 億顆'],
    ],
    text: ['大麥哲倫雲繞著銀河系轉。', '1987 年這裡有一顆超新星爆發，肉眼看得到。'],
    photo: {
      file: 'magellan',
      credit: 'ESO/B. Tafreshi (twanight.org)',
      caption: '從智利帕瑞納天文台看到的大、小麥哲倫雲。大麥哲倫雲在左邊。',
    },
  },
  {
    id: 'smc',
    name: '小麥哲倫雲',
    en: 'Small Magellanic Cloud',
    kind: '衛星星系',
    group: 'main',
    frame: 'halo',
    ra: hms(0, 52, 44.8),
    dec: dms(-72, 49, 43),
    dist: 203_700,
    color: '#cfd8ff',
    view: 45,
    facts: [
      ['離太陽', '20.4 萬光年'],
      ['直徑', '約 1.9 萬光年'],
      ['恆星', '數億顆'],
    ],
    text: ['小麥哲倫雲和大麥哲倫雲都在南半球的天空。', '臺灣的緯度太高，看不到它們。'],
    photo: {
      file: 'magellan',
      credit: 'ESO/B. Tafreshi (twanight.org)',
      caption: '從智利帕瑞納天文台看到的大、小麥哲倫雲。小麥哲倫雲在右邊。',
    },
  },
  {
    id: 'cygx1',
    name: '天鵝座 X-1',
    en: 'Cygnus X-1',
    kind: '恆星黑洞',
    group: 'main',
    frame: 'local',
    ra: hms(19, 58, 21.68),
    dec: dms(35, 12, 5.78),
    dist: 7_300,
    color: '#9fc4ff',
    view: 4,
    facts: [
      ['離太陽', '7,300 光年'],
      ['光譜型', 'O9.7 Iab'],
      ['視星等', '8.9'],
      ['Gaia DR3 視差', '0.444 毫角秒'],
      ['黑洞質量', '太陽的 21 倍'],
      ['發現', '1964 年'],
    ],
    text: ['天鵝座 X-1 是第一個被普遍接受的黑洞。', '它和一顆藍色超巨星互相繞轉，會發出 X 射線。'],
  },
  {
    id: 'orion',
    name: '獵戶座大星雲',
    en: 'Orion Nebula',
    kind: '星雲',
    group: 'nebula',
    frame: 'local',
    ra: hms(5, 35, 16.8),
    dec: dms(-5, 23, 15),
    dist: 1_267,
    color: '#ff8fb0',
    view: 3,
    facts: [
      ['離太陽', '1,267 光年'],
      ['直徑', '約 26 光年'],
      ['質量', '太陽的 2,000 倍'],
      ['肉眼', '看得到'],
    ],
    text: [
      '獵戶座大星雲是離地球最近的大型恆星誕生區。',
      '冬天在獵戶座腰帶下方，肉眼就看得到一小團霧。',
    ],
    photo: {
      file: 'orion',
      credit: 'ESO/G. Beccari',
      caption: 'VLT 巡天望遠鏡拍的獵戶座大星雲和星團。',
    },
  },
  {
    id: 'carina',
    name: '船底座星雲',
    en: 'Carina Nebula',
    kind: '星雲',
    group: 'nebula',
    frame: 'local',
    ra: hms(10, 45, 8.5),
    dec: dms(-59, 52, 4),
    dist: 8_500,
    color: '#ff8fb0',
    view: 4,
    facts: [
      ['離太陽', '約 8,500 光年'],
      ['直徑', '約 460 光年'],
      ['發現', '1752 年'],
    ],
    text: ['船底座星雲比獵戶座大星雲大很多。', '裡面的海山二是銀河系裡質量最大的恆星之一。'],
    photo: {
      file: 'carina',
      credit:
        'NASA, ESA, N. Smith (University of California, Berkeley), and The Hubble Heritage Team (STScI/AURA)',
      caption: '哈伯太空望遠鏡拍的船底座星雲。',
    },
  },
  {
    id: 'eagle',
    name: '老鷹星雲',
    en: 'Eagle Nebula',
    kind: '星雲',
    group: 'nebula',
    frame: 'local',
    ra: hms(18, 18, 45.1),
    dec: dms(-13, 49, 0),
    dist: 5_700,
    color: '#ff8fb0',
    view: 4,
    facts: [
      ['離太陽', '5,700 光年'],
      ['星團', '約 8,100 顆星'],
      ['年齡', '200 到 300 萬年'],
    ],
    text: ['老鷹星雲裡有著名的創生之柱。', '柱子裡的氣體和塵埃正在形成新的恆星。'],
    photo: {
      file: 'eagle',
      credit: 'NASA, ESA/Hubble and the Hubble Heritage Team',
      caption: '哈伯太空望遠鏡拍的創生之柱。',
    },
  },
  {
    id: 'crab',
    name: '蟹狀星雲',
    en: 'Crab Nebula',
    kind: '超新星殘骸',
    group: 'nebula',
    frame: 'local',
    ra: hms(5, 34, 31.8),
    dec: dms(22, 1, 3),
    dist: 6_500,
    color: '#ffc08a',
    view: 4,
    since: 2026 - 1054,
    facts: [
      ['離太陽', '約 6,500 光年'],
      ['直徑', '約 11 光年'],
      ['爆發', '1054 年'],
    ],
    text: ['蟹狀星雲是 1054 年超新星爆發留下的。', '宋朝的天文官記錄了這顆客星，白天也看得到。'],
    photo: {
      file: 'crab',
      credit:
        'NASA, ESA and Allison Loll/Jeff Hester (Arizona State University). Acknowledgement: Davide De Martin (ESA/Hubble)',
      caption: '哈伯太空望遠鏡拍的蟹狀星雲。',
    },
  },
  {
    id: 'pleiades',
    name: '昴宿星團',
    en: 'Pleiades',
    kind: '疏散星團',
    group: 'nebula',
    frame: 'local',
    ra: hms(3, 46, 38),
    dec: dms(24, 10, 41),
    dist: 444,
    color: '#a8c6ff',
    view: 3,
    since: 1.25e8,
    facts: [
      ['離太陽', '444 光年'],
      ['恆星', '超過 1,000 顆'],
      ['年齡', '約 1.25 億年'],
      ['肉眼', '看得到 6 到 7 顆'],
    ],
    text: ['昴宿星團在金牛座，日本叫它昴。', '它比恐龍滅絕早很多，但比太陽年輕很多。'],
  },
  {
    id: 'omegacen',
    name: '半人馬座 ω',
    en: 'Omega Centauri',
    kind: '球狀星團',
    group: 'nebula',
    frame: 'halo',
    ra: hms(13, 26, 45.89),
    dec: dms(-47, 28, 36.7),
    dist: 17_090,
    color: '#ffe2a8',
    view: 8,
    facts: [
      ['離太陽', '約 1.7 萬光年'],
      ['恆星', '約 1,000 萬顆'],
      ['直徑', '約 150 光年'],
      ['年齡', '約 115 億年'],
    ],
    text: ['半人馬座 ω 是銀河系最大的球狀星團。', '它可能是被銀河系吞掉的小星系留下的核心。'],
    photo: {
      file: 'omegacen',
      credit: 'ESO',
      caption: 'ESO 望遠鏡拍的半人馬座 ω。',
    },
  },
  {
    id: 'm13',
    name: '武仙座球狀星團',
    en: 'Messier 13',
    kind: '球狀星團',
    group: 'nebula',
    frame: 'halo',
    ra: hms(16, 41, 41.44),
    dec: dms(36, 27, 36.9),
    dist: 24_100,
    color: '#ffe2a8',
    view: 8,
    facts: [
      ['離太陽', '約 2.4 萬光年'],
      ['質量', '太陽的 60 萬倍'],
      ['年齡', '約 117 億年'],
    ],
    text: ['武仙座球狀星團在北半球夏天的夜空。', '1974 年阿雷西博電波望遠鏡朝這裡送出一段訊息。'],
  },
]

const NEB = '#ff8fb0'
const PN = '#8fe0d0'
const SNR = '#ffc08a'
const OPEN = '#bcd4ff'
const GLOB = '#ffe2a8'
const RSG = '#ff6a45'

function more(
  id: string,
  name: string,
  en: string,
  kind: string,
  group: GalaxyGroup,
  at: [number, number],
  dist: number,
  color: string,
  facts: [string, string][],
  text: string[],
  frame: Frame = 'local',
): GalaxyObject {
  return {
    id,
    name,
    en,
    kind,
    group,
    frame,
    ra: at[0],
    dec: at[1],
    dist,
    color,
    view: dist > 12_000 ? 8 : 4,
    minor: true,
    facts,
    text,
  }
}

const MORE: GalaxyObject[] = [
  more(
    'st218',
    '史蒂文森 2-18',
    'Stephenson 2-18',
    '紅超巨星',
    'star',
    [hms(18, 39, 2.37), dms(-6, 5, 10.5)],
    18_900,
    RSG,
    [
      ['離太陽', '約 1.9 萬光年'],
      ['半徑', '太陽的 1,840 到 2,150 倍'],
      ['星座', '盾牌座'],
    ],
    [
      '史蒂文森 2-18 是目前已知最大的恆星之一。',
      '它的大小是從距離推算的。距離還不確定，所以大小也不確定。',
      '如果放在太陽的位置，表面大約會到土星的軌道。',
    ],
  ),
  more(
    'vycma',
    '大犬座 VY',
    'VY Canis Majoris',
    '紅特超巨星',
    'star',
    [hms(7, 22, 58.33), dms(-25, 46, 3.2)],
    3_820,
    RSG,
    [
      ['離太陽', '約 3,800 光年'],
      ['光譜型', 'M5 Iae'],
      ['視星等', '約 8.7'],
      ['半徑', '太陽的約 1,420 倍'],
      ['星座', '大犬座'],
    ],
    ['大犬座 VY 是銀河系裡最大的恆星之一。', '它一直往外噴出大量氣體和塵埃，被包在一團星雲裡。'],
  ),
  more(
    'lagoon',
    '礁湖星雲',
    'Lagoon Nebula',
    '星雲',
    'nebula',
    [hms(18, 3, 37), dms(-24, 23, 12)],
    4_100,
    NEB,
    [
      ['離太陽', '約 4,100 光年'],
      ['梅西耶編號', 'M8'],
      ['星座', '人馬座'],
    ],
    ['礁湖星雲是一片正在形成恆星的氣體雲。', '夏天往人馬座看，天氣好時肉眼看得到一小團霧。'],
  ),
  more(
    'trifid',
    '三裂星雲',
    'Trifid Nebula',
    '星雲',
    'nebula',
    [hms(18, 2, 23), dms(-23, 1, 48)],
    4_100,
    NEB,
    [
      ['離太陽', '約 4,100 光年'],
      ['梅西耶編號', 'M20'],
      ['星座', '人馬座'],
    ],
    ['三裂星雲被三條暗色的塵埃帶分成幾塊。', '它在天空上就在礁湖星雲旁邊。'],
  ),
  more(
    'omega',
    'ω 星雲',
    'Omega Nebula',
    '星雲',
    'nebula',
    [hms(18, 20, 26), dms(-16, 10, 36)],
    5_500,
    NEB,
    [
      ['離太陽', '約 5,500 光年'],
      ['梅西耶編號', 'M17'],
      ['星座', '人馬座'],
    ],
    ['ω 星雲是銀河系裡很亮的恆星誕生區。', '它也叫天鵝星雲，因為形狀像一隻天鵝。'],
  ),
  more(
    'rosette',
    '玫瑰星雲',
    'Rosette Nebula',
    '星雲',
    'nebula',
    [hms(6, 33, 45), dms(4, 59, 54)],
    5_200,
    NEB,
    [
      ['離太陽', '約 5,200 光年'],
      ['直徑', '約 130 光年'],
      ['星座', '麒麟座'],
    ],
    ['玫瑰星雲中間有一個年輕的星團。', '星團的強光把中間的氣體吹開，看起來像一朵玫瑰。'],
  ),
  more(
    'northam',
    '北美洲星雲',
    'North America Nebula',
    '星雲',
    'nebula',
    [hms(20, 59, 17.1), dms(44, 31, 44)],
    2_600,
    NEB,
    [
      ['離太陽', '約 2,600 光年'],
      ['編號', 'NGC 7000'],
      ['星座', '天鵝座'],
    ],
    ['北美洲星雲的形狀很像北美洲。', '它在天鵝座的天津四旁邊。'],
  ),
  more(
    'horsehead',
    '馬頭星雲',
    'Horsehead Nebula',
    '暗星雲',
    'nebula',
    [hms(5, 40, 59), dms(-2, 27, 30)],
    1_375,
    '#c98a8a',
    [
      ['離太陽', '約 1,400 光年'],
      ['編號', 'Barnard 33'],
      ['星座', '獵戶座'],
    ],
    ['馬頭星雲是一團很濃的塵埃。', '它擋住後面發亮的氣體，所以看起來是一個黑色的馬頭。'],
  ),
  more(
    'ring',
    '環狀星雲',
    'Ring Nebula',
    '行星狀星雲',
    'nebula',
    [hms(18, 53, 35.08), dms(33, 1, 45.03)],
    2_570,
    PN,
    [
      ['離太陽', '約 2,600 光年'],
      ['梅西耶編號', 'M57'],
      ['星座', '天琴座'],
    ],
    [
      '環狀星雲是一顆像太陽的恆星在晚年拋出的外殼。',
      '中間剩下的是一顆白矮星。',
      '大約 50 億年後，太陽也會變成類似的樣子。',
    ],
  ),
  more(
    'dumbbell',
    '啞鈴星雲',
    'Dumbbell Nebula',
    '行星狀星雲',
    'nebula',
    [hms(19, 59, 36.34), dms(22, 43, 16.09)],
    1_360,
    PN,
    [
      ['離太陽', '約 1,360 光年'],
      ['梅西耶編號', 'M27'],
      ['發現', '1764 年'],
    ],
    ['啞鈴星雲是第一個被發現的行星狀星雲。', '用小望遠鏡就看得到。'],
  ),
  more(
    'helix',
    '螺旋星雲',
    'Helix Nebula',
    '行星狀星雲',
    'nebula',
    [hms(22, 29, 38.55), dms(-20, 50, 13.6)],
    655,
    PN,
    [
      ['離太陽', '約 650 光年'],
      ['編號', 'NGC 7293'],
      ['星座', '寶瓶座'],
    ],
    ['螺旋星雲是離地球最近的行星狀星雲之一。', '它的樣子很像一隻眼睛。'],
  ),
  more(
    'catseye',
    '貓眼星雲',
    "Cat's Eye Nebula",
    '行星狀星雲',
    'nebula',
    [hms(17, 58, 33.42), dms(66, 37, 59.5)],
    3_300,
    PN,
    [
      ['離太陽', '約 3,300 光年'],
      ['編號', 'NGC 6543'],
      ['星座', '天龍座'],
    ],
    ['貓眼星雲的結構很複雜，有好幾層殼。', '它是結構最複雜的行星狀星雲之一。'],
  ),
  more(
    'casa',
    '仙后座 A',
    'Cassiopeia A',
    '超新星殘骸',
    'nebula',
    [hms(23, 23, 24), dms(58, 48, 54)],
    11_000,
    SNR,
    [
      ['離太陽', '約 1.1 萬光年'],
      ['爆發的光到地球', '約 340 年前'],
      ['星座', '仙后座'],
    ],
    ['仙后座 A 是銀河系裡最亮的電波源之一。', '當年的爆發被塵埃擋住，沒有可靠的紀錄。'],
  ),
  more(
    'veil',
    '面紗星雲',
    'Veil Nebula',
    '超新星殘骸',
    'nebula',
    [hms(20, 45, 38), dms(30, 42, 30)],
    2_400,
    SNR,
    [
      ['離太陽', '約 2,400 光年'],
      ['爆發', '約 1 萬到 2 萬年前'],
      ['星座', '天鵝座'],
    ],
    ['面紗星雲是一顆超新星爆發後留下的氣體。', '它在天空上很大，寬度大約是滿月的六倍。'],
  ),
  more(
    'vela',
    '船帆座超新星殘骸',
    'Vela Supernova Remnant',
    '超新星殘骸',
    'nebula',
    [hms(8, 35, 0), dms(-45, 10, 0)],
    800,
    SNR,
    [
      ['離太陽', '約 800 光年'],
      ['爆發', '約 1 萬 1 千年前'],
      ['星座', '船帆座'],
    ],
    ['船帆座超新星殘骸是離地球最近的超新星殘骸之一。', '中間有一顆每秒轉 11 圈的脈衝星。'],
  ),
  more(
    'hyades',
    '畢宿星團',
    'Hyades',
    '疏散星團',
    'nebula',
    [hms(4, 26, 54), dms(15, 52, 0)],
    153,
    OPEN,
    [
      ['離太陽', '約 153 光年'],
      ['年齡', '約 6 億年'],
      ['星座', '金牛座'],
    ],
    ['畢宿星團是離太陽最近的疏散星團。', '它在金牛座，肉眼看得到一個 V 字形。'],
  ),
  more(
    'beehive',
    '蜂巢星團',
    'Beehive Cluster',
    '疏散星團',
    'nebula',
    [hms(8, 40, 24), dms(19, 40, 0)],
    577,
    OPEN,
    [
      ['離太陽', '約 577 光年'],
      ['梅西耶編號', 'M44'],
      ['星座', '巨蟹座'],
    ],
    ['蜂巢星團在巨蟹座，天黑的地方肉眼看得到一小團光。', '中國古代叫它積尸氣。'],
  ),
  more(
    'doublecl',
    '英仙座雙重星團',
    'Double Cluster',
    '疏散星團',
    'nebula',
    [hms(2, 20, 0), dms(57, 8, 0)],
    7_500,
    OPEN,
    [
      ['離太陽', '約 7,500 光年'],
      ['編號', 'NGC 869、NGC 884'],
      ['星座', '英仙座'],
    ],
    ['雙重星團是兩個靠得很近的星團。', '用雙筒望遠鏡看，兩團星擠在同一個視野裡。'],
  ),
  more(
    'm11',
    '野鴨星團',
    'Wild Duck Cluster',
    '疏散星團',
    'nebula',
    [hms(18, 51, 5), dms(-6, 16, 12)],
    6_200,
    OPEN,
    [
      ['離太陽', '約 6,200 光年'],
      ['梅西耶編號', 'M11'],
      ['星座', '盾牌座'],
    ],
    ['野鴨星團是星星最多的疏散星團之一。', '它的形狀像一群飛行中的野鴨。'],
  ),
  more(
    'm4',
    'M4 球狀星團',
    'Messier 4',
    '球狀星團',
    'nebula',
    [hms(16, 23, 35.22), dms(-26, 31, 32.7)],
    7_200,
    GLOB,
    [
      ['離太陽', '約 7,200 光年'],
      ['梅西耶編號', 'M4'],
      ['星座', '天蠍座'],
    ],
    ['M4 是離地球最近的球狀星團之一。', '它在天空上就在心宿二旁邊。'],
  ),
  more(
    'm22',
    'M22 球狀星團',
    'Messier 22',
    '球狀星團',
    'nebula',
    [hms(18, 36, 23.94), dms(-23, 54, 17.1)],
    10_600,
    GLOB,
    [
      ['離太陽', '約 1 萬光年'],
      ['梅西耶編號', 'M22'],
      ['星座', '人馬座'],
    ],
    ['M22 是天空上最亮的球狀星團之一。', '它在人馬座，夏天看得到。'],
  ),
  more(
    'tuc47',
    '杜鵑座 47',
    '47 Tucanae',
    '球狀星團',
    'nebula',
    [hms(0, 24, 5.67), dms(-72, 4, 52.6)],
    13_000,
    GLOB,
    [
      ['離太陽', '約 1.3 萬光年'],
      ['編號', 'NGC 104'],
      ['星座', '杜鵑座'],
    ],
    ['杜鵑座 47 是天空上第二亮的球狀星團。', '它在南半球的天空，臺灣看不到。'],
    'halo',
  ),
  more(
    'm3',
    'M3 球狀星團',
    'Messier 3',
    '球狀星團',
    'nebula',
    [hms(13, 42, 11.62), dms(28, 22, 38.2)],
    33_900,
    GLOB,
    [
      ['離太陽', '約 3.4 萬光年'],
      ['梅西耶編號', 'M3'],
      ['星座', '獵犬座'],
    ],
    ['M3 大約有 50 萬顆恆星。', '它在銀河系的銀暈裡，離銀河盤面很遠。'],
    'halo',
  ),
  more(
    'betelgeuse',
    '參宿四',
    'Betelgeuse',
    '紅超巨星',
    'star',
    [hms(5, 55, 10.3), dms(7, 24, 25)],
    550,
    RSG,
    [
      ['離太陽', '約 550 光年'],
      ['光譜型', 'M1–M2 Ia–Iab'],
      ['視星等', '約 0.4，會變'],
      ['半徑', '太陽的約 760 倍'],
      ['星座', '獵戶座'],
    ],
    [
      '參宿四是獵戶座左上角那顆偏紅的亮星。',
      '2019 年底到 2020 年初，它突然變暗了很多，後來又慢慢變回來。',
    ],
  ),
  more(
    'antares',
    '心宿二',
    'Antares',
    '紅超巨星',
    'star',
    [hms(16, 29, 24.46), dms(-26, 25, 55.2)],
    550,
    RSG,
    [
      ['離太陽', '約 550 光年'],
      ['光譜型', 'M1.5 Iab'],
      ['視星等', '0.91'],
      ['半徑', '太陽的約 680 倍'],
      ['星座', '天蠍座'],
    ],
    ['心宿二是天蠍座的心臟，顏色很紅。', '它的英文名字意思是「火星的對手」。'],
  ),
  more(
    'rigel',
    '參宿七',
    'Rigel',
    '藍超巨星',
    'star',
    [hms(5, 14, 32.27), dms(-8, 12, 5.9)],
    860,
    '#bcd4ff',
    [
      ['離太陽', '約 860 光年'],
      ['光譜型', 'B8 Ia'],
      ['視星等', '0.13'],
      ['半徑', '太陽的約 74 倍'],
      ['星座', '獵戶座'],
    ],
    ['參宿七是獵戶座最亮的星，顏色偏藍。', '它的亮度大約是太陽的 10 萬倍。'],
  ),
  more(
    'deneb',
    '天津四',
    'Deneb',
    '白超巨星',
    'star',
    [hms(20, 41, 25.9), dms(45, 16, 49)],
    2_600,
    '#e8f0ff',
    [
      ['離太陽', '約 1,500 到 2,600 光年'],
      ['光譜型', 'A2 Ia'],
      ['視星等', '1.25'],
      ['星座', '天鵝座'],
    ],
    ['天津四是夏季大三角的其中一顆。', '它離我們很遠，卻還是很亮，所以本身非常亮。'],
  ),
  more(
    'etacar',
    '海山二',
    'Eta Carinae',
    '高光度藍變星',
    'star',
    [hms(10, 45, 3.6), dms(-59, 41, 4)],
    7_500,
    '#cfe6ff',
    [
      ['離太陽', '約 7,500 光年'],
      ['質量', '兩顆星加起來超過太陽的 100 倍'],
      ['星座', '船底座'],
    ],
    [
      '海山二在船底座星雲裡，是銀河系裡質量最大的恆星之一。',
      '1840 年代它大爆發，一度變成全天第二亮的星。',
    ],
  ),
  more(
    'pistol',
    '手槍星',
    'Pistol Star',
    '高光度藍變星',
    'star',
    [hms(17, 46, 15.24), dms(-28, 50, 3.6)],
    26_000,
    '#cfe6ff',
    [
      ['離太陽', '約 2.6 萬光年'],
      ['星座', '人馬座'],
    ],
    ['手槍星在銀河中心附近，是銀河系裡最亮的恆星之一。', '它被塵埃擋住，要用紅外線才看得到。'],
  ),
  more(
    'm78',
    'M78',
    'Messier 78',
    '反射星雲',
    'nebula',
    [hms(5, 46, 46.7), 50 / 3600],
    1_350,
    '#9fc4ff',
    [
      ['離太陽', '約 1,350 光年'],
      ['梅西耶編號', 'M78'],
      ['星座', '獵戶座'],
    ],
    ['M78 是天空上最亮的反射星雲。', '它本身不發光，是塵埃反射附近恆星的光。'],
  ),
  more(
    'flame',
    '火焰星雲',
    'Flame Nebula',
    '星雲',
    'nebula',
    [hms(5, 41, 54), dms(-1, 51, 0)],
    1_350,
    NEB,
    [
      ['離太陽', '約 1,350 光年'],
      ['編號', 'NGC 2024'],
      ['星座', '獵戶座'],
    ],
    ['火焰星雲就在獵戶座腰帶的參宿一旁邊。', '中間的黑色塵埃帶讓它看起來像一團火。'],
  ),
  more(
    'california',
    '加州星雲',
    'California Nebula',
    '星雲',
    'nebula',
    [hms(4, 3, 18), dms(36, 25, 18)],
    1_000,
    NEB,
    [
      ['離太陽', '約 1,000 光年'],
      ['編號', 'NGC 1499'],
      ['星座', '英仙座'],
    ],
    ['加州星雲的形狀很像美國的加州。', '它在天空上很長，但很暗，肉眼看不到。'],
  ),
  more(
    'heart',
    '心臟星雲',
    'Heart Nebula',
    '星雲',
    'nebula',
    [hms(2, 33, 22), dms(61, 26, 36)],
    7_500,
    NEB,
    [
      ['離太陽', '約 7,500 光年'],
      ['編號', 'IC 1805'],
      ['星座', '仙后座'],
    ],
    ['心臟星雲的形狀像一顆心。', '旁邊的靈魂星雲和它常被拍在同一張照片裡。'],
  ),
  more(
    'soul',
    '靈魂星雲',
    'Soul Nebula',
    '星雲',
    'nebula',
    [hms(2, 51, 0), dms(60, 25, 0)],
    7_500,
    NEB,
    [
      ['離太陽', '約 7,500 光年'],
      ['編號', 'IC 1848'],
      ['星座', '仙后座'],
    ],
    ['靈魂星雲在心臟星雲旁邊，兩個都是恆星誕生區。'],
  ),
  more(
    'catpaw',
    '貓掌星雲',
    "Cat's Paw Nebula",
    '星雲',
    'nebula',
    [hms(17, 20, 50.9), dms(-36, 6, 54)],
    5_500,
    NEB,
    [
      ['離太陽', '約 5,500 光年'],
      ['編號', 'NGC 6334'],
      ['星座', '天蠍座'],
    ],
    ['貓掌星雲有幾團圓圓的氣體，看起來像貓的腳掌。', '這裡正在形成很多大質量的恆星。'],
  ),
  more(
    'lobster',
    '龍蝦星雲',
    'Lobster Nebula',
    '星雲',
    'nebula',
    [hms(17, 24, 43), dms(-34, 12, 0)],
    8_000,
    NEB,
    [
      ['離太陽', '約 8,000 光年'],
      ['編號', 'NGC 6357'],
      ['星座', '天蠍座'],
    ],
    ['龍蝦星雲在天空上就在貓掌星雲旁邊。', '裡面有幾顆質量很大的年輕恆星。'],
  ),
  more(
    'coalsack',
    '煤袋星雲',
    'Coalsack Nebula',
    '暗星雲',
    'nebula',
    [hms(12, 50, 0), dms(-62, 30, 0)],
    600,
    '#c98a8a',
    [
      ['離太陽', '約 600 光年'],
      ['星座', '南十字座'],
    ],
    ['煤袋星雲是最有名的暗星雲。', '在南半球用肉眼看，銀河裡有一塊黑黑的地方。'],
  ),
  more(
    'rhooph',
    '蛇夫座 ρ 雲氣',
    'Rho Ophiuchi Cloud',
    '星雲',
    'nebula',
    [hms(16, 25, 35), dms(-23, 26, 50)],
    460,
    NEB,
    [
      ['離太陽', '約 460 光年'],
      ['星座', '蛇夫座'],
    ],
    ['蛇夫座 ρ 雲氣是離太陽最近的恆星誕生區之一。', '它就在心宿二旁邊，拍起來顏色很多。'],
  ),
  more(
    'butterfly',
    '蝴蝶星雲',
    'Butterfly Nebula',
    '行星狀星雲',
    'nebula',
    [hms(17, 13, 44.2), dms(-37, 6, 16)],
    3_400,
    PN,
    [
      ['離太陽', '約 3,400 光年'],
      ['編號', 'NGC 6302'],
      ['星座', '天蠍座'],
    ],
    ['蝴蝶星雲的兩邊像翅膀一樣張開。', '中間的恆星被厚厚的塵埃擋住。'],
  ),
  more(
    'southring',
    '南環星雲',
    'Southern Ring Nebula',
    '行星狀星雲',
    'nebula',
    [hms(10, 7, 1.76), dms(-40, 26, 11.1)],
    2_000,
    PN,
    [
      ['離太陽', '約 2,000 光年'],
      ['編號', 'NGC 3132'],
      ['星座', '船帆座'],
    ],
    ['南環星雲是 2022 年韋伯太空望遠鏡最早公布的照片之一。'],
  ),
  more(
    'tycho',
    '第谷超新星殘骸',
    "Tycho's Supernova Remnant",
    '超新星殘骸',
    'nebula',
    [hms(0, 25, 17), dms(64, 8, 37)],
    9_000,
    SNR,
    [
      ['離太陽', '約 8,000 到 9,800 光年'],
      ['爆發', '1572 年'],
      ['星座', '仙后座'],
    ],
    ['1572 年天文學家第谷記錄了這顆超新星。', '當時它亮到白天也看得到。'],
  ),
  more(
    'kepler',
    '克卜勒超新星殘骸',
    "Kepler's Supernova Remnant",
    '超新星殘骸',
    'nebula',
    [hms(17, 30, 42), dms(-21, 29, 0)],
    20_000,
    SNR,
    [
      ['離太陽', '約 2 萬光年'],
      ['爆發', '1604 年'],
      ['星座', '蛇夫座'],
    ],
    ['1604 年克卜勒仔細觀測了這顆超新星。', '這是到現在為止，銀河系裡最後一顆肉眼看到的超新星。'],
  ),
  more(
    'jellyfish',
    '水母星雲',
    'Jellyfish Nebula',
    '超新星殘骸',
    'nebula',
    [hms(6, 17, 13), dms(22, 31, 5)],
    5_000,
    SNR,
    [
      ['離太陽', '約 5,000 光年'],
      ['編號', 'IC 443'],
      ['星座', '雙子座'],
    ],
    ['水母星雲是一顆超新星爆發後留下的氣體。', '它的形狀像一隻水母。'],
  ),
  more(
    'm7',
    '托勒密星團',
    'Ptolemy Cluster',
    '疏散星團',
    'nebula',
    [hms(17, 53, 51), dms(-34, 47, 34)],
    980,
    OPEN,
    [
      ['離太陽', '約 980 光年'],
      ['梅西耶編號', 'M7'],
      ['星座', '天蠍座'],
    ],
    ['托勒密星團在天蠍座的尾巴旁邊，肉眼看得到。', '大約西元 130 年，托勒密就記錄過它。'],
  ),
  more(
    'm6',
    '蝴蝶星團',
    'Butterfly Cluster',
    '疏散星團',
    'nebula',
    [hms(17, 40, 20), dms(-32, 15, 15)],
    1_600,
    OPEN,
    [
      ['離太陽', '約 1,600 光年'],
      ['梅西耶編號', 'M6'],
      ['星座', '天蠍座'],
    ],
    ['蝴蝶星團的星星排起來像一隻張開翅膀的蝴蝶。'],
  ),
  more(
    'jewelbox',
    '寶盒星團',
    'Jewel Box',
    '疏散星團',
    'nebula',
    [hms(12, 53, 39.6), dms(-60, 21, 43)],
    6_400,
    OPEN,
    [
      ['離太陽', '約 6,400 光年'],
      ['編號', 'NGC 4755'],
      ['星座', '南十字座'],
    ],
    ['寶盒星團裡有藍色和橘色的亮星。', '看起來像一盒顏色不同的寶石，所以叫這個名字。'],
  ),
  more(
    'm35',
    'M35 星團',
    'Messier 35',
    '疏散星團',
    'nebula',
    [hms(6, 8, 54), dms(24, 20, 0)],
    2_800,
    OPEN,
    [
      ['離太陽', '約 2,800 光年'],
      ['梅西耶編號', 'M35'],
      ['星座', '雙子座'],
    ],
    ['M35 在雙子座的腳邊，用雙筒望遠鏡就看得到。'],
  ),
  more(
    'm5',
    'M5 球狀星團',
    'Messier 5',
    '球狀星團',
    'nebula',
    [hms(15, 18, 33.22), dms(2, 4, 51.7)],
    24_500,
    GLOB,
    [
      ['離太陽', '約 2.5 萬光年'],
      ['梅西耶編號', 'M5'],
      ['星座', '巨蛇座'],
    ],
    ['M5 是銀河系裡最老的球狀星團之一，大約 130 億歲。'],
    'halo',
  ),
  more(
    'm92',
    'M92 球狀星團',
    'Messier 92',
    '球狀星團',
    'nebula',
    [hms(17, 17, 7.39), dms(43, 8, 9.4)],
    26_700,
    GLOB,
    [
      ['離太陽', '約 2.7 萬光年'],
      ['梅西耶編號', 'M92'],
      ['星座', '武仙座'],
    ],
    ['M92 和武仙座球狀星團在同一個星座。', '它是銀河系裡最老的星團之一。'],
    'halo',
  ),
  more(
    'gaiabh1',
    'Gaia BH1',
    'Gaia BH1',
    '恆星黑洞',
    'main',
    [hms(17, 28, 41.1), dms(0, 34, 52)],
    1_560,
    '#9fc4ff',
    [
      ['離太陽', '約 1,560 光年'],
      ['Gaia DR3 視差', '2.07 毫角秒'],
      ['黑洞質量', '太陽的約 10 倍'],
      ['發現', '2022 年'],
    ],
    [
      'Gaia BH1 是目前已知離地球最近的黑洞。',
      '它和一顆像太陽的恆星互相繞轉，沒有吸入物質，所以幾乎不發出 X 射線。',
    ],
  ),
  more(
    'gaiabh3',
    'Gaia BH3',
    'Gaia BH3',
    '恆星黑洞',
    'main',
    [hms(19, 39, 19), dms(14, 55, 54)],
    1_926,
    '#9fc4ff',
    [
      ['離太陽', '約 1,900 光年'],
      ['Gaia DR3 視差', '1.64 毫角秒'],
      ['黑洞質量', '太陽的約 33 倍'],
      ['發現', '2024 年'],
    ],
    ['Gaia BH3 是銀河系裡已知質量最大的恆星黑洞。', '它是從旁邊那顆恆星的晃動發現的。'],
  ),
  more(
    'v404',
    '天鵝座 V404',
    'V404 Cygni',
    '恆星黑洞',
    'main',
    [hms(20, 24, 3.82), dms(33, 52, 1.9)],
    7_800,
    '#9fc4ff',
    [
      ['離太陽', '約 7,800 光年'],
      ['光譜型', 'K0 III'],
      ['Gaia DR3 視差', '0.30 毫角秒'],
      ['黑洞質量', '太陽的約 9 倍'],
      ['星座', '天鵝座'],
    ],
    [
      '天鵝座 V404 的黑洞會吸走旁邊恆星的物質。',
      '它偶爾會突然爆發，2015 年那次是當年天空上最亮的 X 射線源之一。',
    ],
  ),
  more(
    'polaris',
    '北極星',
    'Polaris',
    '黃超巨星',
    'star',
    [hms(2, 31, 49.09), dms(89, 15, 50.8)],
    430,
    '#fff2c8',
    [
      ['離太陽', '約 430 光年'],
      ['光譜型', 'F8 Ib'],
      ['視星等', '2.02'],
      ['半徑', '太陽的約 46 倍'],
      ['星座', '小熊座'],
    ],
    [
      '北極星幾乎就在地球自轉軸的方向，所以整晚看起來都不太動。',
      '它是一顆造父變星，亮度會規律地變化。',
    ],
  ),
  more(
    'canopus',
    '老人星',
    'Canopus',
    '亮巨星',
    'star',
    [hms(6, 23, 57.1), dms(-52, 41, 44)],
    310,
    '#f4f0ff',
    [
      ['離太陽', '約 310 光年'],
      ['光譜型', 'A9 II'],
      ['視星等', '−0.74'],
      ['半徑', '太陽的約 71 倍'],
      ['星座', '船底座'],
    ],
    [
      '老人星是全天第二亮的恆星，只輸給天狼星。',
      '在臺灣要往南方很低的地平線找。中國古代叫它南極老人星。',
    ],
  ),
  {
    ...more(
      'psrb1919',
      'PSR B1919+21',
      'PSR B1919+21',
      '脈衝星',
      'main',
      [hms(19, 21, 44.8), dms(21, 53, 2.3)],
      1_000,
      '#cfe0ff',
      [
        ['離太陽', '約 1,000 光年'],
        ['轉一圈', '1.337 秒'],
        ['發現', '1967 年'],
      ],
      [
        '這是第一顆被發現的脈衝星。1967 年研究生貝爾在電波資料裡看到很規律的訊號。',
        '脈衝星是快速自轉的中子星。它像燈塔一樣，每轉一圈掃過地球一次。',
      ],
    ),
    blink: 1.337,
  },
  {
    ...more(
      'ter5ad',
      'PSR J1748−2446ad',
      'PSR J1748−2446ad',
      '脈衝星',
      'main',
      [hms(17, 48, 4.9), dms(-24, 46, 45)],
      19_000,
      '#cfe0ff',
      [
        ['離太陽', '約 1.9 萬光年'],
        ['每秒轉', '716 圈'],
        ['所在星團', 'Terzan 5'],
      ],
      ['這是已知轉得最快的脈衝星，赤道的速度大約是光速的四分之一。', '畫面上的閃爍放慢了很多。'],
    ),
    blink: 0.12,
  },
  {
    ...more(
      'sgr1806',
      'SGR 1806−20',
      'SGR 1806-20',
      '磁星',
      'main',
      [hms(18, 8, 39.3), dms(-20, 24, 39.5)],
      30_000,
      '#e8d4ff',
      [
        ['離太陽', '約 3 萬光年'],
        ['轉一圈', '約 7.6 秒'],
        ['大爆發', '2004 年 12 月 27 日'],
      ],
      [
        '磁星是磁場特別強的中子星，大約是地球磁場的一千兆倍。',
        '2004 年它發生一次大爆發。一瞬間放出的能量比太陽 10 萬年還多，連地球的電離層都受到影響。',
      ],
    ),
    blink: 7.6,
  },
]

const ARM_TEXT: Record<string, string[]> = {
  'arm-3kpc': ['三千秒差距臂緊貼著中間的棒狀結構。', '靠近和遠離我們的兩段都有觀測到。'],
  'arm-norma': ['矩尺臂從棒狀結構的末端伸出來。', '它在銀河系的另一側接到外臂。'],
  'arm-scutum': [
    '盾牌-半人馬臂是銀河系最主要的兩條旋臂之一。',
    '它從棒狀結構的末端開始，繞過大半個銀河系。',
  ],
  'arm-sgr': ['人馬-船底臂在太陽和銀河中心之間。', '船底座星雲和老鷹星雲都在這條旋臂上。'],
  'arm-local': ['太陽在獵戶支臂上。', '這是一段比較短的旋臂，獵戶座大星雲也在這裡。'],
  'arm-perseus': ['英仙臂在太陽外側，是另一條主要旋臂。', '蟹狀星雲在它附近。'],
  'arm-outer': ['外臂是銀河系最外圈的旋臂。', '這裡的恆星和氣體比較稀疏。'],
}

const ARM_OBJECTS: GalaxyObject[] = ARMS.map((a) => {
  const r = armRadius(a, a.kink) * 3.26156
  return {
    id: a.id,
    name: a.name,
    en: a.en,
    kind: '旋臂',
    group: 'arm' as const,
    frame: 'arm' as const,
    color: '#9fc4ff',
    view: 30,
    get facts(): [string, string][] {
      return [
        ['離銀河中心', t('約 {n} 光年', { n: bigNum(r * 1000) })],
        ['旋臂寬度', t('約 {n} 光年', { n: bigNum(a.width * 3261.56) })],
        [
          '捲起來的角度',
          a.lo === a.hi
            ? `${Math.abs(a.lo)}°`
            : t('{a}° 到 {b}°', { a: Math.abs(a.lo), b: Math.abs(a.hi) }),
        ],
        ['繞一圈要', t('約 {n} 年', { n: bigNum(ARM_PERIOD) })],
      ]
    },
    text: ARM_TEXT[a.id] ?? [],
  }
})

export const GALAXY_OBJECTS: GalaxyObject[] = [...BODIES, ...MORE, ...ARM_OBJECTS]
export const GALAXY_OBJECT = new Map(GALAXY_OBJECTS.map((o) => [o.id, o]))

const photos = import.meta.glob('../assets/galaxy/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

type Photo = { file: string; credit: string; caption: string }

const EXTRA_PHOTOS: Record<string, Photo[]> = {
  sun: [
    {
      file: 'sun-1',
      credit: 'NASA/SDO and the AIA, EVE, and HMI science teams',
      caption: '太陽動力學觀測站在 2026 年 12 月 14 日拍的可見光全日面。',
    },
    {
      file: 'sun-2',
      credit: 'NASA/SDO and the AIA, EVE, and HMI science teams',
      caption: '太陽動力學觀測站用紫外線拍的太陽色球層。',
    },
  ],
  cygx1: [
    {
      file: 'cygx1-1',
      credit: 'Illustration: NASA/CXC/M.Weiss',
      caption: '天鵝座 X-1 的示意圖，黑洞正在吸取伴星的氣體。',
    },
    {
      file: 'cygx1-2',
      credit: 'NASA, ESA, Martin Kornmesser (ESA/Hubble)',
      caption: '天鵝座 X-1 的示意圖，藍色超巨星的物質流向黑洞。',
    },
  ],
  pleiades: [
    {
      file: 'pleiades-1',
      credit: 'NASA/JPL-Caltech',
      caption: '史匹哲太空望遠鏡拍的紅外線昴宿星團。',
    },
    {
      file: 'pleiades-2',
      credit:
        'NOIRLab/NSF/AURA/T.A. Rector (University of Alaska Anchorage), Richard Cool (University of Arizona) and WIYN',
      caption: '基特峰天文台拍的昴宿星團和周圍的反射星雲。',
    },
    {
      file: 'pleiades-3',
      credit: 'Yaumgui24 / Wikimedia Commons',
      caption: '業餘天文攝影拍的昴宿星團。',
    },
  ],
  m13: [
    {
      file: 'm13-1',
      credit: 'NASA, ESA, and the Hubble Heritage Team (STScI/AURA)',
      caption: '哈伯望遠鏡拍的武仙座球狀星團 M13。',
    },
    {
      file: 'm13-2',
      credit: 'ESA/Hubble and NASA',
      caption: '哈伯望遠鏡拍的 M13 中心密集的恆星。',
    },
  ],
  arm: [
    {
      file: 'arm-1',
      credit: 'NASA/JPL-Caltech',
      caption: '銀河系俯視示意圖，可以看到中央棒狀結構和旋臂。',
    },
  ],
  m31: [
    {
      file: 'm31-1',
      credit: 'NASA, ESA, B. Williams (University of Washington)',
      caption: '哈伯望遠鏡拼接的仙女座星系全景。',
    },
    {
      file: 'm31-2',
      credit: 'Bill Schoening, Vanessa Harvey/REU program/NOIRLab/NSF/AURA',
      caption: '地面望遠鏡拍的仙女座星系和兩個伴星系。',
    },
  ],
  m33: [
    { file: 'm33-1', credit: 'ESO', caption: 'VLT 巡天望遠鏡拍的三角座星系。' },
    {
      file: 'm33-2',
      credit:
        'NASA, ESA, and M. Durbin, J. Dalcanton, and B. F. Williams (University of Washington)',
      caption: '哈伯望遠鏡拼接的三角座星系中心區域。',
    },
  ],
  sgr: [{ file: 'sgr-2', credit: 'ESO', caption: '位在人馬座矮橢球星系中心的球狀星團 M54。' }],
  umi: [{ file: 'umi-2', credit: 'ESA/Gaia/DPAC', caption: '蓋亞衛星資料畫出的小熊座矮星系。' }],
  dra: [{ file: 'dra-2', credit: 'ESA/Gaia/DPAC', caption: '蓋亞衛星資料畫出的天龍座矮星系。' }],
  scl: [
    { file: 'scl-1', credit: 'ESO', caption: '拉西亞天文台拍的玉夫座矮星系。' },
    {
      file: 'scl-2',
      credit: 'ESA/Hubble & NASA',
      caption: '哈伯望遠鏡拍的玉夫座矮星系一小塊區域。',
    },
  ],
  car: [
    {
      file: 'car-1',
      credit: 'ESO/G. Bono & CTIO',
      caption: '散布在畫面中的暗淡星點就是船底座矮星系。',
    },
  ],
  leo1: [
    {
      file: 'leo1-1',
      credit: 'NASA/ESA Hubble ACS; Tammy Smecker-Hane et al. & Melina Thévenot, CC BY-SA 4.0',
      caption: '用哈伯望遠鏡資料處理的獅子座 I 局部。',
    },
    {
      file: 'leo1-2',
      credit: 'Andy.niko / Wikimedia Commons',
      caption: '業餘望遠鏡拍的獅子座 I 和旁邊的軒轅十四。',
    },
  ],
  ngc6822: [
    { file: 'ngc6822-1', credit: 'ESO', caption: '拉西亞天文台拍的巴納德星系。' },
    {
      file: 'ngc6822-2',
      credit: 'ESA/Webb, NASA & CSA, M. Meixner',
      caption: '韋伯望遠鏡拍的 NGC 6822 恆星和塵埃。',
    },
    {
      file: 'ngc6822-3',
      credit: 'NASA, ESA, and The Hubble Heritage Team (STScI/AURA)',
      caption: '哈伯望遠鏡拍的 NGC 6822 裡的恆星形成區。',
    },
  ],
  ic1613: [
    {
      file: 'ic1613-1',
      credit: 'ESO. Acknowledgement: VST/Omegacam Local Group Survey',
      caption: 'VLT 巡天望遠鏡拍的 IC 1613。',
    },
  ],
  m32: [{ file: 'm32-2', credit: 'NOIRLab/NSF/AURA', caption: '地面望遠鏡拍的 M32。' }],
  m110: [
    {
      file: 'm110-1',
      credit: 'ESA/Hubble & NASA, L. Ferrarese et al.',
      caption: '哈伯望遠鏡拍的 M110 中心。',
    },
  ],
  wlm: [
    {
      file: 'wlm-1',
      credit: 'ESO. Acknowledgement: VST/Omegacam Local Group Survey',
      caption: 'VLT 巡天望遠鏡拍的 WLM 星系。',
    },
    {
      file: 'wlm-2',
      credit: 'NASA, ESA, CSA, STScI, and K. McQuinn (Rutgers University), A. Pagan (STScI)',
      caption: '韋伯望遠鏡拍的 WLM 星系局部。',
    },
  ],
  fnx: [
    {
      file: 'fnx-1',
      credit: 'NASA, ESA, S. Larsen (Radboud University, the Netherlands)',
      caption: '哈伯望遠鏡拍的天爐座矮星系裡的四個球狀星團。',
    },
  ],
  mw: [
    {
      file: 'arm-1',
      credit: 'NASA/JPL-Caltech',
      caption: '銀河系俯視示意圖，可以看到中央棒狀結構和旋臂。',
    },
  ],
  lagoon: [
    {
      file: 'lagoon-1',
      credit: 'ESO/VPHAS+ team',
      caption: 'VST 望遠鏡拍下的礁湖星雲，中間是年輕星團。',
    },
  ],
  trifid: [
    {
      file: 'trifid-1',
      credit: 'ESO',
      caption: '三裂星雲被暗塵帶分成三瓣，上方是藍色反射星雲。',
    },
  ],
  omega: [
    {
      file: 'omega-1',
      credit: 'ESO',
      caption: '歐米茄星雲 M17 的發光氣體與塵埃。',
    },
  ],
  rosette: [
    {
      file: 'rosette-1',
      credit:
        'CTIO/NOIRLab/DOE/NSF/AURA. Image Processing: T.A. Rector (University of Alaska Anchorage/NSF NOIRLab), D. de Martin & M. Zamani (NSF NOIRLab)',
      caption: '玫瑰星雲中央的星團把氣體吹出一個空洞。',
    },
  ],
  northam: [
    {
      file: 'northam-1',
      credit: 'KPNO/NOIRLab/NSF/AURA/Adam Block',
      caption: '北美洲星雲和旁邊的鵜鶘星雲。',
    },
  ],
  horsehead: [
    {
      file: 'horsehead-1',
      credit: 'ESO',
      caption: 'VLT 拍下的馬頭星雲暗塵輪廓。',
    },
  ],
  m78: [
    {
      file: 'm78-1',
      credit: 'ESO/Igor Chekalin',
      caption: 'M78 反射星雲在獵戶座發出藍光。',
    },
  ],
  flame: [
    {
      file: 'flame-1',
      credit: 'ESO/J. Emerson/VISTA. Acknowledgment: Cambridge Astronomical Survey Unit',
      caption: 'VISTA 用紅外線看穿塵埃的火焰星雲。',
    },
  ],
  california: [
    {
      file: 'california-1',
      credit: 'KPNO/NOIRLab/NSF/AURA/Adam Block',
      caption: '加州星雲細長的紅色氫氣雲。',
    },
  ],
  heart: [
    {
      file: 'heart-1',
      credit:
        'T.A. Rector (University of Alaska Anchorage) and H. Schweiker (WIYN and NOIRLab/NSF/AURA)',
      caption: '心臟星雲中央的星團 IC 1805 和周圍的氣體。',
    },
  ],
  soul: [
    {
      file: 'soul-1',
      credit: 'NASA/JPL-Caltech/UCLA',
      caption: 'WISE 用紅外線拍下的靈魂星雲。',
    },
  ],
  catpaw: [
    {
      file: 'catpaw-1',
      credit: 'ESO',
      caption: '貓掌星雲的幾團紅色氣體像腳掌的肉球。',
    },
  ],
  lobster: [
    {
      file: 'lobster-1',
      credit:
        'CTIO/NOIRLab/DOE/NSF/AURA. T.A. Rector (University of Alaska Anchorage/NSF NOIRLab), J. Miller (Gemini Observatory/NSF NOIRLab), M. Zamani & D. de Martin (NSF NOIRLab)',
      caption: '龍蝦星雲裡的大質量年輕恆星。',
    },
  ],
  rhooph: [
    {
      file: 'rhooph-1',
      credit: 'NASA/JPL-Caltech/WISE Team',
      caption: 'WISE 紅外線影像中的蛇夫座ρ雲氣。',
    },
  ],
  coalsack: [
    {
      file: 'coalsack-1',
      credit: 'ESO/Digitized Sky Survey 2. Acknowledgment: Davide De Martin',
      caption: '煤袋星雲的一部分，黑色塵埃擋住背景星光。',
    },
  ],
  ring: [
    {
      file: 'ring-1',
      credit: 'ESA/Webb, NASA, CSA, M. Barlow, N. Cox, R. Wesson',
      caption: '韋伯望遠鏡拍的環狀星雲。',
    },
  ],
  dumbbell: [
    {
      file: 'dumbbell-1',
      credit: 'ESO/I. Appenzeller, W. Seifert, O. Stahl, M. Zamani',
      caption: 'VLT 拍下的啞鈴星雲。',
    },
  ],
  helix: [
    {
      file: 'helix-1',
      credit: 'ESO',
      caption: '螺旋星雲像一隻巨大的眼睛。',
    },
  ],
  catseye: [
    {
      file: 'catseye-1',
      credit: 'ESA, NASA, HEIC and The Hubble Heritage Team (STScI/AURA)',
      caption: '哈伯拍下的貓眼星雲和一圈圈外殼。',
    },
  ],
  butterfly: [
    {
      file: 'butterfly-1',
      credit: 'NASA, ESA and the Hubble SM4 ERO Team',
      caption: '蝴蝶星雲向兩側噴出氣體。',
    },
  ],
  southring: [
    {
      file: 'southring-1',
      credit: 'NASA, ESA, CSA, STScI, and the Webb ERO Production Team',
      caption: '韋伯望遠鏡拍的南環狀星雲。',
    },
  ],
  casa: [
    {
      file: 'casa-1',
      credit:
        'NASA, ESA, CSA, STScI, D. Milisavljevic (Purdue University), T. Temim (Princeton University), I. De Looze (University of Gent)',
      caption: '韋伯望遠鏡拍的仙后座A超新星殘骸。',
    },
  ],
  veil: [
    {
      file: 'veil-1',
      credit: 'NASA, ESA, Hubble Heritage Team',
      caption: '哈伯拍下面紗星雲的一段細絲。',
    },
  ],
  vela: [
    {
      file: 'vela-1',
      credit: 'ESO/VPHAS+ team. Acknowledgement: Cambridge Astronomical Survey Unit',
      caption: '船帆座超新星殘骸的絲狀雲氣。',
    },
  ],
  tycho: [
    {
      file: 'tycho-1',
      credit: 'X-ray: NASA/CXC/Rutgers/K.Eriksen et al.; Optical: DSS',
      caption: '錢卓拉 X 光影像中的第谷超新星殘骸。',
    },
  ],
  kepler: [
    {
      file: 'kepler-1',
      credit: 'NASA, ESA, R. Sankrit and W. Blair (Johns Hopkins University)',
      caption: '結合 X 光、可見光和紅外線的克卜勒超新星殘骸。',
    },
  ],
  jellyfish: [
    {
      file: 'jellyfish-1',
      credit: 'KPNO/NOIRLab/NSF/AURA/Tom Bash and John Fox/Adam Block',
      caption: '水母星雲紅色的弧形外殼。',
    },
  ],
  etacar: [
    {
      file: 'etacar-1',
      credit:
        'NASA, ESA, N. Smith (University of Arizona, Tucson), and J. Morse (BoldlyGo Institute, New York)',
      caption: '海山二向兩側噴出的兩團氣體。',
    },
  ],
  pistol: [
    {
      file: 'pistol-1',
      credit: 'Don F. Figer (UCLA), and NASA/ESA',
      caption: '哈伯紅外線影像中的手槍星和周圍的星雲。',
    },
  ],
  st218: [
    {
      file: 'st218-1',
      credit: 'ALMA (ESO/NAOJ/NRAO)/M. Siebert et al.',
      caption: '同一個星團裡的另一顆紅超巨星 DFK 52 和它拋出的氣體。',
    },
  ],
  vycma: [
    {
      file: 'vycma-1',
      credit: 'NASA/ESA and R. Humphreys (University of Minnesota)',
      caption: '哈伯拍到大犬座 VY 周圍拋出的氣體和塵埃。',
    },
  ],
  betelgeuse: [
    {
      file: 'betelgeuse-1',
      credit: "ALMA (ESO/NAOJ/NRAO)/E. O'Gorman/P. Kervella",
      caption: 'ALMA 拍到的參宿四表面。',
    },
  ],
  antares: [
    {
      file: 'antares-1',
      credit: 'ESO/K. Ohnaka',
      caption: 'VLTI 重建的心宿二表面影像。',
    },
  ],
  canopus: [
    {
      file: 'canopus-1',
      credit: 'NASA',
      caption: '國際太空站上的太空人拍到的老人星。',
    },
  ],
  deneb: [
    {
      file: 'deneb-1',
      credit: 'Giuseppe Donatiello',
      caption: '天鵝座的天津四到天津一。',
    },
  ],
  hyades: [
    {
      file: 'hyades-1',
      credit: 'NOIRLab/NSF/AURA/Digitized Sky Survey 2',
      caption: '畢宿星團的廣角照片。',
    },
  ],
  rigel: [
    {
      file: 'rigel-1',
      credit: 'NASA/STScI Digitized Sky Survey/Noel Carboni',
      caption: '參宿七照亮的女巫頭星雲 IC 2118。',
    },
  ],
  psrb1919: [
    {
      file: 'psrb1919-1',
      credit: 'Billthom, CC BY-SA 4.0',
      caption: '1967 年 8 月劍橋電波望遠鏡的原始記錄紙，第一次記下脈衝星訊號。',
    },
  ],
  polaris: [
    {
      file: 'polaris-1',
      credit: 'NASA, ESA, N. Evans (Harvard-Smithsonian CfA), and H. Bond (STScI)',
      caption: '哈伯拍到北極星和它的兩顆伴星。',
    },
  ],
  beehive: [
    {
      file: 'beehive-1',
      credit: 'NOIRLab/NSF/AURA',
      caption: '蜂巢星團 M44。',
    },
  ],
  doublecl: [
    {
      file: 'doublecl-1',
      credit: 'N.A.Sharp/NOIRLab/NSF/AURA',
      caption: '英仙座雙星團並排在一起。',
    },
  ],
  m11: [
    {
      file: 'm11-1',
      credit: 'ESO',
      caption: '野鴨星團 M11，中央的藍色亮星是年輕的成員。',
    },
  ],
  m7: [
    {
      file: 'm7-1',
      credit: 'N.A.Sharp, REU program/NOIRLab/NSF/AURA',
      caption: '托勒密星團 M7。',
    },
  ],
  m6: [
    {
      file: 'm6-1',
      credit: 'KPNO/NOIRLab/NSF/AURA/Lawrence Johnson and Kathy Ortega/Adam Block',
      caption: '蝴蝶星團 M6。',
    },
  ],
  jewelbox: [
    {
      file: 'jewelbox-1',
      credit: 'ESO',
      caption: '珠寶盒星團 NGC 4755。',
    },
  ],
  m35: [
    {
      file: 'm35-1',
      credit: 'N.A.Sharp/NOIRLab/NSF/AURA',
      caption: '疏散星團 M35，右下角是更遠的 NGC 2158。',
    },
  ],
  m4: [
    {
      file: 'm4-1',
      credit: 'ESO. Acknowledgement: ESO Imaging Survey',
      caption: '球狀星團 M4。',
    },
  ],
  m22: [
    {
      file: 'm22-1',
      credit: 'ESA/Hubble & NASA',
      caption: '哈伯拍到的 M22 中心。',
    },
  ],
  tuc47: [
    {
      file: 'tuc47-1',
      credit:
        'ESO/M.-R. Cioni/VISTA Magellanic Cloud survey. Acknowledgment: Cambridge Astronomical Survey Unit',
      caption: 'VISTA 用紅外線拍的杜鵑座 47。',
    },
  ],
  m3: [
    {
      file: 'm3-1',
      credit: 'S.Kafka and K.Honeycutt, Indiana University/WIYN/NOIRLab/NSF',
      caption: '球狀星團 M3。',
    },
  ],
  m5: [
    {
      file: 'm5-1',
      credit: 'Hillary Mathis, REU Program/NOIRLab/NSF/AURA',
      caption: '球狀星團 M5。',
    },
  ],
  m92: [
    {
      file: 'm92-1',
      credit: 'ESA/Hubble & NASA. Acknowledgement: Gilles Chapdelaine',
      caption: '哈伯拍到的球狀星團 M92。',
    },
  ],
  gaiabh1: [
    {
      file: 'gaiabh1-1',
      credit: 'International Gemini Observatory/NOIRLab/NSF/AURA/J. da Silva/Spaceengine/M. Zamani',
      caption: 'Gaia BH1 和它的伴星示意圖。',
    },
  ],
  gaiabh3: [
    {
      file: 'gaiabh3-1',
      credit: 'ESO/L. Calçada/Space Engine (spaceengine.org)',
      caption: 'Gaia BH3 和伴星軌道示意圖。',
    },
  ],
  v404: [
    {
      file: 'v404-1',
      credit: 'X-ray: NASA/CXC/U.Wisc-Madison/S. Heinz et al.; Optical/IR: Pan-STARRS',
      caption: '錢卓拉拍到天鵝座 V404 爆發後的 X 光光環。',
    },
  ],
  ter5ad: [
    {
      file: 'ter5ad-1',
      credit: 'ESA/Hubble & NASA',
      caption: '哈伯拍到的 Terzan 5，這顆脈衝星就在裡面。',
    },
  ],
  sgr1806: [
    {
      file: 'sgr1806-1',
      credit: 'ESO/L. Calçada',
      caption: '磁星和它強大磁場的示意圖。',
    },
  ],
}

export function galaxyPhotos(
  id: string,
): { url: string; credit: string; caption: string; link?: string }[] {
  const own = GALAXY_OBJECT.get(id)?.photo
  const key = id.startsWith('arm-') ? 'arm' : id
  return [...(own ? [own] : []), ...(EXTRA_PHOTOS[key] ?? [])].flatMap((p) => {
    const url = photos[`../assets/galaxy/photo-${p.file}.webp`]
    return url
      ? [{ url, credit: p.credit, caption: p.caption, link: photoLink('galaxy', p.file) }]
      : []
  })
}

// 地球歷史的年代，年前。取自 Wikipedia 的地質年代表
export const EARTH_ERAS: { before: number; text: string }[] = [
  { before: 4.54e9, text: '地球還沒形成' },
  { before: 5.388e8, text: '地球上只有簡單的生物' },
  { before: 2.3323e8, text: '海裡出現大量動物' },
  { before: 6.6e7, text: '恐龍的時代' },
  { before: 3e5, text: '恐龍滅絕之後，哺乳類興起' },
  { before: 0, text: '人類出現了' },
]

export function earthEra(years: number): string {
  if (years > 0) return '未來'
  const ago = -years
  for (const e of EARTH_ERAS) if (ago > e.before) return e.text
  return '現在'
}

const CLOUD = [
  { at: 0, text: '一團寒冷的分子雲，主要是氫氣和塵埃' },
  { at: 4, text: '重力讓比較密的地方收縮成團塊' },
  { at: 7.5, text: '團塊裡的原恆星開始發熱' },
]

// FORM_STEPS 是形成過程每一段的說明，at 是第幾秒
export const FORM_STEPS: Record<string, { at: number; text: string }[]> = {
  merge: [
    { at: 0, text: '現在，仙女座星系在 250 萬光年外，每秒約 110 公里往這裡靠近' },
    { at: 4.5, text: '大約 45 億年後，兩個星系第一次擦身而過' },
    { at: 8.5, text: '重力把恆星扯出長長的潮汐尾' },
    { at: 13, text: '兩個星系被拉回來，再次靠近' },
    { at: 17.5, text: '大約 60 億年後，兩個星系合併' },
    { at: 21.5, text: '恆星的軌道被打亂，慢慢變成一個大橢圓星系' },
    { at: 27, text: '最新研究認為，未來 100 億年內相撞的機率大約一半' },
  ],
  crab: [
    { at: 0, text: '一顆約 10 倍太陽質量的紅超巨星，燃料快燒完了' },
    { at: 2.4, text: '中心的鐵核心不到一秒就塌縮成直徑約 20 公里的中子星' },
    { at: 3, text: '反彈的震波往外推，大約一天後才穿到表面' },
    { at: 3.6, text: '超新星爆炸。1054 年白天也看得到，持續 23 天' },
    { at: 6.5, text: '碎片以每秒約 1,500 公里往外衝，冷卻後裂成細絲' },
    { at: 9.5, text: '中心的脈衝星每秒轉 30 圈，吹出高速粒子' },
    { at: 12, text: '高速粒子讓星雲中間發出藍白色的光' },
    { at: 16, text: '現在的蟹狀星雲，寬約 11 光年' },
  ],
  orion: [
    ...CLOUD,
    { at: 10, text: '中心誕生幾顆很亮的大質量恆星，就是四邊形星團' },
    { at: 12.5, text: '它們的星光和星風在雲裡吹出空洞，開口朝向我們' },
    { at: 17.5, text: '這個空洞大約 20 萬年前開始被吹開。後面的雲還在誕生恆星' },
  ],
  carina: [
    { at: 0, text: '一大片分子雲，寬好幾百光年' },
    { at: 4, text: '很多地方同時收縮' },
    { at: 7.5, text: '團塊裡的原恆星開始發熱' },
    { at: 10, text: '誕生好幾個星團，裡面有很多大質量恆星' },
    { at: 12.5, text: '強烈的星光讓整片氫氣發光' },
    { at: 14.5, text: '海山二在 1843 年大噴發「假超新星」，一度是全天第二亮的星。' },
    { at: 17.5, text: '噴出的氣體形成侏儒星雲。但據推論它以後很可能變成超新星' },
  ],
  eagle: [
    ...CLOUD,
    { at: 10, text: '旁邊誕生星團 NGC 6611，大約在 200 到 300 萬年前' },
    { at: 12.5, text: '星光把周圍的氣體吹走，比較密的地方留成柱子' },
    { at: 15, text: '柱子頂端被照到慢慢蒸發，裡面還有恆星在形成' },
    { at: 17.5, text: '這就是創生之柱。估計再過約 300 萬年會蒸發完' },
  ],
  pleiades: [
    ...CLOUD,
    { at: 10, text: '約 1.25 億年前，上千顆恆星一起誕生' },
    { at: 12.5, text: '星光和星風很快把剩下的氣體吹散' },
    { at: 15, text: '之後很長一段時間，星團周圍沒有雲氣' },
    { at: 17.5, text: '現在星團剛好穿過一團不相干的塵埃雲，被照成藍色' },
  ],
  omegacen: [
    { at: 0, text: '一個小型星系，中心有密集的核' },
    { at: 4.5, text: '核心一次又一次誕生新恆星' },
    { at: 8, text: '後來的恆星含有更多重元素，前後相差數億到數十億年' },
    { at: 10.5, text: '它被銀河系吞併，外圍的恆星被潮汐力扯走' },
    { at: 17, text: '只剩下核心。一般認為這就是現在的半人馬座 ω' },
  ],
  betelgeuse: [
    { at: 0, text: '參宿四是一顆紅超巨星，燃料快燒完了' },
    { at: 2.4, text: '核心塌縮成中子星，可能在未來 10 萬年內發生' },
    { at: 3.6, text: '超新星爆炸。在臺灣白天也看得到，亮度可能接近半個月亮' },
    { at: 6.5, text: '它離我們約 550 光年，太遠了，不會傷害地球' },
    { at: 9.5, text: '幾個月後慢慢變暗，獵戶座少了一邊的肩膀' },
    { at: 14, text: '留下的碎片會擴散成像蟹狀星雲那樣的星雲' },
  ],
  ring: [
    { at: 0, text: '一顆和太陽差不多的恆星，穩定地燒了幾十億年' },
    { at: 2.5, text: '核心的氫用完，外層膨脹成紅巨星' },
    { at: 7, text: '外層一次又一次被吹散，往外飄' },
    { at: 12, text: '剩下又熱又小的核心，就是白矮星' },
    { at: 13.5, text: '白矮星的紫外線讓氣體發光，形成行星狀星雲' },
    { at: 17.5, text: '太陽大約 50 億年後也會走到這一步' },
  ],
  m13: [
    { at: 0, text: '宇宙早期，一團非常大的氣體' },
    { at: 3, text: '氣體快速收縮' },
    { at: 7.5, text: '大量恆星幾乎同時誕生' },
    { at: 9, text: '接著又誕生一批，成分和第一批不同' },
    { at: 11, text: '最重的藍色恆星很快就爆炸了' },
    { at: 14.5, text: '剩下的老恆星擠成密集的球，一直留到現在' },
  ],
}
FORM_STEPS.helix = FORM_STEPS.ring!
