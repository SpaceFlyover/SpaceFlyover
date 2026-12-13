// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { SITE_NAME } from '../lib/site'
import { toValue, watchEffect, type MaybeRefOrGetter } from 'vue'

export function usePageTitle(title: MaybeRefOrGetter<string>) {
  if (typeof document === 'undefined') return
  watchEffect(() => {
    const t = toValue(title)
    document.title = t ? `${t}｜${SITE_NAME}` : SITE_NAME
  })
}
