export interface CartLine {
  /** Clave única de la línea: producto + color + talla + nota. */
  key: string
  productId: string
  name: string
  colorId: string
  colorName: string
  size: string
  quantity: number
  unitPrice: number
  image: string
  note?: string
  /** Categoría y ambiente al momento de añadir (para el Excel). */
  category?: string
  collection?: string
  ambiente?: string
}

export interface Customer {
  name: string
  phone: string
  email?: string
  city: string
  address?: string
  notes?: string
}

export type OrderStatus = 'Recibido' | 'Confirmado' | 'Enviado' | 'Entregado' | 'Cancelado'

export interface Order {
  id: string
  createdAt: string
  customer: Customer
  lines: CartLine[]
  units: number
  total: number
  status: OrderStatus
  /** Ya está en la nube (Supabase). Solo en la copia del navegador del cliente. */
  synced?: boolean
  /** Llegó desde el navegador de un cliente (pedido hecho antes de la nube). */
  recovered?: boolean
}
