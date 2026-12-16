/**
 * Catálogo compartido en Supabase.
 *
 *  • Leer: cualquiera, directo de la tabla `catalog` (una fila con el JSON del taller).
 *  • Escribir: solo a través de la función `taller`, que comprueba el PIN en el servidor.
 *  • Fotos subidas en el taller: se suben al bucket `fotos` al guardar y quedan como URL pública.
 *  • Sin red: se usa la última copia descargada (localStorage) para que la tienda siga viéndose.
 */
import { storeConfig } from '../../data/store-config'
import type { Product } from '../../data/products'
import { sessionPin } from '../admin/auth'
import { blobToDataUrl, getPhoto, isUploadedPhoto } from './photos'
import { KEY as LOCAL_KEY, localCatalogRepository, merge, read as readLocal, toStored, type CatalogData, type CatalogRepository, type CatalogSnapshot, type Stored } from './repository'

const URL_ = storeConfig.supabaseUrl
const API_KEY = storeConfig.supabaseKey
const CACHE = 'marmolina.catalog.cloud.v1'
const headers = { apikey: API_KEY, 'Content-Type': 'application/json' }

const readCache = (): Stored | null => {
  try {
    return JSON.parse(localStorage.getItem(CACHE) ?? 'null')
  } catch {
    return null
  }
}
const writeCache = (s: Stored | null) => {
  try {
    if (s) localStorage.setItem(CACHE, JSON.stringify(s))
    else localStorage.removeItem(CACHE)
  } catch {
    /* sin espacio: no pasa nada, la próxima visita lo descarga */
  }
}

async function fetchRemote(): Promise<Stored | null> {
  const r = await fetch(`${URL_}/rest/v1/catalog?select=data&id=eq.1`, { headers, cache: 'no-store' })
  if (!r.ok) throw new Error(`No se pudo leer el catálogo (${r.status})`)
  const rows = (await r.json()) as { data: Stored }[]
  return rows[0]?.data ?? null
}

export async function call<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(`${URL_}/functions/v1/taller`, { method: 'POST', headers, body: JSON.stringify({ action, pin: sessionPin(), ...payload }) })
  } catch {
    throw new Error('Sin conexión: el cambio no se guardó. Revisa tu internet e intenta de nuevo.')
  }
  const body = await r.json().catch(() => ({}))
  if (r.status === 401) throw new Error('El servidor no aceptó el PIN. Sal del taller y vuelve a entrar.')
  if (!r.ok) throw new Error(body.error ?? `No se pudo guardar (${r.status})`)
  return body as T
}

/** Sube las fotos que solo están en este navegador (idb:…) y las cambia por su URL pública. */
async function uploadLocalPhotos(products: Product[]): Promise<Product[]> {
  const refs = [...new Set(products.flatMap((p) => p.colors.flatMap((c) => c.images)).filter(isUploadedPhoto))]
  if (!refs.length) return products
  const urls = new Map<string, string>()
  for (const ref of refs) {
    const photo = await getPhoto(ref)
    if (!photo) continue
    const dataUrl = await blobToDataUrl(photo.blob)
    const { url } = await call<{ url: string }>('upload', { contentType: photo.type, base64: dataUrl.split(',')[1] })
    urls.set(ref, url)
  }
  return products.map((p) => ({ ...p, colors: p.colors.map((c) => ({ ...c, images: c.images.map((i) => urls.get(i) ?? i) })) }))
}

let lastRemote: Stored | null = null

export const cloudCatalogRepository: CatalogRepository = {
  async load() {
    try {
      lastRemote = await fetchRemote()
      writeCache(lastRemote)
    } catch {
      lastRemote = readCache()
    }
    // Primera vez: si este navegador tenía ediciones locales del taller, se muestran hasta que se guarden en la nube.
    return merge(lastRemote ?? readLocal())
  },
  async save(data: CatalogData) {
    const products = await uploadLocalPhotos(data.products)
    const stored = toStored({ ...data, products }, lastRemote ?? readLocal())
    const res = await call<{ data: Stored }>('save', { data: stored })
    lastRemote = res.data
    writeCache(lastRemote)
    localStorage.removeItem(LOCAL_KEY) // ya está en la nube
    return merge(lastRemote)
  },
  async reset() {
    await call('reset')
    lastRemote = null
    writeCache(null)
    localStorage.removeItem(LOCAL_KEY)
    return merge(null)
  },
  async exportBackup() {
    const backup = { kind: 'marmolina-catalog-backup', version: 1, exportedAt: new Date().toISOString(), catalog: lastRemote ?? readLocal(), photos: [] }
    return new Blob([JSON.stringify(backup)], { type: 'application/json' })
  },
  async importBackup(file: File) {
    const snap = await localCatalogRepository.importBackup(file)
    const { edited: _e, updatedAt: _u, ...data } = snap
    return this.save(data)
  },
  async moveStock(moves) {
    const res = await call<{ data: Stored | null }>('stock', { moves })
    if (!res.data) return null
    lastRemote = res.data
    writeCache(lastRemote)
    return merge(lastRemote)
  },
}

export const catalogRepository: CatalogRepository = URL_ && API_KEY ? cloudCatalogRepository : localCatalogRepository
export type { CatalogSnapshot }
