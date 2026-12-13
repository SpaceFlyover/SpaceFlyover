<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed, ref } from 'vue'
import { t } from '../../i18n'
import {
  GROUPS,
  ORBITS,
  TAIWAN_OWNER,
  displayName,
  orbitShape,
  ownerName,
  siteName,
  type Meta,
  type Pass,
  type SatState,
} from '../../lib/satellites'
import { KINDS, compass, fmt, num } from '../../lib/satView'
import OrbitScale from './OrbitScale.vue'
import { notableOf } from '../../lib/satNotable'

const props = defineProps<{
  meta: Meta
  index: number
  state: SatState | null
  passes: Pass[] | null
  following: boolean
  showTrack: boolean
  now: number
}>()
const emit = defineEmits<{ close: []; follow: []; track: []; copy: [] }>()

const copied = ref(false)

const sat = computed(() => {
  const m = props.meta
  const i = props.index
  const raw = m.names[i]!
  const shape = orbitShape(m.mm[i]!, m.ecc[i]!)
  return {
    raw,
    name: displayName(raw),
    norad: m.norad[i]!,
    orbit: ORBITS[m.orbit[i]!]!.label,
    group: m.kind[i] ? KINDS[m.kind[i]!]!.label : GROUPS[m.group[i]!]!.label,
    taiwan: m.owners[i] === TAIWAN_OWNER,
    owner: ownerName(m.owners[i]!),
    launch: m.launch[i] || '',
    site: siteName(m.site[i]!),
    inc: m.inc[i]!,
    perDay: m.mm[i]!,
    epoch: m.epoch[i]!,
    ...shape,
  }
})

const blurb = computed(() => notableOf(sat.value.norad)?.blurb ?? '')

const stale = computed(() => {
  const d = Math.floor((props.now - sat.value.epoch) / 86400_000)
  return sat.value.epoch && d > 30 ? d : 0
})

const years = computed(() => {
  const l = sat.value.launch
  if (!l) return ''
  const y = (props.now - Date.parse(l)) / (365.25 * 86400_000)
  return y >= 1
    ? t('{n} 年', { n: Math.floor(y) })
    : t('{n} 個月', { n: Math.max(1, Math.floor(y * 12)) })
})

const view = computed(() => {
  const s = props.state
  if (!s) return null
  return {
    up: s.elevation >= 0,
    text:
      s.elevation >= 0
        ? t('{dir}方，仰角 {el} 度', { dir: compass(s.azimuth), el: num(s.elevation) })
        : t('在地平線下'),
  }
})

const lat = (v: number) => `${num(Math.abs(v), 2)}°${v >= 0 ? 'N' : 'S'}`
const lon = (v: number) => `${num(Math.abs(v), 2)}°${v >= 0 ? 'E' : 'W'}`

const passView = computed(() =>
  (props.passes ?? []).slice(0, 5).map((p) => ({
    key: p.start,
    day: fmt(p.start, { month: 'numeric', day: 'numeric', weekday: 'short' }),
    time: fmt(p.start, { hour: '2-digit', minute: '2-digit' }),
    mins: Math.max(1, Math.round((p.end - p.start) / 60_000)),
    max: p.maxElevation,
    visible: p.visible,
  })),
)

function copy() {
  emit('copy')
  copied.value = true
  setTimeout(() => (copied.value = false), 1600)
}
</script>

