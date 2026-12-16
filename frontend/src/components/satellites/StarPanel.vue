<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { closest, starAt } from '../../lib/spaceData'
import { STAR, STARS, absMag, kindOf, lumLabel, starPhotos, visLum } from '../../lib/nearStars'
import { t } from '../../i18n'
import TrappistOrbits from './TrappistOrbits.vue'
import { bigNum, num } from '../../i18n/units'

const props = defineProps<{ id: string; years?: number }>()
const emit = defineEmits<{ close: []; pick: [id: string] }>()

const star = computed(() => STAR.get(props.id)!)
const photos = computed(() => starPhotos(props.id))
const shot = ref(0)
const dir = ref(1)
const photo = computed(() => photos.value[shot.value])
const calm =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const auto = ref(!calm)
const hold = ref(false)
const running = computed(() => auto.value && !hold.value && photos.value.length > 1)
watch(
  () => props.id,
  () => (shot.value = 0),
)
function go(step: number) {
  const n = photos.value.length
  if (n < 2) return
  dir.value = step
  shot.value = (shot.value + step + n) % n
}
function jump(i: number) {
  dir.value = i > shot.value ? 1 : -1
  shot.value = i
}
let startX: number | null = null
function down(e: PointerEvent) {
  startX = e.clientX
}
function up(e: PointerEvent) {
  if (startX === null) return
  const dx = e.clientX - startX
  startX = null
  if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
}
// 一萬年以下取到百年，以上取到千年
function yearsNum(y: number) {
  const a = Math.abs(y)
  return bigNum(a < 1e4 ? Math.round(a / 100) * 100 : Math.round(a / 1000) * 1000)
}
function nearest(s: Parameters<typeof closest>[0]) {
  const c = closest(s)
  if (c.years < 500) return t('就是現在，之後會越來越遠')
  return t('大約 {n} 年後，{d} 光年', { n: yearsNum(c.years), d: num(c.dist, 1) })
}
const facts = computed(() => {
  const s = star.value
  const mag = s.mag ?? 0
  const out: [string, string][] = [[t('今天離太陽'), t('{n} 光年', { n: s.dist })]]
  const y = props.years ?? 0
  if (Math.abs(y) >= 500) {
    const label =
      y > 0 ? t('{n} 年後離太陽', { n: yearsNum(y) }) : t('{n} 年前離太陽', { n: yearsNum(y) })
    out.push([label, t('{n} 光年', { n: num(starAt(s, y).dist, 1) })])
  }
  out.push(
    [t('離太陽最近'), nearest(s)],
    [t('質量'), s.mass ? t('太陽的 {n} 倍', { n: s.mass }) : t('還沒有量到')],
  )
  if (s.rad) out.push([t('半徑'), t('太陽的 {n} 倍', { n: s.rad })])
  out.push([t('肉眼'), mag < 6 ? t('看得到') : t('看不到')])
  out.push([
    t('已確認的行星'),
    s.planets
      ? s.planetNote
        ? t('{n} 顆，{note}', { n: s.planets, note: t(s.planetNote) })
        : t('{n} 顆', { n: s.planets })
      : t('沒有'),
  ])
  if (s.comp?.length) out.push([t('伴星'), t('{n} 顆', { n: s.comp.length })])
  out.push(
    [t('可見光亮度'), lumLabel(visLum(mag, s.dist))],
    [t('視星等'), num(mag, 2)],
    [t('光譜型'), s.spec ?? ''],
    [t('光到地球要'), t('{n} 年', { n: s.dist })],
  )
  return out
})
const absNote = computed(() => {
  const m = absMag(star.value.mag ?? 0, star.value.dist)
  return t('放在 32.6 光年外看，星等會是 {m}。太陽是 4.8。', { m: num(m, 1) })
})
const sub = computed(() => {
  const k = t(kindOf(star.value.spec ?? ''))
  return !star.value.en || t(star.value.name) === star.value.en ? k : `${star.value.en} · ${k}`
})
const index = computed(() => STARS.findIndex((s) => s.id === props.id))
const prev = computed(() => STARS[(index.value - 1 + STARS.length) % STARS.length]!)
const next = computed(() => STARS[(index.value + 1) % STARS.length]!)
</script>

