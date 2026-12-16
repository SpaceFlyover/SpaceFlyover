// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import * as THREE from 'three'
import { t } from '../i18n'

export const NOISE = `
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x),
        mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
        mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm3(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise3(p);
    p = p * 2.02 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return v;
}
`

const LENS_VS = `
varying vec3 vView;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`

// 光線照史瓦西黑洞的重力彎曲，單位是史瓦西半徑
const LENS_FS = `
uniform vec3 camRel;
uniform mat3 camRot;
uniform vec3 nrm;
uniform vec3 axis;
uniform float time;
uniform float rin;
uniform float rout;
uniform float glow;
uniform float beam;
uniform vec3 hot;
uniform vec3 warm;
uniform float steps;
uniform float grain;
uniform float fade;
uniform float flare;
uniform float flareAng;
uniform float flareR;
varying vec3 vView;
${NOISE}
vec4 disk(vec3 p, vec3 dir) {
  float r = length(p);
  if (r < rin || r > rout) return vec4(0.0);
  vec3 by = cross(nrm, axis);
  float a = atan(dot(p, by), dot(p, axis));
  float ang = a - time * 2.2 / pow(r / rin, 1.5);
  vec3 q = vec3(cos(ang) * r * 0.9, sin(ang) * r * 0.9, r * 6.0);
  float n = fbm3(q);
  float band = 0.78 + 0.22 * sin(r * 5.5 + n * 2.0) * sin(r * 1.7 + 1.3);
  float streak = mix(band, 0.55 + 0.9 * pow(n, 2.0), grain);
  float k = (r - rin) / (rout - rin);
  float edge = smoothstep(0.0, 0.04, k) * (1.0 - smoothstep(0.7, 1.0, k));
  vec3 v = normalize(cross(nrm, p));
  float b = sqrt(0.5 / r);
  float d = 1.0 / (1.0 - b * dot(v, -dir));
  float boost = mix(1.0, d * d * d, beam);
  float g = sqrt(max(0.0, 1.0 - 1.0 / r));
  float hotness = pow(rin / r, 0.9);
  vec3 c = mix(warm, hot, clamp(pow(rin / r, 1.5) * 1.4, 0.0, 1.0));
  c = mix(c, vec3(0.75, 0.85, 1.0), clamp((boost - 1.6) * 0.25, 0.0, 0.5) * grain);
  float I = glow * hotness * streak * boost * g * edge * 1.8;
  I *= 1.0 + flare * 0.6 * exp(-(r - rin) / 3.0);
  return vec4(c * I, clamp(I * 1.8, 0.0, 1.0));
}
void main() {
  vec3 ro = camRel;
  vec3 rd = normalize(camRot * vView);
  float R = rout * 1.6;
  float bq = dot(ro, rd);
  float cq = dot(ro, ro) - R * R;
  float hq = bq * bq - cq;
  if (hq < 0.0) discard;
  float t0 = max(0.0, -bq - sqrt(hq));
  vec3 p = ro + rd * t0;
  vec3 v = rd;
  vec3 hv = cross(p, v);
  float h2 = dot(hv, hv);
  vec4 acc = vec4(0.0);
  float side0 = dot(p, nrm);
  vec3 spot = (axis * cos(flareAng) + cross(nrm, axis) * sin(flareAng)) * flareR + nrm * 0.3;
  float minR = 1e9;
  bool hole = false;
  for (int i = 0; i < 260; i++) {
    if (float(i) >= steps) break;
    float r = length(p);
    minR = min(minR, r);
    if (r < 1.0) { hole = true; break; }
    if (r > R + 0.5 && dot(p, v) > 0.0) break;
    float dt = clamp(0.06 * r, 0.015, 0.8);
    v += -1.5 * h2 * p / pow(r, 5.0) * dt;
    vec3 np = p + v * dt;
    if (flare > 0.0) {
      vec3 ds = p - spot;
      float e = flare * exp(-dot(ds, ds) / 1.2) * dt * 2.2;
      acc.rgb += (1.0 - acc.a) * vec3(0.35, 0.6, 1.0) * e;
      acc.a += (1.0 - acc.a) * clamp(e * 0.5, 0.0, 1.0);
    }
    float side = dot(np, nrm);
    if (side * side0 < 0.0) {
      vec3 hit = p + (np - p) * (side0 / (side0 - side));
      vec4 dc = disk(hit, normalize(v));
      acc.rgb += (1.0 - acc.a) * dc.rgb;
      acc.a += (1.0 - acc.a) * dc.a;
    }
    side0 = side;
    p = np;
    if (acc.a > 0.98) break;
  }
  if (!hole) {
    float ring = exp(-pow((minR - 1.52) * 9.0, 2.0)) * 0.9;
    acc.rgb += (1.0 - acc.a) * hot * ring * glow;
    acc.a += (1.0 - acc.a) * ring * 0.6;
    acc.a = max(acc.a, smoothstep(4.2, 2.8, minR));
  } else {
    acc.a = 1.0;
  }
  vec3 col = 1.0 - exp(-acc.rgb * 1.5);
  gl_FragColor = vec4(col, acc.a) * fade;
}`

