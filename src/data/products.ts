/**
 * ─────────────────────────────────────────────────────────────
 *  CATÁLOGO BASE MARMOLINA
 *  (lo más cómodo es editarlo desde el panel de administrador: #/admin;
 *   los cambios del panel se guardan aparte y se superponen a este archivo)
 * ─────────────────────────────────────────────────────────────
 *
 *  Fotos: public/images/catalog/<producto>/<n>.jpg
 *         (si el producto tiene colores: public/images/catalog/<producto>/<color>/<n>.jpg)
 *  Recortes sin fondo (los que se ven sobre la arena):
 *         public/images/cutouts/<misma ruta>.webp  ← se generan desde las fotos de catalog/
 *  En este archivo se enlazan con la ruta que empieza en "/images/...".
 *
 *  • Para añadir un producto: copia un bloque { ... } y cambia sus datos.
 *  • Para cambiar un precio: edita `price` (pesos colombianos, sin puntos).
 *  • Para ocultar un producto sin borrarlo: `published: false`.
 *  • Para marcarlo agotado: `available: false` (se ve, pero no se puede pedir).
 *  • La primera foto de cada color es la portada; las demás forman la galería.
 *
 *  ⚠ Los precios actuales son DE EJEMPLO. Reemplázalos por los reales.
 */

/** Id de categoría. Las categorías se crean y editan desde el panel (ver baseCategories). */
export type CategoryId = string

/**
 * Ambiente visual de la tienda:
 *  • playa     → vestidos de baño y accesorios de playa (luz fresca, agua turquesa)
 *  • atardecer → zapatos y espadriles (última luz, dorados contenidos)
 */
export type Ambiente = 'playa' | 'atardecer'

export const ambientes: { id: Ambiente; name: string; lead: string }[] = [
  { id: 'playa', name: 'Playa', lead: 'Vestidos de baño y accesorios' },
  { id: 'atardecer', name: 'Atardecer', lead: 'Zapatos y espadriles' },
]

export interface Category {
  id: CategoryId
  name: string
  /** Grupo al que pertenece: Vestidos de baño, Accesorios de playa, Zapatos, Espadriles… */
  family: string
  /** Ambiente por defecto de los productos de esta categoría. */
  ambiente: Ambiente
  /** Frase corta que acompaña la categoría. */
  tagline: string
  /** Tallas sugeridas al crear un producto nuevo. */
  defaultSizes: string[]
}

/** Colección (de temporada, cápsula…). Opcional: un producto puede no tener colección. */
export interface Collection {
  id: string
  name: string
  /** Frase corta que acompaña la colección en la tienda. */
  tagline?: string
}

/** Producto de portada por ambiente (id del producto). */
export type Featured = Partial<Record<Ambiente, string>>

export interface ColorVariant {
  id: string
  name: string
  /** Color de la muestra (círculo) en el selector. */
  swatch: string
  /**
   * Fotos reales del color. Dos tipos de ruta:
   *  • "/images/catalog/…jpg" → foto de la carpeta (se muestra su recorte sin fondo)
   *  • "idb:<id>"             → foto subida desde el panel de administrador
   */
  images: string[]
}

export interface Product {
  id: string
  name: string
  category: CategoryId
  /** Si no se indica, se usa el ambiente de su categoría. */
  ambiente?: Ambiente
  /** Colección a la que pertenece (id), opcional. */
  collection?: string
  /** Una línea evocadora debajo del nombre. */
  tagline: string
  description: string
  /** Precio unitario en COP. */
  price: number
  sizes: string[]
  colors: ColorVariant[]
  /**
   * Existencias por talla: { "36": 4, "37": 0 }. Si no existe, no se controla
   * stock (todas las tallas se pueden pedir). Se descuenta al registrar un pedido.
   */
  stock?: Record<string, number>
  /** false = se muestra como "Agotado" y no se puede añadir. */
  available: boolean
  /** false = no aparece en el catálogo (útil para borradores). */
  published: boolean
  badge?: 'Nuevo' | 'Favorito' | 'Últimas unidades'
  /** Nota interna (no se muestra al cliente). */
  internalNote?: string
}

const img = (path: string, count = 1) =>
  Array.from({ length: count }, (_, i) => `/images/catalog/${path}/${i + 1}.jpg`)

