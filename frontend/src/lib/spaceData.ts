// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

export type Scale = 'sky' | 'earth' | 'solar' | 'stars' | 'galaxy' | 'group' | 'lani' | 'web'

export const SCALES: { id: Scale; label: string }[] = [
  { id: 'sky', label: '傳統星空' },
  { id: 'earth', label: '地球' },
  { id: 'solar', label: '太陽系' },
  { id: 'stars', label: '近鄰恆星' },
  { id: 'galaxy', label: '銀河系' },
  { id: 'group', label: '本星系群' },
  { id: 'lani', label: '拉尼亞凱亞超星系團' },
  { id: 'web', label: '可觀測宇宙' },
]

// 行星的平均軌道根數，J2000 的值和每世紀變化量。a 是天文單位，角度是度
// 出處：E. M. Standish, Keplerian Elements for Approximate Positions of the Major Planets, JPL
export interface Planet {
  name: string
  color: string
  radiusKm: number
  el: [number, number, number, number, number, number]
  rate: [number, number, number, number, number, number]
  // tp 是雙曲線軌道通過近日點的儒略日，只有星際天體有
  tp?: number
}

export const PLANETS: Planet[] = [
  {
    name: '水星',
    color: '#b7a99a',
    radiusKm: 2440,
    el: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593],
    rate: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  },
  {
    name: '金星',
    color: '#e8cf9a',
    radiusKm: 6052,
    el: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
    rate: [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  },
  {
    name: '地球',
    color: '#5c9cff',
    radiusKm: 6371,
    el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    rate: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  },
  {
    name: '火星',
    color: '#d9714b',
    radiusKm: 3390,
    el: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    rate: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  },
  {
    name: '木星',
    color: '#d8b48a',
    radiusKm: 69911,
    el: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    rate: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  },
  {
    name: '土星',
    color: '#e6d39c',
    radiusKm: 58232,
    el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    rate: [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  },
  {
    name: '天王星',
    color: '#9fdde6',
    radiusKm: 25362,
    el: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503],
    rate: [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  },
  {
    name: '海王星',
    color: '#5f86e8',
    radiusKm: 24622,
    el: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
    rate: [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.01262724],
  },
]

const D = Math.PI / 180

// planetXYZ 回傳行星在黃道座標的位置，單位是天文單位。M 是平近點角
// 雙曲線軌道的 el[0] 是近日距
export function planetXYZ(p: Planet, t: number, meanAnomaly?: number): [number, number, number] {
  const T = (t / 86400_000 + 2440587.5 - 2451545) / 36525
  const [a, e, I, L, w, O] = p.el.map((v, k) => v + p.rate[k]! * T) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ]
  let xp: number
  let yp: number
  if (e >= 1) {
    const q = a
    const A = q / (e - 1)
    let H: number
    if (meanAnomaly !== undefined) {
      H = (meanAnomaly / 180) * Math.acosh((1 + 12 / A) / e)
    } else {
      const M = (0.01720209895 / Math.sqrt(A * A * A)) * (t / 86400_000 + 2440587.5 - p.tp!)
      H = Math.asinh(M / e)
      for (let k = 0; k < 50; k++) {
        const d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1)
        H -= d
        if (Math.abs(d) < 1e-12) break
      }
    }
    xp = A * (e - Math.cosh(H))
    yp = A * Math.sqrt(e * e - 1) * Math.sinh(H)
  } else {
    let M = meanAnomaly ?? ((((L - w) % 360) + 540) % 360) - 180
    M *= D
    let E = M + 0.85 * e * Math.sign(Math.sin(M))
    for (let k = 0; k < 30; k++) {
      const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
      E -= d
      if (Math.abs(d) < 1e-12) break
    }
    xp = a * (Math.cos(E) - e)
    yp = a * Math.sqrt(1 - e * e) * Math.sin(E)
  }
  const om = (w - O) * D
  const o = O * D
  const i = I * D
  const co = Math.cos(om)
  const so = Math.sin(om)
  const cO = Math.cos(o)
  const sO = Math.sin(o)
  const ci = Math.cos(i)
  const si = Math.sin(i)
  return [
    (co * cO - so * sO * ci) * xp + (-so * cO - co * sO * ci) * yp,
    (co * sO + so * cO * ci) * xp + (-so * sO + co * cO * ci) * yp,
    so * si * xp + co * si * yp,
  ]
}

