// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { intlLocale, t } from '../i18n'

const TZ = 'Asia/Taipei'

export function formatNumber(v: number | null | undefined, decimals = 0): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—'
  return v.toLocaleString(intlLocale.value, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

function parts(iso: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const p of new Intl.DateTimeFormat('zh-TW', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso))) {
    out[p.type] = p.value
  }
  return out
}

function dateText(iso: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(intlLocale.value, { timeZone: TZ, ...opts }).format(new Date(iso))
}

export function formatObserved(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return '—'
  const p = parts(iso)
  const today = parts(now.toISOString())
  const time = `${p.hour}:${p.minute}`
  if (p.year === today.year && p.month === today.month && p.day === today.day) return time
  if (p.year !== today.year)
    return dateText(iso, { year: 'numeric', month: 'numeric', day: 'numeric' })
  const md = dateText(iso, { month: 'numeric', day: 'numeric' })
  if (time === '00:00') return md
  return `${md} ${time}`
}

export function formatPeriod(
  iso: string | null | undefined,
  freqSeconds: number | undefined,
  now = new Date(),
): string {
  if (!iso || !freqSeconds) return formatObserved(iso, now)
  const p = parts(iso)
  if (`${p.hour}:${p.minute}` !== '00:00') return formatObserved(iso, now)
  const d = freqSeconds / 86400
  if (d >= 360 && p.month === '12' && p.day === '31') return t('{y} 年', { y: p.year! })
  if (d >= 28 && d <= 31) {
    const last = new Date(Date.UTC(Number(p.year), Number(p.month), 0)).getUTCDate()
    if (p.day === '01' || Number(p.day) === last) {
      return t('{y} 年 {m} 月', {
        y: p.year!,
        m: Number(p.month),
        name: dateText(iso, { month: 'long' }),
      })
    }
  }
  return formatObserved(iso, now)
}

export function formatFreq(seconds: number | undefined): string {
  if (seconds === 0) return t('不定期更新')
  if (!seconds) return ''
  const m = seconds / 60
  if (m < 60) return t('每{n}分鐘更新', { n: m })
  const h = m / 60
  if (h < 24) return t('每{n}小時更新', { n: h })
  const d = h / 24
  if (d === 1) return t('每天更新')
  if (d === 7) return t('每週更新')
  if (d >= 14 && d <= 16) return t('每半個月更新')
  if (d >= 28 && d <= 31) return t('每月更新')
  if (d >= 59 && d <= 62) return t('每兩個月更新')
  if (d >= 89 && d <= 92) return t('每季更新')
  if (d >= 180 && d <= 184) return t('每半年更新')
  if (d >= 700) return t('約兩年更新')
  if (d >= 360) return t('每年更新')
  return t('每{n}天更新', { n: d })
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return dateText(iso, { year: 'numeric', month: '2-digit', day: '2-digit' })
}

export function formatAxisTime(iso: string, step: string | undefined): string {
  const p = parts(iso)
  switch (step) {
    case 'hour':
      return `${p.hour}:${p.minute}`
    case 'month':
      return dateText(iso, { year: 'numeric', month: '2-digit' })
    case 'year':
      return `${p.year}`
    default:
      return dateText(iso, { month: 'numeric', day: 'numeric' })
  }
}