const SIZES_STD = ['35', '36', '37', '38', '39', '40']
const SWIM = ['XS', 'S', 'M', 'L', 'XL']

/** Categorías de fábrica. El panel de administrador puede crear, renombrar y reordenar. */
export const baseCategories: Category[] = [
  { id: 'vestidos-bano', name: 'Vestidos de baño', family: 'Vestidos de baño', ambiente: 'playa', tagline: 'Para el agua turquesa', defaultSizes: ['XS', 'S', 'M', 'L', 'XL'] },
  { id: 'accesorios-playa', name: 'Accesorios de playa', family: 'Accesorios de playa', ambiente: 'playa', tagline: 'Lo que llevas a la orilla', defaultSizes: ['Única'] },
  { id: 'balerinas', name: 'Balerinas', family: 'Zapatos', ambiente: 'atardecer', tagline: 'Ligereza para caminar la tarde', defaultSizes: SIZES_STD },
  { id: 'cunas', name: 'Cuñas', family: 'Zapatos', ambiente: 'atardecer', tagline: 'Altura serena al atardecer', defaultSizes: SIZES_STD },
  { id: 'sandalias', name: 'Sandalias', family: 'Zapatos', ambiente: 'atardecer', tagline: 'Cuero noble, paso descalzo', defaultSizes: SIZES_STD },
  { id: 'tacones', name: 'Tacones', family: 'Zapatos', ambiente: 'atardecer', tagline: 'Punta fina para la noche', defaultSizes: SIZES_STD },
  { id: 'alpargatas', name: 'Espadriles', family: 'Espadriles', ambiente: 'atardecer', tagline: 'Yute, lona y brisa de mar', defaultSizes: SIZES_STD },
]

export const baseCollections: Collection[] = []

export const baseFeatured: Featured = { atardecer: 'balerina-dorada' }

/** Ambiente efectivo de un producto (el suyo o el de su categoría). */
export const ambienteOf = (p: Pick<Product, 'ambiente' | 'category'>, cats: Category[] = baseCategories): Ambiente =>
  p.ambiente ?? cats.find((c) => c.id === p.category)?.ambiente ?? 'atardecer'

