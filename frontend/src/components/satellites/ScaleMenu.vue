<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SCALES, type Scale } from '../../lib/spaceData'
import { SCALE_INFO } from '../../lib/scaleInfo'
import { t } from '../../i18n'
import skyImg from '../../assets/scales/sky.webp'
import earthImg from '../../assets/scales/earth.webp'
import solarImg from '../../assets/scales/solar.webp'
import starsImg from '../../assets/scales/stars.webp'
import galaxyImg from '../../assets/scales/galaxy.webp'
import groupImg from '../../assets/scales/group.webp'
import laniImg from '../../assets/scales/lani.webp'
import webImg from '../../assets/scales/web.webp'

const props = defineProps<{ current: Scale }>()
const emit = defineEmits<{ pick: [s: Scale]; open: []; toggle: [open: boolean] }>()

const IMG: Record<Scale, string> = {
  sky: skyImg,
  earth: earthImg,
  solar: solarImg,
  stars: starsImg,
  galaxy: galaxyImg,
  group: groupImg,
  lani: laniImg,
  web: webImg,
}
const ITEMS = SCALES.map((x) => ({ id: x.id, ...SCALE_INFO[x.id], img: IMG[x.id] }))

const open = ref(false)
const instant = ref(false)
const root = ref<HTMLElement | null>(null)
const chip = ref<HTMLButtonElement | null>(null)
const list = ref<HTMLElement | null>(null)
const now = computed(() => ITEMS.find((i) => i.id === props.current) ?? ITEMS[1]!)

function toggle() {
  instant.value = false
  open.value = !open.value
  if (open.value) emit('open')
}

function pick(s: Scale) {
  instant.value = true
  open.value = false
  emit('pick', s)
}

function onDown(e: PointerEvent) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false
}

function onKey(e: KeyboardEvent) {
  if (!open.value || e.key !== 'Escape') return
  e.stopImmediatePropagation()
  open.value = false
  chip.value?.focus()
}

watch(open, async (v) => {
  emit('toggle', v)
  if (!v) return
  await nextTick()
  const cur = list.value?.querySelector<HTMLElement>('[aria-current="true"]')
  cur?.scrollIntoView({ block: 'nearest', inline: 'center' })
  cur?.focus({ preventScroll: true })
})

onMounted(() => {
  document.addEventListener('pointerdown', onDown, true)
  window.addEventListener('keydown', onKey, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDown, true)
  window.removeEventListener('keydown', onKey, true)
})
</script>

