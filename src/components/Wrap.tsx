import { useLayoutEffect, useRef, useState } from 'react'

const EDGE = '#C39A54'
const CX = 230
const CY = 220
const BASE_R = 170
const PHOTO_R = 110
const DEG = Math.PI / 180

// 11 wide shallow points per sheet, straight edges, up to 3.5 percent unevenness.
function paperPoints(outer: number, rotation: number): Array<[number, number]> {
  return Array.from({ length: 22 }, (_, i) => {
    const angle = (i * Math.PI) / 11 + rotation
    const uneven = 1 + 0.035 * Math.sin(i * 1.9 + rotation * 11)
    const radius = (i % 2 === 0 ? outer : outer * 0.86) * uneven
    return [CX + Math.cos(angle) * radius, CY + Math.sin(angle) * radius]
  })
}

function paperPath(outer: number, rotation: number): string {
  return `M${paperPoints(outer, rotation).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`
}

// Opaque shades from back to front, so nothing shows through from behind.
const sheets = [
  { scale: 1, rotation: -11 * DEG, fill: '#6A5A59' },
  { scale: 0.94, rotation: 0, fill: '#443739' },
  { scale: 0.88, rotation: 11 * DEG, fill: '#1C1718' },
]

// Creases running from the roses out to each point of the front sheet.
const creases = paperPoints(BASE_R * 0.88, 11 * DEG)
  .filter((_, i) => i % 2 === 0)
  .map(([x, y], i) => {
    const bend = i % 2 === 0 ? 7 : -7
    const mx = (CX + x) / 2 + ((y - CY) / BASE_R) * bend
    const my = (CY + y) / 2 - ((x - CX) / BASE_R) * bend
    return `M${CX} ${CY} Q${mx.toFixed(1)} ${my.toFixed(1)} ${(CX + (x - CX) * 0.93).toFixed(1)} ${(CY + (y - CY) * 0.93).toFixed(1)}`
  })
  .join(' ')

// Soft scalloped outline for the roses, so the photo does not end in a hard circle.
const roses = (() => {
  const n = 17
  const at = (i: number, r: number) => {
    const a = (i / n) * Math.PI * 2
    return `${(CX + Math.cos(a) * r).toFixed(1)} ${(CY + Math.sin(a) * r).toFixed(1)}`
  }
  let d = `M${at(0, PHOTO_R - 3)}`
  for (let i = 0; i < n; i++) d += ` Q${at(i + 0.5, PHOTO_R + 9 + 3 * Math.sin(i * 4.3))} ${at(i + 1, PHOTO_R - 3)}`
  return `${d} Z`
})()

// Small fixed sprigs of baby's breath tucked around the roses.
const noise = (n: number) => {
  const v = Math.sin(n * 91.7) * 4375.85
  return v - Math.floor(v)
}
const sprigs = Array.from({ length: 9 }, (_, s) => {
  const angle = ((s + noise(s) * 0.6) / 9) * Math.PI * 2
  const base = PHOTO_R + 3 + noise(s + 40) * 6
  const x = CX + Math.cos(angle) * base
  const y = CY + Math.sin(angle) * base
  const buds = Array.from({ length: 3 + Math.floor(noise(s + 80) * 4) }, (_, i) => {
    const spread = angle + (noise(s * 7 + i) - 0.5) * 1.6
    const length = 3 + noise(s * 11 + i) * 13
    return {
      x: (x + Math.cos(spread) * length).toFixed(1),
      y: (y + Math.sin(spread) * length).toFixed(1),
      r: (0.9 + noise(s * 13 + i) * 1.7).toFixed(1),
    }
  })
  return { x: x.toFixed(1), y: y.toFixed(1), buds }
})

type WrapProps = { photo: string; alt: string; sampleText: string; ribbonText?: string }

