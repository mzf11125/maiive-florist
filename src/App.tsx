import { useEffect, useRef, useState } from 'react'
import { CardPhoto } from './components/CardPhoto'
import { OrderDialog } from './components/OrderDialog'
import { Wrap } from './components/Wrap'
import { content } from './content'
import { heroProduct, products, type Product } from './data/products'
import { catalogSearch, filterProducts, FILTER_IDS, readCatalogState, sortProductsByPrice, type FilterId, type SortId } from './lib/catalogue'
import { CATALOGUE_URL, formatPrice, INSTAGRAM_URL, WHATSAPP_URL, whatsappUrl } from './lib/order'

const initial = readCatalogState(typeof window !== 'undefined' ? window.location.search : '')

export function App() {
  const [filter, setFilter] = useState<FilterId>(initial.filter)
  const [sort, setSort] = useState<SortId>(initial.sort)
  const [ribbon, setRibbon] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [openKey, setOpenKey] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const filtersRef = useRef<HTMLDivElement>(null)
  const [moreFilters, setMoreFilters] = useState(false)
  const triggerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const next = `${window.location.pathname}${catalogSearch(filter, sort)}`
    if (`${window.location.pathname}${window.location.search}` !== next) {
      window.history.replaceState(null, '', next)
    }
  }, [filter, sort])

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
          <a className="logo" href="#top" aria-label={content.header.homeAria}>{content.brand}</a>
          <nav className="nav" aria-label={content.header.navAria}>
            <a href="#buket">{content.header.navBuket}</a>
            <a href="#cara-pesan">{content.header.navCara}</a>
            <a className="button small" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{content.header.chat}</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-heading">
          <div className="wrap-inner hero-inner">
            <div className="hero-left">
              <div className="hero-copy">
                <h1 id="hero-heading">{content.hero.heading}</h1>
                <p className="tagline">{content.tagline}</p>
                <p className="hero-sentence">{content.hero.sentence}</p>
                <div className="hero-actions">
                  <a className="button primary" href="#buket">{content.hero.primary}</a>
                  <a className="link" href={whatsappUrl(content.form.consultationMessage)} target="_blank" rel="noopener noreferrer">
                    {content.hero.secondary}
                  </a>
                </div>
              </div>
              <div className="ribbon-input">
                <label htmlFor="ribbon-text">{content.hero.ribbonLabel}</label>
                <span className="ribbon-field">
                <input
                  id="ribbon-text"
                  type="text"
                  maxLength={24}
                  placeholder={content.hero.ribbonDefault}
                  value={ribbon}
                  onChange={(e) => setRibbon(e.target.value)}
                  aria-label={content.hero.ribbonAria}
                />
                </span>
              </div>
            </div>
            <div className="hero-art">
              <Wrap
                photo="/hero-roses.webp"
                alt={heroProduct.display}
                ribbonText={ribbon}
              />
            </div>
          </div>
        </section>

        <section className="buket" id="buket" aria-labelledby="buket-heading">
          <div className="wrap-inner">
            <h2 id="buket-heading">{content.bouquets.heading}</h2>
            <p className="intro">{content.bouquets.intro}</p>
            <div className="controls">
              <div ref={filtersRef} className={moreFilters ? 'filters more-right' : 'filters'} role="group" aria-label={content.bouquets.filtersAria}>
                {FILTER_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={filter === id ? 'filter active' : 'filter'}
                    aria-pressed={filter === id}
                    onClick={() => setFilter(id)}
                    onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}
                  >
                    {content.bouquets.filters[id]}
                  </button>
                ))}
              </div>
              <div className="sort">
                <label htmlFor="sort-price">{content.bouquets.sortLabel}</label>
                <select
                  id="sort-price"
                  value={sort}
                  onChange={(e) => setSort(e.target.value === 'price' ? 'price' : 'catalog')}
                >
                  <option value="catalog">{content.bouquets.sortCatalog}</option>
                  <option value="price">{content.bouquets.sortPrice}</option>
                </select>
              </div>
            </div>

            <div className="grid">
              {shown.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  className="card"
                  aria-label={`${content.bouquets.cardAria} ${product.display}`}
                  onClick={(e) => openOrder(product, e.currentTarget)}
                >
                  <span className="card-photo">
                    <CardPhoto src={product.photo} alt={product.display} />
                  </span>
                  <span className="card-name">{product.display}</span>
                  {product.note && <span className="card-note">{product.note}</span>}
                  <span className="card-bottom">
                    <span className="price">{formatPrice(product.price)}</span>
                    <span className="card-cta">{content.bouquets.orderButton}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="custom" aria-labelledby="custom-heading">
          <div className="wrap-inner custom-inner">
            <div>
              <h2 id="custom-heading">{content.custom.heading}</h2>
              <p>{content.custom.text}</p>
            </div>
            <button type="button" className="button" onClick={(e) => openOrder(null, e.currentTarget)}>
              {content.custom.button}
            </button>
          </div>
        </section>

        <section className="how" id="cara-pesan" aria-labelledby="how-heading">
          <div className="wrap-inner">
            <h2 id="how-heading">{content.how.heading}</h2>
            <ol className="steps">
              {content.how.steps.map((step, index) => (
                <li key={index}>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
            <p className="notice">{content.how.notice}</p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap-inner footer-inner">
          <div>
            <p className="logo footer-logo">{content.brand}</p>
            <h2>{content.footer.areasHeading}</h2>
            <p>{content.footer.areas}</p>
            <p>{content.footer.packing}</p>
          </div>
          <nav className="footer-links" aria-label={content.footer.linksAria}>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{content.footer.whatsapp}</a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">{content.footer.instagram}</a>
            <a href={CATALOGUE_URL} target="_blank" rel="noopener noreferrer">{content.footer.catalogue}</a>
          </nav>
        </div>
        <div className="wrap-inner footer-bottom">
          <p>{content.footer.credit}</p>
        </div>
      </footer>

      <div className={dialogOpen ? 'mobile-bar hidden' : 'mobile-bar'}>
        <a className="button primary full" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
          {content.mobileBar.chat}
        </a>
      </div>

      <OrderDialog
        dialogRef={dialogRef}
        product={selectedProduct}
        ribbon={ribbon}
        openKey={openKey}
        onClose={handleDialogClose}
      />
    </div>
  )
}
