// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import { smooth } from './quality'
import { legIn, poseAt, type Base } from './scaleFlight'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { feature, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import countries from 'world-atlas/countries-50m.json'
import day2k from '../assets/earth/day-2048.webp'
import day4k from '../assets/earth/day-4096.webp'
import night2k from '../assets/earth/night-2048.webp'
import { homeDistance } from './homeView'
import { watch } from 'vue'
import { locale, t } from '../i18n'

const RAD = Math.PI / 180
const EARTH_KM = 6371
const EARTH_SPIN = 7.2921159e-5
const TAIWAN_ID = '158'
const ARC_MAX = 120
const ARC_SEG = 40

export function lonLat(lon: number, lat: number, r = 1, out = new THREE.Vector3()) {
  const a = lon * RAD
  const b = lat * RAD
  return out.set(r * Math.cos(b) * Math.cos(a), r * Math.sin(b), -r * Math.cos(b) * Math.sin(a))
}

function ecefToScene(x: number, y: number, z: number, out: THREE.Vector3) {
  return out.set(x / EARTH_KM, z / EARTH_KM, -y / EARTH_KM)
}

// sunDirection 用簡化的太陽位置公式，回傳場景座標的太陽方向
function gmstAngle(t: number) {
  const d = t / 86400000 + 2440587.5 - 2451545.0
  return (280.46061837 + 360.98564736629 * d) * RAD
}

// moonPosition 用簡化的月球位置公式，回傳場景座標，單位是地球半徑
export function moonPosition(t: number, out = new THREE.Vector3()) {
  const d = t / 86400000 + 2440587.5 - 2451545.0
  const M = (134.963 + 13.064993 * d) * RAD
  const F = (93.272 + 13.22935 * d) * RAD
  const lon = (218.316 + 13.176396 * d + 6.289 * Math.sin(M)) * RAD
  const lat = 5.128 * Math.sin(F) * RAD
  const r = (385001 - 20905 * Math.cos(M)) / EARTH_KM
  const e = 23.439 * RAD
  const x = Math.cos(lat) * Math.cos(lon)
  const y = Math.cos(e) * Math.cos(lat) * Math.sin(lon) - Math.sin(e) * Math.sin(lat)
  const z = Math.sin(e) * Math.cos(lat) * Math.sin(lon) + Math.cos(e) * Math.sin(lat)
  const ra = Math.atan2(y, x)
  const dec = Math.asin(z)
  return lonLat((ra - gmstAngle(t)) / RAD, dec / RAD, r, out)
}

export type Layer =
  | 'satellites'
  | 'stations'
  | 'orbits'
  | 'stars'
  | 'constellations'
  | 'sunMoon'
  | 'dayNight'
  | 'lockSpin'
  | 'borders'
  | 'launches'
  | 'rocketBodies'
  | 'debris'
  | 'inactive'

function textSprite(text: string, north: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.font = '600 40px "Noto Sans TC", sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = north ? '#ff8a7a' : '#cfe3ff'
  g.fillText(text, 32, 34)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const COMPASS = ['北', '東', '南', '西'] as const

function sunSprite(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.12, 'rgba(255,250,235,1)')
  grad.addColorStop(0.3, 'rgba(255,220,160,0.35)')
  grad.addColorStop(1, 'rgba(255,200,120,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const MOON_VS = `
varying vec3 vNormal;
void main() {
  vNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const MOON_FS = `
uniform vec3 sun;
varying vec3 vNormal;
void main() {
  float d = max(dot(normalize(vNormal), sun), 0.0);
  gl_FragColor = vec4(vec3(0.78, 0.77, 0.74) * (0.015 + 1.1 * d), 1.0);
  #include <colorspace_fragment>
}`

export function sunDirection(t: number, out = new THREE.Vector3()) {
  const d = t / 86400000 + 2440587.5 - 2451545.0
  const g = (357.529 + 0.98560028 * d) * RAD
  const q = 280.459 + 0.98564736 * d
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD
  const e = (23.439 - 0.00000036 * d) * RAD
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))
  const dec = Math.asin(Math.sin(e) * Math.sin(L))
  const gmst = (280.46061837 + 360.98564736629 * d) * RAD
  return lonLat((ra - gmst) / RAD, dec / RAD, 1, out)
}

type Ring = number[][]

function polygons(geo: ReturnType<typeof feature>): Ring[][] {
  const out: Ring[][] = []
  for (const f of 'features' in geo ? geo.features : [geo]) {
    const gm = f.geometry
    if (gm?.type === 'Polygon') out.push(gm.coordinates)
    if (gm?.type === 'MultiPolygon') out.push(...gm.coordinates)
  }
  return out
}

function tracePolys(g: CanvasRenderingContext2D, polys: Ring[][], W: number, H: number) {
  g.beginPath()
  for (const poly of polys)
    for (const ring of poly) {
      ring.forEach(([lon, lat], k) => {
        const x = ((lon! + 180) / 360) * W
        const y = ((90 - lat!) / 180) * H
        if (k === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      })
      g.closePath()
    }
}

function traceLines(g: CanvasRenderingContext2D, lines: number[][][], W: number, H: number) {
  g.beginPath()
  for (const line of lines) {
    let px = 0
    line.forEach(([lon, lat], k) => {
      const x = ((lon! + 180) / 360) * W
      const y = ((90 - lat!) / 180) * H
      if (k === 0 || Math.abs(x - px) > W / 2) g.moveTo(x, y)
      else g.lineTo(x, y)
      px = x
    })
  }
}

// earthOverlay 畫出陸地遮罩和臺灣外框
function earthOverlay() {
  const topo = countries as unknown as Topology
  const obj = topo.objects.countries as GeometryCollection
  const all = polygons(feature(topo, obj))
  const taiwan = polygons(
    feature(topo, { ...obj, geometries: obj.geometries.filter((g) => g.id === TAIWAN_ID) }),
  )
  const borders = mesh(topo, obj, (a, b) => a !== b).coordinates

  const W = 4096
  const H = 2048
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  traceLines(g, borders, W, H)
  g.strokeStyle = 'rgba(255, 255, 255, 0.5)'
  g.lineWidth = 1.2
  g.stroke()
  tracePolys(g, taiwan, W, H)
  g.strokeStyle = 'rgba(255, 214, 140, 1)'
  g.lineWidth = 2.4
  g.stroke()

  const m = document.createElement('canvas')
  m.width = 2048
  m.height = 1024
  const mg = m.getContext('2d')!
  mg.fillStyle = '#000'
  mg.fillRect(0, 0, 2048, 1024)
  tracePolys(mg, all, 2048, 1024)
  mg.fillStyle = '#fff'
  mg.fill('evenodd')

  const overlay = new THREE.CanvasTexture(c)
  overlay.anisotropy = 8
  return { overlay, mask: new THREE.CanvasTexture(m) }
}

const NEARBY_MAX = 24
const NEARBY_PX = 10
const DOCKED = 3 / 6371

interface Landmark {
  i: number
  model: THREE.Object3D
  pos: THREE.Vector3
  vel: THREE.Vector3
}

function ringSprite(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.strokeStyle = '#ffffff'
  g.lineWidth = 6
  g.beginPath()
  g.arc(64, 64, 54, 0, Math.PI * 2)
  g.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const EARTH_VS = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const EARTH_FS = `
uniform sampler2D day;
uniform sampler2D night;
uniform sampler2D mask;
uniform sampler2D overlay;
uniform vec3 sun;
uniform float borders;
uniform float real;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 L = normalize(mix(normalize(v + vec3(0.0, 0.25, 0.0)), sun, real));
  float d = mix(0.25 + 0.75 * dot(n, L), dot(n, L), real);
  float lit = smoothstep(-0.06, 0.18, d);
  float dark = 1.0 - smoothstep(-0.2, 0.05, d);
  vec3 albedo = texture2D(day, vUv).rgb;
  float ocean = 1.0 - texture2D(mask, vUv).r;
  vec3 col = albedo * (0.015 + 1.15 * max(d, 0.0) * lit);
  vec3 lights = texture2D(night, vUv).rgb;
  float city = smoothstep(0.08, 0.45, dot(lights, vec3(0.3, 0.5, 0.2)));
  col += vec3(1.0, 0.8, 0.5) * city * dark * 1.3 * real;
  float nv = max(dot(n, v), 0.0);
  vec3 h = normalize(L + v);
  float fres = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
  float spec = pow(max(dot(n, h), 0.0), 260.0) * ocean * lit * real;
  col += vec3(1.0, 0.96, 0.9) * spec * (0.14 + 0.4 * fres);
  float haze = pow(1.0 - nv, 2.6);
  vec3 sky = mix(vec3(0.95, 0.6, 0.4), vec3(0.42, 0.66, 1.0), smoothstep(0.0, 0.3, d));
  col = mix(col, sky * lit, haze * 0.5 * smoothstep(-0.05, 0.25, d));
  vec4 ov = texture2D(overlay, vUv);
  float home = step(0.2, ov.r - ov.b);
  col = mix(col, ov.rgb * (0.4 + 0.6 * lit), ov.a * mix(borders * 0.6, 0.85, home));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`

const ATMOSPHERE_VS = `
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const ATMOSPHERE_FS = `
uniform vec3 sun;
uniform float real;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  float g = clamp(-dot(n, v) / 0.2, 0.0, 1.0);
  float d = mix(0.6, dot(n, sun), real);
  float lit = smoothstep(-0.3, 0.25, d);
  vec3 sky = mix(vec3(0.95, 0.55, 0.35), vec3(0.35, 0.62, 1.0), smoothstep(-0.05, 0.3, d));
  gl_FragColor = vec4(sky * pow(g, 3.0) * 0.8 * lit, 1.0);
}`

const POINTS_VS = `
attribute vec3 next;
attribute vec3 color;
attribute float vis;
uniform float u;
uniform float size;
uniform float k;
uniform float sel;
uniform float hideSel;
uniform float iss;
uniform float dim;
uniform float real;
uniform vec3 sun;
varying vec3 vColor;
void main() {
  float id = float(gl_VertexID);
  bool isSel = abs(id - sel) < 0.5;
  if (vis < 0.5 || (isSel && hideSel > 0.5)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vColor = vec3(0.0);
    return;
  }
  vec3 p = mix(position, next, u);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float ps = dot(p, sun);
  float shade = (real > 0.5 && ps < 0.0 && length(p - ps * sun) < 1.0) ? 0.28 : 1.0;
  float s = clamp(size * k / -mv.z, 1.6 * k, 6.0 * k);
  vColor = color * (shade < 1.0 ? 0.4 : 1.0) * dim;
  if (abs(id - iss) < 0.5) { s = max(s * 2.0, 4.5); vColor = vec3(1.0, 0.93, 0.8) * max(shade, 0.6); }
  if (isSel) { s = max(s * 2.2, 6.0); vColor = vec3(1.0); }
  gl_PointSize = max(s, 2.5);
  gl_Position = projectionMatrix * mv;
}`

const POINTS_FS = `
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.38, 0.5, d);
  if (a <= 0.0) discard;
  gl_FragColor = vec4(vColor * a, a);
}`

const STARS_VS = `
attribute float mag;
attribute vec3 tint;
uniform float scale;
varying vec3 vTint;
varying float vMag;
void main() {
  float want = max((1.3 + mag * 3.2) * scale, 1.0);
  float drawn = max(want, 3.0);
  vTint = tint * (want * want) / (drawn * drawn);
  vMag = mag;
  gl_PointSize = drawn;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const STARS_FS = `
varying vec3 vTint;
varying float vMag;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vTint * a * (0.42 + vMag * 0.9), 1.0);
}`

interface Frame {
  t: number
  buf: Float32Array
}

export type FrameSource = (t: number) => Promise<Float32Array>

export class SatGlobe {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls
  private earthMat: THREE.ShaderMaterial
  private atmoMat: THREE.ShaderMaterial
  private atmo!: THREE.Mesh
  private skyColor = new THREE.Color()
  private pointK = 1
  private points: THREE.Points
  private pointsMat: THREE.ShaderMaterial
  private posAttr: THREE.BufferAttribute
  private nextAttr: THREE.BufferAttribute
  private colorAttr: THREE.BufferAttribute
  private visAttr: THREE.BufferAttribute
  private ring: Line2
  private ringMat: LineMaterial
  private trackPast: Line2
  private trackFuture: Line2
  private trackMats: LineMaterial[]
  private footprint: THREE.LineLoop
  private nadir: THREE.Line
  private marker: THREE.Sprite
  private sunLight: THREE.DirectionalLight
  private model: THREE.Object3D | null = null
  private landmarks: Landmark[] = []
  private nearby = new Map<number, Landmark>()
  private nearbyMaker: {
    make: (i: number) => THREE.Object3D
    drop: (m: THREE.Object3D) => void
  } | null = null
  private nearbyAt = 0
  texturesReady: Promise<void>
  private starsMat: THREE.ShaderMaterial
  private stars: THREE.Points
  private figures: THREE.LineSegments
  private sky = new THREE.Group()
  private sunGlow: THREE.Sprite
  private moon: THREE.Mesh
  private moonPos = new THREE.Vector3()
  private stations = true
  private rings: THREE.LineSegments
  private arcs: THREE.LineSegments
  private arcList: { i: number; site: THREE.Vector3 }[] = []
  private arcsOn = true
  snap = false
  private ringsT = 0
  private spinLocked = true
  private ground: {
    pos: THREE.Vector3
    up: THREE.Vector3
    east: THREE.Vector3
    north: THREE.Vector3
    az: number
    el: number
    saved: { pos: THREE.Vector3; target: THREE.Vector3 }
    drag: { x: number; y: number; az: number; el: number } | null
  } | null = null
  private compass: THREE.Group
  private compassLabels: THREE.SpriteMaterial[] = []
  private stopLocale: () => void
  onGroundLook?: (az: number, el: number) => void
  private spinT = 0
  private raf = 0
  private observer: ResizeObserver
  private down: { x: number; y: number } | null = null
  private el: HTMLElement
  private n = 0
  private frames: Frame[] = []
  private shown: [Frame, Frame] | null = null
  private pending = false
  private generation = 0
  private source: FrameSource | null = null
  private pick: number | null = null
  private ringT = 0
  private following = false
  private flying = 0
  private hoverAt = 0
  private stalled = false
  private tmp = new THREE.Vector3()
  private tmp2 = new THREE.Vector3()
  private tmp3 = new THREE.Vector3()
  private satPos = new THREE.Vector3()
  private satVel = new THREE.Vector3()
  private sun = new THREE.Vector3()
  private lastSun = -Infinity
  private flyFrom = { target: new THREE.Vector3(), pos: new THREE.Vector3() }
  private flyTo = { target: new THREE.Vector3(), offset: new THREE.Vector3(), min: 1 }
  private flyStart = 0
  private flyMs = 1600
  private flyAngle = 0
  private flyAxis = new THREE.Vector3(0, 1, 0)

  step = 2000
  clock: () => number = () => Date.now()
  onPick: ((i: number | null) => void) | null = null
  onHover: ((i: number | null, x: number, y: number) => void) | null = null
  onFollowEnd: (() => void) | null = null
  onStall: ((stalled: boolean) => void) | null = null

  constructor(el: HTMLElement) {
    this.el = el
    this.renderer = new THREE.WebGLRenderer({
      antialias: smooth,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setClearColor('#000000')
    el.appendChild(this.renderer.domElement)

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 400)
    this.camera.position.copy(lonLat(121, 18, this.homeDistance()))
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.enablePan = false
    this.controls.minDistance = 1.25
    this.controls.maxDistance = 90
    this.controls.rotateSpeed = 0.45
    this.controls.zoomSpeed = 0.9
    el.addEventListener('wheel', this.smoothWheel, { capture: true, passive: false })
    this.controls.addEventListener('start', () => {
      this.flying = 0
      this.controls.minDistance = this.flyTo.min
    })

    const tex = earthOverlay()
    const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
    black.needsUpdate = true
    this.earthMat = new THREE.ShaderMaterial({
      uniforms: {
        day: { value: black },
        night: { value: black },
        mask: { value: tex.mask },
        overlay: { value: tex.overlay },
        sun: { value: this.sun },
        borders: { value: 0 },
        real: { value: 1 },
      },
      vertexShader: EARTH_VS,
      fragmentShader: EARTH_FS,
    })
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 160, 120), this.earthMat))
    const big = Math.min(screen.width, screen.height) * window.devicePixelRatio >= 1200
    const loader = new THREE.TextureLoader()
    this.texturesReady = Promise.all(
      [big ? day4k : day2k, night2k].map((url) => loader.loadAsync(url)),
    ).then(([d, n]) => {
      for (const t of [d!, n!]) {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
      }
      this.earthMat.uniforms.day!.value = d
      this.earthMat.uniforms.night!.value = n
    })

    this.atmoMat = new THREE.ShaderMaterial({
      uniforms: { sun: { value: this.sun }, real: this.earthMat.uniforms.real! },
      vertexShader: ATMOSPHERE_VS,
      fragmentShader: ATMOSPHERE_FS,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
    this.atmo = new THREE.Mesh(new THREE.SphereGeometry(1.025, 96, 64), this.atmoMat)
    this.scene.add(this.atmo)

    this.starsMat = new THREE.ShaderMaterial({
      uniforms: { scale: { value: 1 } },
      vertexShader: STARS_VS,
      fragmentShader: STARS_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.stars = new THREE.Points(new THREE.BufferGeometry(), this.starsMat)
    this.figures = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({
        color: '#7f9cc8',
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
    )
    this.figures.visible = false
    this.stars.frustumCulled = false
    this.figures.frustumCulled = false
    this.sky.add(this.stars, this.figures)
    this.scene.add(this.sky)
    void import('../assets/sky/sky.json').then((m) => this.buildSky(m.default))

    this.sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunSprite(),
        sizeAttenuation: false,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    this.sunGlow.scale.setScalar(0.09)
    this.scene.add(this.sunGlow)
    this.moon = new THREE.Mesh(
      new THREE.SphereGeometry((1737 / EARTH_KM) * 2, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: { sun: { value: this.sun } },
        vertexShader: MOON_VS,
        fragmentShader: MOON_FS,
      }),
    )
    this.scene.add(this.moon)

    this.rings = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    this.rings.frustumCulled = false
    this.rings.visible = false
    this.scene.add(this.rings)

    this.compass = new THREE.Group()
    this.compass.visible = false
    const hz: number[] = []
    for (let k = 0; k < 128; k++) {
      const a0 = (k / 128) * Math.PI * 2
      const a1 = ((k + 1) / 128) * Math.PI * 2
      hz.push(Math.cos(a0), 0, Math.sin(a0), Math.cos(a1), 0, Math.sin(a1))
    }
    const hg = new THREE.BufferGeometry()
    hg.setAttribute('position', new THREE.Float32BufferAttribute(hz, 3))
    this.compass.add(
      new THREE.LineSegments(
        hg,
        new THREE.LineBasicMaterial({
          color: '#7fb8ff',
          transparent: true,
          opacity: 0.5,
          depthTest: false,
        }),
      ),
    )
    COMPASS.forEach((label, k) => {
      const mat = new THREE.SpriteMaterial({
        map: textSprite(t(label), k === 0),
        depthTest: false,
        sizeAttenuation: false,
      })
      this.compassLabels.push(mat)
      const sp = new THREE.Sprite(mat)
      sp.scale.set(0.07, 0.07, 1)
      const a = (k * Math.PI) / 2
      sp.position.set(Math.sin(a), 0.04, -Math.cos(a))
      sp.renderOrder = 10
      this.compass.add(sp)
    })
    this.compass.renderOrder = 10
    this.scene.add(this.compass)
    this.stopLocale = watch(locale, () => {
      this.compassLabels.forEach((mat, k) => {
        mat.map?.dispose()
        mat.map = textSprite(t(COMPASS[k]!), k === 0)
      })
    })

    const ag = new THREE.BufferGeometry()
    ag.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(ARC_MAX * ARC_SEG * 6), 3),
    )
    ag.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ARC_MAX * ARC_SEG * 6), 3))
    ag.setDrawRange(0, 0)
    this.arcs = new THREE.LineSegments(
      ag,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    this.arcs.frustumCulled = false
    this.scene.add(this.arcs)

    const pg = new THREE.BufferGeometry()
    this.posAttr = new THREE.BufferAttribute(new Float32Array(3), 3)
    this.nextAttr = new THREE.BufferAttribute(new Float32Array(3), 3)
    this.colorAttr = new THREE.BufferAttribute(new Float32Array(3), 3)
    this.visAttr = new THREE.BufferAttribute(new Uint8Array(1), 1, true)
    pg.setAttribute('position', this.posAttr)
    pg.setAttribute('next', this.nextAttr)
    pg.setAttribute('color', this.colorAttr)
    pg.setAttribute('vis', this.visAttr)
    pg.setDrawRange(0, 0)
    this.pointsMat = new THREE.ShaderMaterial({
      uniforms: {
        u: { value: 0 },
        size: { value: 40 },
        k: { value: 1 },
        sel: { value: -1 },
        hideSel: { value: 0 },
        iss: { value: -1 },
        dim: { value: 1 },
        real: this.earthMat.uniforms.real!,
        sun: { value: this.sun },
      },
      vertexShader: POINTS_VS,
      fragmentShader: POINTS_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.points = new THREE.Points(pg, this.pointsMat)
    this.points.frustumCulled = false
    this.scene.add(this.points)

    this.ringMat = new LineMaterial({
      color: 0xffffff,
      linewidth: 1.2,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
    this.ring = new Line2(new LineGeometry(), this.ringMat)
    this.ring.visible = false
    this.scene.add(this.ring)

    const past = new LineMaterial({
      color: 0xffffff,
      linewidth: 1.2,
      transparent: true,
      opacity: 0.3,
      dashed: true,
      dashSize: 0.012,
      gapSize: 0.01,
      depthWrite: false,
    })
    const future = new LineMaterial({
      color: 0xffd28a,
      linewidth: 1.8,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
    this.trackMats = [past, future]
    this.trackPast = new Line2(new LineGeometry(), past)
    this.trackFuture = new Line2(new LineGeometry(), future)
    this.trackPast.visible = this.trackFuture.visible = false
    this.scene.add(this.trackPast, this.trackFuture)

    const fp = new THREE.BufferGeometry()
    fp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(128 * 3), 3))
    this.footprint = new THREE.LineLoop(
      fp,
      new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22 }),
    )
    this.footprint.visible = false
    this.footprint.frustumCulled = false
    this.scene.add(this.footprint)

    const ng = new THREE.BufferGeometry()
    ng.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3))
    this.nadir = new THREE.Line(
      ng,
      new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25 }),
    )
    this.nadir.visible = false
    this.nadir.frustumCulled = false
    this.scene.add(this.nadir)

    this.marker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: ringSprite(), depthTest: false, sizeAttenuation: false }),
    )
    this.marker.scale.setScalar(0.034)
    this.marker.visible = false
    this.marker.renderOrder = 10
    this.scene.add(this.marker)

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = 0.45
    pmrem.dispose()

    this.sunLight = new THREE.DirectionalLight('#fff7ea', 3.2)
    this.scene.add(this.sunLight, this.sunLight.target)
    this.scene.add(new THREE.AmbientLight('#9fb6d6', 0.55))

    const canvas = this.renderer.domElement
    canvas.addEventListener('pointerdown', this.handleDown)
    canvas.addEventListener('pointerup', this.handleUp)
    canvas.addEventListener('pointermove', this.handleMove)
    canvas.addEventListener('pointerleave', this.handleLeave)
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(el)
    this.resize()
    this.loop()
  }

  private resize() {
    const w = this.el.clientWidth
    const h = this.el.clientHeight
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    for (const m of [this.ringMat, ...this.trackMats]) m.resolution.set(w, h)
    this.starsMat.uniforms.scale!.value = this.renderer.getPixelRatio()
    this.pointsMat.uniforms.size!.value = (this.renderer.getPixelRatio() * h) / 60
  }

  // setCount 準備好放所有衛星的緩衝區，之後只更新內容
  setCount(n: number) {
    this.n = n
    this.posAttr = new THREE.BufferAttribute(new Float32Array(n * 3), 3)
    this.nextAttr = new THREE.BufferAttribute(new Float32Array(n * 3), 3)
    this.colorAttr = new THREE.BufferAttribute(new Float32Array(n * 3), 3)
    this.visAttr = new THREE.BufferAttribute(new Uint8Array(n).fill(255), 1, true)
    for (const a of [this.posAttr, this.nextAttr]) a.setUsage(THREE.DynamicDrawUsage)
    const g = this.points.geometry
    g.setAttribute('position', this.posAttr)
    g.setAttribute('next', this.nextAttr)
    g.setAttribute('color', this.colorAttr)
    g.setAttribute('vis', this.visAttr)
    g.setDrawRange(0, n)
    this.resetFrames()
  }

  setColors(colors: Float32Array) {
    ;(this.colorAttr.array as Float32Array).set(colors)
    this.colorAttr.needsUpdate = true
  }

  setVisible(mask: Uint8Array) {
    ;(this.visAttr.array as Uint8Array).set(mask)
    this.visAttr.needsUpdate = true
  }

  setSource(fn: FrameSource) {
    this.source = fn
    this.resetFrames()
  }

  // resetFrames 在時間跳躍或改變速度後清掉預先算好的位置
  resetFrames() {
    this.generation++
    this.frames = []
    this.pending = false
  }

  private request(t: number) {
    if (!this.source || this.pending) return
    this.pending = true
    const gen = this.generation
    this.source(t).then(
      (buf) => {
        if (gen !== this.generation) return
        this.pending = false
        if (buf.length !== this.n * 3) return
        this.frames.push({ t, buf })
      },
      () => {
        if (gen === this.generation) this.pending = false
      },
    )
  }

  private updateFrames(t: number): number {
    const f = this.frames
    if (!f.length) {
      this.request(t)
      return 0
    }
    const last = f[f.length - 1]!
    if (t < f[0]!.t - this.step || t > last.t + this.step * 4) {
      this.resetFrames()
      this.request(t)
      return 0
    }
    while (f.length > 2 && t >= f[1]!.t) f.shift()
    if (last.t < t + this.step * 3) this.request(last.t + this.step)
    const a = f[0]!
    const b = f[1] ?? a
    if (!this.shown || this.shown[0] !== a || this.shown[1] !== b) {
      ;(this.posAttr.array as Float32Array).set(a.buf)
      ;(this.nextAttr.array as Float32Array).set(b.buf)
      this.posAttr.needsUpdate = true
      this.nextAttr.needsUpdate = true
      this.shown = [a, b]
    }
    const stalled = b === a || t > b.t + 250
    if (stalled !== this.stalled) {
      this.stalled = stalled
      this.onStall?.(stalled)
    }
    if (b === a) return 0
    return Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))
  }

  private homeDistance() {
    return homeDistance(this.el.clientWidth, this.el.clientHeight)
  }

  get ready() {
    return this.shown !== null
  }

  paused = false
  driven = false
  private flyBase: Base | null = null

  // flyPose 依照縮放進度放鏡頭。往內一路降到臺灣上空
  flyPose(x: number, theta: number, kick: number, fromHere: boolean) {
    if (!this.driven) {
      if (this.following) {
        this.following = false
        this.onFollowEnd?.()
      }
      this.flying = 0
      this.driven = true
      this.controls.enabled = false
      this.camera.far = 4000
      this.camera.near = 0.01
      this.flyBase = {
        pos: fromHere ? this.camera.position.clone() : lonLat(121, 18, this.homeDistance()),
        target: new THREE.Vector3(),
        fov: this.camera.fov,
      }
    }
    const b = this.flyBase!
    const li = legIn('earth')
    const p = x < 0 ? Math.min(1, -x / li) : 0
    const focus = { target: new THREE.Vector3(), dir: lonLat(121, 23.7, 1).normalize() }
    poseAt(x, li, theta * (1 - p), b, focus, this.camera.position, this.controls.target)
    this.camera.lookAt(this.controls.target)
    this.camera.fov = b.fov + kick
    this.camera.updateProjectionMatrix()
  }

  release() {
    if (!this.driven) return
    this.driven = false
    this.camera.far = 400
    this.camera.near = 0.05
    this.camera.fov = this.flyBase?.fov ?? this.camera.fov
    this.flyBase = null
    this.camera.updateProjectionMatrix()
    this.controls.enabled = true
    this.controls.minDistance = 1.25
    this.controls.update()
  }

  private zoomGoal: number | null = null

  // smoothWheel 把滾輪縮放改成平滑拉近拉遠
  private smoothWheel = (e: WheelEvent) => {
    if (this.ground || this.driven || this.flying || !this.controls.enabled) return
    e.preventDefault()
    e.stopPropagation()
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1)
    const now = this.zoomGoal ?? this.camera.position.distanceTo(this.controls.target)
    this.zoomGoal = THREE.MathUtils.clamp(
      now * Math.exp(dy * 0.0015),
      this.controls.minDistance,
      this.controls.maxDistance,
    )
  }

  private stepZoom() {
    if (this.zoomGoal === null) return
    if (this.flying) {
      this.zoomGoal = null
      return
    }
    const off = this.camera.position.clone().sub(this.controls.target)
    const len = off.length()
    const next = len + (this.zoomGoal - len) * 0.18
    if (Math.abs(this.zoomGoal - next) < len * 1e-4) {
      off.setLength(this.zoomGoal)
      this.zoomGoal = null
    } else off.setLength(next)
    this.camera.position.copy(this.controls.target).add(off)
  }

  // fitControlSpeed 讓拖曳時地面跟著手指走，放大後不會一下轉太多
  private fitControlSpeed() {
    // 近看衛星時是繞著模型轉，不跟地面距離有關
    if (this.following) {
      this.controls.rotateSpeed = 0.45
      return
    }
    const t = this.controls.target
    const d = this.camera.position.distanceTo(t)
    const gap = t.lengthSq() < 1e-6 ? d - 1 : d
    const fov = (this.camera.fov * Math.PI) / 180
    this.controls.rotateSpeed = Math.min(0.5, Math.max(0.004, (gap * fov) / (2 * Math.PI)))
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop)
    if (this.paused) return
    const t = this.clock()
    const fu = this.updateFrames(t)
    const u = this.snap ? 0 : fu
    this.pointsMat.uniforms.u!.value = u
    this.placeArcs(u)
    if (Math.abs(t - this.lastSun) > 1000) {
      sunDirection(t, this.sun)
      this.sunLight.position.copy(this.sun).multiplyScalar(50)
      this.sunGlow.position.copy(this.sun).multiplyScalar(300)
      moonPosition(t, this.moonPos)
      this.moon.position.copy(this.moonPos)
      this.sky.rotation.y = -gmstAngle(t)
      this.lastSun = t
    }
    if (!this.ground) this.spin(t)
    if (this.ring.visible) this.ring.rotation.y = (-EARTH_SPIN * (t - this.ringT)) / 1000
    if (this.rings.visible) this.rings.rotation.y = (-EARTH_SPIN * (t - this.ringsT)) / 1000
    const has = this.placeSelected(u)
    this.placeLandmarks(u)
    this.placeNearby(u)
    if (this.following && has && !this.flying) {
      this.tmp.copy(this.satPos).sub(this.controls.target)
      this.controls.target.add(this.tmp)
      this.camera.position.add(this.tmp)
    }
    if (this.driven) {
      // 飛越時鏡頭由 flyPose 控制
    } else if (this.ground) this.aimGround()
    else {
      if (this.flying) this.stepFly()
      this.fitControlSpeed()
      this.stepZoom()
      this.controls.update()
    }
    this.renderer.render(this.scene, this.camera)
  }

  private placeSelected(u: number): boolean {
    const i = this.pick
    const s = this.shown
    let ok = false
    if (i !== null && s && i < this.n) {
      const k = i * 3
      const a = s[0].buf
      const b = s[1].buf
      this.satPos.set(
        a[k]! + (b[k]! - a[k]!) * u,
        a[k + 1]! + (b[k + 1]! - a[k + 1]!) * u,
        a[k + 2]! + (b[k + 2]! - a[k + 2]!) * u,
      )
      ok = this.satPos.lengthSq() > 0.5
      if (s[1] !== s[0])
        this.satVel.set(b[k]! - a[k]!, b[k + 1]! - a[k + 1]!, b[k + 2]! - a[k + 2]!)
    }
    const dist = this.camera.position.distanceTo(this.satPos)
    const near = !!this.model && dist < 0.9
    this.marker.visible = ok && !near
    this.footprint.visible = ok
    this.nadir.visible = ok
    if (this.model) this.model.visible = ok
    this.pointsMat.uniforms.hideSel!.value = near ? 1 : 0
    if (!ok) return false
    this.marker.position.copy(this.satPos)
    this.updateFootprint()
    if (this.model) this.placeModel()
    return true
  }

  private updateFootprint() {
    const p = this.satPos
    const lambda = Math.acos(Math.min(1, 1 / p.length()))
    const up = this.tmp.copy(p).normalize()
    const e1 = this.tmp2.set(0, 1, 0).cross(up)
    if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0)
    e1.normalize()
    const e2 = new THREE.Vector3().crossVectors(up, e1)
    const attr = this.footprint.geometry.attributes.position!
    const arr = attr.array as Float32Array
    const c = Math.cos(lambda) * 1.002
    const s = Math.sin(lambda) * 1.002
    for (let k = 0; k < 128; k++) {
      const a = (k / 128) * Math.PI * 2
      const ca = Math.cos(a) * s
      const sa = Math.sin(a) * s
      arr[k * 3] = up.x * c + e1.x * ca + e2.x * sa
      arr[k * 3 + 1] = up.y * c + e1.y * ca + e2.y * sa
      arr[k * 3 + 2] = up.z * c + e1.z * ca + e2.z * sa
    }
    attr.needsUpdate = true
    const nattr = this.nadir.geometry.attributes.position!
    ;(nattr.array as Float32Array).set([p.x, p.y, p.z, up.x * 1.002, up.y * 1.002, up.z * 1.002])
    nattr.needsUpdate = true
  }

  private placeModel() {
    this.orient(this.model!, this.satPos, this.satVel, 0.022)
  }

  private orient(
    m: THREE.Object3D,
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    far: number,
    ref?: number,
  ) {
    m.position.copy(pos)
    const up = this.tmp.copy(pos).normalize()
    const fwd = this.tmp2.copy(vel)
    fwd.addScaledVector(up, -fwd.dot(up))
    if (fwd.lengthSq() < 1e-12) fwd.set(0, 1, 0).cross(up)
    fwd.normalize()
    const side = new THREE.Vector3().crossVectors(fwd, up)
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fwd, up, side))
    m.scale.setScalar(this.modelSize(ref ?? this.camera.position.distanceTo(pos), far))
  }

  private modelSize(raw: number, far: number): number {
    const dist = Math.min(raw, 8)
    const k = THREE.MathUtils.clamp(Math.log(dist / 0.06) / Math.log(0.6 / 0.06), 0, 1)
    return dist * (0.3 + (far - 0.3) * k)
  }

  // setLandmarks 讓幾顆重要的衛星一直顯示 3D 模型
  setLandmarks(list: { i: number; model: THREE.Object3D }[]) {
    for (const l of this.landmarks) this.scene.remove(l.model)
    this.landmarks = list.map(({ i, model }) => {
      model.visible = false
      this.scene.add(model)
      return { i, model, pos: new THREE.Vector3(), vel: new THREE.Vector3() }
    })
  }

  replaceLandmark(i: number, model: THREE.Object3D) {
    const l = this.landmarks.find((x) => x.i === i)
    if (!l) return
    this.scene.remove(l.model)
    model.visible = false
    this.scene.add(model)
    l.model = model
  }

  private behindEarth(p: THREE.Vector3): boolean {
    const c = this.camera.position
    const d = this.tmp.copy(p).sub(c)
    const t = -c.dot(d) / d.lengthSq()
    if (t <= 0 || t >= 1) return false
    return this.tmp2.copy(c).addScaledVector(d, t).lengthSq() < 1
  }

  private placeLandmarks(u: number) {
    const s = this.shown
    if (!s || !this.landmarks.length) return
    const vis = this.visAttr.array as Uint8Array
    const a = s[0].buf
    const b = s[1].buf
    for (const l of this.landmarks) {
      const k = l.i * 3
      l.pos.set(
        a[k]! + (b[k]! - a[k]!) * u,
        a[k + 1]! + (b[k + 1]! - a[k + 1]!) * u,
        a[k + 2]! + (b[k + 2]! - a[k + 2]!) * u,
      )
      if (s[1] !== s[0]) l.vel.set(b[k]! - a[k]!, b[k + 1]! - a[k + 1]!, b[k + 2]! - a[k + 2]!)
      const ok = l.i < this.n && vis[l.i]! > 0 && l.pos.lengthSq() > 0.5
      l.model.visible = ok && this.stations && !(this.pick === l.i && this.model)
      if (!l.model.visible) continue
      this.orient(l.model, l.pos, l.vel, 0.022)
    }
  }

  // setNearbyMaker 設定放大時附近衛星的模型怎麼產生和回收
  setNearbyMaker(
    m: { make: (i: number) => THREE.Object3D; drop: (m: THREE.Object3D) => void } | null,
  ) {
    this.clearNearby()
    this.nearbyMaker = m
  }

  replaceNearby(i: number, model: THREE.Object3D) {
    const l = this.nearby.get(i)
    if (!l) return
    this.scene.remove(l.model)
    this.nearbyMaker?.drop(l.model)
    model.visible = false
    this.scene.add(model)
    l.model = model
  }

  hasNearby(i: number): boolean {
    return this.nearby.has(i)
  }

  private clearNearby() {
    for (const l of this.nearby.values()) {
      this.scene.remove(l.model)
      this.nearbyMaker?.drop(l.model)
    }
    this.nearby.clear()
  }

  // nearbyReach 回傳模型在畫面上大於 NEARBY_PX 像素時的最遠距離
  private nearbyReach(size: number): number {
    const px = this.el.clientHeight / 2 / Math.tan((this.camera.fov * Math.PI) / 360)
    return (size * px) / NEARBY_PX
  }

  private pickNearby(u: number, reach: number) {
    const s = this.shown!
    const cam = this.camera.position
    const vis = this.visAttr.array as Uint8Array
    const a = s[0].buf
    const b = s[1].buf
    const add2 = reach * reach
    const keep2 = (reach * 1.15) ** 2
    const skip = new Set(this.landmarks.map((l) => l.i))
    const hosts = this.landmarks.map((l) => l.pos)
    if (this.pick !== null) hosts.push(this.satPos)
    const docked = DOCKED * DOCKED
    const found: [number, number][] = []
    for (let i = 0; i < this.n; i++) {
      if (!vis[i] || i === this.pick || skip.has(i)) continue
      const k = i * 3
      const px = a[k]! + (b[k]! - a[k]!) * u
      const py = a[k + 1]! + (b[k + 1]! - a[k + 1]!) * u
      const pz = a[k + 2]! + (b[k + 2]! - a[k + 2]!) * u
      const d = (px - cam.x) ** 2 + (py - cam.y) ** 2 + (pz - cam.z) ** 2
      if (d >= (this.nearby.has(i) ? keep2 : add2)) continue
      const atHost = hosts.some((h) => (h.x - px) ** 2 + (h.y - py) ** 2 + (h.z - pz) ** 2 < docked)
      if (!atHost) found.push([d, i])
    }
    found.sort((p, q) => p[0] - q[0])
    const keep = new Set(found.slice(0, NEARBY_MAX).map((f) => f[1]))
    for (const [i, l] of this.nearby) {
      if (keep.has(i)) continue
      this.scene.remove(l.model)
      this.nearbyMaker!.drop(l.model)
      this.nearby.delete(i)
    }
    for (const i of keep) {
      if (this.nearby.has(i)) continue
      const model = this.nearbyMaker!.make(i)
      model.visible = false
      this.scene.add(model)
      this.nearby.set(i, { i, model, pos: new THREE.Vector3(), vel: new THREE.Vector3() })
    }
  }

  private placeNearby(u: number) {
    const s = this.shown
    const ref =
      this.pick !== null && this.model?.visible
        ? this.camera.position.distanceTo(this.satPos)
        : null
    if (!s || !this.nearbyMaker || ref === null) {
      if (this.nearby.size) this.clearNearby()
      return
    }
    const now = performance.now()
    if (now - this.nearbyAt > 300) {
      this.nearbyAt = now
      this.pickNearby(u, this.nearbyReach(this.modelSize(ref, 0.022)))
    }
    const a0 = s[0].buf
    const b0 = s[1].buf
    for (const l of this.nearby.values()) {
      const k = l.i * 3
      l.pos.set(
        a0[k]! + (b0[k]! - a0[k]!) * u,
        a0[k + 1]! + (b0[k + 1]! - a0[k + 1]!) * u,
        a0[k + 2]! + (b0[k + 2]! - a0[k + 2]!) * u,
      )
      if (s[1] !== s[0])
        l.vel.set(b0[k]! - a0[k]!, b0[k + 1]! - a0[k + 1]!, b0[k + 2]! - a0[k + 2]!)
      l.model.visible = l.pos.lengthSq() > 0.5 && !this.behindEarth(l.pos)
      if (l.model.visible) this.orient(l.model, l.pos, l.vel, 0.022, ref)
    }
  }

  // select 選取一顆衛星，null 表示取消
  select(i: number | null) {
    this.pick = i
    this.pointsMat.uniforms.sel!.value = i ?? -1
    this.pointsMat.uniforms.dim!.value = i === null ? 1 : 0.6
    if (i === null) {
      this.setRing(null, 0)
      this.setTrack(null, 0)
      this.setModel(null)
      if (this.following) this.follow(false)
    }
  }

  setModel(m: THREE.Object3D | null) {
    if (this.model) this.scene.remove(this.model)
    this.model = m
    if (m) {
      m.visible = false
      this.scene.add(m)
    }
  }

  setRing(xyz: Float32Array | null, t: number) {
    this.ring.visible = !!xyz && xyz.length > 6
    if (!xyz || !this.ring.visible) return
    const pts = new Float32Array(xyz.length)
    for (let i = 0; i < xyz.length; i += 3) {
      ecefToScene(xyz[i]!, xyz[i + 1]!, xyz[i + 2]!, this.tmp)
      pts[i] = this.tmp.x
      pts[i + 1] = this.tmp.y
      pts[i + 2] = this.tmp.z
    }
    this.ring.geometry.dispose()
    const g = new LineGeometry()
    g.setPositions(pts)
    this.ring.geometry = g
    this.ring.rotation.y = 0
    this.ringT = t
  }

  setTrack(pts: Float32Array | null, split: number) {
    const total = pts ? pts.length / 3 : 0
    this.trackPast.visible = total > 2 && split > 1
    this.trackFuture.visible = total > 2 && total - split > 1
    if (!pts || total <= 2) return
    const set = (line: Line2, arr: Float32Array) => {
      line.geometry.dispose()
      const g = new LineGeometry()
      if (arr.length >= 6) g.setPositions(arr)
      line.geometry = g
      line.computeLineDistances()
    }
    set(this.trackPast, pts.slice(0, (split + 1) * 3))
    set(this.trackFuture, pts.slice(Math.max(0, split - 1) * 3))
  }

  setBorders(on: boolean) {
    this.earthMat.uniforms.borders!.value = on ? 1 : 0
  }

  setLayer(layer: Layer, on: boolean) {
    switch (layer) {
      case 'stations':
        this.stations = on
        break
      case 'orbits':
        if (!on) this.setRings(null, null, 0, 0)
        break
      case 'stars':
        this.stars.visible = on
        break
      case 'constellations':
        this.figures.visible = on
        break
      case 'sunMoon':
        this.sunGlow.visible = this.moon.visible = on
        break
      case 'dayNight':
        this.earthMat.uniforms.real!.value = on ? 1 : 0
        break
      case 'lockSpin':
        this.spinLocked = on
        break
      case 'borders':
        this.setBorders(on)
        break
      case 'launches':
        this.arcsOn = on
        this.arcs.visible = on
        break
    }
  }

  // setLaunches 從發射場畫一條弧線到衛星現在的位置
  setLaunches(list: { i: number; lon: number; lat: number }[]) {
    this.arcList = list
      .slice(0, ARC_MAX)
      .map((l) => ({ i: l.i, site: lonLat(l.lon, l.lat, 1.002) }))
    if (!this.arcList.length) this.arcs.geometry.setDrawRange(0, 0)
  }

  private placeArcs(u: number) {
    const s = this.shown
    if (!this.arcsOn || !s || !this.arcList.length) return
    const g = this.arcs.geometry
    const pos = g.getAttribute('position') as THREE.BufferAttribute
    const col = g.getAttribute('color') as THREE.BufferAttribute
    const P = pos.array as Float32Array
    const C = col.array as Float32Array
    const a = s[0].buf
    const b = s[1].buf
    const sat = this.tmp
    const vis = this.visAttr.array as Uint8Array
    let n = 0
    for (const l of this.arcList) {
      const k = l.i * 3
      sat.set(
        a[k]! + (b[k]! - a[k]!) * u,
        a[k + 1]! + (b[k + 1]! - a[k + 1]!) * u,
        a[k + 2]! + (b[k + 2]! - a[k + 2]!) * u,
      )
      const r = sat.length()
      if (r < 0.5 || !vis[l.i]) continue
      const sx = l.site.x
      const sy = l.site.y
      const sz = l.site.z
      const ux = sat.x / r
      const uy = sat.y / r
      const uz = sat.z / r
      const th = Math.acos(Math.min(1, Math.max(-1, sx * ux + sy * uy + sz * uz)))
      const sin = Math.sin(th)
      if (sin < 1e-3 && th > 1) continue
      const lift = Math.min(0.12, th * 0.08)
      let px = sx
      let py = sy
      let pz = sz
      for (let j = 1; j <= ARC_SEG; j++) {
        const t = j / ARC_SEG
        const k0 = sin > 1e-4 ? Math.sin((1 - t) * th) / sin : 1 - t
        const k1 = sin > 1e-4 ? Math.sin(t * th) / sin : t
        const h = 1 + (r - 1) * t + lift * Math.sin(Math.PI * t)
        const x = (k0 * sx + k1 * ux) * h
        const y = (k0 * sy + k1 * uy) * h
        const z = (k0 * sz + k1 * uz) * h
        const o = n * 6
        P[o] = px
        P[o + 1] = py
        P[o + 2] = pz
        P[o + 3] = x
        P[o + 4] = y
        P[o + 5] = z
        const f0 = 0.15 + 0.85 * ((j - 1) / ARC_SEG)
        const f1 = 0.15 + 0.85 * t
        C[o] = 1 * f0
        C[o + 1] = 0.72 * f0
        C[o + 2] = 0.42 * f0
        C[o + 3] = 1 * f1
        C[o + 4] = 0.72 * f1
        C[o + 5] = 0.42 * f1
        px = x
        py = y
        pz = z
        n++
      }
    }
    g.setDrawRange(0, n * 2)
    pos.needsUpdate = true
    col.needsUpdate = true
  }

  // setRings 畫出多顆衛星的軌道，pos 是地心地固座標的公里數，每顆 steps 段
  setRings(pos: Float32Array | null, colors: Float32Array | null, steps: number, t: number) {
    const g = this.rings.geometry
    if (!pos || !colors || !pos.length) {
      this.rings.visible = false
      g.setDrawRange(0, 0)
      return
    }
    const n = pos.length / 3
    const p = new Float32Array(n * 3)
    const c = new Float32Array(n * 3)
    const per = steps * 2
    for (let v = 0; v < n; v++) {
      const k = v * 3
      const s = Math.floor(v / per) * 3
      p[k] = pos[k]! / EARTH_KM
      p[k + 1] = pos[k + 2]! / EARTH_KM
      p[k + 2] = -pos[k + 1]! / EARTH_KM
      c[k] = colors[s]!
      c[k + 1] = colors[s + 1]!
      c[k + 2] = colors[s + 2]!
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    g.setAttribute('color', new THREE.BufferAttribute(c, 3))
    g.setDrawRange(0, n)
    this.ringsT = t
    this.rings.rotation.y = 0
    this.rings.visible = true
  }

  private buildSky(data: { stars: number[]; lines: number[][] }) {
    const R = 180
    const st = data.stars
    const n = st.length / 4
    const pos = new Float32Array(n * 3)
    const mag = new Float32Array(n)
    const tint = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      lonLat(st[i * 4]!, st[i * 4 + 1]!, R, this.tmp)
      pos.set([this.tmp.x, this.tmp.y, this.tmp.z], i * 3)
      mag[i] = THREE.MathUtils.clamp((6.5 - st[i * 4 + 2]!) / 6.5, 0, 1)
      const k = (THREE.MathUtils.clamp(st[i * 4 + 3]!, -0.3, 1.8) + 0.3) / 2.1
      tint.set(
        [0.72 + 0.28 * Math.min(1, k * 2), 0.8 + 0.12 * (1 - Math.abs(k - 0.4)), 1 - 0.4 * k],
        i * 3,
      )
    }
    const sg = this.stars.geometry
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    sg.setAttribute('mag', new THREE.BufferAttribute(mag, 1))
    sg.setAttribute('tint', new THREE.BufferAttribute(tint, 3))
    const seg: number[] = []
    for (const line of data.lines) {
      for (let k = 0; k + 3 < line.length; k += 2) {
        lonLat(line[k]!, line[k + 1]!, R * 0.995, this.tmp)
        seg.push(this.tmp.x, this.tmp.y, this.tmp.z)
        lonLat(line[k + 2]!, line[k + 3]!, R * 0.995, this.tmp)
        seg.push(this.tmp.x, this.tmp.y, this.tmp.z)
      }
    }
    this.figures.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(seg), 3),
    )
  }

  private spin(t: number) {
    const dt = t - this.spinT
    this.spinT = t
    if (this.spinLocked || this.following || this.flying || Math.abs(dt) > 600_000) return
    const a = (-EARTH_SPIN * dt) / 1000
    const axis = this.tmp2.set(0, 1, 0)
    this.camera.position.applyAxisAngle(axis, a)
    this.controls.target.applyAxisAngle(axis, a)
  }

  setHighlight(i: number | null) {
    this.pointsMat.uniforms.iss!.value = i ?? -1
  }

  // follow 讓鏡頭飛到選取的衛星旁邊，之後跟著衛星移動
  follow(on: boolean) {
    if (on === this.following) return
    this.following = on
    if (on && this.pick !== null) {
      const up = this.satPos.clone().normalize()
      const back = this.satVel.clone().normalize().multiplyScalar(-1)
      const side = new THREE.Vector3().crossVectors(up, back).normalize()
      const offset = up
        .multiplyScalar(0.016)
        .addScaledVector(back, 0.03)
        .addScaledVector(side, 0.016)
      this.fly(this.satPos.clone(), offset, 0.004)
    } else {
      const dir = this.camera.position.clone().normalize()
      this.fly(new THREE.Vector3(), dir.multiplyScalar(this.homeDistance()), 1.25)
      this.onFollowEnd?.()
    }
  }

  get isFollowing() {
    return this.following
  }

  private fly(target: THREE.Vector3, offset: THREE.Vector3, min: number) {
    this.flyFrom.target.copy(this.controls.target)
    this.flyFrom.pos.copy(this.camera.position)
    this.flyTo.target.copy(target)
    this.flyTo.offset.copy(offset)
    this.flyTo.min = min
    this.controls.minDistance = Math.min(this.controls.minDistance, min, offset.length())
    this.camera.near = min < 1 ? 0.0004 : 0.05
    this.camera.updateProjectionMatrix()
    const a = this.flyFrom.pos.clone().normalize()
    const b = target.clone().add(offset).normalize()
    this.flyAngle = a.angleTo(b)
    this.flyAxis.crossVectors(a, b)
    if (this.flyAxis.lengthSq() < 1e-6) {
      this.flyAxis.setFromMatrixColumn(this.camera.matrixWorld, 0)
      if (Math.abs(this.flyAxis.dot(a)) > 0.99) this.flyAxis.set(0, 1, 0).cross(a)
    }
    this.flyAxis.normalize()
    this.flyMs = 1400 + 1400 * (this.flyAngle / Math.PI)
    this.flyStart = performance.now()
    this.flying = 1
  }

  // 鏡頭沿著地球外圍繞過去，轉得越遠抬得越高，不會穿過地球
  private stepFly() {
    const t = Math.min(1, (performance.now() - this.flyStart) / this.flyMs)
    const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
    const target = this.following ? this.satPos : this.flyTo.target
    this.controls.target.copy(this.flyFrom.target).lerp(target, e)
    const to = this.tmp2.copy(target).add(this.flyTo.offset)
    const rf = Math.max(1e-6, this.flyFrom.pos.length())
    const rt = Math.max(1e-6, to.length())
    const a = this.tmp.copy(this.flyFrom.pos).divideScalar(rf)
    const b = to.divideScalar(rt)
    const angle = a.angleTo(b)
    const axis = this.tmp3.crossVectors(a, b)
    if (axis.lengthSq() < 1e-8) axis.copy(this.flyAxis)
    axis.normalize()
    const lift = 1 + 0.6 * (angle / Math.PI) * Math.sin(Math.PI * e)
    const r = Math.exp(Math.log(rf) + (Math.log(rt) - Math.log(rf)) * e) * lift
    this.camera.position.copy(a.applyAxisAngle(axis, angle * e)).multiplyScalar(r)
    if (t >= 1) {
      this.flying = 0
      this.controls.minDistance = this.flyTo.min
    }
  }

  // lookAt 把鏡頭轉到場景座標這個點的上方，距離不變
  lookAt(p: THREE.Vector3) {
    if (this.following) return
    const d = Math.max(this.camera.position.length(), 2.2)
    this.fly(new THREE.Vector3(), p.clone().normalize().multiplyScalar(d), 1.25)
  }

  lookAtIndex(i: number) {
    const s = this.shown
    if (!s) return
    const a = s[0].buf
    const p = new THREE.Vector3(a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!)
    if (p.lengthSq() > 0.5) this.lookAt(p)
  }

  lookAtLonLat(lon: number, lat: number) {
    this.lookAt(lonLat(lon, lat))
  }

  goHome() {
    if (this.following) this.follow(false)
    else this.fly(new THREE.Vector3(), lonLat(121, 18, this.homeDistance()), 1.25)
  }

  setPointScale(k: number) {
    this.pointK = k
    this.pointsMat.uniforms.k!.value = this.ground ? k * 0.55 : k
  }

  // viewAt 一律對準臺灣的經度。只給距離時用回到臺灣的角度，只給緯度時維持目前的距離
  viewAt(dist: number | null, lat: number | null) {
    if (this.following) this.follow(false)
    const r = dist ?? this.camera.position.length()
    const la = THREE.MathUtils.clamp(lat ?? 18, -89.5, 89.5)
    this.fly(new THREE.Vector3(), lonLat(121, la, r), 1.25)
  }

  zoom(factor: number) {
    const off = this.camera.position.clone().sub(this.controls.target)
    const len = THREE.MathUtils.clamp(
      off.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance,
    )
    this.fly(this.controls.target.clone(), off.setLength(len), this.controls.minDistance)
  }

  private hit(e: PointerEvent): number | null {
    const s = this.shown
    if (!s) return null
    const r = this.renderer.domElement.getBoundingClientRect()
    const mx = e.clientX - r.left
    const my = e.clientY - r.top
    const vis = this.visAttr.array as Uint8Array
    const a = s[0].buf
    const b = s[1].buf
    const u = this.pointsMat.uniforms.u!.value as number
    const vp = new THREE.Matrix4().multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse,
    )
    for (const l of this.landmarks) {
      if (!l.model.visible && !(this.visAttr.array as Uint8Array)[l.i]) continue
      if (this.behindEarth(l.pos)) continue
      const p = this.tmp.copy(l.pos).applyMatrix4(vp)
      const sx = (p.x * 0.5 + 0.5) * r.width
      const sy = (-p.y * 0.5 + 0.5) * r.height
      if ((sx - mx) ** 2 + (sy - my) ** 2 < 14 * 14) return l.i
    }
    if (!this.points.visible) return null
    const cam = this.camera.position
    const camSq = cam.lengthSq()
    const v = this.tmp
    const ray = this.tmp2
    let best: number | null = null
    let bestD = 12 * 12
    for (let i = 0; i < this.n; i++) {
      if (!vis[i]) continue
      const k = i * 3
      const x = a[k]! + (b[k]! - a[k]!) * u
      const y = a[k + 1]! + (b[k + 1]! - a[k + 1]!) * u
      const z = a[k + 2]! + (b[k + 2]! - a[k + 2]!) * u
      if (x * x + y * y + z * z < 0.5) continue
      v.set(x, y, z).applyMatrix4(vp)
      if (v.z > 1 || v.z < -1) continue
      const sx = (v.x * 0.5 + 0.5) * r.width
      const sy = (-v.y * 0.5 + 0.5) * r.height
      const d = (sx - mx) ** 2 + (sy - my) ** 2
      if (d >= bestD) continue
      ray.set(x - cam.x, y - cam.y, z - cam.z)
      const len = ray.length()
      ray.divideScalar(len)
      const bq = cam.x * ray.x + cam.y * ray.y + cam.z * ray.z
      const disc = bq * bq - (camSq - 1)
      if (disc > 0) {
        const near = -bq - Math.sqrt(disc)
        if (near > 0 && near < len) continue
      }
      bestD = d
      best = i
    }
    return best
  }

  private handleDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY }
    const g = this.ground
    if (g) g.drag = { x: e.clientX, y: e.clientY, az: g.az, el: g.el }
  }

  private handleUp = (e: PointerEvent) => {
    if (this.ground) this.ground.drag = null
    if (!this.down || Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 4) return
    this.down = null
    this.onPick?.(this.hit(e))
  }

  private handleMove = (e: PointerEvent) => {
    const g = this.ground
    if (g?.drag && e.buttons) {
      const k = this.camera.fov / this.renderer.domElement.clientHeight
      g.az = g.drag.az - (e.clientX - g.drag.x) * k
      g.el = Math.max(-30, Math.min(90, g.drag.el + (e.clientY - g.drag.y) * k))
      return
    }
    if (e.buttons || e.pointerType !== 'mouse') return
    const now = performance.now()
    if (now - this.hoverAt < 60) return
    this.hoverAt = now
    const i = this.hit(e)
    this.renderer.domElement.style.cursor = i === null ? '' : 'pointer'
    this.onHover?.(i, e.clientX, e.clientY)
  }

  private handleLeave = () => {
    this.onHover?.(null, 0, 0)
  }

  // setGround 把鏡頭放到地面上的觀看地點，往天空看
  setGround(at: { lat: number; lon: number } | null) {
    if (!at) {
      const g = this.ground
      if (!g) return
      this.ground = null
      this.compass.visible = false
      this.atmo.visible = true
      this.sky.visible = true
      this.renderer.setClearColor('#000000')
      this.pointsMat.uniforms.k!.value = this.pointK
      this.camera.fov = 38
      this.camera.near = 0.05
      this.camera.up.set(0, 1, 0)
      this.camera.updateProjectionMatrix()
      this.camera.position.copy(g.saved.pos)
      this.controls.target.copy(g.saved.target)
      this.controls.enabled = true
      this.renderer.domElement.removeEventListener('wheel', this.handleWheel)
      return
    }
    if (this.following) this.follow(false)
    this.flying = 0
    const saved = this.ground?.saved ?? {
      pos: this.camera.position.clone(),
      target: this.controls.target.clone(),
    }
    const pos = lonLat(at.lon, at.lat, 1 + 0.4 / EARTH_KM)
    const up = pos.clone().normalize()
    const east = new THREE.Vector3(0, 1, 0).cross(up).normalize()
    const north = up.clone().cross(east).normalize()
    this.ground = {
      pos,
      up,
      east,
      north,
      az: this.ground?.az ?? 180,
      el: this.ground?.el ?? 25,
      saved,
      drag: null,
    }
    this.controls.enabled = false
    this.atmo.visible = false
    this.pointsMat.uniforms.k!.value = this.pointK * 0.55
    this.camera.fov = 70
    this.camera.near = 0.00005
    this.camera.updateProjectionMatrix()
    this.compass.visible = true
    this.compass.position.copy(pos)
    this.compass.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(east, up, north.clone().negate()),
    )
    this.compass.scale.setScalar(0.5)
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: false })
  }

  get isGround() {
    return this.ground !== null
  }

  // lookGround 直接設定看的方位和仰角，給手機方向感應用
  lookGround(az: number, el: number) {
    const g = this.ground
    if (!g) return
    g.az = az
    g.el = Math.max(-30, Math.min(90, el))
  }

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault()
    this.camera.fov = Math.max(
      15,
      Math.min(100, this.camera.fov * (e.deltaY > 0 ? 1.08 : 1 / 1.08)),
    )
    this.camera.updateProjectionMatrix()
  }

  zoomGround(f: number) {
    if (!this.ground) return
    this.camera.fov = Math.max(15, Math.min(100, this.camera.fov * f))
    this.camera.updateProjectionMatrix()
  }

  private aimGround() {
    const g = this.ground!
    const az = (g.az * Math.PI) / 180
    const el = (g.el * Math.PI) / 180
    const dir = this.tmp
      .copy(g.north)
      .multiplyScalar(Math.cos(el) * Math.cos(az))
      .addScaledVector(g.east, Math.cos(el) * Math.sin(az))
      .addScaledVector(g.up, Math.sin(el))
    this.camera.position.copy(g.pos)
    this.camera.up.copy(g.up)
    this.camera.lookAt(this.tmp2.copy(g.pos).add(dir))
    const s = this.sun.dot(g.up)
    const day = new THREE.Color('#3f74b8')
    const dusk = new THREE.Color('#0a1830')
    if (s > 0.1) this.skyColor.copy(day)
    else if (s > -0.05) this.skyColor.copy(dusk).lerp(day, (s + 0.05) / 0.15)
    else if (s > -0.2) this.skyColor.set('#000000').lerp(dusk, (s + 0.2) / 0.15)
    else this.skyColor.set('#000000')
    this.renderer.setClearColor(this.skyColor)
    this.sky.visible = s < 0.02
    this.onGroundLook?.(((g.az % 360) + 360) % 360, g.el)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.stopLocale()
    this.el.removeEventListener('wheel', this.smoothWheel, { capture: true })
    this.observer.disconnect()
    this.controls.dispose()
    const c = this.renderer.domElement
    c.removeEventListener('pointerdown', this.handleDown)
    c.removeEventListener('pointerup', this.handleUp)
    c.removeEventListener('pointermove', this.handleMove)
    c.removeEventListener('pointerleave', this.handleLeave)
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose()
        if (mat instanceof THREE.ShaderMaterial)
          for (const un of Object.values(mat.uniforms))
            if (un.value instanceof THREE.Texture) un.value.dispose()
        mat.dispose()
      }
    })
    this.renderer.dispose()
    c.remove()
  }
}
