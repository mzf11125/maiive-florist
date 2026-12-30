import type { Product } from '../data/products'

export const WHATSAPP_NUMBER = '6281284294145'
export const CATALOGUE_URL = `https://wa.me/c/${WHATSAPP_NUMBER}`
export const INSTAGRAM_URL = 'https://www.instagram.com/maiive.florist'
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`

// Her message format. It stays Indonesian on every page language.
export const ORDER_LABELS = {
  greeting: 'Halo Maiivé Florist, saya mau pesan:',
  header: 'Format order',
  customer: 'cust',
  address: 'Alamat',
  pickup: 'ambil sendiri',
  date: 'Pengambilan tgl',
  bucket: 'Bucket',
  color: 'Warna',
  stems: 'Jumlah tangkai',
  glitter: 'gliter/non glitter',
  accessories: 'aksesoris',
  ribbon: 'Teks pita',
  note: 'Catatan',
}

const o = ORDER_LABELS

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

export type OrderInput = {
  /** First line that tells her which language to answer in. Empty on the Indonesian page. */
  prefix?: string
  name: string
  date: string
  method: 'pickup' | 'delivery'
  address?: string
  product?: Product | null
  color?: string
  stems?: string
  glitter?: string
  accessories?: string
  ribbon?: string
  note?: string
}

export function formatPrice(price: number, separator = '.'): string {
  return `Rp${String(price).replace(/\B(?=(\d{3})+(?!\d))/g, separator)}`
}

function jakartaParts(date: Date, timeZone = 'Asia/Jakarta'): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { y: get('year'), m: get('month'), d: get('day') }
}

function isoFromParts(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

// Tomorrow on the civil calendar in Asia/Jakarta (UTC+7, no daylight saving).
export function minOrderDate(now: Date = new Date(), timeZone = 'Asia/Jakarta'): string {
  const { y, m, d } = jakartaParts(now, timeZone)
  const next = new Date(Date.UTC(y, m - 1, d + 1))
  return isoFromParts(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate())
}

export function formatOrderDate(iso: string, months: readonly string[] = MONTHS): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return iso
  return `${d} ${months[m - 1]} ${y}`
}

function clean(value: string | undefined): string {
  return (value ?? '').trim()
}

export function buildOrderMessage(input: OrderInput): string {
  const lines = [
    ...(input.prefix ? [input.prefix] : []),
    o.greeting,
    o.header,
    `${o.customer} : ${clean(input.name)}`,
    `${o.address} : ${input.method === 'pickup' ? o.pickup : clean(input.address)}`,
    `${o.date} : ${formatOrderDate(input.date)}`,
  ]

  if (input.product) {
    lines.push(`${o.bucket} : ${input.product.catalogName} (${input.product.display}), ${formatPrice(input.product.price)}`)
  }

  const optionals: Array<[string, string | undefined]> = [
    [o.color, input.color],
    [o.stems, input.stems],
    [o.glitter, input.glitter],
    [o.accessories, input.accessories],
    [o.ribbon, input.ribbon],
    [o.note, input.note],
  ]

  for (const [label, value] of optionals) {
    const text = clean(value)
    if (text) lines.push(`${label} : ${text}`)
  }

  return lines.join('\n')
}

export function consultationMessage(prefix = ''): string {
  return [prefix, 'Halo Maiivé Florist, saya mau konsultasi buket dulu.'].filter(Boolean).join('\n')
}

export function quickOrderMessage(product?: Product | null, prefix = ''): string {
  const lines: string[] = [...(prefix ? [prefix] : []), o.greeting, o.header]
  if (product) {
    lines.push(`${o.bucket} : ${product.catalogName} (${product.display}), ${formatPrice(product.price)}`)
  }
  return lines.join('\n')
}

export function whatsappUrl(message: string): string {
  return `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`
}
