'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'

interface ProgressivePhotoProps {
  src: string
  // A smaller copy (the gallery thumbnail) to build the placeholder from; falls back to src.
  placeholderSrc?: string
  alt: string
  width: number
  height: number
}

type Phase = 'waiting' | 'lowres' | 'enhancing' | 'done'

// Columns of "pixels" in the placeholder, then each step of the enhance sweep.
const LOWRES_COLUMNS = 14
const ENHANCE_STEPS = [28, 56, 112, 224]
const STEP_MS = 110
const MIN_MOSAIC_MS = 350

// Ask the Next image optimizer for a tiny copy, so the placeholder costs a few hundred bytes.
function tinyUrl(src: string) {
  return `/_next/image?url=${encodeURIComponent(src)}&w=32&q=50`
}

function drawPixelated(canvas: HTMLCanvasElement, source: CanvasImageSource, columns: number, aspect: number) {
  canvas.width = columns
  canvas.height = Math.max(1, Math.round(columns / aspect))
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
}

/**
 * Shows a chunky low-res mosaic while the full photo downloads, then "enhances" it:
 * the mosaic sharpens through a few resolutions, the real photo fades in, and a
 * light sweep plus a resolution chip make the switch to full quality obvious.
 */
export function ProgressivePhoto({ src, placeholderSrc, alt, width, height }: ProgressivePhotoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState<Phase>('waiting')
  // Mirrors phase for the async callbacks, so a late placeholder can't paint over the enhance.
  const phaseRef = useRef<Phase>('waiting')
  const timers = useRef<number[]>([])
  const aspect = width / height

  const goTo = (next: Phase) => {
    phaseRef.current = next
    setPhase(next)
  }

  // Draw the placeholder mosaic as soon as the tiny copy arrives.
  useEffect(() => {
    const img = new window.Image()
    img.onload = () => {
      if (!canvasRef.current || phaseRef.current !== 'waiting') return
      drawPixelated(canvasRef.current, img, LOWRES_COLUMNS, aspect)
      goTo('lowres')
    }
    img.src = tinyUrl(placeholderSrc || src)
    return () => {
      img.onload = null
      timers.current.forEach(window.clearTimeout)
    }
  }, [src, placeholderSrc, aspect])

  const handleFullLoad = (full: HTMLImageElement) => {
    const canvas = canvasRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!canvas || reduceMotion) {
      goTo('done')
      return
    }

    // A cached photo can beat the placeholder; build the mosaic from it and hold it a beat,
    // so the low-res frame is always seen before it sharpens.
    const hold = phaseRef.current === 'waiting' ? MIN_MOSAIC_MS : 0
    if (hold) drawPixelated(canvas, full, LOWRES_COLUMNS, aspect)
    goTo('enhancing')

    const schedule = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, hold + ms))
    ENHANCE_STEPS.forEach((columns, i) => {
      schedule(() => canvasRef.current && drawPixelated(canvasRef.current, full, columns, aspect), (i + 1) * STEP_MS)
    })
    schedule(() => goTo('done'), (ENHANCE_STEPS.length + 1) * STEP_MS)
  }

  const loading = phase === 'waiting' || phase === 'lowres'

  return (
    <div
      className="relative overflow-hidden rounded bg-neutral-900"
      style={{
        aspectRatio: `${width} / ${height}`,
        width: `min(100%, calc(80vh * ${aspect}), ${width}px)`,
      }}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 1024px) 100vw, 70vw"
        className={`object-contain transition-[opacity,filter] duration-500 ease-out ${
          phase === 'done' ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
        }`}
        onLoad={(e) => handleFullLoad(e.currentTarget)}
        priority
      />

      {/* Mosaic placeholder; the browser scales its few pixels up as hard-edged blocks. */}
      <canvas
        ref={canvasRef}
        aria-hidden
        // Appears instantly, fades only on the way out.
        className={`absolute inset-0 h-full w-full ${
          phase === 'done' ? 'opacity-0 transition-opacity duration-500 ease-out' : phase === 'waiting' ? 'opacity-0' : 'opacity-100'
        }`}
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Scan line that keeps passing over the mosaic while the full photo downloads. */}
      {loading && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="photo-scanline absolute inset-x-0 h-1/3" />
        </div>
      )}

      {/* One bright sweep the moment the full-resolution photo takes over. */}
      <AnimatePresence>
        {phase === 'done' && (
          <motion.div
            key="sweep"
            aria-hidden
            className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent"
            initial={{ left: '-50%', opacity: 1 }}
            animate={{ left: '110%', opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
            style={{ skewX: -18 }}
          />
        )}
      </AnimatePresence>

      {/* Status chip: says it's loading, then announces full resolution and fades away. */}
      <AnimatePresence mode="wait">
        {phase !== 'done' ? (
          <motion.div
            key="loading"
            className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-white/80 backdrop-blur"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
            {phase === 'enhancing' ? 'Enhancing' : 'Loading full res'}
          </motion.div>
        ) : (
          <motion.div
            key="done"
            className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-white backdrop-blur"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: [0, 1, 1, 0], y: 0 }}
            transition={{ duration: 2.4, times: [0, 0.1, 0.75, 1] }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Full res · {width}×{height}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
