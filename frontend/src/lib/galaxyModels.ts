// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import { galaxyPhotos } from './galaxyObjects'
import { BODY, texURL } from './spaceBodies'

function glowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,0.7)')
  r.addColorStop(0.25, 'rgba(255,255,255,0.25)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

export interface GalaxyModel {
  group: THREE.Group
  facing?: boolean
  reach?: number
  tick(t: number, camera: THREE.Camera): void
  dispose(): void
  trueSize?(on: boolean): void
}

// sunBall 用太陽表面貼圖畫成小球，加上光暈
export function sunBall(): GalaxyModel {
  const group = new THREE.Group()
  const url = texURL(BODY.get('sun')!)
  const mat = new THREE.MeshBasicMaterial({ color: '#ffe2b0' })
  if (url)
    new THREE.TextureLoader().load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace
      mat.map = t
      mat.needsUpdate = true
    })
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat)
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      color: '#ffc46b',
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  glow.scale.setScalar(4)
  group.add(glow, ball)
  return {
    group,
    tick: (t) => (ball.rotation.y = t * 0.08),
    dispose: () => {
      ball.geometry.dispose()
      mat.map?.dispose()
      mat.dispose()
      glow.material.map?.dispose()
      glow.material.dispose()
    },
  }
}

type CloudKind = 'nebula' | 'remnant' | 'open' | 'globular' | 'dwarf' | 'planetary' | 'dark'

