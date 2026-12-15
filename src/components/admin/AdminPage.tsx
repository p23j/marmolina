import { useEffect, useMemo, useRef, useState } from 'react'
import type { Ambiente, Product } from '../../data/products'
import { isUnlocked, lock } from '../../lib/admin/auth'
import { deletePhoto, isUploadedPhoto, listPhotos } from '../../lib/catalog/photos'
import { catalogRepository } from '../../lib/catalog/cloud'
import { LOW_STOCK, totalStock } from '../../lib/catalog/stock'
import { formatDateTime, formatMoney } from '../../lib/format'
import { useCatalog } from '../../state/CatalogContext'
import { useStore } from '../../state/StoreContext'
import { OrdersPage } from '../OrdersPage'
import { ProductImage } from '../ProductImage'
import { AdminGate } from './AdminGate'
import { CurationTab } from './CurationTab'
import { blankProduct, ProductEditor } from './ProductEditor'
import { StockEditor } from './StockEditor'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Borra del navegador las fotos subidas que ya no usa ningún producto. */
async function cleanupOrphanPhotos(products: Product[]) {
  const used = new Set(products.flatMap((p) => p.colors.flatMap((c) => c.images)).filter(isUploadedPhoto))
  const all = await listPhotos()
  await Promise.all(all.filter((ph) => !used.has(`idb:${ph.id}`)).map((ph) => deletePhoto(`idb:${ph.id}`)))
}

const TABS = [
  { id: 'productos', label: 'Productos y stock', path: '/admin' },
  { id: 'pedidos', label: 'Pedidos', path: '/admin/pedidos' },
  { id: 'portada', label: 'Portada y categorías', path: '/admin/portada' },
] as const

export function AdminPage({ route }: { route: string }) {
  const [unlocked, setUnlocked] = useState(isUnlocked)
  if (!unlocked)
    return (
      <AdminGate
        onUnlock={() => {
          setUnlocked(true)
          window.scrollTo({ top: 0 })
        }}
      />
    )
  return (
    <Shell
      route={route}
      onLock={() => {
        lock()
        setUnlocked(false)
      }}
    />
  )
}

function Shell({ route, onLock }: { route: string; onLock: () => void }) {
  const { orders } = useStore()
  const tab = TABS.find((t) => t.path === route) ?? TABS[0]
  const today = orders.filter((o) => new Date(o.createdAt).toDateString() === new Date().toDateString()).length

  return (
    <main className="ink-halo mx-auto max-w-[1500px] px-5 pt-24 pb-40 sm:px-10 sm:pt-36 lg:px-14">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <p className="label flex items-center gap-3">
            <span className="h-1.5 w-1.5 rounded-full bg-bahia" style={{ animation: 'pulse-dot 2s infinite' }} /> Modo edición activo
          </p>
          <h1 className="mt-4 text-[2.5rem] leading-[1] sm:text-[4rem]">
            Taller <em className="text-ambar italic">Marmolina</em>
          </h1>
        </div>
        <div className="flex items-center gap-6">
          <a href="#/" className="cta-quiet">Ver tienda</a>
          <button className="cta-quiet" onClick={onLock}>Salir</button>
        </div>
      </div>

      {/* Pestañas: texto con subrayado, se desplazan en móvil */}
      <nav className="no-scrollbar -mx-5 mt-8 flex gap-7 overflow-x-auto border-b border-filete px-5 sm:mx-0 sm:px-0" aria-label="Secciones del taller">
        {TABS.map((t) => (
          <a key={t.id} href={`#${t.path}`} className="tab whitespace-nowrap" aria-pressed={t.id === tab.id} aria-current={t.id === tab.id ? 'page' : undefined}>
            {t.label}
            {t.id === 'pedidos' && orders.length > 0 && (
              <sup className="text-[0.6rem] text-lino">
                {orders.length}
                {today > 0 && <span className="text-bahia"> · {today} hoy</span>}
              </sup>
            )}
          </a>
        ))}
      </nav>

      <div className="mt-10">
        {tab.id === 'productos' && <ProductsTab />}
        {tab.id === 'pedidos' && <OrdersPage />}
        {tab.id === 'portada' && <CurationTab />}
      </div>
    </main>
  )
}

