import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'

/**
 * Tono de una foto de producto: el color de su fondo (los bordes de la imagen)
 * y una paleta de tinta legible sobre él. La ficha de cada producto se pinta
 * con estos valores para que la foto se funda con la página, sin marco.
 */
export interface PhotoTone {
  bg: string
  /** Variables CSS que sustituyen a las del ambiente dentro de la ficha. */
  vars: CSSProperties
}

type RGB = [number, number, number]

const cache = new Map<string, PhotoTone | null>()

const toHsl = ([r, g, b]: RGB): [number, number, number] => {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
const hsl = (h: number, s: number, l: number, a = 1) =>
  `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}%${a < 1 ? ` / ${a}` : ''})`
const luminance = ([r, g, b]: RGB) => {
  const c = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b)
}

/** Color de fondo: mediana por canal de una franja en el borde de la foto. */
function sampleEdges(img: HTMLImageElement): RGB {
  const W = 64
  const H = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * W))
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, W, H)
  const { data } = ctx.getImageData(0, 0, W, H)
  const band = Math.max(2, Math.round(W * 0.08))
  const ch: number[][] = [[], [], []]
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (x >= band && x < W - band && y >= band && y < H - band) continue
      const i = (y * W + x) * 4
      ch[0].push(data[i]); ch[1].push(data[i + 1]); ch[2].push(data[i + 2])
    }
  const med = (a: number[]) => a.sort((m, n) => m - n)[a.length >> 1]
  return [med(ch[0]), med(ch[1]), med(ch[2])]
}

function toneFrom(rgb: RGB): PhotoTone {
  const [h, s] = toHsl(rgb)
  const bg = `rgb(${rgb.join(' ')})`
  const light = luminance(rgb) > 0.22
  const sat = Math.min(s, 0.55)
  // Tinta: el mismo matiz del fondo, muy oscuro sobre fondos claros y casi blanco sobre oscuros.
  const ink = light
    ? { hueso: hsl(h, sat * 0.6, 0.1), arena: hsl(h, sat * 0.5, 0.24), lino: hsl(h, sat * 0.4, 0.36), acento: hsl(h, Math.max(sat, 0.35), 0.28) }
    : { hueso: hsl(h, sat * 0.35, 0.95), arena: hsl(h, sat * 0.35, 0.83), lino: hsl(h, sat * 0.3, 0.7), acento: hsl(h, Math.max(sat, 0.45), 0.78) }
  return {
    bg,
    vars: {
      ['--photo-bg' as string]: bg,
      ['--mist' as string]: bg,
      ['--panel-a' as string]: bg,
      ['--panel-b' as string]: bg,
      color: ink.hueso,
      ['--panel-light' as string]: light ? 'rgb(255 255 255 / 0.25)' : 'rgb(255 255 255 / 0.06)',
      ['--halo' as string]: light ? 'rgb(255 255 255 / 0.35)' : 'rgb(0 0 0 / 0.35)',
      ['--glow' as string]: light ? 'rgb(255 255 255 / 0.5)' : 'rgb(255 255 255 / 0.1)',
      ['--color-hueso' as string]: ink.hueso,
      ['--color-arena' as string]: ink.arena,
      ['--color-lino' as string]: ink.lino,
      ['--color-ambar' as string]: ink.acento,
      ['--color-bahia' as string]: ink.acento,
      ['--color-filete' as string]: light ? 'rgb(0 0 0 / 0.14)' : 'rgb(255 255 255 / 0.16)',
      ['--color-filete-fuerte' as string]: light ? 'rgb(0 0 0 / 0.4)' : 'rgb(255 255 255 / 0.42)',
      colorScheme: light ? 'light' : 'dark',
    },
  }
}

/** Tono de la foto `src` (URL ya resuelta). null mientras carga o si no se puede leer. */
export function usePhotoTone(src: string | undefined) {
  const [tone, setTone] = useState<{ src: string; tone: PhotoTone | null } | null>(null)
  useEffect(() => {
    if (!src || cache.has(src)) return
    let alive = true
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      let t: PhotoTone | null = null
      try {
        t = toneFrom(sampleEdges(img))
      } catch {
        t = null
      }
      cache.set(src, t)
      if (alive) setTone({ src, tone: t })
    }
    img.onerror = () => cache.set(src, null)
    img.src = src
    return () => {
      alive = false
    }
  }, [src])
  if (!src) return null
  if (cache.has(src)) return cache.get(src) ?? null
  return tone?.src === src ? tone.tone : null
}
