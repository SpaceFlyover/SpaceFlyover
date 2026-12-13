<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../../i18n'
import { vSeg } from '../../lib/segThumb'
import { dayOf } from '../../lib/satHistory'
import { HISTORY_SPEEDS, RANGE_MIN, SPEEDS, fmt, num } from '../../lib/satView'

const props = defineProps<{
  clock: number
  now: number
  playing: boolean
  speed: number
  stalled: boolean
  history: boolean
  series: { years: number[]; totals: number[] } | null
  inOrbit: number | null
}>()
const emit = defineEmits<{
  toggle: []
  speed: [v: number]
  live: []
  seek: [minutes: number]
  seekDay: [day: number]
  history: [on: boolean]
}>()

const FIRST = dayOf(Date.UTC(1957, 9, 4))
const today = computed(() => dayOf(props.now))
const day = computed(() => dayOf(props.clock))
const hFill = computed(() => ((day.value - FIRST) / Math.max(1, today.value - FIRST)) * 100)
const yearLabel = computed(() =>
  fmt(props.clock, { year: 'numeric', month: 'numeric', day: 'numeric' }),
)
const decades = [1960, 1970, 1980, 1990, 2000, 2010, 2020]
function decadeLeft(y: number) {
  return ((dayOf(Date.UTC(y, 0, 1)) - FIRST) / Math.max(1, today.value - FIRST)) * 100
}
const area = computed(() => {
  const s = props.series
  if (!s || !s.totals.length) return ''
  const max = Math.max(...s.totals, 1)
  const span = Math.max(1, today.value - FIRST)
  const pts = s.years.map((y, i) => {
    const d = i === s.years.length - 1 ? today.value : dayOf(Date.UTC(y, 11, 31))
    const x = ((d - FIRST) / span) * 100
    return `${x.toFixed(2)},${(30 - (s.totals[i]! / max) * 28).toFixed(2)}`
  })
  return `M0,30 L${pts.join(' L')} L100,30 Z`
})

function onSeekDay(e: Event) {
  emit('seekDay', Number((e.target as HTMLInputElement).value))
}

function bareLabel(s: number, i: number) {
  const last = (props.history ? HISTORY_SPEEDS.length : SPEEDS.length) - 1
  if (i === last) return speedLabel(s)
  const h = HISTORY_SPEEDS.find((x) => x.v === s)
  return h ? t(h.short) : String(s)
}

function speedLabel(s: number) {
  const h = HISTORY_SPEEDS.find((x) => x.v === s)
  return h ? t(h.t) : `${s}×`
}

