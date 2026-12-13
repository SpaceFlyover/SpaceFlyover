// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest'
import { NOTABLE, eventsOn, notableOf } from './satNotable'

describe('satNotable', () => {
  it('每顆都有日期和簡介', () => {
    for (const n of NOTABLE) {
      expect(n.launch).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(n.blurb.length).toBeGreaterThan(5)
    }
    expect(new Set(NOTABLE.map((n) => n.norad)).size).toBe(NOTABLE.length)
  })

  it('依月日找出發射和墜落', () => {
    const ev = eventsOn('10-04')
    expect(ev.some((e) => e.norad === 2 && e.kind === 'launch' && e.year === 1957)).toBe(true)
    expect(eventsOn('01-03').some((e) => e.norad === 2 && e.kind === 'decay')).toBe(true)
  })

  it('同一天發射又墜落的只算發射', () => {
    expect(eventsOn('04-12').filter((e) => e.norad === 103)).toHaveLength(1)
  })

  it('查得到簡介', () => {
    expect(notableOf(25544)?.name).toBe('國際太空站')
    expect(notableOf(1)).toBeNull()
  })
})
