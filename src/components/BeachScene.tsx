import { memo } from 'react'

/**
 * Fondo de la tienda: una fotografía aérea real de playa (Pexels, licencia
 * libre; crédito en el pie) y capas de luz que cambian según el ambiente
 * (atributo data-ambiente en <html>, ver index.css):
 *
 *  PLAYA      luz de media mañana: agua turquesa limpia, arena clara, brisa.
 *  ATARDECER  la misma orilla en su última luz: sol bajo ámbar arriba a la
 *             derecha, sombras largas y un velo cálido profundo para leer
 *             en claro sobre oscuro.
 *
 * Ninguna capa tiene bordes: todo son degradados radiales que se funden.
 * Cambiar la foto: reemplaza public/images/escena/playa-*.webp (mismos nombres).
 */
export const BeachScene = memo(function BeachScene() {
  return (
    <div className="scene pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <img
        src="/images/escena/playa-1600.webp"
        srcSet="/images/escena/playa-900.webp 900w, /images/escena/playa-1600.webp 1600w, /images/escena/playa-2600.webp 2600w"
        sizes="100vw"
        alt=""
        decoding="async"
        fetchPriority="high"
        className="beach-photo absolute inset-0 h-full w-full object-cover"
      />

      {/* Brillo del agua (solo sobre el mar) */}
      <div className="water-glint absolute inset-0" />

      {/* ── Playa: frescor costero ── */}
      <div className="layer-playa absolute inset-0">
        <div className="absolute inset-0 mix-blend-soft-light" style={{ background: 'linear-gradient(160deg, rgb(255 255 255 / 0.5) 0%, rgb(170 235 230 / 0.25) 45%, rgb(255 244 222 / 0.3) 100%)' }} />
        <div className="absolute inset-0" style={{ background: 'radial-gradient(90% 70% at 12% 0%, rgb(255 255 250 / 0.55), transparent 65%)' }} />
      </div>

      {/* ── Atardecer: sol bajo, ámbar contenido, sombras largas ── */}
      <div className="layer-atardecer absolute inset-0">
        <div className="absolute inset-0 mix-blend-multiply" style={{ background: 'linear-gradient(165deg, rgb(255 206 160) 0%, rgb(222 150 112) 45%, rgb(120 80 76) 100%)' }} />
        <div className="absolute inset-0 mix-blend-soft-light" style={{ background: 'linear-gradient(200deg, rgb(255 170 80 / 0.5) 0%, rgb(200 90 60 / 0.28) 50%, rgb(40 30 60 / 0.5) 100%)' }} />
        <div className="absolute inset-0 mix-blend-screen" style={{ background: 'radial-gradient(60% 55% at 88% 4%, rgb(255 170 90 / 0.6), rgb(230 110 55 / 0.22) 45%, transparent 78%)' }} />
        <div className="sun-breathe absolute inset-0 mix-blend-soft-light" style={{ background: 'radial-gradient(30% 26% at 86% 4%, rgb(255 214 150 / 0.9), transparent 70%)' }} />
        <div className="absolute inset-0" style={{ background: 'radial-gradient(150% 110% at 60% 30%, transparent 45%, rgb(14 9 6 / 0.55) 100%)' }} />
      </div>

      {/* Velo de lectura: más presente donde vive el texto, nunca un bloque */}
      <div className="reading-veil absolute inset-0" />
    </div>
  )
})
