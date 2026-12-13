<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { vSeg } from '../../lib/segThumb'
import SatFlag from './SatFlag.vue'
import { computed } from 'vue'
import { t } from '../../i18n'
import { COUNTRIES, GROUPS, ORBITS, displayName, type Meta } from '../../lib/satellites'
import {
  KINDS,
  LAYERS,
  PICKS,
  PLACES,
  PRESETS,
  SIZES,
  compass,
  isDefault,
  num,
  presetFilters,
  type ColorBy,
  type Filters,
  type Layers,
  type Place,
  type PresetId,
} from '../../lib/satView'

type Tab = 'explore' | 'filter' | 'overhead' | 'layers'

const props = defineProps<{
  tab: Tab
  meta: Meta | null
  counts: { orbit: number[]; country: number[]; group: number[]; taiwan: number } | null
  filters: Filters
  colorBy: ColorBy
  shown: number
  overhead: { i: number; el: number; az: number }[] | null
  selected: number | null
  layers: Layers
  ringsTooMany: boolean
  debris: 'idle' | 'loading' | 'ready' | 'failed'
  debrisCounts: number[]
  place: Place
  locating: boolean
  pointSize: number
  daily: { i: number; name: string; note: string } | null
  today: { n: number; years: number; first: string | null; md: string } | null
  events: { norad: number; year: number; kind: 'launch' | 'decay'; name: string; up: boolean }[]
}>()
const emit = defineEmits<{
  pick: [i: number]
  pickNorad: [norad: number]
  filters: [f: Filters]
  colorBy: [c: ColorBy]
  tab: [t: Tab]
  layer: [id: keyof Layers, on: boolean]
  place: [id: string]
  size: [k: number]
  view: [dist: number | null, lat: number | null]
  close: []
}>()

const COLOR_MODES: { v: ColorBy; t: string }[] = [
  { v: 'orbit', t: '軌道' },
  { v: 'country', t: '國家' },
  { v: 'group', t: '星座' },
  { v: 'era', t: '年代' },
]

const HEIGHTS = [
  { t: '預設', d: 7 },
  { t: '低軌道', d: 2.4 },
  { t: '中軌道', d: 9 },
  { t: '同步軌道', d: 16 },
]
const LATS = [
  { t: '赤道', v: 0 },
  { t: '臺灣', v: 23.7 },
  { t: '北極', v: 90 },
  { t: '南極', v: -90 },
]

const placeId = computed(() => PLACES.find((p) => p.label === props.place.label)?.id ?? 'me')

function showDay() {
  if (props.today) emit('filters', { ...presetFilters('all'), launchDay: props.today.md })
}

const kindOf = (id: string) => KINDS.slice(1).find((k) => k.layer === id)
const noObjects = computed(() => props.debrisCounts.slice(1).every((n) => !n))
const total = computed(() => props.meta?.kind.filter((k) => k === 0).length ?? 0)

const orbitBars = computed(() => {
  const c = props.counts
  if (!c) return []
  const sum = c.orbit.reduce((a, b) => a + b, 0) || 1
  return ORBITS.map((o) => ({ ...o, n: c.orbit[o.id]!, w: (c.orbit[o.id]! / sum) * 100 }))
})

const activePreset = computed<PresetId | null>(() => {
  const f = props.filters
  if (f.onlyOverhead) return null
  for (const p of PRESETS) {
    const g = presetFilters(p.id)
    if (
      g.onlyTaiwan === f.onlyTaiwan &&
      g.orbits.every((v, k) => v === f.orbits[k]) &&
      g.countries.every((v, k) => v === f.countries[k]) &&
      g.groups.every((v, k) => v === f.groups[k])
    )
      return p.id
  }
  return null
})

function preset(id: PresetId) {
  emit('filters', { ...presetFilters(id), onlyOverhead: props.filters.onlyOverhead })
}

function toggle(kind: 'orbits' | 'countries' | 'groups', k: number) {
  const arr = [...props.filters[kind]]
  arr[k] = !arr[k]
  emit('filters', { ...props.filters, [kind]: arr, onlyTaiwan: false })
}

function only(kind: 'orbits' | 'countries' | 'groups', k: number) {
  const arr = props.filters[kind].map((_, j) => j === k)
  emit('filters', { ...props.filters, [kind]: arr, onlyTaiwan: false })
}