export interface HoleOptions {
  // 吸積盤的法線，世界座標
  normal: THREE.Vector3
  spin: number
  feed: number
  hot: string
  warm: string
  rout: number
  grain?: number
  fadeFar?: boolean
}

// lensHole 畫一個光線追蹤的黑洞。unit 是一個史瓦西半徑在場景裡的長度
export function lensHole(o: HoleOptions) {
  const rin = 3 - 0.8 * o.spin
  const nrm = o.normal.clone().normalize()
  const axis = new THREE.Vector3(1, 0, 0).cross(nrm)
  if (axis.lengthSq() < 1e-4) axis.set(0, 0, 1).cross(nrm)
  axis.normalize()
  const weak = (navigator.hardwareConcurrency ?? 8) <= 4
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      camRel: { value: new THREE.Vector3() },
      camRot: { value: new THREE.Matrix3() },
      nrm: { value: nrm },
      axis: { value: axis },
      time: { value: 0 },
      rin: { value: rin },
      rout: { value: o.rout },
      glow: { value: 0.5 + 0.5 * o.feed },
      beam: { value: 0.35 + 0.5 * o.spin },
      hot: { value: new THREE.Color(o.hot) },
      warm: { value: new THREE.Color(o.warm) },
      steps: { value: weak ? 120 : 220 },
      grain: { value: o.grain ?? 1 },
      fade: { value: 1 },
      flare: { value: 0 },
      flareAng: { value: 0 },
      flareR: { value: 4 },
    },
    vertexShader: LENS_VS,
    fragmentShader: LENS_FS,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
  quad.frustumCulled = false
  quad.renderOrder = 10
  const v = new THREE.Vector3()
  const ws = new THREE.Vector3()
  return {
    mesh: quad,
    rout: o.rout,
    // update 讓方框對著鏡頭並更新位置。unit 是場景長度
    update(camera: THREE.Camera, t: number) {
      quad.getWorldPosition(v)
      const s = quad.parent ? quad.parent.getWorldScale(ws).x : 1
      mat.uniforms.camRel!.value.copy(camera.position).sub(v).divideScalar(s)
      mat.uniforms.camRot!.value.setFromMatrix4(camera.matrixWorld)
      mat.uniforms.time!.value = t
      const far = camera.position.distanceTo(v) / (o.rout * s)
      const f = o.fadeFar ? Math.min(1, Math.max(0, (14 - far) / 8)) : 1
      mat.uniforms.fade!.value = f * f * (3 - 2 * f)
      quad.visible = f > 0
      quad.quaternion.copy(camera.quaternion)
      if (quad.parent) {
        const pq = quad.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
        quad.quaternion.premultiply(pq)
      }
      quad.scale.setScalar(o.rout * 1.7)
    },
    // setFlare 設定吸積盤上熱點的亮度和位置
    setFlare(amount: number, angle: number, r: number) {
      mat.uniforms.flare!.value = amount
      mat.uniforms.flareAng!.value = angle
      mat.uniforms.flareR!.value = r
    },
    dispose() {
      quad.geometry.dispose()
      mat.dispose()
    },
  }
}

export const STAR_VS = `
uniform vec3 pull;
uniform float stretch;
varying vec3 vN;
varying vec3 vP;
varying vec3 vView;
void main() {
  vec3 n = normalize(position);
  float c = dot(n, pull);
  float lobe = pow(max(0.0, c), 2.6);
  float along = c * 0.07 + lobe * stretch / length(position);
  vec3 pos = position + pull * along * length(position);
  vP = position;
  float slope = 2.6 * pow(max(0.0, c), 1.6) * stretch / length(position) + 0.07;
  vec3 tang = pull - n * c;
  vN = normalize(normalMatrix * normalize(n - tang * slope * 0.5));
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`

export const STAR_FS = `
uniform float time;
uniform vec3 base;
uniform vec3 bright;
varying vec3 vN;
varying vec3 vP;
varying vec3 vView;
${NOISE}
void main() {
  float mu = max(dot(normalize(vN), normalize(vView)), 0.0);
  vec3 q = normalize(vP) * 3.0;
  float n = fbm3(q + vec3(0.0, time * 0.05, time * 0.03));
  float m = fbm3(q * 4.0 - vec3(time * 0.1));
  vec3 c = mix(base, bright, smoothstep(0.35, 0.75, n) * 0.8 + m * 0.3);
  c *= 0.55 + 0.45 * pow(mu, 0.5);
  c += bright * pow(1.0 - mu, 3.0) * 0.6;
  gl_FragColor = vec4(c, 1.0);
}`

