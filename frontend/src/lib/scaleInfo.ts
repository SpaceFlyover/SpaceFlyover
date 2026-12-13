// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import type { Scale } from './spaceData'

export const SCALE_INFO: Record<Scale, { name: string; size: string; sub: string }> = {
  sky: { name: '傳統星空', size: '從臺灣看天空', sub: '星宿、星座和星盤' },
  earth: { name: '地球', size: '同步軌道 3.6 萬公里', sub: '衛星和軌道' },
  solar: { name: '太陽系', size: '海王星 30 天文單位', sub: '太陽和行星' },
  stars: { name: '近鄰恆星', size: '40 光年內', sub: '離太陽最近的恆星' },
  galaxy: { name: '銀河系', size: '直徑約 8.7 萬光年', sub: '太陽繞著銀河中心' },
  group: { name: '本星系群', size: '300 萬光年內', sub: '銀河系和鄰近星系' },
  lani: { name: '拉尼亞凱亞超星系團', size: '直徑超過 5 億光年', sub: '星系的流動和邊界' },
  web: { name: '可觀測宇宙', size: '直徑約 930 億光年', sub: '星系纖維狀結構與宇宙空洞' },
}