<template>
  <section class="detail" aria-labelledby="sat-detail-title">
    <header>
      <div class="titles">
        <h2 id="sat-detail-title">{{ sat.name }}</h2>
        <p>
          <template v-if="sat.name !== sat.raw">{{ sat.raw }} · </template>{{ sat.norad }}
        </p>
      </div>
      <button type="button" class="icon" :aria-label="t('關閉')" @click="emit('close')">
        <span class="mi" aria-hidden="true">close</span>
      </button>
    </header>
    <ul class="tags">
      <li>{{ t(sat.orbit) }}</li>
      <li v-if="sat.group !== '其他'">{{ t(sat.group) }}</li>
      <li>{{ sat.owner }}</li>
      <li v-if="sat.taiwan" class="tw">{{ t('臺灣的衛星') }}</li>
    </ul>
    <p v-if="blurb" class="blurb">{{ t(blurb) }}</p>

    <div class="actions">
      <button type="button" class="primary" :aria-pressed="following" @click="emit('follow')">
        <span class="mi" aria-hidden="true">{{
          following ? 'public' : 'center_focus_strong'
        }}</span>{{ following ? t('回到地球') : t('近看') }}
      </button>
      <button type="button" :aria-pressed="showTrack" @click="emit('track')">
        <span class="mi" aria-hidden="true">timeline</span>{{ t('軌跡') }}
      </button>
      <button type="button" @click="copy">
        <span class="mi" aria-hidden="true">{{ copied ? 'check' : 'link' }}</span>{{
          copied ? t('已複製') : t('複製連結')
        }}
      </button>
    </div>

    <div class="scroll">
      <dl class="live" aria-live="off">
        <div>
          <dt>{{ t('高度') }}</dt>
          <dd>
            {{ state ? num(state.alt) : '—' }}<small> {{ t('公里') }}</small>
          </dd>
        </div>
        <div>
          <dt>{{ t('速度') }}</dt>
          <dd>
            {{ state ? num(state.speed, 2) : '—' }}<small> {{ t('公里/秒') }}</small>
          </dd>
        </div>
        <div>
          <dt>{{ t('位置') }}</dt>
          <dd class="sm">{{ state ? `${lat(state.lat)} ${lon(state.lon)}` : '—' }}</dd>
        </div>
        <div>
          <dt>{{ t('日照') }}</dt>
          <dd class="sm">
            {{ state ? (state.sunlit ? t('照得到太陽') : t('在地球陰影裡')) : '—' }}
          </dd>
        </div>
      </dl>

      <p v-if="view" class="sky">
        <span class="mi" aria-hidden="true">visibility</span
        >{{ t('從臺灣看：{text}', { text: view.text }) }}
      </p>

      <h3>{{ t('接下來經過臺灣') }}</h3>
      <p v-if="passes === null" class="muted">{{ t('計算中') }}</p>
      <p v-else-if="!passes.length && view?.up" class="muted">{{ t('一直在臺灣上空') }}</p>
      <p v-else-if="!passes.length" class="muted">{{ t('三天內不會經過') }}</p>
      <ol v-else class="passes">
        <li v-for="p in passView" :key="p.key">
          <strong>{{ p.time }}</strong>
          <span>{{ p.day }}</span>
          <span class="meta">{{
            t('最高 {max}° · {mins} 分鐘', { max: p.max, mins: p.mins })
          }}</span>
          <span v-if="p.visible" class="eye">{{ t('看得到') }}</span>
        </li>
      </ol>

      <h3>{{ t('軌道') }}</h3>
      <OrbitScale
        :perigee="sat.perigee"
        :apogee="sat.apogee"
        :period="sat.period"
        :inc="sat.inc"
        :alt="state ? state.alt : null"
        :lat="state ? state.lat : null"
        :now="now"
      />
      <p v-if="stale" class="stale">
        {{ t('軌道資料是 {n} 天前的，位置只是估計。', { n: num(stale) }) }}
      </p>
      <dl class="kv orbit-kv">
        <dt>{{ t('近地點') }}</dt>
        <dd>{{ t('{n} 公里', { n: num(sat.perigee) }) }}</dd>
        <dt>{{ t('遠地點') }}</dt>
        <dd>{{ t('{n} 公里', { n: num(sat.apogee) }) }}</dd>
        <dt>{{ t('傾角') }}</dt>
        <dd>{{ num(sat.inc, 1) }}°</dd>
        <dt>{{ t('週期') }}</dt>
        <dd>
          {{
            sat.period >= 120
              ? t('{n} 小時', { n: num(sat.period / 60, 1) })
              : t('{n} 分鐘', { n: num(sat.period, 1) })
          }}
        </dd>
        <dt>{{ t('每天繞地球') }}</dt>
        <dd>{{ t('{n} 圈', { n: num(sat.perDay, 2) }) }}</dd>
      </dl>

      <h3>{{ t('發射') }}</h3>
      <dl class="kv">
        <dt>{{ t('日期') }}</dt>
        <dd>{{ sat.launch || t('未知') }}</dd>
        <dt>{{ t('地點') }}</dt>
        <dd>{{ sat.site }}</dd>
        <template v-if="years">
          <dt>{{ t('在太空') }}</dt>
          <dd>{{ years }}</dd>
        </template>
      </dl>
    </div>
  </section>