const offset = computed(() => Math.round((props.clock - props.now) / 60_000))
const live = computed(() => props.playing && props.speed === 1 && Math.abs(offset.value) < 1)
const dateLabel = computed(() =>
  fmt(props.clock, { month: 'numeric', day: 'numeric', weekday: 'short' }),
)
const timeLabel = computed(() =>
  fmt(props.clock, { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
)
const offsetLabel = computed(() => {
  const m = Math.abs(offset.value)
  if (m < 1) return t('現在')
  const h = Math.floor(m / 60)
  const later = offset.value > 0
  if (h >= 24 * 365) {
    const n = Math.floor(h / 24 / 365)
    return later ? t('{n} 年後', { n }) : t('{n} 年前', { n })
  }
  if (h >= 24 * 60) {
    const n = Math.floor(h / 24 / 30)
    return later ? t('{n} 個月後', { n }) : t('{n} 個月前', { n })
  }
  const text =
    h >= 24
      ? t('{d} 天 {h} 小時', { d: Math.floor(h / 24), h: h % 24 })
      : h
        ? t('{h} 小時 {m} 分', { h, m: m % 60 })
        : t('{m} 分鐘', { m })
  return later ? t('{time}後', { time: text }) : t('{time}前', { time: text })
})
const days = [-3, -2, -1, 0, 1, 2, 3]
const fill = computed(() => ((offset.value + RANGE_MIN) / (RANGE_MIN * 2)) * 100)

function onSeek(e: Event) {
  emit('seek', Number((e.target as HTMLInputElement).value))
}
</script>

<template>
  <section class="timeline" :class="{ hist: history }" :aria-label="t('時間')">
    <button
      type="button"
      class="play"
      :aria-label="playing ? t('暫停') : t('播放')"
      :aria-pressed="!playing"
      @click="emit('toggle')"
    >
      <span class="mi" aria-hidden="true">{{ playing ? 'pause' : 'play_arrow' }}</span>
    </button>
    <div class="time" aria-live="off">
      <strong>{{ history ? yearLabel : timeLabel }}</strong>
      <span>{{
        history
          ? inOrbit === null
            ? t('計算中')
            : t('在軌 {n} 個物體', { n: num(inOrbit) })
          : dateLabel
      }}</span>
    </div>
    <div v-if="history" class="track hist" :style="{ '--fill': hFill + '%' }">
      <svg class="area" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
        <path :d="area" />
      </svg>
      <label for="sat-day" class="visually-hidden">{{ t('調整日期，從 1957 年到今天') }}</label>
      <input
        id="sat-day"
        type="range"
        :min="FIRST"
        :max="today"
        step="1"
        :value="day"
        :aria-valuetext="yearLabel"
        @input="onSeekDay"
      />
      <div class="ticks dec" aria-hidden="true">
        <span v-for="y in decades" :key="y" :style="{ left: decadeLeft(y) + '%' }">{{ y }}</span>
      </div>
    </div>
    <div v-else class="track" :style="{ '--fill': fill + '%' }">
      <label for="sat-time" class="visually-hidden">{{ t('調整時間，往前或往後三天') }}</label>
      <input
        id="sat-time"
        type="range"
        :min="-RANGE_MIN"
        :max="RANGE_MIN"
        step="1"
        :value="offset"
        :aria-valuetext="offsetLabel"
        @input="onSeek"
      />
      <div class="ticks" aria-hidden="true">
        <span v-for="d in days" :key="d">{{ d === 0 ? t('今天') : d > 0 ? `+${d}` : `${d}` }}</span>
      </div>
    </div>
    <div class="state" aria-live="off">
      <span v-if="stalled && playing && speed > 1 && !history" role="status">{{
        t('計算中')
      }}</span>
      <span v-else-if="live && !history" class="live">{{ t('即時') }}</span>
      <button v-else type="button" class="now" @click="emit('live')">
        {{ t('回到現在') }}<small>{{ offsetLabel }}</small>
      </button>
    </div>
    <div v-seg class="speeds" role="group" :aria-label="t('播放速度')">
      <button
        v-for="(s, i) in history ? HISTORY_SPEEDS.map((h) => h.v) : SPEEDS"
        :key="s"
        type="button"
        :aria-pressed="speed === s"
        :aria-label="speedLabel(s)"
        @click="emit('speed', s)"
      >
        <span class="full" aria-hidden="true">{{ speedLabel(s) }}</span>
        <span class="bare" aria-hidden="true">{{ bareLabel(s, i) }}</span>
      </button>
    </div>
    <div v-seg class="speeds modes" role="group" :aria-label="t('時間範圍')">
      <button type="button" :aria-pressed="!history" @click="emit('history', false)">
        {{ t('近三天') }}
      </button>
      <button type="button" :aria-pressed="history" @click="emit('history', true)">
        {{ t('歷史') }}
      </button>
    </div>
    <p v-if="history" class="note">
      {{ t('只顯示現在還在運作的衛星。一個月以前的位置只是示意。') }}
    </p>
  </section>
</template>

<style scoped>
.timeline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  padding: 0.55rem 0.75rem 0.55rem 0.55rem;
}
.play {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 0;
  border-radius: 50%;
  background: var(--text);
  color: #111;
  cursor: pointer;
}
.play:hover {
  background: #fff;
}
.play .mi {
  font-size: 1.4rem;
}
.time {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  min-width: 5.6rem;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}
.time strong {
  color: var(--text);
  font-size: 1.0625rem;
  font-weight: 500;
}
.time span {
  color: var(--muted);
  font-size: 0.75rem;
}
.track {
  flex: 1;
  min-width: 8rem;
  padding-top: 0.9rem;
}
.track input {
  display: block;
  width: 100%;
  height: 1rem;
  margin: 0;
  background: transparent;
  appearance: none;
  cursor: pointer;
}
.track input::-webkit-slider-runnable-track {
  height: 3px;
  border-radius: 2px;
  background: linear-gradient(
    90deg,
    var(--text) var(--fill),
    rgba(255, 255, 255, 0.16) var(--fill)
  );
}
.track input::-moz-range-track {
  height: 3px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.16);
}
.track input::-moz-range-progress {
  height: 3px;
  border-radius: 2px;
  background: var(--text);
}
.track input::-webkit-slider-thumb {
  width: 0.9rem;
  height: 0.9rem;
  margin-top: calc(-0.45rem + 1.5px);
  border: 0;
  border-radius: 50%;
  background: #fff;
  appearance: none;
}
.track input::-moz-range-thumb {
  width: 0.9rem;
  height: 0.9rem;
  border: 0;
  border-radius: 50%;
  background: #fff;
}
.track input:focus-visible {
  outline: 2px solid var(--text);
  outline-offset: 4px;
}
.note {
  flex-basis: 100%;
  margin: -0.25rem 0 0 3.5rem;
  color: var(--faint);
  font-size: 0.6875rem;
}
.track.hist {
  position: relative;
  padding-top: 0;
}
.area {
  display: block;
  width: 100%;
  height: 1.6rem;
  margin-bottom: -0.55rem;
}
.area path {
  fill: rgba(92, 194, 255, 0.22);
  stroke: rgba(92, 194, 255, 0.6);
  stroke-width: 0.6;
  vector-effect: non-scaling-stroke;
}
.ticks.dec {
  position: relative;
  height: 1em;
}
.ticks.dec span {
  position: absolute;
  transform: translateX(-50%);
}
.ticks {
  display: flex;
  justify-content: space-between;
  margin-top: 0.15rem;
  color: var(--faint);
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
}
.state {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  min-width: 5rem;
  color: var(--muted);
  font-size: 0.8125rem;
}
.live {
  color: var(--text);
}
.live::before {
  content: '';
  display: inline-block;
  width: 0.4rem;
  height: 0.4rem;
  margin-right: 0.4rem;
  border-radius: 50%;
  background: #7ee2a8;
  vertical-align: 0.1em;
}
.now {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.2rem 0.5rem;
  border: 0;
  border-radius: 0.45rem;
  background: none;
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  line-height: 1.3;
  cursor: pointer;
}
.now:hover {
  background: rgba(255, 255, 255, 0.08);
}
.now small {
  color: var(--muted);
  font-size: 0.6875rem;
}
.speeds {
  display: flex;
  flex-shrink: 0;
  gap: 0.15rem;
  padding: 0.2rem;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.06);
}
.speeds button {
  min-width: 2.6rem;
  padding: 0.3rem 0.4rem;
  border: 0;
  border-radius: 0.45rem;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}
