import { useAmbienteCatalog, useCatalog } from '../state/CatalogContext'
import { AmbienteSwitch } from './AmbienteSwitch'
import { scrollToId } from './Header'
import { Shoe } from './Shoe'

const copy = {
  atardecer: {
    kicker: 'Colección hora dorada',
    lines: [<span key="a">Hecho a mano</span>, <span key="b">para la <em className="text-ambar">última</em></span>, <span key="c" className="italic text-ambar">luz.</span>],
    body: 'Esparto trenzado vuelta a vuelta, cintas que se anudan con la brisa y pieles suaves que ceden al primer paso sobre la arena tibia.',
    cta: 'Ver zapatos y espadriles',
  },
  playa: {
    kicker: 'Colección orilla',
    lines: [<span key="a">Sal, sol</span>, <span key="b">y agua <em className="text-ambar">turquesa</em></span>, <span key="c" className="italic text-ambar">a tu estilo.</span>],
    body: 'Vestidos de baño y accesorios de playa pensados para la luz de la mañana, el viento salado y el primer chapuzón.',
    cta: 'Ver la colección de playa',
  },
}

export function Hero() {
  const { ambiente, featured, catalog } = useCatalog()
  const list = useAmbienteCatalog()
  // Pieza de portada elegida en el panel (si sigue publicada); si no, la primera del ambiente.
  const hero = catalog.find((p) => p.id === featured[ambiente]) ?? list[0]
  const c = copy[ambiente]

  return (
    <section className="relative pt-28 pb-16 sm:pt-36 lg:min-h-[100svh] lg:pb-24" aria-labelledby="hero-title">
      <div className="mx-auto grid max-w-[1500px] grid-cols-1 items-center gap-y-14 px-5 sm:px-10 lg:grid-cols-12 lg:gap-x-8 lg:px-14">
        <div className="ink-halo lg:col-span-6" key={ambiente}>
          <p className="font-serif text-[1.35rem] text-ambar italic" style={{ animation: 'fade-in 1.2s var(--ease-expo) both' }}>
            {c.kicker}
          </p>
          <h1 id="hero-title" className="mt-6 text-[3rem] leading-[0.96] sm:text-[4.4rem] xl:text-[5.4rem]">
            {c.lines.map((l, i) => (
              <span key={i} className="line-mask">
                <span style={{ ['--d' as string]: `${120 + i * 100}ms` }}>{l}</span>
              </span>
            ))}
          </h1>
          <p className="mt-8 max-w-[40ch] text-[1.08rem] leading-[1.65] text-arena" style={{ animation: 'fade-in 1.4s var(--ease-expo) both', animationDelay: '600ms' }}>
            {c.body}
          </p>
          <button className="link mt-10" onClick={() => scrollToId('coleccion')} style={{ animation: 'fade-in 1.4s var(--ease-expo) both', animationDelay: '760ms' }}>
            {c.cta} <span className="arrow">→</span>
          </button>
          <AmbienteSwitch size="large" className="mt-14" />
        </div>

        {/* Pieza protagonista; si el ambiente aún no tiene piezas, el paisaje ocupa su lugar */}
        <div className="lg:col-span-6" style={{ animation: 'fade-in 1.6s var(--ease-expo) both', animationDelay: '300ms' }}>
          {hero && <Shoe key={hero.id} product={hero} tilt={-4} size="hero" eager />}
        </div>
      </div>
    </section>
  )
}
