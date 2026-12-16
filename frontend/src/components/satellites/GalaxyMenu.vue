<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { useMenuWidth } from '../../lib/menuWidth'
import { vSeg } from '../../lib/segThumb'
import { computed, ref, watch } from 'vue'
import { t } from '../../i18n'
import { GALAXY_OBJECTS, GALAXY_OBJECT, galaxyPhotos } from '../../lib/galaxyObjects'
import { GROUP_OBJECTS, GROUP_OBJECT } from '../../lib/groupObjects'
import { LANI_ITEMS, laniPhotos } from '../../lib/laniScene'
import { WEB_ITEMS, webPhotos } from '../../lib/webScene'

const props = defineProps<{ current: string | null; set?: 'group' | 'lani' | 'web' }>()
const emit = defineEmits<{ pick: [id: string] }>()

type Item = {
  id: string
  name: string
  kind: string
  group: string
  color: string
  facts: [string, string][]
}
const SRC: {
  title: string
  list: Item[]
  map: Map<string, Item>
  tabs: { title: string; group: string }[]
} =
  props.set === 'web'
    ? {
        title: '可觀測宇宙',
        list: WEB_ITEMS,
        map: new Map(WEB_ITEMS.map((o) => [o.id, o])),
        tabs: [{ title: '地點', group: 'all' }],
      }
    : props.set === 'lani'
      ? {
          title: '拉尼亞凱亞',
          list: LANI_ITEMS,
          map: new Map(LANI_ITEMS.map((o) => [o.id, o])),
          tabs: [
            { title: '裡面', group: 'in' },
            { title: '外面', group: 'out' },
          ],
        }
      : props.set === 'group'
        ? {
            title: '本星系群',
            list: GROUP_OBJECTS,
            map: GROUP_OBJECT,
            tabs: [
              { title: '主要星系', group: 'big' },
              { title: '矮星系', group: 'dwarf' },
            ],
          }
        : {
            title: '銀河系',
            list: GALAXY_OBJECTS,
            map: GALAXY_OBJECT,
            tabs: [
              { title: '重要天體', group: 'main' },
              { title: '星雲星團', group: 'nebula' },
              { title: '恆星', group: 'star' },
              { title: '旋臂', group: 'arm' },
            ],
          }
const GROUPS = SRC.tabs

const open = ref(typeof window === 'undefined' || window.matchMedia('(min-width: 48em)').matches)
useMenuWidth()
const tab = ref(0)
const items = computed(() => SRC.list.filter((o) => o.group === GROUPS[tab.value]!.group))

watch(
  () => props.current,
  (id) => {
    const o = id ? SRC.map.get(id) : undefined
    const k = GROUPS.findIndex((g) => g.group === o?.group)
    if (k >= 0) tab.value = k
  },
  { immediate: true },
)

watch(
  () => props.current,
  (id, old) => {
    if (id && id !== old && !window.matchMedia('(min-width: 48em)').matches) open.value = false
  },
)

function choose(id: string) {
  emit('pick', id)
  if (!window.matchMedia('(min-width: 48em)').matches) open.value = false
}

function photoOf(id: string) {
  if (props.set === 'web') return webPhotos(id)[0]?.url
  if (props.set === 'lani') return laniPhotos(id)[0]?.url
  return galaxyPhotos(id)[0]?.url
}

function thumb(id: string, color: string): Record<string, string> {
  const url = photoOf(id)
  if (url) return { backgroundImage: `url(${url})`, backgroundSize: 'cover' }
  return {
    background: `radial-gradient(circle at 50% 50%, #fff 0 8%, ${color} 26%, transparent 62%)`,
  }
}
</script>

