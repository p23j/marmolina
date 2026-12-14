import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { folderPhotos, type Ambiente, type Category, type CategoryId, type ColorVariant, type Product } from '../../data/products'
import { useCatalog } from '../../state/CatalogContext'
import { useDialogFocus, usePresence, useScrollLock } from '../../hooks/ui'
import { ACCEPTED_TYPES, MAX_PHOTO_MB, savePhoto } from '../../lib/catalog/photos'
import { formatMoney } from '../../lib/format'
import { ProductImage } from '../ProductImage'

const SIZE_PRESETS: { label: string; sizes: string[] }[] = [
  { label: 'Calzado 35–40', sizes: ['35', '36', '37', '38', '39', '40'] },
  { label: 'XS–XL', sizes: ['XS', 'S', 'M', 'L', 'XL'] },
  { label: 'Talla única', sizes: ['Única'] },
]

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'producto'

// eslint-disable-next-line react-refresh/only-export-components
export function blankProduct(cat: Category): Product {
  return {
    id: '',
    name: '',
    category: cat.id,
    tagline: '',
    description: '',
    price: 0,
    sizes: cat.defaultSizes,
    stock: Object.fromEntries(cat.defaultSizes.map((s) => [s, 0])),
    colors: [{ id: 'unico', name: 'Único', swatch: '#c9b79c', images: [] }],
    available: true,
    published: true,
  }
}

interface Props {
  /** Producto a editar; id vacío = nuevo. null = cerrado. */
  product: Product | null
  existingIds: string[]
  onClose: () => void
  onSave: (p: Product) => Promise<void>
}