const CLOUDS: Record<string, { kind: CloudKind; colors: string[]; r?: number; bipolar?: boolean }> =
  {
    orion: { kind: 'nebula', colors: ['#ff5f86', '#ff9fb4', '#8fc2ff', '#ffd1dc'], r: 0.012 },
    carina: { kind: 'nebula', colors: ['#ff6a4f', '#ffad7a', '#9fd0ff', '#ffe0b8'], r: 0.23 },
    eagle: { kind: 'nebula', colors: ['#6fd49a', '#ffcf7a', '#6bb6ff', '#e8a060'], r: 0.035 },
    crab: { kind: 'remnant', colors: ['#7fb8ff', '#ff8a5c', '#ffd27a'], r: 0.0055 },
    pleiades: { kind: 'open', colors: ['#bcd6ff', '#9cc2ff', '#e6f0ff'], r: 0.009 },
    omegacen: { kind: 'globular', colors: ['#ffe2b0', '#fff2d8', '#ffc98a'], r: 0.075 },
    m13: { kind: 'globular', colors: ['#ffe8c0', '#fff6e0', '#ffd09a'], r: 0.0725 },
    lagoon: { kind: 'nebula', colors: ['#ff5a7a', '#ff8fa8', '#ffc0cf', '#9fc2ff'], r: 0.04 },
    trifid: { kind: 'nebula', colors: ['#ff5f86', '#ff8a9a', '#6fa8ff', '#9cc6ff'], r: 0.021 },
    omega: { kind: 'nebula', colors: ['#ff6a7a', '#ff9fae', '#ffd0d8', '#a8c8ff'], r: 0.02 },
    rosette: { kind: 'nebula', colors: ['#ff4f6a', '#ff7f94', '#ffb3c1', '#ffd6de'], r: 0.065 },
    northam: { kind: 'nebula', colors: ['#ff4a5e', '#ff7486', '#ffa0ae', '#ffd2da'], r: 0.05 },
    horsehead: { kind: 'nebula', colors: ['#ff4a5a', '#ff7080', '#3a2a2a', '#9fc0ff'], r: 0.004 },
    m78: { kind: 'nebula', colors: ['#7fa8ff', '#a8c4ff', '#d6e2ff', '#ffb0c0'], r: 0.002 },
    flame: { kind: 'nebula', colors: ['#ff9a4a', '#ffc070', '#ff6a3a', '#ffe0a8'], r: 0.002 },
    california: { kind: 'nebula', colors: ['#ff4a5e', '#ff6a7c', '#ff94a2', '#ffc4cc'], r: 0.05 },
    heart: { kind: 'nebula', colors: ['#ff4a6a', '#ff7a92', '#ffaec0', '#ffd8e0'], r: 0.1 },
    soul: { kind: 'nebula', colors: ['#ff4a6a', '#ff7a92', '#ffaec0', '#ffd8e0'], r: 0.05 },
    catpaw: { kind: 'nebula', colors: ['#ff4a5a', '#ff7a6a', '#ffa090', '#ffd0c0'], r: 0.025 },
    lobster: { kind: 'nebula', colors: ['#ff5a5a', '#ff8a7a', '#ffb6a6', '#a8c8ff'], r: 0.02 },
    rhooph: { kind: 'nebula', colors: ['#ff8a4a', '#ffd070', '#6fa8ff', '#ff6a8a'], r: 0.02 },
    coalsack: { kind: 'dark', colors: ['#4a3a30', '#5a4a3c', '#3a302a'], r: 0.0175 },
    ring: { kind: 'planetary', colors: ['#6fd8ff', '#8ff0c0', '#ff5a4a'], r: 0.0007 },
    dumbbell: {
      kind: 'planetary',
      colors: ['#7fd0ff', '#9ff0b0', '#ff6a5a'],
      r: 0.0007,
      bipolar: true,
    },
    helix: { kind: 'planetary', colors: ['#5fc8ff', '#8fe8c0', '#ff6a50'], r: 0.0014 },
    catseye: { kind: 'planetary', colors: ['#7fe0ff', '#9ff0a0', '#ff8a6a'], r: 0.0002 },
    butterfly: {
      kind: 'planetary',
      colors: ['#ffb070', '#ffe0a0', '#ff6a5a'],
      r: 0.0015,
      bipolar: true,
    },
    southring: { kind: 'planetary', colors: ['#7fb8ff', '#b0e0ff', '#ff9a50'], r: 0.0002 },
    casa: { kind: 'remnant', colors: ['#7fd0ff', '#ff7a5a', '#b0ff9a'], r: 0.005 },
    veil: { kind: 'remnant', colors: ['#7fd8ff', '#ff6a5a', '#a0e8c0'], r: 0.055 },
    vela: { kind: 'remnant', colors: ['#ff6a6a', '#7fb8ff', '#ffa08a'], r: 0.05 },
    tycho: { kind: 'remnant', colors: ['#ff9a6a', '#7fb0ff', '#ffd08a'], r: 0.01 },
    kepler: { kind: 'remnant', colors: ['#ff7a5a', '#8fc0ff', '#ffd08a'], r: 0.007 },
    jellyfish: { kind: 'remnant', colors: ['#ff8a5a', '#7fb8ff', '#ffc08a'], r: 0.035 },
    hyades: { kind: 'open', colors: ['#ffe0b0', '#fff0d8', '#ffd090'], r: 0.01 },
    beehive: { kind: 'open', colors: ['#fff0d8', '#ffe0b0', '#dce8ff'], r: 0.008 },
    doublecl: { kind: 'open', colors: ['#bcd6ff', '#e6f0ff', '#ffc080'], r: 0.03 },
    m11: { kind: 'open', colors: ['#dce8ff', '#fff0d8', '#ffd090'], r: 0.011 },
    m7: { kind: 'open', colors: ['#cfe0ff', '#fff0d8', '#ffd090'], r: 0.012 },
    m6: { kind: 'open', colors: ['#cfe0ff', '#fff0d8', '#ffb060'], r: 0.006 },
    jewelbox: { kind: 'open', colors: ['#bcd6ff', '#e6f0ff', '#ff9a50'], r: 0.005 },
    m35: { kind: 'open', colors: ['#cfe0ff', '#fff0d8', '#ffd090'], r: 0.012 },
    m4: { kind: 'globular', colors: ['#ffe8c0', '#fff6e0', '#ffd09a'], r: 0.035 },
    m22: { kind: 'globular', colors: ['#ffe8c0', '#fff6e0', '#ffd09a'], r: 0.05 },
    tuc47: { kind: 'globular', colors: ['#ffe2b0', '#fff2d8', '#ffc98a'], r: 0.06 },
    m3: { kind: 'globular', colors: ['#ffe8c0', '#fff6e0', '#ffd09a'], r: 0.09 },
    m5: { kind: 'globular', colors: ['#ffe8c0', '#fff6e0', '#ffd09a'], r: 0.08 },
    m92: { kind: 'globular', colors: ['#ffe8c0', '#fff6e0', '#ffd09a'], r: 0.05 },
    lmc: { kind: 'dwarf', colors: ['#cfdcff', '#fff1dc', '#ff8fb0'], r: 16 },
    smc: { kind: 'dwarf', colors: ['#d6e2ff', '#fff3e2', '#ff9ab8'], r: 9.5 },
  }

function dotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.35, 'rgba(255,255,255,0.35)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

let dot: THREE.CanvasTexture | null = null

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function seedOf(id: string) {
  let h = 2166136261
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h
}

function layer(pos: number[], col: number[], size: number, opacity: number, radius: number) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  dot ??= dotTexture()
  return new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: size * radius * 2.6,
      map: dot,
      vertexColors: true,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
}

// hasCloud 判斷這個天體有沒有粒子雲
export function hasCloud(id: string): boolean {
  return id in CLOUDS
}

// cloudSize 回傳照真實比例的半徑，沒有就是 undefined
export function cloudSize(id: string): number | undefined {
  return CLOUDS[id]?.r
}

// cloudModel 用粒子畫出星雲或星團，半徑 1
export function cloudModel(id: string, radius: number): THREE.Group | null {
  const spec = CLOUDS[id]
  if (!spec) return null
  const r = rng(seedOf(id))
  const g = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())
  const pal = spec.colors.map((c) => new THREE.Color(c))
  const pick = (k?: number) => pal[k ?? Math.floor(r() * pal.length)]!
  const group = new THREE.Group()
  const pos: number[] = []
  const col: number[] = []
  const add = (x: number, y: number, z: number, c: THREE.Color, f = 1) => {
    pos.push(x, y, z)
    col.push(c.r * f, c.g * f, c.b * f)
  }
  if (spec.kind === 'nebula') {
    const clumps = Array.from({ length: 7 }, () => ({
      c: [g() * 0.35, g() * 0.3, g() * 0.35],
      s: 0.25 + r() * 0.3,
      k: Math.floor(r() * pal.length),
    }))
    for (let i = 0; i < 2600; i++) {
      const cl = clumps[Math.floor(r() * clumps.length)]!
      const x = cl.c[0]! + g() * cl.s
      const y = cl.c[1]! + g() * cl.s * 0.8
      const z = cl.c[2]! + g() * cl.s
      const d = Math.hypot(x, y, z)
      if (d > 1.1) continue
      add(x, y, z, r() < 0.75 ? pick(cl.k) : pick(), 0.5 + 0.5 * (1 - d))
    }
    group.add(layer(pos, col, 0.12, 0.4, radius))
    const sp: number[] = []
    const sc: number[] = []
    for (let i = 0; i < 40; i++) {
      sp.push(g() * 0.3, g() * 0.25, g() * 0.3)
      sc.push(1, 1, 1)
    }
    group.add(layer(sp, sc, 0.06, 0.9, radius))
  } else if (spec.kind === 'remnant') {
    for (let f = 0; f < 26; f++) {
      const a = r() * Math.PI * 2
      const b = Math.acos(2 * r() - 1)
      const dir = new THREE.Vector3(
        Math.sin(b) * Math.cos(a),
        Math.cos(b) * 0.75,
        Math.sin(b) * Math.sin(a),
      )
      const c = pick()
      for (let i = 0; i < 70; i++) {
        const t = 0.35 + (i / 70) * 0.7
        const w = 0.04
        add(dir.x * t + g() * w, dir.y * t + g() * w, dir.z * t + g() * w, c, 1 - t * 0.5)
      }
    }
    for (let i = 0; i < 900; i++) {
      const v = new THREE.Vector3(g(), g() * 0.75, g()).setLength(0.9 + g() * 0.08)
      add(v.x, v.y, v.z, pick(0), 0.5)
    }
    group.add(layer(pos, col, 0.07, 0.75, radius))
    group.add(layer([0, 0, 0], [0.8, 0.9, 1], 0.25, 1, radius))
  } else if (spec.kind === 'planetary') {
    for (let i = 0; i < 5000; i++) {
      let d = new THREE.Vector3(g(), g(), g()).normalize()
      if (spec.bipolar) {
        const lobe = r() < 0.5 ? 1 : -1
        const t = r()
        const w = 0.18 + 0.55 * Math.sin(t * Math.PI) ** 0.7
        const a = r() * Math.PI * 2
        const shell = 0.85 + 0.15 * r()
        d = new THREE.Vector3(Math.cos(a) * w * shell, lobe * t, Math.sin(a) * w * shell * 0.8)
        const f = d.length()
        add(d.x, d.y, d.z, f < 0.45 ? pick(0) : f < 0.75 ? pick(1) : pick(2), 0.4 + 0.6 * (1 - f))
        continue
      }
      while (Math.abs(d.y) > 0.6 && r() < 0.75) d = new THREE.Vector3(g(), g(), g()).normalize()
      const shell = r()
      const rad =
        shell < 0.55 ? 0.75 + 0.2 * r() : shell < 0.85 ? 0.45 + 0.3 * r() : 0.1 + 0.35 * r()
      const sq = 1 - 0.35 * Math.abs(d.y)
      const c = rad > 0.72 ? pick(2) : rad > 0.45 ? pick(1) : pick(0)
      add(d.x * rad * sq, d.y * rad * 0.85, d.z * rad * sq, c, rad > 0.72 ? 0.9 : 0.55)
    }
    group.add(layer(pos, col, 0.05, 0.55, radius))
    group.add(layer([0, 0, 0], [0.9, 0.95, 1], 0.12, 1, radius))
  } else if (spec.kind === 'dark') {
    for (let i = 0; i < 1800; i++) {
      const v = new THREE.Vector3(g(), g() * 0.7, g()).multiplyScalar(0.4)
      add(v.x, v.y, v.z, pick(), 0.5)
    }
    group.add(layer(pos, col, 0.12, 0.35, radius))
  } else if (spec.kind === 'open') {
    const centers: [number, number, number, number][] =
      id === 'doublecl'
        ? [
            [-0.5, 0, 0, 0.42],
            [0.5, 0.05, 0.1, 0.42],
          ]
        : [[0, 0, 0, 0.9]]
    const sp: number[] = []
    const sc: number[] = []
    for (const [cx, cy, cz, cr] of centers) {
      for (let i = 0; i < 900; i++) {
        const rad = cr * Math.min(1, 0.35 * Math.sqrt(-Math.log(r() + 1e-9)))
        const v = new THREE.Vector3(g(), g(), g()).setLength(rad)
        add(cx + v.x, cy + v.y, cz + v.z, pick(), 0.45 + 0.55 * r())
      }
      for (let i = 0; i < 12; i++) {
        const v = new THREE.Vector3(g(), g(), g()).setLength(cr * 0.5 * r())
        const c = pick(r() < 0.75 ? 0 : 2)
        sp.push(cx + v.x, cy + v.y, cz + v.z)
        sc.push(c.r, c.g, c.b)
      }
    }
    group.add(layer(pos, col, 0.035, 0.7, radius))
    group.add(layer(sp, sc, 0.09, 1, radius))
  } else if (spec.kind === 'dwarf') {
    const bar = id === 'lmc' ? 0.5 : 0.35
    for (let i = 0; i < 6000; i++) {
      let x: number, y: number, z: number
      if (r() < 0.35) {
        x = g() * bar * 0.55
        y = g() * 0.05
        z = g() * bar * 0.16
      } else {
        const rad = Math.min(1, 0.32 * (-Math.log(r() + 1e-9)) ** 1.1)
        const a = r() * Math.PI * 2
        x = Math.cos(a) * rad * 1.05 + g() * 0.08
        y = g() * 0.06
        z = Math.sin(a) * rad * 0.8 + g() * 0.08
      }
      const d = Math.hypot(x, z)
      add(x, y, z, pick(r() < 0.6 ? 0 : 1), 0.45 + 0.55 * (1 - Math.min(1, d)))
    }
    group.add(layer(pos, col, 0.014, 0.4, radius))
    const hp: number[] = []
    const hc: number[] = []
    const knots = id === 'lmc' ? 14 : 8
    for (let k = 0; k < knots; k++) {
      const a = r() * Math.PI * 2
      const rad = 0.2 + r() * 0.6
      const cx = Math.cos(a) * rad
      const cz = Math.sin(a) * rad * 0.8
      const c = pick(2)
      for (let i = 0; i < 25; i++) {
        hp.push(cx + g() * 0.03, g() * 0.02, cz + g() * 0.03)
        hc.push(c.r, c.g, c.b)
      }
    }
    group.add(layer(hp, hc, 0.014, 0.8, radius))
  } else {
    for (let i = 0; i < 4000; i++) {
      const rad = Math.min(1, 0.22 * (-Math.log(r() + 1e-9)) ** 1.3)
      const v = new THREE.Vector3(g(), g(), g()).setLength(rad)
      add(v.x, v.y, v.z, pick(), 0.6 + 0.4 * (1 - rad))
    }
    group.add(layer(pos, col, 0.05, 0.4, radius))
    group.add(layer([0, 0, 0], [1, 0.9, 0.7], 0.5, 0.3, radius))
  }
  for (const c of group.children) {
    const m = (c as THREE.Points).material as THREE.PointsMaterial
    c.userData.base = { opacity: m.opacity, size: m.size }
  }
  group.scale.setScalar(radius)
  return group
}

