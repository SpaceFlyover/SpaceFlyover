// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { t } from '../i18n'
import { GALAXY_OBJECTS } from './galaxyObjects'
import { GROUP_OBJECTS } from './groupObjects'
import { LANI_OBJECTS } from './laniObjects'
import { STARS } from './nearStars'
import { BODIES } from './spaceBodies'
import type { Scale } from './spaceData'
import { WEB_OBJECTS } from './webObjects'

export type IndexScale = Exclude<Scale, 'sky' | 'earth'>

export interface SpaceEntry {
  id: string
  scale: IndexScale
  name: string
  en: string
  kind: string
}

const pick = (
  scale: IndexScale,
  list: { id: string; name: string; en?: string; kind?: string }[],
) => list.map((o) => ({ id: o.id, scale, name: o.name, en: o.en ?? '', kind: o.kind ?? '' }))

export const SPACE_INDEX: SpaceEntry[] = [
  ...pick('solar', BODIES),
  ...pick(
    'stars',
    STARS.map((s) => ({ id: s.id, name: s.name, en: s.en, kind: '恆星' })),
  ),
  ...pick(
    'galaxy',
    GALAXY_OBJECTS.filter((o) => o.id !== 'sun'),
  ),
  ...pick('group', GROUP_OBJECTS),
  ...pick('lani', LANI_OBJECTS),
  ...pick('web', WEB_OBJECTS),
]

const loose = (v: string) => v.toUpperCase().replace(/[\s\-_.()/·・]/g, '')

// 名稱開頭相符的排前面
export function searchSpace(q: string, max = 6): SpaceEntry[] {
  const key = loose(q)
  if (!key) return []
  const hits: { e: SpaceEntry; score: number }[] = []
  for (const e of SPACE_INDEX) {
    const names = [e.name, t(e.name), e.en].filter(Boolean).map(loose)
    let score = -1
    for (const n of names) {
      if (n === key) score = Math.max(score, 3)
      else if (n.startsWith(key)) score = Math.max(score, 2)
      else if (n.includes(key)) score = Math.max(score, 1)
    }
    if (score >= 0) hits.push({ e, score })
  }
  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((h) => h.e)
}
