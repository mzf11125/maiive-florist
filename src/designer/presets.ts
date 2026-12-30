import { products } from '../data/products'
import type { Preset } from './design'

const files = import.meta.glob('./presets/*.json', { eager: true, import: 'default' }) as Record<string, Preset>

const byId: Record<string, Preset> = {}
for (const [path, data] of Object.entries(files)) {
  const id = path.split('/').pop()?.replace(/\.json$/, '')
  if (id) byId[id] = data
}

export const presets: Record<string, Preset> = byId

export function presetForProduct(id: string): Preset | undefined {
  return byId[id]
}

export function allPresetIds(): string[] {
  return products.map((p) => p.id).filter((id) => Boolean(byId[id]))
}