// fadeCloud 讓粒子雲照比例 f 淡入
export function fadeCloud(group: THREE.Object3D, f: number) {
  for (const c of group.children) {
    const m = (c as THREE.Points).material as THREE.PointsMaterial
    const b = c.userData.base as { opacity: number } | undefined
    if (b) m.opacity = b.opacity * f
  }
  group.userData.fade = f
}

// 照片只拍到一部分的天體，照片不能代表整體形狀
const PHOTO_SKIP = new Set(['veil', 'heart', 'coalsack', 'lmc', 'smc'])

// photoCloud 照照片排粒子。先扣掉背景，再把輪廓繞著長軸轉成立體，殼狀的天體把點放在表面
function photoCloud(group: THREE.Group, url: string, radius: number, seed: number, shell: boolean) {
  const img = new Image()
  img.decoding = 'async'
  img.onload = () => {
    const W = 200
    const k = W / Math.max(img.width, img.height)
    const w = Math.max(1, Math.round(img.width * k))
    const h = Math.max(1, Math.round(img.height * k))
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    const ctx = cv.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(img, 0, 0, w, h)
    const px = ctx.getImageData(0, 0, w, h).data
    const lum = new Float32Array(w * h)
    for (let i = 0; i < w * h; i++)
      lum[i] = (0.3 * px[i * 4]! + 0.59 * px[i * 4 + 1]! + 0.11 * px[i * 4 + 2]!) / 255
    const sorted = Float32Array.from(lum).sort()
    const bg = sorted[Math.floor(sorted.length * 0.5)]!
    const top = sorted[Math.floor(sorted.length * 0.995)]!
    const span = Math.max(0.05, top - bg)
    const r = rng(seed)
    const g = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())
    const half = Math.min(w, h) / 2
    type S = { u: number; v: number; c: number; i: number }
    const pick: S[] = []
    for (let tries = 0; pick.length < 14000 && tries < 600000; tries++) {
      const x = Math.floor(r() * w)
      const y = Math.floor(r() * h)
      const idx = y * w + x
      const u = (x + r() - w / 2) / half
      const v = -(y + r() - h / 2) / half
      const rr = Math.hypot(u, v)
      const vig = THREE.MathUtils.smoothstep(1.02, 0.7, rr)
      const val = THREE.MathUtils.clamp((lum[idx]! - bg * 1.15) / span, 0, 1) * vig
      if (val < 0.04 || r() > Math.pow(val, 0.9)) continue
      pick.push({ u, v, c: val, i: idx })
    }
    if (pick.length < 300) return
    let mu = 0
    let mv = 0
    for (const p of pick) {
      mu += p.u
      mv += p.v
    }
    mu /= pick.length
    mv /= pick.length
    let suu = 0
    let svv = 0
    let suv = 0
    for (const p of pick) {
      const a = p.u - mu
      const b = p.v - mv
      suu += a * a
      svv += b * b
      suv += a * b
    }
    suu /= pick.length
    svv /= pick.length
    suv /= pick.length
    const ang = 0.5 * Math.atan2(2 * suv, suu - svv)
    const ax = Math.cos(ang)
    const ay = Math.sin(ang)
    const tr = (suu + svv) / 2
    const df = Math.sqrt(((suu - svv) / 2) ** 2 + suv * suv)
    const A = Math.min(1, 2.1 * Math.sqrt(tr + df))
    const B = Math.min(A, 2.1 * Math.sqrt(Math.max(1e-4, tr - df)))
    const C = (A + B) / 2
    const pos: number[] = []
    const col: number[] = []
    const tmp = new THREE.Color()
    const hsl = { h: 0, s: 0, l: 0 }
    const paint = (idx: number, val: number) => {
      tmp.setRGB(px[idx * 4]! / 255, px[idx * 4 + 1]! / 255, px[idx * 4 + 2]! / 255).getHSL(hsl)
      tmp.setHSL(hsl.h, Math.min(1, hsl.s * 2.4), 0.22 + 0.4 * Math.sqrt(val))
      col.push(tmp.r, tmp.g, tmp.b)
    }
    const at = (u: number, v: number) => {
      const x = Math.floor((u + mu) * half + w / 2)
      const y = Math.floor(-(v + mv) * half + h / 2)
      if (x < 0 || y < 0 || x >= w || y >= h) return -1
      return y * w + x
    }
    if (shell) {
      for (let n = 0, tries = 0; n < 14000 && tries < 300000; tries++) {
        const d = new THREE.Vector3(g(), g(), g()).normalize()
        const k = 0.88 + 0.12 * r()
        const a = d.x * A * k
        const b = d.y * B * k
        const u = a * ax - b * ay
        const v = a * ay + b * ax
        const idx = at(u, v)
        if (idx < 0) continue
        const val = THREE.MathUtils.clamp((lum[idx]! - bg) / span, 0, 1)
        if (r() > 0.15 + 0.85 * val) continue
        pos.push(u, v, d.z * C * k)
        paint(idx, val)
        n++
      }
    } else {
      for (const p of pick) {
        const a = ((p.u - mu) * ax + (p.v - mv) * ay) / A
        const b = (-(p.u - mu) * ay + (p.v - mv) * ax) / B
        const room = C * Math.max(0.2, Math.sqrt(Math.max(0, 1 - a * a - b * b)))
        pos.push(p.u - mu, p.v - mv, g() * 0.45 * room)
        paint(p.i, p.c)
      }
    }
    if (pos.length < 900) return
    for (const c of [...group.children]) {
      c.removeFromParent()
      ;(c as THREE.Points).geometry.dispose()
      ;((c as THREE.Points).material as THREE.Material).dispose()
    }
    group.add(layer(pos, col, 0.02, 0.42, radius))
    for (const c of group.children) {
      const m = (c as THREE.Points).material as THREE.PointsMaterial
      c.userData.base = { opacity: m.opacity, size: m.size }
    }
    fadeCloud(group, (group.userData.fade as number | undefined) ?? 1)
    group.userData.photo = true
  }
  img.src = url
}

// loadPhotoCloud 在第一次選到天體時才載入照片
export function loadPhotoCloud(group: THREE.Object3D, id: string) {
  if (group.userData.photoAsked || PHOTO_SKIP.has(id)) return
  const kind = CLOUDS[id]?.kind
  if (!kind || !['nebula', 'planetary', 'remnant'].includes(kind)) return
  const url = galaxyPhotos(id)[0]?.url
  if (!url) return
  group.userData.photoAsked = true
  photoCloud(
    group as THREE.Group,
    url,
    group.scale.x,
    seedOf(id),
    (kind === 'planetary' || kind === 'remnant') && id !== 'crab',
  )
}
