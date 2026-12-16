<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import LangSwitch from '../components/LangSwitch.vue'
import NavButton from '../components/NavButton.vue'
import BrandLogo from '../components/BrandLogo.vue'
import { vSeg } from '../lib/segThumb'
import {
  computed,
  markRaw,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  shallowRef,
  watch,
  watchEffect,
} from 'vue'
import { intlLocale, locale, t, langQuery } from '../i18n'
import { bigNum, num } from '../i18n/units'
import { useRoute, useRouter } from 'vue-router'
import SatDetail from '../components/satellites/SatDetail.vue'
import SpaceBodyPanel from '../components/satellites/SpaceBodyPanel.vue'
import SpaceBodyMenu from '../components/satellites/SpaceBodyMenu.vue'
import SolarScaleMenu, { type SolarMode } from '../components/satellites/SolarScaleMenu.vue'
import StarMenu from '../components/satellites/StarMenu.vue'
import StarPanel from '../components/satellites/StarPanel.vue'
import { STAR } from '../lib/nearStars'
import GalaxyMenu from '../components/satellites/GalaxyMenu.vue'
import GalaxyPanel from '../components/satellites/GalaxyPanel.vue'
import { GALAXY_OBJECT, earthEra } from '../lib/galaxyObjects'
import { CATALOG_LAYERS, catalogItem, type CatalogLayers } from '../lib/galaxyCatalogs'
import { GROUP_OBJECT } from '../lib/groupObjects'
import { laniItem, type LaniLayers } from '../lib/laniScene'
import { webItem } from '../lib/webScene'
import { GALAXY_SPAN, SUN_PERIOD } from '../lib/milkyWay'
import { BODY } from '../lib/spaceBodies'
import { eventsOn } from '../lib/satNotable'
import SatPanel from '../components/satellites/SatPanel.vue'
import { idle, motion } from '../lib/quality'
import SatSearch from '../components/satellites/SatSearch.vue'
import SatTimeline from '../components/satellites/SatTimeline.vue'
import type { SatGlobe } from '../lib/satGlobe'
import type { Object3D } from 'three'
import SpaceView from '../components/satellites/SpaceView.vue'
import { SCALES, type Scale } from '../lib/spaceData'
import type { SkyLayer, SkyLayers } from '../lib/spaceScene'
import SkyLayerMenu from '../components/satellites/SkyLayerMenu.vue'
import SkyChart from '../components/satellites/SkyChart.vue'
import ScaleMenu from '../components/satellites/ScaleMenu.vue'
import { fadeWindow, homeU, profile, reducedMotion, spinAt, weights } from '../lib/scaleFlight'
import { SCALE_INFO } from '../lib/scaleInfo'
import { drawEarth } from '../lib/earthPreview'
import { earthShare, homeDistance } from '../lib/homeView'
import { SITE_NAME } from '../lib/site'
import { siteStats } from '../lib/presence'
import { formatNumber } from '../lib/format'
import {
  SITE_COORDS,
  dayOf,
  inOrbit as inOrbitAt,
  loadHistory,
  timeOf,
  yearly,
  type History,
} from '../lib/satHistory'
import {
  COUNTRIES,
  ERAS,
  GROUPS,
  OBSERVER,
  ORBITS,
  displayName,
  addObjects,
  engineMeta,
  frame,
  groundTrack,
  loadSatellites,
  orbitRing,
  orbitRings,
  overheadList,
  ownerName,
  passes,
  satState,
  setObserver,
  type Meta,
  type Pass,
  type SatState,
} from '../lib/satellites'
import {
  KINDS,
  PLACES,
  RANGE_MIN,
  SIZES,
  TAIWAN_COLOR,
  allFilters,
  buildColors,
  buildMask,
  dailyPick,
  fmt,
  launchedOn,
  loadLayers,
  saveLayers,
  taipeiDay,
  tally,
  type ColorBy,
  type Filters,
  type Layers,
  type Place,
} from '../lib/satView'

type Tab = 'explore' | 'filter' | 'overhead' | 'layers'
type Models = typeof import('../lib/satModels')

const LANDMARKS = [25544, 48274]

const route = useRoute()
const router = useRouter()
const narrow = window.matchMedia('(max-width: 48em)')

const app = ref<HTMLDivElement | null>(null)
const el = ref<HTMLDivElement | null>(null)
const search = ref<InstanceType<typeof SatSearch> | null>(null)
const meta = shallowRef<Meta | null>(null)
const counts = shallowRef<ReturnType<typeof tally> | null>(null)
const failed = ref(false)
const ready = ref(false)
const homeD = ref(homeDistance(window.innerWidth, window.innerHeight))
const earthSize = computed(() => `${(earthShare(homeD.value) * 100).toFixed(3)}cqh`)
function paintEarth(c: unknown) {
  if (!(c instanceof HTMLCanvasElement) || c.dataset.painted) return
  c.dataset.painted = '1'
  const box = el.value
  if (box) homeD.value = homeDistance(box.clientWidth, box.clientHeight)
  void drawEarth(c, 768, homeD.value).then(() => c.classList.add('painted'))
}
const updatedAt = ref<string | null>(null)
const tab = ref<Tab | null>(null)
const intro = ref(!narrow.matches)
const filters = shallowRef<Filters>(allFilters())
const colorBy = ref<ColorBy>('orbit')
const layers = shallowRef<Layers>(loadLayers())
const shown = ref(0)
const overhead = shallowRef<{ i: number; el: number; az: number }[] | null>(null)
const selected = ref<number | null>(null)
const selState = shallowRef<SatState | null>(null)
const selPasses = shallowRef<Pass[] | null>(null)
const following = ref(false)
const showTrack = ref(true)
const stalled = ref(false)
const hover = ref<{ name: string; sub: string; x: number; y: number } | null>(null)
const fullscreen = ref(false)
const immersive = computed(() => fullscreen.value)
const showBar = ref(false)
const showTop = ref(false)
const showTools = ref(false)
let toolsTimer: ReturnType<typeof setTimeout> | undefined
let topTimer: ReturnType<typeof setTimeout> | undefined
const showLeft = ref(false)
let leftTimer: ReturnType<typeof setTimeout> | undefined
const showHint = ref(false)
let barTimer: ReturnType<typeof setTimeout> | undefined
let hintTimer: ReturnType<typeof setTimeout> | undefined
const place = shallowRef<Place>(PLACES[0])
const locating = ref(false)
const pointSize = ref(
  SIZES.includes(Number(localStorage.getItem('sat-size')))
    ? Number(localStorage.getItem('sat-size'))
    : 1,
)
const help = ref<HTMLDialogElement | null>(null)
const historyMode = ref(false)
const scale = ref<Scale>('earth')
const body = ref<string | null>(null)
const star = ref<string | null>(null)
let starBefore: 'inner' | 'outer' | null = null
function pickStar(id: string | null) {
  if (id && !star.value) {
    starBefore = starRange.value
    starRange.value = null
  } else if (!id && star.value) starRange.value = starBefore
  star.value = id && STAR.has(id) ? id : null
  const query = { ...route.query }
  delete query.star
  if (star.value) query.star = star.value
  void router.replace({ query })
}
const galaxyObj = ref<string | null>(null)
const forming = ref(false)
function pickGalaxy(id: string | null) {
  galaxyObj.value = id && (GALAXY_OBJECT.has(id) || catalogItem(id)) ? id : null
  const query = { ...route.query }
  delete query.obj
  if (galaxyObj.value && GALAXY_OBJECT.has(galaxyObj.value)) query.obj = galaxyObj.value
  void router.replace({ query })
}
const groupObj = ref<string | null>(null)
function pickGroup(id: string | null) {
  groupObj.value = id && GROUP_OBJECT.has(id) ? id : null
  const query = { ...route.query }
  delete query.g
  if (groupObj.value) query.g = groupObj.value
  void router.replace({ query })
}
const laniObj = ref<string | null>(null)
function pickLani(id: string | null) {
  laniObj.value = id && laniItem(id) ? id : null
}
const galaxyLayers = reactive<CatalogLayers>({
  pulsars: false,
  magnetars: false,
  globulars: false,
  exoplanets: false,
})
const laniLayers = reactive<LaniLayers>({ galaxies: true, flow: true, shell: true })
const LANI_LAYERS = [
  { id: 'galaxies', name: '星系', sub: '2MASS 紅移巡天的 4.2 萬個星系', color: '#ffd9a8' },
  { id: 'flow', name: '流線', sub: '星系流動的方向', color: '#bfe0ff' },
  { id: 'shell', name: '邊界', sub: '拉尼亞凱亞的範圍', color: '#ff9e4d' },
]
const webObj = ref<string | null>(null)
function pickWeb(id: string | null) {
  webObj.value = id && webItem(id) ? id : null
}
function pickSpace(id: string) {
  if (scale.value === 'web') {
    pickWeb(id || null)
    return
  }
  if (scale.value === 'lani') {
    pickLani(id || null)
    return
  }
  if (!id) {
    if (scale.value === 'stars') pickStar(null)
    else if (scale.value === 'galaxy') pickGalaxy(null)
    else if (scale.value === 'group') pickGroup(null)
    else if (scale.value === 'solar') pickBody(null)
    return
  }
  if (scale.value === 'stars') pickStar(id)
  else if (scale.value === 'galaxy') pickGalaxy(id)
  else if (scale.value === 'group') pickGroup(id)
  else pickBody(id)
}
const spaceNow = ref(Date.now())

const solarRange = ref<'inner' | 'outer' | null>('outer')
const solarMode = ref<SolarMode>('compact')
watch(scale, (s) => {
  if (s !== 'lani') laniStop()
  if (s === 'solar') solarRange.value = 'outer'
  if (s === 'stars') starRange.value = 'outer'
})
let rangeBefore: 'inner' | 'outer' | null = null
function pickBody(id: string | null) {
  if (id && !body.value) {
    rangeBefore = solarRange.value
    solarRange.value = null
  } else if (!id && body.value) solarRange.value = rangeBefore
  if (id && id === body.value && BODY.get(id)?.kind === '區域') space.value?.focus(id)
  body.value = id && BODY.has(id) ? id : null
  const query = { ...route.query }
  delete query.body
  if (body.value) query.body = body.value
  void router.replace({ query })
}
const space = ref<InstanceType<typeof SpaceView> | null>(null)
const sheetPlay = computed(() => (narrow.matches ? (space.value?.playLabel ?? null) : null))
const skyView = ref(false)
const look = ref({ az: 180, el: 35 })
const gyro = ref(false)
const canGyro =
  typeof window !== 'undefined' &&
  'DeviceOrientationEvent' in window &&
  navigator.maxTouchPoints > 0
const DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北']
const facing = computed(() => t(DIRS[Math.round(look.value.az / 45) % 8]!))
const hist = shallowRef<History | null>(null)
const series = shallowRef<{ years: number[]; totals: number[] } | null>(null)
const histCount = ref<number | null>(null)
let launchDays: Int32Array | null = null
let maskDay = -1

const playing = ref(true)
const speed = ref(1)
const clock = ref(Date.now())
const now = ref(Date.now())
let anchorSim = Date.now()
let anchorReal = Date.now()

let globe: SatGlobe | null = null
let models: Models | null = null
let ticker: ReturnType<typeof setInterval> | null = null
let slow: ReturnType<typeof setInterval> | null = null
let overTimer: ReturnType<typeof setInterval> | null = null
let trackT = 0
let ringAt = 0
let ringsT = 0
let ringsJob = 0
let lastMask: Uint8Array | null = null
const RINGS_MAX = 3000
const RINGS_STEPS = 64
const ringsTooMany = ref(false)
const debris = ref<'idle' | 'loading' | 'ready' | 'failed'>('idle')
const debrisCounts = computed(() => {
  const out = [0, 0, 0, 0]
  const k = meta.value?.kind
  if (k) for (let i = 0; i < k.length; i++) out[k[i]!]!++
  return out
})

let debrisJob: Promise<void> | null = null

function loadDebris() {
  if (debris.value !== 'loading' && debris.value !== 'ready') debrisJob = fetchDebris()
  return debrisJob ?? Promise.resolve()
}

async function fetchDebris() {
  debris.value = 'loading'
  try {
    await addObjects()
    const m = markRaw(await engineMeta())
    if (!globe) return
    globe.setCount(m.norad.length)
    globe.setColors(buildColors(m, colorBy.value))
    launchDays = Int32Array.from(m.launch, (l) => (l ? dayOf(Date.parse(l)) : 0))
    meta.value = m
    debris.value = 'ready'
    applyMask()
  } catch {
    debris.value = 'failed'
  }
}
let passesT = 0

function simTime() {
  return playing.value ? anchorSim + (Date.now() - anchorReal) * speed.value : anchorSim
}

function reanchor(at = simTime()) {
  anchorSim = at
  anchorReal = Date.now()
  clock.value = at
}

function stepFor(s: number) {
  if (s >= 3600) return s * 250
  return Math.min(2000 * s, 60_000)
}

const legend = computed(() => {
  if (colorBy.value === 'country') return COUNTRIES.map((c) => ({ label: c.label, color: c.color }))
  if (colorBy.value === 'era') return ERAS.map((e) => ({ label: e.label, color: e.color }))
  if (colorBy.value === 'group')
    return GROUPS.filter((g) => g.id !== 9).map((g) => ({ label: g.label, color: g.color }))
  return [
    ...ORBITS.map((o) => ({ label: o.label, color: o.color })),
    { label: '臺灣的衛星', color: TAIWAN_COLOR },
  ]
})

const day = computed(() => taipeiDay(now.value))

const daily = computed(() => {
  const m = meta.value
  if (!m) return null
  const i = dailyPick(m, day.value.key)
  if (i === null) return null
  return {
    i,
    name: displayName(m.names[i]!),
    note: t('{owner}・{year} 年發射・{orbit}', {
      owner: ownerName(m.owners[i]!),
      year: m.launch[i]!.slice(0, 4),
      orbit: t(ORBITS[m.orbit[i]!]!.label),
    }),
  }
})

