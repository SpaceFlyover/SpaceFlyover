// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { createRouter, createWebHistory } from 'vue-router'
import { URL_CODE, fromUrlCode, locale, regionLocale, setLocale } from './i18n'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'satellites', component: () => import('./views/SatellitesView.vue') },
    {
      path: '/stats',
      name: 'satellite-stats',
      component: () => import('./views/SatelliteStatsView.vue'),
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('./views/DocView.vue'),
      meta: { doc: 'about' },
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('./views/DocView.vue'),
      meta: { doc: 'privacy' },
    },
    {
      path: '/terms',
      name: 'terms',
      component: () => import('./views/DocView.vue'),
      meta: { doc: 'terms' },
    },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

let first = true
router.beforeEach(async (to) => {
  const { lang, ...rest } = to.query
  const keys = Object.keys(to.query)
  const l = fromUrlCode(lang) ?? (first ? regionLocale() : locale.value)
  first = false
  await setLocale(l)
  if (lang === URL_CODE[l] && keys[keys.length - 1] === 'lang') return
  return { ...to, query: { ...rest, lang: URL_CODE[l] }, replace: true }
})
