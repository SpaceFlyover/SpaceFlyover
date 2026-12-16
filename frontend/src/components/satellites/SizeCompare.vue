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

// 恆星半徑，單位是太陽半徑。紅超巨星的大小都是估計值，不同研究差很多
const STAR_SIZES = [
  { name: '太陽', r: 1, color: '#ffd27a' },
  { name: '天狼星', r: 1.7, color: '#cfe0ff' },
  { name: '大角星', r: 25, color: '#ffb46b' },
  { name: '畢宿五', r: 45, color: '#ffa25c' },
  { name: '參宿七', r: 74, color: '#bcd4ff' },
  { name: '心宿二', r: 680, color: '#ff7a4a' },
  { name: '參宿四', r: 760, color: '#ff8a4f' },
  { name: '盾牌座 UY', r: 910, color: '#ff6f45' },
  { name: '大犬座 VY', r: 1420, color: '#ff5d3d' },
  { name: '史蒂文森 2-18', r: 2150, color: '#ff4f38' },
]
const AU_RSUN = 215
const ORBITS = [
  { name: '水星', au: 0.39 },
  { name: '金星', au: 0.72 },
  { name: '地球', au: 1 },
  { name: '火星', au: 1.52 },
  { name: '木星', au: 5.2 },
  { name: '土星', au: 9.54 },
]
function reach(r: number): string {
  const au = r / AU_RSUN
  const inside = ORBITS.filter((o) => o.au < au)
  const last = inside[inside.length - 1]
  if (!last) return t('放在太陽的位置，還到不了水星')
  if (last.name === '土星') return t('放在太陽的位置，會超過土星的軌道')
  return t('放在太陽的位置，會超過{p}的軌道', { p: t(last.name) })
}
function starRow(list: typeof STAR_SIZES, maxRem: number) {
  const big = Math.max(...list.map((x) => x.r))
  return list.map((x) => ({ ...x, size: Math.max(0.25, (x.r / big) * maxRem) }))
}
const smallStars = starRow(STAR_SIZES.slice(0, 5), 8)
const bigStars = starRow(STAR_SIZES.slice(4), 13)
function starBall(color: string): Record<string, string> {
  return { background: `radial-gradient(circle at 40% 38%, #fff6e0, ${color} 55%, #3a1408 120%)` }
}
const view = ref<'planets' | 'stars'>('planets')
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
        <div class="tabs" role="group" :aria-label="t('對比項目')">
          <button type="button" :aria-pressed="view === 'planets'" @click="view = 'planets'">
            {{ t('行星和衛星') }}
          </button>
          <button type="button" :aria-pressed="view === 'stars'" @click="view = 'stars'">
            {{ t('恆星') }}
          </button>
        </div>
        <p v-if="view === 'stars'">
          {{
            t(
              '兩排各自照比例畫。參宿七在兩排都有，可以拿來對照。紅超巨星的大小是估計值，不同研究差很多。',
            )
          }}
        </p>
        <p v-else>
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
    <template v-if="view === 'stars'">
      <ul v-for="(row, k) in [smallStars, bigStars]" :key="k" class="row stars">
        <li v-for="x in row" :key="x.name">
          <span
            class="ball"
            :style="{ ...starBall(x.color), width: `${x.size}rem`, height: `${x.size}rem` }"
            aria-hidden="true"
          ></span>
          <span class="name">{{ t(x.name) }}</span>
          <span class="km">{{ t('太陽的 {n} 倍', { n: x.r < 10 ? String(x.r) : num(x.r) }) }}</span>
          <span v-if="x.r > 50" class="km reach">{{ reach(x.r) }}</span>
        </li>
      </ul>
    </template>
    <ul v-else class="row">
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
.tabs {
  display: flex;
  gap: 0.3rem;
  margin-top: 0.5rem;
}
.tabs button {
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}
.tabs button[aria-pressed='true'] {
  border-color: transparent;
  background: rgba(255, 255, 255, 0.14);
  color: var(--text);
}
.stars li {
  max-width: 9rem;
}
.km.reach {
  max-width: 8.5rem;
  white-space: normal;
  text-align: center;
  line-height: 1.4;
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
