<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import LangSwitch from '../components/LangSwitch.vue'
import BrandLogo from '../components/BrandLogo.vue'
import NavButton from '../components/NavButton.vue'
import SiteFooter from '../components/SiteFooter.vue'
import { computed, onMounted, ref, shallowRef } from 'vue'
import AnimatedNumber from '../components/charts/AnimatedNumber.vue'
import AreaTrend from '../components/dash/AreaTrend.vue'
import BarRank from '../components/dash/BarRank.vue'
import { usePageTitle } from '../composables/usePageTitle'
import { intlLocale, t, langQuery } from '../i18n'
import { num } from '../i18n/units'
import { TYPES, dayOf, inOrbit, loadHistory, timeOf, yearly, type History } from '../lib/satHistory'
import { ownerName, siteName } from '../lib/satellites'

usePageTitle(() => t('衛星統計'))

const h = shallowRef<History | null>(null)
const failed = ref(false)
const today = dayOf(Date.now())

onMounted(async () => {
  try {
    h.value = await loadHistory()
  } catch {
    failed.value = true
  }
})

const TYPE_COLORS = ['#5a9cf8', '#f0a43a', '#ed5a5a', '#8a8f98']

const totals = computed(() => {
  const d = h.value
  if (!d) return null
  const by = [0, 0, 0, 0]
  let all = 0
  for (let i = 0; i < d.n; i++) {
    if (inOrbit(d, i, today)) by[d.type[i]!]!++
    all++
  }
  return { all, inOrbit: by.reduce((a, b) => a + b, 0), byType: by }
})

const trend = computed(() => {
  const d = h.value
  if (!d) return null
  const y = yearly(d, today, 'type')
  return {
    labels: y.years.map(String),
    series: TYPES.map((x) => ({ name: t(x.label), data: y.rows.map((r) => r[x.id]!) })),
  }
})

const launches = computed(() => {
  const d = h.value
  if (!d) return null
  const first = 1957
  const last = new Date(timeOf(today)).getUTCFullYear()
  const rows = Array.from({ length: last - first + 1 }, () => 0)
  for (let i = 0; i < d.n; i++) {
    if (d.type[i] !== 0) continue
    const y = new Date(timeOf(d.launch[i]!)).getUTCFullYear()
    if (y >= first && y <= last) rows[y - first]!++
  }
  return {
    labels: rows.map((_, k) => String(first + k)),
    series: [{ name: t('衛星'), data: rows }],
  }
})

const owners = computed(() => {
  const d = h.value
  if (!d) return []
  const m = new Map<string, number>()
  for (let i = 0; i < d.n; i++) {
    if (d.type[i] !== 0 || !inOrbit(d, i, today)) continue
    m.set(d.owners[i]!, (m.get(d.owners[i]!) ?? 0) + 1)
  }
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, v]) => ({ label: ownerName(k), value: v }))
})

const ORBITS = ['低軌道', '中軌道', '同步軌道', '高橢圓軌道']
const orbits = computed(() => {
  const d = h.value
  if (!d) return []
  const by = [0, 0, 0, 0]
  for (let i = 0; i < d.n; i++) if (d.type[i] === 0 && inOrbit(d, i, today)) by[d.orbit[i]!]!++
  return ORBITS.map((label, k) => ({ label: t(label), value: by[k]! }))
})

function dateText(day: number) {
  return new Date(timeOf(day)).toLocaleDateString(intlLocale.value, {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  })
}

const recent = computed(() => {
  const d = h.value
  if (!d) return null
  const launched: number[] = []
  const decayed: number[] = []
  for (let i = 0; i < d.n; i++) {
    if (d.launch[i]! >= today - 7 && d.type[i] === 0) launched.push(i)
    if (d.decay[i]! >= today - 7 && d.decay[i]! <= today) decayed.push(i)
  }
  launched.sort((a, b) => d.launch[b]! - d.launch[a]!)
  decayed.sort((a, b) => d.decay[b]! - d.decay[a]!)
  return { launched, decayed }
})