export const products: Product[] = [
  // ── Balerinas ───────────────────────────────────────────────
  {
    id: 'balerina-dorada',
    name: 'Balerina Aurea',
    category: 'balerinas',
    tagline: 'Napa dorada con banda fruncida',
    description:
      'Punta cuadrada suave y banda elástica fruncida en tono oro. Plantilla acolchada para usarla de la mañana a la noche.',
    price: 189000,
    sizes: SIZES_STD,
    colors: [{ id: 'dorado', name: 'Dorado', swatch: '#C9A45C', images: img('balerina-dorada', 2) }],
    available: true,
    published: true,
    badge: 'Favorito',
  },
  {
    id: 'balerina-perla',
    name: 'Balerina Perla',
    category: 'balerinas',
    tagline: 'Gamuza taupe con tachas doradas',
    description:
      'Gamuza suave en taupe con correa de tachas doradas y ribete de yute. Un clásico de playa con brillo discreto.',
    price: 175000,
    sizes: SIZES_STD,
    colors: [{ id: 'taupe', name: 'Taupe', swatch: '#A2968A', images: ['/images/catalog/balerina-perla/2.jpg', '/images/catalog/balerina-perla/1.jpg'] }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'balerina-satin-rosa',
    name: 'Balerina Coral Satín',
    category: 'balerinas',
    tagline: 'Satín rosado y elástico fruncido',
    description: 'Satín con brillo nacarado, banda elástica fruncida y suela flexible.',
    price: 159000,
    sizes: SIZES_STD,
    colors: [{ id: 'rosa', name: 'Rosa', swatch: '#D9A3B4', images: img('balerina-satin-rosa') }],
    available: true,
    published: true,
  },
  {
    id: 'balerina-denim',
    name: 'Balerina Bahía',
    category: 'balerinas',
    tagline: 'Denim lavado con correa de cuero',
    description: 'Lona denim con correa de cuero miel y hebilla metálica. Relajada y versátil.',
    price: 159000,
    sizes: SIZES_STD,
    colors: [{ id: 'denim', name: 'Denim', swatch: '#4C79A8', images: img('balerina-denim') }],
    available: true,
    published: true,
  },
  {
    id: 'merceditas-doble-hebilla',
    name: 'Mercedita Marina',
    category: 'balerinas',
    tagline: 'Gamuza azul noche, doble hebilla',
    description:
      'Gamuza azul noche con doble correa y costura artesanal en la suela. Inspirada en los zapatos de muelle.',
    price: 179000,
    sizes: SIZES_STD,
    colors: [
      { id: 'azul-noche', name: 'Azul noche', swatch: '#1F2E55', images: img('merceditas-doble-hebilla', 3) },
    ],
    available: true,
    published: true,
  },
  {
    id: 'balerina-terciopelo-azul',
    name: 'Balerina Terciopelo',
    category: 'balerinas',
    tagline: 'Terciopelo azul con base de yute',
    description: 'Terciopelo profundo con correa sencilla y base de yute trenzado.',
    price: 169000,
    sizes: SIZES_STD,
    colors: [
      { id: 'azul', name: 'Azul', swatch: '#24386B', images: img('balerina-terciopelo-azul', 2) },
    ],
    available: true,
    published: true,
  },
  {
    id: 'balerina-vino-tachas',
    name: 'Balerina Vino Tachas',
    category: 'balerinas',
    tagline: 'Gamuza vino con tachas doradas',
    description: 'Gamuza color vino tachonada en dorado, con correa al empeine.',
    price: 179000,
    sizes: SIZES_STD,
    colors: [{ id: 'vino', name: 'Vino', swatch: '#6E1E2B', images: img('balerina-vino-tachas', 2) }],
    available: true,
    published: true,
  },
  {
    id: 'balerina-terracota-tachas',
    name: 'Balerina Siena',
    category: 'balerinas',
    tagline: 'Tiras cruzadas al tobillo',
    description: 'Gamuza terracota con tiras cruzadas y tachas doradas. Ajuste firme y femenino.',
    price: 185000,
    sizes: SIZES_STD,
    colors: [{ id: 'terracota', name: 'Terracota', swatch: '#B75A2E', images: img('balerina-terracota-tachas', 2) }],
    available: true,
    published: true,
  },
  {
    id: 'balerina-tejida',
    name: 'Balerina Trenza',
    category: 'balerinas',
    tagline: 'Tejido artesanal calado',
    description: 'Tejido calado que deja respirar el pie, con correa y botón metálico.',
    price: 169000,
    sizes: SIZES_STD,
    colors: [
      { id: 'marfil', name: 'Marfil', swatch: '#EDE3CF', images: img('balerina-tejida/marfil') },
      { id: 'negro', name: 'Negro', swatch: '#1A1A1A', images: img('balerina-tejida/negro', 2) },
    ],
    available: true,
    published: true,
  },
  {
    id: 'mule-tejido-metalico',
    name: 'Mule Reflejo',
    category: 'balerinas',
    tagline: 'Tejido metálico, talón abierto',
    description: 'Mule de talón abierto en tejido metálico plata y oro. Se calza en un segundo.',
    price: 179000,
    sizes: SIZES_STD,
    colors: [{ id: 'metalico', name: 'Plata y oro', swatch: '#BFB59E', images: img('mule-tejido-metalico') }],
    available: true,
    published: true,
  },

  // ── Espadriles ──────────────────────────────────────────────
  {
    id: 'alpargata-denim',
    name: 'Espadril Marea',
    category: 'alpargatas',
    tagline: 'Denim y yute trenzado',
    description: 'Lona denim con cintas para anudar al tobillo y suela de yute trenzado a mano.',
    price: 149000,
    sizes: SIZES_STD,
    colors: [{ id: 'denim', name: 'Denim', swatch: '#2F4E73', images: img('alpargata-denim') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'alpargata-taupe',
    name: 'Espadril Duna',
    category: 'alpargatas',
    tagline: 'Gamuza arena con cintas',
    description: 'Gamuza tono arena con cintas largas y yute natural.',
    price: 155000,
    sizes: SIZES_STD,
    colors: [{ id: 'taupe', name: 'Taupe', swatch: '#8C7A68', images: img('alpargata-taupe') }],
    available: true,
    published: true,
  },
  {
    id: 'alpargata-cintas',
    name: 'Espadril Brisa',
    category: 'alpargatas',
    tagline: 'Cintas cruzadas al tobillo',
    description: 'Espadril plano de lona con cintas cruzadas.',
    price: 145000,
    sizes: SIZES_STD,
    colors: [
      { id: 'petroleo', name: 'Petróleo', swatch: '#2C6F80', images: img('alpargata-cintas/petroleo') },
      { id: 'gris', name: 'Gris', swatch: '#9AA3A1', images: img('alpargata-cintas/gris') },
    ],
    available: true,
    published: true,
    internalNote: 'Las fotos originales traen marca de agua "Tutto"; el recorte sin fondo la elimina. Conviene reemplazarlas por fotos propias.',
  },

  // ── Cuñas ───────────────────────────────────────────────────
  {
    id: 'cuna-yute-cintas',
    name: 'Cuña Ocaso',
    category: 'cunas',
    tagline: 'Plataforma de yute con cintas',
    description:
      'Plataforma de yute trenzado a mano con cintas de algodón para anudar al tobillo. Disponible en cuatro tonos.',
    price: 199000,
    sizes: SIZES_STD,
    colors: [
      { id: 'vino', name: 'Vino', swatch: '#7A2B2B', images: img('cuna-yute-cintas/vino') },
      { id: 'lila', name: 'Lila', swatch: '#8E86C8', images: img('cuna-yute-cintas/lila') },
      { id: 'negro', name: 'Negro', swatch: '#1B1B1B', images: img('cuna-yute-cintas/negro') },
      { id: 'blanco', name: 'Blanco', swatch: '#EFEAE2', images: img('cuna-yute-cintas/blanco') },
    ],
    available: true,
    published: true,
    badge: 'Favorito',
  },
  {
    id: 'cuna-clasica-lazo',
    name: 'Cuña Horizonte',
    category: 'cunas',
    tagline: 'Lona y lazo largo al tobillo',
    description: 'La cuña clásica de lona con lazo largo y plataforma alta de yute.',
    price: 195000,
    sizes: SIZES_STD,
    colors: [
      { id: 'azul-noche', name: 'Azul noche', swatch: '#1E2A44', images: img('cuna-clasica-lazo/azul-noche', 2) },
      { id: 'negro', name: 'Negro', swatch: '#151515', images: img('cuna-clasica-lazo/negro', 2) },
      { id: 'dorado', name: 'Dorado', swatch: '#C8A867', images: img('cuna-clasica-lazo/dorado', 2) },
      { id: 'mostaza', name: 'Mostaza', swatch: '#C9932A', images: img('cuna-clasica-lazo/mostaza') },
      { id: 'rojo', name: 'Rojo', swatch: '#B01E2A', images: img('cuna-clasica-lazo/rojo', 2) },
      { id: 'crudo', name: 'Crudo', swatch: '#ECE4D3', images: img('cuna-clasica-lazo/crudo') },
    ],
    available: true,
    published: true,
  },
  {
    id: 'cuna-elastica-perla',
    name: 'Cuña Espuma',
    category: 'cunas',
    tagline: 'Bandas elásticas, tono perla',
    description: 'Puntera cerrada y bandas elásticas cruzadas en tono perla. Cómoda y luminosa.',
    price: 185000,
    sizes: SIZES_STD,
    colors: [{ id: 'perla', name: 'Perla', swatch: '#D8D2C8', images: img('cuna-elastica-perla', 2) }],
    available: true,
    published: true,
  },
  {
    id: 'cuna-ante-cafe',
    name: 'Cuña Cacao',
    category: 'cunas',
    tagline: 'Ante chocolate y yute',
    description: 'Ante color chocolate sobre plataforma de yute con cintas.',
    price: 195000,
    sizes: SIZES_STD,
    colors: [{ id: 'cafe', name: 'Café', swatch: '#5A3A28', images: img('cuna-ante-cafe') }],
    available: true,
    published: true,
  },
  {
    id: 'plataforma-peep-toe',
    name: 'Plataforma Nácar',
    category: 'cunas',
    tagline: 'Punta abierta, tonos pastel',
    description: 'Plataforma de yute con punta abierta y combinación de tonos pastel.',
    price: 189000,
    sizes: SIZES_STD,
    colors: [{ id: 'pastel', name: 'Rosa y beige', swatch: '#D9B7A8', images: img('plataforma-peep-toe') }],
    available: true,
    published: true,
  },
  {
    id: 'cuna-animal-print',
    name: 'Cuña Safari',
    category: 'cunas',
    tagline: 'Estampado animal y cintas marfil',
    description: 'Plataforma de yute con capellada de estampado animal y cintas marfil.',
    price: 199000,
    sizes: SIZES_STD,
    colors: [{ id: 'animal', name: 'Animal print', swatch: '#9C6A3A', images: img('cuna-animal-print', 2) }],
    available: true,
    published: true,
  },
  {
    id: 'cuna-rosa-cintas',
    name: 'Cuña Rubor',
    category: 'cunas',
    tagline: 'Rosa empolvado con cintas',
    description: 'Cuña de yute en rosa empolvado con cintas cruzadas.',
    price: 189000,
    sizes: SIZES_STD,
    colors: [{ id: 'rosa', name: 'Rosa', swatch: '#D49A8C', images: img('cuna-rosa-cintas') }],
    available: true,
    published: true,
    internalNote: 'La foto original trae marca de agua "Tutto"; el recorte sin fondo la elimina. Conviene reemplazarla por una foto propia.',
  },

  // ── Sandalias ───────────────────────────────────────────────
  {
    id: 'sandalia-dos-hebillas',
    name: 'Sandalia Raíz',
    category: 'sandalias',
    tagline: 'Cuero y plantilla de corcho',
    description: 'Dos correas de cuero con hebillas metálicas sobre plantilla anatómica de corcho.',
    price: 169000,
    sizes: SIZES_STD,
    colors: [
      { id: 'cuero', name: 'Cuero', swatch: '#8A4A2C', images: img('sandalia-dos-hebillas', 2) },
      { id: 'azul', name: 'Azul', swatch: '#24365E', images: img('sandalia-dos-hebillas/azul') },
      { id: 'taupe', name: 'Taupe', swatch: '#9C8470', images: img('sandalia-dos-hebillas/taupe') },
    ],
    available: true,
    published: true,
  },
  {
    id: 'sandalia-h',
    name: 'Sandalia Hache',
    category: 'sandalias',
    tagline: 'Correa en H, firma Marmolina',
    description: 'Sandalia plana con correa en H y plantilla firmada Marmolina.',
    price: 139000,
    sizes: SIZES_STD,
    colors: [
      { id: 'lila', name: 'Lila', swatch: '#9B8FE0', images: img('sandalia-h/lila') },
      { id: 'cuero-azul', name: 'Cuero y azul', swatch: '#3F5B86', images: img('sandalia-h/cuero-azul') },
    ],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  // ── Nuevos (fotos del 14 de diciembre) ──────────────────────
  {
    id: 'balerina-ciruela',
    name: 'Balerina Ciruela',
    category: 'balerinas',
    tagline: 'Gamuza ciruela y banda fruncida',
    description: 'Gamuza color ciruela con banda elástica fruncida y ribete cosido a mano. Suela flexible para todo el día.',
    price: 175000,
    sizes: SIZES_STD,
    colors: [{ id: 'ciruela', name: 'Ciruela', swatch: '#6E3F63', images: img('balerina-ciruela') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'balerina-plata',
    name: 'Balerina Luna',
    category: 'balerinas',
    tagline: 'Napa plateada con tira fina',
    description: 'Napa metalizada plateada, punta redonda y tira elástica sobre el empeine.',
    price: 179000,
    sizes: SIZES_STD,
    colors: [{ id: 'plata', name: 'Plata', swatch: '#B9BCC0', images: img('balerina-plata') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'tacon-bruma',
    name: 'Tacón Bruma',
    category: 'tacones',
    tagline: 'Punta fina y pulsera al tobillo',
    description: 'Tacón medio en napa metalizada arena, talón abierto y pulsera ajustable al tobillo.',
    price: 209000,
    sizes: SIZES_STD,
    colors: [{ id: 'arena', name: 'Arena metalizado', swatch: '#A8977C', images: img('tacon-bruma') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'slingback-jade',
    name: 'Slingback Jade',
    category: 'tacones',
    tagline: 'Verde jade con puntera negra',
    description: 'Destalonado de punta fina en cuero verde jade con puntera negra y tira elástica al talón.',
    price: 209000,
    sizes: SIZES_STD,
    colors: [{ id: 'jade', name: 'Jade y negro', swatch: '#1E7A54', images: img('slingback-jade') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'sandalia-plataforma-oro',
    name: 'Sandalia Noche Dorada',
    category: 'sandalias',
    tagline: 'Plataforma negra, bandas doradas',
    description: 'Plataforma negra acolchada con dos bandas anchas en cuero dorado, una lisa y una trenzada.',
    price: 185000,
    sizes: SIZES_STD,
    colors: [{ id: 'negro-oro', name: 'Negro y oro', swatch: '#B8954A', images: img('sandalia-plataforma-oro') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'sandalia-lino',
    name: 'Sandalia Lino',
    category: 'sandalias',
    tagline: 'Tiras cruzadas con textura',
    description: 'Sandalia plana de tiras cruzadas con textura y pulsera con hebilla. Suela de cuero natural.',
    price: 149000,
    sizes: SIZES_STD,
    colors: [
      { id: 'arena', name: 'Arena', swatch: '#C9B79A', images: img('sandalia-lino/arena', 2) },
      { id: 'rosa-metalico', name: 'Rosa metálico', swatch: '#C0505A', images: img('sandalia-lino/rosa-metalico') },
    ],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'cuna-violeta',
    name: 'Cuña Violeta',
    category: 'cunas',
    tagline: 'Punta cerrada y pulsera al tobillo',
    description: 'Cuña de yute con capellada cerrada color violeta y pulsera con hebilla al tobillo.',
    price: 189000,
    sizes: SIZES_STD,
    colors: [{ id: 'violeta', name: 'Violeta', swatch: '#8A3FC2', images: img('cuna-violeta') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  // ── Vestidos de baño (fotos del 15 de diciembre) ────────────
  {
    id: 'bikini-clasico',
    name: 'Bikini Clásico',
    category: 'vestidos-bano',
    tagline: 'Triángulo y tiras al lado',
    description: 'Top de triángulo con tiras al cuello y a la espalda, y panty de amarrar a los lados. Disponible en muchos colores.',
    price: 129000,
    sizes: SWIM,
    colors: [
      { id: 'blanco', name: 'Blanco', swatch: '#F4F2EE', images: img('bikini-clasico/blanco', 3) },
      { id: 'negro', name: 'Negro', swatch: '#161616', images: img('bikini-clasico/negro', 2) },
      { id: 'azul-rey', name: 'Azul rey', swatch: '#2440C8', images: img('bikini-clasico/azul-rey') },
      { id: 'petroleo', name: 'Petróleo', swatch: '#155A6B', images: img('bikini-clasico/petroleo') },
      { id: 'gris', name: 'Gris', swatch: '#8E9195', images: img('bikini-clasico/gris') },
      { id: 'cafe', name: 'Café', swatch: '#6B4426', images: img('bikini-clasico/cafe') },
      { id: 'rojo', name: 'Rojo', swatch: '#C8161E', images: img('bikini-clasico/rojo') },
    ],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'bikini-nudo',
    name: 'Bikini Nudo',
    category: 'vestidos-bano',
    tagline: 'Halter con aro y tiras cruzadas',
    description: 'Top halter con aro al centro y tiras que se cruzan en la cintura; panty de amarrar.',
    price: 139000,
    sizes: SWIM,
    colors: [
      { id: 'arena', name: 'Arena', swatch: '#C8AE8A', images: img('bikini-nudo/arena') },
      { id: 'terracota', name: 'Terracota', swatch: '#B4532E', images: img('bikini-nudo/terracota') },
      { id: 'gris', name: 'Gris', swatch: '#7F8286', images: img('bikini-nudo/gris') },
    ],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'bikini-cruzado-bronce',
    name: 'Bikini Bronce',
    category: 'vestidos-bano',
    tagline: 'Brillo bronce y tiras cruzadas',
    description: 'Tela con brillo bronce, top de triángulo y tiras que envuelven la cintura.',
    price: 145000,
    sizes: SWIM,
    colors: [{ id: 'bronce', name: 'Bronce', swatch: '#4A3324', images: img('bikini-cruzado-bronce', 6) }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'bikini-volantes-dorado',
    name: 'Bikini Dorado',
    category: 'vestidos-bano',
    tagline: 'Mangas de volante y nudo al frente',
    description: 'Top con mangas abullonadas y panty de tiro alto con nudo, en satinado dorado.',
    price: 149000,
    sizes: SWIM,
    colors: [{ id: 'dorado', name: 'Dorado', swatch: '#B8915A', images: img('bikini-volantes-dorado', 4) }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'bikini-coral-aro',
    name: 'Bikini Coral',
    category: 'vestidos-bano',
    tagline: 'Bandeau con aro y panty de amarrar',
    description: 'Top bandeau fruncido con aro dorado y panty de amarrar en tonos coral.',
    price: 135000,
    sizes: SWIM,
    colors: [{ id: 'coral', name: 'Coral', swatch: '#D2623F', images: img('bikini-coral-aro', 2) }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'bikini-bandeau-fucsia',
    name: 'Bikini Fucsia',
    category: 'vestidos-bano',
    tagline: 'Bandeau estampado, tiro alto',
    description: 'Top strapless y panty de tiro alto en estampado fucsia.',
    price: 135000,
    sizes: SWIM,
    colors: [{ id: 'fucsia', name: 'Fucsia', swatch: '#B2306E', images: img('bikini-bandeau-fucsia', 2) }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'bikini-cebra',
    name: 'Bikini Cebra',
    category: 'vestidos-bano',
    tagline: 'Estampado cebra azul',
    description: 'Top de triángulo y panty de amarrar en estampado cebra azul y blanco.',
    price: 129000,
    sizes: SWIM,
    colors: [{ id: 'cebra', name: 'Cebra azul', swatch: '#3B4E8C', images: img('bikini-cebra') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'enterizo-noche',
    name: 'Enterizo Noche',
    category: 'vestidos-bano',
    tagline: 'Escote profundo, espalda abierta',
    description: 'Enterizo negro de escote en V profundo y espalda descubierta con lazo al cuello.',
    price: 159000,
    sizes: SWIM,
    colors: [{ id: 'negro', name: 'Negro', swatch: '#141414', images: img('enterizo-noche', 3) }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'enterizo-azulejo',
    name: 'Enterizo Azulejo',
    category: 'vestidos-bano',
    tagline: 'Estampado azul con aro al centro',
    description: 'Enterizo con recorte en la cintura y aro dorado, en estampado de azulejo azul.',
    price: 165000,
    sizes: SWIM,
    colors: [{ id: 'azulejo', name: 'Azulejo', swatch: '#5A6FA8', images: img('enterizo-azulejo', 4) }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'enterizo-rosa-oro',
    name: 'Enterizo Rosa Oro',
    category: 'vestidos-bano',
    tagline: 'Brillo rosado, líneas limpias',
    description: 'Enterizo de tela metalizada rosa oro, escote recto y espalda baja.',
    price: 159000,
    sizes: SWIM,
    colors: [{ id: 'rosa-oro', name: 'Rosa oro', swatch: '#C99A88', images: img('enterizo-rosa-oro') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
  {
    id: 'enterizo-limonada',
    name: 'Enterizo Limonada',
    category: 'vestidos-bano',
    tagline: 'Rosa y amarillo, recorte lateral',
    description: 'Enterizo bicolor rosa y amarillo limón con recorte en la cintura.',
    price: 159000,
    sizes: SWIM,
    colors: [{ id: 'rosa-amarillo', name: 'Rosa y amarillo', swatch: '#E8B4C0', images: img('enterizo-limonada') }],
    available: true,
    published: true,
    badge: 'Nuevo',
  },
]

/** ¿La foto viene de la carpeta del proyecto (y por tanto tiene recorte sin fondo)? */
export const isFolderPhoto = (src: string) => src.startsWith('/images/catalog/')

/** Ruta del recorte sin fondo (.webp) para una foto de la carpeta. Las fotos subidas se devuelven tal cual. */
export const cutout = (src: string) =>
  isFolderPhoto(src) ? src.replace('/images/catalog/', '/images/cutouts/').replace(/\.jpe?g$/i, '.webp') : src

/** Todas las fotos reales de la carpeta que usa el catálogo base (el admin puede reasignarlas). */
export const folderPhotos = [...new Set(products.flatMap((p) => p.colors.flatMap((c) => c.images)))]
