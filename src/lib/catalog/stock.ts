/**
 * Stock por talla.
 * Un producto sin `stock` no controla existencias (todo se puede pedir).
 * Con `stock`, una talla sin número cuenta como 0.
 */
import type { Product } from '../../data/products'

export const tracksStock = (p: Pick<Product, 'stock'>) => !!p.stock

/** Unidades disponibles de una talla (Infinity si no se controla stock). */
export const stockOf = (p: Pick<Product, 'stock'>, size: string) => (p.stock ? Math.max(0, p.stock[size] ?? 0) : Infinity)

export const totalStock = (p: Pick<Product, 'stock' | 'sizes'>) =>
  p.stock ? p.sizes.reduce((n, s) => n + Math.max(0, p.stock?.[s] ?? 0), 0) : Infinity

/** ¿Se puede pedir al menos una talla? */
export const canOrder = (p: Pick<Product, 'stock' | 'sizes' | 'available'>) => p.available && totalStock(p) > 0

/** Stock resultante tras sumar `delta` (negativo = descontar) en cada talla. */
export function applyStockDelta(p: Product, deltas: Record<string, number>): Product {
  if (!p.stock) return p
  const stock = { ...p.stock }
  for (const [size, d] of Object.entries(deltas)) stock[size] = Math.max(0, (stock[size] ?? 0) + d)
  return { ...p, stock }
}

export const LOW_STOCK = 2
