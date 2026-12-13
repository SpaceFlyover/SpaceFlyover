// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest'
import { ARMS, R0_KPC, R0_LY, RG_LY, SUN_PERIOD, armRadius, sunOffset } from './milkyWay'
import { GALAXY_OBJECTS, earthEra } from './galaxyObjects'

describe('milkyWay', () => {
  it('旋臂在轉折點的半徑符合 Reid 2019', () => {
    for (const a of ARMS) expect(armRadius(a, a.kink)).toBeCloseTo((a.rk * R0_KPC) / 8.15, 6)
  })

  it('獵戶支臂經過太陽附近', () => {
    const local = ARMS.find((a) => a.id === 'arm-local')!
    expect(Math.abs(armRadius(local, 0) - R0_KPC)).toBeLessThan(0.5)
  })

  it('太陽繞一圈約 2.3 億年', () => {
    expect(SUN_PERIOD).toBeGreaterThan(2.2e8)
    expect(SUN_PERIOD).toBeLessThan(2.4e8)
  })

  it('太陽今天的位置', () => {
    const o = sunOffset(0)
    expect((RG_LY / 1000 + o.x) * 1000).toBeCloseTo(R0_LY, -2)
    expect(o.y).toBe(0)
    expect(o.z * 1000).toBeCloseTo(67.8, 0)
  })

  it('太陽上下擺動約 300 多光年', () => {
    let top = 0
    for (let y = 0; y < 2e8; y += 1e5) top = Math.max(top, sunOffset(y).z)
    expect(top * 1000).toBeGreaterThan(300)
    expect(top * 1000).toBeLessThan(400)
  })

  it('每個天體都有資料', () => {
    for (const o of GALAXY_OBJECTS) {
      expect(o.facts.length).toBeGreaterThan(1)
      expect(o.text.length).toBeGreaterThan(0)
    }
  })

  it('地球歷史', () => {
    expect(earthEra(-1e8)).toBe('恐龍的時代')
    expect(earthEra(-5e9)).toBe('地球還沒形成')
    expect(earthEra(1e6)).toBe('未來')
  })
})
