import { useEffect, useMemo, useState } from 'react'
import { useDialogFocus, usePresence, useScrollLock } from '../hooks/ui'
import { exportOrdersXlsx, exportOrderXlsx, preloadExcel } from '../lib/excel/exportOrders'
import { formatDate, formatMoney, formatShortDate, formatTime } from '../lib/format'
import type { Order } from '../lib/orders/types'
import { useStore } from '../state/StoreContext'
import { CloseIcon, TrashIcon } from './Icons'
import { ExcelButton, OrderSummary } from './OrderParts'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function OrdersPage() {
  const { orders, removeOrder, clearOrders, notify, refreshOrders } = useStore()
  // Al abrir Pedidos se traen los de todos los clientes (nube).
  useEffect(() => {
    refreshOrders().catch((e: Error) => notify(e.message))
    void preloadExcel()
  }, [refreshOrders, notify])
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<{ title: string; body: string; action: () => Promise<void> } | null>(null)

  const list = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return orders
    return orders.filter((o) => normalize([o.id, o.customer.name, o.customer.phone, o.customer.city].join(' ')).includes(q))
  }, [orders, query])

  const totals = useMemo(
    () => ({ count: orders.length, units: orders.reduce((s, o) => s + o.units, 0), total: orders.reduce((s, o) => s + o.total, 0) }),
    [orders],
  )
  const open = orders.find((o) => o.id === openId) ?? null

  return (
    <section className="ink-halo" aria-labelledby="orders-title">
      <div className="grid gap-6 md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <h2 id="orders-title" className="text-[2.2rem] leading-[1.05] sm:text-[3rem]">
            Pedidos <em className="text-ambar italic">entrantes</em>
          </h2>
          <p className="mt-3 max-w-[50ch] text-arena">
            Cada pedido que confirma un cliente llega aquí y descuenta su stock. Descarga el Excel recopilatorio o el de un pedido. Borrar un pedido devuelve sus unidades al stock.
          </p>
        </div>
        <div className="hidden md:col-span-5 md:flex md:justify-end">
          <ExcelButton run={() => exportOrdersXlsx(orders)} label="Descargar pedidos (.xlsx)" variant="solid" disabled={!orders.length} />
        </div>
      </div>

      <dl className="mt-10 grid grid-cols-3 border-y border-filete">
        {[
          ['Pedidos', String(totals.count)],
          ['Unidades', String(totals.units)],
          ['Total', formatMoney(totals.total)],
        ].map(([k, v], i) => (
          <div key={k} className={`py-7 ${i ? 'border-l border-filete pl-4 sm:pl-8' : ''}`}>
            <dt className="label text-lino!">{k}</dt>
            <dd className="mt-3 font-serif text-xl tabular-nums lining-nums [overflow-wrap:anywhere] sm:text-[2.8rem]">{v}</dd>
          </div>
        ))}
      </dl>

      {orders.length === 0 ? (
        <div className="mt-16 border-b border-filete py-24 text-center">
          <p className="font-serif text-4xl">Aún no hay <em className="text-ambar">pedidos</em></p>
          <p className="mt-2 text-arena">Cuando un cliente confirme un pedido desde la bolsa aparecerá aquí.</p>
          <a href="#/" className="link mt-8">Ver la tienda <span className="arrow">→</span></a>
        </div>
      ) : (
        <>
          <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <label className="relative sm:w-80">
              <span className="sr-only">Buscar pedido</span>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por ID, cliente, ciudad…" className="line-field py-2.5 text-sm" />
            </label>
            <button
              className="cta-quiet self-start text-alerta! hover:text-alerta"
              onClick={() =>
                setConfirm({
                  title: 'Borrar todos los pedidos',
                  body: `Se eliminarán ${orders.length} pedidos guardados en este navegador y el consecutivo volverá a 0001. Sus unidades vuelven al stock. Descarga antes el Excel si lo necesitas. Esta acción no se puede deshacer.`,
                  action: async () => {
                    await clearOrders()
                    notify('Pedidos de prueba eliminados')
                  },
                })
              }
            >
              <TrashIcon width={18} /> Limpiar pedidos de prueba
            </button>
          </div>

          {/* Escritorio: tabla */}
          <div className="mt-10 hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-filete-fuerte">
                <tr>
                  <th className="label px-5 py-4 text-left font-medium text-lino!">Pedido</th>
                  <th className="label px-5 py-4 text-left font-medium text-lino!">Fecha</th>
                  <th className="label px-5 py-4 text-left font-medium text-lino!">Cliente</th>
                  <th className="label px-5 py-4 text-left font-medium text-lino!">Ciudad</th>
                  <th className="label px-5 py-4 text-center font-medium text-lino!">Unid.</th>
                  <th className="label px-5 py-4 text-right font-medium text-lino!">Total</th>
                  <th className="px-5 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-filete border-b border-filete">
                {list.map((o) => (
                  <tr key={o.id} className="group cursor-pointer transition-colors hover:bg-(--mist)/60" onClick={() => setOpenId(o.id)}>
                    <td className="px-5 py-6 font-serif text-lg whitespace-nowrap italic lining-nums transition-colors group-hover:text-ambar">{o.id}{o.recovered && <span className="ml-2 font-sans text-[0.6rem] font-semibold tracking-[0.14em] text-ambar not-italic uppercase">Recuperado</span>}</td>
                    <td className="px-5 py-4 whitespace-nowrap text-arena tabular-nums">{formatShortDate(o.createdAt)}<span className="block text-xs text-lino">{formatTime(o.createdAt)}</span></td>
                    <td className="px-5 py-4 text-hueso">{o.customer.name}<span className="block text-xs text-lino">{o.customer.phone}</span></td>
                    <td className="px-5 py-4 text-arena">{o.customer.city}</td>
                    <td className="px-5 py-4 text-center tabular-nums">{o.units}</td>
                    <td className="px-5 py-4 text-right whitespace-nowrap text-ambar tabular-nums">{formatMoney(o.total)}</td>
                    <td className="px-5 py-4 text-right">
                      <button className="link whitespace-nowrap text-arena! group-hover:text-hueso!" onClick={(e) => { e.stopPropagation(); setOpenId(o.id) }}>
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Móvil: tarjetas */}
          <ul className="mt-8 border-t border-filete md:hidden">
            {list.map((o) => (
              <li key={o.id}>
                <button onClick={() => setOpenId(o.id)} className="w-full border-b border-filete py-5 text-left">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-serif text-lg italic lining-nums">{o.id}</span>
                    <span className="text-ambar tabular-nums">{formatMoney(o.total)}</span>
                  </div>
                  <p className="mt-1 text-hueso">{o.customer.name}</p>
                  <p className="mt-1 text-xs text-lino">{formatDate(o.createdAt)} · {formatTime(o.createdAt)} · {o.customer.city} · {o.units} {o.units === 1 ? 'unidad' : 'unidades'}</p>
                </button>
              </li>
            ))}
          </ul>
          {list.length === 0 && <p className="mt-8 text-center text-arena">Ningún pedido coincide con “{query}”.</p>}
        </>
      )}

      {/* Botón de exportar fijo en móvil, a la altura del pulgar */}
      {orders.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-(--mist) via-(--mist)/90 to-transparent px-5 pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          <ExcelButton run={() => exportOrdersXlsx(orders)} label={`Descargar ${orders.length} ${orders.length === 1 ? 'pedido' : 'pedidos'} (.xlsx)`} variant="solid" className="w-full" />
        </div>
      )}

      <OrderDetail
        order={open}
        onClose={() => setOpenId(null)}
        onDelete={(o) =>
          setConfirm({
            title: `Borrar ${o.id}`,
            body: `Se eliminará el pedido de ${o.customer.name} y ${o.units === 1 ? 'su unidad vuelve' : `sus ${o.units} unidades vuelven`} al stock. Esta acción no se puede deshacer.`,
            action: async () => {
              setOpenId(null)
              await removeOrder(o.id)
              notify(`Pedido ${o.id} eliminado`)
            },
          })
        }
      />
      <ConfirmDialog state={confirm} onClose={() => setConfirm(null)} />
    </section>
  )
}

