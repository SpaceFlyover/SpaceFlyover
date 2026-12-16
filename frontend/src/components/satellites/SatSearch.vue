<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { t } from '../../i18n'
import { ORBITS, displayName, type Meta } from '../../lib/satellites'
import { SCALES } from '../../lib/spaceData'
import { searchSpace, type IndexScale } from '../../lib/spaceIndex'

const props = defineProps<{ meta: Meta | null; sky?: boolean }>()
const emit = defineEmits<{
  select: [i: number]
  sky: [ra: number, dec: number, kind: SkyKind]
  space: [scale: IndexScale, id: string]
}>()

type Hit = { key: string; name: string; raw: string; orbit: string; go: () => void }

type SkyKind = 'names' | 'zodiac' | 'cn' | 'in' | 'ar'
type SkyItem = { n: string; zh?: string; at: number[]; kind: SkyKind }
const SKY_KINDS: { id: SkyKind; name: string }[] = [
  { id: 'names', name: '亮星名稱' },
  { id: 'zodiac', name: '黃道十二星座' },
  { id: 'cn', name: '中國二十八宿' },
  { id: 'in', name: '印度二十七月宿' },
  { id: 'ar', name: '阿拉伯二十八月站' },
]
const skyList = shallowRef<SkyItem[]>([])
watch(
  () => props.sky,
  async (on) => {
    if (!on || skyList.value.length) return
    const m = (await import('../../assets/sky/mansions.json')).default as unknown as Record<
      SkyKind,
      Omit<SkyItem, 'kind'>[]
    >
    skyList.value = SKY_KINDS.flatMap((k) => m[k.id].map((x) => ({ ...x, kind: k.id })))
  },
  { immediate: true },
)

const q = ref('')
const open = ref(false)
const active = ref(0)
const input = ref<HTMLInputElement | null>(null)

const loose = (v: string) => v.toUpperCase().replace(/[\s\-_.()/]/g, '')

const skyResults = computed(() => {
  const s = q.value.trim().toUpperCase()
  if (!s) return []
  const out: Hit[] = []
  const list = skyList.value
  for (let i = 0; i < list.length && out.length < 8; i++) {
    const x = list[i]!
    const name = t(x.n)
    const hit = [x.n, name, x.zh ?? ''].some((v) => v && v.toUpperCase().includes(s))
    if (hit) {
      const label = x.zh ? `${name}・${t(x.zh)}` : name
      out.push({
        key: `k${i}`,
        name: label,
        raw: label,
        orbit: t(SKY_KINDS.find((k) => k.id === x.kind)!.name),
        go: () => emit('sky', x.at[0]!, x.at[1]!, x.kind),
      })
    }
  }
  return out
})

const spaceResults = computed<Hit[]>(() =>
  searchSpace(q.value.trim()).map((e) => ({
    key: `${e.scale}:${e.id}`,
    name: t(e.name),
    raw: t(e.name),
    orbit: e.kind
      ? `${t(e.kind)}・${t(SCALES.find((x) => x.id === e.scale)!.label)}`
      : t(SCALES.find((x) => x.id === e.scale)!.label),
    go: () => emit('space', e.scale, e.id),
  })),
)

const satResults = computed(() => {
  const m = props.meta
  const s = q.value.trim().toUpperCase()
  if (!m || !s) return []
  const out: Hit[] = []
  const isNum = /^\d+$/.test(s)
  const key = loose(s)
  for (let i = 0; i < m.names.length && out.length < 8; i++) {
    const raw = m.names[i]!
    const name = displayName(raw)
    const hit = isNum
      ? String(m.norad[i]).startsWith(s)
      : raw.includes(s) ||
        (name !== raw && name.toUpperCase().includes(s)) ||
        (key.length > 1 && (loose(raw).includes(key) || loose(name).includes(key)))
    if (hit)
      out.push({
        key: `s${i}`,
        name,
        raw,
        orbit: t(ORBITS[m.orbit[i]!]!.label),
        go: () => emit('select', i),
      })
  }
  return out
})

const results = computed(() => {
  const near = props.sky ? skyResults.value : satResults.value
  return [...spaceResults.value, ...near].slice(0, 10)
})

function choose(r: Hit) {
  r.go()
  q.value = ''
  open.value = false
  input.value?.blur()
}

