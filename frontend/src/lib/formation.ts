// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import { STAR_FS, STAR_VS } from './blackHole'
import { galaxyCloud } from './groupModels'
import { GROUP_OBJECT, type Shape } from './groupObjects'

const PT_VS = `
attribute float size;
attribute vec3 color;
uniform float px;
uniform float scl;
varying vec3 vC;
void main() {
  vC = color;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(size * scl * px / -mv.z, 0.0, 256.0);
  gl_Position = projectionMatrix * mv;
}`

const PT_FS = `
varying vec3 vC;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  if (r > 1.0) discard;
  float a = exp(-r * r * 5.0) * (1.0 - r);
  gl_FragColor = vec4(vC * a, a);
}`

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const ease = (x: number) => 1 - (1 - clamp01(x)) ** 3
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const gauss = () =>
  Math.sqrt(-2 * Math.log(Math.random() + 1e-9)) * Math.cos(Math.PI * 2 * Math.random())

class Cloud {
  geo = new THREE.BufferGeometry()
  pos: Float32Array
  col: Float32Array
  size: Float32Array
  mat: THREE.ShaderMaterial
  points: THREE.Points
  n: number
  constructor(n: number) {
    this.n = n
    this.pos = new Float32Array(n * 3)
    this.col = new Float32Array(n * 3)
    this.size = new Float32Array(n)
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3))
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3))
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1))
    this.mat = new THREE.ShaderMaterial({
      uniforms: { px: { value: 800 }, scl: { value: 1 } },
      vertexShader: PT_VS,
      fragmentShader: PT_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.points = new THREE.Points(this.geo, this.mat)
    this.points.frustumCulled = false
  }
  set(i: number, x: number, y: number, z: number, r: number, g: number, b: number, s: number) {
    this.pos[i * 3] = x
    this.pos[i * 3 + 1] = y
    this.pos[i * 3 + 2] = z
    this.col[i * 3] = r
    this.col[i * 3 + 1] = g
    this.col[i * 3 + 2] = b
    this.size[i] = s
  }
  flush(px: number, scl: number) {
    this.mat.uniforms.px!.value = px
    this.mat.uniforms.scl!.value = scl
    this.geo.attributes.position!.needsUpdate = true
    this.geo.attributes.color!.needsUpdate = true
    this.geo.attributes.size!.needsUpdate = true
  }
}

let glowTex: THREE.CanvasTexture | null = null
let ringTex: THREE.CanvasTexture | null = null
let spikeTex: THREE.CanvasTexture | null = null

function canvas(draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  draw(c.getContext('2d')!)
  return new THREE.CanvasTexture(c)
}

function sprite(kind: 'glow' | 'ring' | 'spike', color: string) {
  glowTex ??= canvas((g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(0.15, 'rgba(255,255,255,0.55)')
    r.addColorStop(0.45, 'rgba(255,255,255,0.12)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 256, 256)
  })
  ringTex ??= canvas((g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    r.addColorStop(0, 'rgba(255,255,255,0)')
    r.addColorStop(0.78, 'rgba(255,255,255,0)')
    r.addColorStop(0.9, 'rgba(255,255,255,0.9)')
    r.addColorStop(0.95, 'rgba(255,255,255,0.3)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 256, 256)
  })
  spikeTex ??= canvas((g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 40)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 256, 256)
    for (const [w, h] of [
      [256, 6],
      [6, 256],
    ]) {
      const l = g.createLinearGradient(128 - w / 2, 128 - h / 2, 128 + w / 2, 128 + h / 2)
      l.addColorStop(0, 'rgba(255,255,255,0)')
      l.addColorStop(0.5, 'rgba(255,255,255,0.9)')
      l.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = l
      g.fillRect(128 - w! / 2, 128 - h! / 2, w!, h!)
    }
  })
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: kind === 'glow' ? glowTex : kind === 'ring' ? ringTex : spikeTex,
      color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  return s
}

export interface Formation {
  group: THREE.Group
  length: number
  // 幾秒時要把原本的粒子雲淡入
  fadeIn: [number, number]
  update(sec: number, px: number, scl: number): number
  dispose(): void
  // view 回傳鏡頭要離多遠，單位是模型半徑
  view?(sec: number): number
}

