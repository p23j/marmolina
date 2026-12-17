import { useState } from 'react'
import { formatDate, formatMoney, formatTime } from '../lib/format'
import type { Order } from '../lib/orders/types'
import { ProductImage } from './ProductImage'

/** Descarga .xlsx: listo → generando (línea de progreso ámbar) → descargado. */
export function ExcelButton({
  run,
  label = 'Descargar Excel',
  variant = 'line',
  className = '',
  disabled,
}: {
  run: () => Promise<void | { url: string; filename: string }>
  label?: string
  variant?: 'line' | 'solid'
  className?: string
  disabled?: boolean
}) {
  const [state, setState] = useState<'idle' | 'working' | 'done' | 'error'>('idle')
  const [file, setFile] = useState<{ url: string; filename: string } | null>(null)
  const click = async () => {
    if (state === 'working') return
    setState('working')
    try {
      const [res] = await Promise.all([run(), new Promise((r) => setTimeout(r, 300))])
      // Enlace de respaldo por si el navegador no descargó el archivo solo.
      if (res) {
        setFile(res)
        window.setTimeout(() => setFile((f) => (f === res ? null : f)), 110_000)
      }
      setState('done')
      window.setTimeout(() => setState('idle'), 2600)
    } catch (err) {
      console.error(err)
      setState('error')
      window.setTimeout(() => setState('idle'), 3200)
    }
  }
  return (
    <span className={`inline-flex flex-col items-start gap-2 ${className.includes('w-full') ? 'w-full' : ''}`}>
    <button onClick={click} disabled={disabled} aria-live="polite" className={`cta ${variant === 'solid' ? 'cta-solid' : ''} ${className}`}>
      {state === 'working' && (
        <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-ambar" style={{ animation: 'progress 0.7s var(--ease-expo) both' }} aria-hidden />
      )}
      <span className="font-serif text-base tracking-normal normal-case italic">xlsx</span>
      <span>{state === 'working' ? 'Generando…' : state === 'done' ? 'Listo ✓' : state === 'error' ? 'No se pudo generar' : label}</span>
    </button>
    {file && (
      <a href={file.url} download={file.filename} className="text-sm text-ambar underline underline-offset-4">
        ¿No se descargó? Toca aquí para guardar el Excel
      </a>
    )}
    </span>
  )
}

/** Resumen de pedido reutilizado en el recibo y en "Pedidos registrados". */
export function OrderSummary({ order }: { order: Order }) {
  const c = order.customer
  return (
    <div className="@container">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm @lg:grid-cols-3">
        <Info label="Fecha" value={formatDate(order.createdAt)} />
        <Info label="Hora" value={formatTime(order.createdAt)} />
        <Info label="Estado" value={order.status} />
        <Info label="Cliente" value={c.name} />
        <Info label="Teléfono / WhatsApp" value={c.phone} />
        <Info label="Correo" value={c.email || '—'} />
        <Info label="Ciudad" value={c.city} />
        <Info label="Dirección" value={c.address || '—'} wide />
        {c.notes && <Info label="Notas del pedido" value={c.notes} wide />}
      </dl>

      <div className="mt-6 border-t border-filete">
        <div className="hidden grid-cols-[1fr_4rem_7rem_7rem] gap-3 py-3 label text-lino! @lg:grid">
          <span>Producto</span>
          <span className="text-center">Cant.</span>
          <span className="text-right">Unitario</span>
          <span className="text-right">Subtotal</span>
        </div>
        <ul className="divide-y divide-filete border-t border-filete @lg:border-t-0">
          {order.lines.map((l) => (
            <li key={l.key} className="grid grid-cols-[3rem_1fr_auto] gap-3 py-4 @lg:grid-cols-[3rem_1fr_4rem_7rem_7rem] @lg:items-center">
              <ProductImage src={l.image} alt="" className="h-12 w-12 object-contain" />
              <div className="min-w-0">
                <p className="font-serif text-lg leading-tight italic">{l.name}</p>
                <p className="text-xs text-arena">
                  {l.colorName} · Talla {l.size}
                  <span className="@lg:hidden"> · {l.quantity} × {formatMoney(l.unitPrice)}</span>
                </p>
                {l.note && <p className="mt-1 text-xs text-ambar/90 italic">“{l.note}”</p>}
              </div>
              <span className="hidden text-center tabular-nums @lg:block">{l.quantity}</span>
              <span className="hidden text-right text-arena tabular-nums @lg:block">{formatMoney(l.unitPrice)}</span>
              <span className="text-right tabular-nums">{formatMoney(l.quantity * l.unitPrice)}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between border-t border-ambar/50 pt-5">
          <span className="label">
            Total · {order.units} {order.units === 1 ? 'unidad' : 'unidades'}
          </span>
          <span className="text-[1.4rem] tracking-[0.03em] text-ambar tabular-nums">{formatMoney(order.total)}</span>
        </div>
      </div>
    </div>
  )
}

function Info({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? 'col-span-2 @lg:col-span-3' : ''}>
      <dt className="label text-lino!">{label}</dt>
      <dd className="mt-1 break-words text-hueso">{value}</dd>
    </div>
  )
}
