import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { products } from '../data/products'
import { en } from '../i18n/en'
import { id as idText } from '../i18n/id'
import {
  clampStems,
  decodeDesignHash,
  defaultDesign,
  designFromPreset,
  designSummary,
  encodeDesignHash,
  EXTRAS,
  MAX_STEMS,
  MIN_STEMS,
  PAPERS,
  RIBBON_COLORS,
  ROSE_COLORS,
  buildDesignerOrderMessage,
  sanitizeDesign,
  surpriseDesign,
} from './design'
import { designerContent, designerCopy } from '../i18n/designer'
import { allPresetIds, presetForProduct } from './presets'

describe('designer content', () => {
  it('has the same keys in English and Indonesian', () => {
    const en = designerContent.en
    const id = designerContent.id
    expect(Object.keys(en).sort()).toEqual(Object.keys(id).sort())
    expect(Object.keys(en.options).sort()).toEqual(Object.keys(id.options).sort())
    for (const group of ['roseColors', 'papers', 'ribbonColors', 'extras'] as const) {
      expect(Object.keys(en.options[group]).sort()).toEqual(Object.keys(id.options[group]).sort())
    }
    expect(designerCopy('en').title).toBe('Design your own bouquet')
    expect(designerCopy('id').title).toBe('Rancang buketmu')
  })

  it('uses no punctuation dashes or semicolons in visible strings', () => {
    for (const copy of [designerContent.en, designerContent.id]) {
      const strings: string[] = []
      const collect = (value: unknown) => {
        if (typeof value === 'string') strings.push(value)
        else if (value && typeof value === 'object') Object.values(value).forEach(collect)
      }
      collect(copy)
      for (const s of strings) {
        expect(s).not.toMatch(/(?<!\w)-|-(?!\w)|[–—;]/)
      }
    }
    expect(designerContent.id.options.extras['kupu-kupu']).toBe('Kupu-kupu')
  })
})

describe('presets', () => {
  it('covers every product and points only to existing products', () => {
    const ids = allPresetIds()
    expect(ids.length).toBe(products.length)
    for (const product of products) {
      const preset = presetForProduct(product.id)
      expect(preset, `missing preset for ${product.id}`).toBeDefined()
      expect(ROSE_COLORS.some((c) => c.id === preset!.colors[0])).toBe(true)
      if (preset!.colors[1]) expect(ROSE_COLORS.some((c) => c.id === preset!.colors[1])).toBe(true)
      expect(PAPERS.some((p) => p.id === preset!.paper)).toBe(true)
      if (preset!.ribbonColor) expect(RIBBON_COLORS.some((r) => r.id === preset!.ribbonColor)).toBe(true)
      for (const extra of preset!.extras) expect(EXTRAS.some((e) => e.id === extra)).toBe(true)
      if (preset!.stems !== undefined) expect(preset!.stems).toBeGreaterThanOrEqual(MIN_STEMS)
      if (preset!.stems !== undefined) expect(preset!.stems).toBeLessThanOrEqual(MAX_STEMS)
    }
  })

  it('only sets stems when her note states a stem count', () => {
    const withNote = products.filter((p) => /\d+\s+tangkai/.test(p.note)).map((p) => p.id)
    const withStems = products.filter((p) => presetForProduct(p.id)?.stems !== undefined).map((p) => p.id)
    expect(withStems.sort()).toEqual(withNote.sort())
  })
})

describe('stem limits', () => {
  it('clamps to 1 and 50 and defaults for invalid values', () => {
    expect(clampStems(0)).toBe(1)
    expect(clampStems(-5)).toBe(1)
    expect(clampStems(51)).toBe(50)
    expect(clampStems(999)).toBe(50)
    expect(clampStems(32)).toBe(32)
    expect(clampStems('abc')).toBe(defaultDesign.stems)
    expect(clampStems(Number.NaN)).toBe(defaultDesign.stems)
  })
})