// supernova 是蟹狀星雲：紅超巨星塌縮、爆炸、碎片擴散、留下脈衝星
function supernova(): Formation {
  const group = new THREE.Group()
  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      pull: { value: new THREE.Vector3(0, 0, 0) },
      stretch: { value: 0 },
      base: { value: new THREE.Color('#a8301a') },
      bright: { value: new THREE.Color('#ffb46e') },
    },
    vertexShader: STAR_VS,
    fragmentShader: STAR_FS,
  })
  const R0 = 0.16
  const star = new THREE.Mesh(new THREE.SphereGeometry(R0, 64, 48), starMat)
  const starGlow = sprite('glow', '#ff7a3a')
  const burst = sprite('glow', '#ffffff')
  const pulsar = sprite('glow', '#dcebff')
  const core = sprite('glow', '#6f9cff')
  const inner = sprite('glow', '#ffe6b8')
  const bounce = sprite('ring', '#fff2dc')
  for (const x of [inner, bounce]) {
    x.material.depthTest = false
    x.renderOrder = 5
  }
  const shape = new THREE.Vector3(1, 0.68, 0.76)

  const F = 190
  const PER = 64
  const N = F * PER
  const ej = new Cloud(N)
  const pal = ['#ff4a2e', '#ff6a36', '#ff8c42', '#ffb24e', '#d9e27a'].map((c) => new THREE.Color(c))
  const parts: { d: THREE.Vector3; fin: number; c: THREE.Color; z: number; k: number }[] = []
  for (let f = 0; f < F; f++) {
    const d0 = new THREE.Vector3(gauss(), gauss(), gauss()).normalize()
    const tan = new THREE.Vector3(gauss(), gauss(), gauss()).cross(d0).normalize()
    const len = 0.25 + Math.random() * 0.45
    const bend = (Math.random() - 0.5) * 1.2
    const finger = Math.random() ** 2 * 0.35
    const c = pal[Math.floor(Math.random() * pal.length)]!
    for (let k = 0; k < PER; k++) {
      const u = (k / PER - 0.5) * len
      const d = d0
        .clone()
        .addScaledVector(tan, u)
        .addScaledVector(tan.clone().cross(d0), u * u * bend)
        .add(new THREE.Vector3(gauss(), gauss(), gauss()).multiplyScalar(0.008))
        .normalize()
      parts.push({
        d,
        fin: finger * (0.5 + Math.random() * 0.5),
        c,
        z: 0.6 + Math.random() * 0.8,
        k: Math.random(),
      })
    }
  }

  const W = 6000
  const wind = new Cloud(W)
  const windP = Array.from({ length: W }, () => ({
    d: new THREE.Vector3(gauss(), gauss(), gauss()).normalize(),
    r: Math.random() ** 0.7,
    z: 0.6 + Math.random() * 0.8,
  }))

  group.add(starGlow, star, inner, bounce, core, wind.points, ej.points, burst, pulsar)
  const white = new THREE.Color('#ffffff')
  const hotBlue = new THREE.Color('#d8e6ff')
  const windC = new THREE.Color('#8fb6ff')
  const tmp = new THREE.Color()
  const BOOM = 3.6
  const T = 20
  return {
    group,
    length: T,
    fadeIn: [16.5, T],
    view: (t) => 0.9 + 1.7 * ease((t - 3.8) / 6),
    update(t, px, scl) {
      starMat.uniforms.time!.value = t * 3
      const pre = t < BOOM + 0.25
      const a = t - BOOM
      const grow = smooth(0, 3.0, t)
      const pulse = 1 + (0.02 + 0.05 * grow) * Math.sin(t * (2.2 + t * 0.6))
      const fall = smooth(2.4, 3.0, t) * 0.3
      const cut = smooth(2.0, 2.4, t) * (1 - smooth(BOOM - 0.1, BOOM + 0.1, t))
      const sq = smooth(2.4, 3.0, t)
      inner.material.opacity = cut * (0.7 + 0.3 * sq)
      inner.scale.setScalar(R0 * (0.9 - 0.85 * sq * sq) + 0.004)
      const sh = smooth(3.0, BOOM, t)
      bounce.material.opacity = t > 3.0 && t < BOOM + 0.1 ? 0.9 * (1 - 0.5 * sh) : 0
      bounce.scale.setScalar(R0 * 2.3 * sh + 0.001)
      const lit = smooth(BOOM - 0.05, BOOM + 0.25, t)
      star.visible = pre
      star.scale.setScalar(pulse * (1 - 0.05 * fall) * (1 + 0.6 * lit))
      starMat.uniforms.base!.value.set('#a8301a').lerp(white, lit)
      starMat.uniforms.bright!.value.set('#ffb46e').lerp(white, lit)
      starGlow.material.opacity = pre ? 0.55 - 0.25 * fall + 0.45 * lit : 0
      starGlow.scale.setScalar(0.8 * (1 + lit))

      const R = R0 + (0.84 * (1 - Math.exp(-Math.max(0, a) / 3.2))) / (1 - Math.exp(-13 / 3.2))
      const ell = smooth(0, 10, a)
      const sx = R * (1 + (shape.x - 1) * ell)
      const sy = R * (1 + (shape.y - 1) * ell)
      const sz = R * (1 + (shape.z - 1) * ell)
      burst.material.opacity = a > 0 ? 0.9 * Math.exp(-a * 1.1) : 0
      burst.scale.setScalar(a > 0 ? R * 4 : 0.001)

      const fade = 1 - smooth(16.5, T, t)
      const heat = 1 - smooth(0.3, 5, a)
      const rt = smooth(1.5, 8, a)
      const B = a > 0 ? (1.0 + 2.6 * Math.exp(-a * 0.8)) * fade : 0
      for (let i = 0; i < N; i++) {
        const p = parts[i]!
        const f = 1 - p.fin * rt * (0.4 + 0.6 * p.k)
        const thin = 1 - 0.06 * (1 - rt) * (p.k - 0.5)
        tmp
          .copy(p.c)
          .lerp(hotBlue, heat * 0.6)
          .lerp(white, heat * heat)
        const b = B * (0.35 + 0.65 * rt * (1 - p.fin))
        ej.set(
          i,
          p.d.x * sx * f * thin,
          p.d.y * sy * f * thin,
          p.d.z * sz * f * thin,
          tmp.r * b * 0.5,
          tmp.g * b * 0.5,
          tmp.b * b * 0.5,
          (0.02 + 0.026 * heat) * p.z,
        )
      }
      ej.flush(px, scl)

      const on = smooth(9.5, 10.5, t) * fade
      const fill = smooth(10, 15, t)
      for (let i = 0; i < W; i++) {
        const q = windP[i]!
        const r = q.r * 0.82 * (0.35 + 0.65 * fill)
        const b = fill * fade * 0.16 * (1.2 - q.r)
        wind.set(
          i,
          q.d.x * sx * r,
          q.d.y * sy * r,
          q.d.z * sz * r,
          windC.r * b,
          windC.g * b,
          windC.b * b,
          0.07 * q.z,
        )
      }
      wind.flush(px, scl)
      pulsar.material.opacity = on * (0.75 + 0.25 * Math.sin(t * 60))
      pulsar.scale.setScalar(0.08)
      core.material.opacity = fill * 0.3 * fade
      core.scale.setScalar(0.4 + 0.6 * fill)
      return a > 0 && a < 0.8 ? 0.012 * (1 - a / 0.8) : 0
    },
    dispose: () => disposeAll(group),
  }
}

type Birth = 'open' | 'nebula' | 'globular'
type Extra = 'blister' | 'eruption' | 'pillars' | 'drift' | 'second'

