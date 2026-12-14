import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { useDialogFocus, usePresence, useScrollLock } from '../hooks/ui'
import { formatMoney } from '../lib/format'
import { whatsappLink } from '../lib/orders/repository'
import type { Customer, Order } from '../lib/orders/types'
import { useStore } from '../state/StoreContext'
import { ProductImage } from './ProductImage'
import { BackIcon, CheckIcon, MinusIcon, NoteIcon, PlusIcon, TrashIcon } from './Icons'
import { OrderSummary } from './OrderParts'

type Step = 'bag' | 'checkout' | 'done'

export function CartDrawer() {
  const { cartOpen, setCartOpen } = useStore()
  const [step, setStep] = useState<Step>('bag')
  const [placed, setPlaced] = useState<Order | null>(null)
  const { mounted, visible } = usePresence(cartOpen, 480)
  useScrollLock(cartOpen)
  const close = () => setCartOpen(false)
  const ref = useDialogFocus(cartOpen, close)

  // Al cerrar después de confirmar, la próxima vez abre en la bolsa.
  useEffect(() => {
    if (!cartOpen && step === 'done') {
      const t = window.setTimeout(() => {
        setStep('bag')
        setPlaced(null)
      }, 500)
      return () => window.clearTimeout(t)
    }
  }, [cartOpen, step])

  useEffect(() => {
    ref.current?.querySelector('[data-scroll]')?.scrollTo({ top: 0 })
  }, [step, ref])

  if (!mounted) return null

  const titles: Record<Step, string> = { bag: 'Tu bolsa', checkout: 'Datos de entrega', done: 'Pedido confirmado' }

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <div className={`absolute inset-0 bg-(--scrim) backdrop-blur-[3px] transition-opacity duration-500 ease-expo ${visible ? 'opacity-100' : 'opacity-0'}`} onClick={close} />
      <aside
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className={`absolute inset-x-0 top-[max(1.5rem,env(safe-area-inset-top))] bottom-0 sand-panel flex flex-col outline-none md:top-0 transition-transform duration-700 ease-expo md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-[480px] md:rounded-none md:border-y-0 md:border-r-0 ${
          visible ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-x-full md:translate-y-0'
        }`}
      >
        <header className="flex items-center gap-2 border-b border-filete px-5 py-4 sm:px-8 sm:py-7">
          {step === 'checkout' && (
            <button onClick={() => setStep('bag')} className="grid h-11 w-11 place-items-center rounded-full text-arena hover:text-hueso" aria-label="Volver a la bolsa">
              <BackIcon />
            </button>
          )}
          <div className="flex-1">
            <p className="label text-lino!">{step === 'bag' ? 'Paso 1 de 2' : step === 'checkout' ? 'Paso 2 de 2' : 'Listo'}</p>
            <h2 id="cart-title" className="mt-2 text-[1.7rem] leading-none italic sm:text-[2rem]">{titles[step]}</h2>
          </div>
          <button onClick={close} className="cta-quiet" aria-label="Cerrar">
            Cerrar ✕
          </button>
        </header>

        {step === 'bag' && <BagStep onNext={() => setStep('checkout')} />}
        {step === 'checkout' && (
          <CheckoutStep
            onDone={(o) => {
              setPlaced(o)
              setStep('done')
            }}
          />
        )}
        {step === 'done' && placed && <DoneStep order={placed} onClose={close} />}
      </aside>
    </div>
  )
}

/* ───────────────────────── Paso 1: bolsa ───────────────────────── */

