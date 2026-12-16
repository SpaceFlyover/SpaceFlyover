// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import { idle, smooth } from './quality'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GALAXIES, NEAR_STARS, starAt, galactic, type Scale } from './spaceData'
import { FAINT_STARS } from './faintStars'
import { GROUP_BY_NAME, GROUP_OBJECT, GROUP_OBJECTS, type Shape } from './groupObjects'
import { galaxyCloud } from './groupModels'
import {
  ARMS,
  ARM_PERIOD,
  BAR_PERIOD,
  GALAXY_SPAN,
  RG_LY,
  SUN_PERIOD,
  armPoint,
  buildMilkyWay,
  sunOffset,
} from './milkyWay'
import { GALAXY_OBJECT, GALAXY_OBJECTS, type GalaxyObject } from './galaxyObjects'
import { legIn, poseAt, type Base, type Focus } from './scaleFlight'
import { SolarSystem } from './solarScene'
import { BODY } from './spaceBodies'
import { starSize } from './nearStars'
import { sgrA, cygX1, v404, gaiaBH1, gaiaBH3, giantStar, neutronStar } from './blackHole'
import {
  cloudModel,
  cloudSize,
  fadeCloud,
  loadPhotoCloud,
  sunBall,
  type GalaxyModel,
} from './galaxyModels'
import { FORM_R, formation, merger, type Formation } from './formation'
import { Laniakea, laniSpot, pickGalaxy, type LaniLayers } from './laniScene'
import { CosmicWeb, webSpot } from './webScene'
import { t } from '../i18n'
import { bigNum } from '../i18n/units'
import {
  CATALOG_COLOR,
  loadCatalog,
  parseCatalogId,
  type CatalogId,
  type CatalogLayers,
  type Row,
} from './galaxyCatalogs'

const FORM_RATE = 0.65
const BLINKERS = GALAXY_OBJECTS.filter((o) => o.blink)

export type SkyLayer = 'stars' | 'names' | 'cn' | 'in' | 'ar' | 'zodiac' | 'signs' | 'animals'
export type SkyLayers = Record<SkyLayer, boolean>

const SKY_COLORS: Record<SkyLayer, string> = {
  stars: '#ffffff',
  names: '#e6eeff',
  cn: '#ff9f8f',
  in: '#ffd27a',
  ar: '#9fe0b0',
  zodiac: '#b9a8ff',
  signs: '#8fb4e8',
  animals: '#f2c38b',
}
const SIGNS = [
  '白羊宮',
  '金牛宮',
  '雙子宮',
  '巨蟹宮',
  '獅子宮',
  '處女宮',
  '天秤宮',
  '天蠍宮',
  '射手宮',
  '摩羯宮',
  '水瓶宮',
  '雙魚宮',
]
const ANIMALS = [
  '戌狗',
  '酉雞',
  '申猴',
  '未羊',
  '午馬',
  '巳蛇',
  '辰龍',
  '卯兔',
  '寅虎',
  '丑牛',
  '子鼠',
  '亥豬',
]
const OBLIQUITY = (23.44 * Math.PI) / 180

// eclipticDir 把黃經黃緯換成天球上的方向
function eclipticDir(lon: number, lat = 0, r = SKY_R, out = new THREE.Vector3()) {
  const l = (lon * Math.PI) / 180
  const b = (lat * Math.PI) / 180
  const x = Math.cos(b) * Math.cos(l)
  const y = Math.cos(b) * Math.sin(l)
  const z = Math.sin(b)
  const ra = Math.atan2(y * Math.cos(OBLIQUITY) - z * Math.sin(OBLIQUITY), x)
  const dec = Math.asin(z * Math.cos(OBLIQUITY) + y * Math.sin(OBLIQUITY))
  return skyDir((ra * 180) / Math.PI, (dec * 180) / Math.PI, r, out)
}

const SKY_R = 1000

interface Mansion {
  n: string
  at: number[]
  l: number[][]
}

// skyDir 把赤經赤緯換成天球上的方向，從裡面看時東邊在左
function skyDir(ra: number, dec: number, r = SKY_R, out = new THREE.Vector3()) {
  const a = (ra * Math.PI) / 180
  const d = (dec * Math.PI) / 180
  return out.set(Math.cos(d) * Math.cos(a) * r, Math.sin(d) * r, -Math.cos(d) * Math.sin(a) * r)
}

export interface Label {
  name: string
  kind?: SkyLayer
  note?: string | (() => string)
  pos: THREE.Vector3
  big?: boolean
  id?: string
  near?: number
  rank?: number
  off?: boolean
}

const STAR_R = 0.15

const BALL_VS = `
varying vec3 vN;
varying vec3 vV;
void main() {
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`
const BALL_FS = `
uniform vec3 color;
varying vec3 vN;
varying vec3 vV;
void main() {
  float mu = max(dot(normalize(vN), normalize(vV)), 0.0);
  vec3 c = mix(color, vec3(1.0), 0.45 * pow(mu, 2.0)) * (0.35 + 0.65 * sqrt(mu));
  gl_FragColor = vec4(c, 1.0);
}`

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,0.55)')
  r.addColorStop(0.3, 'rgba(255,255,255,0.18)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

const MAJOR = ['仙女座星系', '三角座星系', '大麥哲倫雲', '小麥哲倫雲']
const POINT_VS = `
attribute vec3 color;
attribute float size;
varying vec3 vColor;
uniform float px;
uniform float floorPx;
uniform float near;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float want = max(size * px, 1.0);
  if (near > 0.0) want = clamp(size * px * near / -mv.z, 1.0, 6.0);
  float drawn = max(want, floorPx);
  vColor = color * (want * want) / (drawn * drawn);
  gl_PointSize = drawn;
  gl_Position = projectionMatrix * mv;
}`
const POINT_FS = `
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor * a, a);
}`

function pointsMat(px: number, floorPx = 3, near = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { px: { value: px }, floorPx: { value: floorPx }, near: { value: near } },
    vertexShader: POINT_VS,
    fragmentShader: POINT_FS,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

function points(pos: number[], col: number[], size: number[], px = 1, floorPx = 3, near = 0) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1))
  const p = new THREE.Points(g, pointsMat(px, floorPx, near))
  p.frustumCulled = false
  return p
}

function planetRingTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.strokeStyle = '#fff'
  g.lineWidth = 3
  g.beginPath()
  g.arc(32, 32, 26, 0, Math.PI * 2)
  g.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function markTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.strokeStyle = '#fff'
  g.lineWidth = 3
  g.beginPath()
  g.arc(32, 32, 26, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = '#fff'
  g.beginPath()
  g.arc(32, 32, 6, 0, Math.PI * 2)
  g.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function lines(pos: number[], color: string, opacity: number) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return new THREE.LineSegments(
    g,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  )
}

const YEAR_MS = 365.25 * 86400_000
// 仙女座星系約 45 億年後和銀河系相撞
const MERGE_YEARS = 4.5e9
const ANDROMEDA = ['仙女座星系', 'M32', 'M110', '三角座星系']

function gal(v: [number, number, number], k: number) {
  return new THREE.Vector3(v[0] * k, v[2] * k, -v[1] * k)
}

function weak(): boolean {
  if (typeof navigator === 'undefined') return false
  const n = navigator as Navigator & { deviceMemory?: number }
  return (n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency ?? 8) <= 4
}

// 近看緻密天體時的設定。單位是模型單位，unit 是一個模型單位等於幾 AU
const CLOSE: Record<string, { unit: number; view: number; min: number }> = {
  cygx1: { unit: 0.0183, view: 45, min: 2 },
  sgra: { unit: 0.085, view: 55, min: 8 },
  v404: { unit: 0.0183, view: 34, min: 1 },
  gaiabh1: { unit: 0.07, view: 52, min: 0.5 },
  gaiabh3: { unit: 0.81, view: 52, min: 0.5 },
  st218: { unit: 9.997, view: 5, min: 1.3 },
  vycma: { unit: 6.603, view: 5, min: 1.3 },
  betelgeuse: { unit: 3.534, view: 5, min: 1.3 },
  antares: { unit: 3.162, view: 5, min: 1.3 },
  rigel: { unit: 0.3441, view: 5, min: 1.3 },
  deneb: { unit: 0.93, view: 5, min: 1.3 },
  etacar: { unit: 1.116, view: 5, min: 1.3 },
  pistol: { unit: 1.423, view: 5, min: 1.3 },
  polaris: { unit: 0.2139, view: 5, min: 1.3 },
  canopus: { unit: 0.3301, view: 5, min: 1.3 },
  psrb1919: { unit: 0.0005, view: 26, min: 2 },
  ter5ad: { unit: 0.0005, view: 26, min: 2 },
  sgr1806: { unit: 0.0005, view: 26, min: 2 },
}
// 銀河系場景裡飛到多近就切換到近看，單位是千光年
const CLOSE_AT = 0.003
const AU_PER_KLY = 6.324e7

const HOME: Partial<Record<Scale, THREE.Vector3>> = {
  solar: new THREE.Vector3(0, 330, 430),
  stars: new THREE.Vector3(0, 30, 45),
  galaxy: new THREE.Vector3(-15, 72, 80),
  group: new THREE.Vector3(80, 240, 380),
  lani: new THREE.Vector3(90, 150, 230),
  web: new THREE.Vector3(90, 150, 230).setLength(1250),
}

// SpaceScene 畫太陽系、近鄰恆星、銀河系和本星系群
// diskTurn 把 xz 平面的盤面轉到天上看到的傾角和方向
function diskTurn(ra: number, dec: number, sh: Shape) {
  const at = (a: number, d: number) => gal(galactic(a, d), 1)
  const los = at(ra, dec)
  const north = at(ra, dec + 0.01)
    .sub(los)
    .normalize()
  const east = at(ra + 0.01 / Math.cos((dec * Math.PI) / 180), dec)
    .sub(los)
    .normalize()
  const pa = (sh.pa * Math.PI) / 180
  const major = north
    .multiplyScalar(Math.cos(pa))
    .add(east.multiplyScalar(Math.sin(pa)))
    .normalize()
  const minor = los.clone().cross(major).normalize()
  const i = (sh.incl * Math.PI) / 180
  const normal = los
    .clone()
    .multiplyScalar(Math.cos(i))
    .add(minor.multiplyScalar(Math.sin(i)))
  const z = major.clone().cross(normal).normalize()
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(major, normal, z),
  )
}

// sunLocal 是太陽在導引中心座標裡的位置，sunWorld 再轉到銀河系座標
function sunLocal(years: number) {
  const o = sunOffset(years)
  return new THREE.Vector3(-(RG_LY / 1000 + o.x), o.z, -o.y)
}

function sunWorld(years: number) {
  return sunLocal(years).applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    -(years / SUN_PERIOD) * Math.PI * 2,
  )
}

