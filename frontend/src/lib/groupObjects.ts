// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { GALAXY_OBJECT } from './galaxyObjects'

export type GroupTab = 'big' | 'dwarf'

// Shape 是星系的外形。r 是半徑，光年。incl 是傾角，pa 是長軸的位置角，都是度
export interface Shape {
  type: 'spiral' | 'barred' | 'irregular' | 'spheroid'
  r: number
  incl: number
  pa: number
  pitch?: number
  flat?: number
  bar?: number
}

// 矮星系的大小約是半光半徑的兩倍，扁率和位置角取自 McConnachie 2012
const ball = (r: number, ell: number, pa: number): Shape => ({
  type: 'spheroid',
  r,
  incl: 90,
  pa,
  flat: 1 - ell,
})
const DWARF_SHAPE: Record<string, Shape> = {
  sgr: ball(16_900, 0.64, 102),
  umi: ball(1_200, 0.56, 50),
  dra: ball(1_450, 0.31, 89),
  scl: ball(1_850, 0.32, 99),
  car: ball(1_650, 0.33, 65),
  fnx: ball(4_650, 0.3, 41),
  leo1: ball(1_650, 0.21, 79),
  ngc6822: { type: 'irregular', r: 3_500, incl: 50, pa: 10 },
  ic1613: { type: 'irregular', r: 5_000, incl: 40, pa: 58 },
  m32: ball(3_200, 0.25, 170),
  m110: ball(8_500, 0.43, 170),
  wlm: { type: 'irregular', r: 4_000, incl: 74, pa: 181 },
}

export interface GroupObject {
  id: string
  name: string
  en: string
  kind: string
  group: GroupTab
  color: string
  facts: [string, string][]
  text: string[]
  shape?: Shape
}

const DIST: Record<string, string> = {
  m31: '250 萬光年',
  m33: '273 萬光年',
  sgr: '7 萬光年',
  umi: '20 萬光年',
  dra: '26 萬光年',
  scl: '29 萬光年',
  car: '33 萬光年',
  fnx: '46 萬光年',
  leo1: '82 萬光年',
  ngc6822: '160 萬光年',
  ic1613: '240 萬光年',
  m32: '249 萬光年',
  m110: '269 萬光年',
  wlm: '300 萬光年',
}

const fromGalaxy = (id: string, shape: Shape): GroupObject => {
  const o = GALAXY_OBJECT.get(id)!
  return {
    id,
    name: o.name,
    en: o.en,
    kind: o.kind,
    group: 'big',
    color: o.color,
    facts: o.facts,
    text: o.text,
    shape,
  }
}

const dwarf = (
  id: string,
  name: string,
  en: string,
  kind: string,
  found: string,
  text: string,
  color = '#d9c7ff',
): GroupObject => ({
  id,
  name,
  en,
  kind,
  group: 'dwarf',
  color,
  facts: [
    ['離太陽', DIST[id]!],
    ['發現', found],
  ],
  text: [text],
  shape: DWARF_SHAPE[id],
})

