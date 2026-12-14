import { useEffect, useRef, useState } from 'react'

/** Monta un panel y deja tiempo para su animación de salida. */
export function usePresence(open: boolean, exitMs = 420) {
  const [mounted, setMounted] = useState(open)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
      return () => cancelAnimationFrame(id)
    }
    setVisible(false)
    const t = window.setTimeout(() => setMounted(false), exitMs)
    return () => window.clearTimeout(t)
  }, [open, exitMs])
  return { mounted, visible }
}

/** Bloquea el scroll del fondo mientras hay un panel abierto. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    const { overflow, paddingRight } = document.body.style
    const gap = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (gap > 0) document.body.style.paddingRight = `${gap}px`
    return () => {
      document.body.style.overflow = overflow
      document.body.style.paddingRight = paddingRight
    }
  }, [active])
}

/** Cierra con Escape y devuelve el foco al elemento que abrió el panel. */
export function useDialogFocus(active: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!active) return
    const opener = document.activeElement as HTMLElement | null
    // El panel puede montarse un instante después de activarse: se lee la referencia en el momento.
    const t = window.setTimeout(() => {
      const node = ref.current
      const target = node?.querySelector<HTMLElement>('[data-autofocus]') ?? node
      target?.focus()
    }, 80)
    const onKey = (e: KeyboardEvent) => {
      const node = ref.current
      if (e.key === 'Escape') closeRef.current()
      if (e.key === 'Tab' && node) {
        const items = node.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,textarea,select,[tabindex]:not([tabindex="-1"])')
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [active])
  return ref
}

/** Revela [data-reveal] y [data-curtain] al entrar en pantalla (clase .is-in). */
export function useRevealAll(deps: unknown[] = []) {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in),[data-curtain]:not(.is-in)')
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/** Parallax contenido: [data-parallax="0.15"] se desplaza a esa fracción del scroll. */
export function useParallax() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const update = () => {
      frame = 0
      const vh = window.innerHeight
      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.bottom < -200 || r.top > vh + 200) return
        const factor = Number(el.dataset.parallax) || 0.1
        const offset = (r.top + r.height / 2 - vh / 2) * -factor
        el.style.setProperty('--py', `${offset.toFixed(1)}px`)
      })
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])
}

/** Ruta mínima por hash: "#/" tienda, "#/admin…" taller (productos, pedidos, portada). */
export function useHashRoute() {
  const read = () => {
    const h = window.location.hash.replace(/^#/, '')
    return h.startsWith('/') ? h.split('?')[0] : '/'
  }
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onHash = () => {
      // Los anclajes internos (#coleccion) no son rutas: no movemos el scroll.
      if (!window.location.hash.startsWith('#/')) return
      setRoute(read())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return route
}