const HOT_FS = `
uniform float time;
uniform vec3 base;
uniform vec3 bright;
varying vec3 vN;
varying vec3 vP;
varying vec3 vView;
${NOISE}
void main() {
  float mu = max(dot(normalize(vN), normalize(vView)), 0.0);
  vec3 q = normalize(vP);
  float g1 = fbm3(q * 5.0 + vec3(time * 0.03, 0.0, time * 0.02));
  float g2 = fbm3(q * 22.0 - vec3(time * 0.07));
  float g3 = fbm3(q * 60.0 + vec3(time * 0.1));
  float m = clamp(0.25 + 0.6 * g1 + 0.45 * (g2 - 0.5) + 0.3 * (g3 - 0.5), 0.0, 1.0);
  vec3 c = mix(base, bright, m * m * (3.0 - 2.0 * m));
  c *= 0.7 + 0.45 * pow(mu, 0.6);
  c += vec3(0.45, 0.75, 1.0) * pow(1.0 - mu, 3.0) * 1.2;
  gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
}`

const JET_VS = `
varying vec2 vU;
void main() {
  vU = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const JET_FS = `
uniform float time;
varying vec2 vU;
void main() {
  float s = 1.0 - vU.y;
  float edge = 1.0 - abs(vU.x - 0.5) * 2.0;
  float knots = 0.55 + 0.45 * sin(s * 34.0 - time * 9.0);
  float v = pow(edge, 3.0) * pow(1.0 - s, 1.6) * smoothstep(0.0, 0.03, s) * mix(1.0, knots, smoothstep(0.02, 0.15, s));
  gl_FragColor = vec4(vec3(0.7, 0.85, 1.0) * v * 3.0, min(1.0, v * 2.0));
}`

const FLAT_VS = `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const FLAT_FS = `
uniform float time;
uniform float rout;
uniform vec3 hot;
uniform vec3 warm;
varying vec2 vP;
${NOISE}
void main() {
  float r = length(vP) / rout;
  float a = atan(vP.y, vP.x) - time * 0.6 / pow(max(r, 0.02), 1.5);
  float n = fbm3(vec3(cos(a) * r * 6.0, sin(a) * r * 6.0, r * 14.0));
  float I = pow(1.0 - r, 1.4) * (0.6 + 0.7 * n) * (1.0 - smoothstep(0.85, 1.0, r));
  vec3 c = mix(warm, hot, pow(1.0 - r, 3.0));
  gl_FragColor = vec4(c * I * 1.4, min(1.0, I * 1.4));
}`

// flatDisk 是看不出重力彎曲時的吸積盤
function flatDisk(normal: THREE.Vector3, rout: number, hot: string, warm: string) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      rout: { value: rout },
      hot: { value: new THREE.Color(hot) },
      warm: { value: new THREE.Color(warm) },
    },
    vertexShader: FLAT_VS,
    fragmentShader: FLAT_FS,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })
  const mesh = new THREE.Mesh(new THREE.RingGeometry(rout * 0.002, rout, 160, 1), mat)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal)
  return { mesh, mat }
}

function soft(color: string, opacity: number) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,0.8)')
  r.addColorStop(0.3, 'rgba(255,255,255,0.25)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  return new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
}

export interface SpaceModel {
  group: THREE.Group
  // 標籤要離中心多遠，用模型單位
  reach: number
  tick(t: number, camera: THREE.Camera): void
  dispose(): void
  // trueSize 切換真實大小和放大顯示
  trueSize?(on: boolean): void
}

function disposeAll(o: THREE.Object3D) {
  o.traverse((c) => {
    if (c instanceof THREE.Mesh || c instanceof THREE.Sprite || c instanceof THREE.Points) {
      c.geometry.dispose()
      const m = c.material as THREE.Material & { map?: THREE.Texture | null }
      m.map?.dispose()
      m.dispose()
    }
  })
}

// sgrA 是銀河中心的超大質量黑洞
export function sgrA(): SpaceModel {
  const group = new THREE.Group()
  const hole = lensHole({
    normal: new THREE.Vector3(0, 1, 0),
    spin: 0.9,
    feed: 1.5,
    hot: '#fff8ec',
    warm: '#e9a44a',
    rout: 18,
    grain: 0.15,
  })
  group.add(hole.mesh)
  // X 射線閃焰。GRAVITY 2018 看到閃焰是繞著黑洞轉的熱點，離中心約 3.5 個史瓦西半徑
  const rin = 3 - 0.8 * 0.9
  const FR = 3.5
  const EVERY = 14
  let amount = 0
  return {
    group,
    reach: 20,
    tick: (t, cam) => {
      const k = (t % EVERY) - 4
      amount = k < 0 ? 0 : k < 0.6 ? k / 0.6 : Math.exp(-(k - 0.6) / 1.4)
      const ang = (t * 2.2) / Math.pow(FR / rin, 1.5) + Math.floor(t / EVERY) * 2.1
      hole.setFlare(amount > 0.01 ? amount : 0, ang, FR)
      hole.update(cam, t)
    },
    dispose: () => {
      hole.dispose()
      disposeAll(group)
    },
  }
}

