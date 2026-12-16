import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { orderRepository, syncLocalOrders } from '../lib/orders/cloud'
import type { CartLine, Customer, Order } from '../lib/orders/types'
import { stockOf } from '../lib/catalog/stock'
import { useCatalog } from './CatalogContext'

const CART_KEY = 'marmolina.cart.v1'

type Toast = { id: number; message: string }

interface StoreValue {
  cart: CartLine[]
  units: number
  subtotal: number
  addLine: (line: Omit<CartLine, 'key'>) => void
  setQuantity: (key: string, quantity: number) => void
  setNote: (key: string, note: string) => void
  removeLine: (key: string) => void
  clearCart: () => void

  /** Líneas que superan el stock disponible (la bolsa lo muestra y no deja confirmar). */
  stockIssues: { key: string; name: string; size: string; available: number }[]

  orders: Order[]
  refreshOrders: () => Promise<void>
  placeOrder: (customer: Customer) => Promise<Order>
  removeOrder: (id: string) => Promise<void>
  clearOrders: () => Promise<void>

  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  productId: string | null
  /** Color con el que se abre la ficha (id), si se pidió uno. */
  productColor: string | null
  openProduct: (id: string | null, colorId?: string) => void

  toast: Toast | null
  notify: (message: string) => void
}

const StoreContext = createContext<StoreValue | null>(null)

const lineKey = (l: Omit<CartLine, 'key'>) => [l.productId, l.colorId, l.size, (l.note ?? '').trim()].join('|')

function loadCart(): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) ?? '[]')
  } catch {
    return []
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>(loadCart)
  const [orders, setOrders] = useState<Order[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [productId, setProductId] = useState<string | null>(null)
  const [productColor, setProductColor] = useState<string | null>(null)
  const openProduct = useCallback((id: string | null, colorId?: string) => {
    setProductColor(colorId ?? null)
    setProductId(id)
  }, [])
  const [toast, setToast] = useState<Toast | null>(null)

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart))
  }, [cart])

  // Si el administrador cambia un precio o un nombre, la bolsa se recalcula al instante.
  // (Los pedidos ya registrados conservan el precio con el que se hicieron.)
  const { products, moveStock } = useCatalog()
  useEffect(() => {
    setCart((prev) => {
      let changed = false
      const next = prev.map((l) => {
        const p = products.find((x) => x.id === l.productId)
        if (!p || (p.price === l.unitPrice && p.name === l.name)) return l
        changed = true
        return { ...l, unitPrice: p.price, name: p.name }
      })
      return changed ? next : prev
    })
  }, [products])

  /** Vuelve a pedir la lista (en el taller trae todos los pedidos de la nube). */
  const refreshOrders = useCallback(() => orderRepository.list().then(setOrders), [])
  useEffect(() => {
    refreshOrders().catch(() => {})
    void syncLocalOrders()
  }, [refreshOrders])

  const notify = useCallback((message: string) => {
    const id = Date.now()
    setToast({ id, message })
    window.setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2800)
  }, [])

  const addLine = useCallback((line: Omit<CartLine, 'key'>) => {
    const key = lineKey(line)
    setCart((prev) => {
      const found = prev.find((l) => l.key === key)
      if (found) return prev.map((l) => (l.key === key ? { ...l, quantity: Math.min(99, l.quantity + line.quantity) } : l))
      return [...prev, { ...line, key }]
    })
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    setCart((prev) => prev.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, Math.min(99, quantity)) } : l)))
  }, [])

  const setNote = useCallback((key: string, note: string) => {
    setCart((prev) => prev.map((l) => (l.key === key ? { ...l, note } : l)))
  }, [])

  const removeLine = useCallback((key: string) => setCart((prev) => prev.filter((l) => l.key !== key)), [])
  const clearCart = useCallback(() => setCart([]), [])

  /** Líneas de la bolsa que piden más de lo que hay en stock (por talla). */
  const stockIssues = useMemo(() => {
    const issues: { key: string; name: string; size: string; available: number }[] = []
    const wanted = new Map<string, number>()
    for (const l of cart) wanted.set(`${l.productId}|${l.size}`, (wanted.get(`${l.productId}|${l.size}`) ?? 0) + l.quantity)
    for (const l of cart) {
      const p = products.find((x) => x.id === l.productId)
      if (!p) continue
      const available = p.available ? stockOf(p, l.size) : 0
      if ((wanted.get(`${l.productId}|${l.size}`) ?? 0) > available) issues.push({ key: l.key, name: l.name, size: l.size, available })
    }
    return issues
  }, [cart, products])

  const placeOrder = useCallback(
    async (customer: Customer) => {
      if (stockIssues.length) {
        const i = stockIssues[0]
        throw new Error(i.available ? `${i.name}: ${i.available === 1 ? "solo queda 1" : `solo quedan ${i.available}`} en talla ${i.size}` : `${i.name} talla ${i.size} se agotó`)
      }
      const order = await orderRepository.create(customer, cart.map((l) => ({ ...l, note: l.note?.trim() || undefined })))
      // Descuento automático de existencias por talla.
      await moveStock(order.lines.map((l) => ({ productId: l.productId, size: l.size, quantity: -l.quantity })))
      setOrders(await orderRepository.list())
      setCart([])
      return order
    },
    [cart, stockIssues, moveStock],
  )

  /** Borrar un pedido devuelve sus unidades al stock (útil para pedidos de prueba o anulados). */
  const removeOrder = useCallback(
    async (id: string) => {
      const order = (await orderRepository.list()).find((o) => o.id === id)
      await orderRepository.remove(id)
      if (order) await moveStock(order.lines.map((l) => ({ productId: l.productId, size: l.size, quantity: l.quantity })))
      setOrders(await orderRepository.list())
    },
    [moveStock],
  )

  const clearOrders = useCallback(async () => {
    const all = await orderRepository.list()
    await orderRepository.clear()
    await moveStock(all.flatMap((o) => o.lines.map((l) => ({ productId: l.productId, size: l.size, quantity: l.quantity }))))
    setOrders([])
  }, [moveStock])

  const value = useMemo<StoreValue>(
    () => ({
      cart,
      units: cart.reduce((s, l) => s + l.quantity, 0),
      subtotal: cart.reduce((s, l) => s + l.quantity * l.unitPrice, 0),
      addLine,
      setQuantity,
      setNote,
      removeLine,
      clearCart,
      stockIssues,
      orders,
      refreshOrders,
      placeOrder,
      removeOrder,
      clearOrders,
      cartOpen,
      setCartOpen,
      productId,
      productColor,
      openProduct,
      toast,
      notify,
    }),
    [cart, stockIssues, orders, refreshOrders, cartOpen, productId, productColor, openProduct, toast, addLine, setQuantity, setNote, removeLine, clearCart, placeOrder, removeOrder, clearOrders, notify],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore debe usarse dentro de <StoreProvider>')
  return ctx
}
