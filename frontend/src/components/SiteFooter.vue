<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed } from 'vue'
import { langQuery, t } from '../i18n'
import { MAIL } from '../i18n/pages/types'
import { SCALE_INFO } from '../lib/scaleInfo'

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
      <span>© 2026 SpaceFlyover</span>
      <a :href="`mailto:${MAIL}`">{{ MAIL }}</a>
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
</style>
