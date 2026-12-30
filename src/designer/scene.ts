import * as THREE from 'three'
import { paperStyle, ribbonColorStyle, roseColor, type Design } from './design'
import { DOME_R, noise, roseLayout } from './layout'

const DEG = Math.PI / 180
const MAX_YAW = 40 * DEG
const MAX_PITCH = 25 * DEG
const DOME_H = 0.62
const TILES = 4

export type SceneStats = { triangles: number; drawCalls: number }

export type BouquetController = {
  update(design: Design, ribbonText: string): void
  nudge(dyaw: number, dpitch: number): void
  frame(now: number, reducedMotion: boolean): boolean
  resize(): void
  stats(): SceneStats
  dispose(): void
}

export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2'))
  } catch {
    return false
  }
}

/* The roses: her own photographed roses as neutral light maps, tinted and lit here. */

const roseVertex = /* glsl */ `
attribute vec3 tint;
attribute float shade;
varying vec2 vUv;
varying vec3 vTint;
varying vec3 vNormal2;
varying vec3 vView;
varying float vShade;
void main() {
  vUv = uv;
  vTint = tint;
  vShade = shade;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vNormal2 = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`

const roseFragment = /* glsl */ `
uniform sampler2D map;
uniform float glitter;
varying vec2 vUv;
varying vec3 vTint;
varying vec3 vNormal2;
varying vec3 vView;
varying float vShade;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec4 t = texture2D(map, vUv);
  float alpha = clamp((t.a - 0.5) / max(fwidth(t.a), 0.001) + 0.5, 0.0, 1.0);
  if (alpha < 0.05) discard;
  float light = dot(vTint, vec3(0.3, 0.55, 0.15));
  float dark = 1.0 - smoothstep(0.1, 0.3, light);
  float pale = smoothstep(0.62, 0.86, light);
  // pale satin keeps the crisp petal edges of the photo with a much gentler range of tones
  float s = clamp((t.r - 0.5) * 1.08 + 0.54, 0.0, 1.0);
  s = mix(s, 0.14 + 0.74 * pow(s, 0.8), pale);
  // shadows stay coloured, pale satin keeps soft grey folds, dark satin keeps a bright sheen
  vec3 shadow = vTint * mix(mix(vec3(0.24), vec3(0.55, 0.58, 0.69), pale), vec3(0.35), dark);
  vec3 high = mix(vTint, vec3(1.0), mix(0.4, 0.5, dark));
  vec3 colour = s < 0.52 ? mix(shadow, vTint, s / 0.52) : mix(vTint, high, pow((s - 0.52) / 0.48, 1.35));
  vec3 n = normalize(vNormal2);
  vec3 lamp = normalize(vec3(-0.45, 0.6, 0.75));
  vec3 halfway = normalize(lamp + normalize(vView));
  float facing = max(dot(n, halfway), 0.0);
  colour *= mix(0.84 + 0.32 * max(dot(n, lamp), 0.0), 0.94 + 0.08 * max(dot(n, lamp), 0.0), pale);
  colour += pow(facing, 18.0) * s * 0.16;
  if (glitter > 0.5) {
    float h = hash(floor(vUv * 420.0));
    if (h > 0.975) colour += vec3(1.0, 0.96, 0.92) * (0.25 + pow(fract(h * 41.0 + facing * 11.0), 8.0)) * (0.35 + s);
  }
  gl_FragColor = vec4(colour * mix(vShade, 1.0, pale * 0.2), alpha);
}`

/** Reads a coarse, softened height from one tile of the atlas. */
function heightSampler(image: HTMLImageElement, tile: number): (x: number, y: number) => number {
  const size = 48
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const half = image.width / 2
  ctx.filter = 'blur(1.5px)'
  ctx.drawImage(image, (tile % 2) * half, Math.floor(tile / 2) * half, half, half, 0, 0, size, size)
  const data = ctx.getImageData(0, 0, size, size).data
  return (x, y) => {
    const px = Math.min(size - 1, Math.max(0, Math.round((x * 0.5 + 0.5) * (size - 1))))
    const py = Math.min(size - 1, Math.max(0, Math.round((0.5 - y * 0.5) * (size - 1))))
    return data[(py * size + px) * 4] / 255
  }
}

