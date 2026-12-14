<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import markRaw from '../assets/brand/mark.svg?raw'
import wordRaw from '../assets/brand/wordmark.svg?raw'
import { SITE_NAME } from '../lib/site'

defineProps<{ word?: boolean }>()

function tint(svg: string) {
  return svg
    .replace(/fill="#ffffff"/g, 'fill="currentColor"')
    .replace(/fill="#4fb3ff"/g, 'fill="var(--brand-blue, #4fb3ff)"')
    .replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
}

const MARK = tint(markRaw)
const WORD = tint(wordRaw)
</script>

<template>
  <!-- eslint-disable vue/no-v-html -->
  <span class="brand-logo" role="img" :aria-label="SITE_NAME">
    <span class="mark" v-html="MARK" />
    <span v-if="word" class="word" v-html="WORD" />
  </span>
</template>

<style scoped>
.brand-logo {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
}
.mark :deep(svg) {
  display: block;
  width: 1.75rem;
  height: 1.75rem;
}
.word :deep(svg) {
  display: block;
  width: auto;
  height: 0.7rem;
}
</style>
