import type { Product } from '../data/products'

export const WHATSAPP_NUMBER = '6281284294145'
export const CATALOGUE_URL = `https://wa.me/c/${WHATSAPP_NUMBER}`
export const INSTAGRAM_URL = 'https://www.instagram.com/maiive.florist'
export const TIKTOK_URL = 'https://www.tiktok.com/@maiive.florist'
export const CANVA_URL = 'https://maiiveflorist.my.canva.site'
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`
export const LOCATION = 'Puri Permai 1 Tigaraksa, Kabupaten Tangerang, Indonesia'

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

// Her custom gift format. Labels and order are exact, and always Indonesian.
export const CUSTOM_GREETING = 'Halo Maiivé Florist, saya mau pesan buket custom:'

export const CUSTOM_LABELS = {
  customer: 'Nama Customer',
  type: 'Jenis buket satin',
  color: 'Warna buket',
  stems: 'Jumlah tangkai bunga satin',
  accessories: 'Aksesoris',
  address: 'Alamat penerima',
  date: 'Pengambilan tanggal',
  method: 'Delivery/Diambil',
  time: 'Jam Pengambilan',
  recipient: 'Nomor Penerima Buket',
  ribbon: 'Teks pita',
  note: 'Catatan',
} as const

export type CustomOrderInput = {
  prefix?: string
  name: string
  type: string
  color?: string
  stems?: string
  accessories?: string
  address?: string
  date: string
  method: 'pickup' | 'delivery'
  time?: string
  recipient?: string
  ribbon?: string
  note?: string
}

const c = CUSTOM_LABELS

export function buildCustomMessage(input: CustomOrderInput): string {
  const lines = [
    ...(input.prefix ? [input.prefix] : []),
    CUSTOM_GREETING,
    `${c.customer} : ${clean(input.name)}`,
    `${c.type} : ${clean(input.type)}`,
  ]

  const optionals: Array<[string, string | undefined]> = [
    [c.color, input.color],
    [c.stems, input.stems],
    [c.accessories, input.accessories],
    [c.address, input.address],
  ]
  for (const [label, value] of optionals) {
    const text = clean(value)
    if (text) lines.push(`${label} : ${text}`)
  }

  lines.push(`${c.date} : ${formatOrderDate(input.date)}`)
  lines.push(`${c.method} : ${input.method === 'delivery' ? 'Delivery' : 'Diambil'}`)

  const trailing: Array<[string, string | undefined]> = [
    [c.time, input.time],
    [c.recipient, input.recipient],
    [c.ribbon, input.ribbon],
    [c.note, input.note],
  ]
  for (const [label, value] of trailing) {
    const text = clean(value)
    if (text) lines.push(`${label} : ${text}`)
  }

  return lines.join('\n')
}

export function quickCustomMessage(prefix = ''): string {
  return [prefix, CUSTOM_GREETING].filter(Boolean).join('\n')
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
