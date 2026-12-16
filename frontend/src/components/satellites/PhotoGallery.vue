<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { t } from '../../i18n'

export type Photo = { url: string; credit: string; caption?: string; by?: string; link?: string }

const props = defineProps<{ photos: Photo[]; name: string; resetKey: string }>()

const shot = ref(0)
const dir = ref(1)
const photo = computed(() => props.photos[shot.value])
const calm =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const auto = ref(!calm)
const hold = ref(false)
const running = computed(() => auto.value && !hold.value && props.photos.length > 1)
watch(
  () => props.resetKey,
  () => (shot.value = 0),
)
function go(step: number) {
  const n = props.photos.length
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
</script>

<template>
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
          :alt="photo.caption ? t(photo.caption) : t('{name}的照片', { name: t(name) })"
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
          :key="`${resetKey}-${shot}`"
          class="fill"
          @animationend="go(1)"
        ></span>
      </button>
    </div>
    <figcaption>
      <span v-if="photo.caption" class="cap">{{ t(photo.caption) }}</span>
      <span class="by"
        >{{ t('{by}：', { by: t(photo.by ?? '照片') })
        }}<a v-if="photo.link" :href="photo.link" target="_blank" rel="noopener">{{
          t(photo.credit)
        }}</a
        ><template v-else>{{ t(photo.credit) }}</template></span
      >
    </figcaption>
  </figure>
</template>

<style scoped>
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
</style>