const M87_JET_VS = `
varying float vY;
varying float vFace;
void main() {
  vY = uv.y;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  vFace = abs(dot(n, normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`
const M87_JET_FS = `
uniform float time;
uniform vec3 color;
varying float vY;
varying float vFace;
void main() {
  float fade = smoothstep(0.0, 0.06, vY) * pow(1.0 - vY, 1.6);
  float knots = 0.65 + 0.35 * sin(vY * 38.0 - time * 2.4);
  float a = fade * knots * pow(vFace, 2.5) * 0.9;
  gl_FragColor = vec4(color * a, a);
}`

// m87 是 M87 星系中心的黑洞，2019 年事件視界望遠鏡拍到它的影子
export function m87(tilt = new THREE.Vector3(0.3, 1, 0.2)): SpaceModel {
  const group = new THREE.Group()
  const normal = tilt.clone().normalize()
  const hole = lensHole({
    normal,
    spin: 0.9,
    feed: 1.2,
    hot: '#fff3df',
    warm: '#e58a35',
    rout: 16,
    grain: 0.6,
  })
  group.add(hole.mesh)
  const mat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, color: { value: new THREE.Color('#a8c6ff') } },
    vertexShader: M87_JET_VS,
    fragmentShader: M87_JET_FS,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })
  const L = 140
  const up = new THREE.Vector3(0, 1, 0)
  for (const sign of [1, -1]) {
    const g = new THREE.CylinderGeometry(7, 0.5, L, 40, 1, true)
    g.translate(0, L / 2 + 2.5, 0)
    const jet = new THREE.Mesh(g, mat)
    jet.quaternion.setFromUnitVectors(up, normal.clone().multiplyScalar(sign))
    jet.renderOrder = 11
    jet.frustumCulled = false
    group.add(jet)
  }
  return {
    group,
    reach: 20,
    tick: (t, cam) => {
      mat.uniforms.time!.value = t
      hole.update(cam, t)
    },
    dispose: () => {
      hole.dispose()
      disposeAll(group)
    },
  }
}

interface Binary {
  R: number
  starPos: THREE.Vector3
  base: string
  bright: string
  corona: string
  aura: string
  glow: string
  rout: number
  burst?: boolean
}

// cygX1 是黑洞和藍超巨星 HDE 226868 組成的雙星
export function cygX1(): SpaceModel {
  return xrayBinary({
    R: 5.6,
    starPos: new THREE.Vector3(-13, 0.6, -2.5),
    base: '#2f7cf0',
    bright: '#eaf7ff',
    corona: '#7cc4ff',
    aura: '#2f6fff',
    glow: '#ff8a4a',
    rout: 12,
  })
}

// v404 是天鵝座 V404：黑洞吸走橙色巨星的物質，偶爾爆發
export function v404(): SpaceModel {
  return xrayBinary({
    R: 1.6,
    starPos: new THREE.Vector3(-7.6, 0.3, -1.5),
    base: '#c2541c',
    bright: '#ffd29a',
    corona: '#ffa060',
    aura: '#ff6a2a',
    glow: '#ff8a4a',
    rout: 9,
    burst: true,
  })
}

