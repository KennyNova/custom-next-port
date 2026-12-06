'use client'

import * as React from 'react'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Theme } from '@/types'

type ResolvedTheme = Exclude<Theme, 'system'>

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  enableSystem?: boolean
  attribute?: string
  disableTransitionOnChange?: boolean
}

type ThemeProviderState = {
  theme: Theme
  // The theme actually on screen: 'system' resolved to light or dark.
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
}

const THEMES: Theme[] = ['light', 'dark', 'pastel', 'coffee', 'developer', 'system']
const THEME_CLASSES: ResolvedTheme[] = ['light', 'dark', 'pastel', 'coffee', 'developer']
const STORAGE_KEY = 'theme'

const initialState: ThemeProviderState = {
  theme: 'light',
  resolvedTheme: 'light',
  setTheme: () => null,
}

const ThemeProviderContext = createContext<ThemeProviderState>(initialState)

// Runs before first paint (see ThemeScript) so a saved theme never flashes the default one first.
function themeScript(defaultTheme: Theme, enableSystem: boolean) {
  try {
    const stored = localStorage.getItem('theme')
    const valid = ['light', 'dark', 'pastel', 'coffee', 'developer', 'system']
    let theme = stored && valid.includes(stored) ? stored : defaultTheme
    if (theme === 'system') {
      theme = enableSystem && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    const root = document.documentElement
    root.classList.remove('light', 'dark', 'pastel', 'coffee', 'developer')
    root.classList.add(theme)
    root.style.colorScheme = theme === 'dark' || theme === 'developer' ? 'dark' : 'light'
  } catch (e) {}
}

export function ThemeScript({ defaultTheme = 'light', enableSystem = true }: { defaultTheme?: Theme; enableSystem?: boolean }) {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `(${themeScript.toString()})(${JSON.stringify(defaultTheme)}, ${enableSystem})`,
      }}
    />
  )
}

function getSystemTheme(): ResolvedTheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readStoredTheme(defaultTheme: Theme): Theme {
  if (typeof window === 'undefined') return defaultTheme
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as Theme | null
    return stored && THEMES.includes(stored) ? stored : defaultTheme
  } catch {
    return defaultTheme
  }
}

// Switching themes changes nearly every color at once; without this each element eases on its own clock.
function suppressTransitions() {
  const style = document.createElement('style')
  style.appendChild(document.createTextNode('*,*::before,*::after{transition:none!important}'))
  document.head.appendChild(style)
  return () => {
    window.getComputedStyle(document.body)
    setTimeout(() => document.head.removeChild(style), 1)
  }
}

export function ThemeProvider({
  children,
  defaultTheme = 'light',
  enableSystem = true,
  disableTransitionOnChange = false,
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(defaultTheme)
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>('light')
  const [mounted, setMounted] = useState(false)

  // Read the saved theme and the OS preference once mounted; ThemeScript already painted them.
  useEffect(() => {
    setThemeState(readStoredTheme(defaultTheme))
    setMounted(true)
    if (!enableSystem) return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemTheme(getSystemTheme())
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [defaultTheme, enableSystem])

  const resolvedTheme: ResolvedTheme = theme === 'system' ? (enableSystem ? systemTheme : 'light') : theme

  useEffect(() => {
    // Before mount the state still holds the default, not the saved theme ThemeScript applied.
    if (!mounted) return
    const root = window.document.documentElement
    if (root.classList.contains(resolvedTheme)) return

    const restore = disableTransitionOnChange ? suppressTransitions() : null
    root.classList.remove(...THEME_CLASSES)
    root.classList.add(resolvedTheme)
    root.style.colorScheme = resolvedTheme === 'dark' || resolvedTheme === 'developer' ? 'dark' : 'light'
    restore?.()
  }, [mounted, resolvedTheme, disableTransitionOnChange])

  const setTheme = useCallback((next: Theme) => {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {}
    setThemeState(next)
  }, [])

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme, setTheme])

  return <ThemeProviderContext.Provider value={value}>{children}</ThemeProviderContext.Provider>
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext)

  if (context === undefined)
    throw new Error('useTheme must be used within a ThemeProvider')

  return context
}