function ProductsTab() {
  const { products, categories, categoryOf, ambienteOf, upsertProduct, patchProduct, removeProduct, resetCatalog, replaceFromBackup, edited, updatedAt, ready } = useCatalog()
  const { notify } = useStore()
  // Cualquier guardado que falle en el taller (sin red, PIN rechazado) se avisa en pantalla.
  useEffect(() => {
    const onFail = (e: PromiseRejectionEvent) => {
      if (e.reason instanceof Error) {
        notify(e.reason.message)
        e.preventDefault()
      }
    }
    window.addEventListener('unhandledrejection', onFail)
    return () => window.removeEventListener('unhandledrejection', onFail)
  }, [notify])
  const [editing, setEditing] = useState<Product | null>(null)
  const [query, setQuery] = useState('')
  const [amb, setAmb] = useState<Ambiente | 'todos' | 'bajo'>('todos')
  const [photoCount, setPhotoCount] = useState(0)
  const importRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!ready) return
    cleanupOrphanPhotos(products)
      .then(listPhotos)
      .then((l) => setPhotoCount(l.length))
      .catch(() => {})
  }, [ready, products])

  const low = (p: Product) => !!p.stock && p.sizes.some((s) => (p.stock?.[s] ?? 0) <= LOW_STOCK)

  const list = useMemo(() => {
    const q = normalize(query.trim())
    return products.filter(
      (p) =>
        (amb === 'todos' || (amb === 'bajo' ? low(p) : ambienteOf(p) === amb)) &&
        (!q || normalize([p.name, p.tagline, categoryOf(p.category)?.name ?? '', ...p.colors.map((c) => c.name)].join(' ')).includes(q)),
    )
  }, [products, query, amb, ambienteOf, categoryOf])

  const stats = [
    ['Productos', products.length],
    ['Publicados', products.filter((p) => p.published).length],
    ['Stock bajo o agotado', products.filter(low).length],
    ['Fotos subidas', photoCount],
  ] as const

  const save = async (p: Product) => {
    const isNew = !products.some((x) => x.id === p.id)
    await upsertProduct(p)
    setEditing(null)
    notify(isNew ? `${p.name} creado` : `${p.name} actualizado`)
  }

  const remove = async (p: Product) => {
    if (!window.confirm(`¿Eliminar "${p.name}" del catálogo?\n\nLas fotos de la carpeta del proyecto NO se borran. Si era del catálogo base, lo recuperas con "Restablecer catálogo original".`)) return
    await removeProduct(p.id)
    notify(`${p.name} eliminado`)
  }

  const downloadBackup = async () => {
    const blob = await catalogRepository.exportBackup()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Marmolina-catalogo-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    notify('Copia del catálogo descargada (incluye las fotos subidas)')
  }

  const restoreBackup = async (file: File | undefined) => {
    if (!file) return
    if (!window.confirm('¿Reemplazar el catálogo actual por el de esta copia?')) return
    try {
      await replaceFromBackup(file)
      notify('Catálogo restaurado desde la copia')
    } catch (err) {
      notify((err as Error).message)
    }
  }

  const reset = async () => {
    if (!window.confirm('¿Volver al catálogo original (el de src/data/products.ts)?\n\nSe pierden precios, stock, categorías, colecciones y productos creados aquí. Descarga antes una copia si la necesitas.')) return
    await resetCatalog()
    notify('Catálogo original restablecido')
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <p className="max-w-[56ch] text-arena">
          Los cambios se ven al instante en la tienda y en la bolsa{updatedAt ? ` · último cambio ${formatDateTime(updatedAt)}` : ''}.
        </p>
        <button className="cta cta-solid w-full sm:w-auto" onClick={() => setEditing(blankProduct(categories.find((c) => c.ambiente === (amb === 'atardecer' ? 'atardecer' : 'playa')) ?? categories[0]))}>
          + Nuevo producto
        </button>
      </div>

      <dl className="mt-8 grid grid-cols-2 border-y border-filete sm:grid-cols-4">
        {stats.map(([k, v], i) => (
          <div key={k} className={`py-5 ${i % 2 ? 'border-l border-filete pl-4 sm:pl-8' : ''} ${i >= 2 ? 'max-sm:border-t' : ''} ${i === 2 ? 'sm:border-l sm:pl-8' : ''}`}>
            <dt className="label text-lino!">{k}</dt>
            <dd className={`mt-2 font-serif text-3xl tabular-nums lining-nums sm:text-[2.4rem] ${i === 2 && v > 0 ? 'text-alerta' : ''}`}>{v}</dd>
          </div>
        ))}
      </dl>

      {/* Filtros */}
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="no-scrollbar -mx-5 flex gap-7 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Filtrar productos">
          {(
            [
              ['todos', 'Todos'],
              ['playa', 'Playa'],
              ['atardecer', 'Atardecer'],
              ['bajo', 'Stock bajo'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} className="tab" aria-pressed={amb === id} onClick={() => setAmb(id)}>
              {label}
            </button>
          ))}
        </div>
        <label className="md:w-80">
          <span className="sr-only">Buscar producto</span>
          <input type="search" className="line-field py-2.5 text-sm" placeholder="Buscar por nombre, categoría, color…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      <ul className="mt-6 border-t border-filete-fuerte">
        {list.map((p) => (
          <Row key={p.id} p={p} onEdit={() => setEditing(p)} onRemove={() => remove(p)} onPatch={(patch, msg) => patchProduct(p.id, patch).then(() => notify(msg), (err: Error) => notify(err.message))} />
        ))}
        {!list.length && <li className="py-16 text-center text-arena">No hay productos con ese filtro.</li>}
      </ul>

      {/* Datos y copias */}
      <section className="mt-20 grid gap-10 lg:grid-cols-12" aria-labelledby="datos-title">
        <div className="lg:col-span-5">
          <h2 id="datos-title" className="text-[2rem]">Datos y <em className="text-ambar italic">copias</em></h2>
          <p className="mt-3 max-w-[46ch] text-arena">
            El catálogo editado (precios, stock, categorías, portada) y las fotos subidas viven en este navegador. Descarga una copia para guardarla o llevarla a otro equipo.
            {edited ? '' : ' Ahora mismo estás viendo el catálogo original.'}
          </p>
        </div>
        <div className="flex flex-col items-start gap-4 lg:col-span-6 lg:col-start-7">
          <button className="link" onClick={downloadBackup}>Descargar copia del catálogo (.json) <span className="arrow">→</span></button>
          <button className="link" onClick={() => importRef.current?.click()}>Restaurar desde una copia <span className="arrow">→</span></button>
          <input ref={importRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void restoreBackup(e.target.files?.[0]); e.target.value = '' }} />
          <button className="cta-quiet mt-4 text-alerta!" onClick={reset} disabled={!edited}>Restablecer catálogo original</button>
        </div>
      </section>

      <ProductEditor product={editing} existingIds={products.map((p) => p.id)} onClose={() => setEditing(null)} onSave={save} />
    </>
  )
}