function xrayBinary(o: Binary): SpaceModel {
  const group = new THREE.Group()
  const inner = new THREE.Group()
  const normal = new THREE.Vector3(0.35, 1, 0.25).normalize()
  const hole = lensHole({
    normal,
    spin: 0.95,
    feed: 1,
    hot: '#fff6e0',
    warm: '#ff5a1f',
    rout: o.rout,
  })
  hole.mesh.scale.setScalar(1)
  const unit = 0.25
  const holeBox = new THREE.Group()
  holeBox.scale.setScalar(unit)
  const flat = flatDisk(normal, o.rout, '#fff6e0', '#ff5a1f')
  flat.mesh.visible = false
  holeBox.add(hole.mesh, flat.mesh)
  let real = false

  const R = o.R
  const starPos = o.starPos
  const pull = starPos.clone().negate().normalize()
  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      pull: { value: pull },
      stretch: { value: R * 0.1 },
      base: { value: new THREE.Color(o.base) },
      bright: { value: new THREE.Color(o.bright) },
    },
    vertexShader: STAR_VS,
    fragmentShader: HOT_FS,
  })
  const star = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), starMat)
  star.position.copy(starPos)
  const corona = soft(o.corona, 1)
  corona.position.copy(starPos)
  corona.scale.setScalar(R * 3.4)
  const aura = soft(o.aura, 0.6)
  aura.position.copy(starPos)
  aura.scale.setScalar(R * 7)

  const N = 9000
  const pos = new Float32Array(N * 3)
  const col = new Float32Array(N * 3)
  const seed = new Float32Array(N * 5)
  for (let i = 0; i < N; i++) {
    seed[i * 5] = Math.random()
    const r = Math.pow(Math.random(), 0.7)
    const a = Math.random() * Math.PI * 2
    seed[i * 5 + 1] = Math.cos(a) * r
    seed[i * 5 + 2] = Math.sin(a) * r
    seed[i * 5 + 3] = Math.random()
    seed[i * 5 + 4] = Math.random()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const dot = document.createElement('canvas')
  dot.width = dot.height = 64
  const dg = dot.getContext('2d')!
  const dr = dg.createRadialGradient(32, 32, 0, 32, 32, 32)
  dr.addColorStop(0, 'rgba(255,255,255,1)')
  dr.addColorStop(0.35, 'rgba(255,255,255,0.35)')
  dr.addColorStop(1, 'rgba(255,255,255,0)')
  dg.fillStyle = dr
  dg.fillRect(0, 0, 64, 64)
  const stream = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 0.55,
      map: new THREE.CanvasTexture(dot),
      vertexColors: true,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  stream.frustumCulled = false
  const by = new THREE.Vector3().crossVectors(normal, new THREE.Vector3(1, 0, 0)).normalize()
  const bx = new THREE.Vector3().crossVectors(by, normal).normalize()
  const side1 = new THREE.Vector3().crossVectors(pull, normal).normalize()
  const side2 = new THREE.Vector3().crossVectors(side1, pull).normalize()
  const edge = o.rout * unit * 0.95
  const neck = starPos.clone().addScaledVector(pull, R * 1.45)
  const entryA = Math.atan2(neck.dot(by), neck.dot(bx)) - 0.9
  const end = bx
    .clone()
    .multiplyScalar(Math.cos(entryA) * edge)
    .add(by.clone().multiplyScalar(Math.sin(entryA) * edge))
  const white = new THREE.Color('#eef6ff')
  const blue = new THREE.Color('#7fb4ff')
  const warm = new THREE.Color('#ffb070')
  const tmp = new THREE.Vector3()
  const start = new THREE.Vector3()
  const ctrl = new THREE.Vector3()
  const c = new THREE.Color()
  const place = (time: number) => {
    for (let i = 0; i < N; i++) {
      const u = (seed[i * 5]! + time * 0.05) % 1
      const sx = seed[i * 5 + 1]!
      const sy = seed[i * 5 + 2]!
      const tw = seed[i * 5 + 3]!
      if (u < 0.78) {
        const s = u / 0.78
        start
          .copy(pull)
          .addScaledVector(side1, sx * 1.6)
          .addScaledVector(side2, sy * 1.6)
          .normalize()
          .multiplyScalar(R * 1.02)
          .add(starPos)
        ctrl
          .copy(neck)
          .addScaledVector(side1, sx * R * 0.6)
          .addScaledVector(side2, sy * R * 0.6)
        ctrl.addScaledVector(normal, -0.8)
        const e = Math.pow(s, 1.7)
        const k = e * e * (3 - 2 * e)
        tmp
          .copy(start)
          .multiplyScalar((1 - k) * (1 - k))
          .add(ctrl.clone().multiplyScalar(2 * k * (1 - k)))
          .add(end.clone().multiplyScalar(k * k))
        const curl = (1 - s) * 0.5 + 0.08
        tmp.addScaledVector(side1, Math.sin(s * 9 + tw * 20 + time * 0.8) * curl * 0.35)
        tmp.addScaledVector(side2, Math.cos(s * 7 + tw * 17 - time * 0.6) * curl * 0.35)
        c.copy(white)
          .lerp(blue, Math.min(1, s * 1.6))
          .lerp(warm, Math.max(0, s - 0.6) / 0.4)
        const f = Math.min(1, s * 30) * (0.4 + 0.6 * (1 - Math.hypot(sx, sy))) * (1.35 - 0.7 * s)
        col[i * 3] = c.r * f
        col[i * 3 + 1] = c.g * f
        col[i * 3 + 2] = c.b * f
      } else {
        const s = (u - 0.78) / 0.22
        const a = entryA + s * 2.6
        const r = edge * (1 - 0.6 * s) * (1 + (tw - 0.5) * 0.08)
        tmp
          .copy(bx)
          .multiplyScalar(Math.cos(a) * r)
          .add(by.clone().multiplyScalar(Math.sin(a) * r))
        tmp.addScaledVector(normal, sx * 0.06)
        c.copy(warm)
        const f = 0.7 * (1 - s)
        col[i * 3] = c.r * f
        col[i * 3 + 1] = c.g * f
        col[i * 3 + 2] = c.b * f
      }
      pos[i * 3] = tmp.x
      pos[i * 3 + 1] = tmp.y
      pos[i * 3 + 2] = tmp.z
    }
    geo.attributes.position!.needsUpdate = true
    geo.attributes.color!.needsUpdate = true
  }

  const jets: THREE.ShaderMaterial[] = []
  const jetMeshes: THREE.Mesh[] = []
  for (const dir of [1, -1]) {
    const jm = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: JET_VS,
      fragmentShader: JET_FS,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
    jets.push(jm)
    const len = 16
    const g = new THREE.CylinderGeometry(0.05, 0.5, len, 20, 1, true)
    g.translate(0, -len / 2, 0)
    const jet = new THREE.Mesh(g, jm)
    jetMeshes.push(jet)
    jet.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, -1, 0),
      normal.clone().multiplyScalar(dir),
    )
    inner.add(jet)
  }
  const glow = soft(o.glow, 0.35)
  glow.scale.setScalar(o.rout * unit * 4)
  const flash = soft('#fff1d6', 0)
  flash.scale.setScalar(o.rout * unit * 7)
  const base = soft('#bfe2ff', 0.55)
  base.position.copy(starPos).addScaledVector(pull, R * 1.15)
  base.scale.setScalar(R * 1.6)
  inner.add(glow, flash, aura, holeBox, corona, star, base, stream)
  inner.position.copy(starPos).multiplyScalar(-0.5)
  group.add(inner)
  return {
    group,
    reach: 17,
    tick: (t, cam) => {
      if (real) flat.mat.uniforms.time!.value = t
      else hole.update(cam, t)
      starMat.uniforms.time!.value = t
      jets.forEach((m) => (m.uniforms.time!.value = t))
      place(t)
      if (o.burst) {
        const c = t % 14
        const b = c < 9 ? 0 : c < 10 ? c - 9 : Math.exp(-(c - 10) * 0.9)
        flash.material.opacity = 0.75 * b
        glow.material.opacity = 0.35 + 0.5 * b
        for (const j of jetMeshes) j.visible = b > 0.04
      }
    },
    dispose: () => {
      hole.dispose()
      disposeAll(group)
    },
    trueSize: (on) => {
      real = on
      hole.mesh.visible = !on
      flat.mesh.visible = on
    },
  }
}

