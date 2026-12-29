import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en } from '../i18n/en'
import { id } from '../i18n/id'
import { products } from '../data/products'
import { catalogSearch, filterProducts, FILTER_IDS, readCatalogState, sortProductsByPrice } from './catalogue'

describe('catalogue data', () => {
  it('has 32 visible products and no HIDDEN item', () => {
    expect(products).toHaveLength(32)
    expect(products.map((p) => p.id)).not.toContain('rokok-uang')
    const raw = JSON.parse(readFileSync(resolve('src/data/catalogue.json'), 'utf8')) as Array<{ cat: string[] }>
    expect(raw.every((item) => !item.cat.includes('HIDDEN'))).toBe(true)
  })

  it('has an existing photo for every product and no extra photos', () => {
    const files = readdirSync(resolve('public/buket'))
    for (const product of products) {
      expect(existsSync(resolve('public', product.photo.slice(1)))).toBe(true)
    }
    expect(files).toHaveLength(products.length)
    expect(files).not.toContain('rokok-uang.webp')
  })

  it('keeps visible text free of dash characters and semicolons', () => {
    const strings: string[] = []
    function collect(value: unknown) {
      if (typeof value === 'string') strings.push(value)
      else if (Array.isArray(value)) value.forEach(collect)
      else if (value && typeof value === 'object') Object.values(value).forEach(collect)
    }
    collect(en)
    collect(id)
    collect(products.map((p) => p.display))
    for (const text of strings) {
      expect(text).not.toMatch(/[-–—;]/)
    }
  })
})

describe('filter and sort', () => {
  it('returns all products for-semua and filters each category', () => {
    expect(filterProducts(products, 'semua')).toHaveLength(32)
    for (const id of FILTER_IDS) {
      if (id === 'semua') continue
      const result = filterProducts(products, id)
      expect(result.length).toBeGreaterThan(0)
      expect(result.every((p) => (p.cat as string[]).includes(id))).toBe(true)
    }
  })

  it('sorts by price low to high without mutating the input', () => {
    const sorted = sortProductsByPrice(products)
    const prices = sorted.map((p) => p.price)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
    expect(products[0].id).toBe('birthday-pink')
  })

  it('reads and writes filter and sort state in the URL query', () => {
    expect(readCatalogState('')).toEqual({ filter: 'semua', sort: 'catalog' })
    expect(readCatalogState('?cat=uang&sort=price')).toEqual({ filter: 'uang', sort: 'price' })
    expect(readCatalogState('?cat=HIDDEN')).toEqual({ filter: 'semua', sort: 'catalog' })
    expect(catalogSearch('semua', 'catalog')).toBe('')
    expect(catalogSearch('uang', 'price')).toBe('?cat=uang&sort=price')
  })
})
