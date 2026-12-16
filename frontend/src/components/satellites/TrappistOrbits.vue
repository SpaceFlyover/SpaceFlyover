<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '../../i18n'

// 軌道半長軸 AU 和週期天數，Agol 等人 2021
const PLANETS = [
  { n: 'b', a: 0.01154, p: 1.51088 },
  { n: 'c', a: 0.0158, p: 2.42193 },
  { n: 'd', a: 0.02227, p: 4.04922 },
  { n: 'e', a: 0.02925, p: 6.10101 },
  { n: 'f', a: 0.03849, p: 9.20754 },
  { n: 'g', a: 0.04683, p: 12.35245 },
  { n: 'h', a: 0.06189, p: 18.77287 },
]
const R = 92
const k = R / 0.0619
const HZ = ['e', 'f', 'g']

const calm =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const playing = ref(!calm)
const day = ref(0)
let raf = 0
let last = 0
function frame(now: number) {
  if (last && playing.value) day.value += ((now - last) / 1000) * 1.2
  last = now
  raf = requestAnimationFrame(frame)
}
onMounted(() => (raf = requestAnimationFrame(frame)))
onBeforeUnmount(() => cancelAnimationFrame(raf))

function pos(a: number, p: number, i: number) {
  const ang = (day.value / p) * Math.PI * 2 + i * 1.7
  return { x: 100 + Math.cos(ang) * a * k, y: 100 + Math.sin(ang) * a * k }
}
</script>

<template>
  <figure class="trappist">
    <svg viewBox="0 0 200 200" role="img" :aria-label="t('TRAPPIST-1 的 7 顆行星繞著恆星轉')">
      <circle cx="100" cy="100" :r="0.0496 * k" class="hz" :stroke-width="(0.0496 - 0.0273) * k" />
      <circle
        v-for="pl in PLANETS"
        :key="'o' + pl.n"
        cx="100"
        cy="100"
        :r="pl.a * k"
        class="orbit"
      />
      <circle cx="100" cy="100" r="3.2" class="sun" />
      <g v-for="(pl, i) in PLANETS" :key="pl.n">
        <circle
          :cx="pos(pl.a, pl.p, i).x"
          :cy="pos(pl.a, pl.p, i).y"
          r="2.6"
          :class="['planet', { warm: HZ.includes(pl.n) }]"
        />
        <text :x="pos(pl.a, pl.p, i).x + 4" :y="pos(pl.a, pl.p, i).y - 3" class="name">
          {{ pl.n }}
        </text>
      </g>
    </svg>
    <figcaption>
      <span aria-live="off">{{ t('第 {n} 天', { n: Math.floor(day) }) }}</span>
      <span class="key"><i class="sw" />{{ t('可能有液態水的範圍') }}</span>
      <button type="button" class="play" @click="playing = !playing">
        <span class="mi" aria-hidden="true">{{ playing ? 'pause' : 'play_arrow' }}</span>
        {{ playing ? t('暫停') : t('播放') }}
      </button>
    </figcaption>
    <p class="note">{{ t('軌道照真實比例，行星和恆星放大很多。整個系統比水星的軌道還小。') }}</p>
  </figure>
</template>

<style scoped>
.trappist {
  margin: 0.75rem 0 0;
}
svg {
  display: block;
  width: 100%;
  max-width: 16rem;
  margin: 0 auto;
}
.hz {
  fill: none;
  stroke: rgba(95, 224, 160, 0.14);
}
.orbit {
  fill: none;
  stroke: rgba(255, 255, 255, 0.16);
  stroke-width: 0.5;
}
.sun {
  fill: #ff6f45;
}
.planet {
  fill: #c9c2b8;
}
.planet.warm {
  fill: #8fd6b0;
}
.name {
  fill: var(--muted);
  font-size: 7px;
}
figcaption {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.8rem;
  margin-top: 0.4rem;
  color: var(--muted);
  font-size: 0.8125rem;
}
.key {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
.sw {
  width: 0.8rem;
  height: 0.5rem;
  border-radius: 2px;
  background: rgba(95, 224, 160, 0.35);
}
.play {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  margin-left: auto;
  padding: 0.25rem 0.6rem;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--text);
  font-size: 0.8125rem;
  cursor: pointer;
}
.note {
  margin-top: 0.4rem;
  color: var(--muted);
  font-size: 0.75rem;
}
</style>
