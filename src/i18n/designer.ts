// Designer text. It is loaded only together with the designer.
export type Language = 'en' | 'id'

export type DesignerCopy = {
  open: string
  editProduct: string
  title: string
  intro: string
  addSecond: string
  loading: string
  startLabel: string
  fromScratch: string
  colorsLabel: string
  color1Label: string
  color2Label: string
  color2None: string
  stemsLabel: string
  stemsFreeLabel: string
  glitterLabel: string
  glitterYes: string
  glitterNo: string
  paperLabel: string
  paperMessage: string
  ribbonLabel: string
  ribbonMessage: string
  ribbonColorLabel: string
  ribbonTextLabel: string
  extrasLabel: string
  specialLabel: string
  specialPlaceholder: string
  surprise: string
  reset: string
  order: string
  priceConfirm: string
  illustrationNote: string
  detailOnWhatsApp: string
  bucketCustom: string
  bucketFrom: string
  bucketFromScratch: string
  catalogPrice: string
  specialRequestMessage: string
  canvasAria: string
  summaryAria: string
  webglFallback: string
  dialogTitle: string
  close: string
  options: {
    roseColors: Record<string, string>
    papers: Record<string, string>
    ribbonColors: Record<string, string>
    extras: Record<string, string>
  }
  // WhatsApp always uses her own Indonesian format.
  messageLabels: {
    roseColors: Record<string, string>
    papers: Record<string, string>
    ribbonColors: Record<string, string>
    extras: Record<string, string>
  }
}

const messageLabels: DesignerCopy['messageLabels'] = {
  roseColors: {
    merah: 'merah',
    maroon: 'maroon',
    pink: 'pink',
    'soft-pink': 'soft pink',
    'dusty-pink': 'dusty pink',
    mauve: 'mauve',
    ungu: 'ungu',
    biru: 'biru',
    'biru-tua': 'biru tua',
    putih: 'putih',
    'hijau-muda': 'hijau muda',
    hitam: 'hitam',
  },
  papers: {
    'hitam-tepi-emas': 'hitam tepi emas',
    hitam: 'hitam',
    'pink-tepi-putih': 'pink tepi putih',
    'bening-tepi-putih': 'bening tepi putih',
    putih: 'putih',
    'biru-muda': 'biru muda',
  },
  ribbonColors: {
    merah: 'merah',
    pink: 'pink',
    'soft-pink': 'soft pink',
    mauve: 'mauve',
    putih: 'putih',
    hitam: 'hitam',
    'biru-tua': 'biru tua',
    emas: 'emas',
  },
  extras: {
    'babys-breath': "Baby's breath",
    'kupu-kupu': 'Kupu-kupu',
    'uang-asli': 'uang asli',
    boneka: 'boneka',
    'mahkota-kecil': 'mahkota kecil',
    mutiara: 'mutiara',
    lampu: 'lampu',
  },
}

