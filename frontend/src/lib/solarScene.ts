// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import earthDay from '../assets/earth/day-2048.webp'
import { BODIES, BODY, RING_URL, helio, texURL, type Body } from './spaceBodies'
import { planetXYZ } from './spaceData'

export const AU = 10
const SUN_R = 1.6
const SPIN = 4000
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)
const SYNODIC = 29.530589
const AU_KM = 149_597_870.7

// 顯示用的半徑。真實比例下行星小到看不見，所以用平方根放大
export function shownRadius(b: Body): number {
  if (b.id === 'sun') return SUN_R
  return Math.max(0.06, 0.11 * Math.sqrt(b.radiusKm / 1000))
}

function ecl(v: [number, number, number], k: number) {
  return new THREE.Vector3(v[0] * k, v[2] * k, -v[1] * k)
}

// squash 在壓縮距離模式把離太陽的距離換成平方根，內行星拉開，外行星拉近
function squash(v: THREE.Vector3, k: number): THREE.Vector3 {
  if (k <= 0) return v
  const l = v.length()
  if (l < 1e-9) return v
  const f = (AU * 4 * Math.sqrt(l / AU)) / l
  return v.multiplyScalar(1 + (f - 1) * k)
}

interface Node {
  body: Body
  holder: THREE.Group
  spin: THREE.Mesh
  r: number
  orbitR: number
  phase: number
  baseR?: number
  baseOrbit?: number
  ring?: THREE.Object3D
  moonRing?: THREE.Object3D
}

// SolarSystem 畫太陽、行星、矮行星、衛星和彗星的球體模型
export class SolarSystem {
  group = new THREE.Group()
  nodes = new Map<string, Node>()
  private loader = new THREE.TextureLoader()
  onTexture: ((t: THREE.Texture) => void) | null = null
  private tails: { id: string; pts: THREE.Points; seed: number[] }[] = []
  private dots: THREE.Points
  private asteroids: THREE.Points
  private dotList: Node[] = []
  private orbits = new Map<string, { line: THREE.LineSegments; base: number }>()
  private trails: { body: Body; line: THREE.Line; days: number; at: number; sq: number }[] = []
  private statics: { attr: THREE.BufferAttribute; raw: Float32Array }[] = []
  private sq = 0
  private sqGoal = 0
  private sz = 0
  private szGoal = 0
  private started = false

  constructor(
    points: (pos: number[], col: number[], size: number[]) => THREE.Points,
    lines: (pos: number[], color: string, opacity: number) => THREE.LineSegments,
  ) {
    const g = this.group
    g.add(new THREE.AmbientLight('#ffffff', 0.12))
    g.add(new THREE.PointLight('#ffffff', 2.6, 0, 0))
    g.add(points([0, 0, 0], [1, 0.8, 0.45], [40]))

    for (const b of BODIES) {
      if (!b.orbit) continue
      const orbit: number[] = []
      let prev: THREE.Vector3 | null = null
      const n = b.kind === '彗星' ? 720 : 256
      for (let k = 0; k <= n; k++) {
        const v = ecl(planetXYZ(b.orbit, 0, (k / n) * 360 - 180), AU)
        if (prev) orbit.push(prev.x, prev.y, prev.z, v.x, v.y, v.z)
        prev = v
      }
      const base =
        b.kind === '彗星' || b.kind === '星際天體'
          ? 0.2
          : b.kind === '矮行星' || b.kind === '小行星'
            ? 0.08
            : 0.35
      const line = lines(orbit, b.color, base)
      this.keep(line)
      this.orbits.set(b.id, { line, base })
      g.add(line)
      if (b.kind.endsWith('行星') && b.kind !== '矮行星' && b.kind !== '小行星') this.addTrail(b)
    }

    for (const b of BODIES) {
      if (!b.path) continue
      const trail: number[] = []
      for (let k = 4; k < b.path.length; k += 4) {
        const p0 = ecl([b.path[k - 3]!, b.path[k - 2]!, b.path[k - 1]!], AU)
        const p1 = ecl([b.path[k + 1]!, b.path[k + 2]!, b.path[k + 3]!], AU)
        trail.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z)
      }
      g.add(this.keep(lines(trail, b.color, 0.3)))
    }

