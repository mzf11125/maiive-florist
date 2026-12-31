import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { HERO_DESKTOP, HERO_PHONE } from './hero'
import { headTags } from '../seo'
import { en } from '../i18n/en'
import { id } from '../i18n/id'

describe('hero photos and share pictures', () => {
  it('points to the owner photos and no longer ships the old temporary crop', () => {
    expect(HERO_DESKTOP).toBe('/hero.webp')
    expect(HERO_PHONE).toBe('/hero-phone.webp')
    for (const file of ['public/hero.webp', 'public/hero-phone.webp', 'public/buket/graduation-15.webp', 'public/og.webp', 'public/og-id.webp']) {
      expect(existsSync(resolve(file))).toBe(true)
    }
    expect(existsSync(resolve('public/hero-roses.webp'))).toBe(false)
    expect(readFileSync(resolve('README.md'), 'utf8')).not.toMatch(/temporary/i)
    expect(readFileSync(resolve('src/config/hero.ts'), 'utf8')).not.toMatch(/temporary/i)
  })

  it('preloads only the hero photo that matches the screen width', () => {
    for (const file of ['index.html', 'id/index.html']) {
      const html = readFileSync(resolve(file), 'utf8')
      expect(html).toContain(`<link rel="preload" as="image" href="${HERO_DESKTOP}" media="(min-width: 701px)" fetchpriority="high" />`)
      expect(html).toContain(`<link rel="preload" as="image" href="${HERO_PHONE}" media="(max-width: 700px)" fetchpriority="high" />`)
      expect(html).toContain('as="font"')
    }
  })

  it('describes the new rose share picture in the meta alt text', () => {
    for (const t of [en, id]) {
      const head = headTags(t)
      const alts = head.split('\n').filter((line) => line.includes('image:alt'))
      expect(alts).toHaveLength(2)
      for (const line of alts) {
        expect(line).toContain('Every Gift Has a Story to Tell')
        expect(line).toMatch(/mauve satin roses|mawar satin mauve/)
        expect(line).not.toContain('red satin roses')
      }
    }
  })
})