// starBirth 是分子雲收縮、原恆星發熱、恆星點亮，再把氣體吹散或照亮
function starBirth(kind: Birth, stars: number, gasTint: string, extra?: Extra): Formation {
  const group = new THREE.Group()
  const glob = kind === 'globular'
  const N = glob ? 8000 : 7000
  const gas = new Cloud(N)
  const M = stars
  const cluster = extra === 'pillars' ? new THREE.Vector3(0.75, 0.55, 0.1) : new THREE.Vector3()
  const centers = Array.from({ length: M }, (_, i) =>
    new THREE.Vector3(gauss(), gauss() * 0.8, gauss())
      .multiplyScalar(
        extra === 'blister' && i < 4 ? 0.04 : extra === 'pillars' ? 0.12 : glob ? 0.18 : 0.22,
      )
      .add(cluster),
  )
  const bases = [-0.45, -0.15, 0.2].map((x, j) => {
    const b = new THREE.Vector3(x, -0.85 + j * 0.05, -0.1 + j * 0.08)
    return { b, dir: cluster.clone().sub(b).normalize(), len: 0.8 + j * 0.15 }
  })
  const parts = Array.from({ length: N }, () => {
    const R = glob ? 2.4 : 1.5
    const s = new THREE.Vector3(gauss(), gauss() * 0.7, gauss()).multiplyScalar(R * 0.42)
    s.x += Math.sin(s.y * 3.1) * 0.25
    s.y += Math.sin(s.z * 2.7) * 0.2
    s.z += Math.sin(s.x * 3.7) * 0.25
    const c = Math.floor(Math.random() * M)
    const fall = Math.random() < (glob ? 0.7 : 0.45)
    const target = fall
      ? centers[c]!.clone().add(
          new THREE.Vector3(gauss(), gauss(), gauss()).multiplyScalar(glob ? 0.12 : 0.05),
        )
      : s.clone().multiplyScalar(0.72)
    const pil =
      extra === 'pillars' && !fall && Math.random() < 0.55 ? Math.floor(Math.random() * 3) : -1
    const u = Math.pow(Math.random(), 0.6)
    const off = new THREE.Vector3(gauss(), gauss(), gauss()).multiplyScalar(0.035 * (1.2 - 0.6 * u))
    return { s, target, fall, z: 0.6 + Math.random() * 0.8, k: Math.random(), pil, u, off }
  })
  const pp = new THREE.Vector3()
  const dust = new THREE.Color('#40241a')
  const warm = new THREE.Color('#9a4030')
  const lit = new THREE.Color(gasTint)
  const blue = new THREE.Color('#9cc0ff')
  const tmp = new THREE.Color()

  const SN = glob ? 40 : 0
  const starCloud = glob ? new Cloud(5000) : null
  const sPos = starCloud
    ? Array.from({ length: 5000 }, () => {
        const r = Math.min(1, 0.22 * (-Math.log(Math.random() + 1e-9)) ** 1.3)
        const two = extra === 'second' && Math.random() < 0.35
        return {
          v: new THREE.Vector3(gauss(), gauss(), gauss()).setLength(two ? r * 0.7 : r),
          big: !two && Math.random() < 0.06,
          two,
          z: 0.6 + Math.random() * 0.8,
        }
      })
    : []
  const pops = Array.from({ length: SN }, (_, i) => {
    const s = sprite('spike', '#e6eeff')
    const p = sPos[Math.floor(Math.random() * sPos.length)]
    if (p) s.position.copy(p.v)
    group.add(s)
    return { s, at: 10.5 + (i / SN) * 4 + Math.random() * 0.3 }
  })
  const cores = glob
    ? []
    : centers.map((c, i) => {
        const g = sprite('glow', '#ff5a2a')
        const sp = sprite('spike', '#dfe9ff')
        g.position.copy(c)
        sp.position.copy(c)
        group.add(g, sp)
        return { g, sp, at: 10 + (i / M) * 2.2 + Math.random() * 0.2 }
      })
  group.add(gas.points)
  if (starCloud) group.add(starCloud.points)
  const LOBE = extra === 'eruption' ? 1400 : 0
  const lobes = LOBE ? new Cloud(LOBE) : null
  const axis = new THREE.Vector3(0.35, 1, 0.2).normalize()
  const side = new THREE.Vector3(1, 0, 0).cross(axis).normalize()
  const side2 = axis.clone().cross(side)
  const lobeP = Array.from({ length: LOBE }, () => ({
    sg: Math.random() < 0.5 ? -1 : 1,
    h: Math.random(),
    a: Math.random() * Math.PI * 2,
    f: 0.85 + Math.random() * 0.15,
  }))
  if (lobes) group.add(lobes.points)
  const DR = extra === 'drift' ? 2600 : 0
  const drift = DR ? new Cloud(DR) : null
  const driftP = Array.from({ length: DR }, () => {
    const lane = Math.floor(Math.random() * 4)
    const x = (Math.random() - 0.5) * 2.6
    return new THREE.Vector3(
      x,
      -0.45 + lane * 0.3 + Math.sin(x * 2.3 + lane) * 0.12 + gauss() * 0.05,
      gauss() * 0.25,
    )
  })
  if (drift) group.add(drift.points)
  const eta = cores[0]
  const T = 21
  return {
    group,
    length: T,
    fadeIn: [17.5, T],
    update(t, px, scl) {
      const fade = 1 - smooth(18, T, t)
      const swirl = t * 0.06
      const k = glob ? ease((t - 3) / 4.5) : ease((t - 4) / 6)
      const blow = glob ? ease((t - 10.5) / 4.5) : ease((t - 12.5) / 5)
      const eat = glob ? smooth(7.5, 10, t) : smooth(9.5, 12, t)
      const light = glob ? smooth(7.5, 8.5, t) * (1 - smooth(10, 15, t)) : smooth(10, 12.5, t)
      const cs = Math.cos(swirl)
      const sn = Math.sin(swirl)
      for (let i = 0; i < N; i++) {
        const p = parts[i]!
        const sx = p.s.x * cs - p.s.z * sn
        const sz = p.s.x * sn + p.s.z * cs
        let x = sx + (p.target.x - sx) * k
        let y = p.s.y + (p.target.y - p.s.y) * k
        let z = sz + (p.target.z - sz) * k
        let b = 0.16 + 0.35 * k
        tmp.copy(dust).lerp(warm, k)
        if (p.pil >= 0) {
          const pl = bases[p.pil]!
          const k2 = ease((t - 9) / 5)
          const L = pl.len * (1 - 0.18 * smooth(13, 21, t))
          pp.copy(pl.b)
            .addScaledVector(pl.dir, p.u * L)
            .add(p.off)
          x += (pp.x - x) * k2
          y += (pp.y - y) * k2
          z += (pp.z - z) * k2
          const rim = Math.pow(p.u, 6) + 0.25 * Math.max(0, p.off.dot(pl.dir)) * 10
          tmp
            .copy(dust)
            .lerp(warm, k)
            .lerp(lit, light * Math.min(1, rim * 1.5))
          b = (0.1 + 0.18 * k) * (1 - 0.4 * light + light * 2.2 * rim)
        } else if (p.fall) {
          b *= 1 - eat
        } else if (extra === 'blister') {
          const l = Math.hypot(x, y, z) + 1e-6
          const open = z > 0 ? 1 + 1.6 * blow : 1 + (0.9 / l - 1) * blow * 0.7
          x *= open
          y *= open
          z *= open
          tmp.lerp(lit, light).lerp(blue, light * Math.max(0, 0.5 - l) * 1.2)
          b = (0.16 + 0.35 * k + 0.6 * light) * (z > 0 ? 1 - 0.85 * blow : 1 + 0.3 * blow)
        } else if (kind === 'nebula') {
          const l = Math.hypot(x, y, z) + 1e-6
          const push = 1 + (extra === 'pillars' ? 1.6 : 0.45) * blow
          if (extra === 'pillars') b *= 1 - 0.7 * blow
          x *= push
          y *= push
          z *= push
          tmp.lerp(lit, light).lerp(blue, light * Math.max(0, 0.5 - l) * 1.2)
          b =
            (0.16 + 0.35 * k + 0.5 * light) *
            (1 - 0.8 * light) *
            (extra === 'pillars' ? 1 - 0.7 * blow : 1)
        } else {
          const push = 1 + (glob ? 1.6 : 1.3) * blow
          x *= push
          y *= push
          z *= push
          tmp.lerp(glob ? warm : lit, light)
          b =
            (0.16 + 0.3 * k + 0.55 * light) *
            (1 - smooth(glob ? 11 : 13.5, glob ? 16 : extra === 'drift' ? 15 : 18.5, t))
        }
        b *= fade
        const big = kind === 'nebula' && !p.fall ? 1 + 1.6 * light : 1
        gas.set(i, x, y, z, tmp.r * b, tmp.g * b, tmp.b * b, (glob ? 0.09 : 0.07) * p.z * big)
      }
      gas.flush(px, scl)
      for (const c of cores) {
        const proto = smooth(7.5, 10, t) * (1 - smooth(c.at, c.at + 0.4, t))
        const born = t - c.at
        c.g.material.color.set(born > 0 ? '#bcd4ff' : '#ff5a2a')
        c.g.material.opacity = (proto * 0.7 + (born > 0 ? 0.9 : 0)) * fade
        c.g.scale.setScalar(born > 0 ? 0.12 + 0.5 * Math.exp(-born * 2) : 0.1)
        c.sp.material.opacity = born > 0 ? (0.6 + 0.6 * Math.exp(-born * 1.5)) * fade : 0
        c.sp.scale.setScalar(born > 0 ? 0.22 + 0.6 * Math.exp(-born * 1.5) : 0.001)
      }
      if (starCloud) {
        const on = smooth(7.5, 8.3, t)
        const age = smooth(10.5, 15, t)
        const shrink = 1.15 - 0.15 * smooth(15, 18, t)
        for (let i = 0; i < sPos.length; i++) {
          const s = sPos[i]!
          const hot = s.big ? 1 - smooth(10.5, 14.5, t) : 1
          const born = s.two ? smooth(9, 9.8, t) : 1
          const flashB = 1 + 2.5 * Math.exp(-Math.max(0, t - 7.5) * 1.5) * on
          tmp
            .set(s.two ? '#dfe8ff' : '#cfe0ff')
            .lerp(new THREE.Color('#ffd9a0'), age * (s.two ? 0.7 : 1))
          const b = on * born * hot * flashB * 0.6 * fade
          starCloud.set(
            i,
            s.v.x * shrink,
            s.v.y * shrink,
            s.v.z * shrink,
            tmp.r * b,
            tmp.g * b,
            tmp.b * b,
            (s.big ? 0.05 : 0.03) * s.z,
          )
        }
        starCloud.flush(px, scl)
      }
      let shake = 0
      if (lobes && eta) {
        const e = t - 14.5
        const L = 0.16 * ease(e / 3)
        for (let i = 0; i < LOBE; i++) {
          const q = lobeP[i]!
          const r = Math.sin(Math.PI * q.h) * 0.55 * L * q.f
          pp.copy(eta.g.position)
            .addScaledVector(axis, q.sg * q.h * L)
            .addScaledVector(side, Math.cos(q.a) * r)
            .addScaledVector(side2, Math.sin(q.a) * r)
          tmp.set('#ffd2c0').lerp(new THREE.Color('#a5603a'), smooth(15.5, 19, t))
          const b = e > 0 ? 0.7 * fade : 0
          lobes.set(i, pp.x, pp.y, pp.z, tmp.r * b, tmp.g * b, tmp.b * b, 0.012)
        }
        lobes.flush(px, scl)
        if (e > 0) {
          const fl = Math.exp(-e * 0.9)
          eta.g.material.opacity = Math.min(1, 0.9 + 1.5 * fl) * fade
          eta.g.scale.setScalar(0.12 + 1.1 * fl)
          eta.sp.scale.setScalar(0.25 + 1.4 * fl)
          if (e < 0.6) shake = 0.004
        }
      }
      if (drift) {
        const dx = -2.6 + 2.6 * ease((t - 14.5) / 5)
        const on = smooth(14.5, 16, t) * fade
        for (let i = 0; i < DR; i++) {
          const q = driftP[i]!
          const x = q.x + dx
          let near = 0
          for (const c of centers) {
            const d2 = (x - c.x) ** 2 + (q.y - c.y) ** 2 + (q.z - c.z) ** 2
            near = Math.max(near, Math.exp(-d2 / 0.06))
          }
          tmp.set('#4a5470').lerp(blue, Math.min(1, near * 1.5))
          const b = on * (0.3 + 1.1 * near)
          drift.set(i, x, q.y, q.z, tmp.r * b, tmp.g * b, tmp.b * b, 0.09)
        }
        drift.flush(px, scl)
      }
      for (const p of pops) {
        const a = t - p.at
        p.s.material.opacity = a > 0 ? Math.exp(-a * 2.2) * fade : 0
        p.s.scale.setScalar(a > 0 ? 0.15 + 0.35 * ease(a / 0.3) : 0.001)
        if (a > 0 && a < 0.4) shake = Math.max(shake, 0.006)
      }
      return shake
    },
    dispose: () => disposeAll(group),
  }
}

