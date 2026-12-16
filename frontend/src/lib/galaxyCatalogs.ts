// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { shallowRef } from 'vue'
import { t } from '../i18n'
import { bigNum, num } from '../i18n/units'

export type CatalogId = 'pulsars' | 'magnetars' | 'globulars' | 'exoplanets'
export type CatalogLayers = Record<CatalogId, boolean>

// 每列是 [名稱, 赤經, 赤緯, 距離光年, ...其他欄位]
export type Row = [string, number, number, number, ...unknown[]]

export const CATALOG_LAYERS: { id: CatalogId; name: string; sub: string; color: string }[] = [
  { id: 'pulsars', name: '脈衝星', sub: 'ATNF 脈衝星表，距離可靠的 4114 顆', color: '#3fe6ff' },
  { id: 'magnetars', name: '磁星', sub: 'McGill 磁星表，有距離的 25 顆', color: '#ff5cd6' },
  { id: 'globulars', name: '球狀星團', sub: 'Harris 球狀星團表，157 個', color: '#ffc23d' },
  {
    id: 'exoplanets',
    name: '有行星的恆星',
    sub: 'NASA 系外行星資料庫，4840 顆',
    color: '#5dff8a',
  },
]

export const CATALOG_COLOR = Object.fromEntries(
  CATALOG_LAYERS.map((l) => [l.id, l.color]),
) as Record<CatalogId, string>

const LOAD: Record<CatalogId, () => Promise<{ default: unknown }>> = {
  pulsars: () => import('../assets/catalogs/pulsars.json'),
  magnetars: () => import('../assets/catalogs/magnetars.json'),
  globulars: () => import('../assets/catalogs/globulars.json'),
  exoplanets: () => import('../assets/catalogs/exoplanets.json'),
}

export const catalogs = shallowRef<Partial<Record<CatalogId, Row[]>>>({})
const pending = new Map<CatalogId, Promise<Row[]>>()

export function loadCatalog(id: CatalogId): Promise<Row[]> {
  const have = catalogs.value[id]
  if (have) return Promise.resolve(have)
  let p = pending.get(id)
  if (!p) {
    p = LOAD[id]().then((m) => {
      const rows = m.default as Row[]
      catalogs.value = { ...catalogs.value, [id]: rows }
      return rows
    })
    pending.set(id, p)
  }
  return p
}

export function parseCatalogId(id: string): { cat: CatalogId; k: number } | null {
  const m = /^c:(pulsars|magnetars|globulars|exoplanets):(\d+)$/.exec(id)
  return m ? { cat: m[1] as CatalogId, k: Number(m[2]) } : null
}

const dist = (ly: number) => t('約 {n} 光年', { n: bigNum(ly, ly >= 1e4 ? 1 : 0) })

export interface CatalogItem {
  id: string
  name: string
  en: string
  kind: string
  group: string
  color: string
  facts: [string, string][]
  text: string[]
}

export function catalogItem(id: string): CatalogItem | null {
  const p = parseCatalogId(id)
  if (!p) return null
  const r = catalogs.value[p.cat]?.[p.k]
  if (!r) return null
  const base = { id, group: id, color: CATALOG_COLOR[p.cat], text: [] as string[] }
  if (p.cat === 'pulsars') {
    const period = r[4] as number | null
    const ms = period !== null && period < 0.03
    return {
      ...base,
      name: `PSR ${r[0]}`,
      en: `PSR ${r[0]}`,
      kind: ms ? t('毫秒脈衝星') : t('脈衝星'),
      facts: [
        [t('離太陽'), dist(r[3])],
        ...(period
          ? [
              [t('每秒轉'), t('{n} 圈', { n: num(1 / period, 1 / period < 10 ? 2 : 0) })] as [
                string,
                string,
              ],
            ]
          : []),
        [t('資料來源'), t('ATNF 脈衝星表')],
      ],
    }
  }
  if (p.cat === 'magnetars') {
    const period = r[4] as number | null
    const where = r[5] as string
    return {
      ...base,
      name: r[0],
      en: r[0],
      kind: t('磁星'),
      facts: [
        [t('離太陽'), dist(r[3])],
        ...(period
          ? [[t('自轉一圈'), t('{n} 秒', { n: num(period, 2) })] as [string, string]]
          : []),
        ...(where ? [[t('所在'), where] as [string, string]] : []),
        [t('資料來源'), t('McGill 磁星表')],
      ],
    }
  }
  if (p.cat === 'globulars') {
    const alt = r[4] as string
    const feh = r[5] as number | null
    return {
      ...base,
      name: alt || r[0],
      en: r[0],
      kind: t('球狀星團'),
      facts: [
        [t('離太陽'), dist(r[3])],
        ...(feh !== null ? [[t('金屬量 [Fe/H]'), num(feh, 2)] as [string, string]] : []),
        [t('資料來源'), t('Harris 球狀星團表')],
      ],
    }
  }
  return {
    ...base,
    name: r[0],
    en: r[0],
    kind: t('有行星的恆星'),
    facts: [
      [t('離太陽'), dist(r[3])],
      [t('已知行星'), t('{n} 顆', { n: num(r[4] as number) })],
      [t('最早發現'), t('{n} 年', { n: String(r[5]) })],
      [t('資料來源'), t('NASA 系外行星資料庫')],
    ],
  }
}
