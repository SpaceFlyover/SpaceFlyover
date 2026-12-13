// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

export const OBSERVER = { lat: 23.7, lon: 120.96, heightKm: 0.1 }
export const ISS = 25544
export const MIN_ELEVATION = 10

export const ORBITS = [
  { id: 0, label: '低軌道', color: '#5cc2ff' },
  { id: 1, label: '中軌道', color: '#5fe0a0' },
  { id: 2, label: '同步軌道', color: '#ffa94d' },
  { id: 3, label: '高橢圓軌道', color: '#ff7aa8' },
] as const

export const GROUPS = [
  { id: 0, label: '星鏈', color: '#67e8f9', match: /^STARLINK/ },
  { id: 1, label: 'OneWeb', color: '#fbbf24', match: /^ONEWEB/ },
  { id: 2, label: '千帆', color: '#c084fc', match: /^QIANFAN|^QIANFENG/ },
  { id: 3, label: '亞馬遜 Leo', color: '#2dd4bf', match: /^KUIPER|^AMAZON LEO/ },
  { id: 4, label: 'GPS', color: '#4ade80', match: /^(NAVSTAR|GPS )/ },
  { id: 5, label: '北斗', color: '#f87171', match: /^BEIDOU/ },
  { id: 6, label: '伽利略', color: '#818cf8', match: /^GALILEO|^GSAT0/ },
  { id: 7, label: '格洛納斯', color: '#fb923c', match: /^COSMOS 2[45]\d\d \(GLONASS/ },
  { id: 8, label: '銥星', color: '#f472b6', match: /^IRIDIUM/ },
  { id: 9, label: '太空站', color: '#ffffff', match: /^ISS \(|^CSS \(/ },
  { id: 10, label: '國網', color: '#a3e635', match: /^HULIANWANG DIGUI|^GUOWANG/ },
  { id: 11, label: '其他', color: '#64748b', match: /.*/ },
] as const

const EUROPE = new Set(
  'UK FR ESA GER IT EUME EUTE LUXE SPN NETH SWED NOR FIN DEN BEL AUT POL CZE SWTZ GREC POR EST LTU IRL HUN SVK SVN BGR ROM LVA CRO'.split(
    ' ',
  ),
)

export const COUNTRIES = [
  { id: 0, label: '美國', color: '#60a5fa', test: (o: string) => o === 'US' },
  { id: 1, label: '中國', color: '#f87171', test: (o: string) => o === 'PRC' },
  { id: 2, label: '俄羅斯', color: '#fb923c', test: (o: string) => o === 'CIS' },
  { id: 3, label: '歐洲', color: '#a78bfa', test: (o: string) => EUROPE.has(o) },
  { id: 4, label: '日本', color: '#f472b6', test: (o: string) => o === 'JPN' },
  { id: 5, label: '印度', color: '#34d399', test: (o: string) => o === 'IND' },
  { id: 6, label: '臺灣', color: '#fde047', test: (o: string) => o === 'ROC' },
  { id: 7, label: '其他', color: '#94a3b8', test: () => true },
] as const

export function countryOf(owner: string): number {
  return COUNTRIES.find((c) => c.test(owner))!.id
}

export const TAIWAN_OWNER = 'ROC'

export function orbitClass(meanMotion: number, eccentricity: number): number {
  if (eccentricity >= 0.25) return 3
  const period = 1440 / meanMotion
  if (period < 128) return 0
  if (period >= 1400 && period <= 1500) return 2
  return 1
}

export const ERAS = [
  { id: 0, label: '1999 年以前', color: '#6b7280', to: 1999 },
  { id: 1, label: '2000–2009', color: '#8b5cf6', to: 2009 },
  { id: 2, label: '2010–2019', color: '#3b82f6', to: 2019 },
  { id: 3, label: '2020–2022', color: '#06b6d4', to: 2022 },
  { id: 4, label: '2023–2024', color: '#22c55e', to: 2024 },
  { id: 5, label: '2025', color: '#eab308', to: 2025 },
  { id: 6, label: '2026 以後', color: '#f97316', to: 9999 },
] as const

export function eraOf(launch: string): number {
  const y = Number(launch.slice(0, 4))
  if (!y) return 0
  return ERAS.find((e) => y <= e.to)!.id
}

export function groupOf(name: string): number {
  return GROUPS.find((g) => g.match.test(name))!.id
}