// 傾角和位置角：仙女座 Walterbos 和 Kennicutt 1987，大麥哲倫雲 van der Marel 和 Kallivayalil 2014，三角座用常見的值
// 小麥哲倫雲形狀不規則，方向只是示意
export const GROUP_OBJECTS: GroupObject[] = [
  {
    id: 'mw',
    name: '銀河系',
    en: 'Milky Way',
    kind: '棒旋星系',
    group: 'big',
    color: '#ffe2b0',
    facts: [
      ['直徑', '約 8.7 萬光年'],
      ['恆星', '1,000 到 4,000 億顆'],
    ],
    text: ['我們住在這裡。', '本星系群裡第二大的星系。'],
  },
  {
    id: 'm31',
    name: '仙女座星系',
    en: 'Andromeda Galaxy · M31',
    kind: '旋渦星系',
    group: 'big',
    color: '#fff0d8',
    facts: [
      ['離太陽', DIST.m31!],
      ['直徑', '約 15 萬光年'],
      ['恆星', '約 1 兆顆'],
    ],
    text: ['本星系群最大的星系。很暗的地方肉眼看得到。', '它可能在 45 億年後和銀河系相撞。'],
    shape: { type: 'spiral', r: 76_000, incl: 77, pa: 38 },
  },
  {
    id: 'm33',
    name: '三角座星系',
    en: 'Triangulum Galaxy · M33',
    kind: '旋渦星系',
    group: 'big',
    color: '#cfe0ff',
    facts: [
      ['離太陽', DIST.m33!],
      ['直徑', '約 6.1 萬光年'],
      ['恆星', '約 400 億顆'],
    ],
    text: ['本星系群裡第三大的星系。', '它可能繞著仙女座星系轉。'],
    shape: { type: 'spiral', r: 30_500, incl: 55, pa: 23, pitch: 0.6 },
  },
  fromGalaxy('lmc', { type: 'barred', r: 16_000, incl: 34, pa: 139 }),
  fromGalaxy('smc', { type: 'irregular', r: 9_500, incl: 65, pa: 45 }),
  dwarf(
    'sgr',
    '人馬座矮橢球星系',
    'Sagittarius Dwarf',
    '矮橢球星系',
    '1994 年',
    '它正被銀河系的重力扯開，拉成一條繞著銀河系的星流。',
  ),
  dwarf(
    'umi',
    '小熊座矮星系',
    'Ursa Minor Dwarf',
    '矮橢球星系',
    '1954 年',
    '裡面幾乎都是很老的恆星。',
  ),
  dwarf(
    'dra',
    '天龍座矮星系',
    'Draco Dwarf',
    '矮橢球星系',
    '1954 年',
    '很暗。它的質量大多是暗物質。',
  ),
  dwarf(
    'scl',
    '玉夫座矮星系',
    'Sculptor Dwarf',
    '矮橢球星系',
    '1937 年',
    '第一個被發現的矮橢球星系。',
  ),
  dwarf(
    'car',
    '船底座矮星系',
    'Carina Dwarf',
    '矮橢球星系',
    '1977 年',
    '裡面的恆星分好幾批誕生，中間停了很久。',
  ),
  dwarf(
    'fnx',
    '天爐座矮星系',
    'Fornax Dwarf',
    '矮橢球星系',
    '1938 年',
    '它有好幾個自己的球狀星團。',
  ),
  dwarf(
    'leo1',
    '獅子座 I',
    'Leo I',
    '矮橢球星系',
    '1950 年',
    '它離軒轅十四很近，常被這顆亮星的光蓋住。',
  ),
  dwarf(
    'ngc6822',
    '巴納德星系',
    "Barnard's Galaxy · NGC 6822",
    '不規則星系',
    '1884 年',
    '形狀不規則，裡面還在誕生恆星。',
    '#cfe0ff',
  ),
  dwarf(
    'ic1613',
    'IC 1613',
    'IC 1613',
    '不規則星系',
    '1906 年',
    '形狀不規則，裡面有年輕的恆星。',
    '#cfe0ff',
  ),
  dwarf(
    'm32',
    'M32',
    'M32',
    '矮橢圓星系',
    '1749 年',
    '仙女座星系的衛星，很小但恆星很密。',
    '#ffe6c2',
  ),
  dwarf('m110', 'M110', 'M110 · NGC 205', '矮橢圓星系', '1773 年', '仙女座星系的衛星。', '#ffe6c2'),
  dwarf(
    'wlm',
    'WLM',
    'Wolf–Lundmark–Melotte',
    '不規則星系',
    '1909 年',
    '在本星系群的邊緣，附近幾乎沒有別的星系。',
    '#cfe0ff',
  ),
]

export const GROUP_OBJECT = new Map(GROUP_OBJECTS.map((o) => [o.id, o]))
export const GROUP_BY_NAME = new Map(GROUP_OBJECTS.map((o) => [o.name, o]))
