// Writes the head tags and the rendered page into both built HTML files.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pages } from '../dist-ssr/prerender.js'

for (const { file, head, body } of pages) {
  const html = readFileSync(`dist/${file}`, 'utf8')
  if (!html.includes('<!--head-->') || !html.includes('<!--app-->')) throw new Error(`markers missing in ${file}`)
  writeFileSync(
    `dist/${file}`,
    html.replace(/<title>.*<\/title>\n\s*/, '').replace('<!--head-->', () => head).replace('<!--app-->', () => body),
  )
}
rmSync('dist-ssr', { recursive: true })
