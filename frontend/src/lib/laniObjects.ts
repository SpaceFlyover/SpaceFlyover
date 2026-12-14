// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'

// 位置用銀道座標和日心紅移，和星系資料用同一套換算
export interface LaniObject {
  id: string
  name: string
  en: string
  kind: string
  l: number
  b: number
  cz: number
  inside: boolean
  text: string
  r: number
  color: string
  photos?: { file: string; credit: string; caption: string; by?: string }[]
  rank?: number
}

export const LANI_OBJECTS: LaniObject[] = [
  {
    id: 'mw',
    name: '銀河系',
    en: 'Milky Way',
    kind: '棒旋星系',
    l: 0,
    b: 0,
    cz: 0,
    inside: true,
    text: '我們所在的星系。位在拉尼亞凱亞的外圍。',
    r: 0.6,
    color: '#ffffff',
    photos: [
      {
        file: 'mw',
        credit: 'ESO/S. Brunier',
        caption: '從地球拍的銀河系盤面，中間是銀河中心的方向。',
      },
      {
        file: 'mw-2',
        credit: 'ESO/S. Guisard (www.eso.org/~sguisard)',
        caption: '從智利拍的銀河中心一帶。',
      },
      {
        file: 'mw-3',
        credit: 'ESO/VVV Survey/D. Minniti. Acknowledgement: Ignacio Toledo, Martin Kornmesser',
        caption: '用紅外線拍的銀河中心一帶。',
      },
      {
        file: 'mw-4',
        credit: 'ESO/B. Tafreshi (twanight.org)',
        caption: '阿塔卡瑪大型毫米波陣列上方的南天銀河。',
      },
    ],
    rank: -99,
  },
  {
    id: 'virgo',
    name: '室女座星系團',
    en: 'Virgo Cluster',
    kind: '星系團',
    l: 283.8,
    b: 74.4,
    cz: 1079,
    inside: true,
    text: '離我們最近的大型星系團，有上千個星系。本星系群也被它的重力往這邊拉。',
    r: 2.2,
    color: '#ffd9a8',
    photos: [
      {
        file: 'virgo',
        credit: 'Chris Mihos (Case Western Reserve University)/ESO',
        caption: '室女座星系團的中心，最大的那團是 M87。黑點是遮掉的亮星。',
      },
      {
        file: 'virgo-4',
        credit: 'ESA/Hubble & NASA, P. Cote et al.',
        caption: '室女座星系團裡的 M86。',
      },
      {
        file: 'virgo-5',
        credit: 'NASA & ESA',
        caption: 'NGC 4522 在星系團裡高速移動，氣體被往後推。',
      },
    ],
  },
  {
    id: 'm87',
    name: 'M87',
    en: 'Messier 87',
    kind: '橢圓星系',
    l: 283.78,
    b: 74.49,
    cz: 1079,
    inside: true,
    text: '室女座星系團中心最大的星系。中心的黑洞大約是 65 億個太陽重。2019 年事件視界望遠鏡公布了它的照片，這是第一張黑洞的照片。',
    r: 0.4,
    color: '#ffe7c4',
    photos: [
      {
        file: 'm87-1',
        credit: 'EHT Collaboration',
        caption: '2019 年公布的第一張黑洞照片。中間暗的地方是黑洞的影子。',
      },
      {
        file: 'm87-2',
        credit: 'EHT Collaboration',
        caption: '用偏振光看 M87 的黑洞。線條是黑洞旁邊磁場的方向。',
      },
      {
        file: 'm87-3',
        credit: 'R.-S. Lu (SHAO), E. Ros (MPIfR), S. Dagnello (NRAO/AUI/NSF)',
        caption: '黑洞的影子和噴流第一次出現在同一張照片裡。',
      },
      {
        file: 'm87-4',
        credit:
          'NASA, ESA, and the Hubble Heritage Team (STScI/AURA). Acknowledgment: P. Cote (Herzberg Institute of Astrophysics) and E. Baltz (Stanford University)',
        caption: '哈伯望遠鏡拍的 M87。伸出來的藍線是黑洞噴流。',
      },
      { file: 'm87-5', credit: 'ESO', caption: '超大望遠鏡拍的 M87。' },
    ],
    rank: 30,
  },
  {
    id: 'fornax',
    name: '天爐座星系團',
    en: 'Fornax Cluster',
    kind: '星系團',
    l: 236.7,
    b: -53.6,
    cz: 1379,
    inside: true,
    text: '在南天。一億光年內僅次於室女座的星系團。',
    r: 1,
    color: '#ffd9a8',
    photos: [
      {
        file: 'fornax',
        credit: 'ESO. Acknowledgement: Aniello Grado and Luca Limatola',
        caption: '天爐座星系團的中心。',
      },
      {
        file: 'fornax-2',
        credit: 'ESO/J. Emerson/VISTA. Acknowledgment: Cambridge Astronomical Survey Unit',
        caption: '用近紅外線拍的天爐座星系團。右下是 NGC 1365，左邊是 NGC 1399。',
      },
      {
        file: 'fornax-3',
        credit: 'ESO',
        caption: '天爐座星系團裡的 NGC 1316，右邊小的是 NGC 1317。',
      },
      { file: 'fornax-4', credit: 'ESO/P. Grosbøl', caption: '用紅外線拍的棒旋星系 NGC 1365。' },
      {
        file: 'fornax-5',
        credit: 'ESA/Hubble & NASA, J. Lee and the PHANGS-HST Team',
        caption: '哈伯望遠鏡近看 NGC 1317。',
      },
    ],
    rank: 10,
  },
  {
    id: 'centaurus',
    name: '半人馬座星系團',
    en: 'Centaurus Cluster',
    kind: '星系團',
    l: 302.4,
    b: 21.6,
    cz: 3418,
    inside: true,
    text: '和長蛇座星系團一起組成長蛇－半人馬座超星系團。',
    r: 1.5,
    color: '#ffd9a8',
    photos: [
      {
        file: 'centaurus',
        credit: 'NASA, ESA/Hubble, A. Fabian',
        caption: '星系團中心的 NGC 4696 和環繞它的塵埃絲。',
      },
      {
        file: 'centaurus-2',
        credit: 'ESA/Hubble and NASA',
        caption: '半人馬座星系團裡最大的星系 NGC 4696。',
      },
    ],
    rank: 10,
  },
  {
    id: 'hydra',
    name: '長蛇座星系團',
    en: 'Hydra Cluster',
    kind: '星系團',
    l: 269.6,
    b: 26.5,
    cz: 3777,
    inside: true,
    text: '和半人馬座星系團一起組成長蛇－半人馬座超星系團。',
    r: 1.5,
    color: '#ffd9a8',
    photos: [
      { file: 'hydra', credit: 'ESO/INAF/M. Spavone, E. Iodice', caption: '長蛇座星系團。' },
      {
        file: 'hydra-2',
        credit: 'ESO/INAF/M. Spavone, E. Iodice',
        caption: '長蛇座星系團裡最大的螺旋星系 NGC 3312。它的氣體正往外流。',
      },
    ],
    rank: 20,
  },
  {
    id: 'ga',
    name: '巨引源',
    en: 'Great Attractor',
    kind: '重力中心',
    l: 325.3,
    b: -7.3,
    cz: 4871,
    inside: true,
    text: '拉尼亞凱亞裡的星系大多往這裡流。它在銀河盤面的後方，被塵埃擋住，很難直接觀測。',
    r: 8,
    color: '#9fc8ff',
    photos: [
      {
        file: 'ga',
        credit: 'NASA, ESA. Acknowledgements: Ming Sun (UAH), and Serge Meunier',
        caption: '巨引源中心矩尺座星系團裡的 ESO 137-001。它的氣體被扯成藍色的尾巴。',
      },
      {
        file: 'ga-2',
        credit: 'ESA/Hubble & NASA',
        caption: '矩尺座星系團的一角。前面有很多銀河系的恆星。',
      },
      {
        file: 'ga-3',
        credit: 'ESO/M. Fumagalli',
        caption: '超大望遠鏡拍到 ESO 137-001 被扯出來的氣體。',
      },
      { file: 'ga-4', credit: 'ESO', caption: '巨引源方向的天空。白色的點大多是銀河系的恆星。' },
    ],
    rank: -10,
  },
  {
    id: 'perseus',
    name: '英仙座星系團',
    en: 'Perseus Cluster',
    kind: '星系團',
    l: 150.6,
    b: -13.3,
    cz: 5366,
    inside: false,
    text: '屬於英仙－雙魚座超星系團。那裡的星系往另一個方向流。',
    r: 2,
    color: '#9fb2e0',
    photos: [
      {
        file: 'perseus',
        credit:
          'ESA/Euclid/Euclid Consortium/NASA, image processing by J.-C. Cuillandre (CEA Paris-Saclay), G. Anselmi',
        caption: '歐幾里得太空望遠鏡拍的英仙座星系團。',
      },
      {
        file: 'perseus-2',
        credit: 'NASA, ESA and Andy Fabian (University of Cambridge, UK)',
        caption: '英仙座星系團中心的 NGC 1275。紅色的細絲是低溫氣體。',
      },
      {
        file: 'perseus-4',
        credit: 'ESA/Hubble & NASA, W. Harris. Acknowledgement: L. Shatz',
        caption: '英仙座星系團裡的兩個大星系。',
      },
    ],
    rank: 10,
  },
  {
    id: 'coma',
    name: '后髮座星系團',
    en: 'Coma Cluster',
    kind: '星系團',
    l: 58.1,
    b: 88.0,
    cz: 6925,
    inside: false,
    text: '屬於后髮座超星系團，有上千個星系。',
    r: 2.5,
    color: '#9fb2e0',
    photos: [
      {
        file: 'coma',
        credit: 'ESA/Hubble & NASA; D. Carter (LJMU). Acknowledgement: Nick Rose',
        caption: '后髮座星系團裡的幾個成員星系。',
      },
      {
        file: 'coma-2',
        credit: 'NASA, ESA, J. Mack, and J. Madrid et al.',
        caption: '后髮座星系團的中心。周圍的小光點是球狀星團。',
      },
      {
        file: 'coma-3',
        credit: 'NASA, ESA and K. Cook (Lawrence Livermore National Laboratory, USA)',
        caption: '后髮座星系團裡的螺旋星系 NGC 4921。',
      },
    ],
    rank: 10,
  },
  {
    id: 'shapley',
    name: '夏普利超星系團',
    en: 'Shapley Supercluster',
    kind: '超星系團',
    l: 311.8,
    b: 30.7,
    cz: 14300,
    inside: false,
    text: '附近宇宙質量最大的結構之一。拉尼亞凱亞整體也被它往這個方向拉。',
    r: 15,
    color: '#9fb2e0',
    photos: [
      {
        file: 'shapley-2',
        credit: 'Judy Schmidt，哈伯望遠鏡資料 (NASA/ESA)，CC BY 2.0',
        caption: '夏普利超星系團核心的一小塊，在 Abell 3558 星系團附近。',
      },
      {
        file: 'shapley',
        by: '繪圖',
        credit: '本站，資料來自 2MASS 紅移巡天',
        caption: '2MRS 裡夏普利超星系團的 127 個星系。這不是照片。格線每格 2 度。',
      },
    ],
    rank: 0,
  },
]

