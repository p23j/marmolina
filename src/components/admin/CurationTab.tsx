import { useState, type ReactNode } from 'react'
import { ambientes, type Ambiente, type Category, type Collection } from '../../data/products'
import { useCatalog } from '../../state/CatalogContext'
import { useStore } from '../../state/StoreContext'
import { ProductImage } from '../ProductImage'

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)

const uniqueId = (base: string, taken: string[]) => {
  let id = slug(base) || 'item'
  let n = 2
  while (taken.includes(id)) id = `${slug(base) || 'item'}-${n++}`
  return id
}

const move = <T,>(list: T[], i: number, d: -1 | 1) => {
  const j = i + d
  if (j < 0 || j >= list.length) return list
  const next = [...list]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

/** Portada por ambiente, categorías y colecciones. Sin cajas: filas con filete. */
export function CurationTab() {
  return (
    <div className="space-y-20">
      <FeaturedSection />
      <CategoriesSection />
      <CollectionsSection />
    </div>
  )
}

function Section({ title, lead, children }: { title: ReactNode; lead: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-[2rem] leading-tight sm:text-[2.4rem]">{title}</h2>
      <p className="mt-2 max-w-[60ch] text-arena">{lead}</p>
      <div className="mt-8">{children}</div>
    </section>
  )
}

/* ───────── Portada ───────── */

function FeaturedSection() {
  const { catalog, featured, setFeatured, ambienteOf } = useCatalog()
  const { notify } = useStore()
  return (
    <Section title={<>Producto de <em className="text-ambar italic">portada</em></>} lead="La pieza protagonista de la primera pantalla en cada ambiente. Si eliges «Automático», se usa la primera pieza publicada de ese ambiente.">
      <div className="grid gap-12 md:grid-cols-2">
        {ambientes.map((a) => {
          const options = catalog.filter((p) => ambienteOf(p) === a.id)
          const current = options.find((p) => p.id === featured[a.id])
          const shown = current ?? options[0]
          return (
            <div key={a.id}>
              <p className="font-serif text-2xl italic">{a.name}</p>
              <p className="label mt-1 text-lino!">{a.lead}</p>
              <div className="mt-5 flex items-center gap-5">
                <span className="grid h-28 w-28 shrink-0 place-items-center">
                  {shown?.colors[0]?.images[0] ? <ProductImage src={shown.colors[0].images[0]} alt="" className="max-h-28 w-full object-contain" /> : <span className="text-xs text-lino italic">Sin piezas</span>}
                </span>
                <label className="block min-w-0 flex-1">
                  <span className="label text-lino!">Pieza de portada</span>
                  <select
                    className="line-field cursor-pointer"
                    value={current?.id ?? ''}
                    disabled={!options.length}
                    onChange={(e) => setFeatured(a.id, e.target.value || undefined).then(() => notify(`Portada de ${a.name} actualizada`))}
                  >
                    <option value="">Automático{options[0] ? ` (${options[0].name})` : ''}</option>
                    {options.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  {!options.length && <span className="mt-1 block text-xs text-lino">Aún no hay piezas publicadas en este ambiente.</span>}
                </label>
              </div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}

/* ───────── Categorías ───────── */

function CategoriesSection() {
  const { categories, products, saveCategories, patchProduct } = useCatalog()
  const { notify } = useStore()
  const [draft, setDraft] = useState<Category[]>(categories)
  const [base, setBase] = useState(categories)
  if (categories !== base) {
    setBase(categories)
    setDraft(categories)
  }
  const dirty = JSON.stringify(draft) !== JSON.stringify(categories)
  const count = (id: string) => products.filter((p) => p.category === id).length
  const setAt = (i: number, patch: Partial<Category>) => setDraft((d) => d.map((c, ci) => (ci === i ? { ...c, ...patch } : c)))
  const families = [...new Set(draft.map((c) => c.family).filter(Boolean))]

  const remove = async (i: number) => {
    const c = draft[i]
    const n = count(c.id)
    const others = draft.filter((x) => x.id !== c.id)
    if (!others.length) return notify('Debe quedar al menos una categoría')
    if (n) {
      const target = others[0]
      if (!window.confirm(`"${c.name}" tiene ${n} ${n === 1 ? 'producto' : 'productos'}. ¿Moverlos a "${target.name}" y eliminar la categoría?`)) return
      for (const p of products.filter((x) => x.category === c.id)) await patchProduct(p.id, { category: target.id })
    }
    setDraft(others)
  }

  const save = async () => {
    const clean = draft.map((c) => ({
      ...c,
      name: c.name.trim() || 'Sin nombre',
      family: c.family.trim() || c.name.trim() || 'General',
      defaultSizes: c.defaultSizes.map((s) => s.trim()).filter(Boolean),
    }))
    await saveCategories(clean)
    notify('Categorías guardadas')
  }

  return (
    <Section title={<>Categorías</>} lead="El orden de esta lista es el orden de las pestañas y del catálogo en la tienda. Cada categoría define el ambiente por defecto de sus productos y las tallas sugeridas para productos nuevos.">
      <datalist id="familias">
        {families.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      <ul className="border-t border-filete-fuerte">
        {draft.map((c, i) => (
          <li key={c.id} className="grid grid-cols-[auto_1fr] items-end gap-x-4 gap-y-3 border-b border-filete py-5 md:grid-cols-[auto_1.4fr_1.2fr_0.9fr_1.4fr_auto] md:gap-x-6">
            <div className="row-span-5 flex flex-col self-center md:row-span-1">
              <button className="grid h-10 w-10 place-items-center text-arena hover:text-hueso disabled:opacity-25" onClick={() => setDraft((d) => move(d, i, -1))} disabled={i === 0} aria-label={`Subir ${c.name}`}>↑</button>
              <button className="grid h-10 w-10 place-items-center text-arena hover:text-hueso disabled:opacity-25" onClick={() => setDraft((d) => move(d, i, 1))} disabled={i === draft.length - 1} aria-label={`Bajar ${c.name}`}>↓</button>
            </div>
            <label className="block">
              <span className="label text-lino!">Nombre · {count(c.id)} {count(c.id) === 1 ? 'producto' : 'productos'}</span>
              <input className="line-field font-serif text-lg" value={c.name} onChange={(e) => setAt(i, { name: e.target.value })} />
            </label>
            <label className="block">
              <span className="label text-lino!">Grupo</span>
              <input className="line-field" list="familias" value={c.family} onChange={(e) => setAt(i, { family: e.target.value })} placeholder="Zapatos, Espadriles…" />
            </label>
            <label className="block">
              <span className="label text-lino!">Ambiente</span>
              <select className="line-field cursor-pointer" value={c.ambiente} onChange={(e) => setAt(i, { ambiente: e.target.value as Ambiente })}>
                {ambientes.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label text-lino!">Tallas sugeridas</span>
              <input className="line-field" value={c.defaultSizes.join(', ')} onChange={(e) => setAt(i, { defaultSizes: e.target.value.split(',') })} placeholder="S, M, L" />
            </label>
            <button className="cta-quiet col-start-2 justify-self-start text-alerta! md:col-start-auto" onClick={() => remove(i)}>
              Eliminar
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
        <button
          className="link"
          onClick={() =>
            setDraft((d) => [...d, { id: uniqueId('nueva categoria', d.map((c) => c.id)), name: 'Nueva categoría', family: 'Accesorios de playa', ambiente: 'playa', tagline: '', defaultSizes: ['Única'] }])
          }
        >
          + Nueva categoría
        </button>
        <button className="cta cta-solid" onClick={save} disabled={!dirty}>
          Guardar categorías
        </button>
        {dirty && (
          <button className="cta-quiet" onClick={() => setDraft(categories)}>
            Descartar cambios
          </button>
        )}
      </div>
    </Section>
  )
}

/* ───────── Colecciones ───────── */

function CollectionsSection() {
  const { collections, products, saveCollections, patchProduct, ambienteOf } = useCatalog()
  const { notify } = useStore()
  const [draft, setDraft] = useState<Collection[]>(collections)
  const [base, setBase] = useState(collections)
  const [assigning, setAssigning] = useState<string | null>(null)
  if (collections !== base) {
    setBase(collections)
    setDraft(collections)
  }
  const dirty = JSON.stringify(draft) !== JSON.stringify(collections)
  const saved = new Set(collections.map((c) => c.id))
  const setAt = (i: number, patch: Partial<Collection>) => setDraft((d) => d.map((c, ci) => (ci === i ? { ...c, ...patch } : c)))

  const save = async () => {
    await saveCollections(draft.map((c) => ({ ...c, name: c.name.trim() || 'Sin nombre', tagline: c.tagline?.trim() || undefined })))
    notify('Colecciones guardadas')
  }

  return (
    <Section title={<>Colecciones de <em className="text-ambar italic">temporada</em></>} lead="Agrupan piezas de distintas categorías (por ejemplo «Verano 2027»). En la tienda aparecen como filtro cuando tienen productos publicados.">
      {draft.length === 0 && <p className="border-y border-filete py-8 text-center text-arena italic">Aún no hay colecciones.</p>}
      <ul className={draft.length ? 'border-t border-filete-fuerte' : ''}>
        {draft.map((c, i) => {
          const members = products.filter((p) => p.collection === c.id)
          return (
            <li key={c.id} className="border-b border-filete py-5">
              <div className="grid grid-cols-[auto_1fr] items-end gap-x-4 gap-y-3 md:grid-cols-[auto_1.2fr_2fr_auto_auto] md:gap-x-6">
                <div className="row-span-4 flex flex-col self-center md:row-span-1">
                  <button className="grid h-10 w-10 place-items-center text-arena hover:text-hueso disabled:opacity-25" onClick={() => setDraft((d) => move(d, i, -1))} disabled={i === 0} aria-label={`Subir ${c.name}`}>↑</button>
                  <button className="grid h-10 w-10 place-items-center text-arena hover:text-hueso disabled:opacity-25" onClick={() => setDraft((d) => move(d, i, 1))} disabled={i === draft.length - 1} aria-label={`Bajar ${c.name}`}>↓</button>
                </div>
                <label className="block">
                  <span className="label text-lino!">Nombre · {members.length} {members.length === 1 ? 'pieza' : 'piezas'}</span>
                  <input className="line-field font-serif text-lg" value={c.name} onChange={(e) => setAt(i, { name: e.target.value })} />
                </label>
                <label className="block">
                  <span className="label text-lino!">Frase (opcional)</span>
                  <input className="line-field" value={c.tagline ?? ''} onChange={(e) => setAt(i, { tagline: e.target.value })} />
                </label>
                <button className="link col-start-2 justify-self-start md:col-start-auto" onClick={() => setAssigning(assigning === c.id ? null : c.id)} disabled={!saved.has(c.id)} title={saved.has(c.id) ? '' : 'Guarda la colección primero'}>
                  {assigning === c.id ? 'Cerrar' : 'Asignar piezas'}
                </button>
                <button className="cta-quiet col-start-2 justify-self-start text-alerta! md:col-start-auto" onClick={() => setDraft((d) => d.filter((x) => x.id !== c.id))}>
                  Eliminar
                </button>
              </div>
              {assigning === c.id && (
                <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3 lg:grid-cols-4">
                  {products.map((p) => {
                    const on = p.collection === c.id
                    return (
                      <li key={p.id}>
                        <label className="flex min-h-11 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={on}
                            className="h-4 w-4 accent-(--color-bahia)"
                            onChange={() => patchProduct(p.id, { collection: on ? undefined : c.id })}
                          />
                          <span className="text-sm">
                            {p.name}
                            <span className="block text-xs text-lino">{ambienteOf(p) === 'playa' ? 'Playa' : 'Atardecer'}{p.collection && !on ? ' · en otra colección' : ''}</span>
                          </span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
        <button className="link" onClick={() => setDraft((d) => [...d, { id: uniqueId('coleccion', d.map((c) => c.id)), name: 'Nueva colección' }])}>
          + Nueva colección
        </button>
        <button className="cta cta-solid" onClick={save} disabled={!dirty}>
          Guardar colecciones
        </button>
        {dirty && (
          <button className="cta-quiet" onClick={() => setDraft(collections)}>
            Descartar cambios
          </button>
        )}
      </div>
    </Section>
  )
}