// 距離太陽最近的恆星和幾顆亮星。ra、dec 是度，dist 是光年
export interface Star {
  name: string
  ra: number
  dec: number
  dist: number
  color: string
  v?: [number, number, number]
  id?: string
  en?: string
  spec?: string
  mag?: number
  comp?: { name: string; spec: string; mag: number; mass?: string }[]
  apart?: boolean
  planets?: number
  rad?: number
  mass?: number
  flat?: number
  planetNote?: string
  text?: string[]
}

export function closest(s: Star): { years: number; dist: number } {
  if (!s.v) return { years: 0, dist: s.dist }
  const r = s.ra * (Math.PI / 180)
  const d = s.dec * (Math.PI / 180)
  const p = [
    s.dist * Math.cos(d) * Math.cos(r),
    s.dist * Math.cos(d) * Math.sin(r),
    s.dist * Math.sin(d),
  ]
  const v = s.v
  const vv = v[0] * v[0] + v[1] * v[1] + v[2] * v[2]
  const t = vv ? -(p[0]! * v[0] + p[1]! * v[1] + p[2]! * v[2]) / vv : 0
  if (t <= 0) return { years: 0, dist: s.dist }
  const q = p.map((x, i) => x + v[i]! * t)
  return { years: t * 1e6, dist: Math.hypot(q[0]!, q[1]!, q[2]!) }
}

// starAt 回傳 years 年後的位置。v 是每百萬年移動的光年數，赤道座標 x y z，取自 HYG 星表
export function starAt(s: Star, years: number): { ra: number; dec: number; dist: number } {
  if (!s.v || !years) return s
  const r = s.ra * (Math.PI / 180)
  const d = s.dec * (Math.PI / 180)
  const k = years / 1e6
  const x = s.dist * Math.cos(d) * Math.cos(r) + s.v[0] * k
  const y = s.dist * Math.cos(d) * Math.sin(r) + s.v[1] * k
  const z = s.dist * Math.sin(d) + s.v[2] * k
  const dist = Math.hypot(x, y, z)
  return {
    ra: (Math.atan2(y, x) * 180) / Math.PI,
    dec: (Math.asin(z / dist) * 180) / Math.PI,
    dist,
  }
}

