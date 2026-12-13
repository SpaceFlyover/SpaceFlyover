<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { angles, aspects, chart, houseOf, signOf, SIGN_NAMES } from '../../lib/skyChart'
import { intlLocale, t } from '../../i18n'

const emit = defineEmits<{ close: [] }>()

const live = ref(true)
const now = ref(Date.now())
const timer = setInterval(() => {
  if (live.value) now.value = Date.now()
}, 60_000)
onBeforeUnmount(() => clearInterval(timer))

const SHORT: Record<string, string> = {
  sun: '日',
  moon: '月',
  mercury: '水',
  venus: '金',
  mars: '火',
  jupiter: '木',
  saturn: '土',
  uranus: '天',
  neptune: '海',
  pluto: '冥',
  node: '交',
}

const points = computed(() => chart(now.value))
const ang = computed(() => angles(now.value))
const asps = computed(() => aspects(points.value))

const C = 110

// 上升點在左邊，黃經逆時針增加
function xy(lon: number, r: number) {
  const a = ((180 + lon - ang.value.asc) * Math.PI) / 180
  return { x: C + Math.cos(a) * r, y: C - Math.sin(a) * r }
}

const marks = computed(() => {
  const sorted = [...points.value].sort((a, b) => a.lon - b.lon)
  let last = -99
  let ring = 0
  return sorted.map((p) => {
    ring = p.lon - last < 7 ? (ring + 1) % 3 : 0
    last = p.lon
    return {
      ...p,
      short: t(SHORT[p.id]!),
      at: xy(p.lon, 77 - ring * 9),
      tick: [xy(p.lon, 88), xy(p.lon, 84)],
    }
  })
})

const signs = computed(() =>
  SIGN_NAMES.map((n, k) => ({
    n,
    line: [xy(k * 30, 88), xy(k * 30, 104)],
    at: xy(k * 30 + 15, 96),
  })),
)

const cusps = computed(() => {
  const h = ang.value.houses
  return h.map((lon, k) => {
    const next = h[(k + 1) % 12]!
    const mid = lon + ((next - lon + 360) % 360) / 2
    const axis = k === 0 || k === 3 || k === 6 || k === 9
    return { k: k + 1, axis, line: [xy(lon, axis ? 38 : 50), xy(lon, 88)], num: xy(mid, 56) }
  })
})

const axes = computed(() => [
  { t: '上升', at: xy(ang.value.asc, 112) },
  { t: '天頂', at: xy(ang.value.mc, 112) },
])

const byId = computed(() => new Map(points.value.map((p) => [p.id, p])))
const lines = computed(() =>
  asps.value
    .filter((a) => a.name !== '合')
    .map((a) => ({
      ...a,
      p: xy(byId.value.get(a.a)!.lon, 50),
      q: xy(byId.value.get(a.b)!.lon, 50),
      soft: a.name === '拱' || a.name === '六合',
    })),
)

const rows = computed(() => [
  ...points.value.map((p) => ({
    id: p.id,
    name: p.name,
    sign: signOf(p.lon),
    house: houseOf(p.lon, ang.value.houses),
    retro: p.retro && p.id !== 'node',
  })),
  { id: 'asc', name: '上升', sign: signOf(ang.value.asc), house: 1, retro: false },
  { id: 'mc', name: '天頂', sign: signOf(ang.value.mc), house: 10, retro: false },
])

const pad = (n: number) => String(n).padStart(2, '0')
const local = computed(() => {
  const d = new Date(now.value + 8 * 3600_000)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
})

function pick(v: string) {
  const m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(v)
  if (!m) return
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number]
  if (y < 1000) return
  live.value = false
  now.value = Date.UTC(y, mo - 1, d, h - 8, mi)
}