interface Quiet {
  // a 是相對軌道半長軸，模型單位
  a: number
  e: number
  // q 是恆星質量除以總質量
  q: number
  // R 是恆星真實半徑，模型單位
  R: number
  base: string
  bright: string
}

function quietHole(o: Quiet): SpaceModel {
  const group = new THREE.Group()
  const tilt = new THREE.Group()
  tilt.rotation.set(0.45, 0, 0.2)
  group.add(tilt)
  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      pull: { value: new THREE.Vector3(1, 0, 0) },
      stretch: { value: 0 },
      base: { value: new THREE.Color(o.base) },
      bright: { value: new THREE.Color(o.bright) },
    },
    vertexShader: STAR_VS,
    fragmentShader: STAR_FS,
  })
  const star = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), starMat)
  const halo = soft(o.bright, 0.7)
  const hole = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24),
    new THREE.MeshBasicMaterial({ color: '#000000' }),
  )
  const ring = soft('#b9a6ff', 0.5)
  const path = (k: number, color: string, opacity: number) => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 256; i++) {
      const E = (i / 256) * Math.PI * 2
      pts.push(
        new THREE.Vector3(
          (Math.cos(E) - o.e) * o.a * k,
          0,
          Math.sqrt(1 - o.e * o.e) * Math.sin(E) * o.a * k,
        ),
      )
    }
    return new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
    )
  }
  const starPath = path(1 - o.q, o.bright, 0.35)
  const holePath = path(-o.q, '#b9a6ff', 0.5)
  tilt.add(starPath, holePath, hole, ring, star, halo)
  let big = 1.1 / o.R
  const size = () => {
    const r = o.R * big
    star.scale.setScalar(r)
    halo.scale.setScalar(r * 5)
    const h = big > 1 ? o.a * 0.03 : 1e-4
    hole.scale.setScalar(h)
    ring.scale.setScalar(h * 6)
  }
  size()
  const T = 18
  return {
    group,
    reach: o.a * 1.1,
    tick: (t) => {
      starMat.uniforms.time!.value = t
      const M = ((t % T) / T) * Math.PI * 2
      let E = M
      for (let i = 0; i < 8; i++) E -= (E - o.e * Math.sin(E) - M) / (1 - o.e * Math.cos(E))
      const x = (Math.cos(E) - o.e) * o.a
      const z = Math.sqrt(1 - o.e * o.e) * Math.sin(E) * o.a
      star.position.set(x * (1 - o.q), 0, z * (1 - o.q))
      halo.position.copy(star.position)
      hole.position.set(-x * o.q, 0, -z * o.q)
      ring.position.copy(hole.position)
    },
    dispose: () => disposeAll(group),
    trueSize: (on) => {
      big = on ? 1 : 1.1 / o.R
      size()
    },
  }
}

