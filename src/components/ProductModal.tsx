import { useEffect, useRef, useState } from 'react'
import type { Product } from '../data/products'
import { useDialogFocus, usePresence, useScrollLock } from '../hooks/ui'
import { formatMoney } from '../lib/format'
import { useStore } from '../state/StoreContext'
import { useCatalog } from '../state/CatalogContext'
import { ProductImage, useResolvedSrc } from './ProductImage'
import { usePhotoTone } from '../lib/photoTone'
import { canOrder, LOW_STOCK, stockOf, tracksStock } from '../lib/catalog/stock'

/** Lámina de detalle: pantalla completa, galería a la izquierda, selección a la derecha. */
export function ProductModal() {
  const { productId, openProduct } = useStore()
  const { catalog } = useCatalog()
  const product = catalog.find((p) => p.id === productId) ?? null
  const [last, setLast] = useState<Product | null>(product)
  if (product && product !== last) setLast(product)
  const { mounted, visible } = usePresence(!!product, 700)
  useScrollLock(!!product)
  const close = () => openProduct(null)
  const ref = useDialogFocus(!!product, close)
  const shown = product ?? last
  // La ficha toma el color del fondo de la foto que se está viendo.
  const [photoSrc, setPhotoSrc] = useState<string>('')
  const tone = usePhotoTone(useResolvedSrc(photoSrc) ?? undefined)
  if (!mounted || !shown) return null

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <div className={`absolute inset-0 bg-(--scrim) backdrop-blur-[3px] transition-opacity duration-700 ease-expo ${visible ? 'opacity-100' : 'opacity-0'}`} onClick={close} />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pm-title"
        style={tone ? { ...tone.vars, backgroundColor: tone.bg, transition: 'transform 0.7s var(--ease-expo), background-color 0.9s ease' } : undefined}
        className={`absolute inset-x-0 top-6 bottom-0 ${tone ? 'photo-panel' : 'sand-panel'} flex flex-col overflow-hidden outline-none transition-transform duration-700 ease-expo lg:inset-y-0 lg:top-0 lg:left-auto lg:w-[min(1180px,94vw)] ${
          visible ? 'translate-y-0 lg:translate-x-0' : 'translate-y-full lg:translate-x-full lg:translate-y-0'
        }`}
      >
        <button onClick={close} className="cta-quiet ink-halo absolute top-4 right-5 z-20 px-3 text-hueso! sm:top-6 sm:right-8" aria-label="Cerrar">
          Cerrar <span aria-hidden>✕</span>
        </button>
        <Detail key={shown.id} product={shown} visible={visible} onAdded={close} onPhoto={setPhotoSrc} />
      </div>
    </div>
  )
}

