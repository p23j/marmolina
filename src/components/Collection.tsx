import { useEffect, useMemo, useState } from 'react'
import type { CategoryId } from '../data/products'
import { useRevealAll } from '../hooks/ui'
import { useAmbienteCatalog, useCatalog } from '../state/CatalogContext'
import { AmbienteSwitch } from './AmbienteSwitch'
import { Shoe } from './Shoe'

type Sort = 'destacados' | 'precio-asc' | 'precio-desc' | 'nombre'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/* Composición orgánica sobre la arena: cada par con su leve giro y desfase. */
const tilts = [-4, 3, -2, 5, -5, 2, 4, -3]
const offsets = ['0rem', '4.5rem', '1.5rem', '6rem', '2.5rem', '0rem', '5rem', '1rem']

/** En móvil, la barra de filtros se esconde al bajar y vuelve al subir. */
function useHideOnScrollDown() {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLSelectElement
      if (window.innerWidth >= 640 || typing) setHidden(false)
      else if (y > last + 6 && y > 400) setHidden(true)
      else if (y < last - 6) setHidden(false)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return hidden
}

export function Collection({ category: chosen, setCategory }: { category: CategoryId | 'todo'; setCategory: (c: CategoryId | 'todo') => void }) {
  const barHidden = useHideOnScrollDown()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('destacados')
  const [coll, setColl] = useState<string>('todas')
  const { ambiente, setAmbiente, categories, collections } = useCatalog()
  const catalog = useAmbienteCatalog()
  // Colecciones con piezas en este ambiente (las vacías no se muestran al cliente)
  const colls = collections.filter((c) => catalog.some((p) => p.collection === c.id))
  const activeColl = colls.some((c) => c.id === coll) ? coll : 'todas'
  const playa = ambiente === 'playa'
  const cats = categories.filter((c) => c.ambiente === ambiente || catalog.some((p) => p.category === c.id))
  const unit = (n: number) => (playa ? (n === 1 ? 'pieza' : 'piezas') : n === 1 ? 'par' : 'pares')
  // Si la categoría elegida no existe en este ambiente, se muestra todo.
  const category = chosen !== 'todo' && !cats.some((c) => c.id === chosen) ? 'todo' : chosen

  const results = useMemo(() => {
    const q = normalize(query.trim())
    let list = catalog.filter((p) => (category === 'todo' || p.category === category) && (activeColl === 'todas' || p.collection === activeColl))
    if (q) {
      list = list.filter((p) =>
        normalize([p.name, p.tagline, p.description, ...p.colors.map((c) => c.name), categories.find((c) => c.id === p.category)?.name ?? ''].join(' ')).includes(q),
      )
    }
    const sorted = [...list]
    if (sort === 'precio-asc') sorted.sort((a, b) => a.price - b.price)
    if (sort === 'precio-desc') sorted.sort((a, b) => b.price - a.price)
    if (sort === 'nombre') sorted.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    return sorted
  }, [catalog, categories, category, activeColl, query, sort])

  useRevealAll([results])

  return (
    <section id="coleccion" className="scroll-mt-20 pb-28 sm:pb-40" aria-labelledby="col-title">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10 lg:px-14">
        <div className="ink-halo grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-serif text-xl text-ambar italic" data-reveal>{playa ? 'Ambiente playa' : 'Ambiente atardecer'}</p>
            <h2 id="col-title" className="mt-4 text-[2.6rem] leading-[1.02] sm:text-[3.8rem]" data-reveal style={{ ['--d' as string]: '80ms' }}>
              {catalog.length ? `${catalog.length} ${unit(catalog.length)} ${playa ? 'para la orilla' : 'para la última luz'}` : playa ? 'La orilla se prepara' : 'Sin piezas por ahora'}
            </h2>
          </div>
          <p className="max-w-[40ch] text-arena lg:col-span-5" data-reveal style={{ ['--d' as string]: '160ms' }}>
            {playa
              ? 'Vestidos de baño y accesorios de playa. Toca una pieza para elegir variante, talla y cantidad.'
              : 'Zapatos y espadriles. Toca un par para elegir color, talla y cantidad. Tu bolsa se convierte en pedido en un par de pasos.'}
          </p>
        </div>

        {/* Categorías y búsqueda: texto flotante, sin barras */}
        <div id="categorias" className={`ink-halo sticky top-16 z-20 mt-12 scroll-mt-24 py-3 transition-[transform,opacity] duration-500 ease-expo sm:top-24 ${barHidden ? 'max-sm:pointer-events-none max-sm:-translate-y-[130%] max-sm:opacity-0' : ''}`}>
          <div className="pointer-events-none absolute -inset-x-16 -inset-y-8 -z-10 bg-(--mist)/85 backdrop-blur-md sm:bg-(--mist)/55 [mask-image:radial-gradient(closest-side,black_35%,transparent)]" />
          <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:gap-10">
            <AmbienteSwitch className="pt-1 pb-1 xl:border-r xl:border-filete xl:pr-10" />
            <div className="no-scrollbar -mx-5 flex gap-7 overflow-x-auto px-5 sm:mx-0 sm:px-0 xl:flex-1" role="group" aria-label="Filtrar por categoría">
              {[{ id: 'todo' as const, name: 'Todo' }, ...cats].map((c) => (
                <button key={c.id} className="tab text-arena! aria-pressed:text-hueso!" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>
                  {c.name}
                  <sup className="text-[0.6rem] text-lino">{c.id === 'todo' ? catalog.length : catalog.filter((p) => p.category === c.id).length}</sup>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-6">
              <label className="relative flex-1 xl:w-64 xl:flex-none">
                <span className="sr-only">Buscar en la colección</span>
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={playa ? 'Buscar — color, tela, talla' : 'Buscar — yute, dorada, azul'} className="line-field py-2 text-sm" />
              </label>
              <label className="relative shrink-0">
                <span className="sr-only">Ordenar</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="cursor-pointer appearance-none bg-transparent py-2 pr-5 font-sans text-[0.75rem] font-semibold tracking-[0.1em] uppercase outline-none">
                  <option value="destacados">Orden del taller</option>
                  <option value="precio-asc">Menor precio</option>
                  <option value="precio-desc">Mayor precio</option>
                  <option value="nombre">Nombre</option>
                </select>
                <span className="pointer-events-none absolute top-1/2 right-0 -translate-y-1/2 text-[0.6rem]">▾</span>
              </label>
            </div>
          </div>
        </div>

        {colls.length > 0 && (
          <div className="ink-halo no-scrollbar -mx-5 mt-8 flex items-baseline gap-6 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="group" aria-label="Filtrar por colección">
            <span className="shrink-0 font-serif text-lg text-ambar italic">Colecciones</span>
            {[{ id: 'todas', name: 'Todas' }, ...colls].map((c) => (
              <button key={c.id} className="tab" aria-pressed={activeColl === c.id} onClick={() => setColl(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        )}

        <p className="ink-halo label mt-8 text-lino!" aria-live="polite">
          {results.length} {unit(results.length)}
          {category !== 'todo' && <> · {categories.find((c) => c.id === category)?.name}</>}
          {activeColl !== 'todas' && <> · {colls.find((c) => c.id === activeColl)?.name}</>}
          {query && <> · “{query}”</>}
        </p>

        {catalog.length === 0 ? (
          <div className="ink-halo mx-auto max-w-2xl py-24 text-center">
            <p className="font-serif text-4xl sm:text-5xl">
              {playa ? <>Los vestidos de baño <em className="text-ambar">llegan pronto</em></> : <>Nada por aquí, <em className="text-ambar">todavía</em></>}
            </p>
            <p className="mx-auto mt-6 max-w-[46ch] text-arena">
              {playa
                ? 'Estamos fotografiando la colección de playa en el taller. Mientras tanto, mira los zapatos y espadriles.'
                : 'Mira la colección de playa mientras preparamos nuevas piezas.'}
            </p>
            <button className="link mt-8" onClick={() => setAmbiente(playa ? 'atardecer' : 'playa')}>
              {playa ? 'Ver zapatos y espadriles' : 'Ver la colección de playa'} <span className="arrow">→</span>
            </button>
          </div>
        ) : results.length === 0 ? (
          <div className="ink-halo py-24 text-center">
            <p className="font-serif text-4xl">Nada por aquí, <em className="text-ambar">todavía</em></p>
            <button className="link mt-8" onClick={() => { setQuery(''); setCategory('todo'); setColl('todas') }}>Ver toda la colección</button>
          </div>
        ) : (
          <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-16 sm:gap-x-10 md:grid-cols-3 md:gap-y-24 xl:grid-cols-4">
            {results.map((p, i) => (
              <li key={p.id} className="md:mt-[var(--off)]" style={{ ['--off' as string]: offsets[i % offsets.length] }}>
                <Shoe product={p} tilt={tilts[i % tilts.length]} delay={(i % 4) * 90} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
