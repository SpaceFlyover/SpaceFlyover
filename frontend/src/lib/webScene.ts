// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import dataUrl from '../assets/web/web.bin?url'
import cmbUrl from '../assets/web/cmb.webp'
import { CMB_R, SGX, SGY, SGZ, WEB_OBJECT, WEB_OBJECTS, webPos } from './webObjects'
import { lyText, type LaniLabel } from './laniScene'
import { t } from '../i18n'
import { photoLink } from './photoLinks'

// 星系和類星體：DESI DR1，DESI Collaboration 2025。類星體：Quaia，Storey-Fisher 等人 2024。
// 微波背景：WMAP 九年資料，NASA / WMAP Science Team。單位是億光年，xz 是超星系平面

const PT_VS = `
attribute vec3 color;
varying vec3 vColor;
uniform float px;
uniform float size;
uniform float near;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vColor = color * clamp(near / max(-mv.z, 1.0), 0.18, 1.0);
  gl_PointSize = size * px;
  gl_Position = projectionMatrix * mv;
}`
const PT_FS = `
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.1, d);
  gl_FragColor = vec4(vColor * a, a);
}`
const CMB_VS = `
varying vec3 vDir;
varying vec3 vN;
varying vec3 vV;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`
const CMB_FS = `
uniform sampler2D map;
uniform mat3 toGal;
uniform float inside;
varying vec3 vDir;
varying vec3 vN;
varying vec3 vV;
void main() {
  vec3 s = normalize(vec3(vDir.x, -vDir.z, vDir.y));
  vec3 g = toGal * s;
  float l = atan(g.y, g.x);
  if (l < 0.0) l += 6.2831853;
  vec2 uv = vec2(l / 6.2831853, 0.5 + asin(clamp(g.z, -1.0, 1.0)) / 3.1415927);
  vec3 c = texture2D(map, uv).rgb;
  float rim = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float a = mix(0.1 + 0.8 * pow(rim, 2.5), 0.28, inside);
  gl_FragColor = vec4(c * a, a);
}`

const sg = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y)

const SETS = [
  { color: '#ffd9a8', size: 1.5 },
  { color: '#ff9f6b', size: 1.6 },
  { color: '#8fb4ff', size: 1.8 },
  { color: '#8fb4ff', size: 1.8 },
]

export class CosmicWeb {
  group = new THREE.Group()
  labels: LaniLabel[]
  private loaded = false
  private ring: THREE.Sprite
  private cmb: THREE.ShaderMaterial
  private pts: THREE.ShaderMaterial | null = null

  constructor() {
    this.labels = WEB_OBJECTS.map((o) => {
      const p = webPos(o)
      return {
        id: o.id,
        name: o.name,
        get note() {
          return p.length() ? lyText(p.length() * 1e8) : undefined
        },
        pos: p,
        big: o.id === 'here',
        rank: o.rank,
      }
    })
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

    const toGal = new THREE.Matrix3().set(
      SGX[0],
      SGY[0],
      SGZ[0],
      SGX[1],
      SGY[1],
      SGZ[1],
      SGX[2],
      SGY[2],
      SGZ[2],
    )
    this.cmb = new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, toGal: { value: toGal }, inside: { value: 0 } },
      vertexShader: CMB_VS,
      fragmentShader: CMB_FS,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(CMB_R, 96, 48), this.cmb)
    sphere.renderOrder = -1
    sphere.frustumCulled = false
    this.group.add(sphere)
  }

  load() {
    if (this.loaded) return
    this.loaded = true
    new THREE.TextureLoader().load(cmbUrl, (t) => {
      t.colorSpace = THREE.SRGBColorSpace
      t.generateMipmaps = false
      t.minFilter = THREE.LinearFilter
      this.cmb.uniforms.map!.value = t
    })
    void fetch(dataUrl)
      .then((r) => r.arrayBuffer())
      .then((b) => this.build(new DataView(b)))
  }

  private build(d: DataView) {
    const counts = [0, 1, 2, 3].map((i) => d.getUint32(i * 4, true))
    const n = counts.reduce((a, b) => a + b, 0)
    const pos = new Float32Array(n * 3)
    const col = new Float32Array(n * 3)
    let o = 16
    let k = 0
    counts.forEach((cnt, s) => {
      const c = new THREE.Color(SETS[s]!.color)
      for (let i = 0; i < cnt; i++, k++, o += 6) {
        const v = sg(
          d.getInt16(o, true) / 60,
          d.getInt16(o + 2, true) / 60,
          d.getInt16(o + 4, true) / 60,
        )
        pos.set([v.x, v.y, v.z], k * 3)
        const b = s === 0 ? 0.55 : s === 1 ? 0.6 : 0.7
        col.set([c.r * b, c.g * b, c.b * b], k * 3)
      }
    })
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    this.pts = new THREE.ShaderMaterial({
      uniforms: {
        px: { value: Math.min(window.devicePixelRatio, 2) },
        size: { value: 1.6 },
        near: { value: 300 },
      },
      vertexShader: PT_VS,
      fragmentShader: PT_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const points = new THREE.Points(geo, this.pts)
    points.frustumCulled = false
    this.group.add(points)
  }

  select(id: string | null) {
    const p = id ? webSpot(id) : null
    this.ring.visible = !!p && id !== 'cmb' && id !== 'here'
    if (p) this.ring.position.copy(p)
  }

  viewDistance(id: string) {
    return WEB_OBJECT.get(id)?.view ?? 60
  }

  tick(camera: THREE.Camera) {
    const d = camera.position.length()
    this.cmb.uniforms.inside!.value = Math.min(1, Math.max(0, (CMB_R * 0.97 - d) / (CMB_R * 0.1)))
  }
}

export function webSpot(id: string) {
  if (id === 'cmb') return new THREE.Vector3()
  const o = WEB_OBJECT.get(id)
  return o ? webPos(o) : null
}

const PHOTOS = import.meta.glob('../assets/web/photo-*.webp', {
  eager: true,
  import: 'default',
}) as Record<string, string>

export function webPhotos(id: string) {
  return (WEB_OBJECT.get(id)?.photos ?? []).flatMap((p) => {
    const url = PHOTOS[`../assets/web/photo-${p.file}.webp`]
    return url
      ? [{ url, credit: p.credit, caption: p.caption, link: photoLink('web', p.file) }]
      : []
  })
}

export interface WebItem {
  id: string
  name: string
  en: string
  kind: string
  group: string
  color: string
  facts: [string, string][]
  text: string[]
}

export const WEB_ITEMS: WebItem[] = WEB_OBJECTS.map((o) => {
  const d = webPos(o).length()
  return {
    id: o.id,
    name: o.name,
    en: o.en,
    kind: o.kind,
    group: 'all',
    color: o.color,
    get facts(): [string, string][] {
      return [...(d ? [[t('距離'), lyText(d * 1e8)] as [string, string]] : []), ...(o.facts ?? [])]
    },
    text: [o.text],
  }
})

const ITEM = new Map(WEB_ITEMS.map((o) => [o.id, o]))

export function webItem(id: string) {
  return ITEM.get(id) ?? null
}
