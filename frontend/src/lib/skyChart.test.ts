// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest'
import { angles, aspects, chart, houseOf, signOf } from './skyChart'

const diff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
const at = (t: number, id: string) => chart(t).find((p) => p.id === id)!

// JPL Horizons 地心視黃經，2026-03-10 與 2026-12-13 的 00:00 UTC
const HORIZONS: [string, number, number, number][] = [
  ['sun', 349.4188, 260.9763, 0.3],
  ['moon', 244.1627, 303.888, 2],
  ['mercury', 344.3236, 250.1457, 1],
  ['venus', 4.4166, 216.2287, 1],
  ['mars', 335.8345, 155.9237, 1],
  ['jupiter', 105.0894, 147.0246, 1],
  ['saturn', 2.813, 7.9348, 1],
  ['uranus', 57.9589, 62.9739, 1],
  ['neptune', 1.3736, 1.6129, 1],
  ['pluto', 304.7652, 303.8317, 1],
]

describe('chart', () => {
  it.each(HORIZONS)('%s 的黃經和 JPL Horizons 相符', (id, mar, dec, tol) => {
    expect(diff(at(Date.UTC(2026, 2, 10), id).lon, mar)).toBeLessThan(tol)
    expect(diff(at(Date.UTC(2026, 11, 13), id).lon, dec)).toBeLessThan(tol)
  })

  it('水星在 2026 年 3 月初逆行，4 月中順行', () => {
    expect(at(Date.UTC(2026, 2, 10), 'mercury').retro).toBe(true)
    expect(at(Date.UTC(2026, 3, 15), 'mercury').retro).toBe(false)
  })

  it('土星在 2026 年 9 月逆行，2027 年 1 月順行', () => {
    expect(at(Date.UTC(2026, 8, 1), 'saturn').retro).toBe(true)
    expect(at(Date.UTC(2027, 0, 15), 'saturn').retro).toBe(false)
  })

  it('太陽和月亮不會逆行', () => {
    const p = chart(Date.UTC(2026, 2, 10))
    expect(p[0]!.retro || p[1]!.retro).toBe(false)
  })

  it('signOf 換算宮位和度數', () => {
    expect(signOf(275.4)).toEqual({ sign: '摩羯宮', deg: 5 })
  })
  it('臺北日出時上升點接近太陽黃經', () => {
    const t = Date.UTC(2026, 11, 12, 22, 30)
    expect(diff(angles(t).asc, at(t, 'sun').lon)).toBeLessThan(1.5)
  })

  it('臺北太陽過中天時天頂接近太陽黃經', () => {
    const t = Date.UTC(2026, 11, 13, 3, 48)
    expect(diff(angles(t).mc, at(t, 'sun').lon)).toBeLessThan(0.5)
  })

  it('十二宮依序排列，一宮是上升點，十宮是天頂', () => {
    const a = angles(Date.UTC(2026, 11, 13, 12))
    expect(a.houses[0]).toBeCloseTo(a.asc)
    expect(a.houses[9]).toBeCloseTo(a.mc)
    let total = 0
    for (let k = 0; k < 12; k++) {
      const span = (a.houses[(k + 1) % 12]! - a.houses[k]! + 360) % 360
      expect(span).toBeGreaterThan(10)
      expect(span).toBeLessThan(60)
      total += span
    }
    expect(total).toBeCloseTo(360)
    expect(houseOf(a.asc + 1, a.houses)).toBe(1)
    expect(houseOf(a.mc + 1, a.houses)).toBe(10)
  })

  it('相位依角度判斷', () => {
    const p = (id: string, lon: number) => ({ id, name: id, lon, retro: false })
    const list = aspects([p('a', 10), p('b', 130), p('c', 192), p('d', 13)])
    expect(list.map((x) => `${x.a}${x.b}${x.name}`).sort()).toEqual(
      ['ab拱', 'ac沖', 'ad合', 'bc六合', 'bd拱', 'cd沖'].sort(),
    )
  })
})