function Detail({ product, visible, onAdded, onPhoto }: { product: Product; visible: boolean; onAdded: () => void; onPhoto: (src: string) => void }) {
  const { addLine, notify, cart, productColor } = useStore()
  const [colorIdx, setColorIdx] = useState(() => Math.max(0, product.colors.findIndex((c) => c.id === productColor)))
  const [photo, setPhoto] = useState(0)
  const { catalog, categoryOf, collectionOf, ambienteOf } = useCatalog()
  // Unidades que aún se pueden pedir por talla: stock menos lo que ya está en la bolsa.
  const left = (s: string) => stockOf(product, s) - cart.filter((l) => l.productId === product.id && l.size === s).reduce((n, l) => n + l.quantity, 0)
  const orderable = canOrder(product)
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 && left(product.sizes[0]) > 0 ? product.sizes[0] : null)
  const maxQty = size ? Math.max(1, Math.min(99, left(size))) : 99
  const sizeOut = !!size && left(size) <= 0
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')
  const [showNote, setShowNote] = useState(false)
  const [sizeHint, setSizeHint] = useState(false)
  const [added, setAdded] = useState(false)
  const sizesRef = useRef<HTMLDivElement>(null)

  const color = product.colors[colorIdx] ?? { id: 'unico', name: 'Único', swatch: 'transparent', images: [] }
  const images = color.images
  const category = categoryOf(product.category)
  const pieceNumber = String(catalog.findIndex((p) => p.id === product.id) + 1).padStart(2, '0')

  useEffect(() => setPhoto(0), [colorIdx])
  const current = images[photo] ?? images[0] ?? ''
  useEffect(() => onPhoto(current), [current, onPhoto])

  const add = () => {
    if (added) return
    if (!size) {
      setSizeHint(true)
      sizesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (left(size) < qty) {
      notify(left(size) > 0 ? `${left(size) === 1 ? "Solo queda 1" : `Solo quedan ${left(size)}`} en talla ${size}` : `La talla ${size} está agotada`)
      return
    }
    addLine({
      productId: product.id,
      name: product.name,
      colorId: color.id,
      colorName: color.name,
      size,
      quantity: qty,
      unitPrice: product.price,
      image: images[0] ?? '',
      note: note.trim() || undefined,
      category: category?.name,
      collection: collectionOf(product.collection)?.name,
      ambiente: ambienteOf(product) === 'playa' ? 'Playa' : 'Atardecer',
    })
    setAdded(true)
    notify(`${product.name} · ${color.name} · talla ${size} — en tu bolsa`)
    window.setTimeout(onAdded, 750)
  }

  // Escalonado del contenido al abrir
  const st = (i: number) => ({
    transition: 'opacity 0.9s var(--ease-expo), transform 0.9s var(--ease-expo)',
    transitionDelay: `${200 + i * 60}ms`,
    opacity: visible ? 1 : 0,
    transform: visible ? 'none' : 'translateY(16px)',
  })

  return (
    <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
      {/* Galería: la foto completa, con su fondo, disuelta en el color de la ficha */}
      <div className="relative flex flex-col justify-center lg:col-span-6 xl:col-span-7 lg:h-full lg:overflow-y-auto">
        <div className="relative px-4 pt-12 pb-2 sm:px-10 lg:px-10 lg:py-14">
          <div className="relative grid min-h-[44vh] place-items-center lg:min-h-[min(74vh,760px)]">
            {images.map((src, i) => (
              <span
                key={src}
                aria-hidden={i !== photo}
                className={`col-start-1 row-start-1 grid place-items-center transition-[opacity,transform] duration-1000 ease-expo ${
                  i === photo ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
                }`}
              >
                <ProductImage
                  src={src}
                  full
                  eager={i === photo}
                  alt={i === photo ? `${product.name} ${color.name}, foto ${i + 1} de ${images.length}` : ''}
                  className="photo-melt max-h-[44vh] w-auto max-w-full object-contain lg:max-h-[min(74vh,760px)]"
                />
              </span>
            ))}
          </div>
          <div className="mt-6 flex items-end justify-between gap-4">
            <p className="label text-lino!">
              Nº {pieceNumber} · Ángulo {String(photo + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
            </p>
            {images.length > 1 && (
              <div className="flex gap-4">
                {images.map((src, i) => (
                  <button
                    key={src}
                    onClick={() => setPhoto(i)}
                    className={`w-16 transition-[opacity,transform] duration-500 ${i === photo ? 'opacity-100' : 'opacity-45 hover:opacity-90'}`}
                    aria-label={`Ver ángulo ${i + 1}`}
                    aria-current={i === photo}
                  >
                    <ProductImage src={src} full alt="" className="photo-melt mx-auto h-14 w-full object-contain" />
                    <span className={`mx-auto mt-1 block h-px bg-ambar transition-[width] duration-500 ${i === photo ? 'w-full' : 'w-0'}`} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Selección */}
      <div className="flex flex-col overflow-x-hidden px-5 pt-6 sm:px-10 lg:col-span-6 lg:overflow-y-auto lg:px-10 lg:pt-24 xl:col-span-5">
        <p className="label" style={st(0)}>{category?.name}</p>
        <h2 id="pm-title" className="mt-5 font-sans text-[1.35rem] leading-tight font-semibold tracking-[0.1em] uppercase sm:text-[1.9rem]" style={st(1)}>
          {product.name}
        </h2>
        <p className="mt-3 font-serif text-xl text-arena italic" style={st(2)}>{product.tagline}</p>
        <p className="mt-6 text-[1.15rem] tracking-[0.04em] text-ambar tabular-nums" style={st(3)}>{formatMoney(product.price)}</p>
        <p className="mt-6 max-w-[42ch] text-arena" style={st(4)}>{product.description}</p>
        <a href={`#/pieza/${product.id}/${color.id}`} className="cta-quiet mt-4 self-start" style={st(4)}>
          Ver portada de esta pieza <span aria-hidden>→</span>
        </a>

        <div className="mt-10" style={st(5)}>
          <p className="label">
            Color <span className="ml-3 font-serif text-base tracking-normal text-hueso normal-case italic">{color.name}</span>
          </p>
          <div className="mt-4 flex flex-wrap gap-4" role="radiogroup" aria-label="Color">
            {product.colors.map((c, i) => (
              <button
                key={c.id}
                role="radio"
                aria-checked={i === colorIdx}
                aria-label={c.name}
                title={c.name}
                onClick={() => setColorIdx(i)}
                className={`grid h-11 w-11 place-items-center rounded-full border transition-colors duration-500 ${i === colorIdx ? 'border-hueso' : 'border-transparent hover:border-filete-fuerte'}`}
              >
                <span className="h-7 w-7 rounded-full ring-1 ring-hueso/15" style={{ background: c.swatch }} />
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 scroll-mt-24" ref={sizesRef} style={st(6)}>
          <div className="flex items-baseline justify-between">
            <p className="label">
              Talla {size && <span className="ml-3 font-serif text-base tracking-normal text-hueso normal-case italic">{size}</span>}
            </p>
            {sizeHint && !size && <p className="text-sm text-alerta" role="alert">Elige tu talla</p>}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1" role="radiogroup" aria-label="Talla">
            {product.sizes.map((s) => {
              const n = left(s)
              const out = n <= 0
              const low = !out && tracksStock(product) && n <= LOW_STOCK
              return (
                <button
                  key={s}
                  role="radio"
                  aria-checked={size === s}
                  aria-disabled={out}
                  aria-label={out ? `Talla ${s}, agotada` : low ? `Talla ${s}, quedan ${n}` : `Talla ${s}`}
                  onClick={() => {
                    if (out) return
                    setSize(s)
                    setQty((q) => Math.min(q, Math.max(1, n)))
                    setSizeHint(false)
                  }}
                  className={`relative flex h-14 min-w-11 flex-col items-center justify-center font-serif text-xl tabular-nums transition-colors duration-300 ${
                    out ? 'cursor-not-allowed text-lino/45 line-through decoration-1' : size === s ? 'text-hueso' : `${sizeHint ? 'text-alerta' : 'text-lino'} hover:text-hueso`
                  }`}
                >
                  {s}
                  {(out || low) && (
                    <span className={`font-sans text-[0.56rem] font-semibold tracking-[0.08em] no-underline uppercase ${out ? 'text-lino/70' : 'text-ambar'}`} style={{ textDecoration: 'none' }}>
                      {out ? 'agotada' : n === 1 ? 'última' : `quedan ${n}`}
                    </span>
                  )}
                  <span className={`absolute inset-x-1 bottom-0.5 h-0.5 bg-bahia transition-transform duration-500 ease-expo ${size === s ? 'scale-x-100' : 'scale-x-0'}`} />
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-7" style={st(7)}>
          {showNote ? (
            <label className="block">
              <span className="label text-lino!">Nota para esta pieza</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={180} rows={2} placeholder="Para regalo, empaque especial, horma más ancha…" className="line-field mt-1 resize-none" autoFocus />
            </label>
          ) : (
            <button onClick={() => setShowNote(true)} className="cta-quiet">
              + Añadir una nota especial
            </button>
          )}
        </div>

        <div className="sticky bottom-0 -mx-5 mt-auto bg-gradient-to-t from-(--panel-b) from-75% to-transparent px-5 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-10 sm:px-10 lg:-mx-10 lg:mt-10 lg:px-10 lg:pb-8" style={st(8)}>
          <div className="flex items-stretch gap-3">
            <div className="flex items-center">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="h-13 w-11 font-serif text-2xl text-arena hover:text-hueso disabled:opacity-30" aria-label="Restar uno">−</button>
              <span className="w-6 text-center font-serif text-xl tabular-nums" aria-live="polite">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} className="h-13 w-11 font-serif text-2xl text-arena hover:text-hueso disabled:opacity-30" aria-label="Sumar uno">+</button>
            </div>
            <button onClick={add} disabled={!orderable || sizeOut} aria-disabled={added} className={`group relative flex min-h-13 flex-1 items-center justify-center font-sans text-[0.78rem] font-medium tracking-[0.2em] uppercase disabled:opacity-40 ${added ? 'text-bahia' : 'text-hueso'}`}>
              {added ? 'En tu bolsa ✓' : orderable && !sizeOut ? <span className="whitespace-nowrap">Añadir <span className="mx-2 text-ambar">—</span><span className="tabular-nums">{formatMoney(product.price * qty)}</span> <span className="arrow inline-block transition-transform duration-500 group-hover:translate-x-1">→</span></span> : 'Agotado'}
            <span className="absolute inset-x-0 bottom-2 h-px bg-hueso/40" /><span className="absolute inset-x-0 bottom-2 h-0.5 origin-left scale-x-0 bg-ambar transition-transform duration-700 ease-expo group-hover:scale-x-100" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