// dwarfCore 是半人馬座 ω：矮星系的核心多次形成恆星，外圍被銀河系扯走
function dwarfCore(): Formation {
  const group = new THREE.Group()
  const N = 9000
  const stars = new Cloud(N)
  const BURSTS = [4.5, 7, 9.5]
  const P = Array.from({ length: N }, () => {
    const core = Math.random() < 0.42
    const r = core
      ? Math.min(1, 0.2 * (-Math.log(Math.random() + 1e-9)) ** 1.3)
      : 0.1 + 1.5 * Math.random() ** 1.8
    const a = Math.random() * Math.PI * 2
    const tail = Math.random() < 0.5 ? 1 : -1
    return {
      core,
      r,
      a,
      y: core ? gauss() * r * 0.8 : gauss() * 0.06,
      v: core ? new THREE.Vector3(gauss(), gauss(), gauss()).setLength(r) : null,
      gen: core ? Math.floor(Math.random() * 4) - 1 : -1,
      tail,
      lag: Math.random(),
      z: 0.6 + Math.random() * 0.8,
    }
  })
  const flashes = BURSTS.map((at) => {
    const g = sprite('glow', '#cfe0ff')
    group.add(g)
    return { g, at }
  })
  group.add(stars.points)
  const old = new THREE.Color('#ffd9a0')
  const young = new THREE.Color('#bcd2ff')
  const disk = new THREE.Color('#c9d6ff')
  const tmp = new THREE.Color()
  const T = 22
  return {
    group,
    length: T,
    fadeIn: [18.5, T],
    update(t, px, scl) {
      const fade = 1 - smooth(19, T, t)
      const strip = ease((t - 10.5) / 6.5)
      for (let i = 0; i < N; i++) {
        const q = P[i]!
        let x: number, y: number, z: number
        let b: number
        if (q.core) {
          const at = q.gen < 0 ? -1 : BURSTS[q.gen]!
          const born = q.gen < 0 ? 1 : smooth(at, at + 0.6, t)
          const k = 1 - 0.15 * smooth(16, 19, t)
          x = q.v!.x * k
          y = q.v!.y * k
          z = q.v!.z * k
          tmp.copy(young).lerp(old, smooth(at + 1, 18, t) * (q.gen < 0 ? 1 : 0.8))
          b = born * (0.55 + 1.5 * Math.exp(-Math.max(0, t - at) * 1.2) * (q.gen < 0 ? 0 : 1))
        } else {
          const w = 0.5 / Math.pow(q.r, 1.2)
          const a = q.a + t * w * 0.35
          const out = strip * (0.6 + 1.6 * q.lag) * q.r
          const ta = a + q.tail * out * 0.6
          const rr = q.r + out * 1.2
          x = Math.cos(ta) * rr
          z = Math.sin(ta) * rr
          y = q.y + q.tail * out * 0.25
          tmp.copy(disk).lerp(old, smooth(2, 12, t))
          b = (0.8 + 0.8 / (q.r + 0.4)) * (1 - smooth(12, 18, t) * (0.4 + 0.6 * q.lag))
        }
        b *= fade
        stars.set(i, x, y, z, tmp.r * b, tmp.g * b, tmp.b * b, (q.core ? 0.03 : 0.05) * q.z)
      }
      stars.flush(px, scl)
      for (const f of flashes) {
        const e = t - f.at
        f.g.material.opacity = e > 0 ? Math.exp(-e * 1.4) * 0.9 * fade : 0
        f.g.scale.setScalar(e > 0 ? 0.3 + 0.6 * ease(e / 0.8) : 0.001)
      }
      return 0
    },
    dispose: () => disposeAll(group),
  }
}

