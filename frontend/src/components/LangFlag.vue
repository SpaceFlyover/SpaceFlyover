<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import type { Locale } from '../i18n'

defineProps<{ code: Locale }>()

function star(cx: number, cy: number, r: number, rot = 0, points = 5, inner = 0.382) {
  const out: string[] = []
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i * Math.PI) / points - Math.PI / 2
    const rr = i % 2 ? r * inner : r
    out.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`)
  }
  return out.join(' ')
}

const SUN = star(7.5, 5, 3.75, 0, 12, 0.6)
const BIG = star(5, 5, 3)
const SMALL = [
  [10, 2],
  [12, 4],
  [12, 7],
  [10, 9],
].map(([x, y]) => star(x!, y!, 1, Math.atan2(5 - y!, 5 - x!) + Math.PI / 2))
</script>

<template>
  <svg class="flag" viewBox="0 0 30 20" aria-hidden="true">
    <template v-if="code === 'zh-TW'">
      <rect width="30" height="20" fill="#fe0000" />
      <rect width="15" height="10" fill="#000095" />
      <polygon :points="SUN" fill="#fff" />
      <circle cx="7.5" cy="5" r="2.1" fill="#000095" />
      <circle cx="7.5" cy="5" r="1.8" fill="#fff" />
    </template>
    <template v-else-if="code === 'zh-CN'">
      <rect width="30" height="20" fill="#ee1c25" />
      <polygon :points="BIG" fill="#ffff00" />
      <polygon v-for="(p, i) in SMALL" :key="i" :points="p" fill="#ffff00" />
    </template>
    <template v-else>
      <rect width="30" height="20" fill="#b22234" />
      <rect
        v-for="i in 6"
        :key="i"
        y="0"
        width="30"
        height="1.54"
        :transform="`translate(0 ${(i * 2 - 1) * 1.538})`"
        fill="#fff"
      />
      <rect width="12" height="10.77" fill="#3c3b6e" />
      <g fill="#fff">
        <template v-for="r in 4" :key="r">
          <circle v-for="c in 5" :key="c" :cx="c * 2.2 - 0.9" :cy="r * 2.45 - 1.1" r="0.45" />
        </template>
      </g>
    </template>
  </svg>
</template>

<style scoped>
.flag {
  display: block;
  flex: none;
  width: 1.5rem;
  height: 1rem;
  border-radius: 0.15rem;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.18);
}
</style>
