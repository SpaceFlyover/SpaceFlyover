// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import dataUrl from '../assets/lani/lani.bin?url'
import { m87, type SpaceModel } from './blackHole'
import { locale, t } from '../i18n'
import { bigNum, num } from '../i18n/units'
import { LANI_OBJECT, LANI_OBJECTS, LY_PER_UNIT, laniPos, laniRaDec } from './laniObjects'
import { photoLink } from './photoLinks'

// 星系：2MASS 紅移巡天，Huchra 等人 2012。流線和邊界：Cosmicflows-4，Courtois 等人 2023、Dupuy 和 Courtois 2023
// 單位是 Mpc/h，xz 是超星系平面

export interface LaniLabel {
  id?: string
  name: string
  note?: string
  pos: THREE.Vector3
  big?: boolean
  rank?: number
}

const GAL_VS = `
attribute vec3 color;
attribute float size;
varying vec3 vColor;
uniform float px;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float s = max(size * px, 1.5);
  vColor = color * min(1.0, s / 1.5);
  gl_PointSize = s;
  gl_Position = projectionMatrix * mv;
}`
const GAL_FS = `
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.1, d);
  gl_FragColor = vec4(vColor * a, a);
}`
const FLOW_VS = `
attribute float u;
varying float vU;
void main() {
  vU = u;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`
const FLOW_FS = `
uniform float time;
uniform float alpha;
varying float vU;
void main() {
  float k = fract(vU * 0.04 - time * 0.35);
  float a = alpha * (0.25 + 0.75 * smoothstep(0.75, 1.0, k));
  gl_FragColor = vec4(vec3(0.75, 0.88, 1.0) * a, a);
}`
const SHELL_VS = `
varying vec3 vN;
varying vec3 vV;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`
const SHELL_FS = `
uniform float alpha;
varying vec3 vN;
varying vec3 vV;
void main() {
  float rim = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float a = alpha * (0.15 + 0.85 * pow(rim, 3.0));
  gl_FragColor = vec4(vec3(1.0, 0.62, 0.3) * a, a);
}`

export function lyText(ly: number) {
  if (ly >= 1e10) return t('{n} 光年', { n: bigNum(ly, locale.value === 'en' ? 1 : 0) })
  if (ly >= 1e8) return t('{n} 光年', { n: bigNum(ly, 1) })
  return t('{n} 光年', { n: bigNum(Math.round(ly / 1e6) * 1e6, 0) })
}

export interface LaniLayers {
  galaxies: boolean
  flow: boolean
  shell: boolean
}

// 載入後的星系資料，給點選和介紹面板用
export const GALAXIES = {
  n: 0,
  pos: new Float32Array(0),
  base: new Float32Array(0),
  vel: new Float32Array(0),
  inside: new Uint8Array(0),
  ks: new Float32Array(0),
}

// 每秒 1 公里走 10 億年是 1.0227e-3 Mpc，換成 Mpc/h
// 黑洞模型在場景裡放大的倍數，一個模型單位是幾 Mpc/h
const HOLE_SCALE = 0.1
const HOLE_TILT = new THREE.Vector3(1, 0.35, 0.25)
const KMS_GYR = 1.0227e-3 * 0.75

const PLACE = new Map<string, THREE.Vector3>()

// 每個星系團在 2MRS 裡的成員
export const MEMBERS = new Map<string, number[]>()

export function laniGalaxy(i: number) {
  if (!(i >= 0 && i < GALAXIES.n)) return null
  const p = GALAXIES.pos
  const b = GALAXIES.base
  return {
    pos: new THREE.Vector3(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!),
    now: new THREE.Vector3(b[i * 3]!, b[i * 3 + 1]!, b[i * 3 + 2]!),
    inside: GALAXIES.inside[i] === 1,
    ks: GALAXIES.ks[i]!,
  }
}

export function laniSpot(id: string) {
  if (id.startsWith('g:')) return laniGalaxy(Number(id.slice(2)))?.pos ?? null
  const o = LANI_OBJECT.get(id)
  return o ? (PLACE.get(id)?.clone() ?? laniPos(o)) : null
}

// pickGalaxy 回傳螢幕上離 (x, y) 最近的星系，toScreen 回傳 null 表示不在畫面內
export function pickGalaxy(
  x: number,
  y: number,
  max: number,
  toScreen: (v: THREE.Vector3) => { x: number; y: number } | null,
) {
  const v = new THREE.Vector3()
  const p = GALAXIES.pos
  let best = -1
  let bestD = max
  for (let i = 0; i < GALAXIES.n; i++) {
    v.set(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!)
    const s = toScreen(v)
    if (!s) continue
    const d = Math.hypot(s.x - x, s.y - y)
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return best
}

let glowTex: THREE.Texture | null = null
function glowTexture() {
  if (glowTex) return glowTex
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.25, 'rgba(255,255,255,0.35)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  glowTex = new THREE.CanvasTexture(c)
  return glowTex
}

const PHOTOS = import.meta.glob('../assets/lani/photo-*.webp', {
  eager: true,
  import: 'default',
}) as Record<string, string>

export function laniPhotos(id: string) {
  return (LANI_OBJECT.get(id)?.photos ?? []).flatMap((p) => {
    const url = PHOTOS[`../assets/lani/photo-${p.file}.webp`]
    return url
      ? [{ url, credit: p.credit, caption: p.caption, by: p.by, link: photoLink('lani', p.file) }]
      : []
  })
}

const sg = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y)

