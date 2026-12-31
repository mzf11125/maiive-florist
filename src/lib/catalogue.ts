import type { Category, Product } from '../data/products'

export const FILTER_IDS = ['semua', 'wisuda', 'ulang-tahun', 'engagement', 'uang', 'boneka', 'hadiah', 'custom'] as const
export type FilterId = (typeof FILTER_IDS)[number]
export type SortId = 'catalog' | 'price'

export function isFilterId(value: string | null): value is FilterId {
  return value !== null && (FILTER_IDS as readonly string[]).includes(value)
}

export function filterProducts(items: Product[], filter: FilterId): Product[] {
  // Custom gift opens its own form over the full collection, never an empty grid.
  if (filter === 'semua' || filter === 'custom') return items
  return items.filter((item) => (item.cat as string[]).includes(filter))
}

export function sortProductsByPrice(items: Product[]): Product[] {
  return [...items].sort((a, b) => a.price - b.price)
}

export function readCatalogState(search: string): { filter: FilterId; sort: SortId } {
  const params = new URLSearchParams(search)
  const rawFilter = params.get('cat')
  return {
    filter: isFilterId(rawFilter) ? rawFilter : 'semua',
    sort: params.get('sort') === 'price' ? 'price' : 'catalog',
  }
}

export function catalogSearch(filter: FilterId, sort: SortId): string {
  const params = new URLSearchParams()
  if (filter !== 'semua') params.set('cat', filter)
  if (sort === 'price') params.set('sort', 'price')
  const query = params.toString()
  return query ? `?${query}` : ''
}

export const categoryList: Category[] = ['wisuda', 'ulang-tahun', 'engagement', 'uang', 'boneka', 'hadiah']
