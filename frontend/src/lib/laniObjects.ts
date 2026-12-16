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
  mpc?: number
  single?: boolean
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
  {
    id: 'm81',
    name: '波德星系',
    en: "Bode's Galaxy",
    kind: '旋渦星系',
    l: 142.09,
    b: 40.9,
    cz: -34,
    mpc: 3.62,
    inside: true,
    text: '波德星系在大熊座，用雙筒望遠鏡就看得到。它的重力正在拉扯旁邊的雪茄星系。',
    r: 0.3,
    color: '#cfd8ff',
    rank: 10,
    single: true,
    photos: [
      {
        file: 'm81',
        credit: 'NASA, ESA and the Hubble Heritage Team (STScI/AURA)',
        caption: '哈伯拍的波德星系。',
      },
    ],
  },
  {
    id: 'm82',
    name: '雪茄星系',
    en: 'Cigar Galaxy',
    kind: '星暴星系',
    l: 141.41,
    b: 40.57,
    cz: 203,
    mpc: 3.68,
    inside: true,
    text: '雪茄星系形成恆星的速度比銀河系快很多。大量氣體從中間往上下兩邊噴出去。',
    r: 0.3,
    color: '#ffc9a8',
    rank: 10,
    single: true,
    photos: [
      {
        file: 'm82',
        credit: 'NASA, ESA, and The Hubble Heritage Team (STScI/AURA)',
        caption: '哈伯拍的雪茄星系，紅色是往外噴的氫氣。',
      },
    ],
  },
  {
    id: 'm51',
    name: '渦狀星系',
    en: 'Whirlpool Galaxy',
    kind: '旋渦星系',
    l: 104.85,
    b: 68.56,
    cz: 600,
    mpc: 9.5,
    inside: true,
    text: '渦狀星系是第一個被看出有旋臂的星系。旁邊有一個小星系正在和它互相拉扯。',
    r: 0.3,
    color: '#cfd8ff',
    rank: 10,
    single: true,
    photos: [
      {
        file: 'm51',
        credit: 'NASA, ESA, S. Beckwith (STScI), and The Hubble Heritage Team (STScI/AURA)',
        caption: '哈伯拍的 M51 和旁邊的伴星系 NGC 5195。',
      },
    ],
  },
  {
    id: 'm101',
    name: '風車星系',
    en: 'Pinwheel Galaxy',
    kind: '旋渦星系',
    l: 102.04,
    b: 59.77,
    cz: 241,
    mpc: 6.4,
    inside: true,
    text: '風車星系比銀河系大，正面朝著我們。2011 年和 2023 年都有超新星在這裡爆發。',
    r: 0.3,
    color: '#cfd8ff',
    rank: 10,
    single: true,
    photos: [
      {
        file: 'm101',
        credit:
          'European Space Agency & NASA Acknowledgements: Project Investigators for the original Hubble data: K.D. Kuntz (GSFC), F. Bresolin (University of Hawaii), J. Trauger (JPL), J. Mould (NOAO), and Y.-H. Chu (University of Illinois, Urbana) Image processing: Davide De Martin (ESA/Hubble) CFHT image: Canada-France-Hawaii Telescope/J.-C. Cuillandre/Coelum NOAO image: George Jacoby, Bruce Bohannan, Mark Hanna/NOAO/AURA/NSF',
        caption: '哈伯拼接的風車星系。',
      },
    ],
  },
  {
    id: 'm104',
    name: '草帽星系',
    en: 'Sombrero Galaxy',
    kind: '旋渦星系',
    l: 298.46,
    b: 51.15,
    cz: 1024,
    mpc: 9.55,
    inside: true,
    text: '草帽星系幾乎是側面朝著我們。中間有一條很明顯的塵埃帶，看起來像一頂草帽。',
    r: 0.3,
    color: '#ffe2b8',
    rank: 10,
    single: true,
    photos: [
      {
        file: 'm104',
        credit: 'NASA/ESA and The Hubble Heritage Team (STScI/AURA)',
        caption: '哈伯拍的草帽星系。',
      },
    ],
  },
  {
    id: 'cena',
    name: '半人馬座 A',
    en: 'Centaurus A',
    kind: '橢圓星系',
    l: 309.52,
    b: 19.42,
    cz: 547,
    mpc: 3.68,
    inside: true,
    text: '半人馬座 A 是天空上最亮的電波星系之一。中心的黑洞往兩邊噴出很長的噴流。',
    r: 0.3,
    color: '#ffd9a8',
    rank: 10,
    single: true,
    photos: [
      {
        file: 'cena',
        credit: 'ESO',
        caption: 'ESO 曝光超過 50 小時的半人馬座 A。',
      },
      {
        file: 'cena-2',
        credit:
          'ESO/WFI (Optical); MPIfR/ESO/APEX/A.Weiss et al. (Submillimetre); NASA/CXC/CfA/R.Kraft et al. (X-ray)',
        caption: '橘色是次毫米波，藍色是 X 射線，可以看到中心黑洞噴出的噴流。',
      },
    ],
  },
  {
    id: 'm83',
    name: '南風車星系',
    en: 'Southern Pinwheel Galaxy',
    kind: '棒旋星系',
    l: 314.58,
    b: 31.97,
    cz: 513,
    mpc: 4.6,
    inside: true,
    text: '南風車星系是離我們最近的棒旋星系之一。這裡已經觀測到好幾顆超新星。',
    r: 0.3,
    color: '#cfd8ff',
    rank: 10,
    single: true,
    photos: [
      {
        file: 'm83',
        credit: 'ESO',
        caption: 'ESO 拍的南風車星系。',
      },
    ],
  },
  {
    id: 'ngc253',
    name: '玉夫座星系',
    en: 'Sculptor Galaxy',
    kind: '星暴星系',
    l: 97.36,
    b: -87.96,
    cz: 243,
    mpc: 3.5,
    inside: true,
    text: '玉夫座星系是天空上最亮的星系之一，用雙筒望遠鏡就看得到。它也是一個星暴星系。',
    r: 0.3,
    color: '#ffe2b8',
    rank: 10,
    single: true,
    photos: [
      {
        file: 'ngc253',
        credit: 'ESO',
        caption: 'ESO 拍的玉夫座星系。',
      },
    ],
  },
  {
    id: 'gw170817',
    name: 'GW170817',
    en: 'GW170817',
    kind: '中子星合併',
    l: 308.38,
    b: 39.29,
    cz: 2950,
    mpc: 40,
    inside: true,
    text: '2017 年 8 月 17 日，兩顆中子星在 NGC 4993 星系裡相撞，離地球約 1.3 億光年。這是第一次同時收到重力波和光，證實金和鉑這類重元素可以在這種碰撞裡產生。',
    r: 0.3,
    color: '#c9b6ff',
    rank: 10,
    single: true,
    photos: [
      {
        file: 'gw170817',
        credit:
          'NASA and ESA. Acknowledgment: A.J. Levan (U. Warwick), N.R. Tanvir (U. Leicester), and A. Fruchter and O. Fox (STScI)',
        caption: '哈伯拍的星系 NGC 4993。小框裡是合併後逐漸變暗的千新星。',
      },
    ],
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
export function laniPos(o: { l: number; b: number; cz: number; mpc?: number }) {
  if (!o.cz) return new THREE.Vector3()
  const g = unit(o.l, o.b)
  const d = o.mpc ? o.mpc * 0.75 : (o.cz + 369.82 * dot(g, CMB)) / 100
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
