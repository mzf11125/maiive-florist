import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import type { Content } from '../i18n/id'
import { Price } from './Price'
import type { Product } from '../data/products'
import { buildOrderMessage, minOrderDate, quickOrderMessage, whatsappUrl } from '../lib/order'
import { formatOrderDate } from '../lib/order'

export type DesignerOrderPayload = {
  title: string
  summary: string
  price?: number
  priceLabel: string
  priceNote: string
  buildMessage: (fields: { name: string; date: string; method: 'pickup' | 'delivery'; address: string }) => string
}

type OrderDialogProps = {
  designer?: DesignerOrderPayload | null
  onCustomize?: (productId: string) => void
  t: Content
  dialogRef: RefObject<HTMLDialogElement | null>
  product: Product | null
  ribbon: string
  openKey: number
  onClose: () => void
}

type Errors = { name?: string; date?: string; address?: string }

export function OrderDialog({ designer = null, onCustomize, t, dialogRef, product, ribbon, openKey, onClose }: OrderDialogProps) {
  const f = t.form
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [method, setMethod] = useState<'pickup' | 'delivery'>('pickup')
  const [address, setAddress] = useState('')
  const [color, setColor] = useState('')
  const [stems, setStems] = useState('')
  const [glitter, setGlitter] = useState('')
  const [accessories, setAccessories] = useState('')
  const [ribbonText, setRibbonText] = useState(ribbon)
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null)

  const sheetRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)
  const addressRef = useRef<HTMLTextAreaElement>(null)

  // Depends on today, so it is filled in after mount.
  const [minDate, setMinDate] = useState('')

  useEffect(() => {
    if (openKey === 0) return
    setMinDate(minOrderDate())
    setName('')
    setDate('')
    setMethod('pickup')
    setAddress('')
    setColor('')
    setStems('')
    setGlitter('')
    setAccessories('')
    setRibbonText(ribbon)
    setNote('')
    setErrors({})
    setBlockedUrl(null)
    sheetRef.current?.scrollTo(0, 0)
  }, [openKey, ribbon])

  function openWhatsApp(url: string) {
    // With "noopener" in the features window.open always returns null, so cut the opener by hand.
    const win = window.open(url, '_blank')
    if (win) {
      win.opener = null
      setBlockedUrl(null)
      dialogRef.current?.close()
    } else {
      setBlockedUrl(url)
    }
  }

  function handleQuick() {
    openWhatsApp(whatsappUrl(quickOrderMessage(product, t.messagePrefix)))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    if (!name.trim()) next.name = f.errors.name
    if (!date || date < minOrderDate()) next.date = f.errors.date
    if (method === 'delivery' && !address.trim()) next.address = f.errors.address
    setErrors(next)
    setBlockedUrl(null)

    if (next.name) {
      nameRef.current?.focus()
      return
    }
    if (next.date) {
      dateRef.current?.focus()
      return
    }
    if (next.address) {
      addressRef.current?.focus()
      return
    }

    if (designer) {
      openWhatsApp(whatsappUrl(designer.buildMessage({ name, date, method, address: method === 'delivery' ? address : '' })))
      return
    }

    const message = buildOrderMessage({
      name,
      date,
      method,
      address: method === 'delivery' ? address : '',
      product,
      prefix: t.messagePrefix,
      color,
      stems,
      glitter,
      accessories,
      ribbon: ribbonText,
      note,
    })
    openWhatsApp(whatsappUrl(message))
  }

  return (
    <dialog ref={dialogRef} className="order-dialog" onClose={onClose} onClick={(e) => {
      if (e.target === dialogRef.current) dialogRef.current?.close()
    }}>
      <div className="sheet" ref={sheetRef} tabIndex={-1}>
      <div className="dialog-head">
        <h2>{designer ? designer.title : product ? f.titleProduct : f.titleCustom}</h2>
        <button type="button" className="icon-button" onClick={() => dialogRef.current?.close()} aria-label={f.close}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {product && (
        <p className="dialog-product">
          {t.names[product.id]} <Price price={product.price} t={t} />
        </p>
      )}

      {product && onCustomize && (
        <button type="button" className="button small customize" onClick={() => onCustomize(product.id)}>
          {t.custom.designProduct}
        </button>
      )}

      {designer && (
        <div className="design-summary">
          <p>{designer.summary}</p>
          {designer.price !== undefined && (
            <p className="dialog-product">
              {designer.priceLabel} <Price price={designer.price} t={t} />
            </p>
          )}
          <p className="note">{designer.priceNote}</p>
        </div>
      )}

      {product?.cat.includes('uang') && <p className="note">{t.bouquets.cashNote}</p>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="order-name">{f.name}</label>
          <input
            ref={nameRef}
            id="order-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder={f.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'error-name' : undefined}
          />
          {errors.name && <p className="error" id="error-name" role="alert">{errors.name}</p>}
        </div>

        <div className="field">
          <label htmlFor="order-date">{f.date}</label>
          <input
            ref={dateRef}
            id="order-date"
            name="date"
            type="date"
            min={minDate}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-required="true"
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? 'error-date hint-date' : 'hint-date'}
          />
          {f.datePicked && date && (
            <p className="hint">{f.datePicked} {formatOrderDate(date, t.months)}</p>
          )}
          <p className="hint" id="hint-date">{f.dateNotice}</p>
          {errors.date && <p className="error" id="error-date" role="alert">{errors.date}</p>}
        </div>

        <fieldset className="field method">
          <legend>{f.methodLegend}</legend>
          <div className="choices">
            <label className="choice">
              <input type="radio" name="method" value="pickup" checked={method === 'pickup'} onChange={() => setMethod('pickup')} />
              <span className="shape">
                <span className="tick" aria-hidden="true" />
                {f.pickup}
              </span>
            </label>
            <label className="choice">
              <input type="radio" name="method" value="delivery" checked={method === 'delivery'} onChange={() => setMethod('delivery')} />
              <span className="shape">
                <span className="tick" aria-hidden="true" />
                {f.delivery}
              </span>
            </label>
          </div>
        </fieldset>

        {method === 'delivery' && (
          <div className="field">
            <label htmlFor="order-address">{f.address}</label>
            <textarea
              ref={addressRef}
              id="order-address"
              name="address"
              rows={3}
              placeholder={f.addressPlaceholder}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(errors.address)}
              aria-describedby={errors.address ? 'error-address' : undefined}
            />
            {errors.address && <p className="error" id="error-address" role="alert">{errors.address}</p>}
          </div>
        )}

        {!designer && (
        <details className="more">
          <summary>{f.more}</summary>
          <div className="more-fields">
            <div className="field">
              <label htmlFor="order-color">{f.color}</label>
              <input id="order-color" type="text" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="order-stems">{f.stems}</label>
              <input id="order-stems" type="text" value={stems} onChange={(e) => setStems(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="order-glitter">{f.glitter}</label>
              <select id="order-glitter" value={glitter} onChange={(e) => setGlitter(e.target.value)}>
                <option value="">{f.glitterNone}</option>
                <option value="Glitter">{f.glitterYes}</option>
                <option value="Non glitter">{f.glitterNo}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="order-accessories">{f.accessories}</label>
              <input id="order-accessories" type="text" value={accessories} onChange={(e) => setAccessories(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="order-ribbon">{f.ribbon}</label>
              <input id="order-ribbon" type="text" maxLength={24} value={ribbonText} onChange={(e) => setRibbonText(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="order-note">{f.note}</label>
              <textarea id="order-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
        </details>
        )}

        <div className="submit-bar">
          <button type="submit" className="button primary full">{f.submit}</button>
        </div>
        <div className="dialog-actions">
          {!designer && <button type="button" className="button full" onClick={handleQuick}>{f.quick}</button>}
          <p className="privacy">{f.privacy}</p>
          {f.messageNote && <p className="privacy">{f.messageNote}</p>}
          {blockedUrl && (
            <p className="error" role="alert">
              {f.blocked} <a href={blockedUrl} target="_blank" rel="noopener noreferrer">{f.blockedLink}</a>
            </p>
          )}
        </div>
      </form>
      </div>
    </dialog>
  )
}
