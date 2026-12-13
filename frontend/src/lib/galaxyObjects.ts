// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { t } from '../i18n'
import { bigNum } from '../i18n/units'
import { ARMS, ARM_PERIOD, R0_LY, SUN_PERIOD, armRadius } from './milkyWay'

export type GalaxyGroup = 'main' | 'nebula' | 'arm'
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

export const GALAXY_OBJECTS: GalaxyObject[] = [...BODIES, ...ARM_OBJECTS]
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
      credit: 'NASA/ESA Hubble ACS; Tammy Smecker-Hane et al. & Melina Thévenot',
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
}

export function galaxyPhotos(id: string): { url: string; credit: string; caption: string }[] {
  const own = GALAXY_OBJECT.get(id)?.photo
  const key = id.startsWith('arm-') ? 'arm' : id
  return [...(own ? [own] : []), ...(EXTRA_PHOTOS[key] ?? [])].flatMap((p) => {
    const url = photos[`../assets/galaxy/photo-${p.file}.webp`]
    return url ? [{ url, credit: p.credit, caption: p.caption }] : []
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
  m13: [
    { at: 0, text: '宇宙早期，一團非常大的氣體' },
    { at: 3, text: '氣體快速收縮' },
    { at: 7.5, text: '大量恆星幾乎同時誕生' },
    { at: 9, text: '接著又誕生一批，成分和第一批不同' },
    { at: 11, text: '最重的藍色恆星很快就爆炸了' },
    { at: 14.5, text: '剩下的老恆星擠成密集的球，一直留到現在' },
  ],
}
