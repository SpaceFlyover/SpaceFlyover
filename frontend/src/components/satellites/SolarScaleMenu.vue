<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->
<script setup lang="ts">
import { vSeg } from '../../lib/segThumb'
import { computed, ref } from 'vue'
import { useMenuWidth } from '../../lib/menuWidth'
import SizeCompare from './SizeCompare.vue'
import { t } from '../../i18n'

export type SolarMode = 'compact' | 'real' | 'true'

const props = defineProps<{ mode: SolarMode }>()
const emit = defineEmits<{ mode: [m: SolarMode] }>()
const comparing = ref(false)
const open = ref(typeof window === 'undefined' || window.matchMedia('(min-width: 48em)').matches)
useMenuWidth()

const MODES: { id: SolarMode; label: string; note: string }[] = [
  { id: 'compact', label: '緊湊', note: '距離壓縮過，天體放大。' },
  { id: 'real', label: '真實距離', note: '距離照實際比例，天體放大。' },
  { id: 'true', label: '完全等比', note: '距離和大小都照實際比例。行星小到要拉近才看得到。' },
]
const current = computed(() => MODES.find((m) => m.id === props.mode))
</script>

<template>
  <section
    ref="menuNav"
    class="solar-scale"
    :class="{ expanded: open }"
    aria-labelledby="solar-scale-title"
  >
    <button type="button" class="toggle" :aria-expanded="open" @click="open = !open">
      <span ref="menuLabel" class="t-text"
        >{{ t('比例') }}<b>{{ t(current?.label ?? '') }}</b></span
      >
      <span class="mi chev" aria-hidden="true">expand_more</span>
    </button>
    <div class="drawer" :inert="!open">
      <div class="inner">
        <div class="top">
          <h2 id="solar-scale-title">{{ t('比例') }}</h2>
          <button type="button" class="link" @click="comparing = true">{{ t('大小對比') }}</button>
        </div>
        <div v-seg class="tabs" role="group" aria-labelledby="solar-scale-title">
          <button
            v-for="m in MODES"
            :key="m.id"
            type="button"
            :aria-pressed="mode === m.id"
            @click="emit('mode', m.id)"
          >
            {{ t(m.label) }}
          </button>
        </div>
        <p>{{ t(current?.note ?? '') }}</p>
      </div>
    </div>
    <SizeCompare v-if="comparing" @close="comparing = false" />
  </section>
</template>

<style scoped>
.solar-scale {
  position: absolute;
  top: 1rem;
  left: 1rem;
  z-index: 5;
  width: 15rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 1rem;
  background: rgba(16, 18, 24, 0.72);
  box-shadow: 0 0.75rem 2.5rem rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(14px) saturate(1.3);
}
.toggle {
  display: none;
}
.inner {
  padding: 0.75rem 0.6rem 0.65rem;
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 0.3rem 0.5rem;
}
.link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--accent, #7cc4ff);
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}
.link:hover {
  text-decoration: underline;
}
h2 {
  margin: 0;
  color: var(--text);
  font-size: 0.9375rem;
  font-weight: 500;
}
.tabs {
  display: grid;
  grid-auto-columns: 1fr;
  grid-auto-flow: column;
  gap: 0.15rem;
  padding: 0.2rem;
  border-radius: 0.65rem;
  background: rgba(255, 255, 255, 0.06);
}
.tabs button {
  padding: 0.35rem 0.8rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 0.8125rem;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 0.15s,
    color 0.15s;
}
.tabs button:hover {
  color: var(--text);
}
.tabs button[aria-pressed='true'] {
  background: rgba(255, 255, 255, 0.92);
  color: #111;
}
p {
  margin: 0.5rem 0.3rem 0;
  color: var(--muted);
  font-size: 0.75rem;
  line-height: 1.5;
}
@media (max-width: 48em) {
  .tabs button {
    padding: 0.35rem 0.3rem;
    white-space: normal;
    line-height: 1.2;
  }
  .solar-scale {
    top: 3.5rem;
    left: 0.5rem;
    width: calc(var(--lw, 4em) + 2.95rem);
    max-width: calc(100% - 4.4rem);
    overflow: hidden;
    transition: width 0.32s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .solar-scale.expanded {
    width: 15rem;
  }
  .toggle {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    padding: 0.55rem 0.75rem;
    border: 0;
    background: none;
    color: var(--muted);
    font: inherit;
    font-size: 0.875rem;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }
  .toggle b {
    margin-left: 0.4rem;
    color: var(--text);
    font-weight: 500;
  }
  .chev {
    margin-left: auto;
    color: var(--muted);
    font-size: 1.2rem;
    transition: transform 0.3s ease;
  }
  .expanded .chev {
    transform: rotate(180deg);
  }
  .drawer {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    transition:
      grid-template-rows 0.32s cubic-bezier(0.2, 0.8, 0.2, 1),
      opacity 0.22s ease;
  }
  .expanded .drawer {
    grid-template-rows: 1fr;
    opacity: 1;
  }
  .inner {
    min-width: calc(15rem - 2px);
    min-height: 0;
    padding: 0;
    overflow: hidden;
  }
  .tabs {
    margin: 0 0.6rem;
  }
  p {
    margin: 0.5rem 0.9rem 0.65rem;
  }
  .top {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .solar-scale,
  .drawer,
  .chev,
  .tabs button {
    transition: none;
  }
}
</style>