function disposeAll(o: THREE.Object3D) {
  o.traverse((c) => {
    if (c instanceof THREE.Mesh || c instanceof THREE.Points || c instanceof THREE.Sprite) {
      if (!(c instanceof THREE.Sprite)) c.geometry.dispose()
      const m = c.material as THREE.Material
      m.dispose()
    }
  })
}

// formation 依天體建立形成過程的演出。模型半徑 1 等於現在粒子雲的大小
// merger 是銀河系和仙女座相撞。兩個星系的中心互相吸引，恆星只受兩個中心的重力
export function merger(): Formation {
  const group = new THREE.Group()
  const M1 = 1
  const M2 = 1.5
  const M = M1 + M2
  const A2 = 2.5 * 2.5
  const SEP = 22
  const c1 = [(-SEP * M2) / M, 0, 0]
  const c2 = [(SEP * M1) / M, 0, 0]
  const v1 = [(0.25 * M2) / M, 0, (-0.22 * M2) / M]
  const v2 = [(-0.25 * M1) / M, 0, (0.22 * M1) / M]
  const weak = (navigator.hardwareConcurrency ?? 8) <= 4
  const N1 = weak ? 4000 : 8000
  const N2 = weak ? 6000 : 12000
  const N = N1 + N2
  const cloud = new Cloud(N)
  const p = new Float32Array(N * 3)
  const v = new Float32Array(N * 3)
  const goal = new Float32Array(N * 3)
  const pull = new Float32Array(N)
  let settled = false
  const settle = () => {
    settled = true
    const rad = new Float32Array(N)
    for (let i = 0; i < N; i++) rad[i] = Math.hypot(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!)
    const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => rad[a]! - rad[b]!)
    order.forEach((i, k) => {
      const u = ((k + 0.5) / N) * 0.97
      const pr = Math.min(3.2 / Math.sqrt(Math.pow(u, -2 / 3) - 1), rad[i]!)
      const own = smooth(0.4, 0.6, k / N)
      const t = Math.random() * Math.PI * 2
      const c = 2 * Math.random() - 1
      const h = Math.sqrt(1 - c * c)
      const d = Math.max(rad[i]!, 1e-6)
      const dx = h * Math.cos(t) + (p[i * 3]! / d - h * Math.cos(t)) * own
      const dy = c + (p[i * 3 + 1]! / d - c) * own
      const dz = h * Math.sin(t) + (p[i * 3 + 2]! / d - h * Math.sin(t)) * own
      const s = pr / Math.max(Math.hypot(dx, dy, dz), 1e-6)
      goal[i * 3] = dx * s
      goal[i * 3 + 1] = dy * s * 0.62
      goal[i * 3 + 2] = dz * s * 0.82
      pull[i] = 1 - smooth(0.55, 0.8, k / N)
    })
  }
  const base = new Float32Array(N * 3)
  const young = new Uint8Array(N)
  const size = new Float32Array(N)
  const spin = (k: number, r: number) => Math.sqrt((k * r * r) / Math.pow(r * r + A2, 1.5))
  const disk = (
    from: number,
    n: number,
    c: number[],
    cv: number[],
    nrm: THREE.Vector3,
    R: number,
    k: number,
    shape: Shape,
  ) => {
    const n0 = nrm.clone().normalize()
    const e1 = new THREE.Vector3(1, 0, 0).cross(n0).normalize()
    const e2 = n0.clone().cross(e1)
    const w = new THREE.Vector3()
    const gc = galaxyCloud(shape, n)
    for (let i = from; i < from + n; i++) {
      const q = (i - from) * 3
      const lx = gc.pos[q]! * R
      const ly = gc.pos[q + 1]! * R
      const lz = -gc.pos[q + 2]! * R
      w.copy(e1).multiplyScalar(lx).addScaledVector(e2, lz).addScaledVector(n0, ly)
      const r = Math.hypot(lx, lz)
      p[i * 3] = c[0]! + w.x
      p[i * 3 + 1] = c[1]! + w.y
      p[i * 3 + 2] = c[2]! + w.z
      const s = spin(k, Math.max(r, 0.05))
      const t = n0.clone().cross(w.clone().addScaledVector(n0, -ly))
      if (t.lengthSq() > 0) t.setLength(s)
      v[i * 3] = cv[0]! + t.x
      v[i * 3 + 1] = cv[1]! + t.y
      v[i * 3 + 2] = cv[2]! + t.z
      const cr = gc.col[q]!
      const cg = gc.col[q + 1]!
      const cb = gc.col[q + 2]!
      young[i] = cb > cr || (cr > 0.8 * cb && cg < cr * 0.7) ? 1 : 0
      const bright = Math.random() < 0.03 ? 2.2 : 1
      const b = (0.7 + Math.random() * 0.5) * bright * 1.3
      base[i * 3] = cr * b
      base[i * 3 + 1] = cg * b
      base[i * 3 + 2] = cb * b
      size[i] = 0.11 * gc.size[q / 3]! * (bright > 1 ? 2.2 : 0.6 + Math.random() * 0.7)
    }
  }
  const mwShape: Shape = { type: 'spiral', r: 5e4, incl: 0, pa: 0, pitch: 0.22, bar: 0.28 }
  disk(0, N1, c1, v1, new THREE.Vector3(0.3, -1, 0.2), 5, M1, mwShape)
  disk(N1, N2, c2, v2, new THREE.Vector3(-0.5, -0.8, 0.4), 7.6, M2, GROUP_OBJECT.get('m31')!.shape!)
  group.add(cloud.points)
  const haloTex = canvas((g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    r.addColorStop(0, 'rgba(255,236,200,1)')
    r.addColorStop(0.12, 'rgba(255,225,180,0.55)')
    r.addColorStop(0.45, 'rgba(170,190,255,0.16)')
    r.addColorStop(1, 'rgba(150,170,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 256, 256)
  })
  const halos = [
    [new THREE.Vector3(0.3, -1, 0.2), 5],
    [new THREE.Vector3(-0.5, -0.8, 0.4), 7.6],
  ].map(([n, R]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    )
    m.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      (n as THREE.Vector3).clone().normalize(),
    )
    m.scale.setScalar((R as number) * 2.4)
    group.add(m)
    return m
  })
  const burst = [sprite('glow', '#ff8fb0'), sprite('glow', '#ff8fb0')]
  const cores = [sprite('glow', '#fff1d6'), sprite('glow', '#fff1d6')]
  for (const s of [...burst, ...cores]) group.add(s)

  let simT = 0
  let steps = 0
  const DT = 0.05
  const SNAP = 200
  const snaps = new Map<number, { p: Float32Array; v: Float32Array; c: number[] }>()
  const save = () => {
    if (snaps.has(steps)) return
    snaps.set(steps, { p: p.slice(), v: v.slice(), c: [...c1, ...c2, ...v1, ...v2] })
  }
  const rewind = (goalT: number) => {
    const at = Math.floor(goalT / DT / SNAP) * SNAP
    let k = at
    while (k > 0 && !snaps.has(k)) k -= SNAP
    const sn = snaps.get(k)
    if (!sn) return
    p.set(sn.p)
    v.set(sn.v)
    for (let i = 0; i < 3; i++) {
      c1[i] = sn.c[i]!
      c2[i] = sn.c[3 + i]!
      v1[i] = sn.c[6 + i]!
      v2[i] = sn.c[9 + i]!
    }
    steps = k
    simT = k * DT
  }
  const step = () => {
    const dx = c2[0]! - c1[0]!
    const dy = c2[1]! - c1[1]!
    const dz = c2[2]! - c1[2]!
    const r = Math.sqrt(dx * dx + dy * dy + dz * dz)
    const f = 1 / Math.pow(r * r + A2, 1.5)
    const df = 0.4 * Math.exp(-((r / 3.2) ** 2))
    const rel = [v2[0]! - v1[0]!, v2[1]! - v1[1]!, v2[2]! - v1[2]!]
    const d = [dx, dy, dz]
    for (let k = 0; k < 3; k++) {
      v1[k]! += (M2 * d[k]! * f + (df * rel[k]! * M2) / M) * DT
      v2[k]! += (-M1 * d[k]! * f - (df * rel[k]! * M1) / M) * DT
    }
    for (let i = 0; i < N; i++) {
      const j = i * 3
      let ax = 0
      let ay = 0
      let az = 0
      for (const [c, m] of [
        [c1, M1],
        [c2, M2],
      ] as const) {
        const x = p[j]! - c[0]!
        const y = p[j + 1]! - c[1]!
        const z = p[j + 2]! - c[2]!
        const q = m / Math.pow(x * x + y * y + z * z + A2, 1.5)
        ax -= x * q
        ay -= y * q
        az -= z * q
      }
      v[j]! += ax * DT
      v[j + 1]! += ay * DT
      v[j + 2]! += az * DT
      p[j]! += v[j]! * DT
      p[j + 1]! += v[j + 1]! * DT
      p[j + 2]! += v[j + 2]! * DT
    }
    for (let k = 0; k < 3; k++) {
      c1[k]! += v1[k]! * DT
      c2[k]! += v2[k]! * DT
    }
    steps++
    simT = steps * DT
    if (steps % SNAP === 0) save()
  }
  const KEYS = [
    [0, 0],
    [1.5, 0],
    [7, 54],
    [13, 106],
    [17.5, 165],
    [19.5, 205],
    [26, 260],
    [32, 300],
  ]
  const target = (sec: number) => {
    for (let i = 1; i < KEYS.length; i++) {
      const [a, ta] = KEYS[i - 1]!
      const [b, tb] = KEYS[i]!
      if (sec <= b!) return ta! + ((tb! - ta!) * (sec - a!)) / (b! - a!)
    }
    return KEYS[KEYS.length - 1]![1]!
  }
  const VIEW = [
    [0, 50],
    [7, 38],
    [13, 56],
    [19, 42],
    [26, 30],
  ]
  return {
    group,
    length: 32,
    fadeIn: [99, 100],
    view: (sec) => {
      for (let i = 1; i < VIEW.length; i++) {
        const [a, da] = VIEW[i - 1]!
        const [b, db] = VIEW[i]!
        if (sec <= b!) return da! + (db! - da!) * smooth(a!, b!, sec)
      }
      return 30
    },
    update(sec, px, scl) {
      const goalT = target(sec)
      if (steps === 0) save()
      if (goalT < simT - DT / 2) rewind(goalT)
      const until = performance.now() + 12
      let n = 0
      while (simT + DT <= goalT + 1e-9 && (n < 2 || performance.now() < until)) {
        step()
        n++
      }
      if (!settled && sec >= 19) settle()
      if (settled && sec < 19) settled = false
      const w = smooth(19, 26, sec)
      const old = smooth(17, 26, sec)
      const fade = smooth(0, 1.2, sec)
      for (let i = 0; i < N; i++) {
        const j = i * 3
        const k = settled ? w * pull[i]! : 0
        const x = p[j]! + (goal[j]! - p[j]!) * k
        const y = p[j + 1]! + (goal[j + 1]! - p[j + 1]!) * k
        const z = p[j + 2]! + (goal[j + 2]! - p[j + 2]!) * k
        let r = base[j]!
        let g = base[j + 1]!
        let b = base[j + 2]!
        if (young[i]) {
          r += (0.9 * 0.8 - r) * old
          g += (0.76 * 0.8 - g) * old
          b += (0.58 * 0.8 - b) * old
        }
        cloud.set(i, x, y, z, r * fade, g * fade, b * fade, size[i]! * (1 + k * 0.4))
      }
      cloud.flush(px, scl)
      const near = Math.exp(-(((c2[0]! - c1[0]!) ** 2 + (c2[2]! - c1[2]!) ** 2) / 60))
      const one = smooth(18.5, 20, sec)
      for (const [k, c] of [c1, c2].entries()) {
        const cx = c[0]! * (1 - w)
        const cy = c[1]! * (1 - w)
        const cz = c[2]! * (1 - w)
        cores[k]!.position.set(cx, cy, cz)
        cores[k]!.scale.setScalar(k ? 4.5 : 3.5)
        ;(cores[k]!.material as THREE.SpriteMaterial).opacity =
          fade * (k ? 0.55 : 0.5) * (k ? 1 : 1 - one)
        halos[k]!.position.set(cx, cy, cz)
        ;(halos[k]!.material as THREE.MeshBasicMaterial).opacity =
          fade * 0.32 * (1 - smooth(6, 10, sec))
        burst[k]!.position.set(cx, cy, cz)
        burst[k]!.scale.setScalar(7)
        ;(burst[k]!.material as THREE.SpriteMaterial).opacity = near * 0.35 * (1 - w)
      }
      return 0
    },
    dispose() {
      cloud.geo.dispose()
      cloud.mat.dispose()
      for (const s of [...burst, ...cores]) (s.material as THREE.Material).dispose()
      for (const h of halos) {
        h.geometry.dispose()
        ;(h.material as THREE.Material).dispose()
      }
      haloTex.dispose()
    },
  }
}

