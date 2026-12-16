<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { vSeg } from '../../lib/segThumb'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { FORM_STEPS, GALAXY_OBJECT } from '../../lib/galaxyObjects'
import type { Scale } from '../../lib/spaceData'
import type { Label, SkyLayers, SpaceScene } from '../../lib/spaceScene'
import type { Base } from '../../lib/scaleFlight'
import type { LaniLayers } from '../../lib/laniScene'
import type { CatalogLayers } from '../../lib/galaxyCatalogs'
import { t } from '../../i18n'

const props = defineProps<{
  scale: Exclude<Scale, 'earth'>
  clock: () => number
  start?: () => number
  selected?: string | null
  skyLayers?: SkyLayers
  laniLayers?: LaniLayers
  galaxyLayers?: CatalogLayers
  laniYears?: number
  compact?: boolean
  trueSize?: boolean
  sheetPeek?: boolean
  years?: number
  laps?: string
}>()
const emit = defineEmits<{ pick: [id: string]; forming: [on: boolean] }>()

const el = ref<HTMLElement | null>(null)
const labels = shallowRef<Label[]>([])
const spots = ref<{ x: number; y: number; on: boolean }[]>([])
let scene: SpaceScene | null = null
let markReady: () => void = () => {}
const ready = new Promise<void>((r) => (markReady = r))

const formSec = ref<number | null>(null)
const closeTrue = ref<boolean | null>(null)
const formPaused = ref(false)
watch(formPaused, (on) => scene?.pauseForm(on))
const closeId = ref<string | null>(null)
const STAR_CLOSE = new Set([
  'st218',
  'vycma',
  'betelgeuse',
  'antares',
  'rigel',
  'deneb',
  'etacar',
  'pistol',
  'polaris',
  'canopus',
])
const realSize = ref(false)
watch(realSize, (on) => scene?.setRealSize(on))
const formLen = ref(1)
const narrow = window.matchMedia('(max-width: 48em)')
const sheetOpen = computed(() => !!props.selected && !props.sheetPeek && formSec.value === null)
watch(sheetOpen, (on) => scene?.setSheet(on && narrow.matches))
const merging = computed(
  () => props.scale === 'group' && (props.selected === 'm31' || props.selected === 'mw'),
)
const formSteps = computed(() =>
  merging.value
    ? FORM_STEPS.merge
    : props.scale === 'galaxy' && props.selected
      ? FORM_STEPS[props.selected]
      : undefined,
)
const formLabel = computed(() =>
  merging.value
    ? t('播放銀河系和仙女座相撞')
    : props.selected === 'betelgeuse'
      ? t('播放參宿四爆炸')
      : t('播放{name}的形成過程', {
          name: t((props.selected && GALAXY_OBJECT.get(props.selected)?.name) || ''),
        }),
)
const formText = computed(() => {
  const s = formSteps.value
  if (!s || formSec.value === null) return ''
  return t([...s].reverse().find((x) => x.at <= formSec.value!)?.text ?? '')
})

const formEnded = computed(() => formSec.value !== null && formSec.value >= formLen.value)
function seekForm(e: Event) {
  const v = Number((e.target as HTMLInputElement).value)
  formSec.value = v
  scene?.seekForm(v)
}

function playForm() {
  if (!props.selected) return
  formPaused.value = false
  scene?.playForm(props.selected)
}

const NOTES: Record<Exclude<Scale, 'earth'>, string> = {
  sky: '古代各地用來分區天空的方式。淡藍線是黃道，太陽、月亮和行星都沿著它走。',
  solar: '點天體可以看介紹。',
  stars: '以太陽為中心，距離是光年。點恆星可以看介紹。恆星大小和伴星距離都放大了。',
  galaxy: '旋臂位置照實際量測畫出。太陽大約 2.3 億年繞銀河中心一圈。',
  group: '以銀河系為中心。仙女座星系可能在 45 億年後和銀河系相撞。',
  web: '金色和橘色是星系，藍色是類星體。類星體外面到微波背景之間還沒有觀測資料。資料來源：DESI DR1、Quaia、WMAP。',
  lani: '金色是拉尼亞凱亞裡的星系，流線是它們流動的方向。時間照現在的流速推算。資料來源：2MASS 紅移巡天、Cosmicflows-4。',
}