// A domed head with relief from the photo, a curled rim, and a second, shaded layer of
// outer petals underneath that gives the edge its thickness.
function roseGeometry(tile: number, height: (x: number, y: number) => number): THREE.BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const shades: number[] = []
  const indices: number[] = []
  const layer = (rings: number, segments: number, scale: number, turn: number, drop: number, shade: number) => {
    const base = positions.length / 3
    for (let j = 0; j <= rings; j++) {
      const r = j / rings
      for (let i = 0; i < segments; i++) {
        const a = (i / segments) * Math.PI * 2
        const x = Math.cos(a) * r
        const y = Math.sin(a) * r
        const z = 0.5 * (1 - r * r) + 0.2 * height(x * 0.95, y * 0.95) * (1 - r * 0.6) - 0.16 * Math.max(0, r - 0.72) / 0.28 + drop
        positions.push(Math.cos(a + turn) * r * scale, Math.sin(a + turn) * r * scale, z)
        uvs.push(((tile % 2) + 0.5 + x * 0.5) / 2, (1 - Math.floor(tile / 2) + 0.5 + y * 0.5) / 2)
        shades.push(shade * (1 - 0.3 * Math.max(0, r - 0.72) / 0.28))
      }
    }
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < segments; i++) {
        const a = base + j * segments + i
        const b = base + j * segments + ((i + 1) % segments)
        const c = a + segments
        const d = b + segments
        if (j > 0) indices.push(a, c, b)
        indices.push(b, c, d)
      }
    }
  }
  layer(6, 30, 1, 0, 0, 1)
  layer(3, 26, 1.04, 0.75, -0.24, 0.58)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setAttribute('shade', new THREE.Float32BufferAttribute(shades, 1))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/* Small helpers for paper, ribbon and the other soft parts */

type Soup = { p: number[]; c: number[] }
const soup = (): Soup => ({ p: [], c: [] })
function tri(s: Soup, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, shade: [number, number, number]) {
  for (const [i, v] of [a, b, c].entries()) {
    s.p.push(v.x, v.y, v.z)
    s.c.push(shade[i], shade[i], shade[i])
  }
}
function fill(geo: THREE.BufferGeometry, s: Soup) {
  geo.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(s.c, 3))
  geo.computeVertexNormals()
}
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

// A flat strip of the given width along a line of points, for edges.
function edgeStrip(s: Soup, points: THREE.Vector3[], width: number) {
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    const side = v3(-(b.y - a.y), b.x - a.x, 0).normalize().multiplyScalar(width / 2)
    const lift = v3(0, 0, 0.012)
    const q = [a.clone().add(side), a.clone().sub(side), b.clone().add(side), b.clone().sub(side)].map((v) => v.add(lift))
    tri(s, q[0], q[1], q[2], [1, 1, 1])
    tri(s, q[2], q[1], q[3], [1, 1, 1])
  }
}

// One sheet of wrapping paper: a few big corners of uneven size and angle, softly folded.
function paperSheet(points: number, outer: number, turn: number, depth: number, seed: number) {
  const face = soup()
  const rim: THREE.Vector3[] = []
  const step = (Math.PI * 2) / points
  for (let i = 0; i < points; i++) {
    const a = turn + i * step + (noise(seed + i) - 0.5) * step * 0.6
    const long = 0.86 + noise(seed + i + 20) * 0.26
    const half = step * (0.08 + noise(seed + i + 60) * 0.12)
    const lift = depth + 0.16 + noise(seed + i + 40) * 0.26
    // a corner with two slightly different shoulders, then a shallow valley
    for (const [angle, reach, z] of [
      [a - half * 2.2, 0.9 * long, lift - 0.08],
      [a, 1.07 * long, lift],
      [a + half * 1.6, 0.93 * long, lift - 0.05],
      [a + step * 0.5, 0.8 + noise(seed + i + 80) * 0.1, depth + 0.03],
    ]) {
      rim.push(v3(Math.cos(angle) * outer * reach, Math.sin(angle) * outer * reach, z))
    }
  }
  const centre = v3(0, 0, depth - 0.25)
  const tone = (i: number) => 0.86 + 0.14 * Math.sin((i / rim.length) * Math.PI * 2 * points * 0.5 + seed) - noise(seed + i + 90) * 0.06
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i]
    const b = rim[(i + 1) % rim.length]
    const ta = tone(i)
    const tb = tone((i + 1) % rim.length)
    tri(face, centre, a, b, [0.62, ta, tb])
  }
  const edge = soup()
  edgeStrip(edge, rim, 0.026)
  edgeStrip(edge, rim.map((v) => v.clone().lerp(centre, 0.09)), 0.01)
  return { face, edge }
}

// The gathered paper under the bouquet.
function skirt() {
  const face = soup()
  const edge = soup()
  const top = [-0.98, -0.6, -0.2, 0.2, 0.6, 0.98]
  const rim: THREE.Vector3[] = []
  const bottom = top.map((x, i) => v3(x * 0.26, -1.9 - (i % 2) * 0.04, -0.12 + (i % 2) * 0.1))
  const upper = top.map((x, i) => v3(x * 1.12, -0.55 - Math.abs(x) * 0.1, -0.42 + (i % 2) * 0.16))
  const flare = top.map((x, i) => v3(x * 0.62 * (1 + (i % 2) * 0.08), -2.5 - (i % 2) * 0.2 + Math.abs(x) * 0.1, -0.1 + (i % 2) * 0.1))
  for (let i = 0; i < top.length - 1; i++) {
    const tone = i % 2 === 0 ? 1 : 0.72
    tri(face, upper[i], bottom[i], upper[i + 1], [tone * 0.8, tone, tone * 0.8])
    tri(face, upper[i + 1], bottom[i], bottom[i + 1], [tone * 0.8, tone, tone])
    tri(face, bottom[i], flare[i], bottom[i + 1], [tone, tone * 0.9, tone])
    tri(face, bottom[i + 1], flare[i], flare[i + 1], [tone, tone * 0.9, tone * 0.9])
  }
  rim.push(upper[0], bottom[0], ...flare, bottom[top.length - 1], upper[top.length - 1])
  for (let i = 0; i < rim.length - 1; i++) edgeStrip(edge, [rim[i], rim[i + 1]], 0.02)
  return { face, edge }
}

