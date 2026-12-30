import { products, type Product } from '../data/products'
import { formatOrderDate, formatPrice, ORDER_LABELS } from '../lib/order'
import { designerContent, designerCopy, type Language } from '../i18n/designer'
import { presetForProduct } from './presets'

const labels = designerCopy().options
const messageLabels = designerContent.id.messageLabels

export type RoseColorId = 'merah' | 'maroon' | 'pink' | 'soft-pink' | 'dusty-pink' | 'mauve' | 'ungu' | 'biru' | 'biru-tua' | 'putih' | 'hijau-muda' | 'hitam'
export type PaperId = 'hitam-tepi-emas' | 'hitam' | 'pink-tepi-putih' | 'bening-tepi-putih' | 'putih' | 'biru-muda'
export type RibbonColorId = 'merah' | 'pink' | 'soft-pink' | 'mauve' | 'putih' | 'hitam' | 'biru-tua' | 'emas'
export type ExtraId = 'babys-breath' | 'kupu-kupu' | 'uang-asli' | 'boneka' | 'mahkota-kecil' | 'mutiara' | 'lampu'

export const ROSE_COLORS: Array<{ id: RoseColorId; label: string; hex: string; sheen: string }> = ([
  { id: 'merah', hex: '#9B1B30', sheen: '#E27A86' },
  { id: 'maroon', hex: '#6E1426', sheen: '#B85C68' },
  { id: 'pink', hex: '#D98AA4', sheen: '#F9D4E0' },
  { id: 'soft-pink', hex: '#EFC2CD', sheen: '#FFF0F4' },
  { id: 'dusty-pink', hex: '#C48A9A', sheen: '#F0CDD7' },
  { id: 'mauve', hex: '#A67C95', sheen: '#DFC5D6' },
  { id: 'ungu', hex: '#7B4FA3', sheen: '#C9A9EA' },
  { id: 'biru', hex: '#2E66B8', sheen: '#8CBDF5' },
  { id: 'biru-tua', hex: '#173B75', sheen: '#6D97D4' },
  { id: 'putih', hex: '#F5F1EA', sheen: '#FFFFFF' },
  { id: 'hijau-muda', hex: '#C6DFB5', sheen: '#F1F9E8' },
  { id: 'hitam', hex: '#241F22', sheen: '#7C7278' },
] as const).map((c) => ({ ...c, label: labels.roseColors[c.id] }))

export const PAPERS: Array<{ id: PaperId; label: string; fill: string; edge: string; clear: boolean; opacity: number }> = ([
  { id: 'hitam-tepi-emas', fill: '#1C1718', edge: '#C39A54', clear: false, opacity: 0.94 },
  { id: 'hitam', fill: '#1C1718', edge: '#5A4E50', clear: false, opacity: 0.94 },
  { id: 'pink-tepi-putih', fill: '#E9C6C2', edge: '#FFFFFF', clear: false, opacity: 0.88 },
  { id: 'bening-tepi-putih', fill: '#EDEAE6', edge: '#FFFFFF', clear: true, opacity: 0.34 },
  { id: 'putih', fill: '#FFFFFF', edge: '#C9CDD2', clear: false, opacity: 0.9 },
  { id: 'biru-muda', fill: '#C9DCE8', edge: '#FFFFFF', clear: false, opacity: 0.86 },
] as const).map((p) => ({ ...p, label: labels.papers[p.id] }))

export const RIBBON_COLORS: Array<{ id: RibbonColorId; label: string; hex: string }> = ([
  { id: 'merah', hex: '#9B1B30' },
  { id: 'pink', hex: '#D98AA4' },
  { id: 'soft-pink', hex: '#EFC2CD' },
  { id: 'mauve', hex: '#A67C95' },
  { id: 'putih', hex: '#F5F1EA' },
  { id: 'hitam', hex: '#1C1718' },
  { id: 'biru-tua', hex: '#173B75' },
  { id: 'emas', hex: '#C39A54' },
] as const).map((r) => ({ ...r, label: labels.ribbonColors[r.id] }))

export const EXTRAS: Array<{ id: ExtraId; label: string }> = ([
  { id: 'babys-breath' },
  { id: 'kupu-kupu' },
  { id: 'uang-asli' },
  { id: 'boneka' },
  { id: 'mahkota-kecil' },
  { id: 'mutiara' },
  { id: 'lampu' },
] as const).map((e) => ({ ...e, label: labels.extras[e.id] }))

export const STEM_CHOICES = [5, 7, 10, 12, 15, 20, 32] as const
export const MIN_STEMS = 1
export const MAX_STEMS = 50

export type Design = {
  start: string
  color1: RoseColorId
  color2: RoseColorId | null
  stems: number
  glitter: boolean
  paper: PaperId
  ribbonColor: RibbonColorId
  extras: ExtraId[]
}

export type Preset = {
  colors: RoseColorId[]
  stems?: number
  paper: PaperId
  extras: ExtraId[]
  glitter?: boolean
  ribbonColor?: RibbonColorId
}