function BagStep({ onNext }: { onNext: () => void }) {
  const { cart, subtotal, units, setQuantity, removeLine, setNote, setCartOpen, stockIssues } = useStore()
  const [editing, setEditing] = useState<string | null>(null)

  if (!cart.length) {
    return (
      <div className="grid flex-1 place-items-center px-8 py-16 text-center">
        <div>
          <p className="label text-lino!">Bolsa vacía</p>
          <p className="mt-5 font-serif text-4xl">Tu bolsa <em className="text-ambar">espera</em></p>
          <p className="mt-2 text-arena">Elige un par en la colección y aparecerá aquí.</p>
          <button
            className="cta mt-8"
            onClick={() => {
              setCartOpen(false)
              window.setTimeout(() => document.getElementById('coleccion')?.scrollIntoView({ behavior: 'smooth' }), 300)
            }}
          >
            Ver la colección
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <ul data-scroll className="flex-1 divide-y divide-filete overflow-y-auto overscroll-contain px-5 sm:px-8">
        {cart.map((l, idx) => (
          <li key={l.key} className="flex gap-4 py-6">
            <span className="w-6 shrink-0 pt-1 font-serif text-lg text-ambar italic">{String(idx + 1).padStart(2, '0')}</span>
            <ProductImage src={l.image} alt="" className="h-20 w-20 shrink-0 object-contain" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-serif text-xl leading-tight italic">{l.name}</p>
                  <p className="mt-1 text-xs tracking-[0.04em] text-lino">
                    {l.colorName} · Talla {l.size} · {formatMoney(l.unitPrice)} c/u
                  </p>
                </div>
                <button onClick={() => removeLine(l.key)} className="-mt-2 -mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-lino transition-colors hover:text-alerta" aria-label={`Quitar ${l.name}`}>
                  <TrashIcon width={18} />
                </button>
              </div>

              {editing === l.key ? (
                <textarea
                  defaultValue={l.note}
                  autoFocus
                  rows={2}
                  maxLength={180}
                  onBlur={(e) => {
                    setNote(l.key, e.target.value)
                    setEditing(null)
                  }}
                  className="line-field mt-2 resize-none py-2 text-sm"
                  placeholder="Nota para este producto"
                  aria-label={`Nota para ${l.name}`}
                />
              ) : (
                <button onClick={() => setEditing(l.key)} className="mt-1 flex min-h-8 items-center gap-1.5 text-left text-xs text-lino hover:text-ambar">
                  <NoteIcon width={14} />
                  {l.note ? <span className="text-ambar/90 italic">“{l.note}”</span> : 'Añadir nota'}
                </button>
              )}

              <div className="mt-2 flex items-center justify-between">
                <div className="flex h-10 items-center border border-filete-fuerte">
                  <button onClick={() => setQuantity(l.key, l.quantity - 1)} disabled={l.quantity <= 1} className="grid h-10 w-10 place-items-center text-arena hover:text-hueso disabled:opacity-35" aria-label="Restar uno">
                    <MinusIcon width={14} />
                  </button>
                  <span className="w-6 text-center text-sm tabular-nums">{l.quantity}</span>
                  <button onClick={() => setQuantity(l.key, l.quantity + 1)} className="grid h-10 w-10 place-items-center text-arena hover:text-hueso" aria-label="Sumar uno">
                    <PlusIcon width={14} />
                  </button>
                </div>
                <span className="text-arena tabular-nums">{formatMoney(l.quantity * l.unitPrice)}</span>
              </div>
              {stockIssues.some((i) => i.key === l.key) && (
                <p className="mt-2 text-xs text-alerta" role="alert">
                  {(() => {
                    const i = stockIssues.find((x) => x.key === l.key)!
                    return i.available > 0 ? `${i.available === 1 ? "Solo queda 1" : `Solo quedan ${i.available}`} en talla ${i.size}. Ajusta la cantidad.` : `La talla ${i.size} se agotó. Quítala o elige otra talla.`
                  })()}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <footer className="bg-gradient-to-t from-tabaco/45 via-tabaco/20 to-transparent px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8">
        <div className="flex items-baseline justify-between">
          <span className="label">Subtotal · {units} {units === 1 ? 'unidad' : 'unidades'}</span>
          <span className="text-[1.4rem] tracking-[0.03em] text-ambar tabular-nums">{formatMoney(subtotal)}</span>
        </div>
        <p className="mt-1 text-xs text-lino">El envío se coordina por WhatsApp al confirmar el pedido.</p>
        <button className="cta cta-solid mt-4 w-full" onClick={onNext} disabled={stockIssues.length > 0}>
          Continuar con mis datos
        </button>
      </footer>
    </>
  )
}

/* ───────────────────────── Paso 2: datos ───────────────────────── */

type Field = keyof Customer
const EMPTY: Customer = { name: '', phone: '', email: '', city: '', address: '', notes: '' }
const FORM_KEY = 'marmolina.lastCustomer.v1'

function validate(c: Customer): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {}
  if (c.name.trim().length < 3) e.name = 'Escribe tu nombre y apellido.'
  const digits = c.phone.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) e.phone = 'Revisa el número: entre 7 y 15 dígitos.'
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim())) e.email = 'Este correo no parece válido.'
  if (c.city.trim().length < 2) e.city = '¿A qué ciudad lo enviamos?'
  return e
}

function CheckoutStep({ onDone }: { onDone: (o: Order) => void }) {
  const { cart, subtotal, units, placeOrder } = useStore()
  const [error, setError] = useState('')
  const [form, setForm] = useState<Customer>(() => {
    try {
      return { ...EMPTY, ...JSON.parse(localStorage.getItem(FORM_KEY) ?? '{}'), notes: '' }
    } catch {
      return EMPTY
    }
  })
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})
  const [tried, setTried] = useState(false)
  const [sending, setSending] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = validate(form)
  const show = (f: Field) => (touched[f] || tried) && errors[f]

  const set = (f: Field) => (e: { target: { value: string } }) => setForm((p) => ({ ...p, [f]: e.target.value }))
  const blur = (f: Field) => () => setTouched((t) => ({ ...t, [f]: true }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    const first = (Object.keys(errors) as Field[])[0]
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    if (!cart.length) return
    setSending(true)
    const customer: Customer = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email?.trim() || undefined,
      city: form.city.trim(),
      address: form.address?.trim() || undefined,
      notes: form.notes?.trim() || undefined,
    }
    localStorage.setItem(FORM_KEY, JSON.stringify({ ...customer, notes: '' }))
    setError('')
    try {
      const order = await placeOrder(customer)
      onDone(order)
    } catch (err) {
      // Por ejemplo, alguien se llevó la última unidad mientras completabas el formulario.
      setError((err as Error).message)
    } finally {
      setSending(false)
    }
  }

  const input = (f: Field, label: string, props: InputHTMLAttributes<HTMLInputElement> & { optional?: boolean }) => {
    const { optional, ...rest } = props
    return (
      <label className="block">
        <span className="label flex justify-between">
          {label}
          {optional ? <span className="text-lino">Opcional</span> : <span className="text-lino">Requerido</span>}
        </span>
        <input
          name={f}
          value={(form[f] as string) ?? ''}
          onChange={set(f)}
          onBlur={blur(f)}
          aria-invalid={!!show(f)}
          aria-describedby={show(f) ? `${f}-err` : undefined}
          className="line-field mt-1"
          {...rest}
        />
        {show(f) && (
          <span id={`${f}-err`} className="mt-1.5 block text-xs text-alerta">
            {errors[f]}
          </span>
        )}
      </label>
    )
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div data-scroll className="flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 py-7 sm:px-8">
        {input('name', 'Nombre completo', { autoComplete: 'name', placeholder: 'Ej.: Laura Gómez', 'data-autofocus': true } as never)}
        {input('phone', 'Teléfono / WhatsApp', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: 'Ej.: 300 123 4567' })}
        {input('email', 'Correo', { type: 'email', inputMode: 'email', autoComplete: 'email', placeholder: 'tu@correo.com', optional: true })}
        <div className="grid gap-7">
          {input('city', 'Ciudad', { autoComplete: 'address-level2', placeholder: 'Ej.: Cartagena' })}
          {input('address', 'Dirección de entrega', { autoComplete: 'street-address', placeholder: 'Calle, número, barrio', optional: true })}
        </div>
        <label className="block">
          <span className="label flex justify-between">
            Notas del pedido <span className="text-lino">Opcional</span>
          </span>
          <textarea name="notes" value={form.notes} onChange={set('notes')} rows={3} maxLength={400} className="line-field mt-1 resize-none" placeholder="Horario de entrega, punto de referencia, regalo…" />
        </label>
        <p className="text-xs leading-relaxed text-lino">
          Tus datos se guardan solo en este dispositivo para registrar el pedido. Te contactaremos por WhatsApp para confirmar envío y pago.
        </p>
      </div>
      <footer className="bg-gradient-to-t from-tabaco/45 via-tabaco/20 to-transparent px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8">
        <div className="flex items-baseline justify-between">
          <span className="label">Total · {units} {units === 1 ? 'unidad' : 'unidades'}</span>
          <span className="text-[1.4rem] tracking-[0.03em] text-ambar tabular-nums">{formatMoney(subtotal)}</span>
        </div>
        {tried && Object.keys(errors).length > 0 && (
          <p className="mt-2 text-xs text-alerta" role="alert">
            Revisa {Object.keys(errors).length === 1 ? 'el campo marcado' : 'los campos marcados'} para confirmar.
          </p>
        )}
        {error && (
          <p className="mt-2 text-xs text-alerta" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={sending || !cart.length} className="cta cta-solid mt-4 w-full">
          {sending ? 'Registrando tu pedido…' : 'Confirmar pedido'}
        </button>
      </footer>
    </form>
  )
}

/* ───────────────────────── Paso 3: recibo ───────────────────────── */

function DoneStep({ order, onClose }: { order: Order; onClose: () => void }) {
  const wa = whatsappLink(order)
  return (
    <>
      <div data-scroll className="flex-1 overflow-y-auto overscroll-contain px-5 py-8 sm:px-8">
        <div className="border-y border-filete py-8 text-center" style={{ animation: 'fade-in 1s var(--ease-expo) both' }}>
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-ambar/60 text-ambar">
            <CheckIcon />
          </span>
          <p className="label mt-4">Número de pedido</p>
          <p className="mt-3 font-serif text-[2.1rem] leading-none tracking-wide whitespace-nowrap lining-nums sm:text-[2.6rem]">{order.id}</p>
          <p className="mx-auto mt-4 max-w-[34ch] text-sm text-arena">Gracias, {order.customer.name.split(' ')[0]}. Recibimos tu pedido. Te escribiremos por WhatsApp para confirmar el pago y coordinar la entrega.</p>
        </div>
        <div className="mt-8" style={{ animation: 'fade-in 1s var(--ease-expo) both', animationDelay: '160ms' }}>
          <OrderSummary order={order} />
        </div>
      </div>
      <footer className="grid gap-2 bg-gradient-to-t from-tabaco/45 via-tabaco/20 to-transparent px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8">
        {wa && (
          <a href={wa} target="_blank" rel="noreferrer" className="cta cta-solid w-full">
            Enviar por WhatsApp
          </a>
        )}
        <button onClick={onClose} className={wa ? 'cta-quiet justify-center' : 'cta cta-solid w-full'}>
          Seguir viendo la colección
        </button>
      </footer>
    </>
  )
}
