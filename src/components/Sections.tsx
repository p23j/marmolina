import { useEffect, useState } from 'react'
import { cutout } from '../data/products'
import { storeConfig } from '../data/store-config'
import { formatMoney } from '../lib/format'
import { useStore } from '../state/StoreContext'

/* ───────────── El oficio ───────────── */

const steps = [
  ['Trenzado', 'El yute se trenza en espiral y se cose vuelta a vuelta hasta formar la suela.'],
  ['Costura', 'La capellada se une a mano con hilo encerado, puntada a puntada.'],
  ['Acabado', 'Cintas, tachas y hebillas se fijan al final, como quien cierra una carta.'],
]

export function Craft() {
  return (
    <section id="oficio" className="scroll-mt-24 py-24 sm:py-36" aria-labelledby="oficio-title">
      <div className="mx-auto grid max-w-[1500px] grid-cols-1 items-center gap-y-16 px-5 sm:px-10 lg:grid-cols-12 lg:gap-x-8 lg:px-14">
        <div className="relative lg:col-span-6" data-reveal>
          <img src={cutout('/images/catalog/sandalia-dos-hebillas/2.jpg')} alt="Sandalias Raíz de cuero y corcho" loading="lazy" className="shoe mx-auto max-h-[460px] w-auto -rotate-3" />
          <img
            src={cutout('/images/catalog/cuna-yute-cintas/blanco/1.jpg')}
            alt=""
            loading="lazy"
            className="shoe absolute right-0 -bottom-10 hidden max-h-[240px] w-auto rotate-6 sm:block"
          />
        </div>
        <div className="ink-halo lg:col-span-5 lg:col-start-8">
          <p className="font-serif text-xl text-ambar italic" data-reveal>El oficio</p>
          <h2 id="oficio-title" className="mt-4 text-[2.6rem] leading-[1.02] sm:text-[3.4rem]" data-reveal style={{ ['--d' as string]: '80ms' }}>
            Despacio, <em className="text-ambar">como la marea</em>
          </h2>
          <ol className="mt-10 space-y-7">
            {steps.map(([t, d], i) => (
              <li key={t} data-reveal style={{ ['--d' as string]: `${140 + i * 90}ms` }} className="grid grid-cols-[2.5rem_1fr] gap-3">
                <span className="font-serif text-xl text-ambar italic">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="block font-sans text-[0.82rem] font-semibold tracking-[0.12em] uppercase">{t}</span>
                  <span className="mt-1 block text-arena">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export function Closing() {
  return (
    <section className="py-24 sm:py-36" aria-label="Manifiesto">
      <div className="ink-halo mx-auto max-w-[1500px] px-5 sm:px-10 lg:px-14">
        <blockquote className="max-w-5xl font-serif text-[2.1rem] leading-[1.14] sm:text-[3.4rem]" data-reveal>
          “No hacemos zapatos para correr. Los hacemos para <em className="text-ambar">quedarse</em> un poco más en la orilla.”
        </blockquote>
        <p className="label mt-8 text-lino!" data-reveal style={{ ['--d' as string]: '120ms' }}>Taller Marmolina</p>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="ink-halo pt-16 pb-36">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-8 px-5 sm:px-10 lg:flex-row lg:items-end lg:justify-between lg:px-14">
        <div>
          <p className="font-serif text-[2.4rem] font-medium tracking-[0.18em] sm:text-[3.6rem]">MARMOLINA</p>
          <p className="font-serif text-lg text-ambar italic">arte a tu estilo</p>
        </div>
        <div className="flex gap-10">
          <a className="link" href={`https://instagram.com/${storeConfig.instagram}`} target="_blank" rel="noreferrer">Instagram</a>
          <a href="#/admin" className="link text-lino!" title="Acceso de administrador">Taller</a>
        </div>
      </div>
      <p className="mx-auto mt-12 max-w-[1500px] px-5 text-xs text-lino sm:px-10 lg:px-14">© 2026 Marmolina · Vestidos de baño, accesorios y calzado artesanal · Foto de fondo: Jess Loiterton en <a className="underline underline-offset-2" href="https://www.pexels.com/photo/green-trees-near-beach-water-4602279/" target="_blank" rel="noreferrer">Pexels</a></p>
    </footer>
  )
}

/**
 * Acción flotante, esquina inferior derecha: abre la bolsa para hacer el pedido.
 * Es texto con un halo de arena, no una caja.
 */
export function FloatingBag() {
  const { units, subtotal, setCartOpen, cartOpen, productId } = useStore()
  const [past, setPast] = useState(false)
  useEffect(() => {
    const on = () => setPast(window.scrollY > window.innerHeight * 0.55)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  // No tapa al par protagonista: aparece al bajar o en cuanto hay algo en la bolsa.
  const hidden = cartOpen || !!productId || (!past && units === 0)
  return (
    <div
      className={`fixed right-4 bottom-4 z-30 transition-[opacity,transform] duration-700 ease-expo sm:right-8 sm:bottom-8 ${hidden ? 'pointer-events-none translate-y-6 opacity-0' : 'opacity-100'}`}
    >
      <div className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(closest-side,var(--mist),color-mix(in_srgb,var(--mist)_60%,transparent)_60%,transparent)]" />
      <button
        tabIndex={hidden ? -1 : 0}
        onClick={() => setCartOpen(true)}
        className="group flex items-center gap-3 text-left"
        aria-label={`Bolsa con ${units} unidades. Ver bolsa y hacer pedido`}
      >
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-serif text-lg italic transition-colors duration-500 ${units ? 'bg-hueso text-espresso' : 'border border-hueso/40'}`}>
          {units}
        </span>
        <span className="flex flex-col leading-tight">
          <span className="font-sans text-[0.72rem] font-semibold tracking-[0.12em] uppercase">
            Bolsa ({units}){units > 0 && <span className="ml-2 tracking-[0.06em] text-ambar normal-case tabular-nums">{formatMoney(subtotal)}</span>}
          </span>
          <span className="mt-1 font-serif text-[0.98rem] italic underline decoration-hueso/30 underline-offset-4 transition-colors group-hover:decoration-ambar">
            {units > 0 ? 'Hacer mi pedido' : 'Ver bolsa'}
          </span>
        </span>
      </button>
    </div>
  )
}

export function Toast() {
  const { toast, units, setCartOpen } = useStore()
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[70] flex justify-center px-5 sm:top-28" aria-live="polite">
      {toast && (
        <div key={toast.id} className="pointer-events-auto relative flex max-w-md items-center gap-4 px-6 py-3 text-sm" style={{ animation: 'fade-in 0.6s var(--ease-expo) both' }}>
          <span className="absolute inset-0 -z-10 rounded-full bg-[radial-gradient(closest-side,var(--mist),color-mix(in_srgb,var(--mist)_85%,transparent)_70%,transparent)] blur-[2px]" />
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-bahia" />
          <span className="line-clamp-2">{toast.message}</span>
          {units > 0 && (
            <button onClick={() => setCartOpen(true)} className="link shrink-0 text-ambar!">Ver bolsa</button>
          )}
        </div>
      )}
    </div>
  )
}