function onKey(e: KeyboardEvent) {
  const n = results.value.length
  if (e.key === 'ArrowDown' && n) {
    e.preventDefault()
    open.value = true
    active.value = (active.value + 1) % n
  } else if (e.key === 'ArrowUp' && n) {
    e.preventDefault()
    active.value = (active.value - 1 + n) % n
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const r = results.value[active.value]
    if (r) choose(r)
  } else if (e.key === 'Escape') {
    if (q.value || open.value) e.stopPropagation()
    q.value = ''
    open.value = false
  }
}

function onInput() {
  open.value = true
  active.value = 0
}

defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <div class="search" role="search">
    <label for="sat-q" class="visually-hidden">{{ t('搜尋') }}</label>
    <span class="mi" aria-hidden="true">search</span>
    <input
      id="sat-q"
      ref="input"
      v-model="q"
      type="text"
      role="combobox"
      autocomplete="off"
      spellcheck="false"
      :placeholder="sky ? t('搜尋星名、星座或天體') : t('搜尋衛星或天體')"
      maxlength="40"
      aria-autocomplete="list"
      aria-controls="sat-q-list"
      :aria-expanded="open && results.length > 0"
      :aria-activedescendant="open && results.length ? `sat-q-${active}` : undefined"
      @input="onInput"
      @keydown="onKey"
      @focus="open = true"
      @blur="open = false"
    />
    <kbd aria-hidden="true">/</kbd>
    <ul v-show="open && results.length" id="sat-q-list" role="listbox" :aria-label="t('搜尋結果')">
      <li
        v-for="(r, k) in results"
        :id="`sat-q-${k}`"
        :key="r.key"
        role="option"
        :aria-selected="k === active"
        @mousedown.prevent="choose(r)"
        @mouseenter="active = k"
      >
        <span class="name">{{ r.name }}</span>
        <span class="sub">{{ r.name === r.raw ? '' : r.raw + '・' }}{{ r.orbit }}</span>
      </li>
    </ul>
    <p v-if="open && q.trim() && !results.length" class="empty" role="status">
      {{ t('找不到符合的結果') }}
    </p>
  </div>
</template>

<style scoped>
.search {
  position: relative;
  display: flex;
  align-items: center;
  flex: 0 1 22rem;
  gap: 0.45rem;
  min-width: 0;
  height: 2.5rem;
  padding: 0 0.75rem;
  border: 1px solid transparent;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.08);
  color: var(--muted);
  transition:
    border-color 0.15s,
    background 0.15s;
}
.search:focus-within {
  border-color: rgba(255, 255, 255, 0.35);
  background: rgba(255, 255, 255, 0.1);
}
input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.875rem;
}
input::placeholder {
  color: var(--muted);
}
input:focus {
  outline: none;
}
kbd {
  padding: 0 0.4rem;
  border: 1px solid var(--line-strong);
  border-radius: 0.3rem;
  color: var(--muted);
  font: inherit;
  font-size: 0.75rem;
}
.search:focus-within kbd {
  display: none;
}
ul,
.empty {
  position: absolute;
  top: calc(100% + 0.4rem);
  left: 0;
  right: 0;
  z-index: 30;
  margin: 0;
  padding: 0.3rem;
  border: 1px solid var(--line);
  border-radius: 0.75rem;
  background: #1b1c1f;
  box-shadow: 0 0.75rem 2rem rgba(0, 0, 0, 0.5);
  list-style: none;
}
.empty {
  padding: 0.75rem;
  color: var(--muted);
  font-size: 0.875rem;
}
li {
  display: flex;
  flex-direction: column;
  padding: 0.45rem 0.6rem;
  border-radius: 0.5rem;
  cursor: pointer;
}
li[aria-selected='true'] {
  background: rgba(255, 255, 255, 0.08);
}
.name {
  color: var(--text);
  font-size: 0.875rem;
}
.sub {
  color: var(--muted);
  font-size: 0.75rem;
}
@media (max-width: 48em) {
  kbd {
    display: none;
  }
  ul,
  .empty {
    position: fixed;
    top: 3.75rem;
    left: 0.5rem;
    right: 0.5rem;
    z-index: 42;
  }
}
</style>
