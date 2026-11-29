'use client'

import { motion, AnimatePresence } from 'framer-motion'
import type { Photo } from '@/types'

type Metadata = Photo['metadata']

// Settings are typed in by hand ("f/2.8", "2.8", "1/125s", "50"), so tidy them into one look.
function formatAperture(value?: string) {
  if (!value) return '--'
  return `F${value.replace(/^f\/?/i, '').trim()}`
}

function formatShutter(value?: string) {
  if (!value) return '--'
  return value.replace(/\s*(s|sec)$/i, '').trim() + (value.includes('/') ? '' : '"')
}

function formatFocal(value?: string) {
  if (!value) return '--'
  const trimmed = value.trim()
  return /mm$/i.test(trimmed) ? trimmed.replace(/\s*mm$/i, 'mm') : `${trimmed}mm`
}

interface CameraReadoutProps {
  metadata: Metadata
  // Changes per photo, so the screen re-lights when you move through the slideshow.
  photoKey: string
}

/**
 * The back of a camera with the photo's exposure shown on its screen,
 * captioned with the body and lens it was shot on.
 */
export function CameraReadout({ metadata, photoKey }: CameraReadoutProps) {
  const { camera, lens, settings } = metadata

  return (
    <figure className="space-y-3">
      <svg viewBox="0 0 300 190" className="h-auto w-full" role="img" aria-label={`Camera settings${camera ? ` on ${camera}` : ''}`}>
        {/* Viewfinder hump and top controls */}
        <path d="M38 34 L50 12 Q52 8 57 8 H101 Q106 8 108 12 L120 34 Z" className="fill-zinc-800 stroke-zinc-600" strokeWidth="1.5" />
        <rect x="134" y="24" width="38" height="12" rx="3" className="fill-zinc-700 stroke-zinc-600" strokeWidth="1.5" />
        {[140, 146, 152, 158, 164].map((x) => (
          <line key={x} x1={x} y1="26" x2={x} y2="34" className="stroke-zinc-500" strokeWidth="1" />
        ))}
        <rect x="190" y="22" width="30" height="14" rx="3" className="fill-zinc-700 stroke-zinc-600" strokeWidth="1.5" />
        <ellipse cx="246" cy="31" rx="15" ry="6" className="fill-zinc-600 stroke-zinc-500" strokeWidth="1.5" />

        {/* Body, with the grip shaded on the right */}
        <rect x="8" y="32" width="284" height="150" rx="18" className="fill-zinc-800 stroke-zinc-600" strokeWidth="1.5" />
        <path d="M232 33 H274 Q291 33 291 50 V164 Q291 181 274 181 H232 Z" className="fill-zinc-900/60" />

        {/* Eyepiece */}
        <rect x="52" y="42" width="54" height="22" rx="7" className="fill-zinc-950 stroke-zinc-700" strokeWidth="1.5" />
        <rect x="62" y="48" width="34" height="10" rx="3" className="fill-zinc-900" />

        {/* Rear screen */}
        <rect x="22" y="72" width="196" height="100" rx="6" className="fill-zinc-950 stroke-zinc-700" strokeWidth="1.5" />
        <AnimatePresence mode="wait">
          <motion.g
            key={photoKey}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0.6, 1] }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.45, times: [0, 0.3, 0.55, 1] }}
            className="font-mono"
          >
            <rect x="32" y="80" width="18" height="12" rx="2" className="fill-amber-400" />
            <text x="41" y="89.5" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-zinc-950">M</text>
            <text x="208" y="89.5" textAnchor="end" fontSize="8" className="fill-zinc-500">RAW</text>

            <text x="34" y="108" fontSize="7" letterSpacing="1" className="fill-zinc-500">SHUTTER</text>
            <text x="34" y="128" fontSize="20" className="fill-white">{formatShutter(settings?.shutterSpeed)}</text>
            <text x="128" y="108" fontSize="7" letterSpacing="1" className="fill-zinc-500">APERTURE</text>
            <text x="128" y="128" fontSize="20" className="fill-white">{formatAperture(settings?.aperture)}</text>

            <line x1="34" y1="138" x2="206" y2="138" className="stroke-zinc-800" strokeWidth="1" />

            <text x="34" y="150" fontSize="7" letterSpacing="1" className="fill-zinc-500">ISO</text>
            <text x="34" y="165" fontSize="14" className="fill-white">{settings?.iso ?? '--'}</text>
            <text x="128" y="150" fontSize="7" letterSpacing="1" className="fill-zinc-500">FOCAL</text>
            <text x="128" y="165" fontSize="14" className="fill-white">{formatFocal(settings?.focalLength)}</text>
          </motion.g>
        </AnimatePresence>

        {/* Buttons and control wheel */}
        <circle cx="254" cy="82" r="7" className="fill-zinc-700 stroke-zinc-600" strokeWidth="1.5" />
        <circle cx="254" cy="124" r="22" className="fill-zinc-900 stroke-zinc-600" strokeWidth="1.5" />
        <circle cx="254" cy="124" r="8" className="fill-zinc-700 stroke-zinc-600" strokeWidth="1.5" />
        <circle cx="236" cy="162" r="5" className="fill-zinc-700 stroke-zinc-600" strokeWidth="1.5" />
        <circle cx="272" cy="162" r="5" className="fill-zinc-700 stroke-zinc-600" strokeWidth="1.5" />
        <circle cx="236" cy="56" r="2.5" className="fill-red-500" />
      </svg>

      {(camera || lens) && (
        <figcaption className="space-y-0.5">
          {camera && <p className="text-sm font-medium">{camera}</p>}
          {lens && <p className="text-sm text-muted-foreground">{lens}</p>}
        </figcaption>
      )}
    </figure>
  )
}
