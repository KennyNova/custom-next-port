'use client'

import { useTheme } from '@/components/providers/theme-provider'
import { useIsConstrained } from '@/components/providers/perf-provider'
import { useEffect, useRef, useState } from 'react'

interface Line {
  x: number
  y: number
  length: number
  angle: number
  speed: number
  opacity: number
  strokeWidth: number
  age: number
  maxAge: number
  depth: number
}

type Colors = { primary: string; secondary: string; accent: string; glow: string }

// The motion was tuned as one step every 50ms; rates below are per step and scaled by real elapsed time.
const STEP_MS = 50
const FADE_STEPS = 20
const MAX_SCROLL = 700
const PIXELS_PER_LINE = 15000

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const lerp = (start: number, end: number, amount: number) => start + (end - start) * amount

function spawnLine(width: number, height: number, age?: number): Line {
  // Higher depth = closer to the viewer: longer, thicker, faster, more opaque, more parallax.
  const depth = Math.pow(Math.random(), 0.75)
  const maxAge = 60 + Math.random() * 120
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    length: 90 + depth * 140 + Math.random() * 120,
    angle: Math.random() * Math.PI * 2,
    speed: 0.35 + depth * 1.25 + Math.random() * 0.8,
    opacity: 0.18 + depth * 0.42 + Math.random() * 0.2,
    strokeWidth: 0.8 + depth * 1.8 + Math.random() * 0.7,
    age: age ?? 0,
    maxAge,
    depth,
  }
}

function getThemeColors(theme: string): Colors {
  switch (theme) {
    case 'dark':
      return {
        primary: 'rgba(210, 240, 255, 0.4)',
        secondary: 'rgba(147, 197, 253, 0.3)',
        accent: 'rgba(99, 179, 237, 0.2)',
        glow: 'rgba(59, 130, 246, 0.5)',
      }
    case 'pastel':
      return {
        primary: 'rgba(255, 182, 193, 0.5)',
        secondary: 'rgba(221, 160, 221, 0.4)',
        accent: 'rgba(175, 238, 238, 0.3)',
        glow: 'rgba(255, 182, 193, 0.6)',
      }
    case 'coffee':
      return {
        primary: 'rgba(139, 83, 61, 0.4)', // coffee-cinnamon
        secondary: 'rgba(101, 67, 33, 0.3)', // coffee-espresso
        accent: 'rgba(160, 113, 92, 0.2)', // coffee-mocha
        glow: 'rgba(184, 123, 88, 0.5)', // coffee-caramel
      }
    case 'developer':
      return {
        primary: 'rgba(0, 255, 65, 0.6)', // matrix-green
        secondary: 'rgba(0, 255, 65, 0.4)', // matrix-bright
        accent: 'rgba(0, 255, 65, 0.2)', // matrix-dim
        glow: 'rgba(0, 255, 95, 0.8)', // matrix-glow
      }
    default: // light
      return {
        primary: 'rgba(59, 130, 246, 0.3)',
        secondary: 'rgba(99, 179, 237, 0.2)',
        accent: 'rgba(147, 197, 253, 0.15)',
        glow: 'rgba(59, 130, 246, 0.4)',
      }
  }
}

