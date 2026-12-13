// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import type { Scale } from './spaceData'

// 整段飛越用一個縮放進度 u 控制。u 是對數距離，每個尺度在 u 上有自己的原位，
// 兩個相鄰尺度在交接點同時畫出來，同一個天體在兩邊畫面上一樣大

export const ORDER: Scale[] = ['sky', 'earth', 'solar', 'stars', 'galaxy', 'group', 'lani', 'web']

// LEG 是從某一級的原位鑽到內一級交接點的對數距離。地球是一路降到臺灣上空
const LEG: Record<string, number> = {
  earth: Math.log(7 / 1.12),
  solar: Math.log(16.7),
  stars: Math.log(250),
  galaxy: Math.log(51),
  group: Math.log(7.4),
  lani: Math.log(16.6),
  web: Math.log(Math.sqrt(1250 / 12.56)),
}

export const legIn = (s: Scale) => LEG[s] ?? 0

// legLen 是內一級原位到這一級原位的總長
export const legLen = (outer: Scale) => (outer === 'earth' ? LEG.earth! : 2 * (LEG[outer] ?? 0))

export function homeU(s: Scale) {
  let u = 0
  for (let k = 1; k <= ORDER.indexOf(s); k++) u += legLen(ORDER[k]!)
  return u
}

// fadeWindow 回傳內一級和這一級交疊的中心與寬度
export function fadeWindow(outer: Scale) {
  const len = legLen(outer)
  const u0 = homeU(outer) - len
  if (outer === 'earth') return { m: u0 + 0.35 * len, w: 0.55 * len }
  return { m: u0 + len / 2, w: 0.36 * len }
}

export const smooth = (t: number) => {
  const k = Math.min(1, Math.max(0, t))
  return k * k * (3 - 2 * k)
}

// weights 回傳路徑上每個尺度在 u 的可見比例
export function weights(path: Scale[], u: number): number[] {
  if (path.length > 1 && homeU(path[0]!) > homeU(path[path.length - 1]!))
    return weights([...path].reverse(), u).reverse()
  return path.map((s, i) => {
    let w = 1
    if (i > 0) {
      const f = fadeWindow(s)
      w *= smooth((u - (f.m - f.w / 2)) / f.w)
    }
    const next = path[i + 1]
    if (next) {
      const f = fadeWindow(next)
      w *= 1 - smooth((u - (f.m - f.w / 2)) / f.w)
    }
    return w
  })
}

// profile 是加速、等速、減速的進度。v 是 0 到 1 的速度
export function profile(t: number, a = 0.3) {
  const k = Math.min(1, Math.max(0, t))
  const vmax = 1 / (1 - a)
  if (k < a) return { s: (vmax * k * k) / (2 * a), v: k / a }
  if (k > 1 - a) return { s: 1 - (vmax * (1 - k) ** 2) / (2 * a), v: (1 - k) / a }
  return { s: vmax * (a / 2 + k - a), v: 1 }
}

export interface Base {
  pos: THREE.Vector3
  target: THREE.Vector3
  fov: number
}

export interface Focus {
  target: THREE.Vector3
  dir: THREE.Vector3
}

const UP = new THREE.Vector3(0, 1, 0)
const q = new THREE.Quaternion()
const d0 = new THREE.Vector3()
const d1 = new THREE.Vector3()

// poseAt 算出某一級在 x 的鏡頭。x 是和原位的對數距離，負的是往內一級鑽
export function poseAt(
  x: number,
  li: number,
  theta: number,
  base: Base,
  focus: Focus | null,
  pos: THREE.Vector3,
  target: THREE.Vector3,
) {
  d0.copy(base.pos).sub(base.target)
  const r0 = Math.max(1e-9, d0.length())
  d0.divideScalar(r0)
  target.copy(base.target)
  if (x < 0 && focus && li > 0) {
    const p = Math.min(1, -x / li)
    target.lerp(focus.target, 1 - (1 - p) ** 3)
    d1.copy(focus.dir).normalize()
    q.setFromUnitVectors(d0, d1)
    const qi = new THREE.Quaternion().slerp(q, smooth(p))
    d0.applyQuaternion(qi)
  }
  d0.applyAxisAngle(UP, theta)
  pos.copy(target).addScaledVector(d0, r0 * Math.exp(x))
}

// spinAt 是整段飛越繞垂直軸轉的角度，起點和終點都是 0
export function spinAt(u: number, u0: number, u1: number, amount = 0.5) {
  if (u1 === u0) return 0
  return amount * Math.sin((Math.PI * (u - u0)) / (u1 - u0))
}

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