const SHORT: Record<Exclude<Scale, 'earth'>, string> = {
  sky: '淡藍線是黃道。',
  solar: '點天體可以看介紹。',
  stars: '點恆星可以看介紹。',
  galaxy: '太陽大約 2.3 億年繞銀河中心一圈。',
  group: '仙女座星系可能在 45 億年後和銀河系相撞。',
  web: '資料來源：DESI DR1、Quaia、WMAP。',
  lani: '資料來源：2MASS、Cosmicflows-4。',
}

const short = computed(() =>
  props.scale === 'galaxy' && props.laps && Math.abs(props.years ?? 0) >= 1e6
    ? props.laps
    : t(SHORT[props.scale]),
)

const note = computed(() =>
  props.scale === 'galaxy' && Math.abs(props.years ?? 0) > 1e8
    ? t('旋臂形狀只是示意。太陽的路線照現在的速度推算。')
    : t(NOTES[props.scale]),
)

function noteText(n: Label['note']) {
  return typeof n === 'function' ? n() : t(n ?? '')
}

onMounted(async () => {
  const { SpaceScene } = await import('../../lib/spaceScene')
  if (!el.value) return
  scene = new SpaceScene(el.value)
  scene.clock = props.clock
  scene.start = props.start ?? null
  scene.onPick = (id) => emit('pick', id)
  scene.onForm = (sec, len) => {
    if ((sec === null) !== (formSec.value === null)) emit('forming', sec !== null)
    if (sec === null) formPaused.value = false
    formSec.value = sec
    formLen.value = len || 1
  }
  scene.onClose = (id, canTrue) => {
    closeId.value = id
    closeTrue.value = canTrue ? true : null
  }
  scene.onNotes = () => (labels.value = [...scene!.labels])
  scene.onFrame = (pts) => {
    const placed: { x: number; y: number }[] = []
    const ls = scene!.labels
    const rank = (i: number) =>
      ls[i]?.id && ls[i]!.id === props.selected ? -1000 : (ls[i]?.rank ?? 0)
    const order = pts.map((_, i) => i).sort((a, b) => rank(a) - rank(b))
    for (const i of order) {
      const p = pts[i]!
      if (!p.on) continue
      if (placed.some((q) => Math.abs(q.x - p.x) < 90 && Math.abs(q.y - p.y) < 38)) p.on = false
      else placed.push(p)
    }
    spots.value = pts
  }
  if (props.skyLayers) scene.setSkyLayers(props.skyLayers)
  if (props.laniLayers) scene.setLaniLayers(props.laniLayers)
  if (props.galaxyLayers) scene.setGalaxyLayers(props.galaxyLayers)
  scene.setLaniTime((props.laniYears ?? 0) / 10)
  scene.setCompact(!!props.compact)
  scene.setTrueSize(!!props.trueSize)
  scene.setScale(props.scale)
  scene.setSheet(sheetOpen.value && narrow.matches)
  labels.value = scene.labels
  if (props.selected) scene.select(props.selected)
  markReady()
})

watch(
  () => props.selected,
  (id) => scene?.select(id ?? null),
)

watch(
  () => props.scale,
  (s) => {
    if (!scene) return
    scene.setScale(s)
    labels.value = scene.labels
    if (props.selected) scene.select(props.selected)
  },
)

watch(
  () => props.compact,
  (on) => scene?.setCompact(!!on),
)

watch(
  () => props.trueSize,
  (on) => scene?.setTrueSize(!!on),
)

watch(
  () => props.laniYears,
  (y) => scene?.setLaniTime((y ?? 0) / 10),
)

watch(
  () => props.galaxyLayers,
  (m) => m && scene?.setGalaxyLayers(m),
  { deep: true },
)

watch(
  () => props.laniLayers,
  (m) => m && scene?.setLaniLayers(m),
  { deep: true },
)

watch(
  () => props.skyLayers,
  (m) => m && scene?.setSkyLayers(m),
  { deep: true },
)

onBeforeUnmount(() => scene?.dispose())

