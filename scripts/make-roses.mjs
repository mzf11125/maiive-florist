// Cuts single roses and a satin bow out of her photos and turns them into neutral light and
// shadow maps for the 3D designer.
// Run: node scripts/make-roses.mjs <photo of the five red roses> <screenshot with the pink bow>
// Needs Chrome. The outlines below are traced on the 600 px photo, in double scale.
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROSES = [
  { cx: 585, cy: 558, r: 250, outline: [[370,420],[410,375],[470,352],[545,356],[590,343],[655,345],[728,386],[745,430],[790,450],[815,500],[826,588],[790,640],[762,698],[720,730],[692,762],[620,765],[570,796],[520,745],[482,716],[430,715],[398,690],[358,650],[354,580],[343,520],[360,468]] },
  { cx: 858, cy: 405, r: 245, outline: [[645,300],[695,262],[770,240],[840,214],[905,222],[950,250],[992,268],[1042,292],[1090,368],[1086,430],[1070,462],[1080,500],[1040,546],[985,596],[920,598],[870,570],[828,540],[815,480],[775,438],[742,380],[695,354],[634,338]] },
  { cx: 815, cy: 815, r: 248, outline: [[824,578],[882,574],[958,610],[1000,660],[1036,700],[1030,778],[1050,852],[1000,940],[930,970],[870,1026],[762,1032],[690,990],[622,962],[590,900],[558,848],[600,792],[690,762],[762,700],[798,640]] },
  { cx: 325, cy: 715, r: 248, outline: [[300,476],[356,488],[354,580],[360,650],[400,692],[432,716],[482,716],[522,746],[562,800],[532,862],[488,850],[448,932],[380,952],[290,940],[228,900],[160,880],[110,782],[93,690],[128,620],[178,542],[232,488]] },
]
const TILE = 256

// The bow with two tails: a 300 x 380 window of the 1080 x 2340 screenshot, outline in triple scale.
const BOW = {
  x: 160, y: 940, w: 300, h: 380,
  outline: [[225,78],[262,68],[330,82],[380,112],[440,148],[480,185],[495,232],[520,222],[560,180],[640,168],[740,170],[825,170],[840,190],[815,240],[770,300],[745,338],[700,345],[690,352],[710,365],[660,425],[605,497],[560,460],[500,415],[497,480],[492,600],[490,700],[488,840],[500,950],[520,1032],[470,1010],[440,995],[425,1018],[392,1016],[370,940],[362,800],[350,640],[356,540],[378,470],[330,540],[270,660],[230,780],[180,900],[150,1000],[125,1078],[95,1050],[60,1010],[45,940],[47,880],[70,820],[130,720],[180,600],[230,480],[280,380],[290,357],[227,345],[222,318],[248,308],[252,290],[270,250],[262,235],[235,170]],
}

const [photo, bowPhoto] = process.argv.slice(2)
if (!photo || !bowPhoto) throw new Error('give the paths of both photos')
const root = fileURLToPath(new URL('..', import.meta.url))
const profile = mkdtempSync(join(tmpdir(), 'roses-'))
const chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] })
const closed = new Promise((done) => chrome.on('close', done))
const pending = new Map()
let next = 0
let buffer = ''
chrome.stdio[4].on('data', (data) => {
  buffer += data
  for (let end = buffer.indexOf('\0'); end >= 0; end = buffer.indexOf('\0')) {
    const message = JSON.parse(buffer.slice(0, end))
    buffer = buffer.slice(end + 1)
    pending.get(message.id)?.(message)
  }
})
const send = (method, params = {}, sessionId) =>
  new Promise((done) => {
    pending.set(++next, (m) => done(m.result))
    chrome.stdio[3].write(`${JSON.stringify({ id: next, method, params, sessionId })}\0`)
  })