<template>
  <nav ref="menuNav" class="body-menu" :class="{ expanded: open }" :aria-label="t(SRC.title)">
    <button type="button" class="toggle" :aria-expanded="open" @click="open = !open">
      <span ref="menuLabel" class="head"
        ><span class="label">{{ t(SRC.title) }}</span
        ><span v-if="!open && current" class="now">{{
          t(SRC.map.get(current)?.name ?? '')
        }}</span></span
      >
      <span class="mi chev" aria-hidden="true">expand_more</span>
    </button>
    <div class="drawer" :inert="!open">
      <div class="inner">
        <div v-if="GROUPS.length > 1" v-seg class="tabs" role="group" :aria-label="t('分類')">
          <button
            v-for="(g, k) in GROUPS"
            :key="g.title"
            type="button"
            :aria-pressed="tab === k"
            @click="tab = k"
          >
            {{ t(g.title) }}
          </button>
        </div>
        <ul class="list">
          <li v-for="b in items" :key="b.id">
            <button
              type="button"
              :aria-current="current === b.id ? 'true' : undefined"
              @click="choose(b.id)"
            >
              <span class="thumb" :style="thumb(b.id, b.color)" aria-hidden="true"></span>
              <span class="names">
                <span class="name">{{ t(b.name) }}</span>
                <span class="sub"
                  >{{ t(b.kind)
                  }}{{ b.group === 'arm' || !b.facts[0] ? '' : ` · ${t(b.facts[0][1])}` }}</span
                >
              </span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.body-menu {
  position: absolute;
  top: 1rem;
  left: 1rem;
  z-index: 5;
  display: flex;
  flex-direction: column;
  width: max-content;
  min-width: 15rem;
  max-width: min(30rem, calc(100% - 2rem));
  max-height: calc(100% - 7.5rem);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 1rem;
  background: rgba(16, 18, 24, 0.72);
  box-shadow: 0 0.75rem 2.5rem rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(14px) saturate(1.3);
  overflow: hidden;
}
.toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.75rem 0.9rem;
  border: 0;
  background: none;
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.label {
  font-size: 0.9375rem;
  font-weight: 500;
}
.head {
  white-space: nowrap;
}
.now {
  margin-left: 0.5rem;
  color: var(--muted);
  font-size: 0.8125rem;
}
.chev {
  margin-left: auto;
  color: var(--muted);
  font-size: 1.2rem;
}
.drawer {
  display: grid;
  grid-template-rows: 0fr;
  flex: 1;
  min-height: 0;
  opacity: 0;
  transition:
    grid-template-rows 0.32s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.22s ease;
}
.expanded .drawer {
  grid-template-rows: 1fr;
  opacity: 1;
}
.inner {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}
.chev {
  transition: transform 0.3s ease;
}
.expanded .chev {
  transform: rotate(180deg);
}
.tabs {
  flex-shrink: 0;
  display: grid;
  grid-auto-columns: 1fr;
  grid-auto-flow: column;
  gap: 0.15rem;
  margin: 0 0.6rem 0.4rem;
  padding: 0.2rem;
  border-radius: 0.65rem;
  background: rgba(255, 255, 255, 0.06);
}
.tabs button {
  padding: 0.35rem 0.8rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 0.8125rem;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 0.15s,
    color 0.15s;
}
.tabs button:hover {
  color: var(--text);
}
.tabs button[aria-pressed='true'] {
  background: rgba(255, 255, 255, 0.92);
  color: #111;
}
.list {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 0.2rem 0.45rem 0.55rem;
  overflow-y: auto;
  list-style: none;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
}
.list button {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  width: 100%;
  padding: 0.4rem 0.45rem;
  border: 0;
  border-radius: 0.7rem;
  background: none;
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s;
}
.list button:hover {
  background: rgba(255, 255, 255, 0.06);
}
.list button[aria-current='true'] {
  background: rgba(255, 255, 255, 0.12);
}
.thumb {
  flex-shrink: 0;
  width: 2.1rem;
  height: 2.1rem;
  border-radius: 50%;
  background-color: #000;
  background-position: center;
  background-repeat: no-repeat;
  box-shadow:
    inset -0.35rem -0.3rem 0.6rem rgba(0, 0, 0, 0.55),
    0 0 0 1px rgba(255, 255, 255, 0.08);
}
.names {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.name {
  font-size: 0.875rem;
  line-height: 1.3;
}
.sub {
  color: var(--muted);
  font-size: 0.75rem;
  line-height: 1.3;
}
@media (max-width: 48em) {
  .body-menu {
    top: 3.5rem;
    left: 0.5rem;
    width: calc(var(--lw, 2em) + 2.95rem);
    transition: width 0.32s cubic-bezier(0.2, 0.8, 0.2, 1);
    max-width: calc(100% - 4.4rem);
    max-height: calc(100% - 14rem);
  }
  .tabs button {
    padding: 0.35rem 0.3rem;
    white-space: normal;
    line-height: 1.2;
    text-wrap: balance;
  }
  .body-menu.expanded {
    width: max-content;
    min-width: 13.5rem;
    max-width: calc(100% - 1rem);
  }
  .inner {
    min-width: calc(13.5rem - 2px);
  }
  .label {
    white-space: nowrap;
  }
  .toggle {
    padding: 0.55rem 0.75rem;
  }
  .label {
    font-size: 0.875rem;
  }
  .list button {
    gap: 0.5rem;
    padding: 0.35rem 0.4rem;
  }
  .name {
    font-size: 0.8125rem;
  }
  .sub {
    display: none;
  }
  .tabs {
    grid-auto-columns: minmax(0, 1fr);
  }
  .tabs button {
    font-size: 0.8125rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .body-menu,
  .drawer,
  .chev {
    transition: none;
  }
}
</style>
