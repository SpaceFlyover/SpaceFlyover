/*
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
*/

import { onMounted, onUpdated, useTemplateRef } from 'vue'

export function useMenuWidth() {
  const nav = useTemplateRef<HTMLElement>('menuNav')
  const label = useTemplateRef<HTMLElement>('menuLabel')
  const set = () => {
    if (nav.value && label.value)
      nav.value.style.setProperty('--lw', `${label.value.offsetWidth}px`)
  }
  onMounted(() => {
    set()
    document.fonts?.ready.then(set)
  })
  onUpdated(set)
}
