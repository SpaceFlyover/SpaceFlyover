<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { BODIES, BODY, texURL, thumbStyle, type Body } from '../../lib/spaceBodies'
import { t } from '../../i18n'
import { num } from '../../i18n/units'

const emit = defineEmits<{ close: [] }>()
const dlg = ref<HTMLDialogElement | null>(null)

const KINDS = new Set(['類地行星', '氣態巨行星', '冰巨行星', '矮行星', '衛星'])
const MAX = BODY.get('jupiter')!.radiusKm
const SUN = BODY.get('sun')!.radiusKm
const PX = 11.25

const items = BODIES.filter((b) => KINDS.has(b.kind) && b.radiusKm >= 500)
  .sort((a, b) => b.radiusKm - a.radiusKm)
  .map((b) => ({ b, size: Math.max(0.15, (b.radiusKm / MAX) * PX) }))

const SUN_BODY = BODY.get('sun')!
const toJupiter = Math.round(SUN / MAX)
const toEarth = Math.round(SUN / BODY.get('earth')!.radiusKm)

function look(b: Body): Record<string, string> {
  const tex = b.id === 'saturn' ? texURL(b) : undefined
  return tex ? { backgroundImage: `url(${tex})`, backgroundSize: 'cover' } : thumbStyle(b)
}

onMounted(() => dlg.value?.showModal())
</script>

<template>
  <dialog ref="dlg" class="compare" aria-labelledby="compare-title" @close="emit('close')">
    <div class="head">
      <div>
        <h2 id="compare-title">{{ t('大小對比') }}</h2>
        <p>
          {{
            t(
              '太陽以外照真實半徑排列。木衛三和土衛六比水星還大。太陽縮小畫，它的直徑大約是木星的 {j} 倍、地球的 {e} 倍。',
              { j: toJupiter, e: toEarth },
            )
          }}
        </p>
      </div>
      <button type="button" class="close" :aria-label="t('關閉')" @click="dlg?.close()">
        <span class="mi" aria-hidden="true">close</span>
      </button>
    </div>
    <ul class="row">
      <li class="sun">
        <span
          class="ball"
          :style="{ ...thumbStyle(SUN_BODY), width: `${PX * 1.3}rem`, height: `${PX * 1.3}rem` }"
          aria-hidden="true"
        ></span>
        <span class="name">{{ t('太陽') }}</span>
        <span class="km">{{ t('{n} 公里', { n: num(SUN) }) }}</span>
      </li>
      <li class="gap" aria-hidden="true">
        <span class="cut"></span>
        <span class="times">{{ t('實際 ×{n}', { n: toJupiter }) }}</span>
      </li>
      <li v-for="{ b, size } in items" :key="b.id">
        <span v-if="b.id === 'earth'" class="home">{{ t('我們的家') }}</span>
        <span
          class="body"
          :style="{ width: `${b.id === 'saturn' ? size * 2.27 : size}rem`, height: `${size}rem` }"
          aria-hidden="true"
        >
          <span
            v-if="b.id === 'saturn'"
            class="ring back"
            :style="{ width: `${size * 2.27}rem` }"
          ></span>
          <span
            class="ball"
            :style="{ ...look(b), width: `${size}rem`, height: `${size}rem` }"
          ></span>
          <span
            v-if="b.id === 'saturn'"
            class="ring front"
            :style="{ width: `${size * 2.27}rem` }"
          ></span>
        </span>
        <span class="name">{{ t(b.name) }}</span>
        <span class="km">{{ t('{n} 公里', { n: num(b.radiusKm) }) }}</span>
      </li>
    </ul>
  </dialog>
</template>

<style scoped>
.compare {
  width: min(64rem, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  padding: 1rem 1.1rem 0.6rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 1rem;
  background: rgba(16, 18, 24, 0.94);
  color: var(--text);
  box-shadow: 0 0.75rem 2.5rem rgba(0, 0, 0, 0.45);
}
.compare::backdrop {
  background: rgba(0, 0, 0, 0.55);
}
.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}
h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 500;
}
.head p {
  max-width: 40em;
  margin: 0.3rem 0 0;
  color: var(--muted);
  font-size: 0.8125rem;
  line-height: 1.6;
}
.close {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--muted);
  cursor: pointer;
}
.close:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
}
.row {
  display: flex;
  align-items: flex-end;
  gap: 1.25rem;
  margin: 1rem 0 0;
  padding: 0 0.25rem 0.75rem;
  overflow-x: auto;
  list-style: none;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.2) transparent;
}
li {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  min-width: 3.5rem;
}
.gap {
  align-self: stretch;
  justify-content: center;
  gap: 0.4rem;
  min-width: 2.5rem;
}
.cut {
  width: 1.1rem;
  height: 2.4rem;
  border-left: 2px solid var(--muted);
  border-right: 2px solid var(--muted);
  transform: skewX(-20deg);
}
.times {
  color: var(--muted);
  font-size: 0.75rem;
  white-space: nowrap;
}
.body {
  position: relative;
  display: grid;
  place-items: center;
}
.ring {
  position: absolute;
  top: 50%;
  left: 50%;
  aspect-ratio: 1 / 0.28;
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    transparent 54%,
    rgba(160, 145, 120, 0.55) 56%,
    rgba(214, 199, 166, 0.9) 68%,
    rgba(120, 110, 95, 0.35) 79%,
    rgba(230, 216, 183, 0.85) 82%,
    rgba(190, 175, 145, 0.7) 96%,
    transparent 100%
  );
  transform: translate(-50%, -50%) rotate(-14deg);
}
.ring.front {
  clip-path: inset(50% 0 0 0);
}
.ball {
  position: relative;
  border-radius: 50%;
  background-color: #000;
  background-position: center;
  box-shadow: inset -0.3em -0.3em 0.8em rgba(0, 0, 0, 0.55);
}
.home {
  position: relative;
  margin-bottom: 1.4rem;
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
  background: rgba(124, 196, 255, 0.2);
  color: #bfe2ff;
  font-size: 0.9375rem;
  font-weight: 500;
  white-space: nowrap;
}
.home::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  width: 2px;
  height: 1.1rem;
  background: #9fd2ff;
  transform: translateX(-50%);
}
.name {
  margin-top: 0.5rem;
  font-size: 0.8125rem;
  white-space: nowrap;
}
.km {
  color: var(--muted);
  font-size: 0.75rem;
  white-space: nowrap;
}
</style>