export class Laniakea {
  group = new THREE.Group()
  labels: LaniLabel[]
  private flow: THREE.ShaderMaterial | null = null
  private loaded = false
  private ring: THREE.Sprite
  private selected: string | null = null
  private on: LaniLayers = { galaxies: true, flow: true, shell: true }
  private parts: { gal: THREE.Points; flow: THREE.LineSegments; shell: THREE.Mesh } | null = null
  private glows = new Map<string, THREE.Sprite>()
  private lit: THREE.Points | null = null
  private years = 0
  private placeVel = new Map<string, THREE.Vector3>()
  private holes = new Map<string, SpaceModel>()

  constructor() {
    this.labels = LANI_OBJECTS.map((o) => ({
      id: o.id,
      name: o.name,
      get note() {
        return o.cz ? lyText(laniPos(o).length() * LY_PER_UNIT) : undefined
      },
      pos: laniPos(o),
      big: o.id === 'mw',
      rank: o.rank,
    }))
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')!
    g.strokeStyle = '#fff'
    g.lineWidth = 3
    g.beginPath()
    g.arc(32, 32, 26, 0, Math.PI * 2)
    g.stroke()
    this.ring = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(c),
        sizeAttenuation: false,
        depthTest: false,
        transparent: true,
      }),
    )
    this.ring.scale.setScalar(0.035)
    this.ring.visible = false
    this.ring.renderOrder = 10
    this.group.add(this.ring)
    const tex = glowTexture()
    for (const o of LANI_OBJECTS) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          color: o.color,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      )
      sp.position.copy(laniPos(o))
      sp.scale.setScalar(o.r * 5)
      this.glows.set(o.id, sp)
      if (o.id === 'm87') {
        const m = m87(HOLE_TILT)
        m.group.position.copy(laniPos(o))
        m.group.scale.setScalar(HOLE_SCALE)
        this.holes.set(o.id, m)
        this.group.add(m.group)
        continue
      }
      this.group.add(sp)
    }
  }

  setLayers(on: LaniLayers) {
    this.on = { ...on }
    if (this.parts) {
      this.parts.gal.visible = on.galaxies
      this.parts.flow.visible = on.flow
      this.parts.shell.visible = on.shell
    }
  }

  select(id: string | null) {
    this.selected = id
    const galaxy = !!id?.startsWith('g:')
    const p = id && galaxy ? laniSpot(id) : null
    this.ring.visible = !!p
    if (p) this.ring.position.copy(p)
    for (const [k, g] of this.glows) g.material.opacity = k === id ? 0.95 : 0.55
    this.showMembers(id && !galaxy ? (MEMBERS.get(id) ?? []) : [])
  }

  isHole(id: string) {
    return this.holes.has(id)
  }

  // holeView 是看黑洞的方向，從吸積盤側面稍微往上
  holeView(from: THREE.Vector3) {
    const n = HOLE_TILT.clone().normalize()
    const side = from.clone().addScaledVector(n, -from.dot(n))
    if (side.lengthSq() < 1e-6) side.set(0, 1, 0).cross(n)
    return side.normalize().addScaledVector(n, 0.35).normalize()
  }

  // 選中地點時鏡頭要停的距離
  viewDistance(id: string) {
    if (id.startsWith('g:')) return 12
    if (this.holes.has(id)) return HOLE_SCALE * 50
    const o = LANI_OBJECT.get(id)
    return o ? Math.max(14, o.r * 9) : 30
  }

  private showMembers(list: number[]) {
    if (this.lit) {
      this.group.remove(this.lit)
      this.lit.geometry.dispose()
      ;(this.lit.material as THREE.Material).dispose()
      this.lit = null
    }
    if (!list.length) return
    const p = GALAXIES.pos
    const pos = new Float32Array(list.length * 3)
    list.forEach((i, k) => pos.set([p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!], k * 3))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    this.lit = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: '#fff4e0',
        size: 4,
        sizeAttenuation: false,
        map: glowTexture(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    this.lit.frustumCulled = false
    this.group.add(this.lit)
  }

  private findMembers() {
    const p = GALAXIES.pos
    const v = new THREE.Vector3()
    for (const o of LANI_OBJECTS) {
      if (o.id === 'mw' || o.id === 'ga' || o.id === 'm87' || o.single) continue
      const c = laniPos(o)
      const los = c.clone().normalize()
      const radial = o.r > 5 ? o.r : o.r * 4
      const list: number[] = []
      for (let i = 0; i < GALAXIES.n; i++) {
        v.set(p[i * 3]! - c.x, p[i * 3 + 1]! - c.y, p[i * 3 + 2]! - c.z)
        const along = v.dot(los)
        const across = Math.sqrt(Math.max(0, v.lengthSq() - along * along))
        if (across < o.r && Math.abs(along) < radial) list.push(i)
      }
      MEMBERS.set(o.id, list)
    }
  }

  // setTime 依現在的流速推估 gyr 個十億年後的位置
  setTime(gyr: number) {
    this.years = gyr
    this.applyTime()
  }

  private applyTime() {
    const t = this.years * KMS_GYR
    const { n, pos, base, vel } = GALAXIES
    if (this.parts && vel.length === n * 3) {
      for (let i = 0; i < n * 3; i++) pos[i] = base[i]! + vel[i]! * t
      this.parts.gal.geometry.getAttribute('position').needsUpdate = true
    }
    for (const o of LANI_OBJECTS) {
      const p = laniPos(o).addScaledVector(this.placeVel.get(o.id) ?? new THREE.Vector3(), t)
      PLACE.set(o.id, p)
      this.glows.get(o.id)?.position.copy(p)
      this.holes.get(o.id)?.group.position.copy(p)
      this.labels.find((l) => l.id === o.id)?.pos.copy(p)
    }
    this.select(this.selected)
  }

  private findPlaceVel() {
    const { n, base, vel } = GALAXIES
    if (vel.length !== n * 3) return
    for (const o of LANI_OBJECTS) {
      let list = MEMBERS.get(o.id) ?? []
      if (!list.length) {
        const c = laniPos(o)
        const r2 = Math.max(o.r, 3) ** 2
        list = []
        for (let i = 0; i < n; i++) {
          const dx = base[i * 3]! - c.x
          const dy = base[i * 3 + 1]! - c.y
          const dz = base[i * 3 + 2]! - c.z
          if (dx * dx + dy * dy + dz * dz < r2) list.push(i)
        }
      }
      const v = new THREE.Vector3()
      for (const i of list) v.add(new THREE.Vector3(vel[i * 3]!, vel[i * 3 + 1]!, vel[i * 3 + 2]!))
      if (list.length) v.divideScalar(list.length)
      this.placeVel.set(o.id, v)
    }
  }

  memberCount(id: string) {
    return MEMBERS.get(id)?.length ?? 0
  }

  galaxiesOn() {
    return this.on.galaxies && GALAXIES.n > 0
  }

  load() {
    if (this.loaded) return
    this.loaded = true
    void fetch(dataUrl)
      .then((r) => r.arrayBuffer())
      .then((b) => this.build(new DataView(b)))
  }

  private build(d: DataView) {
    const [nGal, nPts, nLines, nVerts, nTris] = [0, 1, 2, 3, 4].map((i) => d.getUint32(i * 4, true))
    let o = 20
    const i16 = (at: number) => d.getInt16(at, true) / 100

    const pos = new Float32Array(nGal! * 3)
    const flags = new Uint8Array(nGal!)
    const mags = new Float32Array(nGal!)
    const col = new Float32Array(nGal! * 3)
    const size = new Float32Array(nGal!)
    const inC = new THREE.Color('#ffd9a8')
    const outC = new THREE.Color('#6f84b8')
    for (let i = 0; i < nGal!; i++, o += 8) {
      const v = sg(i16(o), i16(o + 2), i16(o + 4))
      pos.set([v.x, v.y, v.z], i * 3)
      const inside = d.getUint8(o + 6) === 1
      const ks = d.getUint8(o + 7) / 10
      flags[i] = inside ? 1 : 0
      mags[i] = ks
      const c = inside ? inC : outC
      const b = Math.min(1, Math.max(0.35, (12.2 - ks) / 4))
      col.set([c.r * b, c.g * b, c.b * b], i * 3)
      size[i] = 1.2 + Math.max(0, 11.75 - ks) * 0.45
    }
    const gg = new THREE.BufferGeometry()
    gg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    gg.setAttribute('color', new THREE.BufferAttribute(col, 3))
    gg.setAttribute('size', new THREE.BufferAttribute(size, 1))
    const gal = new THREE.Points(
      gg,
      new THREE.ShaderMaterial({
        uniforms: { px: { value: Math.min(window.devicePixelRatio, 2) } },
        vertexShader: GAL_VS,
        fragmentShader: GAL_FS,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    gal.frustumCulled = false

    const lens: number[] = []
    for (let i = 0; i < nLines!; i++, o += 2) lens.push(d.getUint16(o, true))
    const seg: number[] = []
    const us: number[] = []
    for (const n of lens) {
      let prev: THREE.Vector3 | null = null
      let u = 0
      for (let k = 0; k < n; k++, o += 6) {
        const p = sg(i16(o), i16(o + 2), i16(o + 4))
        if (prev) {
          const u1 = u + prev.distanceTo(p)
          seg.push(prev.x, prev.y, prev.z, p.x, p.y, p.z)
          us.push(u, u1)
          u = u1
        }
        prev = p
      }
    }
    void nPts
    const fg = new THREE.BufferGeometry()
    fg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3))
    fg.setAttribute('u', new THREE.Float32BufferAttribute(us, 1))
    this.flow = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, alpha: { value: 0.7 } },
      vertexShader: FLOW_VS,
      fragmentShader: FLOW_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const flow = new THREE.LineSegments(fg, this.flow)
    flow.frustumCulled = false

    const vp: number[] = []
    for (let i = 0; i < nVerts!; i++, o += 6) {
      const v = sg(i16(o), i16(o + 2), i16(o + 4))
      vp.push(v.x, v.y, v.z)
    }
    const idx: number[] = []
    for (let i = 0; i < nTris! * 3; i++, o += 2) idx.push(d.getUint16(o, true))
    const vel = new Float32Array(d.byteLength >= o + nGal! * 6 ? nGal! * 3 : 0)
    for (let i = 0; vel.length && i < nGal!; i++, o += 6) {
      const v = sg(d.getInt16(o, true), d.getInt16(o + 2, true), d.getInt16(o + 4, true))
      vel.set([v.x, v.y, v.z], i * 3)
    }
    const sgeo = new THREE.BufferGeometry()
    sgeo.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3))
    sgeo.setIndex(idx)
    sgeo.computeVertexNormals()
    const shell = new THREE.Mesh(
      sgeo,
      new THREE.ShaderMaterial({
        uniforms: { alpha: { value: 0.4 } },
        vertexShader: SHELL_VS,
        fragmentShader: SHELL_FS,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    )

    this.group.add(shell, flow, gal)
    Object.assign(GALAXIES, { n: nGal!, pos, base: pos.slice(), vel, inside: flags, ks: mags })
    this.findMembers()
    this.findPlaceVel()
    this.parts = { gal, flow, shell }
    this.setLayers(this.on)
    this.applyTime()
  }

  tick(sec: number, camera: THREE.Camera) {
    if (this.flow) this.flow.uniforms.time!.value = sec
    for (const m of this.holes.values()) m.tick(sec, camera)
  }
}

