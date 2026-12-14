<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import dashboardLogo from '../assets/brand/dashboard-tw.svg'
import BrandLogo from '../components/BrandLogo.vue'
import NavButton from '../components/NavButton.vue'
import LangSwitch from '../components/LangSwitch.vue'
import SiteFooter from '../components/SiteFooter.vue'
import { usePageTitle } from '../composables/usePageTitle'
import { langQuery, locale, t } from '../i18n'
import en from '../i18n/pages/en'
import zhCN from '../i18n/pages/zh-CN'
import zhTW from '../i18n/pages/zh-TW'
import type { Pages } from '../i18n/pages/types'

const ALL: Record<string, Pages> = { 'zh-TW': zhTW, 'zh-CN': zhCN, en }

const route = useRoute()
const kind = computed(() => route.meta.doc as 'about' | 'privacy' | 'terms')
const pages = computed(() => ALL[locale.value] ?? en)
const doc = computed(() => pages.value[kind.value])

usePageTitle(() => doc.value.title)

function inline(s: string) {
  const out: { text: string; href?: string }[] = []
  let last = 0
  for (const m of s.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) })
    out.push({ text: m[1], href: m[2] })
    last = m.index + m[0].length
  }
  if (last < s.length) out.push({ text: s.slice(last) })
  return out
}
</script>

<template>
  <a class="skip" href="#doc-main">{{ t('跳到主要內容') }}</a>
  <header class="doc-top">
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
  <main id="doc-main" tabindex="-1" class="doc-main">
    <nav class="crumbs" :aria-label="t('目前位置')">
      <RouterLink :to="{ path: '/', query: langQuery }">SpaceFlyover</RouterLink>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ doc.title }}</span>
    </nav>
    <div class="page-title">
      <h1>{{ doc.title }}</h1>
    </div>
    <p v-if="doc.updated" class="updated">{{ doc.updated }}</p>
    <template v-for="(b, i) in doc.blocks" :key="i">
      <h2 v-if="'h' in b">{{ b.h }}</h2>
      <p v-else-if="'p' in b">
        <template v-for="(x, j) in inline(b.p)" :key="j">
          <a v-if="x.href" :href="x.href">{{ x.text }}</a>
          <template v-else>{{ x.text }}</template>
        </template>
      </p>
      <a v-else-if="'site' in b" class="site" :href="b.site.href">
        <img :src="dashboardLogo" alt="" width="80" height="80" />
        <span>
          <small>{{ b.site.label }}</small>
          <strong>{{ b.site.name }}</strong>
          <span class="desc">{{ b.site.desc }}</span>
          <span class="url">dashboard.tw</span>
        </span>
      </a>
      <ul v-else-if="'ul' in b">
        <li v-for="x in b.ul" :key="x">{{ x }}</li>
      </ul>
      <dl v-else-if="'dl' in b">
        <div v-for="[k, v] in b.dl" :key="k">
          <dt>{{ k }}</dt>
          <dd>{{ v }}</dd>
        </div>
      </dl>
      <p v-else-if="'mail' in b">
        <a :href="`mailto:${b.mail}`" class="mail"
          ><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <rect
              x="3"
              y="5.5"
              width="18"
              height="13"
              rx="2"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            />
            <path
              d="M3.8 7l8.2 6 8.2-6"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
            /></svg
          >{{ b.mail }}</a
        >
      </p>
    </template>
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
.doc-top {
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
  color: inherit;
  text-decoration: none;
}
.doc-main {
  max-width: 54rem;
  margin: 0 auto;
  padding: 1.5rem 1.25rem 0;
  line-height: 1.75;
}
.crumbs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
  color: var(--muted, #888);
  font-size: 0.8125rem;
}
.crumbs a {
  color: inherit;
  text-decoration: none;
}
.crumbs a:hover {
  text-decoration: underline;
}
.page-title {
  margin-bottom: 0.75rem;
  border-bottom: 0;
}
.page-title h1 {
  font-size: 2.25rem;
  font-weight: 600;
}
.doc-main > p,
.doc-main > ul {
  max-width: 40em;
}
.doc-main > .page-title + p,
.doc-main > .page-title + p + p,
.doc-main > .page-title + p + p + p,
.doc-main > .updated + p {
  color: var(--muted, #aaa);
  font-size: 1.125rem;
}
.updated {
  margin: 0 0 1.5rem;
  color: var(--muted, #888);
  font-size: 0.875rem;
}
h2 {
  margin: 3rem 0 1rem;
  font-size: 1.5rem;
  font-weight: 600;
}
p,
ul {
  margin: 0 0 0.75rem;
}
ul {
  padding-left: 1.25rem;
}
dl {
  display: grid;
  margin: 0 0 0.75rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 2.5rem;
}
dl > div {
  padding: 1rem 0 1.25rem;
  border-top: 1px solid var(--border, rgba(127, 127, 127, 0.2));
}
dt {
  margin-bottom: 0.35rem;
  font-size: 1.0625rem;
}
dd {
  margin: 0;
  color: var(--muted, #aaa);
}
.site {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  max-width: 30rem;
  margin: 1.25rem 0 0.75rem;
  padding: 1rem 1.25rem;
  border: 1px solid var(--border, rgba(127, 127, 127, 0.25));
  border-radius: 0.9rem;
  color: inherit;
  text-decoration: none;
  line-height: 1.5;
}
.site:hover {
  background: rgba(127, 127, 127, 0.08);
}
.site img {
  flex-shrink: 0;
  border-radius: 1.1rem;
}
.site > span {
  display: flex;
  flex-direction: column;
}
.site small,
.site .url {
  color: var(--muted, #aaa);
  font-size: 0.8125rem;
}
.site strong {
  font-size: 1.0625rem;
  font-weight: 600;
}
.site .desc {
  color: var(--muted, #aaa);
  font-size: 0.875rem;
}
.site .url {
  color: var(--brand-blue, #4fb3ff);
}
.mail {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}
.mail svg {
  flex-shrink: 0;
}
a {
  color: var(--brand-blue, #2f7de1);
}
@media (max-width: 48em) {
  .doc-top {
    gap: 0.5rem;
    padding: 0 0.75rem;
  }
  dl {
    grid-template-columns: 1fr;
  }
  .page-title h1 {
    font-size: 1.75rem;
  }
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
}
.nav-btns {
  display: flex;
  gap: 0.5rem;
  margin-left: auto;
}
</style>
