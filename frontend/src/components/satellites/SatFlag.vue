<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import issLogo from '../../assets/earth/iss-logo.webp'

defineProps<{ code: 'tw' | 'cn' | 'us' | 'intl' }>()

const SUN = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6
  const p = (r: number, d: number) =>
    `${(Math.sin(a + d) * r).toFixed(2)},${(-Math.cos(a + d) * r).toFixed(2)}`
  return `M${p(15, 0)}L${p(8.2, -0.26)}L${p(8.2, 0.26)}Z`
}).join('')
</script>

<template>
  <img v-if="code === 'intl'" class="flag" :src="issLogo" alt="" />
  <svg v-else class="flag" viewBox="0 0 40 40" aria-hidden="true">
    <g>
      <template v-if="code === 'tw'">
        <rect width="40" height="40" fill="#fe0000" />
        <rect width="26" height="22" fill="#000095" />
        <g transform="translate(13 11) scale(0.62)">
          <path :d="SUN" fill="#fff" />
          <circle r="7.6" fill="#000095" />
          <circle r="6.4" fill="#fff" />
        </g>
      </template>
      <template v-else-if="code === 'cn'">
        <rect width="40" height="40" fill="#de2910" />
        <g fill="#ffde00">
          <path
            transform="translate(13 15) scale(6)"
            d="M0,-1L0.2245,-0.309L0.951,-0.309L0.363,0.118L0.588,0.809L0,0.382L-0.588,0.809L-0.363,0.118L-0.951,-0.309L-0.2245,-0.309Z"
          />
          <circle cx="23" cy="9" r="1.4" />
          <circle cx="26" cy="13" r="1.4" />
          <circle cx="26" cy="18" r="1.4" />
          <circle cx="23" cy="22" r="1.4" />
        </g>
      </template>
      <template v-else>
        <rect width="40" height="40" fill="#fff" />
        <rect v-for="i in 7" :key="i" :y="(i - 1) * 6" width="40" height="3" fill="#b22234" />
        <rect width="20" height="21" fill="#3c3b6e" />
        <g fill="#fff">
          <template v-for="r in 4" :key="r">
            <circle v-for="c in 4" :key="c" :cx="c * 4 + 0.5" :cy="r * 4.4" r="0.9" />
          </template>
        </g>
      </template>
    </g>
    <circle cx="20" cy="20" r="19.5" fill="none" stroke="rgba(255,255,255,0.18)" />
  </svg>
</template>

<style scoped>
.flag {
  display: block;
  border-radius: 50%;
  overflow: hidden;
  width: 100%;
  height: 100%;
}
</style>
