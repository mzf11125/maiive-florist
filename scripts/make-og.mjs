// Renders scripts/og.html with headless Chrome into the two share images. Needs Chrome and ImageMagick.
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const profile = mkdtempSync(join(tmpdir(), 'og-'))
const chrome = spawn(
  process.env.CHROME || 'google-chrome',
  ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
)
const closed = new Promise((done) => chrome.on('close', done))
const pending = new Map()
let next = 0
let buffer = ''
chrome.stdio[4].on('data', (data) => {
  buffer += data
  for (let end = buffer.indexOf('\0'); end >= 0; end = buffer.indexOf('\0')) {
    const message = JSON.parse(buffer.slice(0, end))
    buffer = buffer.slice(end + 1)
    pending.get(message.id)?.(message.result)
  }
})
const send = (method, params = {}, sessionId) =>
  new Promise((done) => {
    pending.set(++next, done)
    chrome.stdio[3].write(`${JSON.stringify({ id: next, method, params, sessionId })}\0`)
  })

try {
  for (const [name, hash] of [['og', ''], ['og-id', '#id']]) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
    await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false }, sessionId)
    await send('Page.navigate', { url: `file://${join(root, 'scripts/og.html')}${hash}` }, sessionId)
    await new Promise((done) => setTimeout(done, 1200))
    await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => 1)', awaitPromise: true }, sessionId)
    const { data } = await send('Page.captureScreenshot', { format: 'png' }, sessionId)
    const png = join(profile, `${name}.png`)
    const webp = join(root, `public/${name}.webp`)
    writeFileSync(png, Buffer.from(data, 'base64'))
    execFileSync('magick', [png, '-strip', '-quality', '82', '-define', 'webp:method=6', webp])
    console.log(webp, statSync(webp).size, 'bytes')
    await send('Target.closeTarget', { targetId })
  }
} finally {
  await send('Browser.close')
  await closed
  rmSync(profile, { recursive: true, force: true })
}
