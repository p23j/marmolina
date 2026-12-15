import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import {
  ambienteOf,
  baseCategories,
  baseCollections,
  baseFeatured,
  products as baseProducts,
  type Ambiente,
  type Category,
  type Collection,
  type Product,
} from '../data/products'
import { applyStockDelta } from '../lib/catalog/stock'
import { type CatalogData, type CatalogSnapshot } from '../lib/catalog/repository'
import { catalogRepository } from '../lib/catalog/cloud'
import { sessionPin } from '../lib/admin/auth'

const AMBIENTE_KEY = 'marmolina.ambiente.v1'

/** Una línea que mueve stock: producto + talla + unidades (negativo = descontar). */
export interface StockMove {
  productId: string
  size: string
  quantity: number
}

interface CatalogValue extends CatalogData {
  /** Solo los productos publicados. */
  catalog: Product[]
  edited: boolean
  updatedAt?: string
  ready: boolean

  findProduct: (id: string | null) => Product | undefined
  categoryOf: (id: string) => Category | undefined
  collectionOf: (id?: string) => Collection | undefined
  /** Ambiente efectivo de un producto (el suyo o el de su categoría). */
  ambienteOf: (p: Pick<Product, 'ambiente' | 'category'>) => Ambiente

  upsertProduct: (p: Product) => Promise<void>
  patchProduct: (id: string, patch: Partial<Product>) => Promise<void>
  removeProduct: (id: string) => Promise<void>
  /** Suma o descuenta stock en lote (pedidos, reposiciones). */
  moveStock: (moves: StockMove[]) => Promise<void>

  saveCategories: (c: Category[]) => Promise<void>
  saveCollections: (c: Collection[]) => Promise<void>
  setFeatured: (a: Ambiente, productId: string | undefined) => Promise<void>

  resetCatalog: () => Promise<void>
  replaceFromBackup: (file: File) => Promise<void>

  ambiente: Ambiente
  setAmbiente: (a: Ambiente) => void
}

const CatalogContext = createContext<CatalogValue | null>(null)

function initialAmbiente(): Ambiente {
  const saved = localStorage.getItem(AMBIENTE_KEY)
  return saved === 'playa' || saved === 'atardecer' ? saved : 'atardecer'
}

const initialData: CatalogData = { products: baseProducts, categories: baseCategories, collections: baseCollections, featured: baseFeatured }

