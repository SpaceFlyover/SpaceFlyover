<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { useMenuWidth } from '../../lib/menuWidth'
import { vSeg } from '../../lib/segThumb'
import { computed, ref, watch } from 'vue'
import { BODY, thumbStyle, type Body } from '../../lib/spaceBodies'
import { t } from '../../i18n'

const props = defineProps<{ current: string | null }>()
const emit = defineEmits<{ pick: [id: string] }>()

const GROUPS: { title: string; ids: string[] }[] = [
  {
    title: '行星',
    ids: ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
  },
  {
    title: '衛星@moon',
    ids: [
      'moon',
      'phobos',
      'deimos',
      'io',
      'europa',
      'ganymede',
      'callisto',
      'mimas',
      'enceladus',
      'tethys',
      'dione',
      'rhea',
      'titan',
      'iapetus',
      'miranda',
      'ariel',
      'umbriel',
      'titania',
      'oberon',
      'triton',
      'charon',
      'styx',
      'nix',
      'kerberos',
      'hydra',
      'namaka',
      'hiiaka',
      'dysnomia',
    ],
  },
  { title: '矮行星', ids: ['ceres', 'pluto', 'haumea', 'makemake', 'eris'] },
  {
    title: '其他',
    ids: [
      'halley',
      'c67p',
      'atlas3i',
      'oumuamua',
      'vesta',
      'bennu',
      'apophis',
      'belt',
      'kuiper',
      'voyager1',
      'voyager2',
    ],
  },
]

const open = ref(typeof window === 'undefined' || window.matchMedia('(min-width: 48em)').matches)
useMenuWidth()
const tab = ref(0)
const items = computed(() => GROUPS[tab.value]!.ids.map((id) => BODY.get(id)!))

watch(
  () => props.current,
  (id) => {
    const k = GROUPS.findIndex((g) => id && g.ids.includes(id))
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

function sub(b: Body): string {
  if (b.parent) return t('{name}的衛星', { name: t(BODY.get(b.parent)!.name) })
  return t(b.kind)
}
</script>

<template>
  <nav ref="menuNav" class="body-menu" :class="{ expanded: open }" :aria-label="t('天體')">
    <button type="button" class="toggle" :aria-expanded="open" @click="open = !open">
      <span ref="menuLabel" class="head"
        ><span class="label">{{ t('天體') }}</span
        ><span v-if="!open && current" class="now">{{
          t(BODY.get(current)?.name ?? '')
        }}</span></span
      >
      <span class="mi chev" aria-hidden="true">expand_more</span>
    </button>
    <div class="drawer" :inert="!open">
      <div class="inner">
        <div v-seg class="tabs" role="group" :aria-label="t('分類')">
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
              <span class="thumb" :style="thumbStyle(b)" aria-hidden="true"></span>
              <span class="names">
                <span class="name">{{ t(b.name) }}</span>
                <span class="sub">{{ sub(b) }}</span>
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
    grid-template-columns: repeat(4, minmax(0, 1fr));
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