function OrderDetail({ order, onClose, onDelete }: { order: Order | null; onClose: () => void; onDelete: (o: Order) => void }) {
  const [last, setLast] = useState<Order | null>(order)
  if (order && order !== last) setLast(order)
  const { mounted, visible } = usePresence(!!order, 480)
  useScrollLock(!!order)
  const ref = useDialogFocus(!!order, onClose)
  const o = order ?? last
  if (!mounted || !o) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div className={`absolute inset-0 bg-(--scrim) backdrop-blur-[3px] transition-opacity duration-500 ${visible ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="od-title"
        className={`relative flex max-h-[94dvh] w-full max-w-3xl flex-col sand-panel outline-none transition-[transform,opacity] duration-500 ease-expo  ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
        }`}
      >
        <header className="flex items-center justify-between border-b border-filete px-5 py-4 sm:px-8">
          <div>
            <p className="label text-lino!">Pedido</p>
            <h2 id="od-title" className="mt-2 font-serif text-[2.2rem] leading-none italic lining-nums">{o.id}</h2>
          </div>
          <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full text-arena hover:text-hueso" aria-label="Cerrar">
            <CloseIcon />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8">
          <OrderSummary order={o} />
        </div>
        <footer className="flex flex-col-reverse gap-2 border-t border-filete px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-between sm:px-8">
          <button onClick={() => onDelete(o)} className="cta-quiet text-alerta!">
            <TrashIcon width={18} /> Borrar pedido
          </button>
          <ExcelButton run={() => exportOrderXlsx(o)} label="Descargar este pedido (.xlsx)" variant="solid" />
        </footer>
      </div>
    </div>
  )
}

function ConfirmDialog({ state, onClose }: { state: { title: string; body: string; action: () => Promise<void> } | null; onClose: () => void }) {
  const { mounted, visible } = usePresence(!!state, 320)
  const ref = useDialogFocus(!!state, onClose)
  const [last, setLast] = useState(state)
  if (state && state !== last) setLast(state)
  const s = state ?? last
  if (!mounted || !s) return null
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4">
      <div className={`absolute inset-0 bg-(--scrim) transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cd-title"
        className={`sand-panel relative w-full max-w-md p-7 outline-none transition-[transform,opacity] duration-300 ease-expo ${
          visible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
      >
        <h2 id="cd-title" className="text-3xl text-hueso">{s.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-arena">{s.body}</p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button className="cta" onClick={onClose} data-autofocus>
            Cancelar
          </button>
          <button
            className="cta border-alerta! text-alerta! hover:text-espresso!"
            onClick={async () => {
              await s.action()
              onClose()
            }}
          >
            Sí, borrar
          </button>
        </div>
      </div>
    </div>
  )
}