export function CatalogProvider({ children }: { children: ReactNode }) {
  // Arranca con el catálogo base para pintar al instante; luego carga lo editado.
  const [data, setData] = useState<CatalogData>(initialData)
  const [edited, setEdited] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<string>()
  const [ready, setReady] = useState(false)
  const [ambiente, setAmbienteState] = useState<Ambiente>(initialAmbiente)

  const apply = useCallback((s: CatalogSnapshot) => {
    const { edited: e, updatedAt: u, ...d } = s
    setData(d)
    setEdited(e)
    setUpdatedAt(u)
  }, [])

  useEffect(() => {
    catalogRepository.load().then((s) => {
      apply(s)
      setReady(true)
    })
  }, [apply])

  // Otra pestaña (la tienda o el panel abiertos aparte) guardó cambios: recargar.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key?.startsWith('marmolina.catalog')) catalogRepository.load().then(apply)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [apply])

  useEffect(() => {
    document.documentElement.dataset.ambiente = ambiente
    localStorage.setItem(AMBIENTE_KEY, ambiente)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ambiente === 'playa' ? '#F3F1E9' : '#1A120D')
  }, [ambiente])

  // Última versión siempre a mano: varios cambios seguidos no se pisan entre sí.
  const latest = useRef(data)
  useEffect(() => {
    latest.current = data
  }, [data])

  const persist = useCallback(
    async (update: (prev: CatalogData) => CatalogData) => {
      const prev = latest.current
      const next = update(prev)
      latest.current = next
      setData(next)
      try {
        apply(await catalogRepository.save(next))
      } catch (err) {
        // No se guardó: se deshace en pantalla para no mostrar un cambio que nadie más ve.
        latest.current = prev
        setData(prev)
        throw err
      }
    },
    [apply],
  )

  const setProducts = useCallback((fn: (prev: Product[]) => Product[]) => persist((d) => ({ ...d, products: fn(d.products) })), [persist])

  const upsertProduct = useCallback(
    (p: Product) => setProducts((prev) => (prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [p, ...prev])),
    [setProducts],
  )
  const patchProduct = useCallback(
    (id: string, patch: Partial<Product>) => setProducts((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x))),
    [setProducts],
  )
  const removeProduct = useCallback(
    (id: string) =>
      persist((d) => ({
        ...d,
        products: d.products.filter((x) => x.id !== id),
        featured: Object.fromEntries(Object.entries(d.featured).filter(([, v]) => v !== id)),
      })),
    [persist],
  )

  const moveStock = useCallback(
    async (moves: StockMove[]) => {
      if (catalogRepository.moveStock) {
        const snap = await catalogRepository.moveStock(moves)
        if (snap) return apply(snap)
        // Sin catálogo en la nube aún: no hay existencias que descontar (solo el taller crea esa copia).
        if (!sessionPin()) return
      }
      return setProducts((prev) =>
        prev.map((p) => {
          const mine = moves.filter((m) => m.productId === p.id)
          if (!mine.length || !p.stock) return p
          const deltas: Record<string, number> = {}
          for (const m of mine) deltas[m.size] = (deltas[m.size] ?? 0) + m.quantity
          return applyStockDelta(p, deltas)
        }),
      )
    },
    [apply, setProducts],
  )

  const saveCategories = useCallback((categories: Category[]) => persist((d) => ({ ...d, categories })), [persist])
  const saveCollections = useCallback(
    (collections: Collection[]) =>
      persist((d) => {
        const ids = new Set(collections.map((c) => c.id))
        // Un producto cuya colección se borró queda sin colección.
        return { ...d, collections, products: d.products.map((p) => (p.collection && !ids.has(p.collection) ? { ...p, collection: undefined } : p)) }
      }),
    [persist],
  )
  const setFeatured = useCallback((a: Ambiente, productId: string | undefined) => persist((d) => ({ ...d, featured: { ...d.featured, [a]: productId } })), [persist])

  const resetCatalog = useCallback(async () => apply(await catalogRepository.reset()), [apply])
  const replaceFromBackup = useCallback(async (file: File) => apply(await catalogRepository.importBackup(file)), [apply])

  /** Cambio de ambiente con fundido de toda la página (View Transitions si el navegador lo permite). */
  const setAmbiente = useCallback((a: Ambiente) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (doc.startViewTransition && !reduce) doc.startViewTransition(() => flushSync(() => setAmbienteState(a)))
    else setAmbienteState(a)
  }, [])

  const value = useMemo<CatalogValue>(() => {
    const { products, categories, collections } = data
    return {
      ...data,
      catalog: products.filter((p) => p.published),
      edited,
      updatedAt,
      ready,
      findProduct: (id) => (id ? products.find((p) => p.id === id) : undefined),
      categoryOf: (id) => categories.find((c) => c.id === id),
      collectionOf: (id) => (id ? collections.find((c) => c.id === id) : undefined),
      ambienteOf: (p) => ambienteOf(p, categories),
      upsertProduct,
      patchProduct,
      removeProduct,
      moveStock,
      saveCategories,
      saveCollections,
      setFeatured,
      resetCatalog,
      replaceFromBackup,
      ambiente,
      setAmbiente,
    }
  }, [data, edited, updatedAt, ready, upsertProduct, patchProduct, removeProduct, moveStock, saveCategories, saveCollections, setFeatured, resetCatalog, replaceFromBackup, ambiente, setAmbiente])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCatalog() {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('useCatalog debe usarse dentro de <CatalogProvider>')
  return ctx
}

/** Productos publicados de un ambiente, ordenados según el orden de sus categorías. */
// eslint-disable-next-line react-refresh/only-export-components
export function useAmbienteCatalog(a?: Ambiente) {
  const { catalog, ambiente, categories } = useCatalog()
  const target = a ?? ambiente
  return useMemo(() => {
    const order = new Map(categories.map((c, i) => [c.id, i]))
    return catalog
      .filter((p) => ambienteOf(p, categories) === target)
      .map((p, i) => ({ p, i }))
      .sort((x, y) => (order.get(x.p.category) ?? 99) - (order.get(y.p.category) ?? 99) || x.i - y.i)
      .map((x) => x.p)
  }, [catalog, categories, target])
}
