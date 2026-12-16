<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed } from 'vue'
import PhotoGallery from './PhotoGallery.vue'
import {
  BODIES,
  BODY,
  KM_PER_AU,
  fromEarth,
  gallery,
  helio,
  kmLabel,
  sciKg,
  vsEarth,
} from '../../lib/spaceBodies'
import { locale, t } from '../../i18n'

const props = defineProps<{ id: string; now: number }>()
const emit = defineEmits<{ close: []; pick: [id: string]; jump: [ms: number] }>()

const body = computed(() => BODY.get(props.id)!)
const moons = computed(() => BODIES.filter((b) => b.parent === props.id))
const photos = computed(() =>
  gallery(body.value).map((p) => ({
    ...p,
    credit: t(p.credit),
    caption: p.caption && t(p.caption),
  })),
)
const parent = computed(() => (body.value.parent ? BODY.get(body.value.parent) : undefined))
const distance = computed(() => {
  const km = fromEarth(body.value, props.now)
  return km === null || body.value.parent ? null : kmLabel(km)
})
const C_KM = 299792.458
function lightLabel(km: number) {
  const s = km / C_KM
  if (s < 60) return t('{n} 秒', { n: s.toFixed(1) })
  const m = Math.round(s / 60)
  if (m < 60) return t('{n} 分鐘', { n: m })
  const h = Math.floor(m / 60)
  return m % 60 ? t('{h} 小時 {m} 分', { h, m: m % 60 }) : t('{h} 小時', { h })
}
const sunKm = computed(() => {
  const b = body.value
  if (b.id === 'sun' || b.parent) return null
  const p = helio(b, props.now)
  return p ? Math.hypot(p[0], p[1], p[2]) * KM_PER_AU : null
})
const earthKm = computed(() => {
  const b = body.value
  return b.parent || b.id === 'earth' ? null : fromEarth(b, props.now)
})
const index = computed(() => BODIES.findIndex((b) => b.id === props.id))
const prev = computed(() => BODIES[(index.value - 1 + BODIES.length) % BODIES.length]!)
const next = computed(() => BODIES[(index.value + 1) % BODIES.length]!)
const credits = computed(() => {
  const b = body.value
  const out: string[] = []
  if (b.texCredit)
    out.push(t(b.model ? '3D 模型：{credit}' : '球體貼圖：{credit}', { credit: b.texCredit }))
  return out
})
</script>