.speeds button:hover {
  color: var(--text);
}
.speeds .bare {
  display: none;
}
.speeds button[aria-pressed='true'] {
  background: var(--text);
  color: #111;
}
@media (max-width: 48em) {
  .timeline {
    position: relative;
    flex-wrap: wrap;
    gap: 0.5rem 0.3rem;
    padding: 2.3rem 0.5rem 0.5rem 0.5rem;
  }
  .speeds .full {
    display: none;
  }
  .speeds .bare {
    display: inline;
  }
  .play {
    width: 2.1rem;
    height: 2.1rem;
  }
  .time {
    min-width: 0;
    margin-left: 0.4rem;
  }
  .speeds:not(.modes) {
    margin: 0 auto;
  }
  .time strong {
    font-size: 1rem;
  }
  .time span {
    font-size: 0.6875rem;
  }
  .track {
    order: 5;
    flex-basis: 100%;
    padding-top: 0.25rem;
  }
  .state {
    position: absolute;
    top: 0.45rem;
    right: 0.6rem;
    min-width: 0;
    justify-content: flex-end;
    font-size: 0.75rem;
  }
  .now {
    flex-direction: row;
    gap: 0.3rem;
    padding: 0.1rem 0.3rem;
    font-size: 0.75rem;
  }
  .speeds {
    gap: 0.1rem;
    padding: 0.125rem;
  }
  .speeds button {
    min-width: 0;
    padding: 0.3rem 0.3rem;
    font-size: 0.75rem;
  }
  .speeds:not(.modes) button {
    width: 1.8rem;
    padding: 0.3rem 0;
    text-align: center;
  }
  .timeline.hist .speeds:not(.modes) button {
    width: auto;
    padding: 0.3rem 0.35rem;
  }
}
</style>