function setFlag(key: 'onlyTaiwan' | 'onlyOverhead', v: boolean) {
  emit('filters', { ...props.filters, [key]: v })
}

const overheadRows = computed(() => {
  const m = props.meta
  if (!m || !props.overhead) return []
  return props.overhead.slice(0, 60).map((o) => ({
    i: o.i,
    name: displayName(m.names[o.i]!),
    orbit: t(ORBITS[m.orbit[o.i]!]!.label),
    color: ORBITS[m.orbit[o.i]!]!.color,
    el: o.el,
    dir: compass(o.az),
  }))
})

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'explore', label: '探索', icon: 'explore' },
  { id: 'filter', label: '篩選', icon: 'tune' },
  { id: 'overhead', label: '頭頂上空', icon: 'radar' },
  { id: 'layers', label: '圖層', icon: 'layers' },
]
</script>

<template>
  <section class="panel" aria-labelledby="sat-panel-title">
    <header>
      <div class="head-row">
        <h2 id="sat-panel-title">{{ t('衛星') }}</h2>
        <button type="button" class="icon" :aria-label="t('收起面板')" @click="emit('close')">
          <span class="mi" aria-hidden="true">close</span>
        </button>
      </div>
      <div v-seg class="tabs" role="group" :aria-label="t('面板')">
        <button
          v-for="b in TABS"
          :key="b.id"
          type="button"
          :aria-pressed="tab === b.id"
          @click="emit('tab', b.id)"
        >
          <span class="mi" aria-hidden="true">{{ b.icon }}</span>{{ t(b.label) }}
        </button>
      </div>
    </header>

    <div class="body">
      <template v-if="tab === 'explore'">
        <div class="stats" aria-live="off">
          <div>
            <span class="k">{{ t('運作中') }}</span>
            <strong>{{ num(total) }}</strong>
          </div>
          <div>
            <span class="k">{{ t('畫面上') }}</span>
            <strong>{{ num(shown) }}</strong>
          </div>
          <div class="tw">
            <span class="k">{{ t('臺灣') }}</span>
            <strong>{{ counts ? counts.taiwan : '—' }}</strong>
          </div>
        </div>

        <h3>{{ t('今天') }}</h3>
        <ul class="feats">
          <li v-if="daily">
            <button
              type="button"
              :aria-current="selected === daily.i ? 'true' : undefined"
              @click="emit('pick', daily.i)"
            >
              <span class="ic" aria-hidden="true"><span class="mi">satellite_alt</span></span>
              <strong>{{ t('每日衛星：{name}', { name: daily.name }) }}</strong>
              <span>{{ daily.note }}</span>
            </button>
          </li>
          <li v-if="today && today.n" class="blue">
            <button
              type="button"
              :aria-current="filters.launchDay === today.md ? 'true' : undefined"
              @click="showDay"
            >
              <span class="ic" aria-hidden="true"><span class="mi">calendar_month</span></span>
              <strong>{{ t('歷史上的今天') }}</strong>
              <span>{{
                t('還在軌道上的有 {n} 顆是這天發射的。最早在 {year} 年。', {
                  n: num(today.n),
                  year: today.first ?? '',
                })
              }}</span>
            </button>
          </li>
        </ul>

        <template v-if="events.length">
          <h3>{{ t('這一天') }}</h3>
          <ul class="rows picks events">
            <li v-for="e in events" :key="e.norad + e.kind">
              <button v-if="e.up" type="button" @click="emit('pickNorad', e.norad)">
                <span class="av yr">{{ e.year }}</span>
                <strong>{{ t(e.name) }}</strong>
                <span>{{ e.kind === 'launch' ? t('發射') : t('墜入大氣層') }}</span>
                <span class="mi ch" aria-hidden="true">chevron_right</span>
              </button>
              <div v-else class="row">
                <span class="av yr">{{ e.year }}</span>
                <strong>{{ t(e.name) }}</strong>
                <span>{{ e.kind === 'launch' ? t('發射') : t('墜入大氣層') }}</span>
              </div>
            </li>
          </ul>
        </template>

        <h3>{{ t('常看的衛星') }}</h3>
        <ul class="rows picks">
          <li v-for="p in PICKS" :key="p.norad">
            <button
              type="button"
              :aria-current="
                selected !== null && meta?.norad[selected] === p.norad ? 'true' : undefined
              "
              @click="emit('pickNorad', p.norad)"
            >
              <span class="av"><SatFlag :code="p.flag" /></span>
              <strong>{{ t(p.label) }}</strong>
              <span>{{ t(p.note) }}</span>
              <span class="mi ch" aria-hidden="true">chevron_right</span>
            </button>
          </li>
        </ul>

        <h3>{{ t('軌道高度') }}</h3>
        <div class="stack" aria-hidden="true">
          <i
            v-for="b in orbitBars"
            :key="b.id"
            :style="{ width: b.w + '%', background: b.color }"
          ></i>
        </div>
        <ul class="kv">
          <li v-for="b in orbitBars" :key="b.id">
            <span><i :style="{ background: b.color }" aria-hidden="true"></i>{{ t(b.label) }}</span>
            <span>{{ num(b.n) }}</span>
          </li>
        </ul>
      </template>

      <template v-else-if="tab === 'filter'">
        <h3>{{ t('快速篩選') }}</h3>
        <div v-seg class="seg wrap" role="group" :aria-label="t('快速篩選')">
          <button
            v-for="p in PRESETS"
            :key="p.id"
            type="button"
            :aria-pressed="activePreset === p.id"
            @click="preset(p.id)"
          >
            {{ t(p.label) }}
          </button>
        </div>

        <h3>{{ t('顏色') }}</h3>
        <fieldset v-seg class="seg">
          <legend class="visually-hidden">{{ t('依什麼分顏色') }}</legend>
          <label v-for="o in COLOR_MODES" :key="o.v">
            <input
              type="radio"
              name="sat-color"
              :value="o.v"
              :checked="colorBy === o.v"
              @change="emit('colorBy', o.v)"
            />{{ t(o.t) }}
          </label>
        </fieldset>

        <fieldset
          v-for="g in [
            { kind: 'orbits', title: '軌道', list: ORBITS, n: counts?.orbit, by: 'orbit' },
            {
              kind: 'countries',
              title: '國家',
              list: COUNTRIES,
              n: counts?.country,
              by: 'country',
            },
            { kind: 'groups', title: '星座', list: GROUPS, n: counts?.group, by: 'group' },
          ] as const"
          :key="g.kind"
          class="checks"
        >
          <legend>{{ t(g.title) }}</legend>
          <label v-for="o in g.list" :key="o.id" @dblclick.prevent="only(g.kind, o.id)">
            <input
              type="checkbox"
              :checked="filters[g.kind][o.id]"
              :disabled="filters.onlyTaiwan"
              @change="toggle(g.kind, o.id)"
            />
            <i
              :style="{ background: colorBy === g.by ? o.color : '#5f6368' }"
              aria-hidden="true"
            ></i>
            <span class="name">{{ t(o.label) }}</span>
            <span class="n">{{ g.n ? num(g.n[o.id]!) : '' }}</span>
          </label>
        </fieldset>

        <label class="switch">
          <input
            type="checkbox"
            role="switch"
            :checked="filters.onlyTaiwan"
            @change="setFlag('onlyTaiwan', ($event.target as HTMLInputElement).checked)"
          />
          <span class="knob" aria-hidden="true"></span>
          {{ t('只看臺灣的衛星') }}
        </label>
        <button
          v-if="!isDefault(filters)"
          type="button"
          class="text-btn"
          @click="emit('filters', presetFilters('all'))"
        >
          {{ t('清除篩選') }}
        </button>
      </template>

      <template v-else-if="tab === 'layers'">
        <h3>{{ t('視角') }}</h3>
        <div class="seg wrap" role="group" :aria-label="t('鏡頭高度')">
          <button v-for="h in HEIGHTS" :key="h.t" type="button" @click="emit('view', h.d, null)">
            {{ t(h.t) }}
          </button>
        </div>
        <div class="seg wrap gap" role="group" :aria-label="t('鏡頭緯度')">
          <button v-for="l in LATS" :key="l.t" type="button" @click="emit('view', null, l.v)">
            {{ t(l.t) }}
          </button>
        </div>

        <h3>{{ t('衛星大小') }}</h3>
        <fieldset v-seg class="seg">
          <legend class="visually-hidden">{{ t('衛星大小') }}</legend>
          <label v-for="k in SIZES" :key="k">
            <input
              type="radio"
              name="sat-size"
              :value="k"
              :checked="pointSize === k"
              @change="emit('size', k)"
            />{{ k }}×
          </label>
        </fieldset>

        <h3>{{ t('圖層') }}</h3>
        <label v-for="l in LAYERS" :key="l.id" class="switch row">
          <input
            type="checkbox"
            role="switch"
            :checked="layers[l.id]"
            @change="emit('layer', l.id, ($event.target as HTMLInputElement).checked)"
          />
          <span class="knob" aria-hidden="true"></span>
          <span class="layer-name">
            <i
              v-if="kindOf(l.id)"
              :style="{ background: kindOf(l.id)!.color }"
              aria-hidden="true"
            ></i
            >{{ t(l.label) }}
            <span v-if="kindOf(l.id) && debris === 'ready' && !noObjects" class="muted">{{
              num(debrisCounts[KINDS.indexOf(kindOf(l.id)!)] ?? 0)
            }}</span>
          </span>
        </label>
        <p v-if="debris === 'loading'" class="muted">{{ t('殘骸和碎片載入中…') }}</p>
        <p v-else-if="debris === 'failed'" class="muted">
          {{ t('殘骸和碎片載入失敗。請稍後再試。') }}
        </p>
        <p v-else-if="debris === 'ready' && noObjects" class="muted">
          {{ t('殘骸和碎片還沒有資料。') }}
        </p>
        <p v-if="layers.orbits && ringsTooMany" class="muted">
          {{ t('超過 3,000 顆時不顯示軌道線。先用篩選縮小範圍。') }}
        </p>
      </template>

      <template v-else>
        <div class="place">
          <label for="sat-place">{{ t('觀看地點') }}</label>
          <select
            id="sat-place"
            :value="placeId"
            @change="emit('place', ($event.target as HTMLSelectElement).value)"
          >
            <option v-if="placeId === 'me'" value="me">{{ t(place.label) }}</option>
            <option v-for="p in PLACES" :key="p.id" :value="p.id">{{ t(p.label) }}</option>
          </select>
          <button
            type="button"
            class="text-btn"
            :disabled="locating"
            @click="emit('place', 'locate')"
          >
            <span class="mi" aria-hidden="true">near_me</span
            >{{ locating ? t('定位中') : t('用我的位置') }}
          </button>
        </div>
        <label class="switch">
          <input
            type="checkbox"
            role="switch"
            :checked="filters.onlyOverhead"
            @change="setFlag('onlyOverhead', ($event.target as HTMLInputElement).checked)"
          />
          <span class="knob" aria-hidden="true"></span>
          {{ t('地球上只顯示這些') }}
        </label>
        <p class="muted" aria-live="off">
          {{ overhead ? t('仰角 10 度以上有 {n} 顆', { n: num(overhead.length) }) : t('計算中') }}
        </p>
        <ul v-if="overhead" class="rows over" aria-live="off">
          <li v-for="r in overheadRows" :key="r.i">
            <button
              type="button"
              :aria-current="selected === r.i ? 'true' : undefined"
              @click="emit('pick', r.i)"
            >
              <strong>{{ r.name }}</strong>
              <span>{{ r.orbit }}</span>
              <em
                >{{ r.el }}°<small>{{ r.dir }}</small></em
              >
            </button>
          </li>
        </ul>
      </template>
    </div>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