const today = computed(() => {
  const m = meta.value
  if (!m) return null
  return { ...launchedOn(m, day.value.md), md: day.value.md }
})

const dayEvents = computed(() => {
  const m = meta.value
  return eventsOn(day.value.md)
    .reverse()
    .slice(0, 4)
    .map((e) => ({ ...e, up: !!m && m.norad.includes(e.norad) }))
})

async function usePlace(p: Place) {
  place.value = p
  if (skyView.value) globe?.setGround({ lat: p.lat, lon: p.lon })
  await setObserver(p.lat, p.lon)
  overhead.value = null
  void refreshOverhead()
  void refreshState()
  void refreshPasses()
}

function onPlace(id: string) {
  if (id === 'locate') {
    if (!navigator.geolocation) return
    locating.value = true
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        locating.value = false
        void usePlace({
          label: '我的位置',
          lat: Math.round(pos.coords.latitude * 100) / 100,
          lon: Math.round(pos.coords.longitude * 100) / 100,
        })
      },
      () => (locating.value = false),
      { timeout: 10_000, maximumAge: 600_000 },
    )
    return
  }
  const p = PLACES.find((x) => x.id === id)
  if (p) void usePlace(p)
}

function setSize(k: number) {
  pointSize.value = k
  globe?.setPointScale(k)
  try {
    localStorage.setItem('sat-size', String(k))
  } catch {
    return
  }
}

function viewAt(d: number | null, l: number | null) {
  globe?.viewAt(d, l)
}

function toggleSky() {
  if (!globe) return
  if (skyView.value) {
    stopGyro()
    globe.setGround(null)
    skyView.value = false
    return
  }
  if (following.value) toggleFollow()
  globe.setGround({ lat: place.value.lat, lon: place.value.lon })
  skyView.value = true
}

function onOrient(e: DeviceOrientationEvent) {
  if (e.beta === null) return
  const w = e as DeviceOrientationEvent & { webkitCompassHeading?: number }
  const az = w.webkitCompassHeading ?? 360 - (e.alpha ?? 0)
  globe?.lookGround(az, e.beta - 90)
}

const orientEvent =
  typeof window !== 'undefined' && 'ondeviceorientationabsolute' in window
    ? 'deviceorientationabsolute'
    : 'deviceorientation'

async function toggleGyro() {
  if (gyro.value) {
    stopGyro()
    return
  }
  const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
  if (D.requestPermission) {
    try {
      if ((await D.requestPermission()) !== 'granted') return
    } catch {
      return
    }
  }
  window.addEventListener(orientEvent, onOrient as EventListener)
  gyro.value = true
}

function stopGyro() {
  if (!gyro.value) return
  window.removeEventListener(orientEvent, onOrient as EventListener)
  gyro.value = false
}

const YEAR_S = 365.25 * 86400
const SPACE_SPEEDS: Record<
  Exclude<Scale, 'earth' | 'sky' | 'lani' | 'web'>,
  { s: number; label: string }[]
> = {
  solar: [
    { s: 86400, label: '1 天/秒' },
    { s: 7 * 86400, label: '1 週/秒' },
    { s: 30 * 86400, label: '1 月/秒' },
    { s: YEAR_S, label: '1 年/秒' },
  ],
  stars: [
    { s: 100 * YEAR_S, label: '100 年' },
    { s: 1000 * YEAR_S, label: '1,000 年' },
    { s: 1e4 * YEAR_S, label: '1 萬年' },
    { s: 1e5 * YEAR_S, label: '10 萬年' },
  ],
  galaxy: [
    { s: 1e6 * YEAR_S, label: '100 萬年' },
    { s: 1e7 * YEAR_S, label: '1,000 萬年' },
    { s: 1e8 * YEAR_S, label: '1 億年' },
  ],
  group: [
    { s: 1e7 * YEAR_S, label: '1,000 萬年' },
    { s: 1e8 * YEAR_S, label: '1 億年' },
    { s: 1e9 * YEAR_S, label: '10 億年' },
  ],
}
const spaceSpeeds = computed(() =>
  scale.value === 'earth' ||
  scale.value === 'sky' ||
  scale.value === 'lani' ||
  scale.value === 'web'
    ? []
    : SPACE_SPEEDS[scale.value],
)
const skyLayers = reactive<SkyLayers & { chart: boolean }>({
  stars: true,
  names: true,
  cn: true,
  in: false,
  ar: false,
  zodiac: true,
  signs: false,
  animals: false,
  chart: false,
})

const spacePlaying = ref(true)
const spaceSpeed = ref(30 * 86400)
const laniYears = ref(0)
const laniPlaying = ref(false)
let laniFrame = 0
let laniLast = 0
function laniStep(now: number) {
  const dt = Math.min(0.1, (now - laniLast) / 1000)
  laniLast = now
  laniYears.value = Math.min(100, laniYears.value + dt * 8)
  if (laniYears.value >= 100) laniStop()
  else laniFrame = requestAnimationFrame(laniStep)
}
function laniStop() {
  laniPlaying.value = false
  cancelAnimationFrame(laniFrame)
}
function laniToggle() {
  if (laniPlaying.value) return laniStop()
  if (laniYears.value >= 100) laniYears.value = 0
  laniPlaying.value = true
  laniLast = performance.now()
  laniFrame = requestAnimationFrame(laniStep)
}
const timeless = computed(
  () => scale.value === 'sky' || scale.value === 'lani' || scale.value === 'web',
)
const space3d = computed(() => scale.value !== 'earth' && scale.value !== 'sky')
const spaceDir = ref<1 | -1>(1)
const spaceISO = ref('')
const SOLAR_MIN = Date.UTC(1800, 0, 1)
const SOLAR_MAX = Date.UTC(2200, 11, 31)
let spaceStart = Date.now()
const STAR_SPAN = 5e5
const GALAXY_PAST = GALAXY_SPAN
const GALAXY_FUTURE = GALAXY_SPAN
const stageEl = ref<HTMLElement | null>(null)

const sheet = { el: null as HTMLElement | null, y0: 0, h0: 0, max: 0, moved: false }
const sheetPeek = ref(false)
watch([body, star, galaxyObj, groupObj, laniObj, webObj, selected, scale], () => {
  sheetPeek.value = false
  menuPeeked = null
  document.querySelectorAll('.stage > .dock.peek').forEach((el) => el.classList.remove('peek'))
})

function setPeek(el: HTMLElement, on: boolean) {
  el.classList.toggle('peek', on)
  el.style.height = ''
  sheetPeek.value = on
}

let menuPeeked: HTMLElement | null = null

function menuPeek(e: MouseEvent) {
  if (!window.matchMedia('(max-width: 48em)').matches) return
  const t = (e.target as Element | null)?.closest?.('.toggle')
  if (menuPeeked)
    setTimeout(() => {
      const el = menuPeeked
      if (!el || document.querySelector('.body-menu.expanded, .solar-scale.expanded')) return
      if (el.isConnected && el.classList.contains('peek')) setPeek(el, false)
      menuPeeked = null
    })
  if (!t || !t.closest('.body-menu, .solar-scale') || t.getAttribute('aria-expanded') !== 'false')
    return
  const el = document.querySelector<HTMLElement>('.stage > .dock.right:not(.peek)')
  if (!el) return
  setPeek(el, true)
  menuPeeked = el
}

function sheetDown(e: PointerEvent) {
  if (!window.matchMedia('(max-width: 48em)').matches) return
  const t = e.target as Element
  const el = t.closest<HTMLElement>('.stage > .dock')
  if (!el || t.closest('button, a, input, select')) return
  const r = el.getBoundingClientRect()
  const head = el.querySelector('header, h2')?.getBoundingClientRect()
  const zone = Math.max(32, head ? head.bottom - r.top + 8 : 0)
  if (e.clientY - r.top > zone && !el.classList.contains('peek')) return
  sheet.el = el
  sheet.y0 = e.clientY
  sheet.h0 = r.height
  sheet.max = (stageEl.value?.clientHeight ?? window.innerHeight) * 0.92
  sheet.moved = false
  el.setPointerCapture(e.pointerId)
  el.classList.add('dragging')
}

function sheetMove(e: PointerEvent) {
  const el = sheet.el
  if (!el) return
  if (Math.abs(e.clientY - sheet.y0) > 4) sheet.moved = true
  const h = Math.min(sheet.max, Math.max(0, sheet.h0 - (e.clientY - sheet.y0)))
  el.style.height = `${h}px`
}

function sheetUp() {
  const el = sheet.el
  if (!el) return
  sheet.el = null
  el.classList.remove('dragging')
  if (!sheet.moved) {
    if (el.classList.contains('peek')) setPeek(el, false)
    return
  }
  const f = el.getBoundingClientRect().height / sheet.max
  if (f < 0.3 && el.classList.contains('right')) {
    setPeek(el, true)
    return
  }
  if (f < 0.3) {
    el.style.height = ''
    el.querySelector<HTMLButtonElement>(
      'button[aria-label="' + t('收起面板') + '"], button[aria-label="' + t('關閉星盤') + '"]',
    )?.click()
    return
  }
  setPeek(el, false)
  el.style.height = f > 0.75 ? `${sheet.max}px` : ''
}
const timeBar = ref<HTMLElement | null>(null)
const barSize =
  typeof ResizeObserver === 'undefined'
    ? null
    : new ResizeObserver(([e]) => {
        if (e)
          stageEl.value?.style.setProperty('--bar-h', `${e.borderBoxSize[0]?.blockSize ?? 0}px`)
      })
const earthBar = ref<HTMLElement | null>(null)
const earthBarSize =
  typeof ResizeObserver === 'undefined'
    ? null
    : new ResizeObserver(() => {
        const b = earthBar.value
        const st = stageEl.value
        if (!b || !st) return
        let top = 0
        let el: HTMLElement | null = b
        while (el && el !== st) {
          top += el.offsetTop
          el = el.offsetParent as HTMLElement | null
        }
        if (el !== st) top -= st.offsetTop
        const gap = st.clientHeight - top
        st.style.setProperty('--earth-bar', `${Math.max(0, gap)}px`)
      })