<template>
  <section class="detail" aria-labelledby="body-title">
    <header>
      <div class="titles">
        <h2 id="body-title">{{ t(body.name) }}</h2>
        <p>
          <template v-if="locale !== 'en'">{{ body.en }} · </template>{{ t(body.kind)
          }}<template v-if="parent"> · {{ t('{name}的衛星', { name: t(parent.name) }) }}</template>
        </p>
      </div>
      <button type="button" class="icon" :aria-label="t('關閉')" @click="emit('close')">
        <span class="mi" aria-hidden="true">close</span>
      </button>
    </header>

    <div class="scroll">
      <PhotoGallery :photos="photos" :name="t(body.name)" :reset-key="body.id" />

      <dl class="facts">
        <div v-for="[k, v] in body.facts.slice(0, 1)" :key="k">
          <dt>{{ t(k) }}</dt>
          <dd>{{ t(v) }}</dd>
        </div>
        <div v-if="body.mass || body.massNote">
          <dt>{{ t('質量') }}</dt>
          <dd>{{ body.mass ? sciKg(body.mass) : t(body.massNote!) }}</dd>
        </div>
        <div v-if="body.mass && body.id !== 'earth' && vsEarth(body.mass)">
          <dt>{{ t('跟地球比') }}</dt>
          <dd>{{ vsEarth(body.mass) }}</dd>
        </div>
        <div v-if="distance">
          <dt>{{ t('現在離地球') }}</dt>
          <dd aria-live="off">{{ distance }}</dd>
        </div>
        <div v-for="[k, v] in body.facts.slice(1)" :key="k">
          <dt>{{ t(k) }}</dt>
          <dd>{{ t(v) }}</dd>
        </div>
        <div v-if="sunKm">
          <dt>{{ t('現在離太陽') }}</dt>
          <dd aria-live="off">{{ kmLabel(sunKm) }}</dd>
        </div>
        <div v-if="sunKm">
          <dt>{{ t('陽光照到要') }}</dt>
          <dd aria-live="off">{{ lightLabel(sunKm) }}</dd>
        </div>
        <div v-if="earthKm">
          <dt>{{ t('從地球發訊號要') }}</dt>
          <dd aria-live="off">{{ lightLabel(earthKm) }}</dd>
        </div>
      </dl>

      <p v-for="(line, i) in body.text" :key="i" class="text">{{ t(line) }}</p>
      <ul v-if="body.jump" class="moons jump">
        <li>
          <button type="button" @click="emit('jump', Date.parse(body.jump.at))">
            <span class="mi" aria-hidden="true">event</span>{{ t(body.jump.label) }}
          </button>
        </li>
      </ul>
      <template v-if="moons.length || body.parent">
        <h3 class="moons-title">{{ t(body.parent ? '母星' : '衛星') }}</h3>
        <ul class="moons">
          <li v-if="body.parent">
            <button type="button" @click="emit('pick', body.parent)">
              {{ t(BODY.get(body.parent)?.name ?? '') }}
            </button>
          </li>
          <li v-for="m in moons" :key="m.id">
            <button type="button" @click="emit('pick', m.id)">{{ t(m.name) }}</button>
          </li>
        </ul>
      </template>
      <p v-if="body.texNote" class="note">{{ t(body.texNote) }}</p>
      <p v-if="body.parent" class="note">{{ t('畫面上衛星和母星的距離放大很多。') }}</p>

      <p v-for="c in credits" :key="c" class="credit">{{ c }}</p>
    </div>

    <nav class="steps" :aria-label="t('其他天體')">
      <button type="button" @click="emit('pick', prev.id)">
        <span class="mi" aria-hidden="true">chevron_left</span>{{ t(prev.name) }}
      </button>
      <button type="button" @click="emit('pick', next.id)">
        {{ t(next.name) }}<span class="mi" aria-hidden="true">chevron_right</span>
      </button>
    </nav>
  </section>
</template>

<style scoped>
.moons-title {
  margin: 1rem 0 0.4rem;
  color: var(--muted);
  font-size: 0.8125rem;
  font-weight: 500;
}
.moons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.moons button {
  padding: 0.3rem 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}
.jump {
  margin-top: 0.75rem;
}
.jump button {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
.jump .mi {
  font-size: 1rem;
}
.moons button:hover {
  background: rgba(255, 255, 255, 0.12);
}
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
  padding: 1rem 0.6rem 0.75rem 1.1rem;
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
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 1.1rem 1rem;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
}
.facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.4rem;
  margin: 0 0 0.9rem;
}
.facts div {
  padding: 0.45rem 0.6rem;
  border-radius: 0.5rem;
  background: rgba(255, 255, 255, 0.05);
}
.facts dt {
  color: var(--muted);
  font-size: 0.75rem;
}
.facts dd {
  margin: 0.1rem 0 0;
  color: var(--text);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
}
.text {
  margin: 0 0 0.6rem;
  color: var(--text);
  font-size: 0.9375rem;
  line-height: 1.7;
}
.note {
  margin: 0 0 0.6rem;
  color: var(--muted);
  font-size: 0.8125rem;
}
.credit {
  margin: 0.2rem 0 0;
  color: var(--muted);
  font-size: 0.75rem;
}
.steps {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.6rem 0.75rem;
  border-top: 1px solid var(--line);
}
.steps button {
  display: inline-flex;
  align-items: center;
  gap: 0.15rem;
  height: 2.1rem;
  padding: 0 0.6rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}
.steps button:hover {
  background: rgba(255, 255, 255, 0.08);
}
.steps .mi {
  font-size: 1.1rem;
}
@media (max-width: 48em) {
  .steps {
    display: none;
  }
}
</style>
