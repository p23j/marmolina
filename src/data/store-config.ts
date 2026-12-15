/** Datos de la tienda. Edita aquí lo que aparece en el pie de página y en los Excel. */
export const storeConfig = {
  brand: 'Marmolina',
  motto: 'Arte a tu estilo',
  currency: 'COP',
  locale: 'es-CO',
  /** Prefijo del número de pedido: MAR-2026-0001 */
  orderPrefix: 'MAR',
  instagram: 'marmolina.col',
  /**
   * Número de WhatsApp con indicativo y sin espacios, ej. '573001234567'.
   * Si lo llenas, la confirmación muestra el botón "Enviar por WhatsApp".
   */
  whatsapp: '',
  /**
   * URL opcional de un webhook/API (Make, Zapier, n8n, backend propio) que
   * recibirá cada pedido en JSON por POST. Vacío = solo se guarda localmente.
   */
  orderWebhookUrl: '',
  /**
   * Portada del inicio: una pieza a pantalla completa (ver #/pieza/<producto>/<color>).
   * Déjalo en null para volver a la portada de playa de siempre.
   */
  /**
   * Catálogo compartido en Supabase: lo que se cambia en el taller lo ven todos.
   * La clave es la pública ("publishable"); las escrituras pasan por la función "taller", que exige el PIN.
   */
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? 'https://sxeczrlriskxlhvdeafc.supabase.co',
  supabaseKey: (import.meta.env.VITE_SUPABASE_KEY as string | undefined) ?? 'sb_publishable_6AyhkVH0Iw9pMI_LxLaDkA_xW7MjlhH',
  homeCover: { product: 'cuna-clasica-lazo', color: 'crudo' } as { product: string; color: string } | null,
}
