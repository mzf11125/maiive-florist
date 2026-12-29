import { describe, expect, it } from 'vitest'
import { products } from '../data/products'
import { buildOrderMessage, formatOrderDate, formatPrice, minOrderDate, quickOrderMessage, whatsappUrl } from './order'

const sample = products.find((p) => p.id === 'graduation-pink')!

describe('formatPrice', () => {
  it('formats rupiah with Indonesian thousands separators', () => {
    expect(formatPrice(280000)).toBe('Rp280.000')
    expect(formatPrice(1500000)).toBe('Rp1.500.000')
    expect(formatPrice(0)).toBe('Rp0')
  })
})

describe('minOrderDate', () => {
  it('returns tomorrow in Asia/Jakarta before Jakarta midnight', () => {
    expect(minOrderDate(new Date('2026-12-29T16:59:59Z'))).toBe('2026-12-30')
  })

  it('returns the day after tomorrow once Jakarta rolled over', () => {
    expect(minOrderDate(new Date('2026-12-29T17:00:00Z'))).toBe('2026-12-31')
  })

  it('handles month and year boundaries', () => {
    expect(minOrderDate(new Date('2026-12-31T10:00:00Z'))).toBe('2027-01-01')
    expect(minOrderDate(new Date('2026-12-31T17:00:00Z'))).toBe('2027-01-02')
  })

  it('formats the order date in Indonesian', () => {
    expect(formatOrderDate('2027-01-27')).toBe('27 Januari 2027')
  })
})

describe('buildOrderMessage', () => {
  it('includes all fields in her exact format', () => {
    const message = buildOrderMessage({
      name: 'Rina',
      date: '2027-01-27',
      method: 'delivery',
      address: 'Jl. Mawar no 12',
      product: sample,
      color: 'pink muda',
      stems: '12',
      glitter: 'Glitter',
      accessories: 'boneka kecil',
      ribbon: 'Happy Birthday',
      note: 'Tolong dikemas rapi',
    })
    expect(message).toBe([
      'Halo Maiivé Florist, saya mau pesan:',
      'Format order',
      'cust : Rina',
      'Alamat : Jl. Mawar no 12',
      'Pengambilan tgl : 27 Januari 2027',
      'Bucket : graduation gift (Satin pink, pita wisuda), Rp280.000',
      'Warna : pink muda',
      'Jumlah tangkai : 12',
      'gliter/non glitter : Glitter',
      'aksesoris : boneka kecil',
      'Teks pita : Happy Birthday',
      'Catatan : Tolong dikemas rapi',
    ].join('\n'))
  })

  it('keeps only required lines with pickup and an empty product', () => {
    const message = buildOrderMessage({
      name: 'Dina',
      date: '2027-02-03',
      method: 'pickup',
    })
    expect(message).toBe([
      'Halo Maiivé Florist, saya mau pesan:',
      'Format order',
      'cust : Dina',
      'Alamat : ambil sendiri',
      'Pengambilan tgl : 3 Februari 2027',
    ].join('\n'))
  })

  it('preserves special characters and new lines and encodes them for WhatsApp', () => {
    const message = buildOrderMessage({
      name: 'A & B',
      date: '2027-03-04',
      method: 'delivery',
      address: 'Baris satu\nBaris dua & tiga',
      product: sample,
      note: 'Warna & pita\nsesuai foto',
    })
    expect(message).toContain('cust : A & B')
    expect(message).toContain('Alamat : Baris satu\nBaris dua & tiga')
    expect(message).toContain('Catatan : Warna & pita\nsesuai foto')
    const url = whatsappUrl(message)
    expect(url.startsWith('https://wa.me/6281284294145?text=')).toBe(true)
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(message)
  })

  it('omits Teks pita when no ribbon text was typed', () => {
    const message = buildOrderMessage({
      name: 'Rina',
      date: '2027-01-27',
      method: 'pickup',
      product: sample,
      color: 'pink muda',
      ribbon: '',
    })
    expect(message).toBe([
      'Halo Maiivé Florist, saya mau pesan:',
      'Format order',
      'cust : Rina',
      'Alamat : ambil sendiri',
      'Pengambilan tgl : 27 Januari 2027',
      'Bucket : graduation gift (Satin pink, pita wisuda), Rp280.000',
      'Warna : pink muda',
    ].join('\n'))
    expect(message).not.toContain('Teks pita')
    expect(message).not.toContain('Untuk kamu')
  })

  it('builds a quick product only message', () => {
    expect(quickOrderMessage(sample)).toBe([
      'Halo Maiivé Florist, saya mau pesan:',
      'Format order',
      'Bucket : graduation gift (Satin pink, pita wisuda), Rp280.000',
    ].join('\n'))
  })
})