// Drawn on one canvas from requestAnimationFrame: no React renders per frame, and it stops when the tab is hidden.
const WhispyBackground = () => {
  const { resolvedTheme } = useTheme()
  const isConstrained = useIsConstrained()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const colorsRef = useRef<Colors>(getThemeColors(resolvedTheme))
  const [visible, setVisible] = useState(false)

  colorsRef.current = getThemeColors(resolvedTheme)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (isConstrained || !canvas || !ctx) return

    let width = 0
    let height = 0
    let lines: Line[] = []
    let frame = 0
    let last = performance.now()
    let scrollTarget = clamp(window.scrollY, 0, MAX_SCROLL)
    let scrollCurrent = scrollTarget

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.floor((width * height) / PIXELS_PER_LINE)
      lines = Array.from({ length: count }, () => {
        const line = spawnLine(width, height)
        line.age = Math.random() * line.maxAge
        return line
      })
    }

    const step = (line: Line, steps: number) => {
      line.age += steps
      if (line.age > line.maxAge) {
        Object.assign(line, spawnLine(width, height))
        return
      }
      line.x += Math.cos(line.angle) * line.speed * steps
      line.y += Math.sin(line.angle) * line.speed * steps
      if (line.x > width + 100) line.x = -100
      if (line.x < -100) line.x = width + 100
      if (line.y > height + 100) line.y = -100
      if (line.y < -100) line.y = height + 100
    }

    const draw = () => {
      const colors = colorsRef.current
      const stops = [
        [colors.primary, colors.secondary, colors.accent],
        [colors.secondary, colors.accent, colors.primary],
        [colors.accent, colors.primary, colors.secondary],
      ]
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'

      lines.forEach((line, index) => {
        const fadeIn = line.age < FADE_STEPS ? line.age / FADE_STEPS : 1
        const fadeOut = line.age > line.maxAge - FADE_STEPS ? (line.maxAge - line.age) / FADE_STEPS : 1
        const alpha = clamp(line.opacity * fadeIn * fadeOut, 0, 1)
        if (alpha <= 0.01) return

        const endX = line.x + Math.cos(line.angle) * line.length
        const endY = line.y + Math.sin(line.angle) * line.length
        const positionDepth = clamp((line.y + endY) / 2 / height, 0, 1)
        const parallaxDepth = clamp(positionDepth * 0.35 + line.depth * 0.65, 0, 1)
        const shift = scrollCurrent * (0.008 + parallaxDepth * 0.024)
        const y1 = line.y - shift
        const y2 = endY - shift * 1.08

        const [a, b, c] = stops[index % 3]
        const gradient = ctx.createLinearGradient(line.x, y1, endX, y2)
        gradient.addColorStop(0, a)
        gradient.addColorStop(0.5, b)
        gradient.addColorStop(1, c)
        ctx.strokeStyle = gradient

        ctx.beginPath()
        ctx.moveTo(line.x, y1)
        ctx.lineTo(endX, y2)

        // A wide faint pass under the line stands in for the old blur filter at a fraction of the cost.
        ctx.globalAlpha = alpha * 0.35
        ctx.lineWidth = line.strokeWidth * 4
        ctx.stroke()
        ctx.globalAlpha = alpha
        ctx.lineWidth = line.strokeWidth
        ctx.stroke()
      })
      ctx.globalAlpha = 1

      if (overlayRef.current) {
        overlayRef.current.style.transform = `translate3d(0, ${-scrollCurrent * 0.05}px, 0)`
      }
    }

    const tick = (now: number) => {
      const steps = Math.min(now - last, 100) / STEP_MS
      last = now
      scrollCurrent = lerp(scrollCurrent, scrollTarget, 1 - Math.pow(1 - 0.08, steps))
      lines.forEach((line) => step(line, steps))
      draw()
      frame = requestAnimationFrame(tick)
    }

    const start = () => {
      cancelAnimationFrame(frame)
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const onScroll = () => {
      scrollTarget = clamp(window.scrollY, 0, MAX_SCROLL)
    }

    let resizeTimer: ReturnType<typeof setTimeout> | undefined
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        resize()
        draw()
      }, 150)
    }

    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(frame)
      else start()
    }

    resize()
    draw()
    start()
    setVisible(true)

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(resizeTimer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [isConstrained])

  if (isConstrained) {
    return null
  }

  const colors = colorsRef.current

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none z-0 overflow-hidden transition-opacity duration-700 ease-out ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div
        ref={overlayRef}
        className="absolute -inset-y-12 inset-x-0 will-change-transform"
        style={{
          background: `radial-gradient(circle at 30% 20%, ${colors.glow} 0%, transparent 50%),
                      radial-gradient(circle at 70% 80%, ${colors.accent} 0%, transparent 50%),
                      radial-gradient(circle at 20% 80%, ${colors.secondary} 0%, transparent 50%)`,
        }}
      />
    </div>
  )
}

export default WhispyBackground