// Her own satin bow on a gently curved sheet. Its knot is at 160, 85 of the 300 x 380 cut.
function bowGeometry(): THREE.BufferGeometry {
  const unit = 1 / 190
  const geo = new THREE.PlaneGeometry(300 * unit, 380 * unit, 20, 26)
  const p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (150 - 160) * unit
    let y = p.getY(i) - (190 - 85) * unit
    const tail = Math.max(0, -y - 0.35)
    if (y < 0) y *= 0.74
    p.setXYZ(i, x, y, -0.22 * x * x + 0.1 * Math.sin(tail * 2.6) + 0.06 * Math.max(0, 1 - (x * x + y * y) * 6))
  }
  geo.computeVertexNormals()
  geo.setAttribute('shade', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(1), 1))
  return geo
}

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Tulle: a fine net with white dots of many sizes and a ragged outer edge.
function tulleTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 256, (ctx) => {
    // v runs from the roses (bottom of the canvas) to the loose edge (top)
    const edge = (x: number) => 26 + Math.sin(x * 0.049) * 12 + Math.sin(x * 0.131 + 2) * 9 + noise(Math.floor(x / 7)) * 8
    ctx.beginPath()
    ctx.moveTo(0, 256)
    for (let x = 0; x <= 1024; x += 7) ctx.lineTo(x, edge(x))
    ctx.lineTo(1024, 256)
    ctx.closePath()
    ctx.save()
    ctx.clip()
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.fillRect(0, 0, 1024, 256)
    ctx.strokeStyle = 'rgba(255,255,255,0.34)'
    ctx.lineWidth = 1
    for (let x = -256; x < 1024; x += 11) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + 256, 256)
      ctx.moveTo(x + 256, 0)
      ctx.lineTo(x, 256)
      ctx.stroke()
    }
    ctx.restore()
  })
}

