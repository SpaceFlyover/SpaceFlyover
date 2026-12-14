<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { langQuery, t } from '../i18n'

const props = defineProps<{ kind: 'map' | 'stats' | 'about'; text?: boolean }>()

const INFO = {
  map: { name: 'satellites', label: '衛星地圖' },
  stats: { name: 'satellite-stats', label: '統計' },
  about: { name: 'about', label: '關於' },
} as const

const route = useRoute()
const item = computed(() => INFO[props.kind])
</script>

<template>
  <RouterLink
    v-if="route.name !== item.name"
    :to="{ name: item.name, query: langQuery }"
    class="nav-btn"
    :class="{ text }"
    :aria-label="t(item.label)"
    :title="t(item.label)"
  >
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <template v-if="kind === 'about'">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8" />
        <path d="M12 11v5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        <circle cx="12" cy="7.6" r="1.25" fill="currentColor" />
      </template>
      <template v-else-if="kind === 'stats'">
        <path
          d="M5 19V12M10 19V6M15 19v-9M20 19V9"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
      </template>
      <template v-else>
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8" />
        <ellipse
          cx="12"
          cy="12"
          rx="11"
          ry="3.6"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          transform="rotate(-20 12 12)"
        />
      </template>
    </svg>
    <span v-if="text" class="label" aria-hidden="true">{{ t(item.label) }}</span>
  </RouterLink>
</template>

<style scoped>
.nav-btn {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-width: 2.25rem;
  height: 2.25rem;
  border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
  border-radius: 0.6rem;
  background: color-mix(in srgb, currentColor 5%, transparent);
  color: inherit;
  font-size: 0.875rem;
  text-decoration: none;
}
.nav-btn.text {
  padding: 0 0.7rem 0 0.55rem;
}
.nav-btn svg {
  width: 1.15rem;
  height: 1.15rem;
}
.nav-btn:hover,
.nav-btn[aria-current='page'] {
  background: color-mix(in srgb, currentColor 12%, transparent);
}
.nav-btn:focus-visible {
  outline: 2px solid var(--focus, #7fc8ff);
  outline-offset: 1px;
}
@media (max-width: 48em) {
  .nav-btn.text {
    padding: 0;
  }
  .label {
    display: none;
  }
}
</style>
