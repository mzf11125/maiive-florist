// Writes the head tags and the rendered page into both built HTML files.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pages } from '../dist-ssr/prerender.js'

for (const { file, head, body, deviceRedirect } of pages) {
  const html = readFileSync(`dist/${file}`, 'utf8')
  if (!html.includes('<!--head-->') || !html.includes('<!--app-->')) throw new Error(`markers missing in ${file}`)
  let out = html.replace(/<title>.*<\/title>\n\s*/, '').replace('<!--head-->', () => head).replace('<!--app-->', () => body)
  if (deviceRedirect) {
    if (!out.includes('<!--device-redirect-->')) throw new Error(`device-redirect marker missing in ${file}`)
    out = out.replace('<!--device-redirect-->', () => deviceRedirect)
  }
  writeFileSync(`dist/${file}`, out)
}
rmSync('dist-ssr', { recursive: true })
