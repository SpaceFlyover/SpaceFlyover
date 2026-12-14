<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed } from 'vue'
import { langQuery, t } from '../i18n'
import { MAIL, REPO } from '../i18n/pages/types'
import { SCALE_INFO } from '../lib/scaleInfo'
import { formatNumber } from '../lib/format'
import { siteStats } from '../lib/presence'

const ORDER = ['sky', 'earth', 'solar', 'stars', 'galaxy', 'group', 'lani', 'web'] as const

const explore = computed(() =>
  ORDER.map((id) => ({
    id,
    name: SCALE_INFO[id].name,
    to: { path: '/', query: id === 'earth' ? langQuery.value : { scale: id, ...langQuery.value } },
  })),
)
</script>

<template>
  <footer class="site-foot">
    <nav class="groups" :aria-label="t('網站資訊')">
      <div>
        <h2>{{ t('探索') }}</h2>
        <ul>
          <li v-for="x in explore" :key="x.id">
            <RouterLink :to="x.to">{{ t(x.name) }}</RouterLink>
          </li>
        </ul>
      </div>
      <div class="col">
        <div>
          <h2>{{ t('統計') }}</h2>
          <ul>
            <li>
              <RouterLink :to="{ name: 'satellite-stats', query: langQuery }">{{
                t('衛星統計')
              }}</RouterLink>
            </li>
          </ul>
        </div>
        <div>
          <h2>{{ t('網站資訊') }}</h2>
          <ul>
            <li>
              <RouterLink :to="{ name: 'about', query: langQuery }">{{ t('關於') }}</RouterLink>
            </li>
            <li>
              <RouterLink :to="{ name: 'privacy', query: langQuery }">{{
                t('隱私權政策')
              }}</RouterLink>
            </li>
            <li>
              <RouterLink :to="{ name: 'terms', query: langQuery }">{{ t('使用條款') }}</RouterLink>
            </li>
          </ul>
        </div>
      </div>
    </nav>
    <div class="bar">
      <span class="links">
        <span>© 2026 SpaceFlyover</span>
        <span v-if="siteStats"
          >{{ t('瀏覽人次 {n}', { n: formatNumber(siteStats.visits) }) }}｜{{
            t('目前在線 {n}', { n: formatNumber(siteStats.online) })
          }}</span
        >
      </span>
      <span class="links">
        <a :href="REPO" target="_blank" rel="noopener" class="gh"
          ><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              fill="currentColor"
              d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
            /></svg
          >GitHub</a
        >
        <a :href="`mailto:${MAIL}`">{{ MAIL }}</a>
      </span>
    </div>
  </footer>
</template>

<style scoped>
.site-foot {
  margin: 3rem auto 0;
  padding: 1.5rem 0 2rem;
  border-top: 1px solid var(--border, rgba(127, 127, 127, 0.25));
  color: var(--muted, #888);
  font-size: 0.875rem;
}
.groups {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
}
.col {
  display: contents;
}
@media (max-width: 48em) {
  .groups {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .col {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }
}
h2 {
  margin: 0 0 0.5rem;
  color: var(--text, inherit);
  font-size: 0.875rem;
  font-weight: 600;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  padding: 0.2rem 0;
}
a {
  color: inherit;
  text-decoration: none;
}
a:hover,
a[aria-current='page'] {
  color: var(--text, inherit);
  text-decoration: underline;
}
.bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border, rgba(127, 127, 127, 0.15));
  font-size: 0.8125rem;
}
.links {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}
.gh {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
}
</style>