    this.asteroids = this.belt(points, 4200, 2.2, 3.2, 0.5, false, [0.3, 0.27, 0.24], 3)
    g.add(this.keep(this.asteroids))
    g.add(this.keep(this.belt(points, 16000, 30, 50, 5, true, [0.45, 0.54, 0.7], 5)))

    const rank = new Map<string, number>()
    const sibs = new Map<string, Body[]>()
    for (const b of BODIES) if (b.parent) sibs.set(b.parent, [...(sibs.get(b.parent) ?? []), b])
    for (const list of sibs.values())
      list.sort((x, y) => x.moon!.km - y.moon!.km).forEach((b, k) => rank.set(b.id, k))
    for (const b of BODIES) {
      if (b.kind === '區域') continue
      const node = this.makeNode(b)
      if (b.parent) {
        const parent = this.nodes.get(b.parent)!
        const k = rank.get(b.id) ?? 0
        node.orbitR = parent.r * (b.parent === 'saturn' ? 3 : 1.9) + 0.25 + k * 0.35
        node.phase = k * 2.1
        const ring: number[] = []
        for (let i = 0; i < 96; i++) {
          const a0 = (i / 96) * Math.PI * 2
          const a1 = ((i + 1) / 96) * Math.PI * 2
          ring.push(
            Math.cos(a0) * node.orbitR,
            0,
            Math.sin(a0) * node.orbitR,
            Math.cos(a1) * node.orbitR,
            0,
            Math.sin(a1) * node.orbitR,
          )
        }
        node.baseOrbit = node.orbitR
        node.moonRing = lines(ring, '#9aa7bd', 0.25)
        parent.holder.add(node.moonRing)
      }
      this.nodes.set(b.id, node)
      g.add(node.holder)
    }

    this.dotList = [...this.nodes.values()].filter((n) => n.body.id !== 'sun')
    this.dots = points(
      this.dotList.flatMap(() => [0, 0, 0]),
      this.dotList.flatMap((n) => new THREE.Color(n.body.color).toArray()),
      this.dotList.map((n) => (n.body.parent ? 3 : n.body.radiusKm > 20000 ? 8 : 5)),
    )
    ;(this.dots.material as THREE.ShaderMaterial).depthTest = true
    g.add(this.dots)

