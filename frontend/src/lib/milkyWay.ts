// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

// 銀河系的結構。旋臂取自 Reid 等人 2019 (ApJ 885, 131) 的量測，棒狀結構取自 Wegg 等人 2015。
// 場景單位是千光年，銀河中心在原點，太陽在 -x，銀河自轉的方向是 -z。

const KPC = 3.26156
const D = Math.PI / 180

// R0 取自 GRAVITY 的量測，8.277 kpc
export const R0_KPC = 8.277
export const R0_LY = 26_996
const REID_R0 = 8.15
const K = R0_KPC / REID_R0

// 週期，年。太陽的速度取自 Reid 等人 2019 的 247 km/s，旋臂 28.2 km/s/kpc 取自 Dias 等人 2019，棒 39.0 km/s/kpc 取自 Portail 等人 2017
const RAD_PER_MYR = 1.0227e-3

// 太陽的本動取自 Schönrich 等人 2010，U 指向銀河中心
const SUN_U = 11.1
const SUN_V = 12.24
const SUN_W = 7.25
// 太陽在盤面上方 20.8 pc，取自 Bennett 和 Bovy 2019
const SUN_Z_PC = 20.8
// 周轉頻率用 Bovy 2017 的 Oort 常數 A = 15.3、B = -11.9 km/s/kpc
const KAPPA = Math.sqrt(-4 * -11.9 * (15.3 - -11.9)) * RAD_PER_MYR
// 垂直頻率用 McKee 等人 2015 的太陽附近密度 0.097 太陽質量/pc³
const NU = Math.sqrt(4 * Math.PI * 4.498e-3 * 0.097)
const VC = 247 - SUN_V
const RG_KPC = (R0_KPC * 247) / VC
const OMEGA_G = (VC / RG_KPC) * RAD_PER_MYR

// SUN_PERIOD 是太陽的導引中心繞一圈的時間
export const SUN_PERIOD = ((2 * Math.PI) / OMEGA_G) * 1e6
export const RG_LY = RG_KPC * KPC * 1000
// GALAXY_SPAN 是時間軸往前和往後能拉多遠，年
export const GALAXY_SPAN = 5e8

// sunOffset 用周轉近似算太陽離導引中心多遠，單位是千光年。x 往外，y 往前，z 往北銀極
export function sunOffset(years: number) {
  const t = years / 1e6
  const a = (R0_KPC - RG_KPC) * 1000
  const b = (-SUN_U * 1.0227) / KAPPA
  const ck = Math.cos(KAPPA * t)
  const sk = Math.sin(KAPPA * t)
  const x = a * ck + b * sk
  const y = -((2 * OMEGA_G) / KAPPA) * (a * sk + b * (1 - ck))
  const z = SUN_Z_PC * Math.cos(NU * t) + ((SUN_W * 1.0227) / NU) * Math.sin(NU * t)
  const k = KPC / 1000
  return { x: x * k, y: y * k, z: z * k }
}
export const ARM_PERIOD = ((2 * Math.PI) / (28.2 * RAD_PER_MYR)) * 1e6
export const BAR_PERIOD = ((2 * Math.PI) / (39.0 * RAD_PER_MYR)) * 1e6

export const BAR_HALF_KPC = 5.0
export const BAR_ANGLE = 30

export interface Arm {
  id: string
  name: string
  en: string
  kink: number
  rk: number
  lo: number
  hi: number
  width: number
  seen: [number, number]
  draw: [number, number]
  label: number
  mirror?: boolean
}

export const ARMS: Arm[] = [
  {
    id: 'arm-3kpc',
    seen: [15, 18],
    name: '三千秒差距臂',
    en: '3-kpc Arm',
    kink: 15,
    rk: 3.52,
    lo: -4.2,
    hi: -4.2,
    width: 0.18,
    draw: [5, 30],
    label: 30,
    mirror: true,
  },
  {
    id: 'arm-norma',
    seen: [5, 54],
    name: '矩尺臂',
    en: 'Norma Arm',
    kink: 18,
    rk: 4.46,
    lo: -1.0,
    hi: 19.5,
    width: 0.14,
    draw: [-150, 105],
    label: -60,
  },
  {
    id: 'arm-scutum',
    seen: [0, 104],
    name: '盾牌-半人馬臂',
    en: 'Scutum–Centaurus Arm',
    kink: 23,
    rk: 4.91,
    lo: 14.1,
    hi: 12.1,
    width: 0.23,
    draw: [-125, 145],
    label: -70,
  },
  {
    id: 'arm-sgr',
    seen: [2, 97],
    name: '人馬-船底臂',
    en: 'Sagittarius–Carina Arm',
    kink: 24,
    rk: 6.04,
    lo: 17.1,
    hi: 1.0,
    width: 0.27,
    draw: [-105, 150],
    label: -40,
  },
  {
    id: 'arm-local',
    seen: [-8, 34],
    name: '獵戶支臂',
    en: 'Local Arm',
    kink: 9,
    rk: 8.26,
    lo: 11.4,
    hi: 11.4,
    width: 0.31,
    draw: [-30, 45],
    label: 25,
  },
  {
    id: 'arm-perseus',
    seen: [-23, 115],
    name: '英仙臂',
    en: 'Perseus Arm',
    kink: 40,
    rk: 8.87,
    lo: 10.3,
    hi: 8.7,
    width: 0.35,
    draw: [-60, 180],
    label: 60,
  },
  {
    id: 'arm-outer',
    seen: [-16, 71],
    name: '外臂',
    en: 'Outer Arm',
    kink: 18,
    rk: 12.24,
    lo: 3.0,
    hi: 9.4,
    width: 0.65,
    draw: [-60, 125],
    label: 40,
  },
]

