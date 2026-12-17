/**
 * Acceso de administrador por PIN.
 *
 * El PIN se configura en `.env.local` (VITE_ADMIN_PIN). Si no existe, se usa
 * el de respaldo de abajo. Importante: en una web 100 % estática el PIN es una
 * puerta para el dueño, no una caja fuerte (va dentro del código publicado).
 * Cuando haya backend, valida el PIN/clave en el servidor y guarda allí el
 * catálogo: solo hay que cambiar este archivo y lib/catalog/repository.ts.
 */
const FALLBACK_PIN = '2709'
const SESSION_KEY = 'marmolina.admin.session.v1'
const LOCK_KEY = 'marmolina.admin.lock.v1'
const PIN_KEY = 'marmolina.admin.pin.v1'
/** PIN con el que se entró al taller (para que el servidor autorice los cambios). */
export const sessionPin = () => sessionStorage.getItem(PIN_KEY)
const MAX_TRIES = 5
const LOCK_MS = 60_000

export const adminPin = () => (import.meta.env.VITE_ADMIN_PIN || FALLBACK_PIN).trim()
export const usingFallbackPin = () => !import.meta.env.VITE_ADMIN_PIN

// Sin el PIN guardado (sesiones abiertas antes de la nube) se vuelve a pedir, para que el servidor autorice.
export const isUnlocked = () => sessionStorage.getItem(SESSION_KEY) === '1' && !!sessionStorage.getItem(PIN_KEY)

export function lock() {
  sessionStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(PIN_KEY)
}

interface LockState { tries: number; until: number }
const readLock = (): LockState => {
  try {
    return JSON.parse(localStorage.getItem(LOCK_KEY) ?? '') as LockState
  } catch {
    return { tries: 0, until: 0 }
  }
}

/** Milisegundos que faltan para poder reintentar (0 = se puede). */
export const lockedFor = () => Math.max(0, readLock().until - Date.now())

export function tryUnlock(pin: string): { ok: true } | { ok: false; message: string } {
  const wait = lockedFor()
  if (wait) return { ok: false, message: `Demasiados intentos. Espera ${Math.ceil(wait / 1000)} s.` }
  // Se comparan solo los dígitos: así no fallan espacios, dígitos de otros teclados
  // ni texto que un gestor de contraseñas haya rellenado sin que se vea.
  const clean = (v: string) => (/^\d+$/.test(adminPin()) ? v.normalize('NFKC').replace(/\D/g, '') : v.trim())
  if (clean(pin) === adminPin()) {
    sessionStorage.setItem(SESSION_KEY, '1')
    // El servidor vuelve a comprobar el PIN en cada guardado.
    sessionStorage.setItem(PIN_KEY, clean(pin))
    localStorage.removeItem(LOCK_KEY)
    return { ok: true }
  }
  const s = readLock()
  const tries = s.tries + 1
  if (tries >= MAX_TRIES) {
    localStorage.setItem(LOCK_KEY, JSON.stringify({ tries: 0, until: Date.now() + LOCK_MS }))
    return { ok: false, message: 'PIN incorrecto. Acceso bloqueado 1 minuto.' }
  }
  localStorage.setItem(LOCK_KEY, JSON.stringify({ tries, until: 0 }))
  return { ok: false, message: `PIN incorrecto. Te quedan ${MAX_TRIES - tries} intentos.` }
}
