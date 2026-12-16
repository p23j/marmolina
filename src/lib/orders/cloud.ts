/**
 * Pedidos en Supabase: el cliente los envía a la función `taller` (acción "order")
 * y el taller los lista con el PIN. Datos personales: no hay lectura pública.
 * En el navegador del cliente queda una copia de sus propios pedidos.
 */
import { storeConfig } from '../../data/store-config'
import { sessionPin } from '../admin/auth'
import { call } from '../catalog/cloud'
import { localOrderRepository, notifyWebhook, readOrders, writeOrders, type OrderRepository } from './repository'
import type { Order } from './types'

export const cloudOrderRepository: OrderRepository = {
  async list() {
    if (!sessionPin()) return localOrderRepository.list() // cliente: solo los suyos
    const { orders } = await call<{ orders: Order[] }>('orders')
    return orders
  },
  async create(customer, lines) {
    let order: Order
    try {
      order = (await call<{ order: Order }>('order', { customer, lines, prefix: storeConfig.orderPrefix })).order
    } catch (err) {
      throw new Error(`No se pudo enviar el pedido: ${(err as Error).message.replace(/^Sin conexión: el cambio no se guardó\. /, 'revisa tu internet. ')}`)
    }
    writeOrders([{ ...order, synced: true }, ...readOrders()])
    void notifyWebhook(order)
    return order
  },
  async remove(id) {
    if (sessionPin()) await call('order-delete', { id })
    writeOrders(readOrders().filter((o) => o.id !== id))
  },
  async clear() {
    if (sessionPin()) await call('orders-clear')
    writeOrders([])
  },
}

/**
 * Pedidos hechos antes de conectar Supabase quedaron solo en el navegador del cliente.
 * Cuando ese cliente vuelve a abrir la tienda, se envían al taller (una sola vez).
 */
export async function syncLocalOrders() {
  const pending = readOrders().filter((o) => !o.synced)
  if (!pending.length) return
  for (const o of pending) {
    try {
      const { order } = await call<{ order: Order }>('order-import', { order: o })
      writeOrders(readOrders().map((x) => (x.id === o.id ? { ...x, id: order.id, synced: true } : x)))
    } catch {
      return // sin red o rechazado: se reintenta en la próxima visita
    }
  }
}

export const orderRepository: OrderRepository = storeConfig.supabaseUrl && storeConfig.supabaseKey ? cloudOrderRepository : localOrderRepository