function Row({ p, onEdit, onRemove, onPatch }: { p: Product; onEdit: () => void; onRemove: () => void; onPatch: (patch: Partial<Product>, msg: string) => Promise<void> }) {
  const { categoryOf, collectionOf, ambienteOf } = useCatalog()
  const cat = categoryOf(p.category)
  const coll = collectionOf(p.collection)
  const cover = p.colors.find((c) => c.images.length)?.images[0]
  const [price, setPrice] = useState(String(p.price))
  const [saved, setSaved] = useState(false)
  const [prevPrice, setPrevPrice] = useState(p.price)
  const [stockOpen, setStockOpen] = useState(false)
  if (p.price !== prevPrice) {
    setPrevPrice(p.price)
    setPrice(String(p.price))
  }
  const total = totalStock(p)

  const commitPrice = async () => {
    const n = Number(price.replace(/\D/g, ''))
    if (!n) {
      setPrice(String(p.price))
      return
    }
    if (n === p.price) return
    await onPatch({ price: n }, `${p.name}: ${formatMoney(p.price)} → ${formatMoney(n)}`)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1600)
  }

  return (
    <li className={`border-b border-filete py-5 ${p.published ? '' : 'opacity-65'}`}>
      <div className="grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-3 md:grid-cols-[5rem_minmax(0,2.2fr)_minmax(0,1.1fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_auto] md:gap-x-6">
        <button onClick={onEdit} className="row-span-2 self-start md:row-span-1 md:self-center" aria-label={`Editar ${p.name}`}>
          {cover ? <ProductImage src={cover} alt="" className="h-16 w-full object-contain md:h-20" /> : <span className="grid h-16 place-items-center text-[0.65rem] text-lino italic">Sin foto</span>}
        </button>

        <div className="min-w-0">
          <button onClick={onEdit} className="text-left">
            <span className="block font-sans text-[0.85rem] font-semibold tracking-[0.1em] uppercase hover:underline">{p.name}</span>
          </button>
          <span className="mt-1 block text-sm text-arena">
            {cat?.name ?? 'Sin categoría'}
            {coll && <> · {coll.name}</>}
            <span className="text-lino"> · {ambienteOf(p) === 'playa' ? 'Playa' : 'Atardecer'}</span>
          </span>
        </div>

        <label className="col-start-2 flex items-baseline gap-2 md:col-start-auto">
          <span className="label text-lino!">$</span>
          <input
            className="line-field w-full max-w-36 py-1.5 font-serif text-xl tabular-nums"
            inputMode="numeric"
            value={price}
            aria-label={`Precio de ${p.name}`}
            onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))}
            onBlur={commitPrice}
            onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
          />
          <span className={`text-xs text-bahia transition-opacity duration-500 ${saved ? 'opacity-100' : 'opacity-0'}`} aria-live="polite">{saved ? '✓' : ''}</span>
        </label>

        {/* Stock */}
        <button className="col-start-2 text-left md:col-start-auto" onClick={() => setStockOpen((o) => !o)} aria-expanded={stockOpen}>
          {p.stock ? (
            <>
              <span className={`block font-serif text-lg tabular-nums ${total === 0 ? 'text-alerta' : ''}`}>
                {total} {total === 1 ? 'unidad' : 'unidades'}
              </span>
              <span className="block text-xs text-lino">
                {p.sizes.map((s) => (
                  <span key={s} className={`mr-2 inline-block ${(p.stock?.[s] ?? 0) === 0 ? 'text-alerta line-through' : (p.stock?.[s] ?? 0) <= LOW_STOCK ? 'text-ambar' : ''}`}>
                    {s}·{p.stock?.[s] ?? 0}
                  </span>
                ))}
              </span>
            </>
          ) : (
            <span className="block text-sm text-lino italic">Sin control de stock</span>
          )}
          <span className="link mt-1 text-[0.68rem]! text-ambar!">{stockOpen ? 'Cerrar' : p.stock ? 'Reponer / ajustar' : 'Activar stock'}</span>
        </button>

        <div className="col-start-2 flex flex-wrap gap-x-5 gap-y-1 md:col-start-auto">
          <button className="cta-quiet" onClick={() => onPatch({ published: !p.published }, p.published ? `${p.name} oculto` : `${p.name} publicado`)} aria-pressed={p.published}>
            <span className={`h-1.5 w-1.5 rounded-full ${p.published ? 'bg-bahia' : 'border border-lino'}`} /> {p.published ? 'Publicado' : 'Oculto'}
          </button>
          <button className="cta-quiet" onClick={() => onPatch({ available: !p.available }, p.available ? `${p.name} pausado` : `${p.name} disponible`)} aria-pressed={!p.available}>
            <span className={`h-1.5 w-1.5 rounded-full ${p.available ? 'bg-bahia' : 'bg-alerta'}`} /> {p.available ? 'A la venta' : 'Pausado'}
          </button>
        </div>

        <div className="col-start-2 flex gap-6 md:col-start-auto">
          <button className="link" onClick={onEdit}>Editar</button>
          <button className="cta-quiet text-alerta!" onClick={onRemove}>Eliminar</button>
        </div>
      </div>

      {stockOpen && <StockEditor product={p} />}
    </li>
  )
}
