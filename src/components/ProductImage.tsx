import { useEffect, useState } from 'react'
import { cutout, isFolderPhoto } from '../data/products'
import { isUploadedPhoto, photoUrl } from '../lib/catalog/photos'

interface Props {
  /** Ruta de la foto real: "/images/catalog/…" (carpeta) o "idb:…" (subida desde el admin). */
  src: string
  alt: string
  className?: string
  eager?: boolean
  /** Fuerza la foto completa en vez del recorte sin fondo. */
  full?: boolean
}

/** Resuelve "idb:…" a una URL que el navegador pueda mostrar. */
// eslint-disable-next-line react-refresh/only-export-components
export function useResolvedSrc(src: string) {
  const [resolved, setResolved] = useState<{ src: string; url: string | null } | null>(null)
  useEffect(() => {
    if (!isUploadedPhoto(src)) return
    let alive = true
    photoUrl(src).then((url) => alive && setResolved({ src, url }))
    return () => {
      alive = false
    }
  }, [src])
  if (!isUploadedPhoto(src)) return src
  return resolved?.src === src ? resolved.url : undefined
}

/**
 * Foto real de un producto, sin marco:
 *  • Fotos de la carpeta → su recorte sin fondo, apoyado con sombra (como siempre).
 *  • Fotos subidas desde el admin → la foto original completa con los bordes
 *    difuminados (máscara), para que se funda con el fondo sin rectángulo duro.
 *    Nunca se recorta ni se deforma: object-contain y su proporción natural.
 */
export function ProductImage({ src, alt, className = '', eager, full }: Props) {
  const folder = isFolderPhoto(src)
  const finalSrc = folder && !full ? cutout(src) : src
  const url = useResolvedSrc(finalSrc)
  const [loaded, setLoaded] = useState(false)

  if (url === null) {
    return <span className={`grid place-items-center text-xs text-lino ${className}`} role="img" aria-label={alt}>Foto no disponible</span>
  }
  return (
    <img
      src={url}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={`${folder && !full ? 'shoe' : 'soft-photo'} transition-opacity duration-700 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
    />
  )
}