<template>
  <section class="detail" aria-labelledby="star-title">
    <header>
      <div class="titles">
        <h2 id="star-title">{{ t(star.name) }}</h2>
        <p>{{ sub }}</p>
      </div>
      <button type="button" class="icon" :aria-label="t('關閉')" @click="emit('close')">
        <span class="mi" aria-hidden="true">close</span>
      </button>
    </header>

    <div class="scroll">
      <figure
        v-if="photo"
        class="gallery"
        :aria-label="t('照片')"
        @mouseenter="hold = true"
        @mouseleave="hold = false"
        @focusin="hold = true"
        @focusout="hold = false"
        @keydown.left.prevent="go(-1)"
        @keydown.right.prevent="go(1)"
      >
        <div class="frame" @pointerdown="down" @pointerup="up" @pointercancel="startX = null">
          <Transition :name="dir > 0 ? 'next' : 'prev'">
            <img
              :key="photo.url"
              :src="photo.url"
              :alt="photo.caption ? t(photo.caption) : t('{name}的照片', { name: t(star.name) })"
              draggable="false"
            />
          </Transition>
          <template v-if="photos.length > 1">
            <button type="button" class="arrow left" :aria-label="t('上一張')" @click="go(-1)">
              <span class="mi" aria-hidden="true">chevron_left</span>
            </button>
            <button type="button" class="arrow right" :aria-label="t('下一張')" @click="go(1)">
              <span class="mi" aria-hidden="true">chevron_right</span>
            </button>
            <button
              type="button"
              class="pause"
              :aria-label="auto ? t('暫停輪播') : t('開始輪播')"
              @click="auto = !auto"
            >
              <span class="mi" aria-hidden="true">{{ auto ? 'pause' : 'play_arrow' }}</span>
            </button>
            <span class="count" aria-live="off">{{ shot + 1 }} / {{ photos.length }}</span>
          </template>
        </div>
        <div v-if="photos.length > 1" class="dots" :class="{ running }">
          <button
            v-for="(p, i) in photos"
            :key="p.url"
            type="button"
            :aria-label="t('第 {n} 張', { n: i + 1 })"
            :aria-current="i === shot ? 'true' : undefined"
            @click="jump(i)"
          >
            <span
              v-if="i === shot && auto"
              :key="`${star.id}-${shot}`"
              class="fill"
              @animationend="go(1)"
            ></span>
          </button>
        </div>
        <figcaption>
          <span v-if="photo.caption" class="cap">{{ t(photo.caption) }}</span>
          <span class="by"
            >{{ t('照片：')
            }}<a v-if="photo.link" :href="photo.link" target="_blank" rel="noopener">{{
              t(photo.credit)
            }}</a
            ><template v-else>{{ t(photo.credit) }}</template></span
          >
        </figcaption>
      </figure>

      <dl class="facts">
        <div v-for="[k, v] in facts" :key="k">
          <dt>{{ k }}</dt>
          <dd>{{ v }}</dd>
        </div>
      </dl>
      <p v-for="(p, i) in star.text" :key="i" class="text">{{ t(p) }}</p>
      <TrappistOrbits v-if="star.id === 'trappist1'" />
      <template v-if="star.comp?.length">
        <h3 class="sub">{{ t('伴星') }}</h3>
        <ul class="comps">
          <li v-for="c in star.comp" :key="c.name">
            <span>{{ t(c.name) }}</span><span class="kind"
              >{{ t(c.spec) }}{{ c.mass ? ` · ${t(c.mass)}` : '' }}</span
            >
          </li>
        </ul>
      </template>
      <p class="note">{{ absNote }}</p>
      <p class="credit">{{ t('行星數量：NASA 系外行星資料庫') }}</p>
    </div>
    <nav class="steps" :aria-label="t('其他恆星')">
      <button type="button" @click="emit('pick', prev.id)">
        <span class="mi" aria-hidden="true">chevron_left</span>{{ t(prev.name) }}
      </button>
      <button type="button" @click="emit('pick', next.id)">
        {{ t(next.name) }}<span class="mi" aria-hidden="true">chevron_right</span>
      </button>
    </nav>
  </section>