export const defaultDesign: Design = {
  start: 'awal',
  color1: 'merah',
  color2: null,
  stems: 10,
  glitter: false,
  paper: 'hitam-tepi-emas',
  ribbonColor: 'merah',
  extras: [],
}

const roseIds = new Set<string>(ROSE_COLORS.map((c) => c.id))
const paperIds = new Set<string>(PAPERS.map((p) => p.id))
const ribbonIds = new Set<string>(RIBBON_COLORS.map((r) => r.id))
const extraIds = new Set<string>(EXTRAS.map((e) => e.id))
const startIds = new Set<string>(['awal', ...products.map((p) => p.id)])

export function roseColor(id: RoseColorId): (typeof ROSE_COLORS)[number] {
  return ROSE_COLORS.find((c) => c.id === id) ?? ROSE_COLORS[0]
}

export function paperStyle(id: PaperId): (typeof PAPERS)[number] {
  return PAPERS.find((p) => p.id === id) ?? PAPERS[0]
}

export function ribbonColorStyle(id: RibbonColorId): (typeof RIBBON_COLORS)[number] {
  return RIBBON_COLORS.find((r) => r.id === id) ?? RIBBON_COLORS[0]
}

export function extraLabel(id: ExtraId): string {
  return EXTRAS.find((e) => e.id === id)?.label ?? id
}

export function clampStems(value: unknown): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return defaultDesign.stems
  return Math.min(MAX_STEMS, Math.max(MIN_STEMS, n))
}

export function sanitizeDesign(raw: Partial<Record<keyof Design, unknown>> | null | undefined): Design {
  if (!raw || typeof raw !== 'object') return { ...defaultDesign }
  const start = typeof raw.start === 'string' && startIds.has(raw.start) ? raw.start : 'awal'
  const color1 = typeof raw.color1 === 'string' && roseIds.has(raw.color1) ? (raw.color1 as RoseColorId) : defaultDesign.color1
  const color2 = typeof raw.color2 === 'string' && roseIds.has(raw.color2) && raw.color2 !== color1
    ? (raw.color2 as RoseColorId)
    : null
  const stems = clampStems(raw.stems)
  const glitter = raw.glitter === true
  const paper = typeof raw.paper === 'string' && paperIds.has(raw.paper) ? (raw.paper as PaperId) : defaultDesign.paper
  const ribbonColor = typeof raw.ribbonColor === 'string' && ribbonIds.has(raw.ribbonColor)
    ? (raw.ribbonColor as RibbonColorId)
    : defaultDesign.ribbonColor
  const extras = Array.isArray(raw.extras)
    ? Array.from(new Set(raw.extras.filter((x): x is ExtraId => typeof x === 'string' && extraIds.has(x))))
    : []
  return { start, color1, color2, stems, glitter, paper, ribbonColor, extras }
}

export function designFromPreset(start: string, preset: Preset): Design {
  return sanitizeDesign({
    ...defaultDesign,
    start,
    color1: preset.colors[0] ?? defaultDesign.color1,
    color2: preset.colors[1] ?? null,
    stems: preset.stems ?? 10,
    glitter: preset.glitter ?? false,
    paper: preset.paper,
    ribbonColor: preset.ribbonColor ?? defaultDesign.ribbonColor,
    extras: preset.extras,
  })
}

// The hash stores only structured choices. No name, date, address, ribbon text or special request.
export function encodeDesignHash(design: Design): string {
  const safe = sanitizeDesign(design)
  const params = new URLSearchParams()
  params.set('s', safe.start)
  params.set('c1', safe.color1)
  if (safe.color2) params.set('c2', safe.color2)
  params.set('n', String(safe.stems))
  params.set('g', safe.glitter ? '1' : '0')
  params.set('p', safe.paper)
  params.set('r', safe.ribbonColor)
  if (safe.extras.length) params.set('x', safe.extras.join(','))
  return `#desain=${params.toString()}`
}

export function decodeDesignHash(hash: string): Design {
  const marker = '#desain='
  const index = hash.indexOf(marker)
  if (index < 0) return { ...defaultDesign }
  const query = hash.slice(index + marker.length).split('#')[0]
  const params = new URLSearchParams(query)
  const extras = (params.get('x') ?? '').split(',').filter(Boolean)
  const glitter = params.get('g')
  return sanitizeDesign({
    start: params.get('s') ?? undefined,
    color1: params.get('c1') ?? undefined,
    color2: params.get('c2') ?? undefined,
    stems: params.get('n') ?? undefined,
    glitter: glitter === '1' || glitter === 'true',
    paper: params.get('p') ?? undefined,
    ribbonColor: params.get('r') ?? undefined,
    extras: extras as ExtraId[],
  })
}

// A hash with only `s=<product id>` means the visitor just opened a catalogue preset.
export function designFromHash(hash: string): Design {
  const marker = '#desain='
  const index = hash.indexOf(marker)
  if (index < 0) return { ...defaultDesign }
  const params = new URLSearchParams(hash.slice(index + marker.length).split('#')[0])
  const start = params.get('s')
  if (start && params.size === 1) {
    const preset = presetForProduct(start)
    if (preset) return designFromPreset(start, preset)
  }
  return decodeDesignHash(hash)
}

