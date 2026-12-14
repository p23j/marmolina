import { useState } from 'react'

interface Props {
  src: string
  alt: string
  className?: string
  /** Proporción del marco, ej. "4/5". */
  ratio?: string
  eager?: boolean
  imgClassName?: string
}

/** Foto con marco fijo, object-cover, igualación cálida y aparición suave. Nunca se deforma. */
export function SmartImage({ src, alt, className = '', ratio = '4/5', eager, imgClassName = '' }: Props) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  return (
    <div className={`plate-photo ${loaded ? '' : 'skeleton'} ${className}`} style={{ aspectRatio: ratio }}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`graded absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-expo ${loaded ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center p-4 text-center text-xs text-lino">
          Foto no encontrada
          <br />
          <span className="break-all opacity-70">{src}</span>
        </div>
      )}
    </div>
  )
}
