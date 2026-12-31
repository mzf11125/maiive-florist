import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import type { Content } from '../i18n/id'
import { buildCustomMessage, formatOrderDate, minOrderDate, quickCustomMessage, whatsappUrl } from '../lib/order'

type CustomDialogProps = {
  t: Content
  dialogRef: RefObject<HTMLDialogElement | null>
  openKey: number
  onClose: () => void
}

type Errors = {
  name?: string
  type?: string
  typeOther?: string
  date?: string
  method?: string
  address?: string
  recipient?: string
}

export function CustomDialog({ t, dialogRef, openKey, onClose }: CustomDialogProps) {
  const f = t.customForm
  const [name, setName] = useState('')
  const [type, setType] = useState('')
  const [typeOther, setTypeOther] = useState('')
  const [color, setColor] = useState('')
  const [stems, setStems] = useState('')
  const [accessories, setAccessories] = useState<string[]>([])
  const [accessoryOther, setAccessoryOther] = useState('')
  const [address, setAddress] = useState('')
  const [date, setDate] = useState('')
  const [method, setMethod] = useState<'pickup' | 'delivery' | ''>('')
  const [time, setTime] = useState('')
  const [recipient, setRecipient] = useState('')
  const [ribbon, setRibbon] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null)
  const [minDate, setMinDate] = useState('')

  const sheetRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const typeRef = useRef<HTMLFieldSetElement>(null)
  const typeOtherRef = useRef<HTMLInputElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)
  const methodRef = useRef<HTMLFieldSetElement>(null)
  const addressRef = useRef<HTMLTextAreaElement>(null)
  const recipientRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (openKey === 0) return
    setMinDate(minOrderDate())
    setName('')
    setType('')
    setTypeOther('')
    setColor('')
    setStems('')
    setAccessories([])
    setAccessoryOther('')
    setAddress('')
    setDate('')
    setMethod('')
    setTime('')
    setRecipient('')
    setRibbon('')
    setNote('')
    setErrors({})
    setBlockedUrl(null)
    sheetRef.current?.scrollTo(0, 0)
  }, [openKey])

  function openWhatsApp(url: string) {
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
    openWhatsApp(whatsappUrl(quickCustomMessage(t.messagePrefix)))
  }

  function toggleAccessory(value: string) {
    setAccessories((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value])
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    if (!name.trim()) next.name = f.errors.name
    if (!type) next.type = f.errors.type
    if (type === 'Lainnya' && !typeOther.trim()) next.typeOther = f.errors.typeOther
    if (!date || date < minOrderDate()) next.date = f.errors.date
    if (!method) next.method = f.errors.method
    if (method === 'delivery' && !address.trim()) next.address = f.errors.address
    if (method === 'delivery' && !recipient.trim()) next.recipient = f.errors.recipient
    setErrors(next)
    setBlockedUrl(null)

    if (next.name) { nameRef.current?.focus(); return }
    if (next.type) { typeRef.current?.querySelector<HTMLInputElement>('input[name="custom-type"]')?.focus(); return }
    if (next.typeOther) { typeOtherRef.current?.focus(); return }
    if (next.date) { dateRef.current?.focus(); return }
    if (next.method) { methodRef.current?.querySelector<HTMLInputElement>('input[name="custom-method"]')?.focus(); return }
    if (next.address) { addressRef.current?.focus(); return }
    if (next.recipient) { recipientRef.current?.focus(); return }

    const chosen = [
      ...accessories.filter((item) => item !== 'Lainnya'),
      ...(accessories.includes('Lainnya') && accessoryOther.trim() ? [accessoryOther.trim()] : []),
    ]

    const message = buildCustomMessage({
      name,
      type: type === 'Lainnya' ? typeOther : type,
      color,
      stems,
      accessories: chosen.join(', '),
      address: method === 'delivery' ? address : '',
      date,
      method: method as 'pickup' | 'delivery',
      time,
      recipient: method === 'delivery' ? recipient : '',
      ribbon,
      note,
      prefix: t.messagePrefix,
    })
    openWhatsApp(whatsappUrl(message))
  }

  return (
    <dialog ref={dialogRef} className="order-dialog" onClose={onClose} onClick={(e) => {
      if (e.target === dialogRef.current) dialogRef.current?.close()
    }}>
      <div className="sheet" ref={sheetRef} tabIndex={-1}>
        <div className="dialog-head">
          <h2>{f.title}</h2>
          <button type="button" className="icon-button" onClick={() => dialogRef.current?.close()} aria-label={f.close}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="custom-name">{f.name}</label>
            <input
              ref={nameRef}
              id="custom-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder={f.namePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'error-custom-name' : undefined}
            />
            {errors.name && <p className="error" id="error-custom-name" role="alert">{errors.name}</p>}
          </div>

          <fieldset className="field method" ref={typeRef}>
            <legend>{f.type}</legend>
            <div className="choices choices-wrap" role="radiogroup" aria-required="true" aria-invalid={Boolean(errors.type)} aria-describedby={errors.type ? 'error-custom-type' : undefined}>
              {f.types.map((choice) => (
                <label className="choice" key={choice}>
                  <input
                    type="radio"
                    name="custom-type"
                    value={choice}
                    checked={type === choice}
                    onChange={() => setType(choice)}
                  />
                  <span className="shape">
                    <span className="tick" aria-hidden="true" />
                    {choice}
                  </span>
                </label>
              ))}
            </div>
            {errors.type && <p className="error" id="error-custom-type" role="alert">{errors.type}</p>}
            {type === 'Lainnya' && (
              <div className="field">
                <label htmlFor="custom-type-other">{f.typeOther}</label>
                <input
                  ref={typeOtherRef}
                  id="custom-type-other"
                  type="text"
                  maxLength={60}
                  value={typeOther}
                  onChange={(e) => setTypeOther(e.target.value)}
                  aria-required="true"
                  aria-invalid={Boolean(errors.typeOther)}
                  aria-describedby={errors.typeOther ? 'error-custom-type-other' : undefined}
                />
                {errors.typeOther && <p className="error" id="error-custom-type-other" role="alert">{errors.typeOther}</p>}
              </div>
            )}
          </fieldset>

          <div className="field">
            <label htmlFor="custom-color">{f.color}</label>
            <input id="custom-color" type="text" value={color} onChange={(e) => setColor(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="custom-stems">{f.stems}</label>
            <input id="custom-stems" type="text" value={stems} onChange={(e) => setStems(e.target.value)} />
          </div>

          <fieldset className="field method">
            <legend>{f.accessories}</legend>
            <div className="choices choices-wrap">
              {f.accessoryChoices.map((choice) => (
                <label className="choice" key={choice}>
                  <input
                    type="checkbox"
                    name="custom-accessories"
                    value={choice}
                    checked={accessories.includes(choice)}
                    onChange={() => toggleAccessory(choice)}
                  />
                  <span className="shape">
                    <span className="tick" aria-hidden="true" />
                    {choice}
                  </span>
                </label>
              ))}
            </div>
            {accessories.includes('Lainnya') && (
              <div className="field">
                <label htmlFor="custom-accessory-other">{f.accessoryOther}</label>
                <input
                  id="custom-accessory-other"
                  type="text"
                  maxLength={60}
                  value={accessoryOther}
                  onChange={(e) => setAccessoryOther(e.target.value)}
                />
              </div>
            )}
          </fieldset>

          <div className="field">
            <label htmlFor="custom-address">{f.address}</label>
            <textarea
              ref={addressRef}
              id="custom-address"
              name="address"
              rows={3}
              placeholder={f.addressPlaceholder}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              aria-required={method === 'delivery'}
              aria-invalid={Boolean(errors.address)}
              aria-describedby={errors.address ? 'error-custom-address' : undefined}
            />
            {errors.address && <p className="error" id="error-custom-address" role="alert">{errors.address}</p>}
          </div>

          <div className="field">
            <label htmlFor="custom-date">{f.date}</label>
            <input
              ref={dateRef}
              id="custom-date"
              name="date"
              type="date"
              min={minDate}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'error-custom-date hint-custom-date' : 'hint-custom-date'}
            />
            {f.datePicked && date && (
              <p className="hint">{f.datePicked} {formatOrderDate(date, t.months)}</p>
            )}
            <p className="hint" id="hint-custom-date">{f.dateNotice}</p>
            {errors.date && <p className="error" id="error-custom-date" role="alert">{errors.date}</p>}
          </div>

          <fieldset className="field method" ref={methodRef}>
            <legend>{f.methodLegend}</legend>
            <div className="choices" aria-required="true" aria-invalid={Boolean(errors.method)} aria-describedby={errors.method ? 'error-custom-method' : undefined}>
              <label className="choice">
                <input type="radio" name="custom-method" value="pickup" checked={method === 'pickup'} onChange={() => setMethod('pickup')} />
                <span className="shape">
                  <span className="tick" aria-hidden="true" />
                  {f.pickup}
                </span>
              </label>
              <label className="choice">
                <input type="radio" name="custom-method" value="delivery" checked={method === 'delivery'} onChange={() => setMethod('delivery')} />
                <span className="shape">
                  <span className="tick" aria-hidden="true" />
                  {f.delivery}
                </span>
              </label>
            </div>
            {errors.method && <p className="error" id="error-custom-method" role="alert">{errors.method}</p>}
          </fieldset>

          <div className="field">
            <label htmlFor="custom-time">{f.time}</label>
            <input id="custom-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="custom-recipient">{f.recipient}</label>
            <input
              ref={recipientRef}
              id="custom-recipient"
              type="tel"
              autoComplete="tel"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              aria-required={method === 'delivery'}
              aria-invalid={Boolean(errors.recipient)}
              aria-describedby={errors.recipient ? 'error-custom-recipient' : undefined}
            />
            {errors.recipient && <p className="error" id="error-custom-recipient" role="alert">{errors.recipient}</p>}
          </div>

          <div className="field">
            <label htmlFor="custom-ribbon">{f.ribbon}</label>
            <input id="custom-ribbon" type="text" maxLength={24} value={ribbon} onChange={(e) => setRibbon(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="custom-note">{f.note}</label>
            <textarea id="custom-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          <div className="submit-bar">
            <button type="submit" className="button primary full">{f.submit}</button>
          </div>
          <div className="dialog-actions">
            <button type="button" className="button full" onClick={handleQuick}>{f.quick}</button>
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