const launchGroups = computed(() => {
  const d = h.value
  const r = recent.value
  if (!d || !r) return []
  const m = new Map<string, { day: number; site: string; owner: string; names: string[] }>()
  for (const i of r.launched) {
    const k = `${d.launch[i]}-${d.sites[i]}`
    const g = m.get(k) ?? { day: d.launch[i]!, site: d.sites[i]!, owner: d.owners[i]!, names: [] }
    g.names.push(d.names[i]!)
    m.set(k, g)
  }
  return [...m.values()]
})

const q = ref('')
const type = ref<'all' | '0' | '1' | '2'>('0')
const status = ref<'all' | 'up' | 'down'>('up')
const page = ref(0)
const PER = 20

const matches = computed(() => {
  const d = h.value
  if (!d) return []
  const s = q.value.trim().toUpperCase()
  const num = /^\d+$/.test(s) ? Number(s) : null
  const out: number[] = []
  for (let i = d.n - 1; i >= 0; i--) {
    if (type.value !== 'all' && d.type[i] !== Number(type.value)) continue
    const up = d.decay[i]! > today
    if (status.value === 'up' && !up) continue
    if (status.value === 'down' && up) continue
    if (s && !(num !== null ? d.norad[i] === num : d.names[i]!.includes(s))) continue
    out.push(i)
  }
  return out
})
const pages = computed(() => Math.max(1, Math.ceil(matches.value.length / PER)))
const rows = computed(() => matches.value.slice(page.value * PER, page.value * PER + PER))

function resetPage() {
  page.value = 0
}
</script>

