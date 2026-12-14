import { useState } from 'react'
import type { Product } from '../../data/products'
import { useCatalog } from '../../state/CatalogContext'
import { useStore } from '../../state/StoreContext'

/**
 * Stock por talla, en la misma fila del producto:
 *  • − / + ajustan de a una unidad.
 *  • El número se puede escribir (ajuste exacto tras un conteo).
 *  • "Sumar fabricación" añade un lote a las tallas elegidas.
 */
export function StockEditor({ product: p }: { product: Product }) {
  const { patchProduct, moveStock } = useCatalog()
  const { notify } = useStore()
  const [batch, setBatch] = useState('')
  const [batchSizes, setBatchSizes] = useState<string[]>(p.sizes)

  if (!p.stock) {
    return (
      <div className="mt-5 pl-0 md:pl-[6.5rem]">
        <p className="max-w-[60ch] text-sm text-arena">
          Hoy este producto se puede pedir sin límite. Al activar el control, empieza con 0 unidades en cada talla (la tienda lo mostrará agotado) y luego cargas las existencias.
        </p>
        <button
          className="cta mt-4"
          onClick={() => patchProduct(p.id, { stock: Object.fromEntries(p.sizes.map((s) => [s, 0])) }).then(() => notify(`Stock activado para ${p.name}: carga las existencias`))}
        >
          Activar control de stock
        </button>
      </div>
    )
  }

  const setExact = (size: string, value: number) => patchProduct(p.id, { stock: { ...p.stock, [size]: Math.max(0, value) } })
  const n = Number(batch) || 0

  const addBatch = async () => {
    if (!n || !batchSizes.length) return
    await moveStock(batchSizes.map((size) => ({ productId: p.id, size, quantity: n })))
    notify(`Fabricación sumada: +${n} en ${batchSizes.length === p.sizes.length ? 'todas las tallas' : `talla ${batchSizes.join(', ')}`} de ${p.name}`)
    setBatch('')
  }

  return (
    <div className="mt-5 md:pl-[6.5rem]">
      <p className="label text-lino!">Existencias por talla</p>
      <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
        {p.sizes.map((s) => {
          const v = p.stock?.[s] ?? 0
          return (
            <li key={s} className="flex items-center justify-between gap-1 border-b border-filete">
              <span className="w-10 font-serif text-lg">{s}</span>
              <button className="grid h-11 w-9 place-items-center text-xl text-arena hover:text-hueso disabled:opacity-30" onClick={() => setExact(s, v - 1)} disabled={v <= 0} aria-label={`Restar una unidad a la talla ${s}`}>
                −
              </button>
              <input
                key={v}
                defaultValue={v}
                inputMode="numeric"
                className={`w-12 bg-transparent text-center font-serif text-xl tabular-nums outline-none ${v === 0 ? 'text-alerta' : ''}`}
                aria-label={`Unidades en talla ${s}`}
                onBlur={(e) => {
                  const next = Number(e.target.value.replace(/\D/g, '') || 0)
                  if (next !== v) setExact(s, next)
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
              />
              <button className="grid h-11 w-9 place-items-center text-xl text-arena hover:text-hueso" onClick={() => setExact(s, v + 1)} aria-label={`Sumar una unidad a la talla ${s}`}>
                +
              </button>
            </li>
          )
        })}
      </ul>

      <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-3">
        <label className="block">
          <span className="label block text-lino!">Sumar fabricación</span>
          <input className="line-field w-24 font-serif text-xl tabular-nums" inputMode="numeric" placeholder="0" value={batch} onChange={(e) => setBatch(e.target.value.replace(/\D/g, '').slice(0, 4))} />
        </label>
        <div className="flex flex-wrap gap-x-3 gap-y-1" role="group" aria-label="Tallas a las que se suma">
          {p.sizes.map((s) => {
            const on = batchSizes.includes(s)
            return (
              <button
                key={s}
                className={`min-h-11 min-w-9 font-serif text-lg underline-offset-4 ${on ? 'text-hueso underline decoration-ambar' : 'text-lino'}`}
                aria-pressed={on}
                onClick={() => setBatchSizes((b) => (on ? b.filter((x) => x !== s) : [...b, s]))}
              >
                {s}
              </button>
            )
          })}
        </div>
        <button className="cta" onClick={addBatch} disabled={!n || !batchSizes.length}>
          + Sumar {n || ''} {n ? (batchSizes.length > 1 ? `a ${batchSizes.length} tallas` : '') : ''}
        </button>
        <button className="cta-quiet text-lino!" onClick={() => window.confirm(`¿Dejar de controlar el stock de ${p.name}? Se podrá pedir sin límite.`) && patchProduct(p.id, { stock: undefined })}>
          Quitar control de stock
        </button>
      </div>
    </div>
  )
}
