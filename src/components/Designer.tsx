import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import '../styles-designer.css'
import { Price } from './Price'
import type { Content } from '../i18n/id'
import type { DesignerOrderPayload } from './OrderDialog'
import { designerCopy } from '../i18n/designer'
import { products } from '../data/products'
import {
  buildDesignerOrderMessage,
  clampStems,
  designFromHash,
  designFromPreset,
  designSummary,
  defaultDesign,
  encodeDesignHash,
  EXTRAS,
  PAPERS,
  productForStart,
  paperStyle,
  RIBBON_COLORS,
  ribbonColorStyle,
  ROSE_COLORS,
  roseColor,
  STEM_CHOICES,
  MAX_STEMS,
  surpriseDesign,
  type Design,
  type ExtraId,
  type PaperId,
  type RibbonColorId,
} from '../designer/design'
import { presetForProduct } from '../designer/presets'
import type { BouquetController } from '../designer/scene'

type DesignerProps = {
  t: Content
  dialogRef: RefObject<HTMLDialogElement | null>
  onClose: () => void
  onOrder: (payload: DesignerOrderPayload, trigger: HTMLElement) => void
}

export function Designer({ t, dialogRef, onClose, onOrder }: DesignerProps) {
  const lang = t.lang === 'id' ? 'id' : 'en'
  const d = designerCopy(lang)
  const [design, setDesign] = useState<Design>(() => designFromHash(window.location.hash))
  const [ribbonText, setRibbonText] = useState('')
  const [specialRequest, setSpecialRequest] = useState('')
  const [loading, setLoading] = useState(true)
  const [fallback, setFallback] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const controllerRef = useRef<BouquetController | null>(null)
  const rafRef = useRef(0)
  const loopActiveRef = useRef(false)
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null)
  const latestRef = useRef({ design, ribbonText })
  latestRef.current = { design, ribbonText }
  const [stemsDraft, setStemsDraft] = useState<string | null>(null)
  const [second, setSecond] = useState(() => design.color2 !== null)
  const hiddenRef = useRef(false)

  function update(next: Design) {
    setDesign(next)
    controllerRef.current?.update(next, ribbonText)
    scheduleLoop()
  }

  function scheduleLoop() {
    if (loopActiveRef.current || hiddenRef.current) return
    loopActiveRef.current = true
    const step = (now: number) => {
      const controller = controllerRef.current
      if (!controller || hiddenRef.current) {
        loopActiveRef.current = false
        return
      }
      const more = controller.frame(now, window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      if (more) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        loopActiveRef.current = false
      }
    }
    rafRef.current = requestAnimationFrame(step)
  }

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [dialogRef])

  // Dynamic import of three only after the designer is opened.
  useEffect(() => {
    let cancelled = false
    const fail = () => {
      if (cancelled) return
      setFallback(true)
      setLoading(false)
    }
    import('../designer/scene')
      .then(async ({ createBouquetScene, supportsWebGL }) => {
        if (cancelled || !canvasRef.current) return
        if (!supportsWebGL()) return fail()
        const { design: first, ribbonText: text } = latestRef.current
        const controller = await createBouquetScene(canvasRef.current, first, text)
        if (cancelled) return controller.dispose()
        controllerRef.current = controller
        controller.update(latestRef.current.design, latestRef.current.ribbonText)
        setLoading(false)
        scheduleLoop()
      })
      .catch(fail)

    return () => {
      cancelled = true
      cancelAnimationFrame(rafRef.current)
      loopActiveRef.current = false
      controllerRef.current?.dispose()
      controllerRef.current = null
    }
    // Scene is created once on open; updates flow through the controller.
  }, [])

  useEffect(() => {
    controllerRef.current?.update(design, ribbonText)
    scheduleLoop()
  }, [design, ribbonText])

  useEffect(() => {
    const hash = encodeDesignHash(design)
    if (window.location.hash !== hash) {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${hash}`)
    }
  }, [design])

  useEffect(() => {
    const onVisibility = () => {
      hiddenRef.current = document.hidden
      if (document.hidden) {
        cancelAnimationFrame(rafRef.current)
        loopActiveRef.current = false
      } else {
        scheduleLoop()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => scheduleLoop()
    media.addEventListener?.('change', onMotion)

    let observer: IntersectionObserver | null = null
    let sizes: ResizeObserver | null = null
    if (canvasRef.current && typeof ResizeObserver !== 'undefined') {
      sizes = new ResizeObserver(() => {
        controllerRef.current?.resize()
        scheduleLoop()
      })
      sizes.observe(canvasRef.current)
    }
    if (canvasRef.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver((entries) => {
        const visible = entries[0]?.isIntersecting ?? true
        hiddenRef.current = !visible
        if (visible) scheduleLoop()
        else {
          cancelAnimationFrame(rafRef.current)
          loopActiveRef.current = false
        }
      })
      observer.observe(canvasRef.current)
    }


    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      media.removeEventListener?.('change', onMotion)
      observer?.disconnect()
      sizes?.disconnect()
    }
  }, [])

  function chooseStart(id: string) {
    const preset = id === 'awal' ? null : presetForProduct(id)
    const next = preset ? designFromPreset(id, preset) : { ...defaultDesign }
    setSecond(next.color2 !== null)
    update(next)
  }

  function pointerDown(event: PointerEvent<HTMLCanvasElement>) {
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
    scheduleLoop()
  }

  function pointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current
    if (!drag || drag.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    drag.x = event.clientX
    drag.y = event.clientY
    controllerRef.current?.nudge(dx * 0.0042, dy * 0.0018)
    scheduleLoop()
  }

  function pointerUp(event: PointerEvent<HTMLCanvasElement>) {
    if (dragRef.current?.id === event.pointerId) dragRef.current = null
  }

  function keyTurn(event: KeyboardEvent<HTMLCanvasElement>) {
    const map: Record<string, [number, number]> = {
      ArrowLeft: [-7, 0],
      ArrowRight: [7, 0],
      ArrowUp: [0, -3],
      ArrowDown: [0, 3],
    }
    const delta = map[event.key]
    if (!delta) return
    event.preventDefault()
    controllerRef.current?.nudge(delta[0] * (Math.PI / 180), delta[1] * (Math.PI / 180))
    scheduleLoop()
  }

  function toggleExtra(id: ExtraId) {
    const extras = design.extras.includes(id)
      ? design.extras.filter((x) => x !== id)
      : [...design.extras, id]
    update({ ...design, extras })
  }

  const options = d.options
  const hasDetailExtra = design.extras.includes('uang-asli') || design.extras.includes('boneka')
  const baseProduct = productForStart(design.start)

  function swatches(name: string, list: Array<{ id: string; fill: string; edge?: string; label: string }>, value: string | null, onPick: (id: string) => void, disabled?: string) {
    return (
      <div className="swatches">
        {list.map((item) => (
          <label key={item.id} className="swatch">
            <input type="radio" name={name} value={item.id} checked={value === item.id} disabled={disabled === item.id} onChange={() => onPick(item.id)} />
            <span className="chipfill" style={{ background: item.fill, boxShadow: item.edge ? `inset 0 0 0 3px ${item.edge}` : undefined }} aria-hidden="true" />
            <span className="swatch-name">{item.label}</span>
          </label>
        ))}
      </div>
    )
  }

  function choice(name: string, label: string, checked: boolean, onChange: () => void, type: 'radio' | 'checkbox' = 'radio') {
    return (
      <label key={label} className="choice">
        <input type={type} name={name} checked={checked} onChange={onChange} />
        <span className="shape">
          <span className="tick" aria-hidden="true" />
          {label}
        </span>
      </label>
    )
  }

  const roseList = ROSE_COLORS.map((c) => ({ id: c.id, fill: c.hex, label: options.roseColors[c.id] }))
  const paperList = PAPERS.map((p) => ({ id: p.id, fill: p.clear ? 'linear-gradient(135deg, #fff 0 30%, #cfc8c2 50%, #fff 70%)' : p.fill, edge: p.edge, label: options.papers[p.id] }))
  const ribbonList = RIBBON_COLORS.map((r) => ({ id: r.id, fill: r.hex, label: options.ribbonColors[r.id] }))
  const pickColor1 = (id: string) => {
    const color1 = id as Design['color1']
    update({ ...design, color1, color2: design.color2 === color1 ? null : design.color2 })
  }

  return (
    <dialog
      ref={dialogRef}
      className="designer-dialog"
      aria-labelledby="designer-heading"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) dialogRef.current?.close()
      }}
    >
      <div className="designer-head">
        <h2 id="designer-heading">{d.title}</h2>
        <button type="button" className="icon-button" onClick={() => dialogRef.current?.close()} aria-label={d.close}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="designer-body">
        <div className="designer-stage">
          <div className="designer-canvas-wrap">
            <canvas
              ref={canvasRef}
              className="designer-canvas"
              tabIndex={0}
              role="img"
              aria-label={d.canvasAria}
              onPointerDown={pointerDown}
              onPointerMove={pointerMove}
              onPointerUp={pointerUp}
              onPointerCancel={pointerUp}
              onKeyDown={keyTurn}
            />
            {(loading || fallback) && (
              <div className="designer-drawing">
                <img src={baseProduct?.photo ?? '/hero-roses.webp'} alt={baseProduct ? t.names[baseProduct.id] : ''} />
                <p className={fallback ? 'designer-loading designer-fallback' : 'designer-loading'} role="status">
                  {fallback ? d.webglFallback : d.loading}
                </p>
              </div>
            )}
          </div>
          <p className="designer-note">{d.illustrationNote}</p>
          <p className="sr-only" aria-live="polite" aria-atomic="true">{designSummary(design, lang)}</p>
        </div>

        <div className="designer-choices">
          <fieldset className="designer-group">
            <legend>{d.startLabel}</legend>
            <div className="start-strip">
              <button
                type="button"
                className={design.start === 'awal' ? 'start-chip active' : 'start-chip'}
                aria-pressed={design.start === 'awal'}
                onClick={() => chooseStart('awal')}
              >
                <span className="start-empty" aria-hidden="true">+</span>
                <span>{d.fromScratch}</span>
              </button>
              {products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  className={design.start === product.id ? 'start-chip active' : 'start-chip'}
                  aria-label={`${d.startLabel} ${t.names[product.id]}`}
                  aria-pressed={design.start === product.id}
                  onClick={() => chooseStart(product.id)}
                >
                  <img src={product.photo} alt="" width={56} height={56} loading="lazy" decoding="async" />
                  <span>{t.names[product.id]}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="designer-group">
            <legend>{d.color1Label}: <span>{options.roseColors[design.color1]}</span></legend>
            {swatches('rose-color-1', roseList, design.color1, pickColor1)}
            {!second && (
              <button type="button" className="button small" onClick={() => setSecond(true)}>
                {d.addSecond}
              </button>
            )}
          </fieldset>

          {second && (
            <fieldset className="designer-group">
              <legend>{d.color2Label}: <span>{design.color2 ? options.roseColors[design.color2] : d.color2None}</span></legend>
              {swatches('rose-color-2', roseList, design.color2, (id) => update({ ...design, color2: id as Design['color1'] }), design.color1)}
              <button
                type="button"
                className="button small"
                onClick={() => {
                  setSecond(false)
                  update({ ...design, color2: null })
                }}
              >
                {d.color2None}
              </button>
            </fieldset>
          )}

          <fieldset className="designer-group">
            <legend>{d.stemsLabel}</legend>
            <div className="chip-row">
              {[...STEM_CHOICES, MAX_STEMS].map((n) => choice('stem-count', String(n), design.stems === n, () => update({ ...design, stems: n })))}
            </div>
            <div className="field number-field">
              <label htmlFor="designer-stems">{d.stemsFreeLabel}</label>
              <input
                id="designer-stems"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={stemsDraft ?? String(design.stems)}
                onChange={(e) => {
                  const typed = e.target.value.replace(/\D/g, '').slice(0, 2)
                  setStemsDraft(typed)
                  if (Number(typed) >= 1) update({ ...design, stems: clampStems(typed) })
                }}
                onBlur={() => setStemsDraft(null)}
              />
            </div>
          </fieldset>

          <fieldset className="designer-group">
            <legend>{d.paperLabel}: <span>{options.papers[design.paper]}</span></legend>
            {swatches('paper', paperList, design.paper, (id) => update({ ...design, paper: id as PaperId }))}
          </fieldset>

          <fieldset className="designer-group">
            <legend>{d.ribbonLabel}: <span>{options.ribbonColors[design.ribbonColor]}</span></legend>
            {swatches('ribbon-color', ribbonList, design.ribbonColor, (id) => update({ ...design, ribbonColor: id as RibbonColorId }))}
            <div className="field">
              <label htmlFor="designer-ribbon-text">{d.ribbonTextLabel}</label>
              <input id="designer-ribbon-text" type="text" maxLength={24} value={ribbonText} onChange={(e) => setRibbonText(e.target.value)} />
            </div>
          </fieldset>

          <fieldset className="designer-group">
            <legend>{d.glitterLabel}</legend>
            <div className="chip-row">
              {choice('glitter', d.glitterYes, design.glitter, () => update({ ...design, glitter: true }))}
              {choice('glitter', d.glitterNo, !design.glitter, () => update({ ...design, glitter: false }))}
            </div>
          </fieldset>

          <fieldset className="designer-group">
            <legend>{d.extrasLabel}</legend>
            <div className="chip-row">
              {EXTRAS.map((x) => choice(`extra-${x.id}`, options.extras[x.id], design.extras.includes(x.id), () => toggleExtra(x.id), 'checkbox'))}
            </div>
            {hasDetailExtra && <p className="designer-hint">{d.detailOnWhatsApp}</p>}
          </fieldset>

          <div className="field">
            <label htmlFor="designer-special">{d.specialLabel}</label>
            <textarea
              id="designer-special"
              rows={3}
              maxLength={300}
              placeholder={d.specialPlaceholder}
              value={specialRequest}
              onChange={(e) => setSpecialRequest(e.target.value)}
            />
          </div>

          <div className="designer-actions-row">
            <button type="button" className="button" onClick={() => {
              const next = surpriseDesign()
              setSecond(next.color2 !== null)
              setDesign(next)
              setRibbonText('')
              controllerRef.current?.update(next, '')
              scheduleLoop()
            }}>
              {d.surprise}
            </button>
            <button type="button" className="button text" onClick={() => {
              const next = design.start === 'awal'
                ? { ...defaultDesign }
                : (() => {
                    const preset = presetForProduct(design.start)
                    return preset ? designFromPreset(design.start, preset) : { ...defaultDesign }
                  })()
              setSecond(next.color2 !== null)
              setDesign(next)
              setRibbonText('')
              setSpecialRequest('')
              controllerRef.current?.update(next, '')
              scheduleLoop()
            }}>
              {d.reset}
            </button>
          </div>
        </div>
      </div>

      <div className="designer-footer">
        <div className="designer-price">
          {baseProduct && (
            <p className="designer-base-price">
              <span>{d.catalogPrice}</span>
              <Price price={baseProduct.price} t={t} />
            </p>
          )}
          <p className="designer-price-note">{d.priceConfirm}</p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={(e) => onOrder({
            title: d.dialogTitle,
            summary: designSummary(design, lang),
            price: baseProduct?.price,
            priceLabel: d.catalogPrice,
            priceNote: d.priceConfirm,
            buildMessage: (fields) => buildDesignerOrderMessage({
              ...fields,
              prefix: t.messagePrefix,
              design,
              ribbonText,
              specialRequest,
            }),
          }, e.currentTarget)}
        >
          {d.order}
        </button>
      </div>
    </dialog>
  )
}