    this.tails = []
    for (const b of BODIES) {
      if (b.kind !== '彗星') continue
      const tp: number[] = []
      const tc: number[] = []
      const ts: number[] = []
      const seed: number[] = []
      for (let i = 0; i < 700; i++) {
        tp.push(0, 0, 0)
        const k = Math.pow(Math.random(), 1.6)
        const f = 1 - k
        tc.push(0.6 * f, 0.8 * f, f)
        ts.push(5 * f + 1)
        const a = Math.random() * Math.PI * 2
        const r = Math.sqrt(Math.random())
        seed.push(k, Math.cos(a) * r, Math.sin(a) * r)
      }
      const pts = points(tp, tc, ts)
      this.tails.push({ id: b.id, pts, seed })
      g.add(pts)
    }
  }

  private keep<T extends THREE.Object3D & { geometry: THREE.BufferGeometry }>(o: T): T {
    const attr = o.geometry.getAttribute('position') as THREE.BufferAttribute
    this.statics.push({ attr, raw: Float32Array.from(attr.array as Float32Array) })
    return o
  }

  // setCompact 切換壓縮距離
  setCompact(on: boolean) {
    this.sqGoal = on ? 1 : 0
    if (!this.started) this.applySquash(this.sqGoal)
  }

  get isTrueSize() {
    return this.szGoal === 1
  }

  // setTrueSize 切換天體大小和衛星距離是否照真實比例
  setTrueSize(on: boolean) {
    this.szGoal = on ? 1 : 0
    if (!this.started) this.applySize(this.szGoal)
  }

  private applySquash(k: number) {
    this.sq = k
    const v = new THREE.Vector3()
    for (const { attr, raw } of this.statics) {
      for (let i = 0; i < attr.count; i++) {
        squash(v.set(raw[i * 3]!, raw[i * 3 + 1]!, raw[i * 3 + 2]!), k)
        attr.setXYZ(i, v.x, v.y, v.z)
      }
      attr.needsUpdate = true
    }
  }

  private sizeAt(n: Node, k: number) {
    const base = n.baseR ?? n.r
    if (n.body.path || k <= 0) return base
    const real = (n.body.radiusKm / AU_KM) * AU
    return base * Math.pow(real / base, k)
  }

  private applySize(k: number) {
    this.sz = k
    for (const n of this.nodes.values()) {
      const b = n.body
      if (b.path) continue
      n.baseR ??= n.r
      n.r = this.sizeAt(n, k)
      const shape = b.shape ?? [1, 1, 1]
      n.spin.scale.set(n.r * shape[0], n.r * shape[1], n.r * shape[2])
      n.ring?.scale.setScalar(n.r / n.baseR)
      if (b.moon && n.baseOrbit) {
        const real = (b.moon.km / AU_KM) * AU
        n.orbitR = n.baseOrbit * Math.pow(real / n.baseOrbit, k)
        n.moonRing?.scale.setScalar(n.orbitR / n.baseOrbit)
      }
    }
  }

  private blend(dt: number) {
    const step = (cur: number, goal: number) => {
      const next = cur + (goal - cur) * (1 - Math.exp(-dt * 4))
      return Math.abs(goal - next) < 0.002 ? goal : next
    }
    if (this.sq !== this.sqGoal) this.applySquash(step(this.sq, this.sqGoal))
    if (this.sz !== this.szGoal) this.applySize(step(this.sz, this.szGoal))
  }

  private place(v: [number, number, number]) {
    return squash(ecl(v, AU), this.sq)
  }

  // addTrail 在行星後面畫一段剛走過的路。地球畫從今年一月一日到現在
  private addTrail(b: Body) {
    const n = 64
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Array(n * 3).fill(0), 3))
    const c = new THREE.Color(b.color).lerp(new THREE.Color('#ffffff'), 0.45)
    const col: number[] = []
    for (let i = 0; i < n; i++) {
      const k = (1 - i / (n - 1)) ** 1.3
      col.push(c.r * k, c.g * k, c.b * k)
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    const period = 365.25 * Math.pow(b.orbit!.el[0]!, 1.5)
    this.trails.push({ body: b, line, days: period / 8, at: NaN, sq: NaN })
    this.group.add(line)
  }

  private updateTrails(t: number) {
    for (const tr of this.trails) {
      let span = tr.days * 86400_000
      if (tr.body.id === 'earth') {
        const y = new Date(t).getUTCFullYear()
        span = Math.max(86400_000, t - Date.UTC(y, 0, 1))
      }
      const attr = tr.line.geometry.getAttribute('position') as THREE.BufferAttribute
      const n = attr.count
      // 時間移動不到一小段時，軌跡看起來不會變，就不重算
      if (tr.sq === this.sq && Math.abs(t - tr.at) < span / (n - 1) / 4) continue
      tr.at = t
      tr.sq = this.sq
      for (let i = 0; i < n; i++) {
        const v = this.place(helio(tr.body, t - (span * i) / (n - 1))!)
        attr.setXYZ(i, v.x, v.y, v.z)
      }
      attr.needsUpdate = true
      tr.line.geometry.computeBoundingSphere()
    }
  }

  // zoomBelt 讓鏡頭靠近時小行星帶的點變大一點
  zoomBelt(dist: number) {
    const k = Math.min(2.6, Math.max(1, Math.sqrt(300 / Math.max(dist, 1))))
    ;(this.asteroids.material as THREE.ShaderMaterial).uniforms.px!.value = k
  }

  // highlight 讓選中天體的軌道變亮，其他的變暗
  highlight(id: string | null) {
    const pick = id ? (BODY.get(id)?.parent ?? id) : null
    for (const [k, o] of this.orbits) {
      const m = o.line.material as THREE.LineBasicMaterial
      m.opacity = !pick ? o.base : k === pick ? 0.85 : o.base * 0.45
    }
  }

  private belt(
    points: (pos: number[], col: number[], size: number[]) => THREE.Points,
    n: number,
    from: number,
    to: number,
    half: number,
    donut: boolean,
    c: [number, number, number],
    seed: number,
  ) {
    let s = seed
    const r = () => {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 4294967296
    }
    const pos: number[] = []
    const col: number[] = []
    const size: number[] = []
    for (let i = 0; i < n; i++) {
      const rad = (from + r() * (to - from)) * AU
      const a = r() * Math.PI * 2
      const e = donut ? Math.sqrt(1 - ((rad / AU - (from + to) / 2) / ((to - from) / 2)) ** 2) : 1
      pos.push(Math.cos(a) * rad, (r() * 2 - 1) * half * e * AU, Math.sin(a) * rad)
      const k = 0.7 + r() * 0.6
      col.push(c[0] * k, c[1] * k, c[2] * k)
      size.push(1 + r() * 0.7)
    }
    return points(pos, col, size)
  }

  private texture(url: string) {
    const t = this.loader.load(url, (x) => this.onTexture?.(x))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }

  private probe(b: Body): Node {
    const r = 0.05
    const holder = new THREE.Group()
    const dishGeo = new THREE.SphereGeometry(1, 28, 6, 0, Math.PI * 2, 0, 0.62)
    dishGeo.rotateX(-Math.PI / 2)
    const spin = new THREE.Mesh(
      dishGeo,
      new THREE.MeshStandardMaterial({ color: '#f2f2f2', side: THREE.DoubleSide, roughness: 0.6 }),
    )
    spin.scale.setScalar(r)
    const bus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10),
      new THREE.MeshStandardMaterial({ color: '#b8893a', metalness: 0.4, roughness: 0.5 }),
    )
    bus.rotation.x = Math.PI / 2
    bus.position.z = -0.55
    const boom = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 2.6, 6),
      new THREE.MeshStandardMaterial({ color: '#9a9a9a' }),
    )
    boom.rotation.z = Math.PI / 2
    boom.position.set(1.4, 0, -0.55)
    spin.add(bus, boom)
    holder.add(spin)
    void import('./nasaModels')
      .then((m) => m.loadNasaModel('voyager'))
      .then((g) => {
        if (!g) return
        g.scale.setScalar(r * 6)
        g.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return
          const m = o.material
          if (m instanceof THREE.MeshStandardMaterial) m.emissive.set('#3a3a3a')
        })
        holder.remove(spin)
        holder.add(g)
      })
      .catch(() => {})
    return { body: b, holder, spin, r, orbitR: 0, phase: 0 }
  }

  private makeNode(b: Body): Node {
    if (b.path) return this.probe(b)
    const r = shownRadius(b)
    const holder = new THREE.Group()
    const tilt = new THREE.Group()
    tilt.rotation.z = ((b.tilt ?? 0) * Math.PI) / 180
    holder.add(tilt)
    const url = b.tex === 'earth' ? earthDay : texURL(b)
    const geo = new THREE.SphereGeometry(1, b.id === 'sun' ? 64 : 48, b.id === 'sun' ? 48 : 32)
    const mat =
      b.id === 'sun'
        ? new THREE.MeshBasicMaterial({ map: url ? this.texture(url) : null, color: '#ffe2b0' })
        : new THREE.MeshStandardMaterial({
            map: url ? this.texture(url) : null,
            color: url ? '#ffffff' : b.kind === '彗星' ? '#6b655e' : b.color,
            roughness: 1,
            metalness: 0,
          })
    const spin = new THREE.Mesh(geo, mat)
    const shape = b.shape ?? [1, 1, 1]
    spin.scale.set(r * shape[0], r * shape[1], r * shape[2])
    tilt.add(spin)
    if (b.model) this.attachModel(spin, b.model)
    const ring = b.id === 'saturn' && RING_URL ? this.ring(r, RING_URL) : undefined
    if (ring) tilt.add(ring)
    return { body: b, holder, spin, r, orbitR: 0, phase: 0, ring }
  }

  private attachModel(spin: THREE.Mesh, id: string) {
    void import('./nasaModels')
      .then((m) => m.loadNasaModel(id))
      .then((g) => {
        if (!g) return
        g.scale.setScalar(2)
        ;(spin.material as THREE.Material).visible = false
        spin.add(g)
      })
      .catch(() => {})
  }

  private ring(r: number, url: string) {
    const inner = r * 1.24
    const outer = r * 2.27
    const geo = new THREE.RingGeometry(inner, outer, 128, 1)
    const pos = geo.attributes.position as THREE.BufferAttribute
    const uv = geo.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const d = Math.hypot(pos.getX(i), pos.getY(i))
      uv.setXY(i, (d - inner) / (outer - inner), 0.5)
    }
    const tex = this.texture(url)
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: tex,
        color: '#cfc4ad',
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    )
    mesh.rotation.x = -Math.PI / 2
    return mesh
  }

  // update 依照時間 t 放好每個天體。dt 是真實經過的秒數，用來自轉
  update(t: number, dt: number) {
    this.started = true
    this.blend(dt)
    const days = (t - Date.UTC(2000, 0, 1, 12)) / 86400_000
    for (const n of this.nodes.values()) {
      const b = n.body
      if (b.rotH) n.spin.rotation.y += (dt * SPIN * Math.PI * 2) / (b.rotH * 3600)
      if (b.orbit || b.path) {
        n.holder.position.copy(this.place(helio(b, t)!))
        if (b.path) n.holder.lookAt(0, 0, 0)
      } else if (b.parent) {
        const parent = this.nodes.get(b.parent)!
        let a = n.phase + (2 * Math.PI * days) / b.moon!.days
        if (b.id === 'moon') {
          const e = parent.holder.position
          a = Math.atan2(-e.z, -e.x) + (2 * Math.PI * (t - NEW_MOON)) / (SYNODIC * 86400_000)
        }
        n.holder.position.set(
          parent.holder.position.x + Math.cos(a) * n.orbitR,
          parent.holder.position.y,
          parent.holder.position.z - Math.sin(a) * n.orbitR,
        )
      }
    }
    const attr = this.dots.geometry.getAttribute('position') as THREE.BufferAttribute
    this.dotList.forEach((n, k) => {
      const p = n.holder.position
      attr.setXYZ(k, p.x, p.y, p.z)
    })
    attr.needsUpdate = true
    this.updateTrails(t)
    this.updateTail(t)
  }

  private updateTail(t: number) {
    for (const tl of this.tails) {
      const h = this.nodes.get(tl.id)
      if (!h) continue
      const p = h.holder.position
      const d = ecl(helio(h.body, t)!, 1).length()
      const len = Math.max(0, (4 - d) / 4) * 6
      const dir = p.clone().normalize()
      const u = new THREE.Vector3(0, 1, 0).cross(dir).normalize()
      const v = dir.clone().cross(u)
      const attr = tl.pts.geometry.getAttribute('position') as THREE.BufferAttribute
      const sd = tl.seed
      for (let i = 0; i < attr.count; i++) {
        const k = sd[i * 3]! * len
        const w = 0.04 + sd[i * 3]! * len * 0.12
        const x = sd[i * 3 + 1]! * w
        const y = sd[i * 3 + 2]! * w
        attr.setXYZ(
          i,
          p.x + dir.x * k + u.x * x + v.x * y,
          p.y + dir.y * k + u.y * x + v.y * y,
          p.z + dir.z * k + u.z * x + v.z * y,
        )
      }
      attr.needsUpdate = true
      tl.pts.visible = len > 0.05
    }
  }

  position(id: string): THREE.Vector3 | null {
    const n = this.nodes.get(id)
    if (n) return n.holder.position
    if (id === 'belt') return squash(new THREE.Vector3(0, 0, -2.7 * AU), this.sq)
    if (id === 'kuiper') return squash(new THREE.Vector3(0, 0, -42 * AU), this.sq)
    return null
  }

  radius(id: string): number {
    return this.nodes.get(id)?.r ?? 0
  }

  // goalRadius 回傳切換比例完成後的半徑
  goalRadius(id: string): number {
    const n = this.nodes.get(id)
    return n ? this.sizeAt(n, this.szGoal) : 0
  }

  static bodies(): Body[] {
    return BODIES
  }

  static body(id: string): Body | undefined {
    return BODY.get(id)
  }
}
