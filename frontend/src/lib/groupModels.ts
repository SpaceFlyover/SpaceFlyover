// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import type { Shape } from './groupObjects'

export interface Cloud {
  pos: number[]
  col: number[]
  size: number[]
}

const gauss = () =>
  Math.sqrt(-2 * Math.log(Math.random() + 1e-9)) * Math.cos(Math.PI * 2 * Math.random())

const OLD = [1, 0.86, 0.66]
const YOUNG = [0.66, 0.78, 1]
const HII = [1, 0.55, 0.62]

function push(c: Cloud, x: number, y: number, z: number, rgb: number[], b: number, s: number) {
  c.pos.push(x, y, z)
  c.col.push(rgb[0]! * b, rgb[1]! * b, rgb[2]! * b)
  c.size.push(s)
}

// galaxyCloud 產生半徑 1 的星系，盤面在 xz 平面
export function galaxyCloud(shape: Shape, n: number): Cloud {
  const c: Cloud = { pos: [], col: [], size: [] }
  if (shape.type === 'spheroid') {
    const q = shape.flat ?? 1
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 0.97
      const r = 0.38 / Math.sqrt(Math.pow(u, -2 / 3) - 1)
      const t = Math.random() * Math.PI * 2
      const p = Math.acos(2 * Math.random() - 1)
      push(
        c,
        r * Math.sin(p) * Math.cos(t),
        r * Math.cos(p) * q,
        r * Math.sin(p) * Math.sin(t),
        OLD,
        0.45 + Math.random() * 0.4,
        0.5 + Math.random() * 0.6,
      )
    }
    return c
  }
  if (shape.type === 'irregular') {
    const blobs = Array.from({ length: 5 }, () => [gauss() * 0.35, gauss() * 0.12, gauss() * 0.6])
    for (let i = 0; i < n; i++) {
      const b = blobs[i % blobs.length]!
      const k = Math.random() < 0.7 ? 0.25 : 0.55
      const young = Math.random() < 0.45
      push(
        c,
        b[0]! + gauss() * k * 0.6,
        b[1]! + gauss() * k * 0.35,
        b[2]! + gauss() * k,
        young ? YOUNG : OLD,
        0.55 + Math.random() * 0.4,
        0.6 + Math.random() * 0.8,
      )
    }
    return c
  }
  const barred = shape.type === 'barred'
  const arms = barred ? 1 : 2
  const pitch = shape.pitch ?? (barred ? 0.5 : 0.24)
  for (let i = 0; i < n; i++) {
    const u = Math.random()
    if (!barred && u < 0.18) {
      const r = Math.abs(gauss()) * 0.12
      const t = Math.random() * Math.PI * 2
      const p = Math.acos(2 * Math.random() - 1)
      push(
        c,
        r * Math.sin(p) * Math.cos(t),
        r * Math.cos(p) * 0.7,
        r * Math.sin(p) * Math.sin(t),
        OLD,
        1.1,
        0.9 + Math.random() * 0.6,
      )
      continue
    }
    if (!barred && shape.bar && u < 0.28) {
      push(
        c,
        gauss() * shape.bar,
        gauss() * 0.025,
        gauss() * 0.05,
        OLD,
        0.95,
        0.8 + Math.random() * 0.6,
      )
      continue
    }
    if (barred && u < 0.3) {
      const x = gauss() * 0.32
      push(c, x, gauss() * 0.03, gauss() * 0.09, OLD, 0.95, 0.8 + Math.random() * 0.6)
      continue
    }
    const r0 = shape.bar ?? 0.12
    const r = r0 + Math.random() ** 0.8 * (1.07 - r0)
    const onArm = Math.random() < (barred ? 0.4 : 0.65)
    const arm = Math.floor(Math.random() * arms)
    let t = Math.random() * Math.PI * 2
    if (onArm) t = Math.log(r / r0) / Math.tan(pitch) + (arm * Math.PI * 2) / arms
    t += gauss() * (onArm ? 0.18 : 0.6)
    const young = onArm && Math.random() < 0.6
    const hii = young && Math.random() < 0.12
    push(
      c,
      r * Math.cos(t),
      gauss() * 0.02,
      r * Math.sin(t),
      hii ? HII : young ? YOUNG : OLD,
      (young ? 0.75 : 0.5) * (1.15 - r * 0.5),
      hii ? 1.6 : 0.6 + Math.random() * 0.7,
    )
  }
  return c
}