const shown = computed(() =>
  new Intl.DateTimeFormat(intlLocale.value, {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(now.value),
)
const picker = useTemplateRef<HTMLInputElement>('picker')
function openPicker() {
  const el = picker.value
  if (!el) return
  try {
    el.showPicker()
  } catch {
    el.focus()
  }
}
function backToNow() {
  live.value = true
  now.value = Date.now()
}
</script>

<template>
  <section class="sky-chart" aria-labelledby="sky-chart-title">
    <header>
      <h2 id="sky-chart-title">{{ t('星盤') }}</h2>
      <span class="where">{{ t('臺北') }}</span>
      <button type="button" class="icon" :aria-label="t('關閉星盤')" @click="emit('close')">
        <span class="mi" aria-hidden="true">close</span>
      </button>
    </header>
    <div class="when">
      <button type="button" class="time" @click="openPicker">
        <span class="mi" aria-hidden="true">schedule</span>
        <span aria-live="off">{{ shown }}</span>
        <span class="visually-hidden">{{ t('，更改日期和時間') }}</span>
      </button>
      <input
        ref="picker"
        type="datetime-local"
        class="picker"
        tabindex="-1"
        aria-hidden="true"
        :value="local"
        @input="pick(($event.target as HTMLInputElement).value)"
      />
      <button
        v-if="!live"
        type="button"
        class="now"
        :aria-label="t('回到現在')"
        :title="t('回到現在')"
        @click="backToNow"
      >
        <span class="mi" aria-hidden="true">restore</span>
      </button>
    </div>
    <svg
      viewBox="-12 -12 244 244"
      role="img"
      :aria-label="t('太陽、月亮和行星在黃道十二宮與十二宮位的位置')"
    >
      <circle :cx="C" :cy="C" r="104" class="ring" />
      <circle :cx="C" :cy="C" r="88" class="ring" />
      <circle :cx="C" :cy="C" r="50" class="ring" />
      <line
        v-for="s in signs"
        :key="'l' + s.n"
        :x1="s.line[0]!.x"
        :y1="s.line[0]!.y"
        :x2="s.line[1]!.x"
        :y2="s.line[1]!.y"
        class="ring"
      />
      <text v-for="s in signs" :key="s.n" :x="s.at.x" :y="s.at.y" class="sign">{{ t(s.n) }}</text>
      <line
        v-for="c in cusps"
        :key="'c' + c.k"
        :x1="c.line[0]!.x"
        :y1="c.line[0]!.y"
        :x2="c.line[1]!.x"
        :y2="c.line[1]!.y"
        :class="c.axis ? 'axis' : 'cusp'"
      />
      <text v-for="c in cusps" :key="'n' + c.k" :x="c.num.x" :y="c.num.y" class="num">
        {{ c.k }}
      </text>
      <text v-for="a in axes" :key="a.t" :x="a.at.x" :y="a.at.y" class="axis-t">{{ t(a.t) }}</text>
      <line
        v-for="l in lines"
        :key="l.a + l.b + l.name"
        :x1="l.p.x"
        :y1="l.p.y"
        :x2="l.q.x"
        :y2="l.q.y"
        :class="['asp', { soft: l.soft }]"
      />
      <g v-for="m in marks" :key="m.id" :class="['mark', m.id]">
        <line :x1="m.tick[0]!.x" :y1="m.tick[0]!.y" :x2="m.tick[1]!.x" :y2="m.tick[1]!.y" />
        <circle :cx="m.at.x" :cy="m.at.y" r="5.5" />
        <text :x="m.at.x" :y="m.at.y">{{ m.short }}</text>
        <text v-if="m.retro && m.id !== 'node'" :x="m.at.x + 6.5" :y="m.at.y - 5" class="r">
          {{ t('逆') }}
        </text>
      </g>
    </svg>
    <details class="more">
      <summary>
        {{ t('天體位置') }}<span class="mi chev" aria-hidden="true">expand_more</span>
      </summary>
      <table class="list">
        <thead>
          <tr>
            <th scope="col">{{ t('天體') }}</th>
            <th scope="col">{{ t('星座@sign') }}</th>
            <th scope="col">{{ t('宮位') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id">
            <th scope="row">{{ t(r.name) }}</th>
            <td>
              {{ t(r.sign.sign) }} {{ r.sign.deg }}°<em v-if="r.retro">{{ t('逆行') }}</em>
            </td>
            <td>{{ t('第 {n} 宮', { n: r.house }) }}</td>
          </tr>
        </tbody>
      </table>
    </details>
    <details class="more">
      <summary>
        {{ t('相位') }}<span class="count">{{ asps.length }}</span
        ><span class="mi chev" aria-hidden="true">expand_more</span>
      </summary>
      <ul class="asps">
        <li v-for="a in asps" :key="a.a + a.b + a.name" :class="a.name">
          {{ t(byId.get(a.a)!.name) }} {{ t(a.name) }} {{ t(byId.get(a.b)!.name) }}
          <small>{{ a.orb.toFixed(1) }}°</small>
        </li>
      </ul>
    </details>
  </section>
</template>

<style scoped>
.sky-chart.sky-chart {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0.9rem 1rem 1rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.sky-chart > :is(header, div, svg, details) {
  flex: none;
}
header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}
.where {
  color: var(--muted);
  font-size: 0.8125rem;
}
.icon {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  margin-left: auto;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--muted);
  cursor: pointer;
}
.icon:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
}
.when {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: -0.35rem;
}
.time {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.6rem 0.3rem 0.45rem;
  border: 0;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.06);
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  white-space: nowrap;
  cursor: pointer;
}
.time:hover {
  background: rgba(255, 255, 255, 0.1);
}
.time .mi {
  color: var(--muted);
  font-size: 1rem;
}
.picker {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
  color-scheme: dark;
}
.now {
  display: grid;
  place-items: center;
  width: 1.9rem;
  height: 1.9rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  color: #111;
  cursor: pointer;
}
.now .mi {
  font-size: 1.1rem;
}
svg {
  width: 100%;
  max-width: 24rem;
  height: auto;
  margin: 0 auto;
  aspect-ratio: 1;
}
.more {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.more summary {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 0.1rem;
  font-size: 0.875rem;
  list-style: none;
  cursor: pointer;
}
.more summary::-webkit-details-marker {
  display: none;
}
.more .count {
  color: var(--muted);
  font-size: 0.75rem;
}
.more .chev {
  margin-left: auto;
  color: var(--muted);
  font-size: 1.2rem;
  transition: transform 0.25s ease;
}
.more[open] .chev {
  transform: rotate(180deg);
}
.more > :not(summary) {
  margin-bottom: 0.7rem;
}
.ring {
  fill: none;
  stroke: rgba(170, 195, 240, 0.35);
  stroke-width: 0.6;
}
.cusp {
  stroke: rgba(170, 195, 240, 0.22);
  stroke-width: 0.5;
}
.axis {
  stroke: rgba(255, 255, 255, 0.7);
  stroke-width: 0.9;
}
.sign {
  fill: rgba(200, 215, 240, 0.85);
  font-size: 7px;
  text-anchor: middle;
  dominant-baseline: central;
}
.num {
  fill: rgba(200, 215, 240, 0.45);
  font-size: 5.5px;
  text-anchor: middle;
  dominant-baseline: central;
}
.axis-t {
  fill: #fff;
  font-size: 6.5px;
  text-anchor: middle;
  dominant-baseline: central;
}
.asp {
  stroke: rgba(255, 138, 122, 0.6);
  stroke-width: 0.6;
}
.asp.soft {
  stroke: rgba(127, 184, 255, 0.6);
}
.mark line {
  stroke: rgba(255, 255, 255, 0.5);
  stroke-width: 0.6;
}
.mark circle {
  fill: #1a1d26;
  stroke: rgba(255, 255, 255, 0.55);
  stroke-width: 0.6;
}
.mark text {
  fill: #fff;
  font-size: 6px;
  text-anchor: middle;
  dominant-baseline: central;
}
.mark text.r {
  fill: #ffb08a;
  font-size: 4.5px;
}
.mark.sun circle {
  stroke: #ffd27a;
}
.mark.moon circle {
  stroke: #cfe0ff;
}
.list {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.list th,
.list td {
  padding: 0.2rem 0;
  text-align: left;
  font-weight: 400;
}
.list thead th {
  color: var(--muted);
  font-size: 0.75rem;
}
.list tbody th {
  color: var(--muted);
}
.list td:last-child {
  text-align: right;
}
.list em {
  margin-left: 0.3rem;
  color: #ffb08a;
  font-size: 0.6875rem;
  font-style: normal;
}
.asps {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.75rem;
}
.asps li {
  padding: 0.15rem 0.5rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.06);
}
.asps li.拱,
.asps li.六合 {
  color: #a9cfff;
}
.asps li.刑,
.asps li.沖 {
  color: #ffb3a6;
}
.asps small {
  color: var(--muted);
}
@media (max-width: 48em) {
  .sky-chart.sky-chart {
    padding-top: 0.15rem;
  }
}
</style>
