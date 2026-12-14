import { useEffect, useRef, useState } from 'react'
import { storeConfig } from '../data/store-config'
import { isUnlocked } from '../lib/admin/auth'
import { useStore } from '../state/StoreContext'

// eslint-disable-next-line react-refresh/only-export-components
export function scrollToId(id: string) {
  if (window.location.hash.startsWith('#/admin') || window.location.hash.startsWith('#/pedidos')) {
    window.location.hash = '/'
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 120)
    return
  }
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

const navLeft = [
  { id: 'coleccion', label: 'Colección' },
  { id: 'categorias', label: 'Categorías' },
  { id: 'oficio', label: 'El oficio' },
]

export function Header({ route }: { route: string }) {
  const { units, setCartOpen } = useStore()
  const [scrolled, setScrolled] = useState(false)
  const [ping, setPing] = useState(false)
  const prevUnits = useRef(units)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (units > prevUnits.current) {
      setPing(true)
      const t = window.setTimeout(() => setPing(false), 900)
      prevUnits.current = units
      return () => window.clearTimeout(t)
    }
    prevUnits.current = units
  }, [units])

  const onAdmin = route.startsWith('/admin')

  return (
    <header className="fixed inset-x-0 top-0 z-40">
      {/* Al bajar, una bruma de arena (no una barra) mantiene el menú legible */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-(--mist) via-(--mist)/80 to-transparent transition-opacity duration-700 ${scrolled || onAdmin ? 'opacity-100' : 'opacity-0'}`}
      />
      <div className="relative mx-auto grid h-16 max-w-[1500px] grid-cols-[1fr_auto] items-center px-5 sm:h-24 sm:px-10 lg:grid-cols-[1fr_auto_1fr] lg:px-14 ink-halo">
        <nav className="hidden items-center gap-5 whitespace-nowrap lg:flex xl:gap-9" aria-label="Principal">
          {navLeft.map((n) => (
            <button key={n.id} className="link link-nav text-hueso!" onClick={() => scrollToId(n.id)}>
              {n.label}
            </button>
          ))}
        </nav>

        <a href="#/" className="group flex flex-col items-start leading-none lg:items-center" aria-label={`${storeConfig.brand}, inicio`}>
          <span className="font-serif text-[1.2rem] font-medium tracking-[0.22em] sm:text-[1.7rem] sm:tracking-[0.26em] lg:text-[1.45rem] xl:text-[1.75rem]">MARMOLINA</span>
          <span className="mt-1 hidden font-serif text-[0.98rem] text-ambar italic sm:block">arte a tu estilo</span>
        </a>

        <div className="flex items-center justify-end gap-4 whitespace-nowrap sm:gap-8 lg:gap-5 xl:gap-9 [&_.link]:max-sm:tracking-[0.14em]">
          {/* Solo aparece en este navegador mientras la sesión de administrador está abierta */}
          {isUnlocked() && (
            <a href="#/admin" className={`link link-nav ${onAdmin ? 'text-ambar!' : 'text-hueso!'}`} aria-current={onAdmin ? 'page' : undefined}>
              Taller
            </a>
          )}
          <button onClick={() => setCartOpen(true)} className="link link-nav min-h-11 text-hueso!" aria-label={`Abrir bolsa, ${units} productos`}>
            Bolsa <span className="tabular-nums" style={ping ? { animation: 'pulse-dot 0.9s var(--ease-expo)', borderRadius: 999 } : undefined}>({units})</span>
          </button>
        </div>
      </div>
    </header>
  )
}
