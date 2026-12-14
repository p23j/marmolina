import { useState, type CSSProperties, type FormEvent } from 'react'
import { tryUnlock, usingFallbackPin } from '../../lib/admin/auth'

/** Puerta del taller: un solo campo de PIN sobre el paisaje, sin caja. */
export function AdminGate({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = tryUnlock(pin)
    if (r.ok) onUnlock()
    else {
      setError(r.message)
      setPin('')
    }
  }

  return (
    <main className="ink-halo mx-auto flex min-h-[100svh] max-w-xl flex-col justify-center px-6 pt-24 pb-20">
      <p className="label">Acceso de administrador</p>
      <h1 className="mt-5 text-[2.8rem] leading-[1] sm:text-[4rem]">
        Entrar al <em className="text-ambar italic">taller</em>
      </h1>
      <p className="mt-5 max-w-[40ch] text-arena">Aquí se cambian precios, se agregan productos y se asignan fotos reales del catálogo.</p>
      <form onSubmit={submit} className="mt-12">
        <label className="block">
          <span className="label text-lino!">PIN</span>
          <input
            // Campo de texto enmascarado (no "password") para que el navegador no
            // rellene una contraseña guardada encima del PIN.
            type="text"
            name="taller-pin"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoCorrect="off"
            spellCheck={false}
            style={{ WebkitTextSecurity: 'disc' } as CSSProperties}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.normalize('NFKC').replace(/\D/g, ''))
              setError('')
            }}
            className="line-field mt-1 font-serif text-3xl tracking-[0.4em]"
            aria-invalid={!!error}
            aria-describedby={error ? 'pin-error' : undefined}
            autoFocus
          />
        </label>
        {error && (
          <p id="pin-error" className="mt-3 text-sm text-alerta" role="alert">
            {error}
          </p>
        )}
        <div className="mt-10 flex items-center gap-8">
          <button className="cta cta-solid" disabled={!pin}>
            Entrar
          </button>
          <a href="#/" className="cta-quiet">
            Volver a la tienda
          </a>
        </div>
        {usingFallbackPin() && import.meta.env.DEV && (
          <p className="mt-10 text-xs text-lino">Aviso de desarrollo: no hay VITE_ADMIN_PIN en .env.local; se usa el PIN de respaldo.</p>
        )}
      </form>
    </main>
  )
}