// gaiaBH1 是 Gaia BH1：黑洞和一顆像太陽的恆星互相繞轉，沒有吸積盤
export function gaiaBH1(): SpaceModel {
  return quietHole({
    a: 20,
    e: 0.45,
    q: 0.93 / 10.55,
    R: 0.0045 / 0.07,
    base: '#ff9a3c',
    bright: '#fff0c8',
  })
}

// gaiaBH3 是 Gaia BH3：黑洞和一顆很老的恆星，軌道很扁
export function gaiaBH3(): SpaceModel {
  return quietHole({
    a: 20,
    e: 0.73,
    q: 0.76 / 33.7,
    R: 0.0228 / 0.81,
    base: '#ff8a30',
    bright: '#ffe2b0',
  })
}

// starColor 把表面溫度換成顏色，dust 是塵埃讓星光變紅的程度
export function starColor(teff: number, dust = 0): THREE.Color {
  const t = teff / 100
  const r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332)
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * Math.pow(t - 60, -0.0755)
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04
  const f = (v: number) => Math.pow(THREE.MathUtils.clamp(v / 255, 0, 1), 1.6)
  return new THREE.Color(f(r), f(g) * (1 - dust * 0.35), f(b) * (1 - dust * 0.7))
}

const ORBITS: [string, number][] = [
  ['水星軌道', 0.387],
  ['地球軌道', 1],
  ['木星軌道', 5.2],
  ['土星軌道', 9.54],
]

function textSprite(text: string, color: string) {
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  g.font = '500 40px "Noto Sans TC", sans-serif'
  c.width = Math.ceil(g.measureText(text).width) + 16
  c.height = 56
  g.font = '500 40px "Noto Sans TC", sans-serif'
  g.fillStyle = color
  g.textBaseline = 'middle'
  g.fillText(text, 8, 28)
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthTest: false,
      sizeAttenuation: false,
    }),
  )
  s.scale.set((0.032 * c.width) / c.height, 0.032, 1)
  s.center.set(0, 0.5)
  s.renderOrder = 5
  return s
}

interface Companion {
  name: string
  // dist 是離主星多遠，用主星半徑當單位
  dist: number
  teff: number
  size: number
}

interface Giant {
  teff: number
  // radius 是太陽半徑的幾倍
  radius: number
  dust?: number
  // lobes 是噴出的雙極星雲，例如海山二
  lobes?: string
  // nebula 是周圍噴出的塵埃或氣體
  nebula?: { color: string; reach: number; lopsided: number; count: number }
  // bulge 讓表面不對稱，參宿四有一個亮斑和一側的氣體
  bulge?: boolean
  companions?: Companion[]
}

let dotTex: THREE.CanvasTexture | null = null

function roundDot() {
  if (dotTex) return dotTex
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 32, 32)
  dotTex = new THREE.CanvasTexture(c)
  return dotTex
}