function fitRadius(a: Arm, beta: number): number {
  const psi = (beta < a.kink ? a.lo : a.hi) * D
  return a.rk * K * Math.exp(-(beta - a.kink) * D * Math.tan(psi))
}

// 量測範圍外用一般的 12 度捲角延伸
const EXTEND = Math.tan(12 * D)

export function armRadius(a: Arm, beta: number): number {
  if (a.mirror) return fitRadius(a, beta)
  const [lo, hi] = a.seen
  const edge = beta < lo ? lo : beta > hi ? hi : beta
  return fitRadius(a, edge) * Math.exp(-(beta - edge) * D * EXTEND)
}

export function armPoint(a: Arm, beta: number): [number, number, number] {
  const r = armRadius(a, beta) * KPC
  return [-r * Math.cos(beta * D), 0, -r * Math.sin(beta * D)]
}

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export interface Cloud {
  pos: number[]
  col: number[]
  size: number[]
}

function cloud(): Cloud {
  return { pos: [], col: [], size: [] }
}

export function buildMilkyWay(seed = 7, scale = 1): { disk: Cloud; bar: Cloud } {
  const r = rng(seed)
  const g = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())
  const disk = cloud()
  const bar = cloud()
  const put = (c: Cloud, x: number, y: number, z: number, col: number[], s: number) => {
    c.pos.push(x, y, z)
    c.col.push(col[0]!, col[1]!, col[2]!)
    c.size.push(s)
  }
  const n = (k: number) => Math.round(k * scale)

  for (let i = 0; i < n(130000); i++) {
    const rad = Math.min(18, -2.9 * Math.log((r() + 1e-9) * (r() + 1e-9)))
    if (rad < 0.8) continue
    const a = r() * Math.PI * 2
    const f = (0.12 + r() * 0.24) * (0.45 + Math.exp(-rad / 4.5))
    put(
      disk,
      rad * KPC * Math.cos(a),
      g() * 0.15 * (1 + rad / 10) * KPC,
      rad * KPC * Math.sin(a),
      [f, f * 0.93, f * 0.8],
      0.8 + r(),
    )
  }

  for (const a of ARMS) {
    const [b0, b1] = a.draw
    const span = b1 - b0
    const count = n(
      Math.round(span * (a.id === 'arm-local' ? 110 : a.id === 'arm-3kpc' ? 140 : 250)),
    )
    for (let k = 0; k < (a.mirror ? 2 : 1); k++) {
      for (let i = 0; i < count; i++) {
        const beta = b0 + r() * span
        const out = Math.max(0, a.seen[0] - beta, beta - a.seen[1])
        if (r() > 0.3 + 0.7 * Math.exp(-out / 40)) continue
        const rad = armRadius(a, beta)
        if (rad < 3 || rad > 16) continue
        const old = r() < 0.55
        const w = (a.width + 0.036 * (rad - a.rk * K)) * (old ? 4 : 1.6)
        const off = beta + k * 180
        const cx = -rad * Math.cos(off * D)
        const cz = -rad * Math.sin(off * D)
        const x = (cx + g() * w) * KPC
        const z = (cz + g() * w) * KPC
        const y = g() * (old ? 0.12 : 0.05) * KPC
        const dim = Math.exp(-(rad - 4) / 9)
        const lane = Math.hypot(x / KPC, z / KPC) - (rad - a.width * 0.6)
        if (!old && Math.abs(lane) < a.width * 0.35 && r() < 0.7) continue
        if (!old && r() < 0.01) {
          put(disk, x, y, z, [0.5 * dim + 0.2, 0.3 * dim + 0.14, 0.38 * dim + 0.16], 1 + r())
        } else if (old) {
          const f = (0.16 + r() * 0.22) * (0.6 + dim * 0.4)
          put(disk, x, y, z, [f, f * 0.94, f * 0.84], 0.8 + r() * 1.2)
        } else {
          const f = (0.16 + r() * 0.26) * (0.55 + dim * 0.45)
          put(disk, x, y, z, [f * 0.72, f * 0.84, f], 0.8 + r() * 1.4)
        }
      }
    }
  }

  const ax = -Math.cos(BAR_ANGLE * D)
  const az = -Math.sin(BAR_ANGLE * D)
  for (let i = 0; i < n(9000); i++) {
    let u = (r() < 0.5 ? 1 : -1) * 1.6 * -Math.log(r() + 1e-9)
    if (Math.abs(u) > BAR_HALF_KPC) u = Math.sign(u) * r() * BAR_HALF_KPC
    const v = g() * 0.5 * (1 - (Math.abs(u) / BAR_HALF_KPC) * 0.5)
    const h = g() * 0.32 * (1 - (Math.abs(u) / BAR_HALF_KPC) * 0.6)
    const x = (u * ax - v * az) * KPC
    const z = (u * az + v * ax) * KPC
    const f = 0.24 + r() * 0.26
    put(bar, x, h * KPC, z, [f, f * 0.8, f * 0.52], 0.8 + r() * 1.4)
  }
  for (let i = 0; i < n(3000); i++) {
    const s = 0.5
    const f = 0.2 + r() * 0.22
    put(
      bar,
      g() * s * KPC,
      g() * s * 0.7 * KPC,
      g() * s * KPC,
      [f, f * 0.84, f * 0.6],
      0.8 + r() * 1.6,
    )
  }
  return { disk, bar }
}