export const NEAR_STARS: Star[] = [
  {
    name: '比鄰星',
    ra: 217.43,
    dec: -62.68,
    dist: 4.24,
    color: '#ff9b6b',
    v: [-38.7, 67.8, 54.6],
    id: 'proxima',
    mass: 0.1221,
    rad: 0.162,
    en: 'Proxima Centauri',
    spec: 'M5.5V',
    mag: 11.09,
    planets: 2,
    text: ['比鄰星是離太陽最近的恆星。', '它繞著南門二 A 和 B 轉，三顆星是一個系統。'],
  },
  {
    name: '南門二',
    ra: 219.9,
    dec: -60.83,
    dist: 4.37,
    color: '#fff1d6',
    v: [-23.5, 80.8, 81.2],
    id: 'alpha-cen',
    mass: 1.0788,
    rad: 1.223,
    en: 'Alpha Centauri',
    spec: 'G2V',
    mag: 0.01,
    comp: [{ name: '南門二 B', spec: 'K1V', mag: 1.34, mass: '太陽的 0.91 倍' }],
    text: ['南門二是兩顆和太陽很像的恆星互相繞轉。', '在臺灣南部，可以在南方低空看到它。'],
  },
  {
    name: '巴納德星',
    ra: 269.45,
    dec: 4.69,
    dist: 5.96,
    color: '#ff9b6b',
    v: [-19.3, 392.7, 257.3],
    id: 'barnard',
    mass: 0.1602,
    rad: 0.1937,
    en: "Barnard's Star",
    spec: 'M4.0V',
    mag: 9.53,
    planets: 4,
    text: ['巴納德星是天上移動最快的恆星，每年移動約 10.3 角秒。'],
  },
  {
    name: '沃夫 359',
    ra: 164.12,
    dec: 7.01,
    dist: 7.86,
    color: '#ff8a5c',
    v: [-14.1, 154.2, -96.6],
    id: 'wolf359',
    mass: 0.11,
    rad: 0.144,
    en: 'Wolf 359',
    spec: 'M6.0V',
    mag: 13.44,
    text: ['沃夫 359 是很暗的紅矮星，常常會閃焰。'],
  },
  {
    name: '拉蘭德 21185',
    ra: 165.83,
    dec: 35.97,
    dist: 8.31,
    color: '#ffab7a',
    v: [117.0, -5.4, -320.5],
    id: 'lalande21185',
    mass: 0.389,
    rad: 0.392,
    en: 'Lalande 21185',
    spec: 'M2.0V',
    mag: 7.47,
    planets: 2,
    text: ['拉蘭德 21185 是北天最亮的紅矮星，用小望遠鏡就看得到。'],
  },
  {
    name: '天狼星',
    ra: 101.29,
    dec: -16.72,
    dist: 8.6,
    color: '#cfe0ff',
    v: [31.1, -39.4, -39.8],
    id: 'sirius',
    mass: 2.063,
    rad: 1.7144,
    en: 'Sirius',
    spec: 'A1V',
    mag: -1.46,
    comp: [{ name: '天狼星 B', spec: '白矮星', mag: 8.44, mass: '太陽的 1.02 倍' }],
    text: ['天狼星是夜空中最亮的恆星。', '它的伴星天狼星 B 是一顆白矮星。'],
  },
  {
    name: '鯨魚座 UV',
    ra: 24.75,
    dec: -17.95,
    dist: 8.73,
    color: '#ff8a5c',
    v: [32.6, 166.5, -7.7],
    id: 'uv-ceti',
    mass: 0.1229,
    rad: 0.165,
    en: 'Luyten 726-8',
    spec: 'M5.5V',
    mag: 12.54,
    comp: [{ name: '鯨魚座 UV B', spec: 'M6.0V', mag: 12.99, mass: '太陽的 0.12 倍' }],
    text: ['鯨魚座 UV 是兩顆紅矮星組成的雙星。', '其中一顆是有名的閃焰星，幾分鐘內就會突然變亮。'],
  },
  {
    name: '羅斯 154',
    ra: 282.45,
    dec: -23.84,
    dist: 9.69,
    color: '#ff9b6b',
    v: [20.5, 46.1, 8.1],
    id: 'ross154',
    mass: 0.177,
    rad: 0.2,
    en: 'Ross 154',
    spec: 'M3.5V',
    mag: 10.43,
    text: ['羅斯 154 在人馬座，是一顆會閃焰的紅矮星。'],
  },
  {
    name: '羅斯 248',
    ra: 355.48,
    dec: 44.18,
    dist: 10.3,
    color: '#ff9b6b',
    v: [-128.9, 14.4, -238.4],
    id: 'ross248',
    mass: 0.145,
    rad: 0.19,
    en: 'Ross 248',
    spec: 'M5.5V',
    mag: 12.29,
    text: ['羅斯 248 正在接近太陽。', '大約 3.6 萬年後，它會成為離太陽最近的恆星。'],
  },
  {
    name: '天苑四',
    ra: 53.23,
    dec: -9.46,
    dist: 10.5,
    color: '#ffd2a1',
    v: [73.2, 14.9, -8.3],
    id: 'eps-eri',
    mass: 0.82,
    rad: 0.742,
    en: 'Epsilon Eridani',
    spec: 'K2V',
    mag: 3.73,
    planets: 1,
    text: ['天苑四是一顆比太陽年輕的橙色恆星，周圍有塵埃盤。'],
  },
  {
    name: '拉卡伊 9352',
    ra: 346.47,
    dec: -35.85,
    dist: 10.7,
    color: '#ffab7a',
    v: [146.2, 325.3, 37.1],
    id: 'lacaille9352',
    mass: 0.479,
    rad: 0.474,
    en: 'Lacaille 9352',
    spec: 'M0.5V',
    mag: 7.34,
    planets: 4,
    text: ['拉卡伊 9352 是南天的紅矮星，在天上移動得很快。'],
  },
  {
    name: '羅斯 128',
    ra: 176.94,
    dec: 0.8,
    dist: 11,
    color: '#ff9b6b',
    v: [100.9, -37.6, -66.1],
    id: 'ross128',
    mass: 0.176,
    rad: 0.198,
    en: 'Ross 128',
    spec: 'M4.0V',
    mag: 11.13,
    planets: 1,
    text: ['羅斯 128 是一顆很少閃焰的紅矮星。', '它的行星羅斯 128 b 大小接近地球。'],
  },
  {
    name: '寶瓶座 EZ',
    ra: 339.64,
    dec: -15.3,
    dist: 11.1,
    color: '#ff8a5c',
    v: [-107.0, 175.1, 168.6],
    id: 'ez-aqr',
    mass: 0.1216,
    rad: 0.175,
    en: 'EZ Aquarii',
    spec: 'M5.0V',
    mag: 11.11,
    comp: [
      { name: '寶瓶座 EZ B', spec: '紅矮星', mag: 13.27, mass: '太陽的 0.11 倍' },
      { name: '寶瓶座 EZ C', spec: '紅矮星', mag: 14.03, mass: '太陽的 0.096 倍' },
    ],
    text: ['寶瓶座 EZ 是三顆紅矮星組成的三合星。'],
  },
  {
    name: '南河三',
    ra: 114.83,
    dec: 5.22,
    dist: 11.4,
    color: '#fff6e8',
    v: [33.1, 21.0, -56.3],
    id: 'procyon',
    mass: 1.478,
    rad: 2.043,
    en: 'Procyon',
    spec: 'F5IV-V',
    mag: 0.38,
    comp: [{ name: '南河三 B', spec: '白矮星', mag: 10.7, mass: '太陽的 0.59 倍' }],
    text: ['南河三是夜空中第八亮的恆星。', '它和天狼星、參宿四組成冬季大三角。'],
  },
  {
    name: '天鵝座 61',
    ra: 316.73,
    dec: 38.75,
    dist: 11.4,
    color: '#ffc28a',
    v: [-45.2, 354.7, 1.4],
    id: '61-cyg',
    mass: 0.6771,
    rad: 0.667,
    en: '61 Cygni',
    spec: 'K5.0V',
    mag: 5.21,
    comp: [{ name: '天鵝座 61 B', spec: 'K7.0V', mag: 6.03, mass: '太陽的 0.63 倍' }],
    text: ['天鵝座 61 是第一顆量出距離的恆星。', '1838 年由貝塞爾量出。'],
  },
  {
    name: '斯特魯維 2398',
    ra: 280.69,
    dec: 59.63,
    dist: 11.5,
    color: '#ff9b6b',
    v: [-90.1, 73.6, 49.1],
    id: 'struve2398',
    mass: 0.33,
    rad: 0.351,
    en: 'Struve 2398',
    spec: 'M3.0V',
    mag: 8.9,
    comp: [{ name: '斯特魯維 2398 B', spec: 'M3.5V', mag: 9.69, mass: '太陽的 0.25 倍' }],
    planets: 2,
    planetNote: '兩顆星各有一顆',
    text: ['斯特魯維 2398 是兩顆紅矮星組成的雙星，在天龍座。'],
  },
  {
    name: '格魯姆布里奇 34',
    ra: 4.6,
    dec: 44.02,
    dist: 11.6,
    color: '#ff9b6b',
    v: [-2.1, 162.8, 43.0],
    id: 'groombridge34',
    mass: 0.393,
    rad: 0.385,
    en: 'Groombridge 34',
    spec: 'M1.5V',
    mag: 8.08,
    comp: [{ name: '格魯姆布里奇 34 B', spec: 'M3.5V', mag: 11.06, mass: '太陽的 0.15 倍' }],
    planets: 2,
    text: ['格魯姆布里奇 34 是兩顆紅矮星組成的雙星，在仙女座。'],
  },
  {
    name: '巨蟹座 DX',
    ra: 127.45,
    dec: 26.78,
    dist: 11.8,
    color: '#ff8a5c',
    v: [51.5, 40.3, -38.3],
    id: 'dx-cnc',
    mass: 0.106,
    rad: 0.1235,
    en: 'DX Cancri',
    spec: 'M6.5V',
    mag: 14.78,
    text: ['巨蟹座 DX 是很暗的紅矮星，要用望遠鏡才看得到。'],
  },
  {
    name: '天倉五',
    ra: 26.02,
    dec: -15.94,
    dist: 11.9,
    color: '#ffe3b8',
    v: [6.8, -107.3, 63.0],
    id: 'tau-ceti',
    mass: 0.8,
    rad: 0.801,
    en: 'Tau Ceti',
    spec: 'G8.5V',
    mag: 3.49,
    planets: 3,
    planetNote: '還有爭議',
    text: ['天倉五和太陽很像，但比太陽小一點，也暗一點。'],
  },
  {
    name: '印第安座 ε',
    ra: 330.84,
    dec: -56.79,
    dist: 11.9,
    color: '#ffc28a',
    v: [-60.1, 293.3, 33.1],
    id: 'eps-ind',
    mass: 0.782,
    rad: 0.713,
    en: 'Epsilon Indi',
    spec: 'K5V',
    mag: 4.69,
    comp: [
      { name: '印第安座 ε Ba', spec: '棕矮星', mag: 99, mass: '木星的 67 倍' },
      { name: '印第安座 ε Bb', spec: '棕矮星', mag: 99, mass: '木星的 53 倍' },
    ],
    planets: 1,
    text: ['印第安座 ε 旁邊有兩顆互相繞轉的棕矮星。', '2024 年韋伯太空望遠鏡直接拍到它的行星。'],
  },
  {
    name: '河鼓二',
    ra: 297.7,
    dec: 8.87,
    dist: 16.7,
    color: '#f4f7ff',
    v: [-3.7, 100.7, 17.5],
    id: 'altair',
    mass: 1.86,
    rad: 2.008,
    flat: 0.78,
    en: 'Altair',
    spec: 'A7V',
    mag: 0.76,
    text: ['河鼓二就是牛郎星，是夏季大三角之一。', '它自轉很快，形狀被甩成扁的。'],
  },
  {
    name: '織女一',
    ra: 279.23,
    dec: 38.78,
    dist: 25,
    color: '#dfe8ff',
    v: [15.5, 56.6, 1.9],
    id: 'vega',
    mass: 2.15,
    rad: 2.726,
    flat: 0.89,
    en: 'Vega',
    spec: 'A0V',
    mag: 0.03,
    text: ['織女一就是織女星，是夏季大三角之一。', '大約 1.2 萬年後，它會成為北極星。'],
  },
  {
    name: '北落師門',
    ra: 344.41,
    dec: -29.62,
    dist: 25.1,
    color: '#e6eeff',
    v: [18.3, 36.5, -27.4],
    id: 'fomalhaut',
    mass: 1.92,
    rad: 1.842,
    en: 'Fomalhaut',
    spec: 'A4V',
    mag: 1.16,
    comp: [
      { name: '北落師門 B', spec: 'K 型恆星', mag: 6.48 },
      { name: '北落師門 C', spec: '紅矮星', mag: 12.6 },
    ],
    apart: true,
    text: ['北落師門是秋季南方天空唯一的亮星。', '它周圍有一圈塵埃環。兩顆伴星離它很遠。'],
  },
  {
    name: '北河三',
    ra: 116.33,
    dec: 28.03,
    dist: 33.8,
    color: '#ffd9a8',
    v: [85.6, 58.1, -1.0],
    id: 'pollux',
    mass: 2.12,
    rad: 8.97,
    en: 'Pollux',
    spec: 'K0III',
    mag: 1.14,
    planets: 1,
    text: ['北河三是一顆橙色巨星，是雙子座最亮的星。'],
  },
  {
    name: '大角星',
    ra: 213.92,
    dec: 19.18,
    dist: 36.7,
    color: '#ffc58a',
    v: [-192.6, 105.0, -341.6],
    id: 'arcturus',
    mass: 1.08,
    rad: 25.4,
    en: 'Arcturus',
    spec: 'K1.5III',
    mag: -0.05,
    text: ['大角星是北天最亮的恆星，是一顆橙色巨星。'],
  },
  {
    name: 'TRAPPIST-1',
    ra: 346.62,
    dec: -5.04,
    dist: 40.7,
    color: '#ff6f45',
    v: [-147.6, 223.7, -77.6],
    id: 'trappist1',
    mass: 0.0898,
    rad: 0.1192,
    en: 'TRAPPIST-1',
    spec: 'M8V',
    mag: 18.8,
    planets: 7,
    text: [
      'TRAPPIST-1 是一顆很小的紅矮星，只比木星大一點。',
      '它有 7 顆大小接近地球的行星，其中幾顆在可能有液態水的範圍裡。',
      '韋伯太空望遠鏡正在觀測這些行星有沒有大氣層。',
    ],
  },
]