export function Wrap({ photo, alt, sampleText, ribbonText = '' }: WrapProps) {
  const bandText = ribbonText.trim() || sampleText
  const baseSize = bandText.length > 16 ? 22 : bandText.length > 11 ? 25 : 28
  const [scale, setScale] = useState(1)
  const textRef = useRef<SVGTextElement>(null)

  // Shrink the script so even 24 characters stay inside the satin band.
  useLayoutEffect(() => {
    let cancelled = false
    function fit() {
      const el = textRef.current
      if (!el) return
      const current = Number(el.getAttribute('font-size')) || baseSize
      const widthAtBase = el.getComputedTextLength() * (baseSize / current)
      if (widthAtBase > 0) setScale(Math.min(1, (152 / widthAtBase) * 0.96))
    }
    fit()
    document.fonts?.ready.then(() => {
      if (!cancelled) fit()
    })
    return () => {
      cancelled = true
    }
  }, [bandText, baseSize])

  return (
    <svg className="wrap" viewBox="48 40 364 510" role="img" aria-label={alt}>
      <title>{alt}</title>
      <defs>
        <clipPath id="wrap-roses">
          <path d={roses} />
        </clipPath>
        <linearGradient id="satin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A1529" />
          <stop offset="0.35" stopColor="#B02E43" />
          <stop offset="0.65" stopColor="#9B1B30" />
          <stop offset="1" stopColor="#7D1425" />
        </linearGradient>
      </defs>

      {/* Gathered paper skirt under the bouquet */}
      <path d="M176 330 L284 330 L257 414 L275 450 L230 437 L185 450 L203 414 Z" fill="#2A2224" stroke={EDGE} strokeWidth="1.1" />
      <path
        d="M203 340 L214 415 L204 442 M230 345 L230 436 M257 340 L246 415 L256 442"
        fill="none"
        stroke={EDGE}
        strokeOpacity="0.45"
        strokeWidth="0.8"
      />

      {sheets.map((sheet) => (
        <path
          key={sheet.fill}
          d={paperPath(BASE_R * sheet.scale, sheet.rotation)}
          fill={sheet.fill}
          stroke={EDGE}
          strokeWidth="1.3"
        />
      ))}
      <path d={paperPath(BASE_R * 0.88 - 5, 11 * DEG)} fill="none" stroke={EDGE} strokeOpacity="0.7" strokeWidth="0.7" />
      <path d={creases} fill="none" stroke="#FBF6F1" strokeOpacity="0.13" strokeWidth="1" />

      {/* 600 px photo, roses centred at 295,300. The scallop keeps a radius of about 285 px, so no pavement shows. */}
      <image
        href={photo}
        x="111"
        y="99"
        width="242"
        height="242"
        preserveAspectRatio="xMidYMid slice"
        clipPath="url(#wrap-roses)"
      />

      <g>
        {sprigs.map((sprig, s) => (
          <g key={s}>
            <path
              d={sprig.buds.map((b) => `M${sprig.x} ${sprig.y} L${b.x} ${b.y}`).join(' ')}
              stroke="#E9DFD2"
              strokeOpacity="0.45"
              strokeWidth="0.6"
              fill="none"
            />
            {sprig.buds.map((b, i) => (
              <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#FBF6F1" />
            ))}
          </g>
        ))}
      </g>

      {/* Printed satin ribbon band on the lower third */}
      <g transform="translate(0 14) rotate(5 230 290)">
        <path d="M135 273 Q230 268 325 273 L315 290 L325 308 Q230 303 135 308 L145 290 Z" fill="url(#satin)" />
        <path d="M143 275.5 Q230 271 317 275.5 M143 304.5 Q230 300 317 304.5" fill="none" stroke="#E2C07E" strokeOpacity="0.8" strokeWidth="0.7" />
        <text
          ref={textRef}
          x="230"
          y="296"
          textAnchor="middle"
          fill="#FBF6F1"
          fontFamily="'WindSong', cursive"
          fontSize={(baseSize * scale).toFixed(1)}
        >
          {bandText}
        </text>
      </g>

      {/* Satin bow with two flowing tails */}
      <g className="tails">
        <path d="M224 424 C216 456 232 470 212 494 C196 512 195 524 190 540 L188 526 L175 532 C180 512 186 500 201 484 C216 466 206 452 216 424 Z" fill="#9B1B30" />
        <path d="M236 424 C246 452 232 470 250 492 C265 510 272 520 290 528 L277 530 L279 542 C262 533 252 521 238 503 C220 480 234 458 226 428 Z" fill="#8A1529" />
        <path d="M220 432 C214 456 226 470 207 491 C193 507 188 516 184 527 M234 436 C240 456 230 470 244 493 C255 510 266 521 278 527" fill="none" stroke="#C24A5C" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <path d="M224 418 C206 396 180 399 182 415 C184 431 207 434 224 424 Z" fill="url(#satin)" />
      <path d="M236 418 C254 396 280 399 278 415 C276 431 253 434 236 424 Z" fill="url(#satin)" />
      <path d="M188 414 C198 420 210 421 222 420 M272 414 C262 420 250 421 238 420" fill="none" stroke="#C24A5C" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="220" y="412" width="20" height="17" rx="6" fill="#7D1425" />
    </svg>
  )
}
