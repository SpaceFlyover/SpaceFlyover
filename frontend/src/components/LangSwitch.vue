<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LOCALES, URL_CODE, locale, t, type Locale } from '../i18n'
import LangFlag from './LangFlag.vue'

const route = useRoute()
const router = useRouter()
const open = ref(false)
const root = ref<HTMLElement>()
const btn = ref<HTMLButtonElement>()
const items = ref<HTMLButtonElement[]>([])

const SHORT: Record<Locale, string> = { 'zh-TW': '繁中', 'zh-CN': '简中', en: 'EN' }
const current = computed(() => LOCALES.find((l) => l.id === locale.value)!)

function pick(l: Locale) {
  open.value = false
  btn.value?.focus()
  if (l === locale.value) return
  const query = { ...route.query }
  delete query.lang
  void router.replace({ query: { ...query, lang: URL_CODE[l] } })
}

function toggle() {
  open.value = !open.value
}

watch(open, async (v) => {
  if (!v) return
  await nextTick()
  const i = LOCALES.findIndex((l) => l.id === locale.value)
  items.value[i]?.focus()
})

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    open.value = false
    btn.value?.focus()
    return
  }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  e.preventDefault()
  const i = items.value.indexOf(document.activeElement as HTMLButtonElement)
  const n = items.value.length
  items.value[(i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n]?.focus()
}

function onDoc(e: PointerEvent) {
  if (!root.value?.contains(e.target as Node)) open.value = false
}
watch(open, (v) =>
  v
    ? document.addEventListener('pointerdown', onDoc)
    : document.removeEventListener('pointerdown', onDoc),
)
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDoc))

function onBlur(e: FocusEvent) {
  if (!root.value?.contains(e.relatedTarget as Node)) open.value = false
}
</script>

<template>
  <div ref="root" class="lang" @keydown="onKey" @focusout="onBlur">
    <button
      ref="btn"
      type="button"
      class="cur"
      :aria-expanded="open"
      aria-haspopup="true"
      :aria-label="t('語言：{name}', { name: current.name })"
      @click="toggle"
    >
      <LangFlag :code="current.id" />
      <span class="short">{{ SHORT[current.id] }}</span>
      <span class="mi chev" aria-hidden="true">expand_more</span>
    </button>
    <ul v-if="open" class="menu" role="list">
      <li v-for="l in LOCALES" :key="l.id">
        <button
          ref="items"
          type="button"
          :lang="l.html"
          :aria-current="l.id === locale ? 'true' : undefined"
          :class="{ on: l.id === locale }"
          @click="pick(l.id)"
        >
          <LangFlag :code="l.id" />
          <span class="name">{{ l.name }}</span>
          <span v-if="l.id === locale" class="mi check" aria-hidden="true">check</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.lang {
  position: relative;
  flex: none;
}
.cur {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  height: 2.25rem;
  padding: 0 0.35rem 0 0.55rem;
  border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
  border-radius: 0.6rem;
  background: color-mix(in srgb, currentColor 5%, transparent);
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}
.cur:hover,
.cur[aria-expanded='true'] {
  background: color-mix(in srgb, currentColor 12%, transparent);
}
.cur:focus-visible,
.menu button:focus-visible {
  outline: 2px solid var(--focus, #7fc8ff);
  outline-offset: 1px;
}
.chev {
  font-size: 1.1rem;
  opacity: 0.7;
  transition: transform 0.15s;
}
.cur[aria-expanded='true'] .chev {
  transform: rotate(180deg);
}
.menu {
  position: absolute;
  top: calc(100% + 0.4rem);
  right: 0;
  z-index: 50;
  min-width: 11rem;
  margin: 0;
  padding: 0.3rem;
  list-style: none;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 0.75rem;
  background: rgba(22, 24, 28, 0.96);
  box-shadow: 0 0.75rem 2rem rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(12px);
  animation: drop 0.14s ease-out;
}
@keyframes drop {
  from {
    opacity: 0;
    transform: translateY(-0.25rem);
  }
}
.menu button {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  width: 100%;
  padding: 0.6rem 0.65rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--text, #fff);
  font: inherit;
  font-size: 0.9375rem;
  text-align: left;
  cursor: pointer;
}
.menu button:hover {
  background: rgba(255, 255, 255, 0.08);
}
.menu button.on {
  background: rgba(127, 200, 255, 0.12);
}
.name {
  flex: 1;
}
.check {
  font-size: 1.1rem;
  color: var(--focus, #7fc8ff);
}
@media (max-width: 48em) {
  .short {
    display: none;
  }
  .cur {
    padding: 0 0.25rem 0 0.45rem;
    gap: 0.25rem;
  }
}
</style>