function dotTexture(): THREE.CanvasTexture {
  return canvasTexture(2048, 256, (ctx) => {
    for (let i = 0; i < 1400; i++) {
      const x = noise(i) * 2048
      const y = 34 + noise(i + 2000) * 220
      ctx.fillStyle = `rgba(255,255,255,${0.55 + noise(i + 3000) * 0.45})`
      ctx.beginPath()
      ctx.arc(x, y, 1.6 + noise(i + 4000) ** 3 * 6, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}

// Crinkled ring from under the roses out past them.
function tulleGeometry(inner: number, outer: number, depth: number, seed: number): THREE.BufferGeometry {
  const radial = 7
  const around = 180
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let j = 0; j <= radial; j++) {
    const t = j / radial
    for (let i = 0; i <= around; i++) {
      const a = ((i % around) / around) * Math.PI * 2
      const wave = Math.sin(a * 17 + seed + t * 2) * 0.65 + Math.sin(a * 31 + seed * 3 + t * 6) * 0.35
      const r = inner + (outer - inner) * t * (1 + 0.09 * Math.sin(a * 13 + seed * 2) + 0.07 * noise(seed + (i % around)) - 0.05)
      const z = depth + 0.2 * Math.sin(t * Math.PI * 0.8) + wave * (0.03 + 0.24 * t)
      positions.push(Math.cos(a) * r, Math.sin(a) * r, z)
      uvs.push(i / around, t)
    }
  }
  for (let j = 0; j < radial; j++) {
    for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i
      const c = a + around + 1
      indices.push(a, c, a + 1, a + 1, c, c + 1)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// A thin cut out silver butterfly like the ones she pins on: wing cells punched out of a
// pale sheet with a soft rainbow sheen.
function butterflyTexture(): THREE.CanvasTexture {
  return canvasTexture(384, 288, (ctx) => {
    const wing = () => {
      ctx.beginPath()
      ctx.moveTo(3, -16)
      ctx.bezierCurveTo(46, -96, 132, -152, 186, -132)
      ctx.bezierCurveTo(188, -92, 168, -74, 156, -48)
      ctx.bezierCurveTo(146, -18, 92, -4, 34, 0)
      ctx.bezierCurveTo(90, 0, 126, 18, 122, 56)
      ctx.bezierCurveTo(116, 100, 80, 126, 52, 112)
      ctx.bezierCurveTo(24, 96, 8, 50, 3, 18)
      ctx.closePath()
    }
    const sheen = ctx.createLinearGradient(20, 20, 364, 268)
    for (const [at, hue] of [[0, '#f4dcea'], [0.25, '#eef3f6'], [0.45, '#cfeaf2'], [0.62, '#f3f1f6'], [0.8, '#ded6f4'], [1, '#e3f3df']] as const) {
      sheen.addColorStop(at, hue)
    }
    // one wing cell: a pointed oval along a vein
    const hole = (x: number, y: number, long: number, wide: number, angle: number) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.beginPath()
      ctx.moveTo(-long, 0)
      ctx.quadraticCurveTo(0, -wide * 2, long, 0)
      ctx.quadraticCurveTo(0, wide * 2, -long, 0)
      ctx.fill()
      ctx.restore()
    }
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(192, 156)
      ctx.scale(side, 1)
      ctx.globalCompositeOperation = 'source-over'
      wing()
      ctx.fillStyle = sheen
      ctx.fill()
      ctx.strokeStyle = '#9d9db2'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.globalCompositeOperation = 'destination-out'
      for (const [angle, from, long] of [[-1.02, 22, 34], [-0.76, 26, 58], [-0.55, 30, 70], [-0.34, 36, 58], [-0.14, 34, 42], [0.42, 24, 34], [0.72, 26, 36], [1.04, 24, 34]]) {
        hole(Math.cos(angle) * (from + long), Math.sin(angle) * (from + long), long, long * 0.17, angle)
      }
      for (const [x, y, r] of [[170, -122, 6], [170, -98, 5], [154, -74, 6], [146, -122, 4], [142, -48, 5], [116, -26, 4], [108, 42, 6], [102, 66, 5], [88, 88, 6], [68, 100, 4]]) {
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#c9c9d4'
    ctx.beginPath()
    ctx.ellipse(192, 164, 5, 52, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#c9c9d4'
    ctx.lineWidth = 2
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(192, 118)
      ctx.quadraticCurveTo(192 + side * 8, 70, 192 + side * 30, 54)
      ctx.stroke()
    }
  })
}

export async function createBouquetScene(
  canvas: HTMLCanvasElement,
  initialDesign: Design,
  initialRibbonText: string,
): Promise<BouquetController> {
  const load = async (name: string) => {
    const picture = new Image()
    picture.src = `/designer/${name}.webp`
    await picture.decode()
    return picture
  }
  const [image, bowImage] = await Promise.all([load('roses'), load('bow')])

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60)
  scene.add(new THREE.HemisphereLight('#FFF8F4', '#8A7670', 1.9))
  const key = new THREE.DirectionalLight('#FFF4E8', 1.9)
  key.position.set(-3, 4, 5)
  scene.add(key)
  const rimLight = new THREE.DirectionalLight('#FFFFFF', 0.7)
  rimLight.position.set(4, -1, 2)
  scene.add(rimLight)

  const bouquet = new THREE.Group()
  scene.add(bouquet)

  const disposables: Array<{ dispose(): void }> = []
  const keep = <T extends { dispose(): void }>(item: T): T => {
    disposables.push(item)
    return item
  }
  const mesh = (geo: THREE.BufferGeometry, material: THREE.Material) => {
    const m = new THREE.Mesh(keep(geo), material)
    bouquet.add(m)
    return m
  }
  const instances = (geo: THREE.BufferGeometry, material: THREE.Material, max: number) => {
    const m = new THREE.InstancedMesh(geo, material, max)
    m.frustumCulled = false
    bouquet.add(m)
    disposables.push(m)
    return m
  }

  // Roses
  const atlas = keep(new THREE.Texture(image))
  atlas.anisotropy = 4
  atlas.needsUpdate = true
  const roseMaterial = keep(new THREE.ShaderMaterial({
    uniforms: { map: { value: atlas }, glitter: { value: 0 } },
    vertexShader: roseVertex,
    fragmentShader: roseFragment,
    side: THREE.DoubleSide,
  }))
  roseMaterial.alphaToCoverage = true
  const MAX = 80
  const roses = Array.from({ length: TILES }, (_, tile) => {
    const geo = keep(roseGeometry(tile, heightSampler(image, tile)))
    const tint = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3)
    geo.setAttribute('tint', tint)
    return { mesh: instances(geo, roseMaterial, MAX), tint }
  })

  // Shaded bed behind the roses, so no gap ever shows a hole
  const bedMaterial = keep(new THREE.MeshBasicMaterial({ color: '#000000' }))
  const bed = mesh(new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), bedMaterial)

  // Paper
  const paperMaterial = keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))
  const edgeMaterial = keep(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
  const sheetSpecs = [
    { points: 7, outer: 1.98, turn: 0.35, depth: -0.82 },
    { points: 5, outer: 1.86, turn: 1.25, depth: -0.69 },
    { points: 6, outer: 1.7, turn: 0.05, depth: -0.57 },
  ]
  sheetSpecs.forEach((spec, i) => {
    const { face, edge } = paperSheet(spec.points, spec.outer, spec.turn, spec.depth, i * 17)
    const faceGeo = new THREE.BufferGeometry()
    fill(faceGeo, face)
    const edgeGeo = new THREE.BufferGeometry()
    fill(edgeGeo, edge)
    mesh(faceGeo, paperMaterial)
    mesh(edgeGeo, edgeMaterial)
  })
  const gathered = skirt()
  for (const [data, material] of [[gathered.face, paperMaterial], [gathered.edge, edgeMaterial]] as const) {
    const geo = new THREE.BufferGeometry()
    fill(geo, data)
    mesh(geo, material)
  }

  // Tulle, two crinkled rings with dots that stay white
  const net = keep(tulleTexture())
  const dots = keep(dotTexture())
  const netMaterial = keep(new THREE.MeshLambertMaterial({ map: net, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  const dotMaterial = keep(new THREE.MeshBasicMaterial({ map: dots, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  const tulle = [
    mesh(tulleGeometry(0.85, 1.86, -0.24, 1), netMaterial),
    mesh(tulleGeometry(0.8, 1.66, -0.02, 5), netMaterial),
  ]
  const tulleDots = tulle.map((ring, i) => {
    const m = new THREE.Mesh(ring.geometry, dotMaterial)
    m.position.z = 0.015
    m.rotation.z = i * 0.02
    bouquet.add(m)
    return m
  })

  // Bow, lit like the roses but without glitter
  const bowMap = keep(new THREE.Texture(bowImage))
  bowMap.anisotropy = 4
  bowMap.needsUpdate = true
  const bowMaterial = keep(new THREE.ShaderMaterial({
    uniforms: { map: { value: bowMap }, glitter: { value: 0 } },
    vertexShader: roseVertex,
    fragmentShader: roseFragment,
    side: THREE.DoubleSide,
  }))
  bowMaterial.alphaToCoverage = true
  const bowGeo = keep(bowGeometry())
  const bowTint = new THREE.InstancedBufferAttribute(new Float32Array(3), 3)
  bowGeo.setAttribute('tint', bowTint)
  const bowMesh = instances(bowGeo, bowMaterial, 1)
  bowMesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -1.66, 0.34))

  // Message ribbon
  const bandCanvas = document.createElement('canvas')
  bandCanvas.width = 1024
  bandCanvas.height = 176
  const bandTexture = keep(new THREE.CanvasTexture(bandCanvas))
  bandTexture.colorSpace = THREE.SRGBColorSpace
  bandTexture.anisotropy = 4
  const bandGeo = new THREE.PlaneGeometry(1, 1, 32, 3)
  const bandRest = bandGeo.getAttribute('position').clone()
  const band = mesh(bandGeo, keep(new THREE.MeshBasicMaterial({ map: bandTexture, transparent: true, side: THREE.DoubleSide })))
  band.renderOrder = 3

  // Extras
  const breathMaterial = keep(new THREE.MeshLambertMaterial({ color: '#FFFBF4', emissive: '#6a625c' }))
  const breath = instances(keep(new THREE.IcosahedronGeometry(0.03, 1)), breathMaterial, 340)
  const stemGeo = keep(new THREE.BufferGeometry())
  const stems = new THREE.LineSegments(stemGeo, keep(new THREE.LineBasicMaterial({ color: '#CFC6B4', transparent: true, opacity: 0.35 })))
  bouquet.add(stems)

  const flyTexture = keep(butterflyTexture())
  const flyMaterial = keep(new THREE.MeshPhongMaterial({ map: flyTexture, color: '#C8C8D2', emissive: '#4a4a55', alphaTest: 0.45, side: THREE.DoubleSide, shininess: 40, specular: '#bfe4ff' }))
  const wingGeo = keep(new THREE.PlaneGeometry(0.66, 0.5, 8, 1))
  const wingPos = wingGeo.getAttribute('position')
  for (let i = 0; i < wingPos.count; i++) wingPos.setZ(i, Math.abs(wingPos.getX(i)) * 0.55)
  wingGeo.computeVertexNormals()
  const flies = [0, 1, 2].map(() => mesh(wingGeo, flyMaterial))

  // Folded money petals: plain paper, no banknote design
  const noteShape = new THREE.Shape()
  noteShape.moveTo(0, -0.2)
  noteShape.quadraticCurveTo(0.17, 0, 0, 0.3)
  noteShape.quadraticCurveTo(-0.17, 0, 0, -0.2)
  const noteGeo = keep(new THREE.ShapeGeometry(noteShape, 5))
  const notePos = noteGeo.getAttribute('position')
  for (let i = 0; i < notePos.count; i++) notePos.setZ(i, Math.abs(notePos.getX(i)) * 0.9)
  noteGeo.computeVertexNormals()
  const money = instances(noteGeo, keep(new THREE.MeshLambertMaterial({ color: '#FFFFFF', side: THREE.DoubleSide })), 40)

  const bear = new THREE.Group()
  const fur = keep(new THREE.MeshLambertMaterial({ color: '#C49A6C' }))
  const dark = keep(new THREE.MeshBasicMaterial({ color: '#2b1d17' }))
  const ball = keep(new THREE.SphereGeometry(1, 16, 12))
  for (const [x, y, z, r, material] of [
    [0, 0.02, 0, 0.27, fur], [-0.21, 0.23, -0.02, 0.1, fur], [0.21, 0.23, -0.02, 0.1, fur], [0, -0.34, -0.03, 0.29, fur],
    [-0.28, -0.3, 0.06, 0.11, fur], [0.28, -0.3, 0.06, 0.11, fur], [0, -0.05, 0.24, 0.09, fur],
    [-0.09, 0.08, 0.25, 0.03, dark], [0.09, 0.08, 0.25, 0.03, dark], [0, -0.01, 0.33, 0.035, dark],
  ] as const) {
    const part = new THREE.Mesh(ball, material)
    part.position.set(x, y, z)
    part.scale.setScalar(r)
    bear.add(part)
  }
  bouquet.add(bear)

  const silver = keep(new THREE.MeshPhongMaterial({ color: '#D9D6D0', shininess: 90, specular: '#ffffff' }))
  const crown = new THREE.Group()
  const ring = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.22, 0.2, 0.06, 28, 1, true)), silver)
  const spike = keep(new THREE.ConeGeometry(0.028, 0.2, 8))
  silver.side = THREE.DoubleSide
  crown.add(ring)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const s = new THREE.Mesh(spike, silver)
    s.position.set(Math.cos(a) * 0.21, 0.12, Math.sin(a) * 0.21)
    const tip = new THREE.Mesh(ball, silver)
    tip.position.set(Math.cos(a) * 0.21, 0.24, Math.sin(a) * 0.21)
    tip.scale.setScalar(0.028)
    crown.add(s, tip)
  }
  bouquet.add(crown)

  const pearls = instances(keep(new THREE.SphereGeometry(0.038, 10, 8)), keep(new THREE.MeshPhongMaterial({ color: '#FFF9EF', emissive: '#4d4740', shininess: 80, specular: '#ffffff' })), MAX)
  const lamps = instances(keep(new THREE.SphereGeometry(0.035, 8, 6)), keep(new THREE.MeshBasicMaterial({ color: '#FFE9A8' })), 24)

  let design = initialDesign
  let text = initialRibbonText
  let dirty = true
  let yaw = 0
  let pitch = 0
  let targetYaw = 0
  let targetPitch = 0
  let lastInteraction = 0
  let disposed = false
  const matrix = new THREE.Matrix4()
  const quat = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const forward = v3(0, 0, 1)

  function drawBand() {
    const ctx = bandCanvas.getContext('2d')!
    ctx.clearRect(0, 0, 1024, 176)
    const style = ribbonColorStyle(design.ribbonColor)
    const c = new THREE.Color(style.hex)
    const gradient = ctx.createLinearGradient(0, 0, 0, 176)
    const tone = (k: number) => `#${c.clone().multiplyScalar(k).getHexString()}`
    gradient.addColorStop(0, tone(0.72))
    gradient.addColorStop(0.35, tone(1.25))
    gradient.addColorStop(0.65, tone(1))
    gradient.addColorStop(1, tone(0.66))
    ctx.fillStyle = gradient
    ctx.beginPath()
    for (const [x, y] of [[0, 8], [1024, 8], [982, 88], [1024, 168], [0, 168], [42, 88]]) ctx.lineTo(x, y)
    ctx.fill()
    ctx.fillStyle = 'rgba(226,192,126,0.9)'
    ctx.fillRect(34, 20, 956, 3)
    ctx.fillRect(34, 153, 956, 3)
    const label = text.trim()
    ctx.fillStyle = c.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l > 0.62 ? '#3A2620' : '#FFFFFF'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let size = 124
    ctx.font = `${size}px WindSong, cursive`
    const width = ctx.measureText(label).width
    if (width > 900) size = Math.floor((size * 900) / width)
    ctx.font = `${size}px WindSong, cursive`
    ctx.fillText(label, 512, 92)
    bandTexture.needsUpdate = true
    band.visible = Boolean(label)
  }

  function place(target: THREE.InstancedMesh, index: number, position: THREE.Vector3, rotation: THREE.Quaternion, scale: number) {
    target.setMatrixAt(index, matrix.compose(position, rotation, v3(scale, scale, scale)))
  }

  function update(nextDesign: Design, nextText: string) {
    design = nextDesign
    text = nextText
    const count = Math.max(1, Math.min(50, Math.round(design.stems)))
    const has = (id: Design['extras'][number]) => design.extras.includes(id)
    const moneyOn = has('uang-asli')
    const radius = moneyOn ? DOME_R * 0.77 : DOME_R
    // Colours are passed to the rose shader as plain sRGB numbers.
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    const first = rgb(roseColor(design.color1).hex)
    const second = design.color2 ? rgb(roseColor(design.color2).hex) : first
    const layout = roseLayout(count, radius, Boolean(design.color2))
    const used = [0, 0, 0, 0]
    const heads: Array<{ position: THREE.Vector3; up: THREE.Vector3; size: number }> = []
    for (const rose of layout) {
      const position = v3(rose.x, rose.y, DOME_H * rose.lift + (rose.filler ? -0.12 : 0))
      const up = v3(rose.x * 0.55, rose.y * 0.55, radius).normalize()
      quat.setFromUnitVectors(forward, up).multiply(new THREE.Quaternion().setFromAxisAngle(forward, rose.roll))
      const slot = used[rose.tile]++
      place(roses[rose.tile].mesh, slot, position, quat, rose.size)
      const colour = rose.second ? second : first
      const dim = rose.filler ? 0.72 : 1
      roses[rose.tile].tint.setXYZ(slot, colour[0] * dim, colour[1] * dim, colour[2] * dim)
      if (!rose.filler) heads.push({ position, up, size: rose.size })
    }
    roses.forEach((r, tile) => {
      r.mesh.count = used[tile]
      r.mesh.instanceMatrix.needsUpdate = true
      r.tint.needsUpdate = true
    })
    roseMaterial.uniforms.glitter.value = design.glitter ? 1 : 0
    const bedTone = first[0] + first[1] + first[2] > 2.2 ? 0.68 : 0.3
    bedMaterial.color.setRGB(first[0] * bedTone, first[1] * bedTone, first[2] * bedTone, THREE.SRGBColorSpace)
    bed.scale.set(radius * 0.9, radius * 0.9, DOME_H * 0.8)
    bed.position.z = -0.12

    const paper = paperStyle(design.paper)
    paperMaterial.color.set(paper.fill)
    paperMaterial.transparent = paper.clear
    paperMaterial.opacity = paper.clear ? 0.42 : 1
    paperMaterial.depthWrite = !paper.clear
    paperMaterial.emissive.set(paper.fill).multiplyScalar(0.06)
    paperMaterial.needsUpdate = true
    edgeMaterial.color.set(paper.edge)

    const blackPaper = design.paper === 'hitam' || design.paper === 'hitam-tepi-emas'
    const tulleColour = blackPaper ? '#14101a' : design.paper === 'pink-tepi-putih' ? '#eeb9c6' : design.paper === 'biru-muda' ? '#cfe2f2' : '#f6eef0'
    netMaterial.color.set(tulleColour)
    netMaterial.opacity = blackPaper ? 1 : 0.85
    const ribbonRgb = rgb(ribbonColorStyle(design.ribbonColor).hex)
    bowTint.setXYZ(0, ribbonRgb[0], ribbonRgb[1], ribbonRgb[2])
    bowTint.needsUpdate = true

    // The message ribbon lies across the lower roses and follows the dome.
    const span = DOME_R * 1.72
    const points = bandGeo.getAttribute('position')
    for (let i = 0; i < points.count; i++) {
      const x = bandRest.getX(i) * span
      const local = bandRest.getY(i) * 0.39
      const y = -radius * 0.42 + local - x * 0.09
      const d = Math.min(1, Math.hypot(x, y) / radius)
      const lift = DOME_H * Math.sqrt(1 - d * d * 0.92)
      points.setXYZ(i, x, y, lift + Math.min(0.72, (radius * 1.36) / Math.sqrt(count + 0.7)) * 0.62 + 0.05)
    }
    points.needsUpdate = true
    drawBand()

    // Baby's breath: little sprigs between the roses and around the rim.
    let buds = 0
    const lines: number[] = []
    if (has('babys-breath')) {
      const sprigs = 20
      for (let s = 0; s < sprigs; s++) {
        const a = ((s + noise(s) * 0.7) / sprigs) * Math.PI * 2
        const inner = s % 3 === 0
        const rr = radius * (inner ? 0.5 : 0.96 + noise(s + 30) * 0.1)
        const base = v3(Math.cos(a) * rr * 0.86, Math.sin(a) * rr * 0.86, inner ? DOME_H * 0.7 : 0)
        for (let k = 0; k < (inner ? 3 : 9); k++) {
          const tip = v3(
            Math.cos(a) * rr + (noise(s * 13 + k) - 0.5) * 0.3,
            Math.sin(a) * rr + (noise(s * 17 + k) - 0.5) * 0.3,
            (inner ? DOME_H + 0.12 : 0.22) + noise(s * 19 + k) * 0.2,
          )
          place(breath, buds++, tip, quat.identity(), 0.45 + noise(s * 23 + k) * 0.6)
          lines.push(base.x, base.y, base.z, tip.x, tip.y, tip.z)
        }
      }
    }
    breath.count = buds
    breath.instanceMatrix.needsUpdate = true
    stemGeo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3))
    stems.visible = buds > 0

    flies.forEach((fly, i) => {
      fly.visible = has('kupu-kupu')
      const [x, y, turn] = [[-0.82, 0.68, 0.5], [0.88, 0.45, -0.45], [0.42, -0.86, -0.15]][i]
      fly.position.set(x * radius, y * radius, DOME_H + 0.36)
      fly.rotation.set(-0.25, i % 2 ? 0.3 : -0.3, turn)
      fly.scale.setScalar(i === 2 ? 0.95 : 1.2)
    })

    money.count = moneyOn ? 40 : 0
    const pale = [new THREE.Color('#cfe4ee'), new THREE.Color('#e9f1ec')]
    for (let i = 0; i < money.count; i++) {
      const front = i < 22
      const a = ((i + (front ? 0 : 0.5)) / (front ? 22 : 18)) * Math.PI * 2
      const rr = radius + (front ? 0.14 : 0.24)
      quat.setFromEuler(euler.set(0, 0, a - Math.PI / 2))
      place(money, i, v3(Math.cos(a) * rr, Math.sin(a) * rr, front ? 0.16 : 0.02), quat, 1.05)
      money.setColorAt(i, pale[i % 2])
    }
    money.instanceMatrix.needsUpdate = true
    if (money.instanceColor) money.instanceColor.needsUpdate = true

    bear.visible = has('boneka')
    bear.position.set(0, radius * 0.86, DOME_H + 0.3)
    bear.scale.setScalar(1.3)
    crown.visible = has('mahkota-kecil')
    crown.position.set(has('boneka') ? radius * 0.55 : 0, radius * 0.82, DOME_H + 0.2)
    crown.rotation.set(0.35, 0, has('boneka') ? -0.4 : 0)

    pearls.count = has('mutiara') ? heads.length : 0
    for (let i = 0; i < pearls.count; i++) {
      const head = heads[i]
      place(pearls, i, head.position.clone().addScaledVector(head.up, head.size * 0.66), quat.identity(), Math.min(1.2, head.size * 2.2))
    }
    pearls.instanceMatrix.needsUpdate = true

    lamps.count = has('lampu') ? 24 : 0
    for (let i = 0; i < lamps.count; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.2
      const rr = radius * (1.1 + 0.08 * Math.sin(i * 2.3))
      place(lamps, i, v3(Math.cos(a) * rr, Math.sin(a) * rr, 0.32 + 0.1 * Math.sin(i * 1.7)), quat.identity(), 0.8 + noise(i) * 0.5)
    }
    lamps.instanceMatrix.needsUpdate = true

    frameCamera()
    dirty = true
  }

  // The camera steps back far enough for the whole bouquet, turned either way, with a margin.
  function frameCamera() {
    const halfW = 2.06
    const top = 2.1
    const bottom = -2.78
    const tan = Math.tan((camera.fov * DEG) / 2)
    const distance = Math.max((top - bottom) / 2 / tan, halfW / (tan * camera.aspect)) + 0.5
    const middle = (top + bottom) / 2
    camera.position.set(0, middle, distance)
    camera.lookAt(0, middle, 0)
    camera.updateProjectionMatrix()
  }

  function resize() {
    const rect = canvas.getBoundingClientRect()
    const w = Math.max(1, Math.round(rect.width))
    const h = Math.max(1, Math.round(rect.height))
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    frameCamera()
    dirty = true
  }

  function frame(now: number, reducedMotion: boolean): boolean {
    if (disposed) return false
    const idle = now - lastInteraction > 2600
    const sway = reducedMotion || !idle ? 0 : Math.sin(now * 0.00045) * 9 * DEG
    const wanted = THREE.MathUtils.clamp(targetYaw + sway, -MAX_YAW, MAX_YAW)
    const moving = Math.abs(wanted - yaw) > 0.0008 || Math.abs(targetPitch - pitch) > 0.0008
    if (moving) {
      const ease = reducedMotion ? 1 : 0.12
      yaw += (wanted - yaw) * ease
      pitch += (targetPitch - pitch) * ease
      bouquet.rotation.set(pitch, yaw, 0)
      dirty = true
    }
    if (dirty) {
      renderer.render(scene, camera)
      dirty = false
      return true
    }
    return !reducedMotion
  }

  resize()
  update(initialDesign, initialRibbonText)
  document.fonts?.load('100px WindSong').then(() => {
    if (disposed) return
    drawBand()
    dirty = true
  })

  return {
    update,
    nudge(dyaw, dpitch) {
      lastInteraction = performance.now()
      targetYaw = THREE.MathUtils.clamp(targetYaw + dyaw, -MAX_YAW, MAX_YAW)
      targetPitch = THREE.MathUtils.clamp(targetPitch + dpitch, -MAX_PITCH, MAX_PITCH)
      dirty = true
    },
    frame,
    resize,
    stats: () => ({ triangles: renderer.info.render.triangles, drawCalls: renderer.info.render.calls }),
    dispose() {
      if (disposed) return
      disposed = true
      for (const item of disposables) item.dispose()
      renderer.dispose()
    },
  }
}