</template>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  min-height: 0;
  max-height: 100%;
}
header {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 1rem 0.6rem 0.75rem 1.1rem;
}
.titles {
  flex: 1;
  min-width: 0;
}
h2 {
  margin: 0;
  color: var(--text);
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1.3;
}
.titles p {
  margin: 0.2rem 0 0;
  color: var(--muted);
  font-size: 0.8125rem;
}
.icon {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--muted);
  cursor: pointer;
}
.icon:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
}
.icon .mi {
  font-size: 1.15rem;
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 1.1rem 1rem;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
}
.gallery {
  margin: 0 0 0.9rem;
}
.frame {
  position: relative;
  height: 12rem;
  border-radius: 0.6rem;
  background: #000;
  overflow: hidden;
  touch-action: pan-y;
  user-select: none;
}
.frame img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.next-enter-active,
.next-leave-active,
.prev-enter-active,
.prev-leave-active {
  transition:
    transform 0.38s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.38s ease;
}
.next-enter-from,
.prev-leave-to {
  transform: translateX(18%);
  opacity: 0;
}
.next-leave-to,
.prev-enter-from {
  transform: translateX(-18%);
  opacity: 0;
}
.arrow {
  position: absolute;
  top: 50%;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  margin-top: -1rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  cursor: pointer;
  opacity: 0;
  transition:
    opacity 0.2s,
    background 0.2s;
  backdrop-filter: blur(6px);
}
.arrow .mi {
  font-size: 1.3rem;
}
.arrow.left {
  left: 0.45rem;
}
.arrow.right {
  right: 0.45rem;
}
.frame:hover .arrow,
.arrow:focus-visible {
  opacity: 1;
}
.arrow:hover {
  background: rgba(0, 0, 0, 0.75);
}
@media (hover: none) {
  .arrow {
    opacity: 1;
  }
}
.count {
  position: absolute;
  right: 0.5rem;
  bottom: 0.45rem;
  padding: 0.1rem 0.45rem;
  border-radius: 1rem;
  background: rgba(0, 0, 0, 0.55);
  color: rgba(255, 255, 255, 0.85);
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
}
.dots {
  display: flex;
  justify-content: center;
  gap: 0.35rem;
  margin-top: 0.5rem;
}
.dots button {
  position: relative;
  overflow: hidden;
  width: 0.4rem;
  height: 0.4rem;
  padding: 0;
  border: 0;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.25);
  cursor: pointer;
  transition:
    width 0.25s ease,
    background 0.25s ease;
}
.dots button[aria-current='true'] {
  width: 1.6rem;
  background: rgba(255, 255, 255, 0.85);
}
.dots button:has(.fill) {
  background: rgba(255, 255, 255, 0.3);
}
.fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: rgba(255, 255, 255, 0.9);
  transform-origin: left;
  animation: fill 7s linear forwards;
  animation-play-state: paused;
}
.running .fill {
  animation-play-state: running;
}
@keyframes fill {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}
.pause {
  position: absolute;
  left: 0.45rem;
  bottom: 0.45rem;
  display: grid;
  place-items: center;
  width: 1.6rem;
  height: 1.6rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  color: rgba(255, 255, 255, 0.9);
  cursor: pointer;
}
.pause:hover {
  background: rgba(0, 0, 0, 0.8);
}
.pause .mi {
  font-size: 1rem;
}
figcaption {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  margin-top: 0.5rem;
}
.cap {
  color: var(--text);
  font-size: 0.8125rem;
  line-height: 1.55;
}
.by {
  color: var(--muted);
  font-size: 0.6875rem;
}
.by a {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.by a:hover {
  color: var(--text);
}
@media (prefers-reduced-motion: reduce) {
  .next-enter-active,
  .next-leave-active,
  .prev-enter-active,
  .prev-leave-active {
    transition: none;
  }
}
.facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.4rem;
  margin: 0 0 0.9rem;
}
.facts div {
  padding: 0.45rem 0.6rem;
  border-radius: 0.5rem;
  background: rgba(255, 255, 255, 0.05);
}
.facts dt {
  color: var(--muted);
  font-size: 0.75rem;
}
.facts dd {
  margin: 0.1rem 0 0;
  color: var(--text);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
}
.text {
  margin: 0 0 0.6rem;
  color: var(--text);
  font-size: 0.9375rem;
  line-height: 1.7;
}
.note {
  margin: 0 0 0.6rem;
  color: var(--muted);
  font-size: 0.8125rem;
}
.credit {
  margin: 0.2rem 0 0;
  color: var(--muted);
  font-size: 0.75rem;
}
.steps {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.6rem 0.75rem;
  border-top: 1px solid var(--line);
}
.steps button {
  display: inline-flex;
  align-items: center;
  gap: 0.15rem;
  height: 2.1rem;
  padding: 0 0.6rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}
.steps button:hover {
  background: rgba(255, 255, 255, 0.08);
}
.steps .mi {
  font-size: 1.1rem;
}
.sub {
  margin: 0.9rem 0 0.4rem;
  color: var(--muted);
  font-size: 0.8125rem;
  font-weight: 500;
}
.comps {
  margin: 0;
  padding: 0;
  list-style: none;
}
.comps li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.35rem 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  color: var(--text);
  font-size: 0.875rem;
}
.comps .kind {
  color: var(--muted);
}
@media (max-width: 48em) {
  .steps {
    display: none;
  }
}
</style>