watch(earthBar, (n, o) => {
  if (o) earthBarSize?.unobserve(o)
  if (n) earthBarSize?.observe(n)
})
watch(timeBar, (n, o) => {
  if (o) barSize?.unobserve(o)
  if (n) barSize?.observe(n)
})
const starYears = ref(0)
const starRange = ref<'inner' | 'outer' | null>('outer')
const spaceDate = computed(() => {
  if (scale.value === 'solar') {
    const d = new Date(spaceNow.value)
    if (locale.value === 'en')
      return d.toLocaleDateString(intlLocale.value, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    return t('{y} 年 {m} 月 {d} 日', { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() })
  }
  const y = starYears.value
  const a = Math.abs(y)
  if (a < 1) return t('現在')
  const n = a < 1e4 ? num(Math.round(a)) : a < 1e8 ? bigNum(Math.round(a / 1e4) * 1e4) : bigNum(a)
  return t(y > 0 ? '{n} 年後' : '{n} 年前', { n })
})
let spaceAnchor = Date.now()
let spaceReal = Date.now()
let spaceTimer: ReturnType<typeof setInterval> | undefined

function spaceTime() {
  return spacePlaying.value
    ? spaceAnchor + (Date.now() - spaceReal) * spaceSpeed.value * spaceDir.value
    : spaceAnchor
}

function showSpaceDate() {
  let t = spaceTime()
  if (scale.value === 'solar' && (t < SOLAR_MIN || t > SOLAR_MAX)) {
    t = Math.min(SOLAR_MAX, Math.max(SOLAR_MIN, t))
    spacePlaying.value = false
    spaceAnchor = t
  }
  spaceNow.value = t
  if (scale.value === 'solar') {
    const d = new Date(t)
    const pad = (n: number) => String(n).padStart(2, '0')
    spaceISO.value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    return
  }
  let y = (t - spaceStart) / (YEAR_S * 1000)
  const [lo, hi] =
    scale.value === 'stars'
      ? [-STAR_SPAN, STAR_SPAN]
      : scale.value === 'galaxy'
        ? [-GALAXY_PAST, GALAXY_FUTURE]
        : [-Infinity, Infinity]
  if (y < lo || y > hi) {
    y = Math.min(hi, Math.max(lo, y))
    spacePlaying.value = false
    spaceAnchor = spaceStart + y * YEAR_S * 1000
  }
  starYears.value = y
}

function spaceGo(dir: 1 | -1) {
  spaceSet()
  spaceDir.value = dir
  spacePlaying.value = true
}

function spaceJump(v: string) {
  const [y, m, d] = v.split('-').map(Number)
  if (!y || !m || !d || y < 1000) return
  spaceSet(Math.min(SOLAR_MAX, Math.max(SOLAR_MIN, new Date(y, m - 1, d, 12).getTime())))
}

function starJump(y: number) {
  spaceSet(spaceStart + Math.max(-STAR_SPAN, Math.min(STAR_SPAN, y)) * YEAR_S * 1000)
}

function galaxyJump(y: number) {
  spaceSet(spaceStart + Math.max(-GALAXY_PAST, Math.min(GALAXY_FUTURE, y)) * YEAR_S * 1000)
}

const galaxyLaps = computed(() => {
  const n = starYears.value / SUN_PERIOD
  const a = Math.abs(n)
  if (a < 0.01) return t('太陽在今天的位置')
  return t(n < 0 ? '太陽往回繞了 {n} 圈' : '太陽往前繞了 {n} 圈', { n: num(a, a < 10 ? 2 : 1) })
})

function starFrame(which: 'inner' | 'outer') {
  pickStar(null)
  starRange.value = which
  space.value?.frame(which)
}

function spaceSet(t = spaceTime()) {
  spaceAnchor = t
  spaceReal = Date.now()
  showSpaceDate()
}

let resumeAfterForm = false
watch(forming, (on) => {
  if (on) {
    resumeAfterForm = spacePlaying.value
    if (!resumeAfterForm) return
    spaceSet()
    spacePlaying.value = false
  } else if (resumeAfterForm) {
    resumeAfterForm = false
    spaceSet(spaceAnchor)
    spacePlaying.value = true
  }
})

function spaceToggle() {
  spaceSet()
  spacePlaying.value = !spacePlaying.value
}

function spaceRate(s: number) {
  spaceSet()
  spaceSpeed.value = s
}

const atNow = computed(() => {
  if (spacePlaying.value) return false
  if (scale.value !== 'solar') return Math.abs(starYears.value) < 1
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return spaceISO.value === `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
})
const rateText = computed(() => {
  const o = spaceSpeeds.value.find((x) => x.s === spaceSpeed.value)
  if (!o) return ''
  return scale.value === 'solar' ? t(o.label) : t('{x}/秒', { x: t(o.label) })
})

function nextRate() {
  const list = spaceSpeeds.value
  const i = list.findIndex((x) => x.s === spaceSpeed.value)
  const o = list[(i + 1) % list.length]
  if (o) spaceRate(o.s)
}

function spaceToday() {
  spaceSet(scale.value === 'solar' ? Date.now() : spaceStart)
}

function setScale(s: Scale) {
  if (s === scale.value) {
    if (s !== 'earth') {
      pickBody(null)
      pickStar(null)
      pickGalaxy(null)
      space.value?.reset()
    }
    return
  }
  clearInterval(spaceTimer)
  if (s !== 'earth') {
    spaceStart = s === 'solar' ? simTime() : Date.now()
    spaceSpeed.value =
      s === 'sky' || s === 'lani' || s === 'web' ? 0 : SPACE_SPEEDS[s][s === 'stars' ? 1 : 0]!.s
    spacePlaying.value = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    spaceDir.value = 1
    scale.value = s
    spaceSet(spaceStart)
    spaceTimer = setInterval(showSpaceDate, 250)
  }
  if (s !== 'earth' && skyView.value) toggleSky()
  scale.value = s
  if (globe) globe.paused = s !== 'earth'
  const query = { ...route.query }
  delete query.scale
  if (s !== 'earth') {
    query.scale = s
    delete query.sat
  }
  if (s !== 'solar') delete query.body
  if (s !== 'stars') {
    delete query.star
    star.value = null
  }
  if (s !== 'galaxy') {
    delete query.obj
    galaxyObj.value = null
  }
  if (s !== 'group') {
    delete query.g
    groupObj.value = null
  }
  if (s !== 'lani') laniObj.value = null
  if (s !== 'web') webObj.value = null
  void router.replace({ query })
}

const traveling = ref(false)
const spaceWarm = ref(false)
const scaleOpen = ref(false)
const spaceReady = ref(false)
watch([space, scale, traveling], async ([v]) => {
  if (!v) return
  await v.whenReady()
  spaceReady.value = true
  v.setPaused(scale.value === 'earth' && !traveling.value)
})
const ORDER = SCALES.map((x) => x.id)
const streaks = ref<HTMLCanvasElement | null>(null)
type SpaceScale = Exclude<Scale, 'earth'>
const space2 = ref<InstanceType<typeof SpaceView> | null>(null)
const slotA = ref<SpaceScale>('solar')
const slotB = ref<SpaceScale | null>(null)
const landed = ref(false)
let landedTimer = 0
const spaceScale = computed<SpaceScale>(() =>
  traveling.value ? slotA.value : scale.value === 'earth' ? 'solar' : scale.value,
)
const pass = ref<{ key: number; name: string; size: string; ms: number } | null>(null)
let passKey = 0

// 星光拉線。往小尺度時從中心往外飛，往大尺度時往中心收
type Streak = { a: number; r: number; v: number }
let streakRaf = 0
function runStreaks(forward: boolean, speedAt: () => number) {
  const c = streaks.value
  const g = c?.getContext('2d')
  if (!c || !g) return () => {}
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  c.width = c.clientWidth * dpr
  c.height = c.clientHeight * dpr
  const list: Streak[] = Array.from({ length: 70 }, () => ({
    a: Math.random() * Math.PI * 2,
    r: 0.05 + Math.random() * 1.15,
    v: 0.6 + Math.random() * 0.8,
  }))
  let last = performance.now()
  const frame = () => {
    const now = performance.now()
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const s = speedAt()
    const w = c.width
    const h = c.height
    const cx = w / 2
    const cy = h / 2
    const R = Math.hypot(cx, cy)
    g.clearRect(0, 0, w, h)
    g.lineCap = 'round'
    for (const p of list) {
      const d = p.v * s * dt * 2.4 * Math.max(0.08, p.r)
      p.r += forward ? d : -d
      if (forward && p.r > 1.2) p.r = 0.03 + Math.random() * 0.15
      if (!forward && p.r < 0.03) p.r = 1.05 + Math.random() * 0.15
      const len = 0.14 * s * p.r
      const r0 = p.r * R
      const r1 = Math.max(0, p.r - (forward ? len : -len)) * R
      const al = s * s * Math.min(1, (p.r - 0.15) * 1.6) * 0.22
      if (al < 0.01) continue
      g.strokeStyle = `rgba(214, 226, 255, ${al})`
      g.lineWidth = dpr * 0.7
      const cs = Math.cos(p.a)
      const sn = Math.sin(p.a)
      g.beginPath()
      g.moveTo(cx + cs * r0, cy + sn * r0)
      g.lineTo(cx + cs * r1, cy + sn * r1)
      g.stroke()
    }
    streakRaf = requestAnimationFrame(frame)
  }
  streakRaf = requestAnimationFrame(frame)
  return () => {
    cancelAnimationFrame(streakRaf)
    g.clearRect(0, 0, c.width, c.height)
  }
}

function showPass(s: Scale, ms: number) {
  const it = SCALE_INFO[s]
  pass.value = { key: ++passKey, name: it.name, size: it.size, ms }
}

// uAt 依照每一級分到的時間算縮放進度，接縫處速度連續
function uAt(knots: number[], span: number[], lam: number) {
  const n = knots.length - 1
  let k = 0
  let rest = lam
  while (k < n - 1 && rest > span[k]!) rest -= span[k++]!
  const len = span[k]!
  const t = Math.min(1, Math.max(0, rest / len))
  const slope = (i: number) => (knots[i + 1]! - knots[i]!) / span[i]!
  const tan = (i: number) =>
    i <= 0 ? slope(0) : i >= n ? slope(n - 1) : (slope(i - 1) + slope(i)) / 2
  const p0 = knots[k]!
  const p1 = knots[k + 1]!
  const m0 = tan(k) * len
  const m1 = tan(k + 1) * len
  const t2 = t * t
  const t3 = t2 * t
  return (
    (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1
  )
}

function nextFrame() {
  return new Promise<void>((r) => requestAnimationFrame(() => r()))
}

// travelTo 連續縮放到目標尺度。交接時兩個尺度同時畫，同一個天體一樣大，慢慢交疊
// warmSecond 先在背景建好第二個場景，切換尺度時就不用當場建立
async function warmSecond() {
  if (slotB.value || traveling.value) return
  slotB.value = 'stars'
  await nextTick()
  await space2.value?.whenReady()
  if (!traveling.value) space2.value?.setPaused(true)
}

async function travelTo(s: Scale) {
  if (traveling.value) return
  if (s === scale.value || reducedMotion()) {
    setScale(s)
    return
  }
  if (skyView.value) toggleSky()
  const from = scale.value
  const i0 = ORDER.indexOf(from)
  const i1 = ORDER.indexOf(s)
  const dir = i1 > i0 ? 1 : -1
  const path: Scale[] = []
  for (let k = i0; k !== i1 + dir; k += dir) path.push(ORDER[k]!)
  const legs = path.length - 1

  const slot = new Map<Scale, 'a' | 'b'>()
  let toggle: 'a' | 'b' = 'a'
  for (const x of path) {
    if (x === 'earth') continue
    slot.set(x, toggle)
    toggle = toggle === 'a' ? 'b' : 'a'
  }
  const firstOf = (w: 'a' | 'b') => path.find((x) => slot.get(x) === w) as SpaceScale | undefined
  const view = (w: 'a' | 'b') => (w === 'a' ? space.value : space2.value)
  const layer = (x: Scale): HTMLElement | null =>
    x === 'earth' ? el.value : ((view(slot.get(x)!)?.$el as HTMLElement | undefined) ?? null)
  const knots = path.map((x) => homeU(x))
  const ready = (x: Scale) =>
    x === 'earth' || (slot.get(x) === 'a' ? slotA.value : slotB.value) === x

  // paint 依照每一層的比例顯示。最底下那層不透明，上面的層用比例交疊
  const depth = (x: Scale) => (x === 'earth' ? 0 : slot.get(x) === 'a' ? 1 : 2)
  const stack = path.map((x, k) => ({ x, k })).sort((p, q) => depth(p.x) - depth(q.x))
  const paint = (w: number[]) => {
    let lowest = true
    stack.forEach(({ x, k }) => {
      if (!ready(x)) return
      const node = layer(x)
      const on = w[k]! > 0.001
      if (node) {
        node.style.visibility = on ? 'visible' : 'hidden'
        node.style.opacity = on && lowest ? '1' : String(w[k])
      }
      if (on) lowest = false
    })
  }

  slotA.value = firstOf('a') ?? slotA.value
  if (firstOf('b')) slotB.value = firstOf('b')!
  traveling.value = true
  motion.busy = true
  await nextTick()
  paint(weights(path, knots[0]!))
  if (firstOf('a')) await space.value?.whenReady()
  if (firstOf('b')) await space2.value?.whenReady()
  await nextFrame()

  const span = path
    .slice(1)
    .map((x, k) =>
      (x === 'sky' && path[k] === 'earth') || (x === 'earth' && path[k] === 'sky') ? 1.4 : 1,
    )
  const total = span.reduce((a, b) => a + b, 0)
  const ms = 1100 + 850 * total
  const t0 = performance.now()
  let speed = 0
  const stop = runStreaks(dir < 0, () => speed)
  let passed = 0
  try {
    for (;;) {
      const t = Math.min(1, (performance.now() - t0) / ms)
      const pr = profile(t)
      speed = pr.v
      const lam = total * pr.s
      const u = uAt(knots, span, lam)
      const w = weights(path, u)
      const theta = spinAt(lam, 0, total, 0.35)
      const kick = 16 * pr.v
      for (let k = passed + 1; k < path.length; k++) {
        const f = fadeWindow(dir > 0 ? path[k]! : path[k - 1]!)
        const crossed = dir > 0 ? u >= f.m : u <= f.m
        if (!crossed) break
        passed = k
        showPass(path[k]!, k === legs ? 1800 : 1000)
      }
      for (const w2 of ['a', 'b'] as const) {
        const mine = path.filter((x) => slot.get(x) === w2)
        if (!mine.length) continue
        let want = mine.find((x) => w[path.indexOf(x)]! > 0)
        if (!want) want = mine.find((x) => (dir > 0 ? homeU(x) > u : homeU(x) < u))
        if (!want) continue
        const r = w2 === 'a' ? slotA : slotB
        if (r.value !== want) r.value = want as SpaceScale
      }
      paint(w)
      if (path.includes('earth') && globe) {
        globe.paused = !(w[path.indexOf('earth')]! > 0.001)
        globe.flyPose(u - homeU('earth'), theta, kick, from === 'earth')
      }
      path.forEach((x, k) => {
        const on = w[k]! > 0.001
        if (x !== 'earth' && ready(x)) {
          const v = view(slot.get(x)!)
          v?.setPaused(!on)
          v?.flyPose(u - homeU(x), theta, kick, x === from)
        }
      })
      if (t >= 1) break
      await nextFrame()
    }
    if (slot.get(s) === 'b') {
      slotA.value = s as SpaceScale
      await nextTick()
      await space.value?.whenReady()
      space.value?.setPaused(false)
      await nextFrame()
      await nextFrame()
    }
  } finally {
    stop()
    globe?.release()
    space.value?.release()
    space2.value?.release()
    space2.value?.setPaused(true)
    space.value?.setPaused(s === 'earth')
    if (s !== 'earth') slotA.value = s as SpaceScale
    setScale(s)
    traveling.value = false
    motion.busy = false
    for (const node of [el.value, space.value?.$el, space2.value?.$el] as (HTMLElement | null)[]) {
      if (node?.style) {
        node.style.visibility = ''
        node.style.opacity = ''
      }
    }
    if (s !== 'earth' && globe) globe.paused = true
    landed.value = true
    clearTimeout(landedTimer)
    landedTimer = window.setTimeout(() => (landed.value = false), 600)
  }
}

function solarFrame(which: 'inner' | 'outer') {
  pickBody(null)
  solarRange.value = which
  space.value?.frame(which)
}

function zoomBy(f: number) {
  solarRange.value = null
  starRange.value = null
  if (scale.value !== 'earth') {
    space.value?.zoom(f)
    return
  }
  if (skyView.value) globe?.zoomGround(f)
  else globe?.zoom(f)
}

function goHome() {
  if (scale.value !== 'earth') setScale('earth')
  if (skyView.value) toggleSky()
  globe?.goHome()
}

function toggleHelp() {
  const d = help.value
  if (!d) return
  if (d.open) d.close()
  else d.showModal()
}

function applyMask() {
  const m = meta.value
  if (!m || !globe) return
  const set =
    filters.value.onlyOverhead && overhead.value ? new Set(overhead.value.map((o) => o.i)) : null
  const { mask, count: total } = buildMask(m, filters.value, set, [
    layers.value.satellites,
    layers.value.rocketBodies,
    layers.value.debris,
    layers.value.inactive,
  ])
  let count = total
  const d = dayOf(simTime())
  maskDay = d
  if (launchDays && d < dayOf(Date.now()) - 1) {
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] && launchDays[i]! > d) {
        mask[i] = 0
        count--
      }
    }
  }
  if (selected.value !== null) mask[selected.value] = 255
  globe.setVisible(mask)
  shown.value = count
  lastMask = mask
  void refreshRings()
}

async function refreshRings() {
  const m = meta.value
  if (!m || !globe || !layers.value.orbits || !lastMask) {
    ringsTooMany.value = false
    return
  }
  const idx: number[] = []
  for (let i = 0; i < lastMask.length; i++) if (lastMask[i]) idx.push(i)
  ringsTooMany.value = idx.length > RINGS_MAX
  if (ringsTooMany.value) {
    globe.setRings(null, null, 0, 0)
    return
  }
  const job = ++ringsJob
  const t = simTime()
  ringsT = t
  const all = buildColors(m, colorBy.value)
  const colors = new Float32Array(idx.length * 3)
  idx.forEach((i, j) => colors.set(all.subarray(i * 3, i * 3 + 3), j * 3))
  const pos = await orbitRings(Int32Array.from(idx), t, RINGS_STEPS)
  if (job === ringsJob && layers.value.orbits) globe?.setRings(pos, colors, RINGS_STEPS, t)
}

async function refreshOverhead() {
  if (!meta.value || (tab.value !== 'overhead' && !filters.value.onlyOverhead)) return
  overhead.value = await overheadList(simTime())
  if (filters.value.onlyOverhead) applyMask()
}

async function refreshTrack() {
  const m = meta.value
  const i = selected.value
  if (!m || i === null || !globe) return
  const norad = m.norad[i]!
  const t = simTime()
  trackT = t
  if (showTrack.value) {
    const tr = await groundTrack(norad, t)
    if (selected.value === i) globe.setTrack(tr.pts, tr.split)
  } else globe.setTrack(null, 0)
}

async function refreshRing() {
  const m = meta.value
  const i = selected.value
  if (!m || i === null || !globe) return
  const t = simTime()
  ringAt = Date.now()
  const r = await orbitRing(m.norad[i]!, t)
  if (selected.value === i) globe.setRing(r, t)
}

async function refreshState() {
  const m = meta.value
  const i = selected.value
  if (!m || i === null) return
  const s = await satState(m.norad[i]!, simTime())
  if (selected.value === i) selState.value = s
}

async function refreshPasses() {
  const m = meta.value
  const i = selected.value
  if (!m || i === null) return
  const t = simTime()
  passesT = t
  selPasses.value = null
  const p = await passes(m.norad[i]!, t, 72)
  if (selected.value === i) selPasses.value = p
}

function lookSky(ra: number, dec: number, kind: SkyLayer) {
  skyLayers[kind] = true
  space.value?.lookSky(ra, dec)
}

async function pickFromIndex(s: Scale, id: string) {
  if (scale.value !== s) {
    if (traveling.value) return
    await travelTo(s)
    await nextFrame()
    await nextFrame()
  }
  pickSpace(id)
}

async function pickFromSearch(i: number) {
  if (scale.value !== 'earth') {
    if (traveling.value) return
    await travelTo('earth')
  }
  await select(i, true)
}

async function select(i: number | null, fly = false) {
  const m = meta.value
  if (!m || !globe) return
  if (i === selected.value && i !== null) {
    if (fly) globe.lookAtIndex(i)
    return
  }
  if (following.value) {
    following.value = false
    globe.follow(false)
  }
  selected.value = i
  selState.value = null
  selPasses.value = null
  globe.select(i)
  applyMask()
  void router.replace({ query: i === null ? {} : { sat: String(m.norad[i]) } })
  if (i === null) return
  if (narrow.matches) tab.value = null
  if (models) {
    const kind = models.modelKind(m.norad[i]!, m.names[i]!)
    globe.setModel(models.hasModel(kind) ? markRaw(models.buildModel(kind)) : null)
    void upgradeModel(m.norad[i]!, m.names[i]!, (g) => {
      if (selected.value === i) globe?.setModel(markRaw(g))
    })
  }
  if (fly) globe.lookAtIndex(i)
  await Promise.all([refreshRing(), refreshTrack(), refreshState(), refreshPasses()])
}

async function upgradeModel(norad: number, name: string, use: (g: Object3D) => void) {
  try {
    const nasa = await import('../lib/nasaModels')
    const id = nasa.nasaModelId(norad, name)
    if (!id) return
    const g = await nasa.loadNasaModel(id)
    if (g) use(g)
  } catch {
    return
  }
}

function selectNorad(norad: number) {
  const i = meta.value?.norad.indexOf(norad) ?? -1
  if (i >= 0) void select(i, true)
}

function toggleFollow() {
  if (!globe || selected.value === null) return
  following.value = !following.value
  globe.follow(following.value)
}

function toggleTrack() {
  showTrack.value = !showTrack.value
  void refreshTrack()
}

function copyLink() {
  void navigator.clipboard?.writeText(window.location.href)
}

function jumped() {
  globe?.resetFrames()
  void refreshRing()
  void refreshTrack()
  void refreshState()
  void refreshOverhead()
  if (Math.abs(simTime() - passesT) > 3600_000) void refreshPasses()
}

function setSpeed(v: number) {
  reanchor()
  speed.value = v
  playing.value = true
  if (globe) {
    globe.step = stepFor(v)
    globe.snap = v >= 3600
  }
  globe?.resetFrames()
}

function togglePlay() {
  reanchor()
  playing.value = !playing.value
}

function goLive() {
  speed.value = 1
  playing.value = true
  historyMode.value = false
  if (globe) {
    globe.step = stepFor(1)
    globe.snap = false
  }
  reanchor(Date.now())
  jumped()
}

async function setHistory(on: boolean) {
  if (!on) {
    goLive()
    return
  }
  historyMode.value = true
  setSpeed(30 * 86400)
  playing.value = false
  reanchor()
  if (!hist.value) {
    try {
      const h = markRaw(await loadHistory())
      hist.value = h
      const y = yearly(h, dayOf(Date.now()))
      series.value = { years: y.years, totals: y.rows.map((r) => r.reduce((a, b) => a + b, 0)) }
    } catch {
      series.value = null
    }
  }
  refreshHistCount()
}

function refreshHistCount() {
  const h = hist.value
  if (!h || !historyMode.value) return
  const d = dayOf(simTime())
  let n = 0
  for (let i = 0; i < h.n; i++) if (inOrbitAt(h, i, d)) n++
  histCount.value = n
}

function seekDay(d: number) {
  reanchor(Math.min(Date.now(), timeOf(d) + 4 * 3600_000))
  jumped()
  applyMask()
  refreshHistCount()
}

function refreshLaunches() {
  const m = meta.value
  if (!m || !globe || !launchDays || !layers.value.launches) {
    globe?.setLaunches([])
    return
  }
  const d = dayOf(simTime())
  const win = Math.min(14, Math.max(2, Math.ceil((speed.value * 3) / 86400)))
  const list: { i: number; lon: number; lat: number }[] = []
  for (let i = 0; i < m.norad.length && list.length < 60; i++) {
    const ld = launchDays[i]!
    if (m.kind[i] || ld > d || ld < d - win) continue
    const c = SITE_COORDS[m.site[i]!]
    if (c) list.push({ i, lon: c[0], lat: c[1] })
  }
  globe.setLaunches(list)
}

function seek(minutes: number) {
  reanchor(Date.now() + Math.max(-RANGE_MIN, Math.min(RANGE_MIN, minutes)) * 60_000)
  jumped()
}

function openPanel(t: Tab | null) {
  tab.value = t
  if (tab.value === 'overhead') void refreshOverhead()
  if (tab.value && narrow.matches && selected.value !== null) void select(null)
}

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void app.value?.requestFullscreen?.()
}

function onMove(e: MouseEvent) {
  if (!immersive.value) return
  const over = (e.target as Element | null)?.closest?.('.top, .view-tools, .bottom, .space-time')
  if (e.clientY < 72 || over?.matches('.top, .view-tools')) {
    clearTimeout(topTimer)
    topTimer = undefined
    showTop.value = true
  } else if (showTop.value && !topTimer) {
    topTimer = setTimeout(() => {
      showTop.value = false
      topTimer = undefined
    }, 1200)
  }
  const near = e.clientY > window.innerHeight - 112 || !!over?.matches('.bottom, .space-time')
  const side = (e.target as Element | null)?.closest?.('.solar-side, .body-menu')
  if (e.clientX < 64 || near || side) {
    clearTimeout(leftTimer)
    leftTimer = undefined
    showLeft.value = true
  } else if (showLeft.value && !leftTimer) {
    leftTimer = setTimeout(() => {
      showLeft.value = false
      leftTimer = undefined
    }, 1200)
  }
  const tools = (e.target as Element | null)?.closest?.('.view-tools')
  if (e.clientX > window.innerWidth - 112 || e.clientY < 72 || near || tools) {
    clearTimeout(toolsTimer)
    toolsTimer = undefined
    showTools.value = true
  } else if (showTools.value && !toolsTimer) {
    toolsTimer = setTimeout(() => {
      showTools.value = false
      toolsTimer = undefined
    }, 1200)
  }
  if (near) {
    clearTimeout(barTimer)
    barTimer = undefined
    showBar.value = true
  } else if (showBar.value && !barTimer) {
    barTimer = setTimeout(() => {
      showBar.value = false
      barTimer = undefined
    }, 1200)
  }
}

watch(immersive, (on) => {
  showBar.value = false
  showTop.value = false
  showTools.value = false
  showLeft.value = false
  clearTimeout(hintTimer)
  showHint.value = on
  if (on) hintTimer = setTimeout(() => (showHint.value = false), 4000)
})

function onFullscreen() {
  fullscreen.value = !!document.fullscreenElement
}

function onKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement
  if (t.closest('input, textarea, select, [contenteditable="true"]')) return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (help.value?.open && e.key !== '?') return
  if (e.key === '?') {
    e.preventDefault()
    toggleHelp()
  } else if (e.key === '/') {
    e.preventDefault()
    search.value?.focus()
  } else if (e.key === ' ' && !t.closest('button, a, summary')) {
    e.preventDefault()
    if (scale.value === 'earth') togglePlay()
    else if (!timeless.value) spaceToggle()
  } else if (
    (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
    space3d.value &&
    !t.closest('.dock, .body-menu')
  ) {
    e.preventDefault()
    const dir = e.key === 'ArrowRight' ? 1 : -1
    const step =
      scale.value === 'solar'
        ? (e.shiftKey ? 30 : 1) * 86400
        : spaceSpeed.value * (e.shiftKey ? 10 : 1)
    spacePlaying.value = false
    spaceSet(spaceTime() + dir * step * 1000)
  } else if (
    (e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
    space3d.value &&
    !t.closest('.dock, .body-menu')
  ) {
    e.preventDefault()
    const list = spaceSpeeds.value
    const k = list.findIndex((o) => o.s === spaceSpeed.value)
    const next = list[Math.max(0, Math.min(list.length - 1, k + (e.key === 'ArrowUp' ? 1 : -1)))]
    if (next) spaceRate(next.s)
  } else if (e.key === 'Escape') {
    if (scale.value === 'solar' && body.value) pickBody(null)
    else if (scale.value === 'stars' && star.value) pickStar(null)
    else if (scale.value === 'galaxy' && galaxyObj.value) pickGalaxy(null)
    else if (scale.value === 'group' && groupObj.value) pickGroup(null)
    else if (scale.value === 'lani' && laniObj.value) pickLani(null)
    else if (scale.value === 'web' && webObj.value) pickWeb(null)
    else if (skyView.value) toggleSky()
    else if (following.value) toggleFollow()
    else if (selected.value !== null) void select(null)
    else tab.value = null
  } else if ((e.key === 'f' || e.key === 'F') && !skyView.value && scale.value === 'earth')
    toggleFollow()
  else if ((e.key === 'v' || e.key === 'V') && scale.value === 'earth') toggleSky()
  else if (e.key === '+' || e.key === '=') zoomBy(0.7)
  else if (e.key === '-') zoomBy(1.4)
  else if ((e.key === 'h' || e.key === 'H') && scale.value === 'earth') goHome()
}

function tick() {
  const t = simTime()
  if (historyMode.value && t > Date.now()) {
    goLive()
    return
  }
  clock.value = t
  now.value = Date.now()
  if (meta.value && dayOf(t) !== maskDay) {
    applyMask()
    refreshLaunches()
    refreshHistCount()
  }
}

function slowTick() {
  refreshLaunches()
  if (!document.hidden && layers.value.orbits && Math.abs(simTime() - ringsT) > 3 * 3600_000)
    void refreshRings()
  if (document.hidden || selected.value === null) return
  void refreshState()
  if (Math.abs(simTime() - trackT) > 180_000) void refreshTrack()
  if (Date.now() - ringAt > 20_000) void refreshRing()
}

watchEffect(() => {
  document.title = t('衛星地圖｜{site}', { site: SITE_NAME })
})

const updatedLabel = computed(() =>
  updatedAt.value
    ? fmt(Date.parse(updatedAt.value), {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '',
)

onMounted(async () => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('click', menuPeek, true)
  const qb = String(route.query.body ?? '')
  const qs = SCALES.find((x) => x.id === route.query.scale)?.id
  if (BODY.has(qb)) {
    setScale('solar')
    body.value = qb
  } else if (STAR.has(String(route.query.star ?? ''))) {
    setScale('stars')
    star.value = String(route.query.star)
  } else if (GALAXY_OBJECT.has(String(route.query.obj ?? ''))) {
    setScale('galaxy')
    galaxyObj.value = String(route.query.obj)
  } else if (GROUP_OBJECT.has(String(route.query.g ?? ''))) {
    setScale('group')
    groupObj.value = String(route.query.g)
  } else if (qs && qs !== 'earth') setScale(qs)
  document.addEventListener('fullscreenchange', onFullscreen)
  try {
    const [{ SatGlobe }, mod, f, mt] = await Promise.all([
      import('../lib/satGlobe'),
      import('../lib/satModels'),
      loadSatellites(),
      engineMeta(),
    ])
    if (!el.value) return
    models = mod
    const m = markRaw(mt)
    globe = new SatGlobe(el.value)
    globe.step = stepFor(speed.value)
    globe.clock = simTime
    applyLayers(layers.value)
    globe.setPointScale(pointSize.value)
    globe.onPick = (i) => void select(i)
    globe.onGroundLook = (az, el) => {
      const a = Math.round(az)
      const b = Math.round(el)
      if (a !== look.value.az || b !== look.value.el) look.value = { az: a, el: b }
    }
    globe.onFollowEnd = () => (following.value = false)
    globe.onStall = (s) => (stalled.value = s)
    globe.onHover = (i, x, y) => {
      if (i === null || !app.value) return (hover.value = null)
      const r = app.value.getBoundingClientRect()
      const mm = meta.value ?? m
      hover.value = {
        name: displayName(mm.names[i]!),
        sub: `${t(ORBITS[mm.orbit[i]!]!.label)}・${t(mm.kind[i] ? KINDS[mm.kind[i]!]!.label : GROUPS[mm.group[i]!]!.label)}`,
        x: x - r.left,
        y: y - r.top,
      }
    }
    globe.setCount(m.norad.length)
    globe.setColors(buildColors(m, colorBy.value))
    globe.setSource((t) => frame(t))
    updatedAt.value = f.updated_at
    counts.value = tally(m)
    launchDays = Int32Array.from(m.launch, (l) => (l ? dayOf(Date.parse(l)) : 0))
    meta.value = m
    globe.setLandmarks(
      LANDMARKS.map((norad) => ({ norad, i: m.norad.indexOf(norad) }))
        .filter((l) => l.i >= 0)
        .map((l) => ({
          i: l.i,
          model: markRaw(mod.buildModel(mod.modelKind(l.norad, m.names[l.i]!))),
        })),
    )
    globe.setNearbyMaker({
      make: (i) => {
        const cur = meta.value ?? m
        const norad = cur.norad[i] ?? 0
        void upgradeModel(norad, cur.names[i] ?? '', (g) => {
          if (globe?.hasNearby(i)) globe.replaceNearby(i, markRaw(g))
        })
        return markRaw(mod.buildModel(mod.modelKind(norad, cur.names[i] ?? '')))
      },
      drop: (g) => mod.disposeModel(g),
    })
    for (const norad of LANDMARKS) {
      const i = m.norad.indexOf(norad)
      if (i >= 0)
        void upgradeModel(norad, m.names[i]!, (g) => globe?.replaceLandmark(i, markRaw(g)))
    }
    globe.setHighlight(m.norad.indexOf(LANDMARKS[0]!))
    applyMask()
    if (wantsObjects(layers.value)) void loadDebris()
    ticker = setInterval(tick, 250)
    slow = setInterval(slowTick, 1000)
    overTimer = setInterval(() => void refreshOverhead(), 5000)
    let textures = false
    void globe.texturesReady.then(
      () => (textures = true),
      () => (textures = true),
    )
    const wait = () => {
      if (globe?.ready && textures) {
        ready.value = true
        setTimeout(() => (spaceWarm.value = true), 4000)
        setTimeout(() => idle(() => void warmSecond()), 9000)
        if (intro.value)
          setTimeout(() => {
            if (intro.value && tab.value === null && selected.value === null) tab.value = 'explore'
            intro.value = false
          }, 1000)
      } else if (globe) requestAnimationFrame(wait)
    }
    wait()
    const q = Number(route.query.sat)
    if (q && !meta.value?.norad.includes(q)) await loadDebris()
    if (q) selectNorad(q)
  } catch {
    failed.value = true
  }
})

function wantsObjects(l: Layers) {
  return l.rocketBodies || l.debris || l.inactive
}

function applyLayers(l: Layers) {
  if (!globe) return
  for (const k of Object.keys(l) as (keyof Layers)[]) globe.setLayer(k, l[k])
}

watch(layers, (l, old) => {
  saveLayers(l)
  applyLayers(l)
  if (l.orbits && !old.orbits) void refreshRings()
  if (
    (['satellites', 'rocketBodies', 'debris', 'inactive'] as const).some((k) => l[k] !== old[k])
  ) {
    if (wantsObjects(l)) void loadDebris()
    applyMask()
  }
})

watch(colorBy, (by) => {
  if (!meta.value || !globe) return
  globe.setColors(buildColors(meta.value, by))
  void refreshRings()
})
watch(filters, () => {
  applyMask()
  if (filters.value.onlyOverhead && !overhead.value) void refreshOverhead()
})

onBeforeUnmount(() => {
  laniStop()
  barSize?.disconnect()
  clearInterval(spaceTimer)
  stopGyro()
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('click', menuPeek, true)
  document.removeEventListener('fullscreenchange', onFullscreen)
  if (ticker) clearInterval(ticker)
  if (slow) clearInterval(slow)
  if (overTimer) clearInterval(overTimer)
  if (place.value.lat !== OBSERVER.lat || place.value.lon !== OBSERVER.lon)
    void setObserver(OBSERVER.lat, OBSERVER.lon)
  globe?.dispose()
  globe = null
})
</script>

<template>
  <div
    ref="app"
    class="app"
    :class="{
      immersive,
      'show-bar': showBar,
      'show-top': showTop,
      'show-tools': showTools,
      'show-left': showLeft,
      traveling,
      landed,
      playing: forming,
      'scale-open': scaleOpen,
    }"
    @mousemove="onMove"
  >
    <a class="skip" href="#sat-main">{{ t('跳到主要內容') }}</a>

    <header class="top">
      <RouterLink :to="{ path: '/', query: langQuery }" class="brand">
        <BrandLogo word class="brand-name-logo" />
      </RouterLink>
      <div class="page-title">
        <h1 class="visually-hidden">{{ t('衛星地圖') }}</h1>
        <div class="tools">
          <ScaleMenu
            :current="scale"
            @pick="travelTo"
            @open="spaceWarm = true"
            @toggle="(v) => (scaleOpen = v)"
          />
          <SatSearch
            ref="search"
            :meta="meta"
            :sky="scale === 'sky'"
            @select="pickFromSearch"
            @sky="lookSky"
            @space="pickFromIndex"
          />
          <NavButton kind="stats" text />
          <NavButton kind="about" />
          <LangSwitch />
        </div>
      </div>
    </header>
    <div class="watermark" aria-hidden="true"><BrandLogo word /></div>

    <main
      id="sat-main"
      ref="stageEl"
      tabindex="-1"
      class="stage"
      @pointerdown="sheetDown"
      @pointermove="sheetMove"
      @pointerup="sheetUp"
      @pointercancel="sheetUp"
    >
      <div
        ref="el"
        class="globe"
        role="img"
        :aria-label="t('地球和運作中的衛星，可以拖曳旋轉、滾輪縮放')"
      ></div>

      <SpaceView
        v-if="scale !== 'earth' || traveling || spaceWarm"
        ref="space"
        :class="{ 'space-idle': scale === 'earth' && !traveling }"
        :scale="spaceScale"
        :clock="spaceTime"
        :start="() => spaceStart"
        :years="starYears"
        :laps="`${t(earthEra(starYears))} · ${galaxyLaps}`"
        :selected="
          traveling
            ? null
            : scale === 'solar'
              ? body
              : scale === 'stars'
                ? star
                : scale === 'galaxy'
                  ? galaxyObj
                  : scale === 'group'
                    ? groupObj
                    : scale === 'lani'
                      ? laniObj
                      : scale === 'web'
                        ? webObj
                        : null
        "
        :sky-layers="skyLayers"
        :lani-layers="laniLayers"
        :galaxy-layers="galaxyLayers"
        :lani-years="laniYears"
        :compact="solarMode === 'compact'"
        :true-size="solarMode === 'true'"
        :sheet-peek="sheetPeek"
        @pick="pickSpace"
        @forming="forming = $event"
      />
      <SpaceView
        v-if="slotB"
        v-show="traveling"
        ref="space2"
        class="space-b"
        :scale="slotB"
        :clock="spaceTime"
        :start="() => spaceStart"
        :years="starYears"
        :sky-layers="skyLayers"
        inert
      />
      <canvas ref="streaks" class="streaks" aria-hidden="true"></canvas>
      <div
        v-if="pass"
        :key="pass.key"
        class="pass"
        :style="{ animationDuration: pass.ms + 'ms' }"
        aria-hidden="true"
        @animationend="pass = null"
      >
        <strong>{{ t(pass.name) }}</strong>
        <span>{{ t(pass.size) }}</span>
      </div>
      <p class="immersive-hint" :class="{ on: showHint }" aria-live="polite">
        {{ t('滑到畫面邊緣可以叫出選單。按 Esc 離開全螢幕。') }}
      </p>
      <div
        v-if="scale !== 'earth'"
        ref="timeBar"
        class="space-time card"
        :class="{ only: timeless && scale !== 'lani' }"
        role="region"
        :aria-label="timeless && scale !== 'lani' ? t('視角') : t('時間')"
      >
        <div v-if="scale === 'lani'" class="lani-time">
          <button
            type="button"
            class="play"
            :aria-label="laniPlaying ? t('暫停') : t('播放')"
            @click="laniToggle"
          >
            <span class="mi" aria-hidden="true">{{ laniPlaying ? 'pause' : 'play_arrow' }}</span>
          </button>
          <label for="lani-years">{{ t('時間') }}</label>
          <input
            id="lani-years"
            v-model.number="laniYears"
            type="range"
            min="0"
            max="100"
            step="5"
            @input="laniStop"
          />
          <output for="lani-years" aria-live="off">{{
            laniYears ? t('{n} 年後', { n: bigNum(Math.round(laniYears) * 1e8) }) : t('現在')
          }}</output>
        </div>
        <div v-if="!timeless" class="transport">
          <button
            type="button"
            class="dir"
            :aria-label="t('倒著播')"
            :aria-pressed="spacePlaying && spaceDir === -1"
            @click="spaceGo(-1)"
          >
            <span class="mi" aria-hidden="true">fast_rewind</span>
          </button>
          <button
            type="button"
            class="play"
            :aria-label="spacePlaying ? t('暫停') : t('播放')"
            @click="spaceToggle"
          >
            <span class="mi" aria-hidden="true">{{ spacePlaying ? 'pause' : 'play_arrow' }}</span>
          </button>
          <button
            type="button"
            class="dir"
            :aria-label="t('往後播')"
            :aria-pressed="spacePlaying && spaceDir === 1"
            @click="spaceGo(1)"
          >
            <span class="mi" aria-hidden="true">fast_forward</span>
          </button>
        </div>
        <label v-if="scale === 'solar'" class="date-pick">
          <span class="visually-hidden">{{ t('跳到日期') }}</span>
          <input
            type="date"
            min="1800-01-01"
            max="2200-12-31"
            :value="spaceISO"
            aria-live="off"
            @input="spaceJump(($event.target as HTMLInputElement).value)"
          />
        </label>
        <label v-else-if="scale === 'stars'" class="year-pick">
          <span class="visually-hidden">{{ t('時間') }}</span>
          <input
            type="range"
            :min="-STAR_SPAN"
            :max="STAR_SPAN"
            step="1000"
            :value="starYears"
            @input="starJump(Number(($event.target as HTMLInputElement).value))"
          />
          <span class="date" aria-live="off">{{ spaceDate }}</span>
        </label>
        <label v-else-if="scale === 'galaxy'" class="year-pick galaxy-pick">
          <span class="visually-hidden">{{ t('時間') }}</span>
          <input
            type="range"
            :min="-GALAXY_PAST"
            :max="GALAXY_FUTURE"
            step="1000000"
            :value="starYears"
            @input="galaxyJump(Number(($event.target as HTMLInputElement).value))"
          />
          <span class="date" aria-live="off">{{ spaceDate }}</span>
          <span class="era" aria-live="off">{{ t(earthEra(starYears)) }} · {{ galaxyLaps }}</span>
        </label>
        <span
          v-else-if="!timeless"
          class="date"
          :class="{ short: scale === 'group' }"
          aria-live="off"
          >{{ spaceDate }}</span
        >
        <div
          v-if="!timeless"
          v-seg
          class="speeds range rates"
          role="group"
          :aria-label="scale === 'solar' ? t('播放速度') : t('每秒播放的時間')"
        >
          <span v-if="scale !== 'solar'" class="per" aria-hidden="true">{{ t('每秒') }}</span>
          <button
            v-for="o in spaceSpeeds"
            :key="o.s"
            type="button"
            :aria-pressed="spaceSpeed === o.s"
            @click="spaceRate(o.s)"
          >
            {{ t(o.label) }}
          </button>
        </div>
        <button
          v-if="!timeless && rateText"
          type="button"
          class="rate-cycle"
          :aria-label="t('播放速度 {rate}，按一下切換', { rate: rateText })"
          @click="nextRate"
        >
          {{ rateText }}
        </button>
        <button
          v-if="!timeless"
          type="button"
          class="today"
          :class="{ idle: atNow }"
          :aria-label="scale === 'solar' ? t('回到今天') : t('回到現在')"
          @click="spaceToday"
        >
          <span class="mi" aria-hidden="true">restore</span>
          <span class="today-text">{{ scale === 'solar' ? t('回到今天') : t('回到現在') }}</span>
        </button>
        <button
          v-if="scale === 'solar' || scale === 'stars'"
          type="button"
          class="range-cycle"
          @click="
            scale === 'solar'
              ? solarFrame(solarRange === 'inner' ? 'outer' : 'inner')
              : starFrame(starRange === 'inner' ? 'outer' : 'inner')
          "
        >
          {{
            scale === 'solar'
              ? solarRange === 'inner'
                ? t('內行星')
                : t('整個太陽系')
              : starRange === 'inner'
                ? t('15 光年內')
                : t('全部')
          }}
        </button>
        <div
          v-if="scale === 'solar'"
          v-seg
          class="speeds range frames"
          role="group"
          :aria-label="t('範圍')"
        >
          <button type="button" :aria-pressed="solarRange === 'inner'" @click="solarFrame('inner')">
            {{ t('內行星') }}
          </button>
          <button type="button" :aria-pressed="solarRange === 'outer'" @click="solarFrame('outer')">
            {{ t('整個太陽系') }}
          </button>
        </div>
        <div
          v-if="scale === 'stars'"
          v-seg
          class="speeds range frames"
          role="group"
          :aria-label="t('範圍')"
        >
          <button type="button" :aria-pressed="starRange === 'inner'" @click="starFrame('inner')">
            {{ t('15 光年內') }}
          </button>
          <button type="button" :aria-pressed="starRange === 'outer'" @click="starFrame('outer')">
            {{ t('全部') }}
          </button>
        </div>
        <div class="view" role="group" :aria-label="t('視角')">
          <button type="button" :aria-label="t('縮小')" :title="t('縮小')" @click="zoomBy(1.4)">
            <span class="mi" aria-hidden="true">remove</span>
          </button>
          <button type="button" :aria-label="t('放大')" :title="t('放大')" @click="zoomBy(0.7)">
            <span class="mi" aria-hidden="true">add</span>
          </button>
          <button
            type="button"
            :aria-label="t('看全景')"
            :title="t('看全景')"
            @click="setScale(scale)"
          >
            <span class="mi" aria-hidden="true">zoom_out_map</span>
          </button>
          <button
            type="button"
            :aria-label="fullscreen ? t('離開全螢幕') : t('全螢幕')"
            :title="fullscreen ? t('離開全螢幕') : t('全螢幕')"
            @click="toggleFullscreen"
          >
            <span class="mi" aria-hidden="true">{{
              fullscreen ? 'fullscreen_exit' : 'fullscreen'
            }}</span>
          </button>
        </div>
      </div>

      <Transition name="fade">
        <div
          v-if="scale !== 'earth' && !spaceReady"
          class="loading"
          :style="{ '--earth': earthSize }"
          role="status"
        >
          <span class="orbits" aria-hidden="true">
            <span class="ring r1"><i></i></span>
            <span class="ring r2"><i></i></span>
            <span class="ring r3"><i></i></span>
            <canvas :ref="paintEarth" class="core"></canvas>
          </span>
          <p>{{ t('正在載入{name}', { name: t(SCALE_INFO[scale].name) }) }}</p>
        </div>
      </Transition>

      <Transition name="fade">
        <div
          v-if="(!ready || failed) && scale === 'earth'"
          class="loading"
          :style="{ '--earth': earthSize }"
          role="status"
        >
          <span v-if="!failed" class="orbits" aria-hidden="true">
            <span class="ring r1"><i></i></span>
            <span class="ring r2"><i></i></span>
            <span class="ring r3"><i></i></span>
            <canvas :ref="paintEarth" class="core"></canvas>
          </span>
          <p>{{ failed ? t('暫時無法取得衛星資料') : t('正在計算衛星的位置') }}</p>
        </div>
      </Transition>

      <Transition name="slide-l">
        <div v-if="tab && scale === 'earth'" class="dock left card">
          <SatPanel
            :tab="tab"
            :meta="meta"
            :counts="counts"
            :filters="filters"
            :color-by="colorBy"
            :shown="shown"
            :overhead="overhead"
            :selected="selected"
            :layers="layers"
            :rings-too-many="ringsTooMany"
            :debris="debris"
            :debris-counts="debrisCounts"
            :place="place"
            :locating="locating"
            :point-size="pointSize"
            :daily="daily"
            :today="today"
            :events="dayEvents"
            @place="onPlace"
            @size="setSize"
            @view="viewAt"
            @pick="(i) => select(i, true)"
            @pick-norad="selectNorad"
            @filters="(f) => (filters = f)"
            @layer="(id, on) => (layers = { ...layers, [id]: on })"
            @color-by="(c) => (colorBy = c)"
            @tab="openPanel"
            @close="openPanel(null)"
          />
        </div>
      </Transition>

      <div v-if="scale === 'solar'" class="solar-side">
        <SolarScaleMenu :mode="solarMode" @mode="(m) => (solarMode = m)" />
        <SpaceBodyMenu :current="body" @pick="pickBody" />
      </div>
      <StarMenu v-if="scale === 'stars'" :current="star" @pick="pickStar" />
      <div v-if="scale === 'galaxy'" class="solar-side">
        <GalaxyMenu :current="galaxyObj" @pick="pickGalaxy" />
        <SkyLayerMenu
          :title="t('星表')"
          :items="CATALOG_LAYERS"
          :layers="{ ...galaxyLayers }"
          @toggle="
            (id: string) =>
              (galaxyLayers[id as keyof CatalogLayers] = !galaxyLayers[id as keyof CatalogLayers])
          "
        />
      </div>
      <GalaxyMenu v-if="scale === 'group'" set="group" :current="groupObj" @pick="pickGroup" />
      <SkyLayerMenu
        v-if="scale === 'sky'"
        :layers="skyLayers"
        @toggle="(id: string) => (skyLayers[id as SkyLayer] = !skyLayers[id as SkyLayer])"
      />
      <div v-if="scale === 'web'" class="solar-side">
        <GalaxyMenu set="web" :current="webObj" @pick="pickWeb" />
      </div>
      <div v-if="scale === 'lani'" class="solar-side">
        <GalaxyMenu set="lani" :current="laniObj" @pick="pickLani" />
        <SkyLayerMenu
          :title="t('圖層')"
          :items="LANI_LAYERS"
          :layers="{ ...laniLayers }"
          @toggle="
            (id: string) =>
              (laniLayers[id as keyof LaniLayers] = !laniLayers[id as keyof LaniLayers])
          "
        />
      </div>
      <SkyChart
        v-if="scale === 'sky' && skyLayers.chart"
        class="dock right card"
        @close="skyLayers.chart = false"
      />

      <Transition name="slide-r">
        <div v-if="scale === 'web' && webObj" :key="webObj" class="dock right card keep">
          <GalaxyPanel :id="webObj" set="web" @close="pickWeb(null)" @pick="pickWeb" />
        </div>
      </Transition>

      <Transition name="slide-r">
        <div v-if="scale === 'lani' && laniObj" :key="laniObj" class="dock right card keep">
          <GalaxyPanel :id="laniObj" set="lani" @close="pickLani(null)" @pick="pickLani" />
        </div>
      </Transition>

      <Transition name="slide-r">
        <div v-if="scale === 'solar' && body" :key="body" class="dock right card keep">
          <SpaceBodyPanel
            :id="body"
            :now="spaceNow"
            @close="pickBody(null)"
            @pick="pickBody"
            @jump="spaceSet"
          />
        </div>
      </Transition>

      <Transition name="slide-r">
        <div v-if="scale === 'stars' && star" :key="star" class="dock right card keep">
          <StarPanel :id="star" :years="starYears" @close="pickStar(null)" @pick="pickStar" />
        </div>
      </Transition>

      <Transition name="slide-r">
        <div
          v-if="scale === 'galaxy' && galaxyObj"
          :key="galaxyObj"
          class="dock right card keep"
          :class="{ forming }"
        >
          <GalaxyPanel
            :id="galaxyObj"
            :play-label="sheetPlay"
            @close="pickGalaxy(null)"
            @pick="pickGalaxy"
            @play="space?.play()"
          />
        </div>
      </Transition>

      <Transition name="slide-r">
        <div v-if="scale === 'group' && groupObj" :key="groupObj" class="dock right card keep">
          <GalaxyPanel
            :id="groupObj"
            set="group"
            :play-label="sheetPlay"
            @close="pickGroup(null)"
            @pick="pickGroup"
            @play="space?.play()"
          />
        </div>
      </Transition>

      <Transition name="slide-r">
        <div
          v-if="meta && selected !== null && scale === 'earth'"
          :key="selected"
          class="dock right card keep"
        >
          <SatDetail
            :meta="meta"
            :index="selected"
            :state="selState"
            :passes="selPasses"
            :following="following"
            :show-track="showTrack"
            :now="clock"
            @close="select(null)"
            @follow="toggleFollow"
            @track="toggleTrack"
            @copy="copyLink"
          />
        </div>
      </Transition>

      <Transition name="pop">
        <button
          v-if="!tab && !intro && scale === 'earth'"
          type="button"
          class="open card"
          @click="openPanel('explore')"
        >
          <span class="mi" aria-hidden="true">menu</span>{{ t('衛星清單') }}
        </button>
      </Transition>

      <div v-if="skyView" class="sky-bar card">
        <p aria-live="off">
          <strong>{{ t('從{place}看天空', { place: t(place.label) }) }}</strong>
          <span>{{
            t('面向{dir} {az}°・仰角 {el}°', { dir: facing, az: look.az, el: look.el })
          }}</span>
        </p>
        <button
          v-if="canGyro"
          type="button"
          :aria-label="t('用手機方向')"
          :title="t('用手機方向')"
          :aria-pressed="gyro"
          @click="toggleGyro"
        >
          <span class="mi" aria-hidden="true">screen_rotation</span
          ><b class="btn-text">{{ t('用手機方向') }}</b>
        </button>
        <button type="button" class="back" @click="toggleSky">
          <span class="mi" aria-hidden="true">public</span>{{ t('回到地球') }}
        </button>
      </div>
      <div v-if="scale === 'earth'" class="view-tools card" role="group" :aria-label="t('視角')">
        <button
          type="button"
          class="wide-only"
          :aria-label="t('放大')"
          :title="t('放大')"
          @click="zoomBy(0.7)"
        >
          <span class="mi" aria-hidden="true">add</span>
        </button>
        <button
          type="button"
          class="wide-only"
          :aria-label="t('縮小')"
          :title="t('縮小')"
          @click="zoomBy(1.4)"
        >
          <span class="mi" aria-hidden="true">remove</span>
        </button>
        <button
          type="button"
          :aria-label="skyView ? t('回到地球') : t('從地面看天空')"
          :title="skyView ? t('回到地球') : t('從地面看天空')"
          :aria-pressed="skyView"
          @click="toggleSky"
        >
          <span class="mi" aria-hidden="true">{{ skyView ? 'public' : 'explore' }}</span>
        </button>
        <button type="button" :aria-label="t('回到臺灣')" :title="t('回到臺灣')" @click="goHome">
          <span class="mi" aria-hidden="true">my_location</span>
        </button>
        <button
          type="button"
          class="wide-only"
          :aria-label="t('快捷鍵')"
          :title="t('快捷鍵')"
          @click="toggleHelp"
        >
          <span class="mi" aria-hidden="true">help</span>
        </button>
        <button
          type="button"
          class="wide-only"
          :aria-label="fullscreen ? t('離開全螢幕') : t('全螢幕')"
          :title="fullscreen ? t('離開全螢幕') : t('全螢幕')"
          @click="toggleFullscreen"
        >
          <span class="mi" aria-hidden="true">{{
            fullscreen ? 'fullscreen_exit' : 'fullscreen'
          }}</span>
        </button>
      </div>

      <div v-show="scale === 'earth'" class="bottom">
        <ul class="legend" :aria-label="t('圖例')">
          <li v-for="l in legend" :key="l.label">
            <i :style="{ background: l.color }" aria-hidden="true"></i>{{ t(l.label) }}
          </li>
        </ul>
        <div ref="earthBar" class="card time-wrap">
          <SatTimeline
            :clock="clock"
            :now="now"
            :playing="playing"
            :speed="speed"
            :stalled="stalled"
            :history="historyMode"
            :series="series"
            :in-orbit="histCount"
            @toggle="togglePlay"
            @speed="setSpeed"
            @live="goLive"
            @seek="seek"
            @seek-day="seekDay"
            @history="setHistory"
          />
        </div>
        <p class="credit">
          {{ t('軌道 CelesTrak') }}<template v-if="updatedLabel">{{ ' ' + updatedLabel }}</template>
          <template v-if="wantsObjects(layers)">
            · {{ t('殘骸 USSPACECOM 經 Space-Track.org') }}</template
          >
          · {{ t('地球影像 NASA · 星表 d3-celestial · Starlink 模型 Malacodart CC BY 4.0') }} ·
          <RouterLink :to="{ name: 'about', query: langQuery }">{{ t('關於') }}</RouterLink> ·
          <RouterLink :to="{ name: 'privacy', query: langQuery }">{{ t('隱私權政策') }}</RouterLink>
          · <RouterLink :to="{ name: 'terms', query: langQuery }">{{ t('使用條款') }}</RouterLink>
          <span v-if="siteStats" class="stats"
            ><span>{{ t('瀏覽人次 {n}', { n: formatNumber(siteStats.visits) }) }}</span> ·
            <span>{{ t('目前在線 {n}', { n: formatNumber(siteStats.online) }) }}</span></span
          >
        </p>
      </div>

      <dialog
        ref="help"
        class="help card"
        aria-labelledby="sat-help-title"
        @click.self="help?.close()"
      >
        <h2 id="sat-help-title">{{ t('快捷鍵') }}</h2>
        <dl>
          <dt><kbd>/</kbd></dt>
          <dd>{{ t('搜尋衛星') }}</dd>
          <template v-if="!timeless">
            <dt>
              <kbd>{{ t('空白鍵') }}</kbd>
            </dt>
            <dd>{{ t('播放或暫停') }}</dd>
          </template>
          <template v-if="space3d">
            <dt><kbd>←</kbd> <kbd>→</kbd></dt>
            <dd>
              {{ scale === 'solar' ? t('前後一天，按住 Shift 是 30 天') : t('前後移動時間') }}
            </dd>
            <dt><kbd>↑</kbd> <kbd>↓</kbd></dt>
            <dd>{{ t('加快、放慢') }}</dd>
          </template>
          <template v-if="scale === 'earth'">
            <dt><kbd>F</kbd></dt>
            <dd>{{ t('跟著選取的衛星') }}</dd>
          </template>
          <dt><kbd>+</kbd> <kbd>-</kbd></dt>
          <dd>{{ t('放大、縮小') }}</dd>
          <template v-if="scale === 'earth'">
            <dt><kbd>H</kbd></dt>
            <dd>{{ t('回到臺灣') }}</dd>
            <dt><kbd>V</kbd></dt>
            <dd>{{ t('從地面看天空') }}</dd>
          </template>
          <dt><kbd>Esc</kbd></dt>
          <dd>{{ t('取消選取或關閉面板') }}</dd>
          <dt><kbd>?</kbd></dt>
          <dd>{{ t('打開這個說明') }}</dd>
        </dl>
        <button type="button" class="help-close" @click="help?.close()">{{ t('關閉') }}</button>
      </dialog>

      <div
        v-if="hover"
        class="tip"
        :style="{ transform: `translate(${hover.x + 14}px, ${hover.y + 14}px)` }"
        aria-hidden="true"
      >
        <strong>{{ hover.name }}</strong>
        <span>{{ hover.sub }}</span>
      </div>
    </main>
  </div>
</template>

<style scoped>
.dock {
  transition:
    transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.3s;
}
.app.scale-open .solar-side,
.app.scale-open > .stage > :deep(.body-menu),
.app.scale-open .dock.left {
  opacity: 0;
  transform: translateX(calc(-100% - 1.5rem));
  pointer-events: none;
}
.app.scale-open .dock.right {
  opacity: 0;
  transform: translateX(calc(100% + 1.5rem));
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .dock {
    transition: none;
  }
}
.app {
  --text: #e8eaed;
  --muted: #9aa0a6;
  --faint: #5f6368;
  --line: rgba(255, 255, 255, 0.08);
  --line-strong: rgba(255, 255, 255, 0.16);
  --accent: #ffd28a;
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: #000;
  color: var(--text);
  font-family: var(--font-sans);
}
.skip {
  z-index: 100;
}
.top {
  transition:
    opacity 0.3s,
    transform 0.3s;
  position: relative;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 1rem;
  height: 3.5rem;
  padding: 0 1rem;
  background: linear-gradient(rgba(0, 0, 0, 0.78), rgba(0, 0, 0, 0));
}
.brand {
  --brand-blue: #4fb3ff;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
  color: var(--text);
  font-size: 0.875rem;
  text-decoration: none;
}
.top > .brand {
  position: relative;
  z-index: 42;
}
.brand:hover {
  color: var(--text);
}
.brand :deep(.mark svg) {
  width: 2.75rem;
  height: 2.75rem;
}
.brand :deep(.word svg) {
  height: 1.375rem;
}
.brand .logo {
  width: 1.6rem;
  height: 1.6rem;
}
.page-title {
  display: flex;
  flex: 1;
  flex-wrap: nowrap;
  align-items: center;
  gap: 1rem;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0 0 0 1rem;
  border: 0;
}
h1 {
  flex-shrink: 0;
  margin: 0;
  color: var(--text);
  font-size: 1rem;
  font-weight: 500;
}
.tools {
  display: flex;
  flex: 1;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  min-width: 0;
}
.link {
  flex-shrink: 0;
  padding: 0.5rem 0.75rem;
  border-radius: 0.6rem;
  color: var(--muted);
  font-size: 0.875rem;
  text-decoration: none;
}
.link:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
}
.stage {
  position: relative;
  flex: 1;
  min-height: 0;
  outline: none;
}
.globe,
.stage > .space {
  position: absolute;
  inset: -3.5rem 0 0;
  cursor: grab;
}
.globe:active {
  cursor: grabbing;
}
.globe :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}
.card {
  border: 1px solid var(--line);
  border-radius: 0.875rem;
  background: rgba(24, 25, 28, 0.94);
  box-shadow: 0 0.5rem 2rem rgba(0, 0, 0, 0.45);
}
.loading {
  position: absolute;
  inset: -3.5rem 0 0;
  z-index: 15;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.9rem;
  overflow: hidden;
  container-type: size;
  background: #000;
  color: var(--muted);
  font-size: 0.875rem;
}
.loading p {
  margin: 0;
}
.orbits + p {
  position: absolute;
  top: calc(50% + var(--earth) * 1.2 + 1rem);
}
.orbits {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 21.75rem;
  height: 21.75rem;
}
.core {
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--earth);
  height: var(--earth);
  margin: calc(var(--earth) / -2) 0 0 calc(var(--earth) / -2);
  border-radius: 50%;
  box-shadow: 0 0 calc(var(--earth) * 0.04) rgba(110, 170, 255, 0.35);
  opacity: 0;
  transition: opacity 0.4s ease;
}
.core.painted {
  opacity: 1;
}
.ring {
  --tilt: 0deg;
  position: absolute;
  top: 50%;
  left: 50%;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 50%;
  transform: translate(-50%, -50%) rotate(var(--tilt));
}
.ring i {
  position: absolute;
  top: 0;
  left: 0;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  offset-path: ellipse(50% 50% at 50% 50%);
  offset-rotate: 0deg;
  animation: orbit linear infinite;
  background: #7dd3fc;
  box-shadow: 0 0 0.58rem rgba(125, 211, 252, 0.8);
}
.r1 {
  --tilt: -20deg;
  width: min(calc(var(--earth) * 3), 94cqw);
  height: calc(var(--earth) * 1.12);
}
.r1 i {
  animation-duration: 6s;
}
.r2 {
  width: calc(var(--earth) * 2.4);
  height: calc(var(--earth) * 2.4);
}
.r2 i {
  animation-duration: 9s;
}
.r2 i {
  background: #fff;
  box-shadow: 0 0 0.58rem rgba(255, 255, 255, 0.7);
}
.r3 {
  --tilt: 35deg;
  width: calc(var(--earth) * 1.92);
  height: calc(var(--earth) * 0.76);
}
.r3 i {
  animation-duration: 4s;
}
@keyframes orbit {
  to {
    offset-distance: 100%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .ring i {
    animation: none;
  }
}
.open {
  position: absolute;
  top: 1rem;
  left: 1rem;
  z-index: 6;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  height: 2.5rem;
  padding: 0 0.9rem 0 0.7rem;
  color: var(--text);
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}
.open,
.view-tools {
  transition:
    opacity 0.25s,
    transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1),
    visibility 0s;
}
.pop-enter-active {
  transition-delay: 0.15s;
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(0.5rem);
}
@media (prefers-reduced-motion: reduce) {
  .open,
  .view-tools {
    transition: none;
  }
}
.open .mi {
  font-size: 1.2rem;
}
.dock {
  position: absolute;
  z-index: 5;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.dock > * {
  flex: 1;
}
.dock.left {
  border-color: rgba(255, 255, 255, 0.08);
  border-radius: 1rem;
  background: rgba(16, 18, 24, 0.78);
  backdrop-filter: blur(16px) saturate(1.3);
  top: 1rem;
  left: 1rem;
  bottom: 6.5rem;
  width: 19rem;
}
.dock.right.sky-chart {
  bottom: auto;
  max-height: calc(100% - 7.5rem);
}
.dock.right {
  border-color: rgba(255, 255, 255, 0.08);
  border-radius: 1rem;
  background: rgba(16, 18, 24, 0.78);
  backdrop-filter: blur(16px) saturate(1.3);
  top: 1rem;
  right: 1rem;
  bottom: 6.5rem;
  width: 21rem;
}
.app.traveling > .top > :not(.brand),
.app.traveling .stage > :not(.globe, .space, .streaks, .pass),
.app.traveling .stage > .space :deep(:is(.labels, .note)) {
  visibility: hidden;
}
.app.landed > .top > :not(.brand),
.app.landed .stage > :not(.globe, .space, .streaks, .pass),
.app.landed .stage > .space :deep(:is(.labels, .note)) {
  animation: ui-back 0.5s ease-out;
}
@keyframes ui-back {
  from {
    opacity: 0;
  }
}
.space-idle,
.stage > .space-b {
  visibility: hidden;
}
.streaks {
  position: absolute;
  inset: 0;
  z-index: 3;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
}
.pass {
  position: absolute;
  top: 74%;
  left: 50%;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  color: #fff;
  text-shadow: 0 1px 12px #000;
  white-space: nowrap;
  pointer-events: none;
  animation: pass-by ease-out forwards;
}
.pass strong {
  font-size: 2.25rem;
  font-weight: 600;
  letter-spacing: 0.12em;
}
.pass span {
  color: rgba(255, 255, 255, 0.7);
  font-size: 1.125rem;
  letter-spacing: 0.08em;
}
@media (max-width: 47.99em) {
  .pass strong {
    font-size: 1.75rem;
  }
  .pass span {
    font-size: 1rem;
  }
}
@keyframes pass-by {
  0% {
    opacity: 0;
    transform: translate(-50%, -40%) scale(0.96);
  }
  20%,
  65% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -58%) scale(1.02);
  }
}
.immersive-hint {
  position: absolute;
  left: 50%;
  bottom: 1.5rem;
  z-index: 7;
  margin: 0;
  padding: 0.5rem 0.9rem;
  border-radius: 0.75rem;
  background: rgba(16, 18, 24, 0.82);
  color: var(--text);
  font-size: 0.8125rem;
  opacity: 0;
  pointer-events: none;
  transform: translateX(-50%);
  transition: opacity 0.4s;
}
.immersive .immersive-hint.on {
  opacity: 1;
}
.immersive :deep(.note) {
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 0.3s,
    visibility 0s 0.3s;
}
.immersive .top {
  opacity: 0;
  transform: translateY(-100%);
}
.immersive.show-top .top,
.immersive .top:focus-within {
  opacity: 1;
  transform: none;
}
.immersive .dock:not(.keep),
.immersive .open,
.immersive .sky-bar {
  opacity: 0;
  visibility: hidden;
}
.immersive .view-tools {
  opacity: 0;
  visibility: hidden;
  transform: translateX(1rem);
  transition:
    opacity 0.3s,
    transform 0.3s,
    visibility 0s 0.3s;
}
.immersive.show-tools .view-tools,
.immersive .view-tools:focus-within {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition:
    opacity 0.3s,
    transform 0.3s;
}
.immersive .bottom {
  opacity: 0;
  transform: translateY(calc(100% + 1.5rem));
}
.immersive.show-bar .bottom,
.immersive .bottom:focus-within {
  opacity: 1;
  transform: none;
}
.immersive .space-time {
  opacity: 0;
  transform: translate(-50%, calc(100% + 1.5rem));
}
.immersive.show-bar .space-time,
.immersive .space-time:focus-within {
  opacity: 1;
  transform: translateX(-50%);
}
.space-time {
  transition:
    opacity 0.3s,
    transform 0.3s;
  position: absolute;
  left: 50%;
  bottom: 1rem;
  z-index: 6;
  display: flex;
  flex-wrap: wrap;
  white-space: nowrap;
  align-items: center;
  justify-content: center;
  gap: 0.5rem 0.75rem;
  width: max-content;
  max-width: calc(100% - 2rem);
  padding: 0.4rem 0.6rem;
  border-radius: 1rem;
  transform: translateX(-50%);
}
.space-time button {
  padding: 0.35rem 0.7rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}
.space-time button:hover {
  color: var(--text);
}
.space-time .play {
  display: grid;
  place-items: center;
  width: 2.4rem;
  height: 2.4rem;
  padding: 0;
  border-radius: 50%;
  background: var(--text);
  color: #111;
}
.space-time .play:hover {
  color: #111;
}
.space-time .date {
  min-width: 9.5em;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.transport {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
.space-time .dir {
  display: grid;
  place-items: center;
  width: 2.1rem;
  height: 2.1rem;
  padding: 0;
  border-radius: 50%;
}
.space-time .dir .mi {
  font-size: 1.25rem;
}
.space-time .dir[aria-pressed='true'] {
  background: rgba(255, 255, 255, 0.14);
  color: var(--text);
}
.date-pick input {
  height: 2.1rem;
  padding: 0 0.6rem;
  border: 1px solid var(--line-strong);
  border-radius: 0.55rem;
  background: rgba(255, 255, 255, 0.04);
  color: var(--text);
  font: inherit;
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
  color-scheme: dark;
}
.lani-time {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.8125rem;
}
.lani-time label {
  color: var(--muted);
}
.lani-time input {
  width: 10rem;
  accent-color: #ffd9a8;
}
.lani-time output {
  min-width: 5.5em;
  font-variant-numeric: tabular-nums;
}
.space-time .view {
  display: flex;
  align-items: center;
  gap: 0.1rem;
  padding-left: 0.6rem;
  border-left: 1px solid rgba(255, 255, 255, 0.12);
}
.space-time.only .view {
  padding-left: 0;
  border-left: 0;
}
.space-time .view button {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
}
.space-time .view .mi {
  font-size: 1.2rem;
}
.speeds {
  display: flex;
  gap: 0.15rem;
}
.speeds button[aria-pressed='true'] {
  background: var(--text);
  color: #111;
}
.space-time .today {
  padding: 0.35rem 0.8rem;
  border: 1px solid var(--line-strong);
  border-radius: 0.6rem;
  color: var(--text);
}
.space-time .today .mi,
.space-time .rate-cycle,
.space-time .range-cycle {
  display: none;
}
.space-time .today:hover {
  background: rgb(255 255 255 / 0.08);
}
.year-pick {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.year-pick input {
  width: 8rem;
  accent-color: var(--text);
}
.space-time .date.short {
  min-width: 5.5em;
}
.space-time .year-pick .date {
  flex: none;
  width: 6.5em;
  min-width: 6.5em;
  text-align: right;
}
.galaxy-pick {
  display: grid;
  grid-template-columns: auto auto;
  row-gap: 0.15rem;
}
.galaxy-pick .era {
  grid-column: 1 / -1;
  color: var(--muted);
  font-size: 0.75rem;
}
.speeds .per {
  align-self: center;
  padding: 0 0.3rem 0 0.4rem;
  color: var(--muted);
  font-size: 0.75rem;
}
.range {
  padding: 0.15rem;
  border: 1px solid var(--line-strong);
  border-radius: 0.6rem;
}
.sky-bar {
  position: absolute;
  top: 1rem;
  left: 50%;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.4rem 0.4rem 1rem;
  border-radius: 1.5rem;
  transform: translateX(-50%);
  white-space: nowrap;
}
.sky-bar p {
  display: flex;
  flex-direction: column;
  margin: 0 0.5rem 0 0;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
}
.sky-bar strong {
  color: var(--text);
  font-size: 0.875rem;
  font-weight: 500;
}
.sky-bar span {
  color: var(--muted);
  font-size: 0.75rem;
}
.sky-bar button {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.4rem 0.75rem;
  border: 0;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}
.sky-bar button:hover,
.sky-bar button[aria-pressed='true'] {
  background: rgba(255, 255, 255, 0.18);
}
.sky-bar .btn-text {
  font-weight: inherit;
}
.sky-bar .mi {
  color: var(--text);
  font-size: 1.1rem;
}
.view-tools {
  position: absolute;
  right: 1rem;
  bottom: 6.5rem;
  z-index: 4;
  display: flex;
  flex-direction: column;
  padding: 0.25rem;
  border-radius: 0.75rem;
}
.dock.right ~ .view-tools {
  right: 23rem;
}
.view-tools button {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--muted);
  cursor: pointer;
}
.view-tools button:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
}
.view-tools .mi {
  font-size: 1.25rem;
}
.bottom {
  transition:
    opacity 0.3s,
    transform 0.3s;
  position: absolute;
  left: 1rem;
  right: 1rem;
  bottom: 1rem;
  z-index: 6;
  display: grid;
  grid-template-columns: 1fr minmax(0, 52rem) 1fr;
  align-items: end;
  gap: 1rem;
  pointer-events: none;
}
.bottom > * {
  pointer-events: auto;
}
.time-wrap {
  grid-column: 2;
  border-radius: 1.75rem;
}
.legend {
  grid-column: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.9rem;
  max-width: 16rem;
  margin: 0 0 0.4rem;
  padding: 0;
  list-style: none;
  color: var(--muted);
  font-size: 0.75rem;
}
.legend li {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}
.legend i {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
}
.credit a {
  color: inherit;
}
.credit a:hover {
  color: var(--text);
}
.credit .stats {
  display: block;
  margin-top: 0.2rem;
}
.credit .stats span {
  white-space: nowrap;
}
.credit {
  grid-column: 3;
  justify-self: end;
  margin: 0 0 0.4rem;
  color: var(--faint);
  font-size: 0.6875rem;
  text-align: right;
}
.help {
  width: min(24rem, calc(100vw - 2rem));
  padding: 1.25rem 1.25rem 1rem;
  color: var(--text);
}
.help::backdrop {
  background: rgba(0, 0, 0, 0.5);
}
.help h2 {
  margin: 0 0 0.75rem;
  font-size: 1rem;
  font-weight: 500;
}
.help dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.5rem 1rem;
  margin: 0;
  font-size: 0.875rem;
}
.help dt {
  white-space: nowrap;
}
.help dd {
  margin: 0;
  color: var(--muted);
}
.help kbd {
  display: inline-block;
  min-width: 1.5em;
  padding: 0.1rem 0.4rem;
  border: 1px solid var(--line-strong);
  border-radius: 0.3rem;
  font-family: inherit;
  font-size: 0.8125rem;
  text-align: center;
}
.help-close {
  display: block;
  margin: 1rem 0 0 auto;
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--line-strong);
  border-radius: 0.5rem;
  background: none;
  color: var(--text);
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}
.tip {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  padding: 0.4rem 0.6rem;
  border-radius: 0.5rem;
  background: rgba(24, 25, 28, 0.96);
  pointer-events: none;
  white-space: nowrap;
}
.tip strong {
  color: var(--text);
  font-size: 0.8125rem;
  font-weight: 500;
}
.tip span {
  color: var(--muted);
  font-size: 0.75rem;
}
.fade-leave-active {
  transition: opacity 0.8s;
}
.fade-leave-to {
  opacity: 0;
}
.slide-l-enter-active,
.slide-l-leave-active,
.slide-r-enter-active,
.slide-r-leave-active {
  transition:
    opacity 0.2s,
    transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.slide-l-enter-from,
.slide-l-leave-to {
  opacity: 0;
  transform: translateX(-0.75rem);
}
.slide-r-enter-from,
.slide-r-leave-to {
  opacity: 0;
  transform: translateX(0.75rem);
}
@media (prefers-reduced-motion: reduce) {
  .slide-l-enter-active,
  .slide-l-leave-active,
  .slide-r-enter-active,
  .slide-r-leave-active,
  .fade-leave-active {
    transition: none;
  }
}
@media (max-width: 90em) {
  .bottom {
    grid-template-columns: auto minmax(0, 1fr);
  }
  .credit {
    display: none;
  }
}
@media (max-width: 64em) {
  .legend {
    display: none;
  }
  .bottom {
    grid-template-columns: 1fr;
  }
  .time-wrap {
    grid-column: 1;
  }
}
@media (max-width: 48em) {
  .space-time {
    flex-wrap: wrap;
    width: calc(100% - 1rem);
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: 0.5rem;
    padding: 0.4rem 0.6rem 0.4rem 0.4rem;
  }
  .space-time .rates,
  .space-time .frames,
  .space-time .today-text,
  .space-time .today.idle {
    display: none;
  }
  .space-time .rate-cycle,
  .space-time .range-cycle {
    display: block;
    padding: 0.4rem 0.6rem;
    border: 1px solid var(--line-strong);
    border-radius: 0.6rem;
    color: var(--text);
    font-size: 0.8125rem;
  }
  .space-time .rate-cycle {
    margin-left: auto;
  }
  .view-tools .wide-only {
    display: none;
  }
  .space-time .today {
    display: grid;
    place-items: center;
    width: 2.1rem;
    height: 2.1rem;
    padding: 0;
    border-radius: 50%;
  }
  .space-time .today .mi {
    display: block;
    font-size: 1.25rem;
  }
  .space-time > .date,
  .space-time > .date.short {
    min-width: 0;
  }
  .space-time .year-pick,
  .space-time .date-pick,
  .space-time .lani-time {
    order: -1;
    flex: 1 1 100%;
  }
  .space-time .year-pick input,
  .space-time .lani-time input {
    flex: 1;
    width: auto;
    min-width: 0;
  }
  .space-time .date-pick input {
    width: 100%;
  }
  .galaxy-pick {
    grid-template-columns: 1fr auto;
  }
  .galaxy-pick .era {
    display: none;
  }
  .space-time .transport {
    gap: 0.5rem;
  }
  .space-time .rate-cycle ~ .today,
  .space-time .rate-cycle ~ .range-cycle {
    margin-left: 0.3rem;
  }
  .space-time > .date {
    order: 0;
    flex: 0 1 auto;
    padding: 0;
    font-size: 0.875rem;
    white-space: nowrap;
  }
  .space-time > .date ~ .rate-cycle {
    padding: 0.4rem 0.45rem;
  }
  .space-time:has(> .date) {
    gap: 0.4rem;
  }
  .space-time:has(> .date) .transport {
    gap: 0.25rem;
  }
  .space-time .play {
    width: 2.2rem;
    height: 2.2rem;
  }
  .space-time .dir {
    width: 2rem;
    height: 2rem;
  }
  .space-time .view {
    display: none;
  }
  .space-time.only {
    display: none;
  }
  .top {
    gap: 0.6rem;
    padding: 0 0.6rem;
  }
  .brand-name-logo :deep(.word) {
    display: none;
  }
  .page-title {
    gap: 0.6rem;
    padding-left: 0.6rem;
  }
  .link {
    display: none;
  }
  .open {
    top: auto;
    left: 0.5rem;
    bottom: calc(var(--earth-bar, 10rem) + 0.5rem);
  }
  .dock.right ~ .open,
  .dock ~ .view-tools {
    visibility: hidden;
    opacity: 0;
    transition:
      opacity 0.25s,
      transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1),
      visibility 0s 0.3s;
  }
  .dock.right ~ .open {
    transform: translateY(0.5rem);
  }
  .dock ~ .view-tools {
    transform: translateX(1rem);
  }
  .dock.left,
  .dock.right,
  .dock.right.sky-chart {
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 8;
    width: auto;
    height: 55%;
    max-height: 92%;
    border-width: 1px 0 0;
    border-radius: 1.25rem 1.25rem 0 0;
    transition:
      height 0.3s cubic-bezier(0.2, 0.8, 0.2, 1),
      transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
      opacity 0.3s;
  }
  .dock.dragging {
    transition: none;
  }
  .dock.right.peek {
    height: 5.75rem;
  }
  .dock::before {
    content: '';
    flex: none;
    width: 2.5rem;
    height: 0.3rem;
    margin: 0.55rem auto 0.15rem;
    border-radius: 0.2rem;
    background: rgba(255, 255, 255, 0.3);
    touch-action: none;
  }
  .stage > .dock :deep(header) {
    touch-action: none;
  }
  .stage:has(> .dock) > .space :deep(.note) {
    display: none;
  }
  :global(html),
  :global(body) {
    overscroll-behavior-y: none;
  }
  .stage:has(> .dock) .bottom,
  .stage:has(> .dock) .space-time {
    opacity: 0;
    transform: translateY(calc(100% + 1rem));
    pointer-events: none;
  }
  .stage:has(> .dock) .space-time {
    transform: translate(-50%, calc(100% + 1rem));
  }
  .slide-l-enter-from,
  .slide-l-leave-to,
  .slide-r-enter-from,
  .slide-r-leave-to {
    opacity: 1;
    transform: translateY(100%);
  }
  .slide-l-enter-active,
  .slide-l-leave-active,
  .slide-r-enter-active,
  .slide-r-leave-active {
    transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .app.scale-open .dock.left,
  .app.scale-open .dock.right {
    transform: translateY(calc(100% + 1rem));
  }
  .view-tools,
  .dock.right ~ .view-tools {
    top: auto;
    left: auto;
    right: 0.5rem;
    bottom: calc(var(--earth-bar, 10rem) + 0.5rem);
  }
  .sky-bar .btn-text,
  .sky-bar .back {
    display: none;
  }
  .sky-bar button {
    padding: 0.4rem;
  }
  .sky-bar {
    top: 3.4rem;
    left: 0.5rem;
    right: auto;
    padding: 0.3rem 0.3rem 0.3rem 0.8rem;
    border-radius: 1.5rem;
    transform: none;
  }
  .sky-bar p {
    margin: 0;
  }
  .bottom {
    left: 0.5rem;
    right: 0.5rem;
    bottom: 0.5rem;
  }
  .time-wrap {
    border-radius: 1.25rem;
  }
  .tip {
    display: none;
  }
}
.solar-side {
  position: absolute;
  top: 1rem;
  left: 1rem;
  z-index: 5;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: max-content;
  min-width: 15rem;
  max-width: min(30rem, calc(100% - 2rem));
  max-height: calc(100% - 7.5rem);
  pointer-events: none;
}
.solar-side > * {
  position: static;
  flex-shrink: 0;
  max-width: none;
  max-height: none;
  pointer-events: auto;
}
@media (width > 48em) {
  .solar-side > * {
    width: 100%;
  }
}
.solar-side > .body-menu {
  flex-shrink: 1;
  min-height: 0;
}
.solar-side > .layer-menu {
  flex-shrink: 0;
  max-height: 60%;
}
.solar-side,
:deep(.body-menu) {
  transition:
    transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.3s,
    grid-template-rows 0.32s;
}
:deep(.body-menu) {
  transition:
    transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.3s,
    width 0.32s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.immersive .solar-side,
.immersive :deep(.body-menu) {
  opacity: 0;
  transform: translateX(calc(-100% - 1.5rem));
}
.immersive.show-left .solar-side,
.immersive.show-left :deep(.body-menu),
.immersive .solar-side:has(:focus-visible),
.immersive :deep(.body-menu:has(:focus-visible)),
.immersive .solar-side :deep(.body-menu) {
  opacity: 1;
  transform: none;
}
@keyframes wm-in {
  from {
    opacity: 0;
  }
}
.watermark {
  --brand-blue: #4fb3ff;
  position: absolute;
  top: 1.25rem;
  left: 50%;
  z-index: 25;
  translate: -50% 0;
  display: none;
  color: #fff;
  opacity: 0.9;
  pointer-events: none;
  animation: wm-in 0.6s ease-out;
}
.watermark :deep(.mark svg) {
  width: 3.25rem;
  height: 3.25rem;
}
.watermark :deep(.word svg) {
  height: 1.6rem;
}
.app.playing .watermark {
  display: block;
}
@media (max-width: 48em) {
  .watermark {
    top: 0.75rem;
  }
  .watermark :deep(.mark svg) {
    width: 2.25rem;
    height: 2.25rem;
  }
  .watermark :deep(.word svg) {
    height: 1rem;
  }
}
.app.playing .top,
.app.playing .space-time,
.app.playing .dock,
.app.playing .solar-side,
.app.playing :deep(.body-menu) {
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
}
@media (max-width: 48em) {
  .dock.forming {
    visibility: hidden;
  }
}
@media (max-width: 48em) {
  .solar-side {
    top: 3.5rem;
    left: 0.5rem;
    align-items: flex-start;
    width: auto;
    max-width: calc(100% - 4.4rem);
    max-height: calc(100% - 14rem);
  }
}
</style>
