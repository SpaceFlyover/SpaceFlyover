<!--
SpaceFlyover
Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
SPDX-License-Identifier: AGPL-3.0-only
-->

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import earthPhoto from '../../assets/solar/photo-earth.webp'
import { t } from '../../i18n'

const R = 6371
const IMG = R * (560 / 249)

const props = defineProps<{
  perigee: number
  apogee: number
  period: number
  inc: number
  alt: number | null
  lat: number | null
  now: number
}>()

const rising = ref(true)
const northward = ref(true)
watch(
  () => props.alt,
  (v, old) => {
    if (v !== null && old !== null && old !== undefined && v !== old) rising.value = v > old
  },
)
watch(
  () => props.lat,
  (v, old) => {
    if (v !== null && old !== null && old !== undefined && v !== old) northward.value = v > old
  },
)

const deg = Math.PI / 180

const orbit = computed(() => {
  const rp = R + Math.max(0, props.perigee)
  const ra = R + Math.max(props.perigee, props.apogee)
  const a = (rp + ra) / 2
  const e = (ra - rp) / (ra + rp)
  return { a, e, b: a * Math.sqrt(1 - e * e), c: a * e }
})

const place = computed(() => {
  const { a, e } = orbit.value
  const sinI = Math.sin(props.inc * deg)
  let u: number
  if (props.lat === null || sinI < 0.05) {
    u = (((props.now / 60000) % props.period) / props.period) * 2 * Math.PI
  } else {
    const s = Math.asin(Math.max(-1, Math.min(1, Math.sin(props.lat * deg) / sinI)))
    u = northward.value ? s : Math.PI - s
  }
  let nu = 0
  if (e >= 0.01 && props.alt !== null) {
    const k = Math.max(-1, Math.min(1, ((a * (1 - e * e)) / (R + props.alt) - 1) / e))
    nu = Math.acos(k)
    if (!rising.value) nu = 2 * Math.PI - nu
  }
  const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu))
  return { w: u - nu, x: r * Math.cos(u), y: -r * Math.sin(u) }
})

const box = computed(() => {
  const { a, b, c } = orbit.value
  const w = place.value.w
  const cx = -c * Math.cos(w)
  const cy = c * Math.sin(w)
  const hx = Math.hypot(a * Math.cos(w), b * Math.sin(w))
  const hy = Math.hypot(a * Math.sin(w), b * Math.cos(w))
  const x0 = Math.min(-R, cx - hx)
  const x1 = Math.max(R, cx + hx)
  const y0 = Math.min(-R, cy - hy)
  const y1 = Math.max(R, cy + hy)
  const pad = Math.max(x1 - x0, y1 - y0) * 0.06
  return {
    view: `${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`,
    dot: Math.max(x1 - x0, y1 - y0) * 0.022,
  }
})
</script>

<template>
  <figure class="orbit-scale">
    <svg :viewBox="box.view" role="img" :aria-label="t('軌道和地球的實際比例，北方朝上')">
      <ellipse
        :cx="-orbit.c"
        cy="0"
        :rx="orbit.a"
        :ry="orbit.b"
        :transform="`rotate(${(-place.w / deg).toFixed(2)})`"
        class="path"
        vector-effect="non-scaling-stroke"
      />
      <clipPath id="orbit-earth">
        <circle cx="0" cy="0" :r="R" />
      </clipPath>
      <circle cx="0" cy="0" :r="R" class="earth" />
      <image
        :href="earthPhoto"
        :x="-IMG / 2"
        :y="-IMG / 2"
        :width="IMG"
        :height="IMG"
        clip-path="url(#orbit-earth)"
      />
      <circle :cx="place.x" :cy="place.y" :r="box.dot" class="sat" />
    </svg>
    <figcaption>{{ t('軌道和地球照實際比例畫，北方朝上') }}</figcaption>
  </figure>
</template>

<style scoped>
.orbit-scale {
  margin: 0;
  padding: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 0.75rem;
  background: rgba(255, 255, 255, 0.03);
  text-align: center;
}
svg {
  display: block;
  width: 100%;
  height: 8.5rem;
}
.path {
  fill: none;
  stroke: rgba(255, 255, 255, 0.45);
  stroke-width: 1.2;
}
.earth {
  fill: #2f6fb8;
}
.sat {
  fill: #5ad7ff;
}
figcaption {
  margin-top: 0.4rem;
  color: var(--faint);
  font-size: 0.75rem;
}
</style>