function sunNote(p: THREE.Vector3) {
  const r = Math.hypot(p.x, p.z) / 10
  const h = Math.round(p.y * 1000)
  return () => {
    const side =
      Math.abs(h) < 5
        ? t('在盤面上')
        : t(h > 0 ? '盤面上方 {n} 光年' : '盤面下方 {n} 光年', { n: Math.abs(h) })
    return t('離銀河中心 {n} 光年 · {side}', { n: bigNum(Number(r.toFixed(1)) * 1e4), side })
  }
}

export class SpaceScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(45, 1, 0.01, 20000)
  private controls: OrbitControls
  private groups = new Map<Scale, THREE.Group>()
  private solar: SolarSystem | null = null
  selected: string | null = null
  onPick?: (id: string) => void
  private flyDist = 0
  private flyLog = false
  private flying = false
  private flyDir = new THREE.Vector3()
  private flyGoal: THREE.Vector3 | null = null
  private flyLag: THREE.Vector3 | null = null
  private lastReal = performance.now()
  private down: { x: number; y: number } | null = null
  private spots: { x: number; y: number; on: boolean }[] = []
  private raf = 0
  private observer: ResizeObserver
  scale: Scale = 'solar'
  labels: Label[] = []
  clock: () => number = () => Date.now()
  start: (() => number) | null = null
  onFrame?: (pts: { x: number; y: number; on: boolean }[]) => void
  onNotes?: () => void
  private v = new THREE.Vector3()
  private epoch = Date.now()
  private lastMove = NaN
  private lastNotes = 0
  private starPts: THREE.Points | null = null
  private faintPts: THREE.Points | null = null
  private planetRings: { k: number; ring: THREE.Sprite }[] = []
  private starDrops: THREE.LineSegments | null = null
  private compPts: THREE.Points | null = null
  private compOf: { k: number; off: THREE.Vector3 }[] = []
  private ball: THREE.Group | null = null
  private ballMesh: THREE.Mesh | null = null
  private gModel: { id: string; m: GalaxyModel; r: number } | null = null
  private close: {
    id: string
    scene: THREE.Scene
    cube: THREE.WebGLCubeRenderTarget
    dot: THREE.Points
    start: number
    from: THREE.Vector3
  } | null = null
  private realSize = false
  private warm: { id: string; scene: THREE.Scene; m: GalaxyModel } | null = null
  onClose?: (id: string | null, canTrue: boolean) => void
  private cloudR = new Map<string, number>()
  private forming: {
    id: string
    cr?: number
    sec: number
    tick: number
    paused: boolean
    f: Formation
    last: number
    host?: THREE.Object3D
  } | null = null
  private shakeOff = new THREE.Vector3()
  onForm?: (sec: number | null, length: number) => void
  private ballGlow: THREE.Sprite | null = null
  private ballIndex = -1
  private disk: THREE.Points | null = null
  private sunMark: THREE.Points | null = null
  private sunOrbit: THREE.LineSegments | null = null
  private bar: THREE.Points | null = null
  private local: THREE.Group | null = null
  private galaxyMarks = new Map<string, THREE.Points>()
  private catPts = new Map<CatalogId, THREE.Points>()
  private catOn: CatalogLayers = {
    pulsars: false,
    magnetars: false,
    globulars: false,
    exoplanets: false,
  }
  private catMark: THREE.Sprite | null = null
  private galaxyBase = new Map<string, THREE.Vector3>()
  driven = false
  paused = false
  private flyBase: Base | null = null
  private groupPts: THREE.Points | null = null
  private groupModels = new Map<string, THREE.Points>()
  private groupDrops: THREE.LineSegments | null = null
  private lani = new Laniakea()
  private web = new CosmicWeb()
  private saved: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null
  private flyRate = 5
  private backdropLoaded = false
  private uploads: THREE.Texture[] = []

  // pumpUploads 一次只把一張貼圖送進顯示卡，避免一次卡很久
  private pumpUploads() {
    idle(() => {
      const t = this.uploads.shift()
      if (t) this.renderer.initTexture(t)
      if (this.uploads.length) this.pumpUploads()
    })
  }
  private skyLines: Record<SkyLayer, THREE.Group> = {
    stars: new THREE.Group(),
    names: new THREE.Group(),
    cn: new THREE.Group(),
    in: new THREE.Group(),
    ar: new THREE.Group(),
    zodiac: new THREE.Group(),
    signs: new THREE.Group(),
    animals: new THREE.Group(),
  }
  private skyLabels: Label[] = []
  private skyLoaded = false
  private signLabels: Label[] = []
  private skyOn: SkyLayers = {
    stars: true,
    names: true,
    cn: true,
    in: false,
    ar: false,
    zodiac: true,
    signs: false,
    animals: false,
  }

  private el: HTMLElement

  constructor(el: HTMLElement) {
    this.el = el
    this.renderer = new THREE.WebGLRenderer({ antialias: smooth })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setClearColor('#000000')
    el.appendChild(this.renderer.domElement)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.enablePan = false
    this.controls.rotateSpeed = 0.5
    this.controls.addEventListener('start', () => {
      this.flying = false
      this.flyLag = null
    })
    const dom = this.renderer.domElement
    dom.addEventListener('pointerdown', (e) => (this.down = { x: e.clientX, y: e.clientY }))
    dom.addEventListener('pointerup', (e) => {
      const d = this.down
      this.down = null
      if (!d || this.forming || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return
      const box = dom.getBoundingClientRect()
      const id = this.pick(e.clientX - box.left, e.clientY - box.top)
      if (id) this.onPick?.(id)
      else if (this.selected) this.onPick?.('')
    })
    let hoverAt = 0
    dom.addEventListener('pointermove', (e) => {
      if (e.buttons || e.pointerType !== 'mouse') return
      const now = performance.now()
      if (now - hoverAt < 60) return
      hoverAt = now
      const box = dom.getBoundingClientRect()
      dom.style.cursor = this.pick(e.clientX - box.left, e.clientY - box.top) ? 'pointer' : ''
    })
    dom.addEventListener(
      'wheel',
      (e) => {
        if (this.scale !== 'sky') return
        e.preventDefault()
        this.zoom(e.deltaY > 0 ? 1.08 : 1 / 1.08)
      },
      { passive: false },
    )
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(el)
    this.resize()
    this.build()
    this.loop()
    this.warmUp()
  }

  // warmUp 趁閒置時一個尺度一個尺度先編譯著色器，切換尺度時就不用等
  private warmUp() {
    const list = [...this.groups.values()]
    const next = () =>
      idle(() => {
        const g = list.shift()
        if (!g) return
        const was = g.visible
        g.visible = true
        const job = this.renderer.compileAsync(this.scene, this.camera)
        g.visible = was
        void job.finally(next)
      })
    next()
  }

  private resize() {
    const w = this.el.clientWidth
    const h = this.el.clientHeight
    if (!w || !h) return
    this.renderer.setSize(w, h)
    this.camera.aspect = w / h
    this.lifted = -1
    this.camera.updateProjectionMatrix()
  }

  private buildSky(group: THREE.Group) {
    const ecl: number[] = []
    const v = new THREE.Vector3()
    const at = (lon: number, lat = 0) => eclipticDir(lon, lat, SKY_R * 0.99, v).toArray()
    for (let k = 0; k < 360; k += 2) ecl.push(...at(k), ...at(k + 2))
    group.add(lines(ecl, '#8fb4e8', 0.28))
    const ticks: number[] = []
    for (let k = 0; k < 360; k += 30) ticks.push(...at(k, -8), ...at(k, 8))
    this.skyLines.signs.add(lines(ticks, SKY_COLORS.signs, 0.6))
    this.skyLines.animals.add(lines(ticks, SKY_COLORS.animals, 0.6))
    this.signLabels = [
      ...SIGNS.map((n, k) => ({
        name: n,
        kind: 'signs' as const,
        pos: eclipticDir(k * 30 + 15, -5, SKY_R * 0.99),
      })),
      ...ANIMALS.map((n, k) => ({
        name: n,
        kind: 'animals' as const,
        pos: eclipticDir(k * 30 + 15, 5, SKY_R * 0.99),
      })),
    ]
    for (const k of Object.keys(this.skyLines) as SkyLayer[]) {
      this.skyLines[k].visible = this.skyOn[k]
      group.add(this.skyLines[k])
    }
  }

  // loadBackdrop 在太陽系和近鄰恆星後面畫真實的星空，不加名稱
  private loadBackdrop() {
    if (this.backdropLoaded) return
    this.backdropLoaded = true
    void import('../assets/sky/sky.json').then((s) => {
      const st = s.default.stars
      const eps = (23.4393 * Math.PI) / 180
      const ce = Math.cos(eps)
      const se = Math.sin(eps)
      const R = 9000
      const sol: number[] = []
      const gx: number[] = []
      const col: number[] = []
      const size: number[] = []
      for (let i = 0; i < st.length; i += 4) {
        const ra = st[i]!
        const dec = st[i + 1]!
        const a = (ra * Math.PI) / 180
        const d = (dec * Math.PI) / 180
        const x = Math.cos(d) * Math.cos(a)
        const y = Math.cos(d) * Math.sin(a)
        const z = Math.sin(d)
        const ey = y * ce + z * se
        const ez = -y * se + z * ce
        sol.push(x * R, ez * R, -ey * R)
        gx.push(...gal(galactic(ra, dec), R).toArray())
        const b = THREE.MathUtils.clamp((6.5 - st[i + 2]!) / 6.5, 0, 1)
        const k = (THREE.MathUtils.clamp(st[i + 3]!, -0.3, 1.8) + 0.3) / 2.1
        const f = 0.7 + 0.5 * b
        col.push(f * (0.75 + 0.25 * k), f * 0.88, f * (1 - 0.35 * k))
        size.push(2 + Math.pow(b, 2.2) * 6)
      }
      const px = Math.min(window.devicePixelRatio, 2)
      this.groups.get('solar')?.add(points(sol, col, size, px))
      this.groups.get('stars')?.add(points(gx, col, size, px))
    })
  }

  private loadSky() {
    if (this.skyLoaded) return
    this.skyLoaded = true
    void Promise.all([
      import('../assets/sky/sky.json'),
      import('../assets/sky/mansions.json'),
    ]).then(([s, m]) => {
      const st = s.default.stars
      const pos: number[] = []
      const col: number[] = []
      const size: number[] = []
      const v = new THREE.Vector3()
      for (let i = 0; i < st.length; i += 4) {
        skyDir(st[i]!, st[i + 1]!, SKY_R, v)
        pos.push(v.x, v.y, v.z)
        const b = THREE.MathUtils.clamp((6.5 - st[i + 2]!) / 6.5, 0, 1)
        const k = (THREE.MathUtils.clamp(st[i + 3]!, -0.3, 1.8) + 0.3) / 2.1
        const f = 0.6 + 0.6 * b
        col.push(f * (0.75 + 0.25 * k), f * 0.88, f * (1 - 0.35 * k))
        size.push(3 + Math.pow(b, 2.2) * 14)
      }
      this.skyLines.stars.add(points(pos, col, size, Math.min(window.devicePixelRatio, 2)))
      const d = m.default
      this.skyLabels = [
        ...this.mansionLines(d.zodiac, 'zodiac'),
        ...this.mansionLines(d.cn, 'cn'),
        ...this.mansionLines(d.in, 'in'),
        ...this.mansionLines(d.ar, 'ar'),
        ...this.signLabels,
        ...d.names.map((s) => ({
          name: s.n,
          kind: 'names' as const,
          pos: skyDir(s.at[0]!, s.at[1]!, SKY_R * 0.995),
        })),
      ]
      if (this.scale === 'sky') {
        this.labels = this.visibleSkyLabels()
        this.onNotes?.()
      }
    })
  }

  private mansionLines(list: Mansion[], kind: SkyLayer): Label[] {
    const color = SKY_COLORS[kind]
    const seg: number[] = []
    const v = new THREE.Vector3()
    const push = (ra: number, dec: number) =>
      seg.push(...skyDir(ra, dec, SKY_R * 0.995, v).toArray())
    for (const m of list) {
      for (const line of m.l) {
        if (line.length === 2) {
          const cos = Math.cos((line[1]! * Math.PI) / 180)
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2
            const b = ((k + 1) / 16) * Math.PI * 2
            push(line[0]! + (Math.cos(a) * 1.4) / cos, line[1]! + Math.sin(a) * 1.4)
            push(line[0]! + (Math.cos(b) * 1.4) / cos, line[1]! + Math.sin(b) * 1.4)
          }
          continue
        }
        for (let k = 0; k + 3 < line.length; k += 2) {
          push(line[k]!, line[k + 1]!)
          push(line[k + 2]!, line[k + 3]!)
        }
      }
    }
    this.skyLines[kind].add(lines(seg, color, 0.6))
    return list.map((m) => ({
      name: m.n,
      kind,
      pos: skyDir(m.at[0]!, m.at[1]! - 2.5, SKY_R * 0.995),
    }))
  }

  private visibleSkyLabels() {
    return this.skyLabels.filter((l) => l.kind && this.skyOn[l.kind])
  }

  lookSky(ra: number, dec: number) {
    if (this.scale !== 'sky') return
    skyDir(ra, dec, 0.01, this.camera.position).negate()
    this.controls.target.set(0, 0, 0)
    this.controls.update()
  }

  setSkyLayers(on: SkyLayers) {
    this.skyOn = { ...on }
    for (const k of Object.keys(this.skyLines) as SkyLayer[]) this.skyLines[k].visible = on[k]
    if (this.scale === 'sky') {
      this.labels = this.visibleSkyLabels()
      this.onNotes?.()
    }
  }

  private build() {
    this.solar = new SolarSystem(points, lines)
    this.solar.onTexture = (t) => {
      this.uploads.push(t)
      if (this.uploads.length === 1) this.pumpUploads()
    }
    idle(() => this.loadBackdrop())
    const solar = this.solar.group
    this.groups.set('solar', solar)

    const stars = new THREE.Group()
    stars.add(points([0, 0, 0], [1, 0.9, 0.6], [10]))
    const sp: number[] = []
    const sc: number[] = []
    const ss: number[] = []
    const drops: number[] = []
    for (const s of NEAR_STARS) {
      const v = gal(galactic(s.ra, s.dec), s.dist)
      sp.push(v.x, v.y, v.z)
      sc.push(...new THREE.Color(s.color).toArray())
      ss.push(starSize(s.mag, s.dist))
      drops.push(v.x, v.y, v.z, v.x, 0, v.z)
    }
    this.starPts = points(sp, sc, ss)
    this.starDrops = lines(drops, '#7fb8ff', 0.25)
    stars.add(this.starPts, this.starDrops)
    const fp: number[] = []
    const fc: number[] = []
    const fs: number[] = []
    for (const [ra, dec, dist, color, , mag] of FAINT_STARS) {
      const v = gal(galactic(ra, dec), dist)
      fp.push(v.x, v.y, v.z)
      fc.push(...new THREE.Color(color).toArray())
      fs.push(Math.max(3.5, starSize(mag, dist) - 1))
    }
    this.faintPts = points(fp, fc, fs)
    stars.add(this.faintPts)
    const ringTex = planetRingTexture()
    NEAR_STARS.forEach((s, k) => {
      if (!s.planets) return
      const ring = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: ringTex,
          color: '#9fd8c8',
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          sizeAttenuation: false,
        }),
      )
      ring.scale.setScalar(0.024)
      ring.position.set(sp[k * 3]!, sp[k * 3 + 1]!, sp[k * 3 + 2]!)
      stars.add(ring)
      this.planetRings.push({ k, ring })
    })
    const cp: number[] = []
    const cc: number[] = []
    const cs: number[] = []
    NEAR_STARS.forEach((s, k) => {
      if (s.apart) return
      s.comp?.forEach((c, j) => {
        const a = k * 1.7 + j * 2.4
        const off = new THREE.Vector3(Math.sin(a), 0.35, Math.cos(a)).setLength(
          0.22 + (s.rad ?? 0) * STAR_R * 2.5,
        )
        this.compOf.push({ k, off })
        cp.push(sp[k * 3]! + off.x, sp[k * 3 + 1]! + off.y, sp[k * 3 + 2]! + off.z)
        const col = c.spec.startsWith('K')
          ? '#ffc28a'
          : c.spec === '白矮星'
            ? '#e8eeff'
            : c.spec === '棕矮星'
              ? '#b0674a'
              : '#ff9b6b'
        cc.push(...new THREE.Color(col).toArray())
        cs.push(Math.max(3, starSize(c.mag > 30 ? undefined : c.mag, s.dist) - 1))
      })
    })
    this.compPts = points(cp, cc, cs)
    stars.add(this.compPts)
    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: { color: { value: new THREE.Color() } },
        vertexShader: BALL_VS,
        fragmentShader: BALL_FS,
      }),
    )
    this.ballGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture(),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    )
    this.ball = new THREE.Group()
    this.ball.add(this.ballGlow, this.ballMesh)
    this.ball.visible = false
    stars.add(this.ball)
    stars.add(this.rings([5, 10, 20, 40], 1, '#7fb8ff'))
    this.groups.set('stars', stars)

    const galaxy = new THREE.Group()
    const mw = buildMilkyWay(7, weak() ? 0.6 : 1)
    this.disk = points(mw.disk.pos, mw.disk.col, mw.disk.size, 1.6, 1.5, 110)
    this.bar = points(mw.bar.pos, mw.bar.col, mw.bar.size, 1.6, 1.5, 110)
    galaxy.add(this.disk, this.bar)
    const core = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture(),
        color: '#ffcf8a',
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    core.scale.setScalar(16)
    galaxy.add(core)
    const orbit: number[] = []
    const N = 1600
    let prev = sunWorld(-GALAXY_SPAN)
    for (let i = 1; i <= N; i++) {
      const p = sunWorld(-GALAXY_SPAN + (2 * GALAXY_SPAN * i) / N)
      orbit.push(prev.x, prev.y, prev.z, p.x, p.y, p.z)
      prev = p
    }
    this.sunOrbit = lines(orbit, '#ffd27a', 0.22)
    galaxy.add(this.sunOrbit)
    this.local = new THREE.Group()
    this.sunMark = points([0, 0, 0], [1, 0.9, 0.5], [9])
    this.sunMark.position.copy(sunLocal(0))
    this.local.add(this.sunMark)
    galaxy.add(this.local)
    for (const o of GALAXY_OBJECTS) {
      const base = this.galaxyHome(o)
      this.galaxyBase.set(o.id, base)
      if (o.frame === 'arm' || o.id === 'sun') continue
      const size = o.frame === 'center' ? 11 : o.id === 'lmc' ? 16 : o.id === 'smc' ? 12 : 7
      const m = points([0, 0, 0], new THREE.Color(o.color).toArray(), [size])
      m.position.copy(base)
      const cr = cloudSize(o.id) ?? o.view * 0.07
      const cl = cloudModel(o.id, cr)
      if (cl) {
        m.add(cl)
        this.cloudR.set(o.id, cr)
      }
      ;(o.frame === 'local' ? this.local : galaxy).add(m)
      this.galaxyMarks.set(o.id, m)
    }
    this.groups.set('galaxy', galaxy)

    const group = new THREE.Group()
    const small = buildMilkyWay(7, 0.15)
    const mwSmall = points(
      [...small.disk.pos, ...small.bar.pos],
      [...small.disk.col, ...small.bar.col],
      [...small.disk.size, ...small.bar.size],
    )
    mwSmall.scale.setScalar(0.1)
    group.add(mwSmall)
    const gpos: number[] = []
    const gcol: number[] = []
    const gsize: number[] = []
    const gd: number[] = []
    for (const s of GALAXIES) {
      const v = gal(galactic(s.ra, s.dec), s.dist * 100)
      gpos.push(v.x, v.y, v.z)
      gcol.push(...new THREE.Color(s.color).toArray())
      gsize.push(s.name === '仙女座星系' ? 14 : s.name === '三角座星系' ? 10 : 6)
      gd.push(v.x, v.y, v.z, v.x, 0, v.z)
    }
    this.groupPts = points(gpos, gcol, gsize)
    this.groupDrops = lines(gd, '#b49cff', 0.2)
    group.add(this.groupPts, this.groupDrops)
    group.add(this.rings([50, 100, 200, 300], 1, '#b49cff'))
    for (const o of GROUP_OBJECTS) {
      const g = GALAXIES.find((x) => x.name === o.name)
      if (!o.shape || !g) continue
      const n = o.id === 'm31' ? 14000 : o.id === 'm33' ? 7000 : o.group === 'dwarf' ? 1500 : 3500
      const c = galaxyCloud(o.shape, weak() ? Math.round(n * 0.5) : n)
      const m = points(c.pos, c.col, c.size, 1.4, 1, 40)
      m.scale.setScalar(o.shape.r / 1e4)
      m.quaternion.copy(diskTurn(g.ra, g.dec, o.shape))
      m.position.copy(gal(galactic(g.ra, g.dec), g.dist * 100))
      group.add(m)
      this.groupModels.set(o.name, m)
    }
    this.groups.set('group', group)
    this.groups.set('lani', this.lani.group)
    this.groups.set('web', this.web.group)

    const sky = new THREE.Group()
    this.buildSky(sky)
    this.groups.set('sky', sky)

    for (const grp of this.groups.values()) {
      grp.visible = false
      this.scene.add(grp)
    }
  }

  private rings(radii: number[], k: number, color: string) {
    const pos: number[] = []
    for (const rad of radii) {
      for (let i = 0; i < 128; i++) {
        const a0 = (i / 128) * Math.PI * 2
        const a1 = ((i + 1) / 128) * Math.PI * 2
        pos.push(
          Math.cos(a0) * rad * k,
          0,
          Math.sin(a0) * rad * k,
          Math.cos(a1) * rad * k,
          0,
          Math.sin(a1) * rad * k,
        )
      }
    }
    return lines(pos, color, 0.18)
  }

  setScale(s: Scale) {
    this.exitClose()
    this.scale = s
    this.saved = null
    this.driven = false
    this.flyBase = null
    this.controls.enabled = true
    this.camera.far = 20000
    for (const [k, g] of this.groups) g.visible = k === s
    const c = this.controls
    if (s === 'solar' || s === 'stars') this.loadBackdrop()
    if (s === 'lani') this.lani.load()
    if (s === 'web') this.web.load()
    c.enableZoom = s !== 'sky'
    c.rotateSpeed = s === 'sky' ? -0.3 : 0.5
    this.camera.fov = s === 'sky' ? 70 : 45
    this.camera.updateProjectionMatrix()
    if (s === 'sky') {
      this.loadSky()
      skyDir(80, 10, 0.01, this.camera.position).negate()
      c.minDistance = 0.001
      c.maxDistance = 1
    } else {
      this.camera.position.copy(HOME[s]!)
      const [lo, hi] =
        s === 'solar'
          ? [0.3, 2800]
          : s === 'stars'
            ? [3, 200]
            : s === 'galaxy'
              ? [5, 400]
              : s === 'lani'
                ? [0.8, 900]
                : s === 'web'
                  ? [3, 3000]
                  : [10, 1500]
      c.minDistance = lo
      c.maxDistance = hi
    }
    c.target.set(0, 0, 0)
    c.update()
    this.labels = s === 'sky' ? this.visibleSkyLabels() : this.makeLabels(s)
    this.selected = null
    this.showBall(null)
    this.showModel(null)
    this.flying = false
    this.epoch = this.clock()
    this.lastMove = NaN
  }

  // move 依照經過的年數移動恆星、太陽和星系
  private move(t: number) {
    if (
      this.scale === 'solar' ||
      this.scale === 'sky' ||
      this.scale === 'lani' ||
      this.scale === 'web' ||
      t === this.lastMove
    )
      return
    this.lastMove = t
    const years = (t - (this.start?.() ?? this.epoch)) / YEAR_MS
    if (this.scale === 'stars') this.moveStars(years)
    else if (this.scale === 'galaxy') this.moveGalaxy(years)
    else this.moveGroup(years)
    const now = performance.now()
    if (now - this.lastNotes > 250) {
      this.lastNotes = now
      this.onNotes?.()
    }
  }

  private moveStars(years: number) {
    if (!this.starPts || !this.starDrops) return
    const p = this.starPts.geometry.getAttribute('position') as THREE.BufferAttribute
    const d = this.starDrops.geometry.getAttribute('position') as THREE.BufferAttribute
    NEAR_STARS.forEach((s, k) => {
      const at = starAt(s, years)
      const v = gal(galactic(at.ra, at.dec), at.dist)
      p.setXYZ(k, v.x, v.y, v.z)
      d.setXYZ(k * 2, v.x, v.y, v.z)
      d.setXYZ(k * 2 + 1, v.x, 0, v.z)
      const l = this.labels[k + 1]
      if (l) {
        l.pos.copy(v)
        const n = at.dist.toFixed(1)
        l.note = () => t('{n} 光年', { n })
      }
    })
    p.needsUpdate = d.needsUpdate = true
    if (this.faintPts) {
      const f = this.faintPts.geometry.getAttribute('position') as THREE.BufferAttribute
      FAINT_STARS.forEach(([ra, dec, dist, , v], k) => {
        const at = starAt({ name: '', ra, dec, dist, color: '', v }, years)
        const g = gal(galactic(at.ra, at.dec), at.dist)
        f.setXYZ(k, g.x, g.y, g.z)
      })
      f.needsUpdate = true
    }
    for (const { k, ring } of this.planetRings) ring.position.set(p.getX(k), p.getY(k), p.getZ(k))
    if (this.ball?.visible && this.ballIndex >= 0)
      this.ball.position.set(p.getX(this.ballIndex), p.getY(this.ballIndex), p.getZ(this.ballIndex))
    if (this.compPts) {
      const c = this.compPts.geometry.getAttribute('position') as THREE.BufferAttribute
      this.compOf.forEach(({ k, off }, i) =>
        c.setXYZ(i, p.getX(k) + off.x, p.getY(k) + off.y, p.getZ(k) + off.z),
      )
      c.needsUpdate = true
    }
  }

  private galaxyHome(o: GalaxyObject): THREE.Vector3 {
    if (o.frame === 'arm') {
      const a = ARMS.find((x) => x.id === o.id)!
      const [x, y, z] = armPoint(a, a.label)
      return new THREE.Vector3(x, y, z)
    }
    const sun = sunLocal(0)
    if (o.frame === 'center' || o.ra === undefined || o.dec === undefined || !o.dist)
      return o.id === 'sun' ? sun : new THREE.Vector3()
    return sun.add(gal(galactic(o.ra, o.dec), o.dist / 1000))
  }

  private galaxyPos(id: string): THREE.Vector3 | null {
    const c = parseCatalogId(id)
    if (c) {
      const pts = this.catPts.get(c.cat)
      const a = pts?.geometry.getAttribute('position')
      if (!pts || !a || c.k >= a.count) return null
      return pts.localToWorld(new THREE.Vector3(a.getX(c.k), a.getY(c.k), a.getZ(c.k)))
    }
    return this.labels.find((l) => l.id === id)?.pos.clone() ?? null
  }

  private moveGalaxy(years: number) {
    if (!this.disk || !this.local) return
    const turn = (p: number) => -(years / p) * Math.PI * 2
    this.disk.rotation.y = turn(ARM_PERIOD)
    if (this.bar) this.bar.rotation.y = turn(BAR_PERIOD)
    this.local.rotation.y = turn(SUN_PERIOD)
    this.sunMark?.position.copy(sunLocal(years))
    const up = new THREE.Vector3(0, 1, 0)
    for (const l of this.labels) {
      const o = l.id ? GALAXY_OBJECT.get(l.id) : undefined
      const b = l.id ? this.galaxyBase.get(l.id) : undefined
      if (!o || !b) continue
      const a = o.frame === 'local' ? turn(SUN_PERIOD) : o.frame === 'arm' ? turn(ARM_PERIOD) : 0
      if (o.id === 'sun') {
        l.pos.copy(sunWorld(years))
        l.note = sunNote(l.pos)
        continue
      }
      l.pos.copy(b).applyAxisAngle(up, a)
      const gone = o.since !== undefined && years < -o.since
      const picked = gone && l.id === this.selected
      l.off = gone && !picked
      if (o.since !== undefined) l.note = picked ? '這時候還沒形成' : o.facts[0]?.[1]
      const m = this.galaxyMarks.get(o.id)
      if (m) m.visible = !gone
    }
  }

  private moveGroup(years: number) {
    if (!this.groupPts || !this.groupDrops) return
    const p = this.groupPts.geometry.getAttribute('position') as THREE.BufferAttribute
    const d = this.groupDrops.geometry.getAttribute('position') as THREE.BufferAttribute
    const m31 = GALAXIES.find((g) => g.name === '仙女座星系')!
    const home = gal(galactic(m31.ra, m31.dec), m31.dist * 100)
    const f = Math.pow(Math.max(0, 1 - years / MERGE_YEARS), 2 / 3)
    const shift = home.clone().multiplyScalar(f - 1)
    GALAXIES.forEach((g, k) => {
      const v = gal(galactic(g.ra, g.dec), g.dist * 100)
      if (ANDROMEDA.includes(g.name)) v.add(shift)
      p.setXYZ(k, v.x, v.y, v.z)
      this.groupModels.get(g.name)?.position.copy(v)
      d.setXYZ(k * 2, v.x, v.y, v.z)
      d.setXYZ(k * 2 + 1, v.x, 0, v.z)
      const l = this.labels.find((x) => x.name === g.name)
      if (l) {
        l.pos.copy(v)
        if (ANDROMEDA.includes(g.name)) {
          const n = Math.round(v.length()) * 1e4
          l.note = () => t('{n} 光年', { n: bigNum(n) })
        }
      }
    })
    p.needsUpdate = d.needsUpdate = true
  }

  private makeLabels(s: Scale): Label[] {
    if (s === 'lani') return this.lani.labels
    if (s === 'web') return this.web.labels
    if (s === 'solar')
      return SolarSystem.bodies().map((b) => ({
        id: b.id,
        name: b.name,
        pos: this.solar!.position(b.id)!,
        big: b.id === 'sun',
        near: b.parent ? 30 : undefined,
        rank:
          b.kind === '小行星' || ['c67p', 'atlas3i', 'oumuamua'].includes(b.id) ? 10 : undefined,
      }))
    if (s === 'stars')
      return [
        { name: '太陽', pos: new THREE.Vector3(), big: true, rank: -99 },
        ...NEAR_STARS.map((st) => ({
          id: st.id,
          name: st.name,
          note: () => t('{n} 光年', { n: st.dist }),
          pos: gal(galactic(st.ra, st.dec), st.dist),
          rank: st.mag,
        })),
        { name: '10 光年', pos: new THREE.Vector3(10, 0, 0), rank: 99 },
        { name: '20 光年', pos: new THREE.Vector3(20, 0, 0), rank: 99 },
      ]
    if (s === 'galaxy')
      return [
        ...GALAXY_OBJECTS.map((o) => ({
          name: o.name,
          note:
            o.id === 'sun'
              ? sunNote(sunLocal(0))
              : o.frame === 'center'
                ? '銀河中心'
                : o.group === 'arm'
                  ? undefined
                  : o.facts[0]?.[1],
          pos: (this.galaxyBase.get(o.id) ?? new THREE.Vector3()).clone(),
          id: o.id,
          big: o.id === 'sun',
          rank:
            o.id === 'sun'
              ? -99
              : o.frame === 'center'
                ? -50
                : o.group === 'arm'
                  ? 20
                  : o.minor
                    ? 10
                    : 0,
        })),
        { name: '直徑約 8.7 萬光年', pos: new THREE.Vector3(0, 0, 46), rank: 99 },
      ]
    return [
      { id: 'mw', name: '銀河系', pos: new THREE.Vector3(), big: true },
      ...[...GALAXIES]
        .sort((a, b) => Number(MAJOR.includes(b.name)) - Number(MAJOR.includes(a.name)))
        .map((g) => ({
          id: GROUP_BY_NAME.get(g.name)?.id,
          name: g.name,
          note: () => t('{n} 光年', { n: bigNum(Number((g.dist * 100).toFixed(1)) * 1e4) }),
          pos: gal(galactic(g.ra, g.dec), g.dist * 100),
          rank: ['M32', 'M110'].includes(g.name) ? 50 : undefined,
        })),
      { name: '100 萬光年', pos: new THREE.Vector3(100, 0, 0) },
      { name: '200 萬光年', pos: new THREE.Vector3(200, 0, 0) },
    ]
  }

  private updatePlanets(t: number) {
    if (this.scale !== 'solar' || !this.solar) return
    const now = performance.now()
    const dt = Math.min(0.1, (now - this.lastReal) / 1000)
    this.lastReal = now
    this.solar.update(t, dt)
    this.solar.zoomBelt(this.camera.position.distanceTo(this.controls.target))
    this.follow(dt)
  }

  // select 選取天體，鏡頭飛過去並跟著它
  select(id: string | null) {
    this.flyLog = false
    if (this.scale === 'web') {
      if (id && !this.saved && !this.driven)
        this.saved = { pos: this.camera.position.clone(), target: this.controls.target.clone() }
      this.selected = id
      this.web.select(id)
      this.flyLag = null
      if (!id) {
        this.flyBack()
        return
      }
      this.flying = true
      this.flyGoal = null
      this.flyRate = 2.4
      this.flyDist =
        this.web.viewDistance(id) *
        (id === 'cmb' && this.renderer.domElement.clientWidth < 768 ? 1.7 : 1)
      this.flyDir.copy(this.camera.position).sub(this.controls.target).normalize()
      this.flyLog = true
      return
    }
    if (this.scale === 'lani') {
      const place = !!id && !id.startsWith('g:')
      if (place && !this.saved && !this.driven)
        this.saved = { pos: this.camera.position.clone(), target: this.controls.target.clone() }
      this.selected = id
      this.lani.select(id)
      this.flyLag = null
      if (!place) {
        if (!id) this.flyBack()
        return
      }
      this.flying = true
      this.flyGoal = null
      this.flyRate = 2.4
      this.flyDist = this.lani.viewDistance(id)
      this.flyDir.copy(this.camera.position).sub(this.controls.target).normalize()
      this.flyLog = this.lani.isHole(id)
      if (this.flyLog) this.flyDir.copy(this.lani.holeView(this.flyDir))
      return
    }
    if (id && !this.saved && !this.driven)
      this.saved = { pos: this.camera.position.clone(), target: this.controls.target.clone() }
    if (this.forming && this.forming.id !== id) this.stopForm()
    this.selected = id
    this.lastMove = NaN
    this.flyLag = null
    this.flyRate = 5
    if (this.catMark && !(id && parseCatalogId(id))) this.catMark.visible = false
    this.solar?.highlight(id)
    if (!id || this.scale !== 'stars') this.showBall(null)
    if (this.close && this.close.id !== id) this.exitClose()
    if (this.warm && this.warm.id !== id) this.dropWarm()
    if (!id) {
      if (this.scale === 'stars') this.controls.minDistance = 3
      if (this.scale === 'galaxy') this.controls.minDistance = 5
      if (this.scale === 'group') this.controls.minDistance = 10
      this.flyBack()
      return
    }
    if (this.scale === 'stars') {
      if (!this.starPos(id)) return
      const r = this.showBall(id)
      this.controls.minDistance = r * 1.6
      this.flying = true
      this.flyLag = null
      this.flyRate = 3
      this.flyGoal = null
      this.flyDist = Math.max(r * 5, 0.15) * (this.renderer.domElement.clientWidth < 768 ? 2.2 : 1)
      this.flyDir
        .copy(this.camera.position)
        .sub(this.controls.target)
        .normalize()
        .add(new THREE.Vector3(0, 0.3, 0))
        .normalize()
      return
    }
    if (this.scale === 'group') {
      const o = GROUP_OBJECT.get(id)
      if (!o || !this.galaxyPos(id)) return
      const r = o.id === 'mw' ? 5 : o.shape ? o.shape.r / 1e4 : 0
      this.controls.minDistance = r ? r * 1.1 : 0.4
      this.flying = true
      this.flyLag = null
      this.flyRate = 3
      this.flyGoal = null
      this.flyDist = r ? r * 3.2 : 3
      this.flyDir
        .copy(this.camera.position)
        .sub(this.controls.target)
        .normalize()
        .add(new THREE.Vector3(0, 0.4, 0))
        .normalize()
      return
    }
    if (this.scale === 'galaxy' && parseCatalogId(id)) {
      const p = this.galaxyPos(id)
      if (!p) return
      const { cat, k } = parseCatalogId(id)!
      this.markCatalog(cat, k)
      this.controls.minDistance = 0.05
      this.flying = true
      this.flyGoal = null
      this.flyRate = 3
      this.flyDist = cat === 'exoplanets' ? 0.6 : cat === 'globulars' ? 6 : 3
      this.flyDir
        .copy(this.camera.position)
        .sub(this.controls.target)
        .normalize()
        .add(new THREE.Vector3(0, 0.5, 0))
        .normalize()
      return
    }
    if (this.scale === 'galaxy') {
      const o = GALAXY_OBJECT.get(id)
      if (!o || !this.galaxyPos(id)) return
      if (this.close?.id === id) return
      this.lastMove = NaN
      const cr = this.cloudR.get(id) ?? 0
      const near = CLOSE[id] ? CLOSE_AT : 0
      this.controls.minDistance = near ? near * 0.6 : cr ? cr * 1.2 : Math.min(1, o.view * 0.3)
      this.flying = true
      this.flyLag = null
      this.flyRate = near ? 3.5 : 3
      this.flyGoal = null
      this.flyDist = near || (cr ? cr * 4.5 : o.view)
      if (near) this.prewarm(id)
      this.flyDir
        .copy(this.camera.position)
        .sub(this.controls.target)
        .normalize()
        .add(new THREE.Vector3(0, 0.6, 0))
        .normalize()
      const cloud = cr ? this.galaxyMarks.get(id)?.children[0] : undefined
      if (cloud && this.local) {
        loadPhotoCloud(cloud, id)
        const pq = cloud.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()
        const earth = this.local
          .localToWorld(sunLocal(0))
          .sub(cloud.getWorldPosition(new THREE.Vector3()))
          .normalize()
        const face = new THREE.Quaternion().setFromRotationMatrix(
          new THREE.Matrix4().lookAt(earth, new THREE.Vector3(), this.camera.up),
        )
        cloud.quaternion.copy(pq.multiply(face))
        this.flyDir.copy(earth)
      }
      if (id === 'sgra')
        this.flyDir
          .setY(0)
          .normalize()
          .add(new THREE.Vector3(0, 0.01, 0))
          .normalize()
      return
    }
    if (!this.solar) return
    const pos = this.solar.position(id)
    if (!pos) return
    const r = this.solar.goalRadius(id)
    this.flying = true
    this.flyLag = null
    this.flyRate = 5
    if (!r) {
      this.selected = null
      this.flyGoal = new THREE.Vector3()
      this.flyDist = id === 'kuiper' ? 1100 : 95
      this.flyDir.set(0, 0.62, 0.78)
      return
    }
    this.flyGoal = null
    const comet = BODY.get(id)?.kind === '彗星' && !BODY.get(id)?.model
    const tiny = this.solar.isTrueSize
    this.controls.minDistance = Math.min(0.3, r * 1.5)
    const narrow = this.renderer.domElement.clientWidth < 768
    const probe = id.startsWith('voyager')
    const room = narrow ? (id === 'saturn' ? 3.4 : comet ? 0.24 : 1.8) : 1
    this.flyDist = narrow && probe ? r * 9 : (comet ? 4.5 : Math.max(r * 6, tiny ? 0 : 0.9)) * room
    const lit = pos.lengthSq() > 0 ? pos.clone().negate().normalize() : new THREE.Vector3(0, 0, 1)
    const side = new THREE.Vector3(0, 1, 0).cross(lit).normalize().multiplyScalar(0.5)
    this.flyDir
      .copy(lit)
      .multiplyScalar(comet ? 0.35 : 1)
      .add(side.multiplyScalar(comet ? 2 : 1))
      .add(new THREE.Vector3(0, 0.45, 0))
      .normalize()
  }

  // flyBack 把鏡頭慢慢飛回點天體之前的位置
  private flyBack() {
    const v = this.saved
    this.saved = null
    if (
      !v ||
      this.driven ||
      (this.scale !== 'solar' &&
        this.scale !== 'stars' &&
        this.scale !== 'galaxy' &&
        this.scale !== 'group' &&
        this.scale !== 'lani' &&
        this.scale !== 'web')
    )
      return
    const off = v.pos.clone().sub(v.target)
    this.flyGoal = v.target
    this.flyDist = off.length()
    this.flyDir.copy(off.normalize())
    this.flyRate = 1.6
    this.flying = true
    this.flyLag = null
  }

  private compact = false

  // setTrueSize 切換太陽系天體大小是否照真實比例
  setTrueSize(on: boolean) {
    if (!this.solar || this.solar.isTrueSize === on) return
    this.solar.setTrueSize(on)
    if (this.scale === 'solar' && this.selected) {
      this.select(this.selected)
      this.flyRate = 2.5
    }
  }

  // setCompact 切換太陽系的壓縮距離
  setCompact(on: boolean) {
    this.compact = on
    this.solar?.setCompact(on)
  }

  // frame 把鏡頭移到看得到內行星或整個太陽系的位置
  frame(which: 'inner' | 'outer') {
    if (this.scale === 'stars') {
      this.saved = null
      this.selected = null
      this.showBall(null)
      this.controls.minDistance = 3
      this.flyLag = null
      this.flying = true
      this.flyGoal = new THREE.Vector3()
      this.flyDist = which === 'inner' ? 26 : 54
      this.flyRate = 1.6
      this.flyDir.copy(HOME.stars!).normalize()
      return
    }
    if (this.scale !== 'solar') return
    this.saved = null
    this.selected = null
    this.solar?.highlight(null)
    this.flyLag = null
    this.flying = true
    this.flyGoal = new THREE.Vector3()
    this.flyDist = which === 'inner' ? (this.compact ? 120 : 30) : 560
    this.flyRate = 1.6
    this.flyDir.set(0, 0.62, 0.78)
  }

  // pauseForm 暫停或繼續形成過程
  pauseForm(on: boolean) {
    const fm = this.forming
    if (!fm) return
    fm.paused = on
    this.controls.autoRotate = !on
  }

  // seekForm 跳到形成過程的某一秒
  seekForm(sec: number) {
    const fm = this.forming
    if (!fm) return
    fm.sec = Math.min(fm.f.length, Math.max(0, sec))
    fm.last = -1
  }

  // playForm 播放星雲或星團的形成過程
  playForm(id: string) {
    if (this.scale === 'group') return this.playMerge(id)
    const m = this.galaxyMarks.get(id)
    if (this.scale !== 'galaxy' || !m) return
    if (this.close) this.exitClose()
    const cloud = this.cloudR.has(id) ? m.children[0] : undefined
    this.stopForm(true)
    const f = formation(id)
    if (!f) return
    const cr = this.cloudR.get(id) ?? FORM_R[id] ?? 0.005
    f.group.scale.setScalar(cr)
    m.add(f.group)
    const pq = m.getWorldQuaternion(new THREE.Quaternion()).invert()
    const up = new THREE.Vector3(0, 1, 0)
    const back = this.camera.position.clone().sub(this.controls.target).setY(0).normalize()
    const face = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().lookAt(back, new THREE.Vector3(), up),
    )
    f.group.quaternion.copy(pq.multiply(face))
    if (cloud) fadeCloud(cloud, 0)
    this.controls.minDistance = Math.min(this.controls.minDistance, cr * 0.5)
    this.forming = { id, cr, sec: 0, tick: performance.now(), paused: false, f, last: -1 }
    this.flying = true
    this.flyLag = null
    this.flyRate = 1.5
    this.flyGoal = null
    this.flyDist = cr * 2.6
    this.controls.autoRotate = true
    this.controls.autoRotateSpeed = 0.5
  }

  // playMerge 播放銀河系和仙女座相撞
  private playMerge(id: string) {
    const grp = this.groups.get('group')
    if (!grp || (id !== 'm31' && id !== 'mw')) return
    this.stopForm(true)
    const f = merger()
    const host = new THREE.Group()
    const m31 = GALAXIES.find((g) => g.name === '仙女座星系')!
    const home = gal(galactic(m31.ra, m31.dec), 1)
    host.rotation.y = -Math.atan2(home.z, home.x)
    host.add(f.group)
    grp.add(host)
    this.showGroup(false, host)
    this.forming = { id, sec: 0, tick: performance.now(), paused: false, f, last: -1, host }
    this.flying = true
    this.flyLag = null
    this.flyRate = 1.5
    this.flyGoal = null
    this.flyDir.set(0.3, 0.72, 0.62).normalize()
    this.flyDist = 50
    this.controls.autoRotate = true
    this.controls.autoRotateSpeed = 0.3
  }

  private showGroup(on: boolean, keep?: THREE.Object3D) {
    for (const c of this.groups.get('group')?.children ?? []) if (c !== keep) c.visible = on
  }

  private lifted = 0
  private liftAt = 0
  private sheet = false

  // setSheet 在手機下方有面板時把畫面移到面板上方
  setSheet(on: boolean) {
    this.sheet = on
  }

  // liftView 在手機播放形成過程時把畫面往上移，避開下方面板
  private liftView(on: boolean) {
    const el = this.renderer.domElement
    const w = el.clientWidth
    const h = el.clientHeight
    const goal = w >= 768 ? 0 : on ? h * 0.08 : this.sheet ? h * 0.26 : 0
    const now = performance.now()
    const dt = Math.min(0.1, (now - this.liftAt) / 1000)
    this.liftAt = now
    const first = this.lifted < 0
    let lift = first ? goal : this.lifted + (goal - this.lifted) * (1 - Math.exp(-dt * 7))
    if (Math.abs(goal - lift) < 0.5) lift = goal
    if (lift === this.lifted) return
    this.lifted = lift
    if (lift) this.camera.setViewOffset(w, h, 0, lift, w, h)
    else this.camera.clearViewOffset()
    this.camera.updateProjectionMatrix()
  }

  // blink 讓脈衝星和磁星照自轉的節奏閃爍
  private blink(t: number) {
    for (const o of BLINKERS) {
      const m = this.galaxyMarks.get(o.id)
      if (!m) continue
      const ph = (t % o.blink!) / o.blink!
      const f = 0.2 + 0.8 * Math.exp(-ph * (o.blink! > 3 ? 40 : 8))
      const c = new THREE.Color(o.color).multiplyScalar(f)
      const col = m.geometry.getAttribute('color') as THREE.BufferAttribute
      col.setXYZ(0, c.r, c.g, c.b)
      col.needsUpdate = true
    }
  }

  // stopForm 結束形成過程。quiet 用在重新播放，不通知畫面
  stopForm(quiet = false) {
    if (!this.forming) return
    const host = this.forming.host
    if (host) {
      host.removeFromParent()
      this.showGroup(true)
    }
    const m = host ? undefined : this.galaxyMarks.get(this.forming.id)
    const cloud = this.cloudR.has(this.forming.id) ? m?.children[0] : undefined
    if (cloud) fadeCloud(cloud, 1)
    this.forming.f.group.removeFromParent()
    this.forming.f.dispose()
    this.forming = null
    this.controls.autoRotate = false
    this.lastMove = NaN
    if (!quiet) this.onForm?.(null, 0)
  }

  // showModel 在銀河系選中黑洞或太陽時放上模型
  private showModel(id: string | null) {
    if (this.gModel?.id === id) return
    if (this.gModel) {
      this.gModel.m.group.removeFromParent()
      this.gModel.m.dispose()
      this.gModel = null
    }
    if (!id || !this.close) return
    const w = this.warm?.id === id ? this.warm : null
    this.warm = null
    const m = w ? w.m : this.makeModel(id)
    if (!m) return
    m.trueSize?.(this.realSize)
    if (!w) this.close.scene.add(m.group)
    this.gModel = { id, m, r: m.reach ?? 1.6 }
  }

  private makeModel(id: string): GalaxyModel | null {
    const make: Record<string, () => GalaxyModel> = {
      sgra: sgrA,
      cygx1: cygX1,
      v404,
      gaiabh1: gaiaBH1,
      gaiabh3: gaiaBH3,
      sun: sunBall,
      st218: () => giantStar({ teff: 3200, radius: 2150 }),
      vycma: () =>
        giantStar({
          teff: 3490,
          radius: 1420,
          dust: 1,
          nebula: { color: '#b0583a', reach: 40, lopsided: 0.6, count: 12000 },
        }),
      betelgeuse: () =>
        giantStar({
          teff: 3600,
          radius: 764,
          bulge: true,
          nebula: { color: '#ff9a60', reach: 6, lopsided: 0.85, count: 3000 },
        }),
      antares: () =>
        giantStar({
          teff: 3660,
          radius: 680,
          companions: [{ name: '心宿二B', dist: 174, teff: 18500, size: 0.0076 }],
        }),
      rigel: () => giantStar({ teff: 12100, radius: 74 }),
      deneb: () => giantStar({ teff: 8525, radius: 203 }),
      etacar: () =>
        giantStar({
          teff: 9400,
          radius: 240,
          companions: [{ name: '海山二B', dist: 13.8, teff: 37000, size: 0.06 }],
        }),
      pistol: () => giantStar({ teff: 11800, radius: 306 }),
      polaris: () =>
        giantStar({
          teff: 6015,
          radius: 46,
          companions: [{ name: '北極星Ab', dist: 88, teff: 6900, size: 0.0226 }],
        }),
      canopus: () => giantStar({ teff: 7350, radius: 71 }),
      psrb1919: () => neutronStar({ spin: 1.337, beam: '#9fc8ff', field: '#7fa8ff' }),
      ter5ad: () => neutronStar({ spin: 0.12, beam: '#9fc8ff', field: '#7fa8ff' }),
      sgr1806: () => neutronStar({ spin: 7.6, beam: '#c8a8ff', field: '#b48cff', magnetar: true }),
    }
    return make[id]?.() ?? null
  }

  // prewarm 在飛過去的路上先建好模型並編譯著色程式
  private prewarm(id: string) {
    if (this.warm?.id === id) return
    this.dropWarm()
    const m = this.makeModel(id)
    if (!m) return
    const scene = new THREE.Scene()
    scene.add(m.group)
    this.warm = { id, scene, m }
    this.renderer.compileAsync(scene, this.camera).catch(() => {})
  }

  private dropWarm() {
    if (!this.warm) return
    this.warm.m.group.removeFromParent()
    this.warm.m.dispose()
    this.warm = null
  }

  // enterClose 換到天體自己的場景，背景是從它的位置看出去的銀河系
  private enterClose(id: string) {
    const spec = CLOSE[id]
    const p = this.galaxyPos(id)
    if (!spec || !p) return
    const dir = this.camera.position.clone().sub(this.controls.target).normalize()
    const cube = new THREE.WebGLCubeRenderTarget(768)
    const cc = new THREE.CubeCamera(1e-5, 20000, cube)
    cc.position.copy(p)
    const mark = this.galaxyMarks.get(id)
    const hidden = [mark, this.sunOrbit, id === 'sun' ? this.sunMark : null].filter(
      (x): x is THREE.Points | THREE.LineSegments => !!x && x.visible,
    )
    hidden.forEach((x) => (x.visible = false))
    const sprites: THREE.Object3D[] = []
    this.groups.get('galaxy')?.traverse((x) => {
      if (x instanceof THREE.Sprite && x.visible) sprites.push(x)
    })
    sprites.forEach((x) => (x.visible = false))
    const tuned: [THREE.ShaderMaterial, number, number][] = []
    this.groups.get('galaxy')?.traverse((x) => {
      const u = x instanceof THREE.Points && (x.material as THREE.ShaderMaterial).uniforms
      if (!u || !u.near || !u.floorPx || !(u.near.value > 0)) return
      const m = x.material as THREE.ShaderMaterial
      tuned.push([m, u.near.value, u.floorPx.value])
      u.near.value *= 0.12
      u.floorPx.value = 1
    })
    cc.update(this.renderer, this.scene)
    sprites.forEach((x) => (x.visible = true))
    tuned.forEach(([m, n, f]) => {
      m.uniforms.near!.value = n
      m.uniforms.floorPx!.value = f
    })
    hidden.forEach((x) => (x.visible = true))
    const scene = this.warm?.id === id ? this.warm.scene : new THREE.Scene()
    scene.background = cube.texture
    const o = GALAXY_OBJECT.get(id)
    const dot = new THREE.Points(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute([0, 0, 0], 3),
      ),
      new THREE.PointsMaterial({
        size: 7,
        sizeAttenuation: false,
        color: o?.color ?? '#ffffff',
        map: this.dotMap(),
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    dot.renderOrder = 20
    scene.add(dot)
    const start = (CLOSE_AT * AU_PER_KLY) / spec.unit
    this.close = { id, scene, cube, dot, start, from: p }
    this.showModel(id)
    const c = this.controls
    c.target.set(0, 0, 0)
    this.camera.position.copy(dir).multiplyScalar(start * 0.5)
    c.minDistance = spec.min
    c.maxDistance = start * 1.5
    c.zoomSpeed = 4
    this.flying = true
    this.flyGoal = null
    this.flyLag = null
    this.flyRate = 3.2
    this.flyDist =
      spec.view * (this.renderer.domElement.clientWidth < 768 ? (id === 'cygx1' ? 2.2 : 1.7) : 1)
    this.flyDir.copy(dir)
    if (id !== 'sgra') this.flyDir.add(new THREE.Vector3(0, 0.25, 0)).normalize()
    c.update()
    this.onClose?.(id, !!this.gModel?.m.trueSize)
  }

  // exitClose 回到銀河系場景，鏡頭留在天體附近
  private exitClose() {
    const cl = this.close
    if (!cl) return
    const dir = this.camera.position.clone().sub(this.controls.target).normalize()
    this.showModel(null)
    cl.cube.dispose()
    cl.dot.geometry.dispose()
    ;(cl.dot.material as THREE.PointsMaterial).dispose()
    this.close = null
    const c = this.controls
    c.zoomSpeed = 1
    c.maxDistance = 400
    this.camera.far = 20000
    this.camera.updateProjectionMatrix()
    const p = this.galaxyPos(cl.id) ?? cl.from
    c.target.copy(p)
    this.camera.position.copy(p).addScaledVector(dir, CLOSE_AT * 2.6)
    c.minDistance = CLOSE_AT * 0.6
    this.flying = false
    c.update()
    this.onClose?.(null, false)
  }

  // setRealSize 近看時切換黑洞照真實大小或放大
  setRealSize(on: boolean) {
    this.realSize = on
    this.gModel?.m.trueSize?.(on)
  }

  private dotTex: THREE.Texture | null = null
  private dotMap() {
    if (this.dotTex) return this.dotTex
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(0.3, 'rgba(255,255,255,0.5)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
    this.dotTex = new THREE.CanvasTexture(c)
    return this.dotTex
  }

  // showBall 把選取的恆星畫成球，大小依真實半徑放大
  private showBall(id: string | null): number {
    if (!this.ball || !this.ballMesh || !this.ballGlow || !this.starPts) return 0
    const size = this.starPts.geometry.getAttribute('size') as THREE.BufferAttribute
    if (this.ballIndex >= 0) {
      const old = NEAR_STARS[this.ballIndex]!
      size.setX(this.ballIndex, starSize(old.mag, old.dist))
      size.needsUpdate = true
    }
    const k = id ? NEAR_STARS.findIndex((s) => s.id === id) : -1
    this.ballIndex = k
    const st = NEAR_STARS[k]
    if (!st?.rad) {
      this.ball.visible = false
      return 0
    }
    size.setX(k, 0)
    size.needsUpdate = true
    const r = st.rad * STAR_R
    this.ballMesh.scale.set(r, r * (st.flat ?? 1), r)
    ;(this.ballMesh.material as THREE.ShaderMaterial).uniforms.color!.value.set(st.color)
    this.ballGlow.scale.setScalar(r * 4.5)
    this.ballGlow.material.color.set(st.color)
    this.ball.position.copy(this.starPos(st.id!)!)
    this.ball.visible = true
    return r
  }

  private behindBall(p: THREE.Vector3): boolean {
    const b = this.ball!.position
    const r = this.ballMesh!.scale.x
    const cam = this.camera.position
    const toB = b.clone().sub(cam)
    const toP = p.clone().sub(cam).normalize()
    const along = toB.dot(toP)
    return along > 0 && toB.lengthSq() - along * along < r * r * 1.4
  }

  private starPos(id: string): THREE.Vector3 | null {
    const k = NEAR_STARS.findIndex((s) => s.id === id)
    if (k < 0 || !this.starPts) return null
    const p = this.starPts.geometry.getAttribute('position') as THREE.BufferAttribute
    return new THREE.Vector3(p.getX(k), p.getY(k), p.getZ(k))
  }

  private follow(dt: number) {
    const own =
      this.scale === 'stars' ||
      this.scale === 'galaxy' ||
      this.scale === 'group' ||
      this.scale === 'lani' ||
      this.scale === 'web'
    if (this.driven || (!this.solar && !own)) return
    if (this.scale === 'lani' && this.selected?.startsWith('g:') && !this.flying) return
    this.closeSwitch()
    const pos = this.close
      ? new THREE.Vector3()
      : this.forming?.host
        ? this.forming.host.getWorldPosition(new THREE.Vector3())
        : this.selected
          ? this.scale === 'stars'
            ? this.starPos(this.selected)
            : this.scale === 'galaxy' || this.scale === 'group'
              ? this.galaxyPos(this.selected)
              : this.scale === 'lani'
                ? this.selected.startsWith('g:')
                  ? null
                  : laniSpot(this.selected)
                : this.scale === 'web'
                  ? webSpot(this.selected)
                  : this.solar!.position(this.selected)
          : this.flyGoal
    if (!pos || (!this.selected && !this.flying)) return
    const c = this.controls
    const before = c.target.clone()
    if (this.flying) {
      if (this.forming) this.flyLag = new THREE.Vector3()
      else if (!this.flyLag) this.flyLag = c.target.clone().sub(pos)
      this.flyLag.multiplyScalar(Math.exp(-dt * this.flyRate))
      if (this.flyDist === CLOSE_AT && !this.close) {
        const d0 = this.camera.position.distanceTo(c.target)
        if (this.flyLag.length() > d0 * 0.3) this.flyLag.setLength(d0 * 0.3)
      }
      c.target.copy(pos).add(this.flyLag)
    } else if (this.flyLag) {
      this.flyLag.multiplyScalar(Math.exp(-dt * this.flyRate))
      const d = this.camera.position.distanceTo(c.target)
      if (this.flyLag.length() < d * 1e-4) this.flyLag = null
      c.target.copy(pos).add(this.flyLag ?? new THREE.Vector3())
    } else c.target.copy(pos)
    this.camera.position.add(c.target.clone().sub(before))
    if (this.flying) {
      const off = this.camera.position.clone().sub(c.target)
      const d = off.length()
      const k = 1 - Math.exp(-dt * this.flyRate)
      const next =
        this.close || this.flyDist === CLOSE_AT || this.flyLog
          ? Math.exp(Math.log(d) + (Math.log(this.flyDist) - Math.log(d)) * k)
          : d + (this.flyDist - d) * k
      off
        .normalize()
        .lerp(this.flyDir, 1 - Math.exp(-dt * this.flyRate * 0.9))
        .setLength(next)
      this.camera.position.copy(c.target).add(off)
      if (
        Math.abs(next - this.flyDist) < this.flyDist * 0.01 &&
        this.flyLag!.length() < this.flyDist * 0.01
      ) {
        this.flying = false
        this.flyGoal = null
        this.flyLog = false
      }
    }
  }

  // closeSwitch 在飛到夠近時換到近看，拉遠時換回銀河系
  private closeSwitch() {
    const id = this.selected
    if (this.scale !== 'galaxy' || !id || !CLOSE[id] || this.driven || this.forming) return
    const d = this.camera.position.distanceTo(this.controls.target)
    if (!this.close && d < CLOSE_AT * 2) this.enterClose(id)
    else if (this.close && !this.flying && d > this.close.start * 1.2) this.exitClose()
  }

  // labelPos 是標籤在目前場景的位置。近看時其他天體只看方向
  private labelPos(l: Label): THREE.Vector3 | null {
    const cl = this.close
    if (!cl) return l.pos
    if (!l.id) return null
    if (l.id === cl.id) return new THREE.Vector3()
    const d = l.pos.clone().sub(cl.from)
    if (d.lengthSq() < 1e-12) return null
    return d
      .normalize()
      .multiplyScalar(this.camera.far * 0.5)
      .add(this.camera.position)
  }

  // pick 找出畫面上離 x、y 最近的天體
  pick(x: number, y: number): string | null {
    if (
      this.scale !== 'solar' &&
      this.scale !== 'stars' &&
      this.scale !== 'galaxy' &&
      this.scale !== 'group' &&
      this.scale !== 'lani' &&
      this.scale !== 'web'
    )
      return null
    const lani = this.scale === 'lani' || this.scale === 'web'
    let best: string | null = null
    let bestD = 24
    this.labels.forEach((l, i) => {
      const s = this.spots[i]
      if (!l.id || !s?.on) return
      const onText =
        lani &&
        x > s.x - 10 &&
        x < s.x + 16 + l.name.length * 13 &&
        y > s.y - 12 &&
        y < s.y + (l.note ? 26 : 14)
      const d = onText ? 0 : Math.hypot(s.x - x, s.y - y)
      const r = lani ? 0 : this.screenRadius(l)
      if (d < Math.max(bestD, r) && (best === null || d < bestD)) {
        best = l.id
        bestD = d
      }
    })
    if (!best && this.scale === 'galaxy') return this.pickCatalog(x, y)
    if (best || this.scale !== 'lani' || !this.lani.galaxiesOn()) return best
    const w = this.el.clientWidth
    const h = this.el.clientHeight
    const v = new THREE.Vector3()
    const k = pickGalaxy(x, y, 8, (p) => {
      v.copy(p).project(this.camera)
      if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return null
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }
    })
    return k >= 0 ? `g:${k}` : null
  }

  setGalaxyLayers(on: CatalogLayers) {
    this.catOn = { ...on }
    for (const id of Object.keys(on) as CatalogId[]) {
      const pts = this.catPts.get(id)
      if (pts) pts.visible = on[id]
      else if (on[id]) void loadCatalog(id).then((rows) => this.buildCatalog(id, rows))
    }
  }

  private buildCatalog(id: CatalogId, rows: Row[]) {
    if (this.catPts.has(id)) return
    const galaxy = this.groups.get('galaxy')
    if (!galaxy || !this.local) return
    const sun = sunLocal(0)
    const pos: number[] = []
    const col: number[] = []
    const size: number[] = []
    const c = new THREE.Color(CATALOG_COLOR[id])
    const px = id === 'globulars' ? 8 : id === 'magnetars' ? 7 : 4.5
    for (const r of rows) {
      const v = sun.clone().add(gal(galactic(r[1], r[2]), r[3] / 1000))
      pos.push(v.x, v.y, v.z)
      col.push(c.r, c.g, c.b)
      size.push(px)
    }
    const pts = points(pos, col, size, 1, 2.5)
    pts.visible = this.catOn[id]
    ;(id === 'globulars' ? galaxy : this.local).add(pts)
    this.catPts.set(id, pts)
    if (this.selected && parseCatalogId(this.selected)?.cat === id) this.select(this.selected)
  }

  private markCatalog(cat: CatalogId, k: number) {
    const pts = this.catPts.get(cat)
    const a = pts?.geometry.getAttribute('position')
    if (!pts?.parent || !a) return
    if (!this.catMark) {
      this.catMark = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: markTexture(),
          sizeAttenuation: false,
          depthTest: false,
          transparent: true,
        }),
      )
      this.catMark.scale.setScalar(0.035)
      this.catMark.renderOrder = 10
    }
    pts.parent.add(this.catMark)
    this.catMark.position.set(a.getX(k), a.getY(k), a.getZ(k))
    this.catMark.visible = true
  }

  private pickCatalog(x: number, y: number): string | null {
    const w = this.el.clientWidth
    const h = this.el.clientHeight
    const v = new THREE.Vector3()
    let best: string | null = null
    let bestD = 9
    for (const [id, pts] of this.catPts) {
      if (!pts.visible) continue
      const a = pts.geometry.getAttribute('position')
      pts.updateMatrixWorld()
      for (let k = 0; k < a.count; k++) {
        v.set(a.getX(k), a.getY(k), a.getZ(k)).applyMatrix4(pts.matrixWorld).project(this.camera)
        if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue
        const d = Math.hypot(((v.x + 1) / 2) * w - x, ((1 - v.y) / 2) * h - y)
        if (d < bestD) {
          bestD = d
          best = `c:${id}:${k}`
        }
      }
    }
    return best
  }

  setLaniLayers(on: LaniLayers) {
    this.lani.setLayers(on)
  }

  setLaniTime(gyr: number) {
    this.lani.setTime(gyr)
  }

  private screenRadius(l: Label) {
    if (this.scale === 'galaxy') return 0
    const st = this.scale === 'stars' && l.id ? NEAR_STARS.find((s) => s.id === l.id) : null
    const r = st
      ? l.id === this.selected
        ? (st.rad ?? 0) * STAR_R
        : 0
      : l.id
        ? (this.solar?.radius(l.id) ?? 0)
        : 0
    if (!r) return 0
    const d = this.camera.position.distanceTo(l.pos)
    const h = this.el.clientHeight
    return (r / (d * Math.tan((this.camera.fov * Math.PI) / 360))) * (h / 2)
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop)
    if (this.paused) return
    const t = this.clock()
    this.updatePlanets(t)
    this.move(t)
    if (
      this.scale === 'stars' ||
      this.scale === 'galaxy' ||
      this.scale === 'group' ||
      this.scale === 'lani' ||
      this.scale === 'web'
    ) {
      const now = performance.now()
      this.follow(Math.min(0.1, (now - this.lastReal) / 1000))
      this.lastReal = now
    }
    if (this.scale === 'galaxy') this.blink(performance.now() / 1000)
    this.shakeOff.set(0, 0, 0)
    this.liftView(!!this.forming)
    if (this.forming) {
      const fm = this.forming
      const m = fm.host ?? this.galaxyMarks.get(fm.id)
      const tnow = performance.now()
      if (!fm.paused)
        fm.sec = Math.min(fm.f.length, fm.sec + Math.min(0.1, (tnow - fm.tick) / 1000) * FORM_RATE)
      fm.tick = tnow
      const sec = fm.sec
      const still = fm.paused || sec >= fm.f.length
      if (!m || this.scale !== (fm.host ? 'group' : 'galaxy')) this.stopForm()
      else {
        m.visible = true
        const cr = fm.host ? 1 : (fm.cr ?? 1)
        const px =
          this.renderer.getDrawingBufferSize(new THREE.Vector2()).y /
          (2 * Math.tan((this.camera.fov * Math.PI) / 360))
        const shake = fm.f.update(sec, px, cr) * (still ? 0 : 1)
        if (fm.f.view) {
          this.flyDist = cr * fm.f.view(sec)
          this.flying = true
          this.flyRate = 1.5
        }
        const [a, b] = fm.f.fadeIn
        const t = Math.min(1, Math.max(0, (sec - a) / (b - a)))
        if (!fm.host && this.cloudR.has(fm.id) && m.children[0])
          fadeCloud(m.children[0], t * t * (3 - 2 * t))
        if (shake) {
          const d = this.camera.position.distanceTo(this.controls.target) * shake
          this.shakeOff.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          this.shakeOff.multiplyScalar(d)
        }
        if (Math.abs(sec - fm.last) > 0.1 || (sec >= fm.f.length && fm.last < fm.f.length)) {
          fm.last = sec
          this.onForm?.(sec, fm.f.length)
        }
      }
    }
    const moving = this.driven
    if (!moving) this.controls.update()
    if (this.gModel) {
      this.camera.updateMatrixWorld()
      if (this.gModel.m.facing) this.gModel.m.group.quaternion.copy(this.camera.quaternion)
      this.gModel.m.tick(performance.now() / 1000, this.camera)
    }
    if (this.scale === 'lani') {
      this.camera.updateMatrixWorld()
      this.lani.tick(performance.now() / 1000, this.camera)
    }
    if (this.scale === 'web') this.web.tick(this.camera)
    const camD = this.camera.position.distanceTo(this.controls.target)
    const near = this.close
      ? Math.min(camD * 0.002, 0.05)
      : THREE.MathUtils.clamp(camD * 0.002, 1e-6, 0.01)
    const far = this.close ? Math.max(2e4, camD * 20) : this.camera.far
    if (Math.abs(near - this.camera.near) > near * 0.2 || far !== this.camera.far) {
      this.camera.near = near
      this.camera.far = far
      this.camera.updateProjectionMatrix()
    }
    if (this.close) {
      const reach = (this.gModel?.r ?? 2) * 25
      const f = THREE.MathUtils.clamp(Math.log(camD / reach) / Math.log(8), 0, 1)
      ;(this.close.dot.material as THREE.PointsMaterial).opacity = f
      this.close.dot.visible = f > 0
    }
    this.camera.position.add(this.shakeOff)
    this.renderer.render(this.close ? this.close.scene : this.scene, this.camera)
    this.camera.position.sub(this.shakeOff)
    const w = this.el.clientWidth
    const h = this.el.clientHeight
    const cam = this.camera.position
    const focal = h / 2 / Math.tan((this.camera.fov * Math.PI) / 360)
    const gm = this.gModel?.m.group
    const gp = gm ? gm.getWorldPosition(new THREE.Vector3()) : null
    const gd = gp ? cam.distanceTo(gp) : 0
    const gs = gp ? gp.clone().project(this.camera) : null
    const gr = gp && this.gModel ? ((this.gModel.r / Math.max(1e-6, gd)) * focal) / (h / 2) : 0
    this.spots = this.labels.map((l) => {
      const lp = this.labelPos(l)
      if (!lp) return { x: 0, y: 0, on: false }
      this.v.copy(lp).project(this.camera)
      const masked =
        !!gs &&
        l.id !== this.gModel?.id &&
        cam.distanceTo(lp) > gd &&
        Math.hypot((this.v.x - gs.x) * (w / h), this.v.y - gs.y) < gr
      const gap =
        this.scale !== 'galaxy' || !l.id || l.note === '這時候還沒形成'
          ? 0
          : this.gModel?.id === l.id
            ? this.gModel.r
            : this.close
              ? 0
              : (this.cloudR.get(l.id) ?? 0)
      const shift = gap ? Math.min(w / 3, (gap / Math.max(1e-6, cam.distanceTo(lp))) * focal) : 0
      const near = !!this.close || !l.near || cam.distanceTo(lp) < l.near
      const big = l.id !== undefined && l.id === this.selected && this.screenRadius(l) > 24
      const hid =
        !!this.ball?.visible &&
        l.id !== this.selected &&
        cam.distanceTo(lp) > cam.distanceTo(this.ball.position) &&
        this.behindBall(l.pos)
      return {
        x: ((this.v.x + 1) / 2) * w + shift,
        y: ((1 - this.v.y) / 2) * h,
        on:
          !this.forming &&
          !moving &&
          near &&
          !l.off &&
          !big &&
          !hid &&
          !masked &&
          this.v.z < 1 &&
          Math.abs(this.v.x) < 1.1 &&
          Math.abs(this.v.y) < 1.1,
      }
    })
    this.onFrame?.(this.spots.map((p) => ({ ...p })))
  }

  // focus 回傳內一級在這個場景裡的位置，和鏡頭靠近它的方向
  private focus(base: Base): Focus | null {
    const dir = base.pos.clone().sub(base.target).normalize()
    if (this.scale === 'solar') {
      const f = this.solar?.position('earth')?.clone()
      if (!f || f.lengthSq() < 1e-6) return { target: new THREE.Vector3(), dir }
      const up = new THREE.Vector3(0, 1, 0)
      const side = new THREE.Vector3().crossVectors(up, f).normalize()
      const pick = (sgn: number) =>
        side.clone().multiplyScalar(sgn).addScaledVector(up, 0.75).normalize()
      let d = pick(1)
      const right = new THREE.Vector3().crossVectors(d.clone().negate(), up).normalize()
      if (right.dot(f.clone().negate()) > 0) d = pick(-1)
      return { target: f, dir: d }
    }
    if (this.scale === 'galaxy' && this.sunMark)
      return { target: this.sunMark.getWorldPosition(new THREE.Vector3()), dir }
    return { target: new THREE.Vector3(), dir }
  }

  // flyPose 依照縮放進度放鏡頭。x 是和原位的對數距離，theta 是繞垂直軸的角度，kick 是加寬的視角
  flyPose(x: number, theta: number, kick: number, start: boolean | Base) {
    if (!this.driven) {
      this.driven = true
      this.saved = null
      this.selected = null
      this.flying = false
      this.controls.enabled = false
      this.camera.far = 1e7
      if (typeof start === 'object') {
        this.camera.position.copy(start.pos)
        this.controls.target.copy(start.target)
        this.camera.fov = start.fov
      }
      const here = this.scale === 'sky' || start !== false
      this.flyBase = {
        pos: here ? this.camera.position.clone() : HOME[this.scale]!.clone(),
        target: here ? this.controls.target.clone() : new THREE.Vector3(),
        fov: here ? this.camera.fov : 45,
      }
    }
    const b = this.flyBase!
    if (this.scale === 'sky') {
      this.camera.fov = Math.min(150, b.fov * Math.exp(0.9 * Math.max(0, x)))
    } else {
      poseAt(
        x,
        legIn(this.scale),
        theta,
        b,
        this.focus(b),
        this.camera.position,
        this.controls.target,
      )
      this.camera.lookAt(this.controls.target)
      this.camera.fov = b.fov + kick
    }
    this.camera.updateProjectionMatrix()
  }

  pose(): Base {
    return {
      pos: this.camera.position.clone(),
      target: this.controls.target.clone(),
      fov: this.camera.fov,
    }
  }

  release() {
    if (!this.driven) return
    this.driven = false
    this.flyBase = null
    this.controls.enabled = true
    this.camera.far = 20000
    this.camera.fov = this.scale === 'sky' ? 70 : 45
    this.camera.updateProjectionMatrix()
    this.controls.update()
  }

  zoom(f: number) {
    if (this.scale === 'sky') {
      this.camera.fov = THREE.MathUtils.clamp(this.camera.fov * f, 20, 100)
      this.camera.updateProjectionMatrix()
      return
    }
    const c = this.controls
    const off = this.camera.position.clone().sub(c.target)
    off.setLength(Math.min(c.maxDistance, Math.max(c.minDistance, off.length() * f)))
    this.camera.position.copy(c.target).add(off)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.observer.disconnect()
    this.controls.dispose()
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      const mat = m.material as THREE.Material | undefined
      mat?.dispose()
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