export function productForStart(start: string): Product | null {
  if (start === 'awal') return null
  return products.find((p) => p.id === start) ?? null
}

export function designSummary(design: Design, lang: 'en' | 'id' = 'en'): string {
  const safe = sanitizeDesign(design)
  const copy = designerCopy(lang)
  const options = lang === 'id' ? designerContent.id.options : designerContent.en.options
  const colors = [options.roseColors[safe.color1]]
  if (safe.color2) colors.push(options.roseColors[safe.color2])
  const parts = [
    `${copy.colorsLabel} ${colors.join(', ')}`,
    `${copy.stemsLabel} ${safe.stems}`,
    safe.glitter ? copy.glitterYes : copy.glitterNo,
    `${copy.paperLabel} ${options.papers[safe.paper]}`,
    `${copy.ribbonLabel} ${options.ribbonColors[safe.ribbonColor]}`,
  ]
  if (safe.extras.length) parts.push(`${copy.extrasLabel} ${safe.extras.map((x) => options.extras[x]).join(', ')}`)
  return parts.join('. ')
}

export type DesignerOrderInput = {
  prefix?: string
  design: Design
  name: string
  date: string
  method: 'pickup' | 'delivery'
  address?: string
  ribbonText?: string
  specialRequest?: string
}

export function buildDesignerOrderMessage(input: DesignerOrderInput): string {
  const d = designerContent.id
  const design = sanitizeDesign(input.design)
  const product = productForStart(design.start)
  const bucket = product
    ? `${d.bucketCustom} ${d.bucketFrom} ${product.catalogName} (${product.display}), ${d.catalogPrice} ${formatPrice(product.price)}`
    : d.bucketFromScratch

  const lines = [
    ...(input.prefix ? [input.prefix] : []),
    ORDER_LABELS.greeting,
    ORDER_LABELS.header,
    `${ORDER_LABELS.customer} : ${input.name.trim()}`,
    `${ORDER_LABELS.address} : ${input.method === 'pickup' ? ORDER_LABELS.pickup : (input.address ?? '').trim()}`,
    `${ORDER_LABELS.date} : ${formatOrderDate(input.date)}`,
    `${ORDER_LABELS.bucket} : ${bucket}`,
    `${ORDER_LABELS.color} : ${[messageLabels.roseColors[design.color1], design.color2 ? messageLabels.roseColors[design.color2] : ''].filter(Boolean).join(', ')}`,
    `${ORDER_LABELS.stems} : ${design.stems}`,
    `${ORDER_LABELS.glitter} : ${design.glitter ? 'glitter' : 'non glitter'}`,
    `${d.paperMessage} : ${messageLabels.papers[design.paper]}`,
    `${d.ribbonMessage} : ${messageLabels.ribbonColors[design.ribbonColor]}`,
  ]

  const ribbon = (input.ribbonText ?? '').trim()
  if (ribbon) lines.push(`${ORDER_LABELS.ribbon} : ${ribbon}`)

  const extras = design.extras.map((x) => messageLabels.extras[x]).join(', ')
  if (extras) lines.push(`${ORDER_LABELS.accessories} : ${extras}`)

  const special = (input.specialRequest ?? '').trim()
  if (special) lines.push(`${d.specialRequestMessage} : ${special}`)

  return lines.join('\n')
}

// A curated set of combinations from her catalogue that always look balanced.
const GOOD_COMBOS: Array<Partial<Design>> = [
  { color1: 'merah', color2: null, paper: 'hitam-tepi-emas', ribbonColor: 'merah', extras: ['babys-breath'] },
  { color1: 'dusty-pink', color2: 'soft-pink', paper: 'pink-tepi-putih', ribbonColor: 'soft-pink', extras: ['babys-breath', 'kupu-kupu'] },
  { color1: 'mauve', color2: null, paper: 'putih', ribbonColor: 'pink', extras: ['babys-breath'] },
  { color1: 'biru', color2: 'biru-tua', paper: 'hitam-tepi-emas', ribbonColor: 'biru-tua', extras: ['kupu-kupu'] },
  { color1: 'soft-pink', color2: 'putih', paper: 'bening-tepi-putih', ribbonColor: 'soft-pink', extras: ['babys-breath'] },
  { color1: 'maroon', color2: 'merah', paper: 'hitam-tepi-emas', ribbonColor: 'merah', extras: ['babys-breath'] },
  { color1: 'ungu', color2: 'mauve', paper: 'hitam', ribbonColor: 'mauve', extras: ['babys-breath', 'kupu-kupu'] },
  { color1: 'hijau-muda', color2: 'putih', paper: 'bening-tepi-putih', ribbonColor: 'putih', extras: ['babys-breath'] },
]

export function surpriseDesign(random: () => number = Math.random): Design {
  const combo = GOOD_COMBOS[Math.floor(random() * GOOD_COMBOS.length)] ?? GOOD_COMBOS[0]
  const stems = STEM_CHOICES[Math.floor(random() * STEM_CHOICES.length)]
  return sanitizeDesign({
    ...defaultDesign,
    ...combo,
    start: 'awal',
    stems,
    glitter: random() < 0.35,
  })
}
