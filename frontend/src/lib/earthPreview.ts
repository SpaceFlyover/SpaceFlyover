// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import dayUrl from '../assets/earth/day-2048.webp'
import nightUrl from '../assets/earth/night-2048.webp'
import { HOME_LAT, HOME_LON } from './homeView'

type V = [number, number, number]

const RAD = Math.PI / 180

function lonLat(lon: number, lat: number, r = 1): V {
  const a = lon * RAD
  const b = lat * RAD
  return [r * Math.cos(b) * Math.cos(a), r * Math.sin(b), -r * Math.cos(b) * Math.sin(a)]
}

function sunDirection(t: number): V {
  const d = t / 86400000 + 2440587.5 - 2451545.0
  const g = (357.529 + 0.98560028 * d) * RAD
  const q = 280.459 + 0.98564736 * d
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD
  const e = (23.439 - 0.00000036 * d) * RAD
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))
  const dec = Math.asin(Math.sin(e) * Math.sin(L))
  const gmst = (280.46061837 + 360.98564736629 * d) * RAD
  return lonLat((ra - gmst) / RAD, dec / RAD)
}

const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const norm = (a: V): V => {
  const l = Math.hypot(a[0], a[1], a[2])
  return [a[0] / l, a[1] / l, a[2] / l]
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

const toLin = new Float32Array(256).map((_, i) => {
  const c = i / 255
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
})
const toSrgb = (c: number) => {
  const v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055
  return Math.round(Math.min(Math.max(v, 0), 1) * 255)
}

async function pixels(url: string) {
  const img = new Image()
  img.src = url
  await img.decode()
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0)
  return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }
}

let cache: Promise<
  [Awaited<ReturnType<typeof pixels>>, Awaited<ReturnType<typeof pixels>>]
> | null = null

// drawEarth 畫出和 3D 地球首頁視角相同的地球
export async function drawEarth(
  canvas: HTMLCanvasElement,
  size: number,
  distance: number,
  t = Date.now(),
) {
  cache ??= Promise.all([pixels(dayUrl), pixels(nightUrl)])
  const [day, night] = await cache
  canvas.width = size
  canvas.height = size
  const g = canvas.getContext('2d')!
  const out = g.createImageData(size, size)
  const o = out.data

  const C = lonLat(HOME_LON, HOME_LAT, distance)
  const F = norm([-C[0], -C[1], -C[2]])
  const R = norm(cross(F, [0, 1, 0]))
  const U = cross(R, F)
  const sun = sunDirection(t)
  const c2 = dot(C, C) - 1
  const span = 1 / Math.sqrt(c2)
  const half = size / 2

  for (let j = 0; j < size; j++) {
    const dy = ((j + 0.5 - half) / half) * span
    for (let i = 0; i < size; i++) {
      const dx = ((i + 0.5 - half) / half) * span
      const d = norm([
        F[0] + dx * R[0] - dy * U[0],
        F[1] + dx * R[1] - dy * U[1],
        F[2] + dx * R[2] - dy * U[2],
      ])
      const b = dot(C, d)
      const disc = Math.max(b * b - c2, 0)
      if (Math.hypot(i + 0.5 - half, j + 0.5 - half) > half + 0.5) continue
      const tt = -b - Math.sqrt(disc)
      const n: V = [C[0] + tt * d[0], C[1] + tt * d[1], C[2] + tt * d[2]]
      const lon = Math.atan2(-n[2], n[0])
      const lat = Math.asin(Math.max(-1, Math.min(1, n[1])))
      const u = (lon / Math.PI + 1) / 2
      const v = 0.5 - lat / Math.PI
      const dk =
        (Math.min(day.h - 1, Math.floor(v * day.h)) * day.w +
          Math.min(day.w - 1, Math.floor(u * day.w))) *
        4
      const nk =
        (Math.min(night.h - 1, Math.floor(v * night.h)) * night.w +
          Math.min(night.w - 1, Math.floor(u * night.w))) *
        4

      const ld = dot(n, sun)
      const lit = smooth(-0.06, 0.18, ld)
      const dark = 1 - smooth(-0.2, 0.05, ld)
      const k = 0.015 + 1.15 * Math.max(ld, 0) * lit
      const lr = toLin[night.d[nk]!]!
      const lg = toLin[night.d[nk + 1]!]!
      const lb = toLin[night.d[nk + 2]!]!
      const city = smooth(0.08, 0.45, lr * 0.3 + lg * 0.5 + lb * 0.2) * dark * 1.3
      let r = toLin[day.d[dk]!]! * k + city
      let gg = toLin[day.d[dk + 1]!]! * k + city * 0.8
      let bb = toLin[day.d[dk + 2]!]! * k + city * 0.5

      const vv = norm([C[0] - n[0], C[1] - n[1], C[2] - n[2]])
      const nv = Math.max(dot(n, vv), 0)
      const haze = Math.pow(1 - nv, 2.6) * 0.5 * smooth(-0.05, 0.25, ld)
      const s = smooth(0, 0.3, ld)
      r += ((0.95 + (0.42 - 0.95) * s) * lit - r) * haze
      gg += ((0.6 + (0.66 - 0.6) * s) * lit - gg) * haze
      bb += ((0.4 + (1.0 - 0.4) * s) * lit - bb) * haze

      const p = (j * size + i) * 4
      o[p] = toSrgb(r)
      o[p + 1] = toSrgb(gg)
      o[p + 2] = toSrgb(bb)
      const edge = half - Math.hypot(i + 0.5 - half, j + 0.5 - half)
      o[p + 3] = Math.round(Math.min(Math.max(edge + 0.5, 0), 1) * 255)
    }
  }
  g.putImageData(out, 0, 0)
}