</template>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  min-height: 0;
  max-height: 100%;
}
header {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 1rem 0.6rem 0 1.1rem;
}
.titles {
  flex: 1;
  min-width: 0;
}
h2 {
  margin: 0;
  color: var(--text);
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1.3;
}
.titles p {
  margin: 0.2rem 0 0;
  color: var(--muted);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}
.icon {
  display: grid;
  flex-shrink: 0;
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
.blurb {
  margin: 0.6rem 1.1rem 0;
  color: var(--muted);
  font-size: 0.8rem;
  line-height: 1.6;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin: 0.6rem 1.1rem 0;
  padding: 0;
  list-style: none;
}
.tags li {
  padding: 0.15rem 0.55rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.05);
  color: var(--muted);
  font-size: 0.72rem;
}
.tags .tw {
  border-color: rgba(255, 210, 138, 0.3);
  background: rgba(255, 210, 138, 0.12);
  color: var(--accent);
}
.actions {
  display: flex;
  gap: 0.4rem;
  padding: 0.9rem 1.1rem 0.9rem;
}
.actions button {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  height: 2.1rem;
  padding: 0 0.75rem 0 0.6rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.04);
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 0.15s,
    border-color 0.15s;
}
.actions .mi {
  font-size: 1.05rem;
}
.actions button:hover {
  border-color: rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.08);
}
.actions button[aria-pressed='true']:not(.primary) {
  border-color: rgba(255, 210, 138, 0.35);
  background: rgba(255, 210, 138, 0.12);
  color: var(--accent);
}
.actions .primary {
  border-color: var(--text);
  background: var(--text);
  color: #111;
}
.actions .primary:hover {
  border-color: #fff;
  background: #fff;
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 1.1rem 1.1rem;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
}
.live {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.4rem;
  margin: 0;
}
.live div {
  padding: 0.6rem 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 0.75rem;
  background: rgba(255, 255, 255, 0.04);
}
.live dt {
  color: var(--muted);
  font-size: 0.7rem;
}
.live dd {
  margin: 0.15rem 0 0;
  color: var(--text);
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
}
.live dd small {
  color: var(--muted);
  font-size: 0.72rem;
  font-weight: 400;
}
.live dd.sm {
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.6;
}
.sky {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0.5rem 0 0;
  padding: 0.55rem 0.7rem;
  border-radius: 0.75rem;
  background: rgba(120, 170, 255, 0.08);
  color: var(--muted);
  font-size: 0.8125rem;
}
.sky .mi {
  color: #9cc0ff;
  font-size: 1rem;
}
h3 {
  margin: 1.2rem 0.15rem 0.5rem;
  color: var(--faint);
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.06em;
}
.kv {
  display: grid;
  grid-template-columns: auto 1fr;
  margin: 0;
  padding: 0.2rem 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 0.75rem;
  background: rgba(255, 255, 255, 0.03);
  font-size: 0.8125rem;
}
.stale {
  margin: 0.5rem 0.15rem 0;
  color: #e8b86a;
  font-size: 0.75rem;
}
.orbit-kv {
  margin-top: 0.5rem;
}
.kv dt,
.kv dd {
  padding: 0.45rem 0;
  border-bottom: 1px solid var(--line);
}
.kv dt:last-of-type,
.kv dd:last-of-type {
  border-bottom: 0;
}
.kv dt {
  color: var(--muted);
}
.kv dd {
  margin: 0;
  color: var(--text);
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.muted {
  margin: 0;
  color: var(--muted);
  font-size: 0.875rem;
}
.passes {
  display: grid;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.passes li {
  display: grid;
  grid-template-columns: 3.6rem 1fr auto;
  align-items: center;
  gap: 0 0.6rem;
  padding: 0.5rem 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 0.75rem;
  background: rgba(255, 255, 255, 0.03);
  font-size: 0.75rem;
}
.passes strong {
  grid-row: 1 / 3;
  color: var(--text);
  font-size: 1.05rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.passes span {
  color: var(--muted);
}
.passes span:first-of-type {
  color: var(--text);
}
.passes .meta {
  grid-column: 2;
}
.passes .eye {
  grid-column: 3;
  grid-row: 1 / 3;
  padding: 0.15rem 0.5rem;
  border-radius: 1rem;
  background: rgba(255, 210, 138, 0.14);
  color: var(--accent);
  font-size: 0.7rem;
}
</style>
