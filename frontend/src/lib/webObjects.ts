// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'

// 位置用赤經赤緯和紅移。dist 有值時直接用，單位是億光年
export interface WebObject {
  id: string
  name: string
  en: string
  kind: string
  ra: number
  dec: number
  z: number
  dist?: number
  text: string
  color: string
  view: number
  facts?: [string, string][]
  photos?: { file: string; credit: string; caption: string }[]
  rank?: number
}

// 可觀測宇宙的半徑，單位是億光年
export const CMB_R = 457

export const WEB_OBJECTS: WebObject[] = [
  {
    id: 'here',
    name: '拉尼亞凱亞',
    en: 'Laniakea Supercluster',
    kind: '我們所在的超星系團',
    ra: 0,
    dec: 0,
    z: 0,
    text: '銀河系所在的超星系團，直徑約 5 億光年。在這個尺度只是中心的一小點。',
    color: '#ffd9a8',
    view: 30,
    photos: [
      {
        file: 'here',
        credit: '本站，資料來源 2MASS 紅移巡天和 Cosmicflows-4',
        caption: '本站用 2MASS 和 Cosmicflows-4 畫的拉尼亞凱亞。',
      },
    ],
    rank: 0,
  },
  {
    id: 'sloan',
    name: '史隆長城',
    en: 'Sloan Great Wall',
    kind: '星系長城',
    ra: 195,
    dec: 2,
    z: 0.073,
    text: '2003 年從史隆數位巡天的資料裡發現。長約 14 億光年，是附近最大的結構之一。',
    color: '#ffd9a8',
    view: 28,
    photos: [
      {
        file: 'sloan',
        credit: '本站，資料來源 DESI DR1',
        caption: '本站用 DESI 星系位置畫的史隆長城附近。',
      },
    ],
    rank: 1,
  },
  {
    id: 'bootes',
    name: '牧夫座空洞',
    en: 'Boötes Void',
    kind: '宇宙空洞',
    ra: 218,
    dec: 46,
    z: 0.052,
    text: '直徑約 3 億光年的空洞，裡面只找到幾十個星系。1981 年發現。',
    color: '#9fb6e8',
    view: 22,
    photos: [
      {
        file: 'bootes',
        credit: '本站，資料來源 DESI DR1',
        caption: '本站用 DESI 星系位置畫的牧夫座空洞附近。',
      },
    ],
    rank: 2,
  },
  {
    id: 'hcb',
    name: '武仙－北冕座長城',
    en: 'Hercules–Corona Borealis Great Wall',
    kind: '推論出來的結構',
    ra: 255,
    dec: 27.75,
    z: 1.85,
    text: '從伽瑪射線暴的分布推論出來的結構，長約 100 億光年。這裡看不到星系，只能標位置。它是不是真的存在，天文學家還在爭論。',
    color: '#8fb4ff',
    view: 140,
    photos: [
      {
        file: 'hcb',
        credit: '本站，資料來源 Quaia',
        caption: '本站用 Quaia 類星體位置畫的武仙－北冕座長城附近。',
      },
    ],
    facts: [['紅移', '1.6 到 2.1']],
    rank: 3,
  },
  {
    id: 'c3c273',
    name: '3C 273',
    en: '3C 273',
    kind: '類星體',
    ra: 187.2779,
    dec: 2.0524,
    z: 0.158,
    text: '3C 273 是 1963 年第一個被認出來的類星體，也是天空上最亮的類星體。用業餘望遠鏡就看得到一個小光點。',
    color: '#bfe0ff',
    view: 30,
    facts: [
      ['紅移', '0.158'],
      ['星座', '室女座'],
    ],
    rank: 10,
    photos: [
      {
        file: 'c3c273',
        credit: 'ESA/Hubble & NASA',
        caption: '哈伯拍的 3C 273，旁邊有一道噴流。',
      },
      {
        file: 'c3c273-2',
        credit: 'NASA, ESA, Bin Ren (Côte d’Azur Observatory)',
        caption: '遮住類星體的光後，看得到周圍的母星系。',
      },
    ],
  },
  {
    id: 'bullet',
    name: '子彈星系團',
    en: 'Bullet Cluster',
    kind: '星系團',
    ra: 104.658,
    dec: -55.95,
    z: 0.296,
    text: '子彈星系團是兩個星系團相撞後的樣子。氣體被撞得慢下來，暗物質卻直接穿過去，成為暗物質存在的重要證據。',
    color: '#ffd9a8',
    view: 40,
    facts: [
      ['紅移', '0.296'],
      ['星座', '船底座'],
    ],
    rank: 10,
    photos: [
      {
        file: 'bullet',
        credit:
          'X-ray: NASA/CXC/CfA/M.Markevitch et al.; Optical: NASA/STScI; Magellan/U.Arizona/D.Clowe et al.; Lensing Map: NASA/STScI; ESO WFI; Magellan/U.Arizona/D.Clowe et al.',
        caption: '粉紅色是熱氣體，藍色是用重力透鏡算出的質量分布。',
      },
    ],
  },
  {
    id: 'ton618',
    name: 'TON 618',
    en: 'TON 618',
    kind: '類星體',
    ra: 187.104,
    dec: 31.477,
    z: 2.219,
    text: 'TON 618 是一個非常亮的類星體。中心的黑洞大約是太陽的 400 億倍，是已知最大的黑洞之一。',
    color: '#bfe0ff',
    view: 140,
    facts: [
      ['紅移', '2.22'],
      ['黑洞質量', '太陽的約 400 億倍'],
    ],
    rank: 10,
    photos: [
      {
        file: 'ton618',
        credit:
          'Sloan Digital Sky Survey, Astrophysical Research Consortium at Apache Point Observatory',
        caption: '史隆數位巡天的影像，中間的亮點就是 TON 618。',
      },
    ],
  },
  {
    id: 'gnz11',
    name: 'GN-z11',
    en: 'GN-z11',
    kind: '遙遠的星系',
    ra: 189.106,
    dec: 62.242,
    z: 10.6,
    text: 'GN-z11 是 2016 年哈伯太空望遠鏡發現的遙遠星系。我們看到的是宇宙大約 4 億歲時的樣子。',
    color: '#ffb38a',
    view: 220,
    facts: [
      ['紅移', '10.6'],
      ['星座', '大熊座'],
    ],
    rank: 10,
    photos: [
      {
        file: 'gnz11',
        credit:
          'NASA, ESA, CSA, B. Robertson (UC Santa Cruz), B. Johnson (CfA), S. Tacchella (Cambridge), M. Rieke (University of Arizona), D. Eisenstein (CfA)',
        caption: '韋伯拍的 GOODS 北天區，放大框裡是 GN-z11。',
      },
      {
        file: 'gnz11-2',
        credit:
          'NASA, ESA, P. Oesch (Yale University), G. Brammer (STScI), P. van Dokkum (Yale University), and G. Illingworth (University of California, Santa Cruz)',
        caption: '2016 年哈伯找到 GN-z11 時的影像。',
      },
    ],
  },
  {
    id: 'jadesz14',
    name: 'JADES-GS-z14-0',
    en: 'JADES-GS-z14-0',
    kind: '遙遠的星系',
    ra: 53.0829,
    dec: -27.8556,
    z: 14.32,
    text: '2024 年韋伯太空望遠鏡確認的遙遠星系，公布時是已知最遠的星系。我們看到的是宇宙大約 3 億歲時的樣子。',
    color: '#ff9a7a',
    view: 220,
    facts: [
      ['紅移', '14.32'],
      ['星座', '天爐座'],
    ],
    rank: 10,
    photos: [
      {
        file: 'jadesz14',
        credit:
          'NASA, ESA, CSA, STScI, Brant Robertson (UC Santa Cruz), Ben Johnson (CfA), Sandro Tacchella (Cambridge), Phill Cargile (CfA)',
        caption: '韋伯拍的 JADES 天區，標出的就是 JADES-GS-z14-0。',
      },
    ],
  },
  {
    id: 'cmb',
    name: '宇宙微波背景',
    en: 'Cosmic Microwave Background',
    kind: '可觀測宇宙的邊界',
    ra: 0,
    dec: 90,
    z: 1089,
    dist: CMB_R,
    text: '宇宙誕生後約 38 萬年發出的光，這是我們能看到最遠的地方。可觀測宇宙的直徑約 930 億光年。類星體以外到這裡之間還沒有觀測資料。',
    color: '#7fc8ff',
    view: 1250,
    facts: [['直徑', '930 億光年']],
    photos: [
      {
        file: 'cmb',
        credit: 'NASA / WMAP Science Team',
        caption: 'WMAP 九年資料的全天微波背景。顏色是溫度的微小差異。',
      },
    ],
    rank: 4,
  },
]

