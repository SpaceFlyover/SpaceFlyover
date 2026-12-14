// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import { initTheme } from './theme'
import { startPresence } from './lib/presence'
import './style.css'

initTheme()
startPresence()
const app = createApp(App).use(router)
void router.isReady().then(() => app.mount('#app'))