// planetary 是像太陽的恆星晚年：膨脹成紅巨星，外層一圈圈吹散，留下白矮星照亮行星狀星雲
function planetary(): Formation {
  const group = new THREE.Group()
  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      pull: { value: new THREE.Vector3(0, 0, 0) },
      stretch: { value: 0 },
      base: { value: new THREE.Color('#ff9a2e') },
      bright: { value: new THREE.Color('#fff2c4') },
    },
    vertexShader: STAR_VS,
    fragmentShader: STAR_FS,
  })
  const star = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), starMat)
  const starGlow = sprite('glow', '#ffb060')
  const dwarf = sprite('glow', '#e6f0ff')
  const uv = sprite('glow', '#7fe6ff')
  const SH = 5
  const PER = 4200
  const N = SH * PER
  const cloud = new Cloud(N)
  const parts: { d: THREE.Vector3; sh: number; j: number; z: number }[] = []
  for (let i = 0; i < N; i++) {
    let d = new THREE.Vector3(gauss(), gauss(), gauss()).normalize()
    while (Math.abs(d.y) > 0.55 && Math.random() < 0.7)
      d = new THREE.Vector3(gauss(), gauss(), gauss()).normalize()
    parts.push({ d, sh: Math.floor(i / PER), j: Math.random(), z: 0.6 + Math.random() * 0.8 })
  }
  group.add(uv, cloud.points, starGlow, star, dwarf)
  const yellow = new THREE.Color('#ffe08a')
  const red = new THREE.Color('#ff7a3a')
  const dust = new THREE.Color('#ff9a5a')
  const teal = new THREE.Color('#5fe0d0')
  const green = new THREE.Color('#b8f0a0')
  const rim = new THREE.Color('#ff4a5a')
  const tmp = new THREE.Color()
  const T = 22
  const R0 = 0.05
  const t0 = (k: number) => 7 + k * 1.1
  return {
    group,
    length: T,
    fadeIn: [T, T + 1],
    view: (t) => 0.9 + 2.8 * ease((t - 2.5) / 10),
    update(t, px, scl) {
      starMat.uniforms.time!.value = t * 2
      const swell = smooth(2.5, 7, t)
      const strip = smooth(7.5, 13, t)
      const pulse = 1 + 0.06 * swell * (1 - strip) * Math.sin(t * 5)
      const r = (R0 + 0.28 * swell) * (1 - 0.96 * strip) * pulse
      star.scale.setScalar(Math.max(0.004, r))
      starMat.uniforms.base!.value.copy(yellow).lerp(red, swell)
      starMat.uniforms.bright!.value.set('#fff2c4').lerp(new THREE.Color('#ffc080'), swell)
      star.visible = strip < 0.98
      starGlow.material.opacity = 0.6 * (1 - strip)
      starGlow.scale.setScalar(r * 5 + 0.05)
      const wd = smooth(12, 13.5, t)
      dwarf.material.opacity = wd
      dwarf.scale.setScalar(0.12)
      const ion = smooth(13.5, 17, t)
      uv.material.opacity = 0.35 * ion
      uv.scale.setScalar(1.6)
      for (let i = 0; i < N; i++) {
        const p = parts[i]!
        const a = t - t0(p.sh)
        if (a <= 0) {
          cloud.set(i, 0, 0, 0, 0, 0, 0, 0)
          continue
        }
        const rr = (0.2 + 0.85 * (1 - Math.exp(-a / 4))) * (0.92 + 0.16 * p.j)
        const squash = 1 - 0.35 * Math.abs(p.d.y)
        const f = 1 - p.sh / (SH - 1)
        tmp.copy(dust)
        if (ion > 0) {
          const c =
            f < 0.5
              ? tmp.copy(teal).lerp(green, f / 0.5)
              : tmp.copy(green).lerp(rim, (f - 0.5) / 0.5)
          tmp.copy(dust).lerp(c, ion)
        }
        const b = Math.min(1, a * 2) * (0.3 + 0.7 * ion) * (f > 0.7 ? 0.85 : 1.1)
        cloud.set(
          i,
          p.d.x * rr * squash,
          p.d.y * rr * 0.85,
          p.d.z * rr * squash,
          tmp.r * b * 0.45,
          tmp.g * b * 0.45,
          tmp.b * b * 0.45,
          0.018 * p.z,
        )
      }
      cloud.flush(px, scl)
      return 0
    },
    dispose: () => disposeAll(group),
  }
}

// FORM_R 是沒有雲氣模型的天體播放動畫時的大小，單位是千光年
export const FORM_R: Record<string, number> = {
  betelgeuse: 0.006,
  ring: 0.004,
  helix: 0.004,
}

export function formation(id: string): Formation | null {
  if (id === 'crab' || id === 'betelgeuse') return supernova()
  if (id === 'ring' || id === 'helix') return planetary()
  if (id === 'pleiades') return starBirth('open', 9, '#7fa6ff', 'drift')
  if (id === 'orion') return starBirth('nebula', 12, '#ff5f86', 'blister')
  if (id === 'carina') return starBirth('nebula', 18, '#ff6a4f', 'eruption')
  if (id === 'eagle') return starBirth('nebula', 10, '#ffb070', 'pillars')
  if (id === 'omegacen') return dwarfCore()
  if (id === 'm13') return starBirth('globular', 30, '#ffd09a', 'second')
  return null
}
