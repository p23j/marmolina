import { isFolderPhoto, type Product } from '../data/products'
import { formatMoney } from '../lib/format'
import { canOrder } from '../lib/catalog/stock'
import { useStore } from '../state/StoreContext'
import { ProductImage } from './ProductImage'

interface Props {
  product: Product
  /** Inclinación del par sobre la arena, en grados. */
  tilt?: number
  /** Tamaño del texto inferior. */
  size?: 'hero' | 'normal'
  eager?: boolean
  className?: string
  delay?: number
}

/**
 * El zapato ES el botón: el recorte se apoya en la arena y, debajo, flota su
 * nombre, el material, el precio y la acción. Sin cajas ni marcos.
 */
export function Shoe({ product, tilt = 0, size = 'normal', eager, className = '', delay = 0 }: Props) {
  const { openProduct } = useStore()
  const src = product.colors[0]?.images[0]
  const hero = size === 'hero'
  // Las fotos subidas (completas, con bordes difuminados) van rectas; los recortes se inclinan sobre la arena.
  if (src && !isFolderPhoto(src)) tilt = 0
  const action = !canOrder(product)
    ? 'Agotado'
    : product.sizes.length > 1
      ? 'Elegir talla & Añadir'
      : product.colors.length > 1
        ? 'Elegir variante & Añadir'
        : 'Añadir'

  return (
    <button
      type="button"
      onClick={() => openProduct(product.id)}
      className={`shoe-btn group relative flex w-full flex-col items-center text-center ${className}`}
      style={{ ['--tilt-hover' as string]: `${tilt - 1.5}deg`, ['--d' as string]: `${delay}ms` }}
      aria-label={`${product.name}. ${product.tagline}. ${formatMoney(product.price)}. Elegir talla y añadir`}
      data-reveal
    >
      <span className="shoe-glow" />
      <span className="relative block w-full" style={{ transform: `rotate(${tilt}deg)` }}>
        {src ? (
          <ProductImage
            src={src}
            alt=""
            eager={eager}
            className={`mx-auto h-auto w-full object-contain ${hero ? 'max-h-[58vh]' : 'max-h-[300px] sm:max-h-[340px]'}`}
          />
        ) : (
          <span className="block aspect-square w-full" />
        )}
      </span>

      <span className={`ink-halo relative mt-5 block ${hero ? 'max-w-sm' : 'max-w-[17rem]'}`}>
        <span className={`shoe-name block font-sans font-semibold tracking-[0.14em] uppercase ${hero ? 'text-[0.95rem]' : 'text-[0.78rem] sm:text-[0.82rem]'}`}>
          {product.name}
        </span>
        <span className={`mt-1 block font-serif leading-snug text-arena italic ${hero ? 'text-[1.15rem]' : 'text-[1rem]'}`}>{product.tagline}</span>
        <span className="mt-2 block text-[0.95rem] font-medium tabular-nums">{formatMoney(product.price)}</span>
        <span className="mt-2.5 inline-block font-sans text-[0.75rem] font-semibold tracking-[0.12em] text-ambar uppercase underline decoration-ambar/40 decoration-[1.5px] underline-offset-[6px] transition-colors group-hover:decoration-ambar">
          <span className="sm:hidden">{action.replace(' & Añadir', '')}</span>
          <span className="hidden sm:inline">{action}</span>
        </span>
        {product.colors.length > 1 && (
          <span className="mt-2.5 flex justify-center gap-1.5" aria-hidden>
            {product.colors.map((c) => (
              <span key={c.id} className="h-2 w-2 rounded-full ring-1 ring-hueso/25" style={{ background: c.swatch }} />
            ))}
          </span>
        )}
      </span>
    </button>
  )
}
