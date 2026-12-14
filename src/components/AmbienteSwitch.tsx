import { ambientes } from '../data/products'
import { useCatalog } from '../state/CatalogContext'

/**
 * Selector de ambiente: dos palabras, sin caja. La activa se subraya y se
 * acompaña de un punto de color (turquesa en playa, ámbar al atardecer).
 */
export function AmbienteSwitch({ size = 'small', className = '' }: { size?: 'small' | 'large'; className?: string }) {
  const { ambiente, setAmbiente } = useCatalog()
  const large = size === 'large'
  return (
    <div className={`flex items-baseline ${large ? 'gap-8' : 'gap-5'} ${className}`} role="radiogroup" aria-label="Ambiente de la tienda">
      {ambientes.map((a) => {
        const on = a.id === ambiente
        return (
          <button
            key={a.id}
            role="radio"
            aria-checked={on}
            aria-label={`${a.name}: ${a.lead}`}
            onClick={() => !on && setAmbiente(a.id)}
            className={`ambiente-opt group relative text-left transition-colors duration-500 ${on ? 'text-hueso' : 'text-lino hover:text-hueso'}`}
          >
            <span className={`flex items-center gap-2 ${large ? 'font-serif text-[1.6rem] italic sm:text-[1.9rem]' : 'font-sans text-[0.72rem] font-semibold tracking-[0.14em] uppercase'}`}>
              <span
                aria-hidden
                className={`inline-block rounded-full transition-[transform,opacity] duration-500 ${large ? 'h-2 w-2' : 'h-1.5 w-1.5'} ${on ? 'scale-100 opacity-100' : 'scale-0 opacity-0'}`}
                style={{ background: a.id === 'playa' ? 'var(--dot-playa)' : 'var(--dot-atardecer)' }}
              />
              {a.name}
            </span>
            {large && <span className="mt-1 block pl-4 font-sans text-[0.68rem] font-semibold tracking-[0.14em] text-lino uppercase">{a.lead}</span>}
            <span
              aria-hidden
              className={`absolute inset-x-0 -bottom-1 h-px origin-left bg-current transition-transform duration-700 ease-expo ${on ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-50'}`}
            />
          </button>
        )
      })}
    </div>
  )
}