describe('hash round trip', () => {
  it('restores structured choices for a preset and for a free design', () => {
    const preset = designFromPreset('gift-merah-5', presetForProduct('gift-merah-5')!)
    expect(decodeDesignHash(encodeDesignHash(preset))).toEqual(preset)
    const custom = sanitizeDesign({
      start: 'awal',
      color1: 'biru',
      color2: 'ungu',
      stems: 32,
      glitter: true,
      paper: 'bening-tepi-putih',
      ribbonColor: 'emas',
      extras: ['mahkota-kecil', 'mutiara', 'lampu'],
    })
    expect(decodeDesignHash(encodeDesignHash(custom))).toEqual(custom)
  })

  it('never stores free text, name, date or address', () => {
    const hash = encodeDesignHash(defaultDesign)
    expect(hash).not.toContain('Permintaan')
    expect(hash).not.toContain('cust')
    expect(hash).not.toContain('Alamat')
    expect(hash).not.toContain('date')
    expect(hash).toMatch(/^#desain=/)
  })

  it('falls back safely on bad values', () => {
    const bad = decodeDesignHash('#desain=s=unknown&c1=notacolor&c2=notacolor&n=99999&g=yes&p=nope&r=nope&x=fake,boneka,fake')
    expect(bad.start).toBe('awal')
    expect(bad.color1).toBe(defaultDesign.color1)
    expect(bad.color2).toBeNull()
    expect(bad.stems).toBe(MAX_STEMS)
    expect(bad.glitter).toBe(false)
    expect(bad.paper).toBe(defaultDesign.paper)
    expect(bad.ribbonColor).toBe(defaultDesign.ribbonColor)
    expect(bad.extras).toEqual(['boneka'])
    expect(decodeDesignHash('#other=1')).toEqual(defaultDesign)
    expect(decodeDesignHash('#desain=%E0%A4%A')).toEqual(defaultDesign)
    expect(sanitizeDesign(null)).toEqual(defaultDesign)
    expect(sanitizeDesign({ color1: 'merah', color2: 'merah' }).color2).toBeNull()
  })
})

describe('designer order message', () => {
  const common = {
    name: 'Rina',
    date: '2027-01-27',
    method: 'pickup' as const,
  }

  it('uses her exact format for a preset design', () => {
    const design = designFromPreset('gift-merah-5', presetForProduct('gift-merah-5')!)
    expect(buildDesignerOrderMessage({ ...common, design, ribbonText: 'Happy Birthday' })).toBe([
      'Halo Maiivé Florist, saya mau pesan:',
      'Format order',
      'cust : Rina',
      'Alamat : ambil sendiri',
      'Pengambilan tgl : 27 Januari 2027',
      'Bucket : Desain sendiri, mulai dari gift buket (Satin merah, kertas hitam), harga katalog Rp140.000',
      'Warna : merah',
      'Jumlah tangkai : 10',
      'gliter/non glitter : glitter',
      'Kertas : hitam',
      'Pita : merah',
      'Teks pita : Happy Birthday',
    ].join('\n'))
  })

  it('uses her exact format for a design from scratch with special characters', () => {
    const design = sanitizeDesign({
      start: 'awal',
      color1: 'mauve',
      color2: 'dusty-pink',
      stems: 32,
      glitter: true,
      paper: 'bening-tepi-putih',
      ribbonColor: 'mauve',
      extras: ['babys-breath', 'mahkota-kecil'],
    })
    const message = buildDesignerOrderMessage({
      ...common,
      method: 'delivery',
      address: 'Jl. Mawar & Melati\nNo 12',
      design,
      ribbonText: 'A & B',
      specialRequest: 'Tulis & lipat\nrapi ya',
    })
    expect(message).toContain('Bucket : Desain sendiri dari awal')
    expect(message).toContain('Alamat : Jl. Mawar & Melati\nNo 12')
    expect(message).toContain('Warna : mauve, dusty pink')
    expect(message).toContain('Jumlah tangkai : 32')
    expect(message).toContain('gliter/non glitter : glitter')
    expect(message).toContain('Kertas : bening tepi putih')
    expect(message).toContain('Pita : mauve')
    expect(message).toContain('Teks pita : A & B')
    expect(message).toContain("aksesoris : Baby's breath, mahkota kecil")
    expect(message).toContain('Permintaan khusus : Tulis & lipat\nrapi ya')
    expect(message).not.toContain('Rp')
    expect(message).not.toContain('$')
  })

  it('never includes a dollar estimate in the WhatsApp message', () => {
    const design = designFromPreset('gift-merah-5', presetForProduct('gift-merah-5')!)
    expect(buildDesignerOrderMessage({ ...common, design })).not.toContain('$')
  })
})

describe('surprise and summary', () => {
  it('always produces a valid design', () => {
    for (const seed of [0, 0.1, 0.25, 0.5, 0.75, 0.99]) {
      const design = surpriseDesign(() => seed)
      expect(design.start).toBe('awal')
      expect(design.stems).toBeGreaterThanOrEqual(MIN_STEMS)
      expect(design.stems).toBeLessThanOrEqual(MAX_STEMS)
    }
  })

  it('summarizes in both languages', () => {
    const design = sanitizeDesign({ ...defaultDesign, stems: 12, extras: ['boneka'] })
    expect(designSummary(design, 'en')).toContain('Number of stems 12')
    expect(designSummary(design, 'id')).toContain('Jumlah tangkai 12')
  })
})

describe('lazy loading', () => {
  it('keeps three and the designer out of the main bundle', () => {
    const app = readFileSync('src/App.tsx', 'utf8')
    expect(app).toContain("import('./components/Designer')")
    expect(app).not.toContain("from 'three'")
    expect(app).not.toContain("from './designer/")
    const designer = readFileSync('src/components/Designer.tsx', 'utf8')
    expect(designer).toContain("import('../designer/scene')")
  })

  it('adds the language line only on the English page', () => {
    const input = { design: defaultDesign, name: 'Sam', date: '2027-01-27', method: 'pickup' as const }
    const indonesian = buildDesignerOrderMessage({ ...input, prefix: idText.messagePrefix })
    expect(buildDesignerOrderMessage({ ...input, prefix: en.messagePrefix })).toBe(`Bahasa: English\n${indonesian}`)
  })
})
