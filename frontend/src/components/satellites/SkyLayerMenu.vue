<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { useMenuWidth } from '../../lib/menuWidth'
import { ref } from 'vue'
import { t } from '../../i18n'

interface Item {
  id: string
  name: string
  sub: string
  color: string
}

const props = defineProps<{ layers: Record<string, boolean>; items?: Item[]; title?: string }>()
const emit = defineEmits<{ toggle: [id: string] }>()

const SKY: Item[] = [
  { id: 'stars', name: '恆星', sub: '肉眼看得到的星，大約 5000 顆', color: '#ffffff' },
  { id: 'names', name: '亮星名稱', sub: '最亮的 46 顆星', color: '#cfdcff' },
  { id: 'zodiac', name: '黃道十二星座', sub: '太陽一年會經過的星座', color: '#b9a8ff' },
  { id: 'signs', name: '黃道十二宮', sub: '黃道每 30 度分成一宮', color: '#8fb4e8' },
  { id: 'animals', name: '十二生肖', sub: '十二地支對應的天空分區', color: '#f2c38b' },
  { id: 'cn', name: '中國二十八宿', sub: '古代中國的天空分區', color: '#ff9f8f' },
  { id: 'in', name: '印度二十七月宿', sub: '月亮大約一天走過一宿', color: '#ffd27a' },
  { id: 'ar', name: '阿拉伯二十八月站', sub: '阿拉伯用來看月亮的位置', color: '#9fe0b0' },
  { id: 'chart', name: '星盤', sub: '現在的太陽、月亮和行星在哪一宮', color: '#e9e2ff' },
]

const open = ref(typeof window === 'undefined' || window.matchMedia('(min-width: 48em)').matches)
useMenuWidth()

const list = props.items ?? SKY

function pick(id: string) {
  if (id === 'chart' && !props.layers.chart && !window.matchMedia('(min-width: 48em)').matches)
    open.value = false
  emit('toggle', id)
}
</script>

<template>
  <nav
    ref="menuNav"
    class="body-menu layer-menu"
    :class="{ expanded: open }"
    :aria-label="t(title ?? '星空')"
  >
    <button type="button" class="toggle" :aria-expanded="open" @click="open = !open">
      <span ref="menuLabel" class="label">{{ t(title ?? '星空') }}</span>
      <span class="mi chev" aria-hidden="true">expand_more</span>
    </button>
    <div class="drawer" :inert="!open">
      <div class="inner">
        <ul class="list">
          <li v-for="it in list" :key="it.id">
            <button type="button" :aria-pressed="layers[it.id]" @click="pick(it.id)">
              <span class="dot" :style="{ '--c': it.color }" aria-hidden="true"></span>
              <span class="names">
                <span class="name">{{ t(it.name) }}</span>
                <span class="sub">{{ t(it.sub) }}</span>
              </span>
              <span class="mi check" aria-hidden="true">{{
                layers[it.id] ? 'visibility' : 'visibility_off'
              }}</span>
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
  width: 16rem;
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
.chev {
  margin-left: auto;
  color: var(--muted);
  font-size: 1.2rem;
  transition: transform 0.3s ease;
}
.expanded .chev {
  transform: rotate(180deg);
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
.list {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 0 0.45rem 0.55rem;
  overflow-y: auto;
  list-style: none;
}
.list button {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  width: 100%;
  padding: 0.5rem 0.45rem;
  border: 0;
  border-radius: 0.7rem;
  background: none;
  color: var(--muted);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background 0.15s,
    color 0.15s;
}
.list button:hover {
  background: rgba(255, 255, 255, 0.06);
}
.list button[aria-pressed='true'] {
  color: var(--text);
}
.dot {
  flex-shrink: 0;
  width: 0.75rem;
  height: 0.75rem;
  margin: 0 0.3rem;
  border: 2px solid var(--c);
  border-radius: 50%;
  opacity: 0.45;
}
[aria-pressed='true'] .dot {
  background: var(--c);
  opacity: 1;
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
.check {
  margin-left: auto;
  font-size: 1.1rem;
  opacity: 0.7;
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
  .body-menu.expanded {
    width: 13.5rem;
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
}
@media (prefers-reduced-motion: reduce) {
  .body-menu,
  .drawer,
  .chev {
    transition: none;
  }
}
</style>
