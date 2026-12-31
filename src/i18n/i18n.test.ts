import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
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
    expect(IDR_PER_USD).toBe(16000)
    expect(formatUsd(460000)).toBe('$29')
    expect(formatUsd(265000)).toBe('$17')
    expect(formatUsd(IDR_PER_USD * 10.5 - 1)).toBe('$10')
    expect(formatUsd(IDR_PER_USD * 10.5)).toBe('$11')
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

  it('uses the one location everywhere and removes the old areas and credit', () => {
    const location = 'Puri Permai 1 Tigaraksa, Kabupaten Tangerang, Indonesia'
    const all = JSON.stringify({ en, id, structuredData: [structuredData(en), structuredData(id)] })
    expect(all).not.toContain('Balaraja')
    expect(all).not.toContain('Citra Raya')
    expect(all).not.toContain('Created by her future husband')
    expect(id.footer.areas).toBe(location)
    expect(en.footer.areas).toBe(location)
    expect(id.seo.description).toContain(location)
    expect(en.seo.description).toContain(location)
    expect(en.how.abroad).toContain('someone in Kabupaten Tangerang, Indonesia')
    for (const t of [en, id]) {
      expect(structuredData(t)['@graph'][0].address).toBe(location)
      expect(structuredData(t)['@graph'][0].areaServed).toEqual(['Kabupaten Tangerang, Indonesia'])
      expect(structuredData(t)['@graph'][0].sameAs).toEqual([
        'https://wa.me/6281284294145',
        'https://www.instagram.com/maiive.florist',
        'https://www.tiktok.com/@maiive.florist',
        'https://maiiveflorist.my.canva.site',
        'https://wa.me/c/6281284294145',
      ])
      expect('credit' in t.footer).toBe(false)
    }
  })

  it('keeps her exact Indonesian hero, custom and ordering texts', () => {
    expect(id.hero.eyebrow).toBe('MAIIVÉ FLORIST · HANDCRAFTED WITH LOVE')
    expect(en.hero.eyebrow).toBe('MAIIVÉ FLORIST · HANDCRAFTED WITH LOVE')
    expect(en.bouquets.heading).toBe('Our Collections')
    expect(en.header.navBuket).toBe('Collections')
    expect(en.customForm.pickup).toBe('Pickup')
    expect(id.hero.heading).toBe('Every Gift Has a Story to Tell.')
    expect(id.hero.secondLine).toBe('Made with love, wrapped for your moments.')
    expect(id.hero.sentence).toBe('Temukan hadiah spesial untuk setiap momen. Mulai dari buket bunga, buket uang, cokelat, hingga custom gift yang dibuat khusus untukmu.')
    expect(id.hero.primary).toBe('Explore Collection')
    expect(id.hero.secondary).toBe('Custom Your Gift')
    expect(id.hero.closing).toBe('A little something, made specially for someone.')
    expect(id.bouquets.heading).toBe('Our Collections')
    expect(id.bouquets.filters.custom).toBe('Custom gift')
    expect(id.custom.text).toBe('Belum menemukan buket yang sesuai dengan keinginanmu? Ceritakan konsep buket impianmu kepada kami. Konsultasi desain gratis untuk membantu mewujudkan hadiah yang spesial. Mohon lakukan pemesanan lebih awal karena kami belum menerima pesanan mendadak.')
    expect(id.how.steps.map((s) => s.num)).toEqual(['01', '02', '03'])
    expect(id.how.steps.map((s) => s.title)).toEqual(['Pilih Produk', 'Lengkapi Detail Pesanan', 'Konfirmasi melalui WhatsApp'])
    expect(id.how.steps[0].text).toBe('Pilih produk favoritmu dari katalog atau ajukan desain custom sesuai keinginanmu.')
    expect(id.how.steps[1].text).toBe('Isi format dengan benar, seperti nama, tanggal dibutuhkan, pilihan pengambilan atau pengiriman, dan lainnya.')
    expect(id.how.steps[2].text).toBe('Detail pesanan akan tersusun otomatis di WhatsApp. Periksa kembali informasinya, lalu kirimkan kepada kami.')
    expect(id.how.infoTitle).toBe('Informasi Pemesanan')
    expect(id.how.notice).toBe('Mohon lakukan pemesanan jauh-jauh hari. Maiivé Florist belum menerima pesanan mendadak atau same-day order.')
    expect(en.how.steps.map((s) => s.num)).toEqual(['01', '02', '03'])
  })

  it('spells Maiivé with an acute accent everywhere and never with a grave accent', () => {
    const files: string[] = []
    function walk(dir: string) {
      for (const entry of readdirSync(dir)) {
        const path = join(dir, entry)
        if (statSync(path).isDirectory()) walk(path)
        else files.push(path)
      }
    }
    walk('src')
    walk('scripts')
    files.push('README.md', 'index.html', 'id/index.html', 'dist/index.html', 'dist/id/index.html')
    for (const file of files) {
      if (!existsSync(file)) continue
      expect(readFileSync(file, 'utf8')).not.toContain('\u00e8')
    }
    expect(id.hero.eyebrow).toContain('MAIIVÉ')
    expect(en.hero.eyebrow).toContain('MAIIVÉ')
  })
})
