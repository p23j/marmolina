import { useEffect, useRef, useState } from 'react'
import { formatMoney } from '../lib/format'
import { useStore } from '../state/StoreContext'
import { useCatalog } from '../state/CatalogContext'
import { scrollToId } from './Header'

/**
 * Portada editorial del inicio: la pieza sobre un pedestal, en sala oscura con
 * luz cálida. Fondo, pedestal, arcos y brillo son CSS/SVG; el zapato es la foto
 * real (recorte) y es el botón que abre la ficha.
 */

/** Paleta de la portada: espresso, crema del zapato, yute y oro suave. */
const palette: Record<string, string> = {
  '--color-hueso': '#f1e8d8',
  '--color-arena': '#d6c7ad',
  '--color-lino': '#a8977c',
  '--color-ambar': '#d2ad72',
  '--color-bahia': '#d2ad72',
  '--mist': '#171310',
  '--halo': 'transparent',
}

const values = [
  { title: 'Hecho a mano', text: 'Yute trenzado vuelta a vuelta', icon: 'M6 18c3-7 9-7 12 0M8 13c2-4 6-4 8 0M10 8.5c1-2 3-2 4 0' },
  { title: 'Lazo largo', text: 'Se anuda a tu medida', icon: 'M12 12c-3-4-7-4-7-1s4 3 7 1c3 2 7 2 7-1s-4-3-7 1m0 0-3 7m3-7 3 7' },
  { title: 'Todo el día', text: 'Plantilla suave y liviana', icon: 'M5 15c3 3 11 3 14 0M7 11h10M12 4v7' },
]

export function HomeCover({ productId, colorId, shoe }: { productId: string; colorId: string; shoe: string }) {
  const { catalog } = useCatalog()
  const { openProduct } = useStore()
  const product = catalog.find((p) => p.id === productId)
  const color = product?.colors.find((c) => c.id === colorId) ?? product?.colors[0]
  const ref = useRef<HTMLElement>(null)
  const [inView, setInView] = useState(true)
  const [ready, setReady] = useState(false)

  // Mientras la portada está a la vista, el menú de arriba toma su paleta.
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio > 0.3), { threshold: [0, 0.3, 0.6, 1] })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!inView) return
    const root = document.documentElement
    Object.entries(palette).forEach(([k, v]) => root.style.setProperty(k, v))
    return () => Object.keys(palette).forEach((k) => root.style.removeProperty(k))
  }, [inView])

  if (!product || !color) return null
  const open = () => openProduct(product.id, color.id)
  const [first, ...rest] = product.name.split(' ')

  return (
    <section ref={ref} className="hc relative isolate overflow-hidden" aria-labelledby="hc-title" style={palette}>
      {/* Sala: fondo cálido, arcos dorados y luz sobre el pedestal */}
      <div className="hc-room absolute inset-0 -z-10" aria-hidden>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="hc-light" cx="68%" cy="46%" r="42%">
              <stop offset="0" stopColor="#f3dcb2" stopOpacity="0.32" />
              <stop offset="1" stopColor="#f3dcb2" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="hc-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e9cf9c" />
              <stop offset="0.5" stopColor="#b88a4e" />
              <stop offset="1" stopColor="#e9cf9c" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <circle className="max-lg:hidden" cx="1010" cy="380" r="330" fill="#2a231d" />
          <circle className="max-lg:hidden" cx="1010" cy="380" r="352" fill="none" stroke="url(#hc-gold)" strokeWidth="2" opacity="0.75" />
          <circle cx="1300" cy="80" r="190" fill="#e4d3b8" opacity="0.07" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx="40" cy="900" r={150 + i * 26} fill="none" stroke="#d2ad72" strokeOpacity={0.28 - i * 0.035} strokeWidth="1" />
          ))}
          <rect width="1440" height="900" fill="url(#hc-light)" />
        </svg>
        <div className="hc-grain absolute inset-0" />
      </div>

      <div className="mx-auto grid min-h-[100svh] max-w-[1320px] grid-cols-1 items-center gap-y-4 px-6 pt-24 pb-12 sm:px-10 lg:grid-cols-12 lg:gap-x-6 lg:px-14 lg:pt-28 lg:pb-16">
        {/* Escenario: pedestal y zapato-botón */}
        <div className={`relative order-1 lg:order-2 lg:col-span-7 ${ready ? 'hc-in' : ''}`}>
          <button type="button" onClick={open} className="hc-stage group relative mx-auto block w-full max-w-[640px]" aria-label={`${product.name} ${color.name}: elegir talla y añadir a la bolsa`}>
            <span className="hc-pedestal" aria-hidden>
              <span className="hc-pedestal-side" />
              <span className="hc-pedestal-top" />
            </span>
            <img src={shoe} alt="" className="hc-shoe" onLoad={() => setReady(true)} />
            <span className="hc-tag" aria-hidden>
              <span className="hc-tag-dot" />
              Tócala · elige tu talla
            </span>
          </button>
        </div>

        {/* Texto */}
        <div className="relative order-2 lg:order-1 lg:col-span-5">
          <p className="hc-rise text-[0.7rem] font-semibold tracking-[0.32em] text-ambar uppercase" style={{ ['--d' as string]: '80ms' }}>
            El arte del yute · {color.name}
          </p>
          <h1 id="hc-title" className="hc-rise mt-5 font-serif text-[3rem] leading-[0.98] tracking-[0.01em] uppercase sm:text-[4.2rem] xl:text-[5rem]" style={{ ['--d' as string]: '160ms' }}>
            {first}
            <br />
            <span className="text-ambar">{rest.join(' ')}</span>
          </h1>
          <p className="hc-rise mt-6 max-w-[38ch] text-[1.02rem] leading-[1.7] text-arena" style={{ ['--d' as string]: '260ms' }}>
            Lona color crudo sobre plataforma de yute trenzado a mano, con un lazo largo que se anuda al tobillo. Ligera para caminar la tarde entera.
          </p>
          <div className="hc-rise mt-9 flex flex-wrap items-center gap-x-7 gap-y-4" style={{ ['--d' as string]: '360ms' }}>
            <button type="button" onClick={open} className="hc-cta">
              Elegir mi talla <span aria-hidden>→</span>
            </button>
            <span className="font-serif text-2xl tabular-nums text-hueso">{formatMoney(product.price)}</span>
          </div>

          <div className="hc-rise mt-10 flex items-center gap-4 text-[0.72rem] tracking-[0.2em] text-lino" style={{ ['--d' as string]: '440ms' }}>
            <span className="text-hueso">01</span>
            <span className="relative h-px w-40 bg-white/15"><span className="absolute inset-y-0 left-0 w-2/5 bg-ambar" /></span>
            <button type="button" onClick={() => scrollToId('coleccion')} className="uppercase hover:text-hueso">
              Ver colección ↓
            </button>
          </div>

          <ul className="hc-rise mt-12 grid max-w-md grid-cols-3 gap-4" style={{ ['--d' as string]: '520ms' }}>
            {values.map((v) => (
              <li key={v.title} className="text-center lg:text-left">
                <svg viewBox="0 0 24 24" className="mx-auto h-6 w-6 text-ambar lg:mx-0" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" aria-hidden>
                  <path d={v.icon} />
                </svg>
                <p className="mt-3 text-[0.62rem] font-semibold tracking-[0.18em] text-hueso uppercase">{v.title}</p>
                <p className="mt-1 text-[0.78rem] leading-snug text-lino">{v.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