header {
  padding: 0.55rem 0.75rem 0.6rem;
}
.head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 -0.25rem 0.45rem 0.2rem;
}
.head-row h2 {
  margin: 0;
  color: var(--text);
  font-size: 0.9375rem;
  font-weight: 500;
}
.tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.125rem;
  padding: 0.2rem;
  border-radius: 0.65rem;
  background: rgba(255, 255, 255, 0.05);
}
.tabs button {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
  padding: 0.35rem 0 0.3rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 0.72rem;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.2s;
}
.tabs .mi {
  font-size: 1.1rem;
}
.tabs button:hover {
  color: var(--text);
}
.tabs button[aria-pressed='true'] {
  background: rgba(255, 255, 255, 0.1);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  color: var(--text);
}
.icon {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--muted);
  cursor: pointer;
}
.icon:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
}
.icon .mi {
  font-size: 1.15rem;
}
.body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0.25rem 0.9rem 1rem;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
}
h3 {
  margin: 1.1rem 0.15rem 0.5rem;
  color: var(--faint);
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.06em;
}
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.4rem;
  margin-top: 0.25rem;
}
.stats div {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.6rem 0.65rem 0.55rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 0.75rem;
  background: rgba(255, 255, 255, 0.04);
}
.k {
  color: var(--muted);
  font-size: 0.7rem;
}
.stats strong {
  color: var(--text);
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
}
.stats .tw strong {
  color: var(--accent);
}
.feats {
  display: grid;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.feats button {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 0.65rem;
  align-items: start;
  width: 100%;
  padding: 0.65rem;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 0.75rem;
  background: linear-gradient(135deg, rgba(255, 210, 138, 0.1), rgba(255, 255, 255, 0.03));
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s;
}
.feats .blue button {
  background: linear-gradient(135deg, rgba(120, 170, 255, 0.1), rgba(255, 255, 255, 0.03));
}
.feats button:hover,
.feats button[aria-current='true'] {
  border-color: rgba(255, 255, 255, 0.2);
}
.feats .ic {
  display: grid;
  grid-row: 1 / 3;
  place-items: center;
  width: 1.9rem;
  height: 1.9rem;
  border-radius: 0.55rem;
  background: rgba(255, 210, 138, 0.16);
  color: var(--accent);
}
.feats .blue .ic {
  background: rgba(120, 170, 255, 0.16);
  color: #9cc0ff;
}
.feats .ic .mi {
  font-size: 1.05rem;
}
.feats strong {
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.35;
}
.feats button > span:last-child {
  margin-top: 0.1rem;
  color: var(--muted);
  font-size: 0.72rem;
  line-height: 1.45;
}
.rows.picks button {
  grid-template-columns: auto 1fr auto;
  column-gap: 0.65rem;
}
.rows .row {
  display: grid;
  grid-template-columns: auto 1fr auto;
  column-gap: 0.65rem;
  align-items: center;
  padding: 0.45rem 0.4rem;
}
.events .yr {
  display: grid;
  place-items: center;
  width: auto;
  min-width: 2.6rem;
  color: var(--accent);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}
.picks .av {
  grid-row: 1 / 3;
  width: 1.75rem;
  height: 1.75rem;
}
.picks strong,
.picks button > span:nth-child(3),
.picks .row > span:nth-child(3) {
  grid-column: 2;
}
.picks .ch {
  grid-column: 3;
  grid-row: 1 / 3;
  color: var(--faint);
  font-size: 1.15rem;
}
.picks button:hover .ch {
  color: var(--text);
}
.rows {
  margin: 0 -0.35rem;
  padding: 0;
  list-style: none;
}
.rows button {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  width: 100%;
  padding: 0.45rem 0.4rem;
  border: 0;
  border-radius: 0.6rem;
  background: none;
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.rows button:hover {
  background: rgba(255, 255, 255, 0.06);
}
.rows button[aria-current='true'] {
  background: rgba(255, 255, 255, 0.1);
}
.rows strong {
  overflow: hidden;
  font-size: 0.875rem;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rows span {
  grid-column: 1;
  color: var(--muted);
  font-size: 0.75rem;
}
.rows em {
  grid-column: 2;
  grid-row: 1 / 3;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  color: var(--text);
  font-size: 0.875rem;
  font-style: normal;
  font-variant-numeric: tabular-nums;
}
.rows em small {
  color: var(--muted);
  font-size: 0.75rem;
}
.stack {
  display: flex;
  gap: 2px;
  height: 0.5rem;
  margin: 0 0.15rem;
  overflow: hidden;
  border-radius: 1rem;
}
.stack i {
  min-width: 2px;
}
.kv {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.15rem 0.75rem;
  margin: 0.6rem 0.15rem 0;
  padding: 0;
  list-style: none;
  font-size: 0.75rem;
}
.kv li {
  display: flex;
  justify-content: space-between;
  padding: 0.15rem 0;
  color: var(--muted);
}
.kv li span:last-child {
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.kv i,
.checks i {
  display: inline-block;
  width: 0.45rem;
  height: 0.45rem;
  margin-right: 0.45rem;
  border-radius: 0.15rem;
}
.seg {
  display: flex;
  gap: 0.25rem;
  margin: 0;
  padding: 0.2rem;
  border: 0;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.06);
}
.seg.wrap {
  flex-wrap: wrap;
  background: none;
  padding: 0;
}
.seg label,
.seg button {
  flex: 1;
  padding: 0.35rem 0.6rem;
  border: 0;
  border-radius: 0.45rem;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 0.8125rem;
  text-align: center;
  white-space: nowrap;
  cursor: pointer;
}
.seg.wrap button {
  flex: 0 0 auto;
  border: 1px solid var(--line);
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.03);
}
.seg input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.seg label:has(input:checked),
.seg button[aria-pressed='true'] {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.2);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  color: var(--text);
}
.seg.wrap button:hover {
  border-color: rgba(255, 255, 255, 0.2);
  color: var(--text);
}
.seg label:has(input:focus-visible) {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}
.checks {
  margin: 1.1rem 0 0;
  padding: 0.35rem 0.65rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 0.75rem;
  background: rgba(255, 255, 255, 0.03);
}
.checks legend {
  float: left;
  width: 100%;
  margin: 0.25rem 0 0.2rem;
  padding: 0;
  color: var(--faint);
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.06em;
}
.checks legend + * {
  clear: both;
}
.checks label {
  display: flex;
  align-items: center;
  padding: 0.3rem 0;
  color: var(--text);
  font-size: 0.8125rem;
  cursor: pointer;
  user-select: none;
}
.checks input {
  width: 0.95rem;
  height: 0.95rem;
  margin: 0 0.6rem 0 0;
  accent-color: #e8eaed;
}
.checks .name {
  flex: 1;
}
.checks .n {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.switch {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-top: 1.25rem;
  color: var(--text);
  font-size: 0.875rem;
  cursor: pointer;
}
.switch input {
  position: absolute;
  opacity: 0;
}
.knob {
  position: relative;
  flex-shrink: 0;
  width: 2.1rem;
  height: 1.2rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.18);
  transition: background 0.15s;
}
.knob::after {
  content: '';
  position: absolute;
  top: 0.15rem;
  left: 0.15rem;
  width: 0.9rem;
  height: 0.9rem;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.15s;
}
.switch input:checked + .knob {
  background: var(--accent);
}
.switch input:checked + .knob::after {
  background: #111;
  transform: translateX(0.9rem);
}
.switch input:focus-visible + .knob {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}
.layer-name i {
  display: inline-block;
  width: 0.5rem;
  height: 0.5rem;
  margin-right: 0.5rem;
  border-radius: 50%;
}
.layer-name .muted {
  margin-left: 0.4rem;
  font-variant-numeric: tabular-nums;
}
.switch.row {
  justify-content: space-between;
  flex-direction: row-reverse;
  margin-top: 0;
  padding: 0.65rem 0.15rem;
  border-bottom: 1px solid var(--line);
}
.switch.row:last-of-type {
  border-bottom: 0;
}
.switch.row:first-child {
  margin-top: 0.25rem;
}
.text-btn {
  margin-top: 1rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
.seg.gap {
  margin-top: 0.4rem;
}
.place {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 0.4rem 0.75rem;
  margin: 0.75rem 0 1rem;
}
.place label {
  grid-column: 1 / -1;
  color: var(--muted);
  font-size: 0.75rem;
}
.place select {
  min-width: 0;
  padding: 0.45rem 0.6rem;
  border: 1px solid var(--line-strong);
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.05);
  color: var(--text);
  font: inherit;
  font-size: 0.875rem;
}
.place .text-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  margin: 0;
  text-decoration: none;
}
.place .text-btn .mi {
  font-size: 1rem;
}
.muted {
  margin: 0.5rem 0 0.75rem;
  color: var(--muted);
  font-size: 0.8125rem;
}
@media (prefers-reduced-motion: reduce) {
  .knob,
  .knob::after {
    transition: none;
  }
}
</style>