<template>
  <a class="skip" href="#stats-main">{{ t('跳到主要內容') }}</a>
  <header class="space-top">
    <RouterLink :to="{ path: '/', query: langQuery }" class="brand">
      <BrandLogo word />
    </RouterLink>
    <nav class="nav-btns" :aria-label="t('網站導覽')">
      <NavButton kind="map" text />
      <NavButton kind="stats" text />
      <NavButton kind="about" />
    </nav>
    <LangSwitch />
  </header>
  <main id="stats-main" tabindex="-1" class="page stats-main">
    <div class="page-title">
      <h1><span class="mi" aria-hidden="true">insights</span>{{ t('衛星統計') }}</h1>
      <span class="tools">
        <RouterLink :to="{ name: 'satellites', query: langQuery }" class="btn">
          <span class="mi" aria-hidden="true">public</span>{{ t('回到地圖') }}
        </RouterLink>
      </span>
    </div>

    <p v-if="failed" class="notice">{{ t('衛星目錄載入失敗') }}</p>

    <section aria-labelledby="sat-now">
      <h2 id="sat-now">{{ t('現在的軌道上') }}</h2>
      <div class="tiles">
        <div class="card tile">
          <span class="k">{{ t('在軌物體') }}</span>
          <strong aria-live="off"
            ><AnimatedNumber :value="totals?.inOrbit ?? null" :decimals="0"
          /></strong>
        </div>
        <div v-for="x in TYPES.slice(0, 3)" :key="x.id" class="card tile">
          <span class="k"><i :style="{ background: TYPE_COLORS[x.id] }"></i>{{ t(x.label) }}</span>
          <strong aria-live="off"
            ><AnimatedNumber :value="totals?.byType[x.id] ?? null" :decimals="0"
          /></strong>
        </div>
        <div class="card tile">
          <span class="k">{{ t('發射過的物體') }}</span>
          <strong aria-live="off"
            ><AnimatedNumber :value="totals?.all ?? null" :decimals="0"
          /></strong>
        </div>
      </div>
    </section>

    <div class="grid">
      <section class="card block" aria-labelledby="sat-trend">
        <h2 id="sat-trend">{{ t('在軌數量變化') }}</h2>
        <p class="muted small">{{ t('每年年底還在軌道上的物體。') }}</p>
        <AreaTrend
          v-if="trend"
          :labels="trend.labels"
          :series="trend.series"
          :colors="TYPE_COLORS"
          height="18rem"
          stacked
          :unit="t('個')"
        />
        <div v-else class="skeleton" style="height: 18rem"></div>
      </section>

      <section class="card block" aria-labelledby="sat-launch">
        <h2 id="sat-launch">{{ t('每年發射的衛星') }}</h2>
        <AreaTrend
          v-if="launches"
          :labels="launches.labels"
          :series="launches.series"
          type="bar"
          height="14rem"
          :unit="t('顆')"
          no-legend
        />
        <div v-else class="skeleton" style="height: 14rem"></div>
      </section>

      <section class="card block" aria-labelledby="sat-owner">
        <h2 id="sat-owner">{{ t('衛星最多的國家') }}</h2>
        <BarRank v-if="owners.length" :items="owners" :unit="t('顆')" />
        <div v-else class="skeleton" style="height: 14rem"></div>
      </section>

      <section class="card block" aria-labelledby="sat-orbit">
        <h2 id="sat-orbit">{{ t('衛星在哪種軌道') }}</h2>
        <BarRank
          v-if="orbits.length"
          :items="orbits"
          :unit="t('顆')"
          :colors="['#5ab4ff', '#7ee2a8', '#f7b955', '#f472b6']"
        />
        <div v-else class="skeleton" style="height: 10rem"></div>
      </section>
    </div>

    <section aria-labelledby="sat-week">
      <h2 id="sat-week">{{ t('最近 7 天') }}</h2>
      <div class="grid">
        <div class="card block">
          <h3>{{ t('發射') }}</h3>
          <p v-if="recent && !launchGroups.length" class="muted">{{ t('這幾天沒有新的衛星。') }}</p>
          <ul class="events">
            <li v-for="g in launchGroups" :key="`${g.day}-${g.site}`">
              <strong>{{ dateText(g.day) }}・{{ siteName(g.site) }}</strong>
              <span class="muted"
                >{{ ownerName(g.owner) }}・{{ t('{n} 顆', { n: num(g.names.length) }) }}・{{
                  g.names.slice(0, 3).join(t('、'))
                }}{{ g.names.length > 3 ? t(' 等') : '' }}</span
              >
            </li>
          </ul>
        </div>
        <div class="card block">
          <h3>{{ t('墜落') }}</h3>
          <p v-if="recent && !recent.decayed.length" class="muted">
            {{ t('這幾天沒有物體墜落。') }}
          </p>
          <ul class="events">
            <li v-for="i in recent?.decayed.slice(0, 12) ?? []" :key="i">
              <strong>{{ h!.names[i] }}</strong>
              <span class="muted"
                >{{ dateText(h!.decay[i]!) }}・{{ t(TYPES[h!.type[i]!]!.label) }}・{{
                  ownerName(h!.owners[i]!)
                }}・{{
                  t('在軌 {n} 年', {
                    n: Math.round((h!.decay[i]! - h!.launch[i]!) / 365.25) || t('不到 1'),
                  })
                }}</span
              >
            </li>
          </ul>
          <p v-if="recent && recent.decayed.length > 12" class="muted small">
            {{ t('另外還有 {n} 個。', { n: num(recent.decayed.length - 12) }) }}
          </p>
        </div>
      </div>
    </section>

    <section aria-labelledby="sat-cat">
      <h2 id="sat-cat">{{ t('衛星目錄') }}</h2>
      <div class="filters">
        <label for="cat-q">{{ t('搜尋') }}</label>
        <input
          id="cat-q"
          v-model="q"
          type="search"
          :placeholder="t('名稱或編號')"
          autocomplete="off"
          @input="resetPage"
        />
        <label for="cat-type">{{ t('類型') }}</label>
        <select id="cat-type" v-model="type" @change="resetPage">
          <option value="all">{{ t('全部') }}</option>
          <option v-for="x in TYPES.slice(0, 3)" :key="x.id" :value="String(x.id)">
            {{ t(x.label) }}
          </option>
        </select>
        <label for="cat-status">{{ t('狀態') }}</label>
        <select id="cat-status" v-model="status" @change="resetPage">
          <option value="all">{{ t('全部') }}</option>
          <option value="up">{{ t('還在軌道上') }}</option>
          <option value="down">{{ t('已經墜落') }}</option>
        </select>
        <span class="muted small" aria-live="polite">{{
          t('共 {n} 筆', { n: num(matches.length) })
        }}</span>
      </div>
      <div class="table-wrap card">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ t('名稱') }}</th>
              <th scope="col">{{ t('編號') }}</th>
              <th scope="col">{{ t('類型') }}</th>
              <th scope="col">{{ t('國家') }}</th>
              <th scope="col">{{ t('發射') }}</th>
              <th scope="col">{{ t('墜落') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="i in rows" :key="i">
              <td>{{ h!.names[i] }}</td>
              <td class="num">{{ h!.norad[i] }}</td>
              <td>{{ t(TYPES[h!.type[i]!]!.label) }}</td>
              <td>{{ ownerName(h!.owners[i]!) }}</td>
              <td class="num">{{ dateText(h!.launch[i]!) }}</td>
              <td class="num">{{ h!.decay[i]! > today ? '' : dateText(h!.decay[i]!) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="pages > 1" class="pager" :aria-label="t('目錄分頁')">
        <button type="button" :disabled="page === 0" @click="page--">{{ t('上一頁') }}</button>
        <span>{{ page + 1 }} / {{ pages }}</span>
        <button type="button" :disabled="page >= pages - 1" @click="page++">
          {{ t('下一頁') }}
        </button>
      </nav>
    </section>

    <p class="source muted small">{{ t('資料來源：CelesTrak 衛星目錄。每天更新。') }}</p>
    <SiteFooter />
  </main>
</template>

<style scoped>
.skip {
  position: absolute;
  left: -999rem;
}
.skip:focus {
  left: 1rem;
  top: 0.5rem;
  z-index: 50;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  background: var(--surface, #fff);
}
.space-top {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  height: 4.5rem;
  padding: 0 1rem;
  border-bottom: 1px solid var(--border, rgba(127, 127, 127, 0.25));
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: inherit;
  font-size: 0.875rem;
  text-decoration: none;
}
.brand .logo {
  width: 1.6rem;
  height: 1.6rem;
}
.stats-main {
  max-width: 80rem;
  margin: 0 auto;
  padding-top: 1rem;
}
section {
  margin-bottom: 1.5rem;
}
h2 {
  margin: 0 0 0.75rem;
  font-size: 1.125rem;
}
h3 {
  margin: 0 0 0.5rem;
  font-size: 1rem;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
}
.tile {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 1rem;
}
.tile .k {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--text-muted);
  font-size: 0.8125rem;
}
.tile .k i {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
}
.tile strong {
  font-size: 1.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}
.block {
  padding: 1rem;
}
.small {
  font-size: 0.8125rem;
}
.events {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.events li {
  display: flex;
  flex-direction: column;
  line-height: 1.4;
}
.events .muted {
  font-size: 0.8125rem;
}
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  margin-bottom: 0.75rem;
}
.filters input,
.filters select {
  padding: 0.4rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  background: var(--surface);
  color: var(--text);
  font: inherit;
}
.table-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}
th,
td {
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--border);
  text-align: left;
  white-space: nowrap;
}
th {
  color: var(--text-muted);
  font-weight: 500;
}
.num {
  font-variant-numeric: tabular-nums;
}
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 0.75rem;
}
.pager button {
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  background: var(--surface);
  color: var(--text);
  font: inherit;
  cursor: pointer;
}
.pager button:disabled {
  opacity: 0.4;
  cursor: default;
}

.brand :deep(.mark svg) {
  width: 2.75rem;
  height: 2.75rem;
}
.brand :deep(.word svg) {
  height: 1.375rem;
  width: auto;
}
@media (max-width: 48em) {
  .brand :deep(.mark svg) {
    width: 2.25rem;
    height: 2.25rem;
  }
  .brand :deep(.word svg) {
    height: 0.75rem;
  }
  .nav-btns {
    gap: 0.375rem;
  }
  .nav-btns:has(> :nth-child(3)) > :first-child {
    display: none;
  }
  .space-top {
    gap: 0.5rem;
    padding: 0 0.75rem;
  }
}
.nav-btns {
  display: flex;
  gap: 0.5rem;
  margin-left: auto;
}
</style>