defineExpose({
  playLabel: computed(() => (formSteps.value && formSec.value === null ? formLabel.value : null)),
  play: () => playForm(),
  zoom: (f: number) => scene?.zoom(f),
  flyPose: (x: number, theta: number, kick: number, start: boolean | Base) =>
    scene?.flyPose(x, theta, kick, start),
  release: () => scene?.release(),
  frame: (which: 'inner' | 'outer') => scene?.frame(which),
  pose: () => scene?.pose() ?? null,
  setPaused: (b: boolean) => {
    if (scene) scene.paused = b
  },
  whenReady: () => ready,
  focus: (id: string) => scene?.select(id),
  lookSky: (ra: number, dec: number) => scene?.lookSky(ra, dec),
  reset: () => {
    scene?.setScale(props.scale)
    if (scene) labels.value = scene.labels
  },
})
</script>

<template>
  <div class="space" :class="scale">
    <div ref="el" class="stage"></div>
    <div class="labels" aria-hidden="true">
      <span
        v-for="(l, i) in labels"
        v-show="spots[i]?.on"
        :key="l.name"
        :class="[{ big: l.big }, l.kind]"
        :style="{ transform: `translate(${spots[i]?.x ?? 0}px, ${spots[i]?.y ?? 0}px)` }"
      >
        {{ t(l.name) }}<small v-if="l.note">{{ noteText(l.note) }}</small>
      </span>
    </div>
    <p v-if="formSec === null && !closeId" class="note">
      <span class="note-long">{{ note }}</span><span class="note-short">{{ short }}</span>
    </p>
    <p v-if="closeId && STAR_CLOSE.has(closeId)" class="note">
      {{ t('藍色圓圈是把它放在太陽的位置時，行星軌道有多大。') }}
    </p>
    <div v-if="closeTrue" class="size-pick" :class="{ 'on-sheet': sheetOpen }">
      <div v-seg class="seg" role="group" :aria-label="t('黑洞大小')">
        <button type="button" :aria-pressed="!realSize" @click="realSize = false">
          {{ t('放大黑洞') }}
        </button>
        <button type="button" :aria-pressed="realSize" @click="realSize = true">
          {{ t('真實大小') }}
        </button>
      </div>
    </div>
    <button v-if="formSteps && formSec === null" type="button" class="form-play" @click="playForm">
      <span class="mi" aria-hidden="true">play_arrow</span>{{ formLabel }}
    </button>
    <div v-if="formSec !== null" class="form-cap">
      <Transition name="cap" mode="out-in">
        <p :key="formText" aria-live="off">{{ formText }}</p>
      </Transition>
      <label class="form-seek">
        <span class="visually-hidden">{{ t('播放進度') }}</span>
        <input
          type="range"
          min="0"
          :max="formLen"
          step="0.1"
          :value="formSec"
          :style="{ '--p': `${(formSec / formLen) * 100}%` }"
          @input="seekForm"
        />
      </label>
      <div class="form-ctl">
        <button v-if="formEnded" type="button" @click="playForm">{{ t('重新播放') }}</button>
        <button v-else type="button" @click="formPaused = !formPaused">
          {{ formPaused ? t('繼續') : t('暫停') }}
        </button>
        <button type="button" @click="scene?.stopForm()">{{ t('退出') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.note-short {
  display: none;
}
@media (max-width: 48em) {
  .note-long {
    display: none;
  }
  .note-short {
    display: inline;
  }
  .size-pick.on-sheet {
    top: auto;
    bottom: calc(55% + 0.75rem);
  }
  .labels.labels {
    bottom: calc(var(--bar-h, 0px) + 1rem);
  }
}
.space {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: #000;
}
.stage {
  position: absolute;
  inset: 0;
}
.labels {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.labels span {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  padding: 0 0 0 0.6rem;
  margin-top: -0.55rem;
  color: rgba(235, 242, 255, 0.85);
  font-size: 0.75rem;
  line-height: 1.25;
  white-space: nowrap;
  text-shadow: 0 0 4px #000;
}
.labels span.big {
  color: #fff;
  font-size: 0.875rem;
  font-weight: 500;
}
.labels span.cn {
  color: #ffb3a6;
  font-size: 0.875rem;
}
.labels span.in {
  color: #ffdc94;
}
.labels span.ar {
  color: #b5ecc4;
}
.labels span.zodiac {
  color: #cbbfff;
  font-size: 0.875rem;
}
.labels span.names {
  color: rgba(235, 242, 255, 0.75);
  font-size: 0.6875rem;
}
.labels span.signs {
  color: #a9c6f0;
}
.labels span.animals {
  color: #f2c38b;
}
.labels small {
  color: rgba(200, 212, 235, 0.6);
  font-size: 0.6875rem;
}
.form-play {
  position: absolute;
  bottom: calc(var(--bar-h, 3.5rem) + 5rem);
  left: 50%;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.65rem 1.3rem 0.65rem 1rem;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  color: #111;
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transform: translateX(-50%);
  box-shadow: 0 0.5rem 2rem rgba(0, 0, 0, 0.5);
}
.size-pick {
  position: absolute;
  bottom: calc(var(--bar-h, 3.5rem) + 4.5rem);
  left: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  transform: translateX(-50%);
  pointer-events: none;
}
.size-pick .seg {
  display: flex;
  padding: 0.2rem;
  border-radius: 999px;
  background: rgba(20, 22, 28, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.18);
  pointer-events: auto;
}
.size-pick button {
  padding: 0.45rem 1rem;
  border: 0;
  border-radius: 999px;
  background: none;
  color: #e6e8ee;
  font: inherit;
  font-size: 0.875rem;
  white-space: nowrap;
  cursor: pointer;
}
.size-pick button[aria-pressed='true'] {
  background: #fff;
  color: #111;
}
.form-play:hover {
  background: #fff;
}
.form-play .mi {
  font-size: 1.3rem;
}
.form-cap {
  position: absolute;
  right: 1rem;
  bottom: 2.5rem;
  left: 1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
}
.form-cap p {
  max-width: 24em;
}
.form-cap p {
  margin: 0;
  color: #fff;
  font-size: 2rem;
  font-weight: 500;
  line-height: 1.4;
  text-align: center;
  text-shadow:
    0 0 0.75rem #000,
    0 0 0.25rem #000;
}
.form-seek {
  display: block;
  width: min(20rem, 80%);
}
.form-seek input {
  display: block;
  width: 100%;
  height: 1.5rem;
  margin: 0;
  background: transparent;
  cursor: pointer;
  appearance: none;
}
.form-seek input::-webkit-slider-runnable-track {
  height: 0.25rem;
  border-radius: 1rem;
  background:
    linear-gradient(#fff, #fff) 0 / var(--p, 0%) 100% no-repeat,
    rgba(255, 255, 255, 0.2);
}
.form-seek input::-moz-range-track {
  height: 0.25rem;
  border-radius: 1rem;
  background:
    linear-gradient(#fff, #fff) 0 / var(--p, 0%) 100% no-repeat,
    rgba(255, 255, 255, 0.2);
}
.form-seek input::-webkit-slider-thumb {
  width: 0.9rem;
  height: 0.9rem;
  margin-top: -0.325rem;
  border: 0;
  border-radius: 50%;
  background: #fff;
  appearance: none;
}
.form-seek input::-moz-range-thumb {
  width: 0.9rem;
  height: 0.9rem;
  border: 0;
  border-radius: 50%;
  background: #fff;
}
.form-cap button {
  padding: 0.5rem 1.25rem;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(20, 22, 28, 0.6);
  color: var(--muted);
  font: inherit;
  font-size: 1rem;
  cursor: pointer;
}
.form-ctl {
  display: flex;
  gap: 0.5rem;
}
.form-cap button:hover {
  color: var(--text);
}
.cap-enter-active,
.cap-leave-active {
  transition:
    opacity 0.4s,
    transform 0.4s;
}
.cap-enter-from {
  opacity: 0;
  transform: translateY(0.5rem);
}
.cap-leave-to {
  opacity: 0;
  transform: translateY(-0.5rem);
}
.note {
  position: absolute;
  bottom: calc(var(--bar-h, 3.5rem) + 2rem);
  left: 50%;
  max-width: 40em;
  margin: 0;
  padding: 0.5rem 1rem;
  border-radius: 1rem;
  background: rgba(20, 22, 28, 0.7);
  color: var(--muted);
  font-size: 0.8125rem;
  text-align: center;
  transform: translateX(-50%);
}
@media (max-width: 48em) {
  .note {
    bottom: calc(var(--bar-h, 3.5rem) + 1.5rem);
    width: max-content;
    max-width: calc(100% - 2rem);
  }
  .size-pick {
    top: 11rem;
    bottom: auto;
  }
  .form-play {
    display: none;
  }
  .form-cap {
    top: auto;
    bottom: 1.5rem;
  }
  .form-cap p {
    font-size: 1.375rem;
  }
}
</style>
