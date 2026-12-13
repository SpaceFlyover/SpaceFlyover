// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest'
import { STAR, STARS, absMag, kindOf, lumLabel, starSize, visLum } from './nearStars'
import { closest } from './spaceData'

describe('nearStars', () => {
  it('每顆星都有資料', () => {
    expect(STARS.length).toBe(25)
    for (const s of STARS) {
      expect(s.spec).toBeTruthy()
      expect(s.mag).toBeTypeOf('number')
      expect(s.text?.length).toBeGreaterThan(0)
    }
    expect(new Set(STARS.map((s) => s.id)).size).toBe(STARS.length)
  })

  it('算出絕對星等和亮度', () => {
    expect(absMag(-1.46, 8.6)).toBeCloseTo(1.43, 1)
    expect(visLum(-1.46, 8.6)).toBeGreaterThan(20)
    expect(visLum(11.09, 4.24)).toBeLessThan(0.001)
  })

  it('亮的星畫得比較大', () => {
    expect(starSize(-1.46, 8.6)).toBeGreaterThan(starSize(11.09, 4.24))
    expect(starSize(14.78, 11.8)).toBe(4)
  })

  it('分類和亮度文字', () => {
    expect(kindOf('M5.5V')).toBe('紅矮星')
    expect(kindOf('K1.5III')).toBe('橙巨星')
    expect(lumLabel(25.4)).toBe('太陽的 25 倍')
    expect(lumLabel(1)).toBe('和太陽差不多')
    expect(lumLabel(0.00005)).toBe('太陽的 20,000 分之一')
  })
})

describe('closest', () => {
  it('算出離太陽最近的時間和距離', () => {
    const r = closest(STAR.get('ross248')!)
    expect(r.years).toBeGreaterThan(3.4e4)
    expect(r.years).toBeLessThan(3.8e4)
    expect(r.dist).toBeCloseTo(3.06, 1)
    expect(closest(STAR.get('procyon')!).years).toBe(0)
  })
})