<template>
  <div ref="root" class="scale-menu">
    <button
      ref="chip"
      type="button"
      class="chip"
      :aria-expanded="open"
      aria-controls="scale-cards"
      @click="toggle"
    >
      <img :src="now.img" alt="" />
      <span class="what">{{ t('尺度') }}</span>
      <span class="name">{{ t(now.name) }}</span>
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" /></svg>
    </button>
    <Transition name="fade" :css="!instant">
      <div v-show="open" class="backdrop" aria-hidden="true" @click="open = false"></div>
    </Transition>
    <Transition name="drop" :css="!instant">
      <div v-show="open" id="scale-cards" class="panel">
        <ol ref="list" :aria-label="t('尺度，由近到遠')">
          <li v-for="(it, k) in ITEMS" :key="it.id">
            <button
              type="button"
              class="card"
              :aria-current="it.id === current"
              @click="pick(it.id)"
            >
              <span class="shot">
                <img :src="it.img" alt="" loading="lazy" width="160" height="120" />
                <svg v-if="it.id === current" class="check" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M3 6.2 5.1 8.3 9 4" />
                </svg>
              </span>
              <span class="ruler">
                <span class="bar" aria-hidden="true"><i></i></span>
                <span class="size">{{ t(it.size) }}</span>
              </span>
              <strong>{{ t(it.name) }}</strong>
              <span class="sub">{{ t(it.sub) }}</span>
            </button>
            <svg v-if="k < ITEMS.length - 1" class="next" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M4.5 3 7.5 6 4.5 9" />
            </svg>
          </li>
        </ol>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.scale-menu {
  position: relative;
  margin-right: auto;
}
.chip {
  position: relative;
  z-index: 41;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  height: 2.25rem;
  padding: 0 0.7rem 0 0.3rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 1.2rem;
  background: rgba(16, 18, 24, 0.7);
  color: var(--text);
  font: inherit;
  font-size: 0.875rem;
  white-space: nowrap;
  cursor: pointer;
}
.chip:hover,
.chip[aria-expanded='true'] {
  border-color: rgba(255, 255, 255, 0.25);
}
.chip img {
  width: 1.65rem;
  height: 1.65rem;
  border-radius: 50%;
  object-fit: cover;
}
.what {
  color: var(--muted);
  font-size: 0.8125rem;
}
.chip svg {
  width: 0.75rem;
  height: 0.75rem;
  transition: transform 0.2s;
}
.chip[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
svg path {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 39;
  background: rgba(0, 0, 0, 0.35);
}
.panel {
  position: fixed;
  top: 4.25rem;
  left: 50%;
  z-index: 40;
  max-width: calc(100vw - 2rem);
  padding: 0.6rem;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 1rem;
  background: rgba(14, 18, 28, 0.78);
  box-shadow: 0 1rem 2.5rem rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(16px);
  transform: translateX(-50%);
  overflow-x: auto;
  scrollbar-width: thin;
}
ol {
  display: flex;
  align-items: stretch;
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  align-items: stretch;
}
.card {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  width: 10rem;
  padding: 0.4rem 0.4rem 0.6rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 0.75rem;
  background: rgba(255, 255, 255, 0.04);
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.2s,
    background 0.2s,
    box-shadow 0.2s,
    transform 0.2s;
}
.card:hover {
  border-color: rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.07);
  transform: translateY(-2px);
}
.card[aria-current='true'] {
  border-color: #38bdf8;
  box-shadow:
    0 0 0 0.5px #38bdf8,
    0 0 1rem rgba(56, 189, 248, 0.25);
}
.shot {
  position: relative;
  display: block;
}
.card img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  border-radius: 0.5rem;
  object-fit: cover;
  background: #000;
}
.check {
  position: absolute;
  top: 0.35rem;
  right: 0.35rem;
  width: 1.1rem;
  height: 1.1rem;
  padding: 0.15rem;
  border-radius: 50%;
  background: #38bdf8;
  color: #04121c;
}
.check path {
  stroke-width: 1.8;
}
.ruler {
  display: flex;
  align-items: flex-end;
  gap: 0.4rem;
  margin-top: 0.4rem;
}
.bar {
  position: relative;
  flex: 1;
  height: 0.45rem;
  margin-bottom: 0.2rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.3);
}
.bar::before,
.bar::after,
.bar i {
  content: '';
  position: absolute;
  bottom: -1px;
  width: 1px;
  height: 0.45rem;
  background: rgba(255, 255, 255, 0.3);
}
.bar::before {
  left: 0;
}
.bar::after {
  right: 0;
}
.bar i {
  left: 50%;
  height: 0.25rem;
}
.card[aria-current='true'] .bar {
  border-color: #38bdf8;
}
.card[aria-current='true'] .bar::before,
.card[aria-current='true'] .bar::after,
.card[aria-current='true'] .bar i {
  background: #38bdf8;
}
.size {
  flex: none;
  color: var(--muted);
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.card[aria-current='true'] .size {
  color: #7dd3fc;
}
.card strong {
  margin-top: 0.15rem;
  font-size: 0.875rem;
  font-weight: 700;
}
.sub {
  color: var(--muted);
  font-size: 0.6875rem;
}
.next {
  flex: none;
  align-self: center;
  width: 0.9rem;
  height: 0.9rem;
  margin: 0 0.15rem;
  color: rgba(255, 255, 255, 0.3);
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
.drop-enter-active,
.drop-leave-active {
  transition:
    opacity 0.2s ease,
    translate 0.2s ease;
}
.drop-enter-from,
.drop-leave-to {
  opacity: 0;
  translate: 0 -0.5rem;
}
@media (prefers-reduced-motion: reduce) {
  .card,
  .chip svg,
  .fade-enter-active,
  .fade-leave-active,
  .drop-enter-active,
  .drop-leave-active {
    transition: none;
  }
}
@media (max-width: 48em) {
  .scale-menu {
    position: absolute;
    top: calc(100% + 0.6rem);
    left: 0.5rem;
    margin: 0;
  }
  .panel {
    top: 6.6rem;
    left: 0.5rem;
    width: min(17rem, calc(100vw - 1rem));
    max-width: none;
    max-height: calc(100dvh - 16rem);
    padding: 0.4rem;
    transform: none;
    overflow-x: hidden;
    overflow-y: auto;
  }
  ol {
    flex-direction: column;
    gap: 0.25rem;
  }
  .next {
    display: none;
  }
  .card {
    display: grid;
    grid-template-columns: 3rem 1fr;
    grid-template-rows: auto auto;
    column-gap: 0.65rem;
    row-gap: 0.05rem;
    align-items: center;
    width: 100%;
    padding: 0.35rem;
    border-color: transparent;
    background: none;
  }
  .card:hover {
    transform: none;
  }
  .card[aria-current='true'] {
    background: rgba(56, 189, 248, 0.08);
    box-shadow: none;
  }
  .shot {
    grid-row: 1 / 3;
  }
  .card img {
    border-radius: 0.4rem;
  }
  .check {
    display: none;
  }
  .card strong {
    grid-column: 2;
    grid-row: 1;
    margin: 0;
  }
  .sub {
    display: none;
  }
  .ruler {
    grid-column: 2;
    grid-row: 2;
    margin: 0;
  }
  .bar {
    display: none;
  }
}
</style>