export const WEB_OBJECT = new Map(WEB_OBJECTS.map((o) => [o.id, o]))

const deg = Math.PI / 180
const unit = (lon: number, lat: number): [number, number, number] => [
  Math.cos(lat * deg) * Math.cos(lon * deg),
  Math.cos(lat * deg) * Math.sin(lon * deg),
  Math.sin(lat * deg),
]
const dot = (a: number[], b: number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!
export const SGZ = unit(47.37, 6.32)
export const SGX = unit(137.37, 0)
export const SGY: [number, number, number] = [
  SGZ[1] * SGX[2] - SGZ[2] * SGX[1],
  SGZ[2] * SGX[0] - SGZ[0] * SGX[2],
  SGZ[0] * SGX[1] - SGZ[1] * SGX[0],
]
const EQ2GAL = [
  [-0.0548755604162154, -0.873437090234885, -0.483835015548713],
  [0.494109427875584, -0.444829629960011, 0.746982244497219],
  [-0.867666149019005, -0.198076373431201, 0.455983776175066],
]

// 共動距離，平坦 ΛCDM，H0 = 70，Ωm = 0.3。單位是億光年
export function comoving(z: number) {
  const n = 400
  const f = (x: number) => 1 / Math.sqrt(0.3 * (1 + x) ** 3 + 0.7)
  let s = 0
  for (let i = 0; i < n; i++) {
    const a = (z * i) / n
    const b = (z * (i + 1)) / n
    s += ((b - a) / 6) * (f(a) + 4 * f((a + b) / 2) + f(b))
  }
  return ((s * 299792.458) / 70) * 0.0326156
}

// webPos 回傳場景座標，單位是億光年，xz 是超星系平面
export function webPos(o: WebObject) {
  const d = o.dist ?? comoving(o.z)
  if (!d) return new THREE.Vector3()
  const e = unit(o.ra, o.dec)
  const g = EQ2GAL.map((r) => dot(r, e))
  return new THREE.Vector3(dot(g, SGX) * d, dot(g, SGZ) * d, -dot(g, SGY) * d)
}
