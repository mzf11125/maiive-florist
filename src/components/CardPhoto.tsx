import { useEffect, useRef, useState } from 'react'

// Native lazy loading starts more than a screen early, which is too much for a phone's first load.
export function CardPhoto({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLImageElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (near || !el) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true)
      },
      { rootMargin: '200px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [near])

  return (
    <>
      <img
        ref={ref}
        data-lazy=""
        src={near ? src : undefined}
        alt={alt}
        width={440}
        height={440}
        loading="lazy"
        decoding="async"
      />
      <noscript>
        <img src={src} alt={alt} width={440} height={440} loading="lazy" />
      </noscript>
    </>
  )
}