export const LANI_OBJECT = new Map(LANI_OBJECTS.map((o) => [o.id, o]))

const deg = Math.PI / 180
const unit = (l: number, b: number): [number, number, number] => [
  Math.cos(b * deg) * Math.cos(l * deg),
  Math.cos(b * deg) * Math.sin(l * deg),
  Math.sin(b * deg),
]
const dot = (a: number[], b: number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!
const SGZ = unit(47.37, 6.32)
const SGX = unit(137.37, 0)
const SGY: [number, number, number] = [
  SGZ[1] * SGX[2] - SGZ[2] * SGX[1],
  SGZ[2] * SGX[0] - SGZ[0] * SGX[2],
  SGZ[0] * SGX[1] - SGZ[1] * SGX[0],
]
const CMB = unit(264.021, 48.253)
const EQ2GAL = [
  [-0.0548755604162154, -0.873437090234885, -0.483835015548713],
  [0.494109427875584, -0.444829629960011, 0.746982244497219],
  [-0.867666149019005, -0.198076373431201, 0.455983776175066],
]

// laniPos 回傳場景座標，單位是 Mpc/h，xz 是超星系平面
export function laniPos(o: { l: number; b: number; cz: number }) {
  if (!o.cz) return new THREE.Vector3()
  const g = unit(o.l, o.b)
  const d = (o.cz + 369.82 * dot(g, CMB)) / 100
  return new THREE.Vector3(dot(g, SGX) * d, dot(g, SGZ) * d, -dot(g, SGY) * d)
}

// 場景座標換回赤經赤緯，單位是度
export function laniRaDec(p: THREE.Vector3) {
  const [x, y, z] = [p.x, -p.z, p.y]
  const g = [0, 1, 2].map((i) => x * SGX[i]! + y * SGY[i]! + z * SGZ[i]!)
  const e = [0, 1, 2].map(
    (i) => EQ2GAL[0]![i]! * g[0]! + EQ2GAL[1]![i]! * g[1]! + EQ2GAL[2]![i]! * g[2]!,
  )
  const r = Math.hypot(e[0]!, e[1]!, e[2]!)
  const ra = (Math.atan2(e[1]!, e[0]!) / deg + 360) % 360
  return { ra, dec: Math.asin(e[2]! / r) / deg }
}

// 一個場景單位換成光年。哈伯常數用 75
export const LY_PER_UNIT = 4.349e6
