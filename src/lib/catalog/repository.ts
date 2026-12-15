/**
 * Capa de catálogo.
 *
 * El catálogo base vive en `src/data/products.ts` (fotos reales de la carpeta).
 * Lo que el administrador cambia se guarda en el navegador:
 *   • localStorage  → productos, stock, categorías, colecciones y portada (JSON liviano)
 *   • IndexedDB     → los archivos de foto subidos (ver ./photos.ts)
 *
 * Toda la app habla con `catalogRepository`. Para conectar un backend (API,
 * Supabase, Firebase…), crea otra implementación de `CatalogRepository` y
 * cámbiala en la última línea.
 */
import {
  baseCategories,
  baseCollections,
  baseFeatured,
  products as baseProducts,
  type Category,
  type Collection,
  type Featured,
  type Product,
} from '../../data/products'
import { blobToDataUrl, dataUrlToBlob, listPhotos, putPhotoRecord, type StoredPhoto } from './photos'

/** Todo lo que el panel puede editar. */
export interface CatalogData {
  products: Product[]
  categories: Category[]
  collections: Collection[]
  featured: Featured
}

export interface CatalogSnapshot extends CatalogData {
  /** true si hay cambios hechos desde el panel (no es el catálogo de fábrica). */
  edited: boolean
  updatedAt?: string
}

export interface CatalogRepository {
  load(): Promise<CatalogSnapshot>
  save(data: CatalogData): Promise<CatalogSnapshot>
  reset(): Promise<CatalogSnapshot>
  exportBackup(): Promise<Blob>
  importBackup(file: File): Promise<CatalogSnapshot>
  /** Mover existencias (pedido confirmado, reposición). Si no existe, se guarda el catálogo completo. */
  moveStock?(moves: { productId: string; size: string; quantity: number }[]): Promise<CatalogSnapshot | null>
}

export const KEY = 'marmolina.catalog.v1'

export interface Stored {
  version: 1 | 2
  products: Product[]
  /** Productos del catálogo base que el administrador eliminó. */
  deletedBaseIds: string[]
  categories?: Category[]
  collections?: Collection[]
  featured?: Featured
  updatedAt: string
}

const baseIds = new Set(baseProducts.map((p) => p.id))

export function read(): Stored | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Stored) : null
  } catch {
    return null
  }
}

const factory = (): CatalogSnapshot => ({
  products: structuredClone(baseProducts),
  categories: structuredClone(baseCategories),
  collections: structuredClone(baseCollections),
  featured: { ...baseFeatured },
  edited: false,
})

/** Une lo guardado con el catálogo base: si en products.ts se añade un modelo nuevo, aparece aunque haya ediciones. */
export function merge(stored: Stored | null): CatalogSnapshot {
  if (!stored) return factory()
  const have = new Set(stored.products.map((p) => p.id))
  const deleted = new Set(stored.deletedBaseIds)
  const missing = baseProducts.filter((p) => !have.has(p.id) && !deleted.has(p.id))
  return {
    products: [...stored.products, ...structuredClone(missing)],
    // Categorías nuevas de products.ts (p. ej. Tacones) se suman a las editadas en el panel.
    categories: stored.categories?.length
      ? [...stored.categories, ...structuredClone(baseCategories.filter((c) => !stored.categories!.some((s) => s.id === c.id)))]
      : structuredClone(baseCategories),
    collections: stored.collections ?? structuredClone(baseCollections),
    featured: stored.featured ?? { ...baseFeatured },
    edited: true,
    updatedAt: stored.updatedAt,
  }
}

/** Lo que se guarda: el catálogo editado + los modelos base que el administrador borró. */
export function toStored(data: CatalogData, prev: Stored | null): Stored {
  const ids = new Set(data.products.map((p) => p.id))
  const deletedBaseIds = [...new Set([...(prev?.deletedBaseIds ?? []), ...[...baseIds].filter((id) => !ids.has(id))])].filter((id) => !ids.has(id))
  return { version: 2, ...data, deletedBaseIds, updatedAt: new Date().toISOString() }
}

function write(data: CatalogData): CatalogSnapshot {
  const stored = toStored(data, read())
  try {
    localStorage.setItem(KEY, JSON.stringify(stored))
  } catch {
    throw new Error('El navegador no tiene espacio para guardar el catálogo')
  }
  return { ...data, edited: true, updatedAt: stored.updatedAt }
}

interface Backup {
  kind: 'marmolina-catalog-backup'
  version: 1
  exportedAt: string
  catalog: Stored | null
  photos: (Omit<StoredPhoto, 'blob'> & { dataUrl: string })[]
}

export const localCatalogRepository: CatalogRepository = {
  async load() {
    return merge(read())
  },
  async save(data) {
    return write(data)
  },
  async reset() {
    localStorage.removeItem(KEY)
    return merge(null)
  },
  async exportBackup() {
    const photos = await listPhotos()
    const backup: Backup = {
      kind: 'marmolina-catalog-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      catalog: read(),
      photos: await Promise.all(photos.map(async ({ blob, ...meta }) => ({ ...meta, dataUrl: await blobToDataUrl(blob) }))),
    }
    return new Blob([JSON.stringify(backup)], { type: 'application/json' })
  },
  async importBackup(file) {
    let backup: Backup
    try {
      backup = JSON.parse(await file.text())
    } catch {
      throw new Error('El archivo no es una copia válida')
    }
    if (backup?.kind !== 'marmolina-catalog-backup') throw new Error('El archivo no es una copia del catálogo Marmolina')
    for (const { dataUrl, ...meta } of backup.photos ?? []) {
      await putPhotoRecord({ ...meta, blob: await dataUrlToBlob(dataUrl) })
    }
    if (backup.catalog) localStorage.setItem(KEY, JSON.stringify(backup.catalog))
    else localStorage.removeItem(KEY)
    return merge(read())
  },
}

// El catálogo compartido (Supabase) está en ./cloud.ts, que envuelve a este.
