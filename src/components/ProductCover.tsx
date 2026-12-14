import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { formatMoney } from '../lib/format'
import { usePhotoTone } from '../lib/photoTone'
import { canOrder } from '../lib/catalog/stock'
import { useStore } from '../state/StoreContext'
import { useCatalog } from '../state/CatalogContext'
import { useResolvedSrc } from './ProductImage'

/** Acento sacado del color del propio zapato: el mismo matiz, en tono de tinta. */
function shoeAccent(swatch: string, lightPage: boolean) {
  const m = swatch.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  if (!m) return undefined
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  const h = d === 0 ? 30 : max === r ? ((g - b) / d + 6) % 6 * 60 : max === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60
  const s = Math.max(0.32, Math.min(0.6, d / (1 - Math.abs(max + min - 1) || 1)))
  return lightPage ? `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% 32%)` : `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% 78%)`
}

/**
 * Portada exclusiva de una pieza: #/pieza/<producto>/<color>.
 * Toda la página toma el color del fondo de la foto; el acento sale del color
 * del zapato; el texto va pegado a la imagen y los zapatos son el botón.
 */
export function ProductCover({ route, home }: { route: string; home?: boolean }) {
  const [, , productId, colorId] = route.split('/')
  const ref = useRef<HTMLElement>(null)
  // En el inicio, la paleta solo manda mientras la portada está a la vista; más abajo vuelve la playa.
  const [inView, setInView] = useState(true)
  useEffect(() => {
    if (!home || !ref.current) return
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio > 0.35), { threshold: [0, 0.35, 0.6, 1] })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [home])
  const { catalog, categoryOf } = useCatalog()
  const { openProduct } = useStore()
  const product = catalog.find((p) => p.id === productId)
  const color = product?.colors.find((c) => c.id === colorId) ?? product?.colors[0]
  const photo = color?.images[0] ?? ''
  const url = useResolvedSrc(photo) ?? undefined
  const tone = usePhotoTone(url)
  const light = tone?.vars.colorScheme === 'light'
  const accent = color ? shoeAccent(color.swatch, light) : undefined

  // La paleta se aplica a toda la página (también al menú y a la ficha) mientras se ve la portada.
  useEffect(() => {
    if (!tone || !inView) return
    const root = document.documentElement
    const vars = { ...tone.vars, ...(accent ? { ['--color-ambar' as string]: accent, ['--color-bahia' as string]: accent } : {}) } as Record<string, string>
    const keys = Object.keys(vars).filter((k) => k.startsWith('--'))
    keys.forEach((k) => root.style.setProperty(k, vars[k]))
    root.style.setProperty('--halo', 'transparent')
    return () => {
      keys.forEach((k) => root.style.removeProperty(k))
      root.style.removeProperty('--halo')
    }
  }, [tone, accent, inView])

  if (!product || !color) {
    return (
      <main className="mx-auto flex min-h-[100svh] max-w-xl flex-col justify-center px-6">
        <p className="font-serif text-2xl italic">Esta pieza no está en el catálogo.</p>
        <a href="#/" className="link mt-8">Volver a la tienda <span className="arrow">→</span></a>
      </main>
    )
  }

  const Wrap = (home ? 'div' : 'main') as 'main'
  const open = () => openProduct(product.id, color.id)
  const category = categoryOf(product.category)
  const orderable = canOrder(product)
  const ink: CSSProperties = { color: 'var(--color-hueso)' }

  return (
    <Wrap ref={ref} className={`relative min-h-[100svh] ${home ? 'pb-24' : ''}`} style={ink}>
      {/* El fondo de la foto se extiende a toda la página (en el inicio, a toda la portada, y se funde con la playa al bajar) */}
      <div
        className={`${home ? 'absolute' : 'fixed'} inset-0 transition-colors duration-1000`}
        style={{
          background: tone?.bg ?? color?.swatch ?? 'var(--color-carbon)',
          ...(home ? { maskImage: 'linear-gradient(to bottom, black 88%, transparent)', WebkitMaskImage: 'linear-gradient(to bottom, black 88%, transparent)' } : {}),
        }}
        aria-hidden
      />
      <div className={`pointer-events-none ${home ? 'absolute' : 'fixed'} inset-0 bg-[radial-gradient(70%_60%_at_62%_50%,rgb(255_255_255/0.22),transparent_70%)]`} aria-hidden />

      <section
        className="relative mx-auto grid min-h-[100svh] max-w-[1240px] grid-cols-1 items-center px-5 pt-24 pb-14 sm:px-10 lg:grid-cols-12 lg:pt-20 lg:pb-10"
        aria-labelledby="cover-title"
        style={{ opacity: tone ? 1 : 0, transition: 'opacity 0.9s var(--ease-expo)' }}
      >
        {/* Los zapatos son el botón */}
        <button
          type="button"
          onClick={open}
          className="cover-shoes group relative order-1 mx-auto block w-full max-w-[560px] lg:order-2 lg:col-span-7 lg:-ml-6 lg:max-w-none"
          aria-label={`${product.name} ${color.name}. ${orderable ? 'Elegir talla y añadir a la bolsa' : 'Agotado'}`}
        >
          {url && (
            <img
              src={url}
              alt=""
              className="soft-photo photo-melt mx-auto max-h-[64vh] w-auto max-w-full object-contain lg:max-h-[78vh]"
            />
          )}
          <span className="mt-1 block text-center font-sans text-[0.7rem] font-semibold tracking-[0.18em] uppercase opacity-70 transition-opacity group-hover:opacity-100">
            Toca los zapatos para elegir tu talla
          </span>
        </button>

        <div className="relative order-2 mt-6 max-w-md lg:order-1 lg:col-span-5 lg:mt-0 lg:justify-self-end lg:pr-2 lg:text-right">
          <p className="font-sans text-[0.72rem] font-semibold tracking-[0.2em] uppercase" style={{ color: 'var(--color-lino)' }}>
            Pieza de portada · {category?.name}
          </p>
          <h1 id="cover-title" className="mt-5 text-[2.9rem] leading-[0.95] sm:text-[4rem] xl:text-[4.8rem]">
            {product.name.split(' ')[0]}
            <br />
            <em className="text-ambar italic">{product.name.split(' ').slice(1).join(' ') || color.name}</em>
          </h1>
          <p className="mt-5 font-serif text-xl italic" style={{ color: 'var(--color-arena)' }}>
            {product.tagline} · {color.name.toLowerCase()}
          </p>
          <p className="mt-5 leading-[1.65] lg:ml-auto lg:max-w-[36ch]" style={{ color: 'var(--color-arena)' }}>
            {product.description}
          </p>
          <p className="mt-7 font-serif text-[1.6rem] tabular-nums text-ambar">{formatMoney(product.price)}</p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 lg:justify-end">
            <button onClick={open} disabled={!orderable} className="link disabled:opacity-40">
              {orderable ? 'Elegir talla & añadir' : 'Agotado'} <span className="arrow">→</span>
            </button>
            {product.colors.length > 1 && (
              <span className="flex gap-2" aria-label="Otros colores">
                {product.colors.map((c) => (
                  <a
                    key={c.id}
                    href={`#/pieza/${product.id}/${c.id}`}
                    title={c.name}
                    aria-label={`Ver en ${c.name}`}
                    aria-current={c.id === color.id}
                    className={`grid h-7 w-7 place-items-center rounded-full border ${c.id === color.id ? 'border-current' : 'border-transparent'}`}
                  >
                    <span className="h-4 w-4 rounded-full ring-1 ring-black/10" style={{ background: c.swatch }} />
                  </a>
                ))}
              </span>
            )}
          </div>
          <a href={home ? '#coleccion' : '#/'} className="mt-10 inline-block font-sans text-[0.7rem] font-semibold tracking-[0.18em] uppercase opacity-70 hover:opacity-100">
            {home ? 'Ver toda la colección ↓' : '← Toda la colección'}
          </a>
        </div>
      </section>
    </Wrap>
  )
}