// giantStar 是近看一顆恆星，半徑 1 是恆星半徑
export function giantStar(o: Giant): SpaceModel {
  const group = new THREE.Group()
  const col = starColor(o.teff, o.dust)
  const hot = o.teff > 6500
  const base = col.clone().multiplyScalar(hot ? 0.8 : 0.5)
  const bright = col.clone().lerp(new THREE.Color(1, 1, 1), hot ? 0.35 : 0.15)
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      pull: { value: new THREE.Vector3(1, 0, 0) },
      stretch: { value: 0 },
      base: { value: base },
      bright: { value: bright },
    },
    vertexShader: STAR_VS,
    fragmentShader: hot ? HOT_FS : STAR_FS,
  })
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), mat)
  if (o.bulge) ball.scale.set(1.04, 0.97, 1)
  const hex = `#${col.getHexString()}`
  const glow = soft(hex, hot ? 0.95 : 0.85)
  glow.scale.setScalar(hot ? 5 : 4.2)
  const halo = soft(hex, 0.25)
  halo.scale.setScalar(9)
  group.add(halo, glow, ball)
  if (o.bulge) {
    const spot = soft('#ffd9a0', 0.55)
    spot.scale.setScalar(1.1)
    spot.position.set(0.35, 0.45, 0.75)
    group.add(spot)
  }
  let reach = o.lobes ? 6 : 1.6
  if (o.lobes) {
    const pos: number[] = []
    for (let i = 0; i < 6000; i++) {
      const side = Math.random() < 0.5 ? 1 : -1
      const t = Math.random()
      const w = Math.sin(t * Math.PI) ** 0.6 * 2.2
      const a = Math.random() * Math.PI * 2
      const sh = 0.8 + 0.2 * Math.random()
      pos.push(Math.cos(a) * w * sh, side * (1.4 + t * 5.5), Math.sin(a) * w * sh)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    const lobes = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.12,
        color: o.lobes,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    lobes.rotation.z = 0.5
    group.add(lobes)
  }
  if (o.nebula) {
    const nb = o.nebula
    const pos: number[] = []
    const g = () =>
      Math.sqrt(-2 * Math.log(Math.random() + 1e-9)) * Math.cos(2 * Math.PI * Math.random())
    for (let i = 0; i < nb.count; i++) {
      const d = new THREE.Vector3(g(), g(), g()).normalize()
      if (d.x < 0 && Math.random() < nb.lopsided) d.x = -d.x
      const arc = Math.random() < 0.4
      const r = arc
        ? 1.3 + Math.floor(Math.random() * 4) * nb.reach * 0.2 + Math.random() * 0.15
        : 1.1 + Math.abs(g()) * nb.reach * 0.45
      pos.push(d.x * r, d.y * r, d.z * r)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    group.add(
      new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          size: 0.004 * nb.reach,
          map: roundDot(),
          color: nb.color,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    )
    reach = Math.max(reach, nb.reach)
  }
  for (const c of o.companions ?? []) {
    const cc = starColor(c.teff)
    const p = new THREE.Vector3(c.dist * 0.8, c.dist * 0.15, c.dist * 0.58)
    const star = new THREE.Mesh(
      new THREE.SphereGeometry(c.size, 24, 16),
      new THREE.MeshBasicMaterial({ color: cc }),
    )
    star.position.copy(p)
    const cg = soft(`#${cc.getHexString()}`, 0.9)
    cg.scale.setScalar(Math.max(c.size * 8, c.dist * 0.04))
    cg.position.copy(p)
    const label = textSprite(t(c.name), '#cfe0ff')
    label.position.copy(p)
    group.add(star, cg, label)
  }
  const AU = 215 / o.radius
  for (const [k, [name, au]] of ORBITS.entries()) {
    const r = au * AU
    if (r < 0.08 || r > 14) continue
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r))
    }
    const ring = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: '#9fc4ff',
        transparent: true,
        opacity: 0.55,
        depthTest: false,
      }),
    )
    ring.renderOrder = 4
    const label = textSprite(t(name), '#9fc4ff')
    const a = 0.5 + k * 0.9
    label.position.set(r * Math.cos(a), 0, r * Math.sin(a))
    group.add(ring, label)
  }
  return {
    group,
    reach,
    tick: (time) => {
      mat.uniforms.time!.value = time * (hot ? 0.3 : 0.6)
      ball.rotation.y = time * 0.02
    },
    dispose: () => disposeAll(group),
  }
}

interface Neutron {
  // spin 是畫面上轉一圈的秒數
  spin: number
  beam: string
  field: string
  magnetar?: boolean
}

// neutronStar 是近看脈衝星或磁星：自轉的中子星、兩道光束和磁力線
export function neutronStar(o: Neutron): SpaceModel {
  const group = new THREE.Group()
  const spin = new THREE.Group()
  group.add(spin)
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.MeshBasicMaterial({ color: '#dfe9ff' }),
  )
  const glow = soft('#bcd4ff', 0.9)
  glow.scale.setScalar(5)
  group.add(glow)
  const mag = new THREE.Group()
  mag.rotation.z = 0.45
  spin.add(ball, mag)
  const beams: THREE.ShaderMaterial[] = []
  for (const dir of [1, -1]) {
    const len = 14
    const g = new THREE.CylinderGeometry(0.3, 1.6, len, 24, 1, true)
    g.translate(0, -len / 2 - 0.8, 0)
    const bm = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: JET_VS,
      fragmentShader: JET_FS,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
    beams.push(bm)
    const beam = new THREE.Mesh(g, bm)
    beam.rotation.x = dir > 0 ? Math.PI : 0
    mag.add(beam)
  }
  const loops = o.magnetar ? 14 : 8
  for (let k = 0; k < loops; k++) {
    const a = (k / loops) * Math.PI * 2
    const L = 2.2 + (k % 3) * 1.4
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 64; i++) {
      const th = 0.25 + (i / 64) * (Math.PI - 0.5)
      const r = L * Math.sin(th) ** 2
      if (r < 1) continue
      pts.push(
        new THREE.Vector3(
          r * Math.sin(th) * Math.cos(a),
          r * Math.cos(th),
          r * Math.sin(th) * Math.sin(a),
        ),
      )
    }
    mag.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: o.field,
          transparent: true,
          opacity: o.magnetar ? 0.55 : 0.35,
          blending: THREE.AdditiveBlending,
        }),
      ),
    )
  }
  return {
    group,
    reach: 8,
    tick: (t) => {
      spin.rotation.y = (t / o.spin) * Math.PI * 2
      for (const b of beams) b.uniforms.time!.value = t
      if (o.magnetar) {
        const c = t % 9
        glow.material.opacity = 0.9 + (c < 0.4 ? 3 * (1 - c / 0.4) : 0)
      }
    },
    dispose: () => disposeAll(group),
  }
}
