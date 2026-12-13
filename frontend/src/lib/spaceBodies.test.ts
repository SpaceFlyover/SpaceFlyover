// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest'
import { BODIES, BODY, fromEarth, gallery, helio, kmLabel, photoURL, texURL } from './spaceBodies'

const AU = 149_597_870.7

describe('spaceBodies', () => {
  it('每個天體都有介紹和數字', () => {
    const ids = new Set<string>()
    for (const b of BODIES) {
      expect(ids.has(b.id)).toBe(false)
      ids.add(b.id)
      expect(b.facts.length).toBeGreaterThan(1)
      expect(b.text.length).toBeGreaterThan(0)
      for (const t of b.text) expect(t).not.toMatch(/[；（）]/)
      if (b.parent) expect(BODY.has(b.parent)).toBe(true)
      if (b.photo) expect(photoURL(b)).toBeTruthy()
      if (b.tex && b.tex !== 'earth') expect(texURL(b)).toBeTruthy()
      if (b.photo) expect(b.photoCredit).toBeTruthy()
      if (b.tex) expect(b.texCredit).toBeTruthy()
      expect(gallery(b).length).toBe((b.photo ? 1 : 0) + (b.more?.length ?? 0))
      for (const p of gallery(b)) expect(p.credit).toBeTruthy()
    }
  })

  it('哈雷彗星 1986 年 2 月 9 日在近日點', () => {
    const p = helio(BODY.get('halley')!, Date.UTC(1986, 1, 9))!
    expect(Math.hypot(...p)).toBeCloseTo(0.587, 1)
  })

  it('冥王星 1989 年在近日點附近', () => {
    const p = helio(BODY.get('pluto')!, Date.UTC(1989, 8, 5))!
    expect(Math.hypot(...p)).toBeGreaterThan(29.5)
    expect(Math.hypot(...p)).toBeLessThan(30)
  })

  it('火星離地球的距離在合理範圍', () => {
    const mars = BODY.get('mars')!
    for (let k = 0; k < 40; k++) {
      const km = fromEarth(mars, Date.UTC(2026, 0, 1) + k * 20 * 86400_000)!
      expect(km / AU).toBeGreaterThan(0.36)
      expect(km / AU).toBeLessThan(2.7)
    }
  })

  it('航海家 1 號 2012 年 8 月約在 121 天文單位', () => {
    const p = helio(BODY.get('voyager1')!, Date.UTC(2012, 7, 25))!
    expect(Math.hypot(...p)).toBeGreaterThan(119)
    expect(Math.hypot(...p)).toBeLessThan(123)
  })

  it('航海家 2 號 1989 年 8 月在海王星附近', () => {
    const t = Date.UTC(1989, 7, 25)
    const v = helio(BODY.get('voyager2')!, t)!
    const n = helio(BODY.get('neptune')!, t)!
    expect(Math.hypot(v[0] - n[0], v[1] - n[1], v[2] - n[2])).toBeLessThan(0.3)
  })

  it('距離的寫法', () => {
    expect(kmLabel(384_400)).toBe('38 萬公里')
    expect(kmLabel(2.28e8)).toBe('2.28 億公里')
    expect(kmLabel(4.5e9)).toBe('45 億公里')
  })
})