/** Panel lateral de edición. Campos de línea, sin cajas. */
export function ProductEditor({ product, existingIds, onClose, onSave }: Props) {
  const { mounted, visible } = usePresence(!!product, 600)
  useScrollLock(!!product)
  const ref = useDialogFocus(!!product, onClose)
  const [last, setLast] = useState(product)
  if (product && product !== last) setLast(product)
  const shown = product ?? last
  if (!mounted || !shown) return null

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <div className={`absolute inset-0 bg-(--scrim) backdrop-blur-[3px] transition-opacity duration-500 ${visible ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pe-title"
        className={`sand-panel absolute inset-y-0 right-0 flex w-full flex-col outline-none transition-transform duration-600 ease-expo sm:w-[min(760px,96vw)] ${visible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <Form key={shown.id || 'nuevo'} initial={shown} existingIds={existingIds} onClose={onClose} onSave={onSave} />
      </div>
    </div>
  )
}

function Form({ initial, existingIds, onClose, onSave }: { initial: Product; existingIds: string[]; onClose: () => void; onSave: (p: Product) => Promise<void> }) {
  const isNew = !initial.id
  const [p, setP] = useState<Product>(() => structuredClone(initial))
  const [priceText, setPriceText] = useState(initial.price ? String(initial.price) : '')
  const [sizesText, setSizesText] = useState(initial.sizes.join(', '))
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [busyColor, setBusyColor] = useState<number | null>(null)
  const [pickerFor, setPickerFor] = useState<number | null>(null)

  const { categories, collections, categoryOf, ambienteOf } = useCatalog()
  const families = [...new Set(categories.map((c) => c.family))]
  const [trackStock, setTrackStock] = useState(!!initial.stock)
  const [stockText, setStockText] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initial.stock ?? {}).map(([k, v]) => [k, String(v)])),
  )
  const parsedSizes = sizesText.split(/[,;]/).map((x) => x.trim()).filter(Boolean)
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }))
  const setColor = (i: number, patch: Partial<ColorVariant>) => setP((x) => ({ ...x, colors: x.colors.map((c, ci) => (ci === i ? { ...c, ...patch } : c)) }))
  const cat = categoryOf(p.category)

  const upload = async (i: number, files: FileList | null) => {
    if (!files?.length) return
    setBusyColor(i)
    const added: string[] = []
    const failed: string[] = []
    for (const f of Array.from(files)) {
      try {
        added.push(await savePhoto(f))
      } catch (err) {
        failed.push((err as Error).message)
      }
    }
    setP((x) => ({ ...x, colors: x.colors.map((c, ci) => (ci === i ? { ...c, images: [...c.images, ...added] } : c)) }))
    setErrors(failed)
    setBusyColor(null)
  }

  const moveImage = (ci: number, from: number, to: number) => {
    const imgs = [...p.colors[ci].images]
    const [it] = imgs.splice(from, 1)
    imgs.splice(to, 0, it)
    setColor(ci, { images: imgs })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const price = Number(priceText.replace(/\D/g, ''))
    const sizes = sizesText.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
    const colors = p.colors.map((c, i) => ({ ...c, name: c.name.trim() || `Variante ${i + 1}`, id: c.id || slug(c.name) || `v${i + 1}` }))
    const errs: string[] = []
    if (!p.name.trim()) errs.push('Escribe el nombre del producto.')
    if (!price) errs.push('Escribe un precio mayor que cero.')
    if (!sizes.length) errs.push('Indica al menos una talla (o "Única").')
    const photos = colors.reduce((n, c) => n + c.images.length, 0)
    if (p.published && !photos) errs.push('Para publicarlo necesita al menos una foto real. Súbela o elígela de la carpeta, o desmarca "Publicado".')
    const ids = new Set(colors.map((c) => c.id))
    if (ids.size !== colors.length) errs.push('Dos variantes tienen el mismo nombre.')
    setErrors(errs)
    if (errs.length) return

    let id = initial.id
    if (!id) {
      id = slug(p.name)
      let n = 2
      while (existingIds.includes(id)) id = `${slug(p.name)}-${n++}`
    }
    // Las variantes sin fotos no se muestran en la tienda.
    const withPhotos = colors.filter((c) => c.images.length)
    setSaving(true)
    try {
      await onSave({
        ...p,
        id,
        name: p.name.trim(),
        tagline: p.tagline.trim(),
        description: p.description.trim(),
        price,
        sizes,
        stock: trackStock ? Object.fromEntries(sizes.map((sz) => [sz, Math.max(0, Number(stockText[sz] || 0))])) : undefined,
        colors: withPhotos.length ? withPhotos : colors.slice(0, 1),
      })
    } catch (err) {
      setErrors([(err as Error).message])
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="flex items-start justify-between gap-6 px-6 pt-6 pb-4 sm:px-10 sm:pt-9">
        <div>
          <p className="label text-lino!">{isNew ? 'Nuevo producto' : 'Editar producto'}</p>
          <h2 id="pe-title" className="mt-2 text-[2rem] leading-tight sm:text-[2.6rem]">
            {p.name.trim() || <em className="text-ambar italic">Sin nombre</em>}
          </h2>
        </div>
        <button type="button" onClick={onClose} className="cta-quiet shrink-0">
          Cerrar <span aria-hidden>✕</span>
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-12 overflow-y-auto px-6 pb-10 sm:px-10" data-scroll>
        {/* ── Datos ── */}
        <Group title="Datos">
          <Field label="Nombre" required>
            <input className="line-field" value={p.name} onChange={(e) => set('name', e.target.value)} maxLength={60} placeholder="Ej. Vestido de baño Coral" data-autofocus />
          </Field>
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <Field label="Categoría" required>
              <select
                className="line-field cursor-pointer"
                value={p.category}
                onChange={(e) => {
                  const c = e.target.value as CategoryId
                  set('category', c)
                  const def = categoryOf(c)?.defaultSizes
                  if (isNew && def) setSizesText(def.join(', '))
                }}
              >
                {families.map((f) => (
                  <optgroup key={f} label={f}>
                    {categories.filter((c) => c.family === f).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.family === c.name ? c.name : `${c.family} · ${c.name}`}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <Field label="Ambiente / estilo">
              <select className="line-field cursor-pointer" value={p.ambiente ?? ''} onChange={(e) => set('ambiente', (e.target.value || undefined) as Ambiente | undefined)}>
                <option value="">Según la categoría ({cat?.ambiente === 'playa' ? 'Playa' : 'Atardecer'})</option>
                <option value="playa">Playa</option>
                <option value="atardecer">Atardecer</option>
              </select>
            </Field>
            <Field label="Precio (COP)" required hint={Number(priceText) ? formatMoney(Number(priceText.replace(/\D/g, ''))) : 'Sin puntos ni signos'}>
              <input className="line-field tabular-nums" inputMode="numeric" value={priceText} onChange={(e) => setPriceText(e.target.value.replace(/[^\d]/g, ''))} placeholder="159000" />
            </Field>
            <Field label="Colección" hint={collections.length ? undefined : 'Crea colecciones en "Portada y categorías".'}>
              <select className="line-field cursor-pointer" value={p.collection ?? ''} onChange={(e) => set('collection', e.target.value || undefined)}>
                <option value="">Sin colección</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Distintivo">
              <select className="line-field cursor-pointer" value={p.badge ?? ''} onChange={(e) => set('badge', (e.target.value || undefined) as Product['badge'])}>
                <option value="">Ninguno</option>
                <option>Nuevo</option>
                <option>Favorito</option>
                <option>Últimas unidades</option>
              </select>
            </Field>
          </div>
          <Field label="Frase corta (va debajo del nombre)">
            <input className="line-field" value={p.tagline} onChange={(e) => set('tagline', e.target.value)} maxLength={70} placeholder="Ej. Lycra italiana y tiras cruzadas" />
          </Field>
          <Field label="Descripción">
            <textarea className="line-field resize-none" rows={3} value={p.description} onChange={(e) => set('description', e.target.value)} maxLength={400} />
          </Field>
        </Group>

        {/* ── Tallas y stock ── */}
        <Group title="Tallas y stock">
          <Field label="Tallas separadas por comas" required>
            <input className="line-field" value={sizesText} onChange={(e) => setSizesText(e.target.value)} placeholder="S, M, L" />
          </Field>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            {SIZE_PRESETS.map((s) => (
              <button key={s.label} type="button" className="cta-quiet" onClick={() => setSizesText(s.sizes.join(', '))}>
                + {s.label}
              </button>
            ))}
          </div>
          <Check
            checked={trackStock}
            onChange={setTrackStock}
            label="Controlar stock por talla"
            hint="La tienda solo deja pedir tallas con existencias y las descuenta en cada pedido."
          />
          {trackStock && (
            <div className="grid grid-cols-3 gap-x-5 gap-y-4 sm:grid-cols-6">
              {parsedSizes.map((sz) => (
                <label key={sz} className="block text-center">
                  <span className="label text-lino!">{sz}</span>
                  <input
                    className="line-field text-center font-serif text-xl tabular-nums"
                    inputMode="numeric"
                    value={stockText[sz] ?? '0'}
                    onChange={(e) => setStockText((m) => ({ ...m, [sz]: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                    aria-label={`Unidades en talla ${sz}`}
                  />
                </label>
              ))}
            </div>
          )}
        </Group>

        {/* ── Variantes y fotos ── */}
        <Group title="Variantes y fotos reales">
          <p className="-mt-4 text-sm text-arena">
            Cada variante (color, estampado) lleva sus fotos. La primera es la portada. Solo fotos reales: súbelas desde tu equipo o elígelas de la carpeta del proyecto.
          </p>
          {p.colors.map((c, ci) => (
            <div key={ci} className="border-b border-filete pb-8">
              <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
                <label className="flex items-end gap-3">
                  <span className="sr-only">Color de la muestra</span>
                  <input type="color" value={/^#[0-9a-f]{6}$/i.test(c.swatch) ? c.swatch : '#c9b79c'} onChange={(e) => setColor(ci, { swatch: e.target.value })} className="h-9 w-9 cursor-pointer rounded-full border-0 bg-transparent p-0" />
                </label>
                <Field label={`Variante ${ci + 1}`} className="min-w-40 flex-1">
                  <input className="line-field" value={c.name} onChange={(e) => setColor(ci, { name: e.target.value, id: isNew || !initial.colors[ci] ? slug(e.target.value) : c.id })} placeholder="Ej. Coral" />
                </Field>
                {p.colors.length > 1 && (
                  <button type="button" className="cta-quiet text-alerta!" onClick={() => setP((x) => ({ ...x, colors: x.colors.filter((_, i) => i !== ci) }))}>
                    Quitar variante
                  </button>
                )}
              </div>

              <ul className="mt-6 flex flex-wrap gap-6">
                {c.images.map((src, ii) => (
                  <li key={src} className="w-28 text-center">
                    <ProductImage src={src} alt={`Foto ${ii + 1}`} className="mx-auto h-28 w-28 object-contain" />
                    <span className="mt-2 block font-sans text-[0.65rem] font-semibold tracking-[0.12em] text-lino uppercase">{ii === 0 ? 'Portada' : `Foto ${ii + 1}`}</span>
                    <span className="mt-1 flex justify-center gap-3 text-sm">
                      {ii > 0 && (
                        <button type="button" className="text-arena hover:text-hueso" onClick={() => moveImage(ci, ii, ii - 1)} aria-label="Mover antes" title="Mover antes">
                          ←
                        </button>
                      )}
                      {ii < c.images.length - 1 && (
                        <button type="button" className="text-arena hover:text-hueso" onClick={() => moveImage(ci, ii, ii + 1)} aria-label="Mover después" title="Mover después">
                          →
                        </button>
                      )}
                      <button type="button" className="text-alerta hover:underline" onClick={() => setColor(ci, { images: c.images.filter((x) => x !== src) })} aria-label="Quitar foto" title="Quitar foto">
                        ✕
                      </button>
                    </span>
                  </li>
                ))}
                {!c.images.length && <li className="py-6 text-sm text-lino italic">Sin fotos todavía.</li>}
              </ul>

              <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2">
                <label className="link cursor-pointer text-ambar!">
                  {busyColor === ci ? 'Guardando fotos…' : '+ Subir fotos'}
                  <input type="file" accept={ACCEPTED_TYPES.join(',')} multiple className="sr-only" onChange={(e) => { void upload(ci, e.target.files); e.target.value = '' }} disabled={busyColor !== null} />
                </label>
                <button type="button" className="link" onClick={() => setPickerFor(pickerFor === ci ? null : ci)}>
                  {pickerFor === ci ? 'Ocultar fotos de la carpeta' : '+ Elegir de la carpeta'}
                </button>
              </div>
              <p className="mt-2 text-xs text-lino">JPG, PNG, WEBP o AVIF de hasta {MAX_PHOTO_MB} MB. Se guardan sin alterar.</p>

              {pickerFor === ci && (
                <FolderPicker
                  selected={c.images}
                  onPick={(src) => setColor(ci, { images: c.images.includes(src) ? c.images.filter((x) => x !== src) : [...c.images, src] })}
                />
              )}
            </div>
          ))}
          <button
            type="button"
            className="link"
            onClick={() => setP((x) => ({ ...x, colors: [...x.colors, { id: '', name: '', swatch: '#c9b79c', images: [] }] }))}
          >
            + Añadir variante
          </button>
        </Group>

        {/* ── Estado ── */}
        <Group title="Estado">
          <Check checked={p.published} onChange={(v) => set('published', v)} label="Publicado" hint="Visible en la tienda." />
          <Check checked={p.available} onChange={(v) => set('available', v)} label="Disponible" hint="Si lo desmarcas se muestra como agotado y no se puede pedir." />
          <Field label="Nota interna (no la ve el cliente)">
            <input className="line-field" value={p.internalNote ?? ''} onChange={(e) => set('internalNote', e.target.value || undefined)} />
          </Field>
          <p className="text-sm text-lino">
            Se mostrará en el ambiente <strong className="text-hueso">{ambienteOf(p) === 'playa' ? 'Playa' : 'Atardecer'}</strong>.
          </p>
        </Group>
      </div>

      <div className="border-t border-filete px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-10 sm:pb-6">
        {errors.length > 0 && (
          <ul className="mb-4 space-y-1 text-sm text-alerta" role="alert">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-6">
          <button className="cta cta-solid flex-1 sm:flex-none" disabled={saving || busyColor !== null}>
            {saving ? 'Guardando…' : isNew ? 'Crear producto' : 'Guardar cambios'}
          </button>
          <button type="button" className="cta-quiet" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  )
}

function FolderPicker({ selected, onPick }: { selected: string[]; onPick: (src: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <div ref={ref} className="mt-6">
      <p className="label text-lino!">Fotos reales de la carpeta ({folderPhotos.length}) · toca para añadir o quitar</p>
      <ul className="mt-4 grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-5">
        {folderPhotos.map((src) => {
          const on = selected.includes(src)
          return (
            <li key={src}>
              <button type="button" onClick={() => onPick(src)} className={`group w-full text-center transition-opacity ${on ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`} aria-pressed={on} title={src.replace('/images/catalog/', '')}>
                <ProductImage src={src} alt="" className="mx-auto h-20 w-full object-contain" />
                <span className={`mx-auto mt-1 block h-0.5 bg-ambar transition-[width] duration-500 ${on ? 'w-2/3' : 'w-0'}`} />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-6">
      <legend className="mb-6 font-serif text-xl text-ambar italic">{title}</legend>
      {children}
    </fieldset>
  )
}

function Field({ label, required, hint, className = '', children }: { label: string; required?: boolean; hint?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="label text-lino!">
        {label}
        {required && <span className="text-ambar"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-lino">{hint}</span>}
    </label>
  )
}

function Check({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-4">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-(--color-bahia)" />
      <span>
        <span className="block font-sans text-[0.8rem] font-semibold tracking-[0.1em] uppercase">{label}</span>
        <span className="block text-sm text-arena">{hint}</span>
      </span>
    </label>
  )
}
