// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { intlLocale, locale } from '.'

// num 照目前語言加上千分位
export function num(v: number, digits = 0): string {
  return v.toLocaleString(intlLocale.value, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

function short(v: number, digits: number): string {
  return Number(v.toFixed(digits)).toLocaleString(intlLocale.value, {
    maximumFractionDigits: digits,
  })
}

// bigNum 把大數字寫成當地習慣的單位
// 繁中 2.4 萬、7.5 億，簡中 2.4 万、7.5 亿，英文 24,000、7.5 million
export function bigNum(v: number, digits = 1): string {
  const a = Math.abs(v)
  if (locale.value === 'en') {
    if (a >= 1e12) return `${short(v / 1e12, digits)} trillion`
    if (a >= 1e9) return `${short(v / 1e9, digits)} billion`
    if (a >= 1e6) return `${short(v / 1e6, digits)} million`
    return num(Math.round(v))
  }
  const cn = locale.value === 'zh-CN'
  if (a >= 1e12) return `${short(v / 1e12, digits)} ${cn ? '万亿' : '兆'}`
  if (a >= 1e8) return `${short(v / 1e8, digits)} ${cn ? '亿' : '億'}`
  if (a >= 1e4) return `${short(v / 1e4, digits)} ${cn ? '万' : '萬'}`
  return num(Math.round(v))
}
