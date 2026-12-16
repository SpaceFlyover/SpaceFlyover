// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import { normalise } from './satModels'

const files = import.meta.glob('../assets/models/*.glb', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

// NASA 3D Resources 的模型，對應到 NORAD 編號
const BY_NORAD: Record<string, number[]> = {
  iss: [25544],
  hubble: [20580],
  aqua: [27424],
  landsat8: [39084],
  suomi: [37849],
  gpm: [39574],
  icesat2: [43613],
  oco2: [40059],
  chandra: [25867],
  fermi: [33053],
  sdo: [36395],
  hinode: [29479],
  sorce: [27651],
  swas: [25560],
  cygnss: [41884, 41885, 41886, 41887, 41888, 41890, 41891],
  sentinel6: [46984, 66514],
  mms: [40482, 40483, 40484, 40485],
  themis: [30580, 30797, 30798],
  acrimsat: [26033],
  aquarius: [37673],
  aura: [28376],
  calipso: [29108],
  cloudsat: [29107],
  eo1: [26619],
  fuse: [25791],
  geotail: [22049],
  goes: [41866, 43226, 51850, 60133],
  icon: [44628],
  jason1: [26997],
  jason2: [33105],
  landsat1: [6126, 7615, 10702],
  landsat5: [14780],
  landsat7: [25682],
  poes: [25338, 26536, 27453, 28654, 33591],
  polar: [23802],
  quikscat: [25789],
  radarsat1: [23710],
  sacc: [26620],
  seastar: [24883],
  topex: [22076],
  terra: [25994],
  toms: [23940],
  tdrs1: [13969, 19548, 19883, 21639, 22314, 23613],
  tdrs8: [26388, 27389, 27566, 39070, 39504, 42915],
  vanallen: [38753],
}

// 原檔裡和本體無關的零件
const DROP: Record<string, RegExp> = {
  iss: /^(bendedtru|pCylinder)/,
}

const NORAD = new Map<number, string>()
for (const [id, list] of Object.entries(BY_NORAD)) for (const n of list) NORAD.set(n, id)

export function nasaModelId(norad: number, name = ''): string | null {
  const id = NORAD.get(norad)
  if (id) return id
  if (/\bAGENA\b/i.test(name) && /\bR\/B\b/i.test(name)) return 'agena'
  if (/^STARLINK/i.test(name.trim())) return 'starlink'
  return null
}

// lite 判斷要不要用減面的版本。記憶體少、核心少或開了省流量的裝置才用
export function lite(): boolean {
  if (typeof navigator === 'undefined') return false
  const n = navigator as Navigator & {
    deviceMemory?: number
    connection?: { saveData?: boolean }
  }
  if (n.connection?.saveData) return true
  if ((n.deviceMemory ?? 8) < 4) return true
  return (n.hardwareConcurrency ?? 8) <= 4
}

function url(id: string): string | undefined {
  const light = files[`../assets/models/${id}-lite.glb`]
  const full = files[`../assets/models/${id}.glb`]
  return lite() ? (light ?? full) : (full ?? light)
}

const loaded = new Map<string, Promise<THREE.Group | null>>()

// loadNasaModel 載入模型並縮放成邊長 1。沒有對應的模型時回傳 null
export async function loadNasaModel(id: string): Promise<THREE.Group | null> {
  let p = loaded.get(id)
  if (!p) {
    p = loadOnce(id).catch(() => {
      loaded.delete(id)
      return null
    })
    loaded.set(id, p)
  }
  const g = await p
  if (!g) return null
  const c = g.clone(true)
  c.userData.shared = true
  return c
}

async function loadOnce(id: string): Promise<THREE.Group | null> {
  const u = url(id)
  if (!u) return null
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/libs/meshopt_decoder.module.js'),
  ])
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.loadAsync(u)
  const drop = DROP[id]
  if (drop) {
    const junk: THREE.Object3D[] = []
    gltf.scene.traverse((o) => {
      if (drop.test(o.name)) junk.push(o)
    })
    for (const o of junk) o.removeFromParent()
  }
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    if (!o.geometry.getAttribute('normal')) o.geometry.computeVertexNormals()
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m instanceof THREE.MeshStandardMaterial) m.metalness = Math.min(m.metalness, 0.4)
    }
  })
  const inner = new THREE.Group()
  inner.add(gltf.scene)
  const g = normalise(inner)
  g.name = `nasa-${id}`
  return g
}
