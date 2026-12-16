<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../../i18n'
import PhotoGallery from './PhotoGallery.vue'
import { GALAXY_OBJECTS, GALAXY_OBJECT, galaxyPhotos } from '../../lib/galaxyObjects'
import { GROUP_OBJECTS, GROUP_OBJECT } from '../../lib/groupObjects'
import { LANI_ITEMS, laniItem, laniPhotos } from '../../lib/laniScene'
import { WEB_ITEMS, webItem, webPhotos } from '../../lib/webScene'
import { catalogItem } from '../../lib/galaxyCatalogs'

const props = defineProps<{
  id: string
  set?: 'group' | 'lani' | 'web'
  playLabel?: string | null
}>()
const emit = defineEmits<{ close: []; pick: [id: string]; play: [] }>()
const playText = computed(() =>
  props.set !== 'group' || (props.id !== 'm31' && props.id !== 'mw')
    ? t('形成過程')
    : props.id === 'm31'
      ? t('與銀河系相撞')
      : t('與仙女座相撞'),
)

type Item = {
  id: string
  name: string
  en: string
  kind: string
  group: string
  facts: [string, string][]
  text: string[]
}
const all: Item[] =
  props.set === 'group'
    ? GROUP_OBJECTS
    : props.set === 'lani'
      ? LANI_ITEMS
      : props.set === 'web'
        ? WEB_ITEMS
        : GALAXY_OBJECTS
const map: Map<string, Item> = props.set === 'group' ? GROUP_OBJECT : GALAXY_OBJECT
const obj = computed(
  () =>
    (props.set === 'lani'
      ? laniItem(props.id)
      : props.set === 'web'
        ? webItem(props.id)
        : (map.get(props.id) ?? catalogItem(props.id)))!,
)
const photos = computed(() => {
  if (props.set === 'lani') return laniPhotos(props.id)
  if (props.set === 'web') return webPhotos(props.id)
  return galaxyPhotos(props.id)
})
const simbad = computed(() => obj.value.facts.some(([k]) => k === '光譜型' || k.startsWith('Gaia')))
const gaia = computed(() => obj.value.facts.some(([k]) => k.startsWith('Gaia')))
const list = computed(() => all.filter((o) => o.group === obj.value.group))
const index = computed(() => list.value.findIndex((o) => o.id === props.id))
const prev = computed(() => list.value[(index.value - 1 + list.value.length) % list.value.length]!)
const next = computed(() => list.value[(index.value + 1) % list.value.length]!)
</script>

<template>
  <section class="detail" aria-labelledby="galaxy-title">
    <header>
      <div class="titles">
        <h2 id="galaxy-title">{{ t(obj.name) }}</h2>
        <p>
          <template v-if="t(obj.name) !== obj.en">{{ obj.en }} · </template>{{ t(obj.kind) }}
        </p>
      </div>
      <button
        v-if="playLabel"
        type="button"
        class="play"
        :aria-label="playLabel"
        @click="emit('play')"
      >
        <span class="mi" aria-hidden="true">play_arrow</span>{{ playText }}
      </button>
      <button type="button" class="icon" :aria-label="t('關閉')" @click="emit('close')">
        <span class="mi" aria-hidden="true">close</span>
      </button>
    </header>

    <div class="scroll">
      <PhotoGallery v-if="photos.length" :photos="photos" :name="t(obj.name)" :reset-key="id" />

      <dl class="facts">
        <div v-for="[k, v] in obj.facts" :key="k">
          <dt>{{ t(k) }}</dt>
          <dd>{{ t(v) }}</dd>
        </div>
      </dl>
      <p v-for="(s, i) in obj.text" :key="i" class="text">{{ t(s) }}</p>
      <p v-if="obj.group === 'arm'" class="credit">{{ t('旋臂位置：Reid 等人 2019') }}</p>
      <p v-if="simbad" class="credit">
        {{ t('數值：')
        }}<a href="https://simbad.cds.unistra.fr/simbad/" target="_blank" rel="noopener">SIMBAD</a
        ><template v-if="gaia"
          >、<a href="https://www.cosmos.esa.int/web/gaia/dr3" target="_blank" rel="noopener"
            >ESA/Gaia/DPAC</a
          ></template
        >
      </p>
    </div>
    <nav v-if="list.length > 1" class="steps" :aria-label="t('其他天體')">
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
.credit a {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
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
.sub {
  margin: 0.9rem 0 0.4rem;
  color: var(--muted);
  font-size: 0.8125rem;
  font-weight: 500;
}
.comps {
  margin: 0;
  padding: 0;
  list-style: none;
}
.comps li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.35rem 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  color: var(--text);
  font-size: 0.875rem;
}
.comps .kind {
  color: var(--muted);
}
.play {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  justify-content: center;
  gap: 0.2rem;
  align-self: center;
  margin: 0;
  padding: 0.45rem 0.95rem 0.45rem 0.65rem;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  color: #111;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
}
.play .mi {
  font-size: 1.25rem;
}
@media (max-width: 48em) {
  .steps {
    display: none;
  }
}
</style>
