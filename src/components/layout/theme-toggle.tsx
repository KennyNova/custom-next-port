'use client'

import * as React from 'react'
import { Check, Moon, Sun, Palette, Coffee, Terminal, Monitor } from 'lucide-react'
import { useTheme } from '@/components/providers/theme-provider'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Theme } from '@/types'

const THEME_OPTIONS: { value: Theme; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'pastel', label: 'Pastel', icon: Palette },
  { value: 'coffee', label: 'Coffee', icon: Coffee },
  { value: 'developer', label: 'Developer', icon: Terminal },
]

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  const renderItem = ({ value, label, icon: Icon }: (typeof THEME_OPTIONS)[number]) => (
    <DropdownMenuItem key={value} onClick={() => setTheme(value)} aria-checked={theme === value} role="menuitemradio">
      <Icon className="mr-2 h-4 w-4" />
      {label}
      <Check className={`ml-auto h-4 w-4 pl-1 ${theme === value ? 'opacity-100' : 'opacity-0'}`} />
    </DropdownMenuItem>
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Change theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[10rem]">
        {THEME_OPTIONS.map(renderItem)}
        <DropdownMenuSeparator />
        {renderItem({ value: 'system', label: 'System', icon: Monitor })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
