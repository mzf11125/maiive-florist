import type { Content } from './i18n/id'
import { products } from './data/products'
import { CATALOGUE_URL, INSTAGRAM_URL, WHATSAPP_NUMBER } from './lib/order'

export const SITE_URL = 'https://maiive-florist.vercel.app'

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function structuredData(t: Content) {
  const url = SITE_URL + t.path
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Florist',
        name: 'Maiivé Florist',
        image: `${SITE_URL}/${t.lang === 'en' ? 'og' : 'og-id'}.webp`,
        url,
        telephone: `+${WHATSAPP_NUMBER}`,
        areaServed: ['Tigaraksa', 'Balaraja', 'Citra Raya', t.lang === 'en' ? 'Tangerang Regency' : 'Kab. Tangerang'],
        sameAs: [INSTAGRAM_URL, CATALOGUE_URL],
        currenciesAccepted: 'IDR',
      },
      {
        '@type': 'ItemList',
        itemListElement: products.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Product',
            name: t.names[product.id],
            image: SITE_URL + product.photo,
            offers: { '@type': 'Offer', price: product.price, priceCurrency: 'IDR' },
          },
        })),
      },
    ],
  }
}

export function headTags(t: Content): string {
  const url = SITE_URL + t.path
  const image = `${SITE_URL}/${t.lang === 'en' ? 'og' : 'og-id'}.webp`
  const alt =
    t.lang === 'en'
      ? 'Maiivé Florist, red satin roses and bouquets from Tangerang'
      : 'Maiivé Florist, buket mawar satin merah dari Tangerang'
  const title = escape(t.seo.title)
  const description = escape(t.seo.description)
  const meta = (key: string, name: string, value: string) => `<meta ${key}="${name}" content="${value}" />`
  return [
    `<title>${title}</title>`,
    meta('name', 'description', description),
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" hreflang="en" href="${SITE_URL}/" />`,
    `<link rel="alternate" hreflang="id" href="${SITE_URL}/id/" />`,
    `<link rel="alternate" hreflang="x-default" href="${SITE_URL}/" />`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'Maiivé Florist'),
    meta('property', 'og:locale', t.lang === 'en' ? 'en_US' : 'id_ID'),
    meta('property', 'og:locale:alternate', t.lang === 'en' ? 'id_ID' : 'en_US'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', 'image/webp'),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', alt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', alt),
    `<script type="application/ld+json">${JSON.stringify(structuredData(t)).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
}
