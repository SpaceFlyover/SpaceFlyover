// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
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

type CloudKind = 'nebula' | 'remnant' | 'open' | 'globular' | 'dwarf'

const CLOUDS: Record<string, { kind: CloudKind; colors: string[]; r?: number }> = {
  orion: { kind: 'nebula', colors: ['#ff5f86', '#ff9fb4', '#8fc2ff', '#ffd1dc'], r: 0.012 },
  carina: { kind: 'nebula', colors: ['#ff6a4f', '#ffad7a', '#9fd0ff', '#ffe0b8'], r: 0.23 },
  eagle: { kind: 'nebula', colors: ['#6fd49a', '#ffcf7a', '#6bb6ff', '#e8a060'], r: 0.035 },
  crab: { kind: 'remnant', colors: ['#7fb8ff', '#ff8a5c', '#ffd27a'], r: 0.0055 },
  pleiades: { kind: 'open', colors: ['#bcd6ff', '#9cc2ff', '#e6f0ff'], r: 0.009 },
  omegacen: { kind: 'globular', colors: ['#ffe2b0', '#fff2d8', '#ffc98a'], r: 0.075 },
  m13: { kind: 'globular', colors: ['#ffe8c0', '#fff6e0', '#ffd09a'], r: 0.0725 },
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
  } else if (spec.kind === 'open') {
    for (let i = 0; i < 1400; i++) {
      const v = new THREE.Vector3(g(), g(), g()).multiplyScalar(0.4)
      add(v.x, v.y, v.z, pick(), 0.35)
    }
    group.add(layer(pos, col, 0.14, 0.18, radius))
    const sp: number[] = []
    const sc: number[] = []
    for (let i = 0; i < 14; i++) {
      sp.push(g() * 0.35, g() * 0.3, g() * 0.35)
      sc.push(0.85, 0.92, 1)
    }
    group.add(layer(sp, sc, 0.16, 1, radius))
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
}