export interface LaniItem {
  id: string
  name: string
  en: string
  kind: string
  group: string
  color: string
  facts: [string, string][]
  text: string[]
}

const where = (inside: boolean) => t(inside ? '拉尼亞凱亞裡面' : '拉尼亞凱亞外面')

export const LANI_ITEMS: LaniItem[] = LANI_OBJECTS.map((o) => ({
  id: o.id,
  name: o.name,
  en: o.en,
  kind: o.kind,
  group: o.inside ? 'in' : 'out',
  color: o.color,
  get facts(): [string, string][] {
    return [
      ...(o.cz ? [[t('距離'), lyText(laniPos(o).length() * LY_PER_UNIT)] as [string, string]] : []),
      [t('位置'), where(o.inside)],
    ]
  },
  text: [o.text],
}))

const ITEM = new Map(LANI_ITEMS.map((o) => [o.id, o]))

export function laniItem(id: string): LaniItem | null {
  if (!id.startsWith('g:')) {
    const it = ITEM.get(id)
    const n = MEMBERS.get(id)?.length
    if (!it || !n) return it ?? null
    return { ...it, facts: [...it.facts, [t('2MRS 裡的星系'), t('{n} 個', { n: num(n) })]] }
  }
  const g = laniGalaxy(Number(id.slice(2)))
  if (!g) return null
  const { ra, dec } = laniRaDec(g.now)
  const h = Math.floor(ra / 15)
  const m = Math.floor((ra / 15 - h) * 60)
  const d = Math.round(dec)
  return {
    id,
    name: t('星系'),
    en: t('赤經 {h}h {m}m · 赤緯 {d}°', {
      h,
      m: String(m).padStart(2, '0'),
      d: `${d > 0 ? '+' : ''}${d}`,
    }),
    kind: t('2MASS 紅移巡天'),
    group: id,
    color: '#ffffff',
    facts: [
      [t('距離'), lyText(g.now.length() * LY_PER_UNIT)],
      [t('位置'), where(g.inside)],
      [t('近紅外亮度'), t('{m} 等', { m: num(g.ks, 1) })],
    ],
    text: [],
  }
}
