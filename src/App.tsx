import { useEffect, useRef, useState } from 'react'
import { CardPhoto } from './components/CardPhoto'
import { Price } from './components/Price'
import { OrderDialog } from './components/OrderDialog'
import { Wrap } from './components/Wrap'
import type { Content } from './i18n/id'
import { heroProduct, products, type Product } from './data/products'
import { catalogSearch, filterProducts, FILTER_IDS, readCatalogState, sortProductsByPrice, type FilterId, type SortId } from './lib/catalogue'
import { formatUsd } from './lib/usd'
import { CATALOGUE_URL, consultationMessage, formatPrice, INSTAGRAM_URL, WHATSAPP_URL, whatsappUrl } from './lib/order'

export function App({ t }: { t: Content }) {
  const [filter, setFilter] = useState<FilterId>('semua')
  const [sort, setSort] = useState<SortId>('catalog')
  // The URL is read after mount, so the prerendered page and the first client render match.
  const [ready, setReady] = useState(false)
  const [ribbon, setRibbon] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [openKey, setOpenKey] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const filtersRef = useRef<HTMLDivElement>(null)
  const [moreFilters, setMoreFilters] = useState(false)
  const triggerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const state = readCatalogState(window.location.search)
    setFilter(state.filter)
    setSort(state.sort)
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    const next = `${window.location.pathname}${catalogSearch(filter, sort)}`
    if (`${window.location.pathname}${window.location.search}` !== next) {
      window.history.replaceState(null, '', next + window.location.hash)
    }
  }, [ready, filter, sort])

  useEffect(() => {
    function onPopState() {
      const state = readCatalogState(window.location.search)
      setFilter(state.filter)
      setSort(state.sort)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Fade the right edge of the filter row while more chips are off screen.
  useEffect(() => {
    const row = filtersRef.current
    if (!row) return
    const update = () => setMoreFilters(row.scrollLeft + row.clientWidth < row.scrollWidth - 2)
    update()
    row.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    document.fonts?.ready.then(update)
    return () => {
      row.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  function openOrder(product: Product | null, trigger: HTMLElement) {
    triggerRef.current = trigger
    setSelectedProduct(product)
    setOpenKey((k) => k + 1)
    setDialogOpen(true)
    dialogRef.current?.showModal()
  }

  function handleDialogClose() {
    setDialogOpen(false)
    triggerRef.current?.focus()
  }

  const filtered = filterProducts(products, filter)
  const shown = sort === 'price' ? sortProductsByPrice(filtered) : filtered

  return (
    <div id="top">
      <header className="header">
        <div className="wrap-inner header-inner">
          <a className="logo" href="#top" aria-label={t.header.homeAria}>Maiivé</a>
          <nav className="nav" aria-label={t.header.navAria}>
            <a href="#buket">{t.header.navBuket}</a>
            <a href="#cara-pesan">{t.header.navCara}</a>
            <a
              className="lang"
              href={`${t.header.otherHref}${catalogSearch(filter, sort)}`}
              hrefLang={t.header.otherLang}
              lang={t.header.otherLang}
              aria-label={t.header.otherAria}
            >
              {t.header.otherLabel}
            </a>
            <a className="button small" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t.header.chat}</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-heading">
          <div className="wrap-inner hero-inner">
            <div className="hero-left">
              <div className="hero-copy">
                <h1 id="hero-heading">{t.hero.heading}</h1>
                <p className="tagline">{t.tagline}</p>
                <p className="hero-sentence">{t.hero.sentence}</p>
                <div className="hero-actions">
                  <a className="button primary" href="#buket">{t.hero.primary}</a>
                  <a className="link" href={whatsappUrl(consultationMessage(t.messagePrefix))} target="_blank" rel="noopener noreferrer">
                    {t.hero.secondary}
                  </a>
                </div>
              </div>
              <div className="ribbon-input">
                <label htmlFor="ribbon-text">{t.hero.ribbonLabel}</label>
                <span className="ribbon-field">
                <input
                  id="ribbon-text"
                  type="text"
                  maxLength={24}
                  placeholder={t.hero.ribbonDefault}
                  value={ribbon}
                  onChange={(e) => setRibbon(e.target.value)}
                  aria-label={t.hero.ribbonAria}
                />
                </span>
              </div>
            </div>
            <div className="hero-art">
              <Wrap
                photo="/hero-roses.webp"
                alt={t.names[heroProduct.id]}
                ribbonText={ribbon}
                sampleText={t.hero.ribbonDefault}
              />
            </div>
          </div>
        </section>

        <section className="buket" id="buket" aria-labelledby="buket-heading">
          <div className="wrap-inner">
            <h2 id="buket-heading">{t.bouquets.heading}</h2>
            <p className="intro">{t.bouquets.intro}</p>
            {t.bouquets.usdNote && <p className="note">{t.bouquets.usdNote}</p>}
            <div className="controls">
              <div ref={filtersRef} className={moreFilters ? 'filters more-right' : 'filters'} role="group" aria-label={t.bouquets.filtersAria}>
                {FILTER_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={filter === id ? 'filter active' : 'filter'}
                    aria-pressed={filter === id}
                    onClick={() => setFilter(id)}
                    onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}
                  >
                    {t.bouquets.filters[id]}
                  </button>
                ))}
              </div>
              <div className="sort">
                <label htmlFor="sort-price">{t.bouquets.sortLabel}</label>
                <select
                  id="sort-price"
                  value={sort}
                  onChange={(e) => setSort(e.target.value === 'price' ? 'price' : 'catalog')}
                >
                  <option value="catalog">{t.bouquets.sortCatalog}</option>
                  <option value="price">{t.bouquets.sortPrice}</option>
                </select>
              </div>
            </div>

            {filter === 'uang' && <p className="note cash-note">{t.bouquets.cashNote}</p>}

            <noscript>
              <p className="notice">
                <a href={WHATSAPP_URL}>{t.bouquets.noScript}</a>
              </p>
            </noscript>

            <div className="grid">
              {shown.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  className="card"
                  aria-label={`${t.bouquets.cardAria}: ${t.names[product.id]}, ${formatPrice(product.price, t.thousands)}${t.usdAbout ? `, ${t.usdAbout} ${formatUsd(product.price)}` : ''}`}
                  onClick={(e) => openOrder(product, e.currentTarget)}
                >
                  <span className="card-photo">
                    <CardPhoto src={product.photo} alt={t.names[product.id]} />
                  </span>
                  <span className="card-name">{t.names[product.id]}</span>
                  {t.notes[product.id] && <span className="card-note">{t.notes[product.id]}</span>}
                  <span className="card-bottom">
                    <Price price={product.price} t={t} />
                    <span className="card-cta">{t.bouquets.orderButton}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="custom" aria-labelledby="custom-heading">
          <div className="wrap-inner custom-inner">
            <div>
              <h2 id="custom-heading">{t.custom.heading}</h2>
              <p>{t.custom.text}</p>
            </div>
            <button type="button" className="button" onClick={(e) => openOrder(null, e.currentTarget)}>
              {t.custom.button}
            </button>
          </div>
        </section>

        <section className="how" id="cara-pesan" aria-labelledby="how-heading">
          <div className="wrap-inner">
            <h2 id="how-heading">{t.how.heading}</h2>
            <ol className="steps">
              {t.how.steps.map((step, index) => (
                <li key={index}>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
            <p className="notice">{t.how.notice}</p>
            {t.how.abroad && (
              <p className="abroad">
                <a href={whatsappUrl(consultationMessage(t.messagePrefix))} target="_blank" rel="noopener noreferrer">
                  {t.how.abroad}
                </a>
              </p>
            )}
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap-inner footer-inner">
          <div>
            <p className="logo footer-logo">Maiivé</p>
            <h2>{t.footer.areasHeading}</h2>
            <p>{t.footer.areas}</p>
            <p>{t.footer.packing}</p>
          </div>
          <nav className="footer-links" aria-label={t.footer.linksAria}>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t.footer.whatsapp}</a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">{t.footer.instagram}</a>
            <a href={CATALOGUE_URL} target="_blank" rel="noopener noreferrer">{t.footer.catalogue}</a>
          </nav>
        </div>
        <div className="wrap-inner footer-bottom">
          <p>{t.footer.credit}</p>
        </div>
      </footer>

      <div className={dialogOpen ? 'mobile-bar hidden' : 'mobile-bar'}>
        <a className="button primary full" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
          {t.mobileBar.chat}
        </a>
      </div>

      <OrderDialog
        t={t}
        dialogRef={dialogRef}
        product={selectedProduct}
        ribbon={ribbon}
        openKey={openKey}
        onClose={handleDialogClose}
      />
    </div>
  )
}
