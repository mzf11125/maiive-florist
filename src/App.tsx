import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { CardPhoto } from './components/CardPhoto'
import { Price } from './components/Price'
import { CustomDialog } from './components/CustomDialog'
import { OrderDialog, type DesignerOrderPayload } from './components/OrderDialog'
import type { Content } from './i18n/id'
import { products, type Product } from './data/products'
import { HERO_DESKTOP, HERO_PHONE } from './config/hero'
import { catalogSearch, filterProducts, FILTER_IDS, readCatalogState, sortProductsByPrice, type FilterId, type SortId } from './lib/catalogue'
import { formatUsd } from './lib/usd'
import { languageCookie } from './lib/langCookie'
import {
  CANVA_URL, CATALOGUE_URL, consultationMessage, formatPrice, INSTAGRAM_URL,
  TIKTOK_URL, WHATSAPP_URL, whatsappUrl,
} from './lib/order'

const Designer = lazy(() => import('./components/Designer').then((m) => ({ default: m.Designer })))

export function App({ t }: { t: Content }) {
  const [filter, setFilter] = useState<FilterId>('semua')
  const [sort, setSort] = useState<SortId>('catalog')
  // The URL is read after mount, so the prerendered page and the first client render match.
  const [ready, setReady] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [openKey, setOpenKey] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const filtersRef = useRef<HTMLDivElement>(null)
  const [moreFilters, setMoreFilters] = useState(false)
  const triggerRef = useRef<HTMLElement | null>(null)

  const customRef = useRef<HTMLDialogElement>(null)
  const customTriggerRef = useRef<HTMLElement | null>(null)
  const [customKey, setCustomKey] = useState(0)

  // The 3D designer is opened by the address (#desain=), read after mount only.
  const [designerOpen, setDesignerOpen] = useState(false)
  const [designerOrder, setDesignerOrder] = useState<DesignerOrderPayload | null>(null)
  const designerRef = useRef<HTMLDialogElement>(null)
  const designerTriggerRef = useRef<HTMLElement | null>(null)

  // The designer has one history entry of its own, so the Back button closes it.
  useEffect(() => {
    const { pathname, search, hash } = window.location
    if (hash.startsWith('#desain=')) {
      // A shared link: put the plain page underneath, so closing stays on the site.
      if (!window.history.state?.designer) {
        window.history.replaceState(null, '', `${pathname}${search}`)
        window.history.pushState({ designer: true }, '', `${pathname}${search}${hash}`)
      }
      setDesignerOpen(true)
    }
    const onHistory = () => {
      const open = window.location.hash.startsWith('#desain=')
      setDesignerOpen(open)
      if (!open && designerRef.current) {
        dialogRef.current?.close()
        designerTriggerRef.current?.focus({ preventScroll: true })
      }
    }
    window.addEventListener('popstate', onHistory)
    return () => window.removeEventListener('popstate', onHistory)
  }, [])

  function openDesigner(start: string, trigger: HTMLElement | null) {
    designerTriggerRef.current = trigger
    window.history.pushState({ designer: true }, '', `${window.location.pathname}${window.location.search}#desain=s=${start}`)
    setDesignerOpen(true)
  }

  function closeDesigner() {
    setDesignerOpen(false)
    // Take our own entry off again. After the Back button it is already gone.
    if (window.history.state?.designer) window.history.back()
    else if (window.location.hash.startsWith('#desain=')) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
    }
    designerTriggerRef.current?.focus({ preventScroll: true })
  }

  function openCustomForm(trigger: HTMLElement | null) {
    customTriggerRef.current = trigger
    setCustomKey((k) => k + 1)
    customRef.current?.showModal()
  }

  useEffect(() => {
    const state = readCatalogState(window.location.search)
    setFilter(state.filter)
    setSort(state.sort)
    setReady(true)
    if (state.filter === 'custom') openCustomForm(null)
  }, [])

  useEffect(() => {
    if (!ready) return
    const next = `${window.location.pathname}${catalogSearch(filter, sort)}`
    if (`${window.location.pathname}${window.location.search}` !== next) {
      window.history.replaceState(window.history.state, '', next + window.location.hash)
    }
  }, [ready, filter, sort])

  useEffect(() => {
    function onPopState() {
      const state = readCatalogState(window.location.search)
      setFilter(state.filter)
      setSort(state.sort)
      if (state.filter === 'custom') {
        if (!customRef.current?.open) openCustomForm(null)
      } else if (customRef.current?.open) {
        customRef.current.close()
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Solid header after scrolling, transparent over the hero photo at the top.
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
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

  // Set the visitor's choice before the language link navigates, including keyboard and middle click.
  function rememberLanguage() {
    document.cookie = languageCookie(t.header.otherLang as 'en' | 'id', window.location.protocol === 'https:')
  }

  function openOrder(product: Product | null, trigger: HTMLElement) {
    triggerRef.current = trigger
    setDesignerOrder(null)
    setSelectedProduct(product)
    setOpenKey((k) => k + 1)
    setDialogOpen(true)
    dialogRef.current?.showModal()
  }

  function handleDialogClose() {
    setDialogOpen(false)
    triggerRef.current?.focus()
  }

  function handleCustomClose() {
    if (readCatalogState(window.location.search).filter === 'custom') setFilter('semua')
    customTriggerRef.current?.focus({ preventScroll: true })
  }

  function handleDesignerOrder(payload: DesignerOrderPayload, trigger: HTMLElement) {
    openOrder(null, trigger)
    setDesignerOrder(payload)
  }

  function handleFilter(id: FilterId, trigger: HTMLElement) {
    setFilter(id)
    if (id === 'custom') openCustomForm(trigger)
  }

  const filtered = filterProducts(products, filter)
  const shown = sort === 'price' ? sortProductsByPrice(filtered) : filtered

  return (
    <div id="top">
      <header className={scrolled ? 'header solid' : 'header'}>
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
              onClick={rememberLanguage}
              onAuxClick={(e) => { if (e.button === 1) rememberLanguage() }}
            >
              {t.header.otherLabel}
            </a>
            <a className="button small" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t.header.chat}</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-heading">
          <picture className="hero-photo">
            <source media="(max-width: 700px)" srcSet={HERO_PHONE} />
            <img src={HERO_DESKTOP} alt="" fetchPriority="high" />
          </picture>
          <div className="hero-overlay" aria-hidden="true" />
          <div className="wrap-inner hero-inner">
            <p className="hero-eyebrow">{t.hero.eyebrow}</p>
            <h1 id="hero-heading">{t.hero.heading}</h1>
            <p className="hero-second">{t.hero.secondLine}</p>
            <p className="hero-sentence">{t.hero.sentence}</p>
            <div className="hero-actions">
              <a className="button primary" href="#buket">{t.hero.primary}</a>
              <button type="button" className="button hero-outline" onClick={(e) => openCustomForm(e.currentTarget)}>
                {t.hero.secondary}
              </button>
            </div>
            <p className="hero-closing">{t.hero.closing}</p>
          </div>
        </section>

        <section className="buket" id="buket" aria-labelledby="buket-heading">
          <div className="wrap-inner">
            <h2 id="buket-heading">{t.bouquets.heading}</h2>
            <p className="intro">{t.bouquets.intro}</p>
            {t.bouquets.usdNote && <p className="note">{t.bouquets.usdNote}</p>}
            <button type="button" className="button design-open" onClick={(e) => openDesigner('awal', e.currentTarget)}>
              {t.custom.design}
            </button>
            <div className="controls">
              <div ref={filtersRef} className={moreFilters ? 'filters more-right' : 'filters'} role="group" aria-label={t.bouquets.filtersAria}>
                {FILTER_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={filter === id ? 'filter active' : 'filter'}
                    aria-pressed={filter === id}
                    onClick={(e) => handleFilter(id, e.currentTarget)}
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
            <div className="custom-actions">
              <button type="button" className="button" onClick={(e) => openDesigner('awal', e.currentTarget)}>
                {t.custom.design}
              </button>
              <button type="button" className="button" onClick={(e) => openCustomForm(e.currentTarget)}>
                {t.custom.button}
              </button>
            </div>
          </div>
        </section>

        <section className="how" id="cara-pesan" aria-labelledby="how-heading">
          <div className="wrap-inner">
            <h2 id="how-heading">{t.how.heading}</h2>
            <ol className="steps">
              {t.how.steps.map((step, index) => (
                <li key={index}>
                  <span className="step-num" aria-hidden="true">{step.num}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="order-info">
              <h3>{t.how.infoTitle}</h3>
              <p className="notice">{t.how.notice}</p>
            </div>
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
            <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer">{t.footer.tiktok}</a>
            <a href={CANVA_URL} target="_blank" rel="noopener noreferrer">{t.footer.canva}</a>
            <a href={CATALOGUE_URL} target="_blank" rel="noopener noreferrer">{t.footer.catalogue}</a>
          </nav>
        </div>
      </footer>

      <div className={dialogOpen ? 'mobile-bar hidden' : 'mobile-bar'}>
        <a className="button primary full" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
          {t.mobileBar.chat}
        </a>
      </div>

      {designerOpen && (
        <Suspense fallback={null}>
          <Designer t={t} dialogRef={designerRef} onClose={closeDesigner} onOrder={handleDesignerOrder} />
        </Suspense>
      )}

      <CustomDialog t={t} dialogRef={customRef} openKey={customKey} onClose={handleCustomClose} />

      <OrderDialog
        designer={designerOrder}
        onCustomize={(id) => {
          const trigger = triggerRef.current
          dialogRef.current?.close()
          openDesigner(id, trigger)
        }}
        t={t}
        dialogRef={dialogRef}
        product={selectedProduct}
        openKey={openKey}
        onClose={handleDialogClose}
      />
    </div>
  )
}
