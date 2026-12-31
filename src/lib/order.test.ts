import { describe, expect, it } from 'vitest'
import { products } from '../data/products'
import { buildCustomMessage, buildOrderMessage, formatOrderDate, formatPrice, minOrderDate, quickCustomMessage, quickOrderMessage, whatsappUrl } from './order'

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

describe('buildCustomMessage', () => {
  it('includes every custom field in her exact labels and order', () => {
    const message = buildCustomMessage({
      name: 'Rina',
      type: 'Bunga satin',
      color: 'merah muda',
      stems: '12',
      accessories: 'Kupu-kupu, Pearl',
      address: 'Jl. Mawar no 12',
      date: '2027-01-27',
      method: 'delivery',
      time: '14:30',
      recipient: '081234567890',
      ribbon: 'Happy Birthday',
      note: 'Tolong dikemas rapi',
    })
    expect(message).toBe([
      'Halo Maiivé Florist, saya mau pesan buket custom:',
      'Nama Customer : Rina',
      'Jenis buket satin : Bunga satin',
      'Warna buket : merah muda',
      'Jumlah tangkai bunga satin : 12',
      'Aksesoris : Kupu-kupu, Pearl',
      'Alamat penerima : Jl. Mawar no 12',
      'Pengambilan tanggal : 27 Januari 2027',
      'Delivery/Diambil : Delivery',
      'Jam Pengambilan : 14:30',
      'Nomor Penerima Buket : 081234567890',
      'Teks pita : Happy Birthday',
      'Catatan : Tolong dikemas rapi',
    ].join('\n'))
  })

  it('keeps only the required lines for pickup and leaves empty optional lines out', () => {
    const message = buildCustomMessage({
      name: 'Dina',
      type: 'Parsel',
      date: '2027-02-03',
      method: 'pickup',
    })
    expect(message).toBe([
      'Halo Maiivé Florist, saya mau pesan buket custom:',
      'Nama Customer : Dina',
      'Jenis buket satin : Parsel',
      'Pengambilan tanggal : 3 Februari 2027',
      'Delivery/Diambil : Diambil',
    ].join('\n'))
  })

  it('requires address and recipient number only for delivery', () => {
    const delivery = buildCustomMessage({
      name: 'Sari',
      type: 'Lainnya',
      date: '2027-02-05',
      method: 'delivery',
      address: 'Puri Permai 1',
      recipient: '0812 3456 7890',
    })
    expect(delivery).toContain('Alamat penerima : Puri Permai 1')
    expect(delivery).toContain('Nomor Penerima Buket : 0812 3456 7890')
    const pickup = buildCustomMessage({
      name: 'Sari',
      type: 'Boneka',
      date: '2027-02-05',
      method: 'pickup',
    })
    expect(pickup).not.toContain('Alamat penerima')
    expect(pickup).not.toContain('Nomor Penerima Buket')
  })

  it('preserves special characters and new lines and encodes them for WhatsApp', () => {
    const message = buildCustomMessage({
      name: 'A & B',
      type: 'Uang',
      date: '2027-03-04',
      method: 'delivery',
      address: 'Baris satu\nBaris dua & tiga',
      recipient: '+62 812-3456-7890',
      ribbon: 'Untuk & kamu',
      note: 'Warna & pita\nsesuai foto',
      prefix: 'Bahasa: English',
    })
    expect(message.split('\n')[0]).toBe('Bahasa: English')
    expect(message).toContain('Nama Customer : A & B')
    expect(message).toContain('Alamat penerima : Baris satu\nBaris dua & tiga')
    expect(message).toContain('Catatan : Warna & pita\nsesuai foto')
    const url = whatsappUrl(message)
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(message)
  })

  it('builds a quick custom message', () => {
    expect(quickCustomMessage()).toBe('Halo Maiivé Florist, saya mau pesan buket custom:')
    expect(quickCustomMessage('Bahasa: English')).toBe('Bahasa: English\nHalo Maiivé Florist, saya mau pesan buket custom:')
  })
})
