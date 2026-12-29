import type { Content } from '../i18n/id'
import { formatPrice } from '../lib/order'
import { formatUsd } from '../lib/usd'

export function Price({ price, t }: { price: number; t: Content }) {
  return (
    <span className="price-block">
      <span className="price">{formatPrice(price, t.thousands)}</span>
      {t.usdAbout && (
        <span className="usd">
          {t.usdAbout} {formatUsd(price)}
        </span>
      )}
    </span>
  )
}