// 本星系群的星系。dist 是百萬光年
export const GALAXIES: Star[] = [
  {
    name: '人馬座矮橢球星系',
    ra: 283.83,
    dec: -30.55,
    dist: 0.07,
    color: '#d9c7ff',
    v: [20.5, 46.1, 8.1],
  },
  {
    name: '大麥哲倫雲',
    ra: 80.89,
    dec: -69.76,
    dist: 0.163,
    color: '#cfe0ff',
    v: [-19.5, -3.4, -121.3],
  },
  {
    name: '小麥哲倫雲',
    ra: 13.19,
    dec: -72.83,
    dist: 0.204,
    color: '#cfe0ff',
    v: [24.6, 266.2, -66.1],
  },
  {
    name: '小熊座矮星系',
    ra: 227.29,
    dec: 67.22,
    dist: 0.2,
    color: '#d9c7ff',
    v: [-41.3, 34.1, -4.1],
  },
  {
    name: '天龍座矮星系',
    ra: 260.05,
    dec: 57.92,
    dist: 0.26,
    color: '#d9c7ff',
    v: [9.4, -47.3, -25.2],
  },
  {
    name: '玉夫座矮星系',
    ra: 15.04,
    dec: -33.71,
    dist: 0.29,
    color: '#d9c7ff',
    v: [-48.0, 131.5, 17.8],
  },
  {
    name: '船底座矮星系',
    ra: 100.4,
    dec: -50.97,
    dist: 0.33,
    color: '#d9c7ff',
    v: [-44.1, 30.1, -38.8],
  },
  {
    name: '天爐座矮星系',
    ra: 39.99,
    dec: -34.45,
    dist: 0.46,
    color: '#d9c7ff',
    v: [-401.6, -167.6, -191.1],
  },
  {
    name: '獅子座 I',
    ra: 152.12,
    dec: 12.31,
    dist: 0.82,
    color: '#d9c7ff',
    v: [-19.8, 51.9, 10.1],
  },
  {
    name: '巴納德星系',
    ra: 296.24,
    dec: -14.8,
    dist: 1.6,
    color: '#cfe0ff',
    v: [-57.4, 45.1, -140.1],
  },
  { name: 'IC 1613', ra: 16.2, dec: 2.12, dist: 2.4, color: '#cfe0ff', v: [174.3, 123.0, -164.9] },
  { name: 'M32', ra: 10.67, dec: 40.87, dist: 2.49, color: '#ffe6c2', v: [-2.1, 162.8, 43.0] },
  {
    name: '仙女座星系',
    ra: 10.68,
    dec: 41.27,
    dist: 2.5,
    color: '#fff0d8',
    v: [-2.1, 162.8, 43.0],
  },
  { name: 'M110', ra: 10.09, dec: 41.69, dist: 2.69, color: '#ffe6c2', v: [-2.1, 162.8, 43.0] },
  {
    name: '三角座星系',
    ra: 23.46,
    dec: 30.66,
    dist: 2.73,
    color: '#cfe0ff',
    v: [-52.0, 113.0, -1.3],
  },
  { name: 'WLM', ra: 0.49, dec: -15.46, dist: 3, color: '#cfe0ff', v: [-110.1, 50.1, -19.9] },
]

// 赤道座標轉銀河座標的旋轉矩陣，J2000
const EQ2GAL = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
]

// galactic 回傳銀河座標的單位向量。x 指向銀河中心，z 指向銀河北極
export function galactic(ra: number, dec: number): [number, number, number] {
  const r = ra * D
  const d = dec * D
  const e = [Math.cos(d) * Math.cos(r), Math.cos(d) * Math.sin(r), Math.sin(d)]
  return EQ2GAL.map((row) => row[0]! * e[0]! + row[1]! * e[1]! + row[2]! * e[2]!) as [
    number,
    number,
    number,
  ]
}

// 太陽到銀河中心的距離，光年
export const SUN_GC_LY = 26_996