export const designerContent: Record<Language, DesignerCopy> = {
  en: {
    open: 'Design your own bouquet',
    editProduct: 'Customize this design',
    title: 'Design your own bouquet',
    intro: 'Turn the bouquet, change the colours and wrapping, then continue on WhatsApp.',
    addSecond: 'Add a second colour',
    loading: 'Preparing your bouquet',
    startLabel: 'Start from',
    fromScratch: 'From scratch',
    colorsLabel: 'Rose colours',
    color1Label: 'First rose colour',
    color2Label: 'Second rose colour',
    color2None: 'No second colour',
    stemsLabel: 'Number of stems',
    stemsFreeLabel: 'Other amount, 1 to 50',
    glitterLabel: 'Glitter',
    glitterYes: 'Glitter',
    glitterNo: 'Non glitter',
    paperLabel: 'Wrapping paper',
    paperMessage: 'Kertas',
    ribbonLabel: 'Ribbon',
    ribbonMessage: 'Pita',
    ribbonColorLabel: 'Ribbon colour',
    ribbonTextLabel: 'Text on the ribbon',
    extrasLabel: 'Additions',
    specialLabel: 'Special request',
    specialPlaceholder: 'Tell us any detail you have in mind',
    surprise: 'Surprise me',
    reset: 'Start over',
    order: 'Continue with this design',
    priceConfirm: 'The price of your design is confirmed on WhatsApp',
    illustrationNote: 'This 3D image is an illustration, the real bouquet may differ slightly',
    detailOnWhatsApp: 'Details discussed on WhatsApp',
    bucketCustom: 'Custom design,',
    bucketFrom: 'starting from',
    bucketFromScratch: 'Custom design from scratch',
    catalogPrice: 'catalogue price',
    specialRequestMessage: 'Permintaan khusus',
    canvasAria: '3D bouquet. Use the arrow keys to turn it.',
    summaryAria: 'Summary of your bouquet design',
    webglFallback: 'This device cannot show 3D, so you see a photo. Your choices are still sent with your order.',
    dialogTitle: 'Order your design',
    close: 'Close',
    options: {
      roseColors: {
        merah: 'Red',
        maroon: 'Maroon',
        pink: 'Pink',
        'soft-pink': 'Soft pink',
        'dusty-pink': 'Dusty pink',
        mauve: 'Mauve',
        ungu: 'Purple',
        biru: 'Blue',
        'biru-tua': 'Dark blue',
        putih: 'White',
        'hijau-muda': 'Light green',
        hitam: 'Black',
      },
      papers: {
        'hitam-tepi-emas': 'Black with gold edge',
        hitam: 'Black',
        'pink-tepi-putih': 'Pink with white edge',
        'bening-tepi-putih': 'Clear with white edge',
        putih: 'White',
        'biru-muda': 'Light blue',
      },
      ribbonColors: {
        merah: 'Red',
        pink: 'Pink',
        'soft-pink': 'Soft pink',
        mauve: 'Mauve',
        putih: 'White',
        hitam: 'Black',
        'biru-tua': 'Dark blue',
        emas: 'Gold',
      },
      extras: {
        'babys-breath': "Baby's breath",
        'kupu-kupu': 'Butterflies',
        'uang-asli': 'Real money',
        boneka: 'Teddy bear',
        'mahkota-kecil': 'Small crown',
        mutiara: 'Pearls',
        lampu: 'Soft lights',
      },
    },
    messageLabels,
  },
  id: {
    open: 'Rancang buketmu',
    editProduct: 'Ubah desain ini',
    title: 'Rancang buketmu',
    intro: 'Putar buketnya, ganti warna dan kertas, lalu lanjut pesan lewat WhatsApp.',
    addSecond: 'Tambah warna kedua',
    loading: 'Menyiapkan rancangan bunga',
    startLabel: 'Mulai dari',
    fromScratch: 'Dari awal',
    colorsLabel: 'Warna mawar',
    color1Label: 'Warna mawar pertama',
    color2Label: 'Warna mawar kedua',
    color2None: 'Tanpa warna kedua',
    stemsLabel: 'Jumlah tangkai',
    stemsFreeLabel: 'Jumlah lain, 1 sampai 50',
    glitterLabel: 'Glitter',
    glitterYes: 'Glitter',
    glitterNo: 'Non glitter',
    paperLabel: 'Kertas',
    paperMessage: 'Kertas',
    ribbonLabel: 'Pita',
    ribbonMessage: 'Pita',
    ribbonColorLabel: 'Warna pita',
    ribbonTextLabel: 'Tulisan di pita',
    extrasLabel: 'Tambahan',
    specialLabel: 'Permintaan khusus',
    specialPlaceholder: 'Ceritakan detail yang kamu mau',
    surprise: 'Kejutkan aku',
    reset: 'Ulang',
    order: 'Lanjut pesan ini',
    priceConfirm: 'Harga desainmu dikonfirmasi di WhatsApp',
    illustrationNote: 'Gambar 3D ini ilustrasi, hasil asli bisa sedikit berbeda',
    detailOnWhatsApp: 'Detail dibahas di WhatsApp',
    bucketCustom: 'Desain sendiri,',
    bucketFrom: 'mulai dari',
    bucketFromScratch: 'Desain sendiri dari awal',
    catalogPrice: 'harga katalog',
    specialRequestMessage: 'Permintaan khusus',
    canvasAria: 'Buket tiga dimensi. Gunakan tombol panah untuk memutarnya.',
    summaryAria: 'Ringkasan rancangan buket',
    webglFallback: 'Perangkat ini tidak bisa menampilkan 3D, jadi yang tampil foto. Pilihanmu tetap ikut terkirim.',
    dialogTitle: 'Pesan rancanganmu',
    close: 'Tutup',
    options: {
      roseColors: {
        merah: 'Merah',
        maroon: 'Maroon',
        pink: 'Pink',
        'soft-pink': 'Soft pink',
        'dusty-pink': 'Dusty pink',
        mauve: 'Mauve',
        ungu: 'Ungu',
        biru: 'Biru',
        'biru-tua': 'Biru tua',
        putih: 'Putih',
        'hijau-muda': 'Hijau muda',
        hitam: 'Hitam',
      },
      papers: {
        'hitam-tepi-emas': 'Hitam tepi emas',
        hitam: 'Hitam',
        'pink-tepi-putih': 'Pink tepi putih',
        'bening-tepi-putih': 'Bening tepi putih',
        putih: 'Putih',
        'biru-muda': 'Biru muda',
      },
      ribbonColors: {
        merah: 'Merah',
        pink: 'Pink',
        'soft-pink': 'Soft pink',
        mauve: 'Mauve',
        putih: 'Putih',
        hitam: 'Hitam',
        'biru-tua': 'Biru tua',
        emas: 'Emas',
      },
      extras: {
        'babys-breath': "Baby's breath",
        'kupu-kupu': 'Kupu-kupu',
        'uang-asli': 'Uang asli',
        boneka: 'Boneka',
        'mahkota-kecil': 'Mahkota kecil',
        mutiara: 'Mutiara',
        lampu: 'Lampu',
      },
    },
    messageLabels,
  },
}

export function designerCopy(lang: Language = 'en'): DesignerCopy {
  return designerContent[lang]
}
