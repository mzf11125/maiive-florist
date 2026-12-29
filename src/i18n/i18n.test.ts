import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { products } from '../data/products'
import { buildOrderMessage, consultationMessage, formatPrice, quickOrderMessage } from '../lib/order'
import { formatUsd, IDR_PER_USD } from '../lib/usd'
import { headTags, SITE_URL, structuredData } from '../seo'
import { en } from './en'
import { id } from './id'

// Keys only, so both languages must have the same shape. Notes and names are keyed by product id.
function keys(value: unknown, path = ''): string[] {
  if (!value || typeof value !== 'object') return [path]
  return Object.entries(value).flatMap(([key, child]) => keys(child, `${path}.${key}`)).sort()
}

describe('languages', () => {
  it('have the same keys', () => {
    expect(keys(en)).toEqual(keys(id))
  })

  it('name all 32 bouquets in both', () => {
    for (const t of [en, id]) {
      expect(Object.keys(t.names)).toHaveLength(32)
      for (const product of products) expect(t.names[product.id]).toBeTruthy()
    }
  })

  it('keeps her format and adds only the language line in English', () => {
    const product = products[0]
    const input = { name: 'Sam', date: '2027-01-27', method: 'pickup' as const, product }
    const indonesian = buildOrderMessage({ ...input, prefix: id.messagePrefix })
    expect(buildOrderMessage({ ...input, prefix: en.messagePrefix })).toBe(`Bahasa: English\n${indonesian}`)
    expect(indonesian).toContain(`Bucket : ${product.catalogName} (${product.display}), ${formatPrice(product.price)}`)
    expect(indonesian).toContain('27 Januari 2027')
    expect(quickOrderMessage(product, en.messagePrefix).split('\n')[0]).toBe('Bahasa: English')
    expect(consultationMessage(id.messagePrefix)).toBe('Halo Maiivé Florist, saya mau konsultasi buket dulu.')
  })

  it('rounds the dollar estimate to whole dollars and keeps it off the Indonesian page', () => {
    expect(IDR_PER_USD).toBe(18000)
    expect(formatUsd(460000)).toBe('$26')
    expect(formatUsd(265000)).toBe('$15')
    expect(formatUsd(IDR_PER_USD * 10 + 8999)).toBe('$10')
    expect(formatUsd(IDR_PER_USD * 10 + 9000)).toBe('$11')
    expect(id.usdAbout).toBe('')
    expect(id.bouquets.usdNote).toBe('')
    const data = JSON.stringify(structuredData(en))
    expect(data).not.toContain('USD')
    expect(buildOrderMessage({ name: 'Sam', date: '2027-01-27', method: 'pickup', product: products[0] })).not.toContain('$')
  })

  it('has a sitemap and head tags that link both pages', () => {
    const sitemap = readFileSync(resolve('public/sitemap.xml'), 'utf8')
    for (const t of [en, id]) {
      expect(sitemap).toContain(`<loc>${SITE_URL}${t.path}</loc>`)
      const head = headTags(t)
      expect(head).toContain(`<link rel="canonical" href="${SITE_URL}${t.path}" />`)
      expect(head).toContain(`hreflang="x-default" href="${SITE_URL}/"`)
      expect(head).toContain('og:image:alt')
    }
    expect(readFileSync(resolve('public/robots.txt'), 'utf8')).toContain(`${SITE_URL}/sitemap.xml`)
  })
})
