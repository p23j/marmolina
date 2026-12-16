/**
 * Capa de pedidos.
 *
 * Toda la app habla con `orderRepository`. Hoy guarda en el navegador
 * (localStorage). Para conectar una base de datos o API, crea otra
 * implementación de `OrderRepository` (por ejemplo con fetch a tu backend
 * o Supabase) y cámbiala en la última línea de este archivo.
 */
import { storeConfig } from '../../data/store-config'
import type { CartLine, Customer, Order } from './types'

export interface OrderRepository {
  list(): Promise<Order[]>
  create(customer: Customer, lines: CartLine[]): Promise<Order>
  remove(id: string): Promise<void>
  clear(): Promise<void>
}

const ORDERS_KEY = 'marmolina.orders.v1'
const SEQ_KEY = 'marmolina.orderSeq.v1'

export function readOrders(): Order[] {
  try {
    const raw = localStorage.getItem(ORDERS_KEY)
    return raw ? (JSON.parse(raw) as Order[]) : []
  } catch {
    return []
  }
}

export function writeOrders(orders: Order[]) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
}

/** MAR-2026-0001, consecutivo por año. */
function nextOrderId(date: Date) {
  const year = date.getFullYear()
  let seq: Record<string, number> = {}
  try {
    seq = JSON.parse(localStorage.getItem(SEQ_KEY) ?? '{}')
  } catch {
    /* empieza de cero */
  }
  const n = (seq[year] ?? 0) + 1
  seq[year] = n
  localStorage.setItem(SEQ_KEY, JSON.stringify(seq))
  return `${storeConfig.orderPrefix}-${year}-${String(n).padStart(4, '0')}`
}

/** Envía el pedido a un webhook si está configurado. Nunca bloquea el pedido. */
export async function notifyWebhook(order: Order) {
  if (!storeConfig.orderWebhookUrl) return
  try {
    await fetch(storeConfig.orderWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    })
  } catch (err) {
    console.warn('No se pudo notificar el pedido al webhook', err)
  }
}

export const localOrderRepository: OrderRepository = {
  async list() {
    return readOrders().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },
  async create(customer, lines) {
    const now = new Date()
    const order: Order = {
      id: nextOrderId(now),
      createdAt: now.toISOString(),
      customer,
      lines,
      units: lines.reduce((s, l) => s + l.quantity, 0),
      total: lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0),
      status: 'Recibido',
    }
    writeOrders([order, ...readOrders()])
    void notifyWebhook(order)
    return order
  },
  async remove(id) {
    writeOrders(readOrders().filter((o) => o.id !== id))
  },
  async clear() {
    writeOrders([])
    localStorage.removeItem(SEQ_KEY)
  },
}

// El repositorio en uso (Supabase o navegador) está en ./cloud.ts.

/** Texto listo para WhatsApp con el resumen del pedido. */
export function whatsappLink(order: Order) {
  if (!storeConfig.whatsapp) return null
  const lines = order.lines
    .map((l) => `• ${l.quantity} × ${l.name} (${l.colorName}, talla ${l.size})${l.note ? ` – ${l.note}` : ''}`)
    .join('\n')
  const text = `Hola ${storeConfig.brand}, este es mi pedido ${order.id}:\n${lines}\nTotal: $${order.total.toLocaleString('es-CO')}\n\n${order.customer.name} · ${order.customer.city}`
  return `https://wa.me/${storeConfig.whatsapp}?text=${encodeURIComponent(text)}`
}
