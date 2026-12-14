/**
 * Fotos subidas desde el panel de administrador.
 *
 * Se guardan TAL CUAL (el archivo original, sin recomprimir ni recortar) en
 * IndexedDB del navegador. En el catálogo se referencian como "idb:<id>".
 * Para pasar a un backend, sustituye estas funciones por una subida a tu
 * almacenamiento (S3, Supabase Storage…) que devuelva una URL pública.
 */

const DB_NAME = 'marmolina'
const STORE = 'photos'
const PREFIX = 'idb:'

export interface StoredPhoto {
  id: string
  name: string
  type: string
  size: number
  createdAt: string
  blob: Blob
}

export const isUploadedPhoto = (src: string) => src.startsWith(PREFIX)

let dbPromise: Promise<IDBDatabase> | null = null
function db(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const t = d.transaction(STORE, mode)
        const req = run(t.objectStore(STORE))
        t.oncomplete = () => resolve(req.result)
        t.onerror = () => reject(t.error)
        t.onabort = () => reject(t.error)
      }),
  )
}

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
export const MAX_PHOTO_MB = 15

/** Guarda un archivo de imagen y devuelve su referencia "idb:<id>". */
export async function savePhoto(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new Error(`${file.name}: formato no admitido (usa JPG, PNG, WEBP o AVIF)`)
  if (file.size > MAX_PHOTO_MB * 1024 * 1024) throw new Error(`${file.name}: pesa más de ${MAX_PHOTO_MB} MB`)
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const record: StoredPhoto = { id, name: file.name, type: file.type, size: file.size, createdAt: new Date().toISOString(), blob: file }
  await tx('readwrite', (s) => s.put(record))
  return PREFIX + id
}

export async function getPhoto(ref: string): Promise<StoredPhoto | undefined> {
  return tx('readonly', (s) => s.get(ref.slice(PREFIX.length)) as IDBRequest<StoredPhoto | undefined>)
}

export async function deletePhoto(ref: string) {
  urlCache.delete(ref)
  await tx('readwrite', (s) => s.delete(ref.slice(PREFIX.length)))
}

export async function listPhotos(): Promise<StoredPhoto[]> {
  return tx('readonly', (s) => s.getAll() as IDBRequest<StoredPhoto[]>)
}

export async function putPhotoRecord(record: StoredPhoto) {
  await tx('readwrite', (s) => s.put(record))
}

/* URL de objeto por referencia, compartida por toda la app. */
const urlCache = new Map<string, Promise<string | null>>()

export function photoUrl(ref: string): Promise<string | null> {
  if (!isUploadedPhoto(ref)) return Promise.resolve(ref)
  let p = urlCache.get(ref)
  if (!p) {
    p = getPhoto(ref).then((r) => (r ? URL.createObjectURL(r.blob) : null)).catch(() => null)
    urlCache.set(ref, p)
  }
  return p
}

/* Copia de seguridad: blobs ⇄ data URL */
export const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

export const dataUrlToBlob = (dataUrl: string) => fetch(dataUrl).then((r) => r.blob())