// Runs inside Chrome.
async function cut(src, roses, tile) {
  const image = new Image()
  image.src = src
  await image.decode()
  const atlas = new OffscreenCanvas(tile * 2, tile * 2)
  const out = atlas.getContext('2d')
  roses.forEach((rose, index) => {
    const scale = (tile / 2 - 3) / rose.r
    const make = () => new OffscreenCanvas(tile, tile).getContext('2d', { willReadFrequently: true })
    const place = (ctx) => ctx.setTransform(scale, 0, 0, scale, tile / 2 - rose.cx * scale, tile / 2 - rose.cy * scale)
    const colour = make()
    place(colour)
    colour.drawImage(image, 0, 0, 1200, 1200)
    const mask = make()
    mask.filter = 'blur(1.6px)'
    place(mask)
    mask.beginPath()
    rose.outline.forEach(([x, y], i) => (i ? mask.lineTo(x, y) : mask.moveTo(x, y)))
    mask.closePath()
    mask.fill()
    const pixels = colour.getImageData(0, 0, tile, tile)
    const alpha = mask.getImageData(0, 0, tile, tile).data
    const d = pixels.data
    const lights = []
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.55 * d[i] + 0.3 * d[i + 1] + 0.15 * d[i + 2]
      d[i] = l
      if (alpha[i + 3] > 200) lights.push(l)
    }
    lights.sort((a, b) => a - b)
    const low = lights[Math.floor(lights.length * 0.01)]
    const high = lights[Math.floor(lights.length * 0.995)]
    for (let i = 0; i < d.length; i += 4) {
      const t = Math.min(1, Math.max(0, (d[i] - low) / (high - low)))
      const v = Math.round(Math.pow(t, 0.92) * 255)
      d[i] = d[i + 1] = d[i + 2] = v
      d[i + 3] = alpha[i + 3]
    }
    const flat = make()
    flat.putImageData(pixels, 0, 0)
    // Partly hidden roses have a bite out of them. Their own petals, turned round and
    // shaded, fill it from underneath.
    out.save()
    out.translate((index % 2) * tile + tile / 2, Math.floor(index / 2) * tile + tile / 2)
    for (const [turn, size, light] of index ? [[2.3, 0.9, 0.62], [3.6, 0.95, 0.8]] : []) {
      out.save()
      out.rotate(turn)
      out.filter = `brightness(${light})`
      out.drawImage(flat.canvas, (-tile / 2) * size, (-tile / 2) * size, tile * size, tile * size)
      out.restore()
    }
    out.drawImage(flat.canvas, -tile / 2, -tile / 2)
    out.restore()
  })
  const blob = await atlas.convertToBlob({ type: 'image/webp', quality: 0.88 })
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let text = ''
  for (const byte of bytes) text += String.fromCharCode(byte)
  return btoa(text)
}

// Runs inside Chrome. The same light map idea, for the bow.
async function cutBow(src, bow) {
  const image = new Image()
  image.src = src
  await image.decode()
  const make = () => new OffscreenCanvas(bow.w, bow.h).getContext('2d', { willReadFrequently: true })
  const colour = make()
  colour.drawImage(image, bow.x, bow.y, bow.w, bow.h, 0, 0, bow.w, bow.h)
  const mask = make()
  mask.filter = 'blur(0.8px)'
  mask.beginPath()
  bow.outline.forEach(([x, y], i) => (i ? mask.lineTo(x / 3, y / 3) : mask.moveTo(x / 3, y / 3)))
  mask.closePath()
  mask.fill()
  const pixels = colour.getImageData(0, 0, bow.w, bow.h)
  const alpha = mask.getImageData(0, 0, bow.w, bow.h).data
  const d = pixels.data
  const lights = []
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.55 * d[i] + 0.3 * d[i + 1] + 0.15 * d[i + 2]
    d[i] = l
    if (alpha[i + 3] > 200) lights.push(l)
  }
  lights.sort((a, b) => a - b)
  const at = (q) => lights[Math.floor(lights.length * q)]
  const low = at(0.01)
  const high = at(0.995)
  // the middle tone of the satin takes the chosen ribbon colour
  const gamma = Math.log(0.52) / Math.log((at(0.5) - low) / (high - low))
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.round(Math.pow(Math.min(1, Math.max(0, (d[i] - low) / (high - low))), gamma) * 255)
    d[i] = d[i + 1] = d[i + 2] = v
    d[i + 3] = alpha[i + 3]
  }
  const out = make()
  out.putImageData(pixels, 0, 0)
  const blob = await out.canvas.convertToBlob({ type: 'image/webp', quality: 0.9 })
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let text = ''
  for (const byte of bytes) text += String.fromCharCode(byte)
  return btoa(text)
}

try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const src = `data:image/webp;base64,${readFileSync(photo).toString('base64')}`
  const { result } = await send('Runtime.evaluate', { expression: `(${cut})(${JSON.stringify(src)}, ${JSON.stringify(ROSES)}, ${TILE})`, awaitPromise: true, returnByValue: true }, sessionId)
  writeFileSync(join(root, 'public/designer/roses.webp'), Buffer.from(result.value, 'base64'))
  const bowSrc = `data:image/jpeg;base64,${readFileSync(bowPhoto).toString('base64')}`
  const bow = await send('Runtime.evaluate', { expression: `(${cutBow})(${JSON.stringify(bowSrc)}, ${JSON.stringify(BOW)})`, awaitPromise: true, returnByValue: true }, sessionId)
  writeFileSync(join(root, 'public/designer/bow.webp'), Buffer.from(bow.result.value, 'base64'))
} finally {
  await send('Browser.close')
  await closed
  rmSync(profile, { recursive: true, force: true })
}
