import raw from './catalogue.json'
import { displayNames } from './display'

export type Category = 'wisuda' | 'ulang-tahun' | 'engagement' | 'uang' | 'boneka' | 'hadiah'

export type Product = {
  id: string
  catalogName: string
  display: string
  price: number
  note: string
  cat: Category[]
  photo: string
}

const categories: Category[] = ['wisuda', 'ulang-tahun', 'engagement', 'uang', 'boneka', 'hadiah']

export const products: Product[] = raw
  .filter((item) => !item.cat.includes('HIDDEN'))
  .map((item) => ({
    id: item.id,
    catalogName: item.name,
    display: displayNames[item.id] ?? item.name,
    price: item.price,
    note: item.note,
    cat: item.cat.filter((c): c is Category => (categories as string[]).includes(c)),
    photo: `/buket/${item.id}.webp`,
  }))

export const heroProduct = products.find((p) => p.id === 'gift-merah-5') ?? products[0]
