'use client'

import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { BrandLogo } from '@/components/ui/brand-logo'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { PreloadLink } from '@/components/ui/preload-link'
import { Menu, X, Home, FolderOpen, BookOpen, PenTool, Workflow } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ComponentType } from 'react'

type NavigationItem = {
  name: string
  href: string
  key?: string
  disabled?: boolean
  icon: ComponentType<{ className?: string }>
}

const navigation: NavigationItem[] = [
  { name: 'Home', href: '/', icon: Home },
  { name: 'Projects', href: '/projects', icon: FolderOpen },
  { name: 'Blog', href: '/blog', icon: BookOpen },
  { name: 'Signatures', href: '/signatures', icon: PenTool },
  { name: 'Templates', href: '/templates', key: 'templates', icon: Workflow },
]

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
}

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const pathname = usePathname() ?? '/'

  // Close the menu on navigation, including back/forward.
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  // While the menu is open: Escape closes it and the page behind it doesn't scroll.
  useEffect(() => {
    if (!mobileMenuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [mobileMenuOpen])

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur backdrop-ok supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <PreloadLink href="/" className="flex items-center space-x-2">
              <BrandLogo />
              <span className="font-bold text-lg">Navid Madani</span>
            </PreloadLink>
          </motion.div>

          {/* Desktop Navigation */}
          <motion.nav 
            className="hidden md:flex items-center space-x-6"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {navigation.map((item) => {
              const active = isActive(pathname, item.href)
              return (
                <PreloadLink
                  key={item.key || (typeof item.name === 'string' ? item.name : 'element')}
                  href={item.href}
                  disabled={item.disabled}
                  aria-current={active ? 'page' : undefined}
                  className={`relative text-sm font-medium transition-colors after:absolute after:-bottom-[21px] after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-primary after:transition-opacity ${
                    item.disabled
                      ? 'text-muted-foreground/50 opacity-60 hover:opacity-80 after:opacity-0'
                      : active
                        ? 'text-foreground after:opacity-100'
                        : 'text-muted-foreground hover:text-foreground after:opacity-0'
                  }`}
                >
                  {item.name}
                </PreloadLink>
              )
            })}
          </motion.nav>

          {/* Right Side */}
          <motion.div 
            className="flex items-center space-x-4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <ThemeToggle />
            <Button
              asChild
              variant="outline"
              className="hidden md:inline-flex rounded-full border-2 border-primary/60 bg-background px-4 font-semibold text-foreground shadow-sm hover:bg-primary hover:text-primary-foreground"
            >
              <Link href="/quiz">Need help?</Link>
            </Button>
            
            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden relative overflow-hidden group"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
            >
              <motion.div
                animate={mobileMenuOpen ? { rotate: 90 } : { rotate: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="relative"
              >
                <AnimatePresence mode="wait">
                  {mobileMenuOpen ? (
                    <motion.div
                      key="close"
                      initial={{ opacity: 0, rotate: -90 }}
                      animate={{ opacity: 1, rotate: 0 }}
                      exit={{ opacity: 0, rotate: 90 }}
                      transition={{ duration: 0.2 }}
                    >
                      <X className="h-5 w-5" />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="menu"
                      initial={{ opacity: 0, rotate: 90 }}
                      animate={{ opacity: 1, rotate: 0 }}
                      exit={{ opacity: 0, rotate: -90 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Menu className="h-5 w-5" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
              
              {/* Futuristic glow effect on hover */}
              <div className="absolute inset-0 rounded-md bg-gradient-to-r from-blue-500/20 to-purple-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm" />
            </Button>
          </motion.div>
        </div>

        {/* Mobile Navigation - Enhanced Futuristic Design */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              {/* Backdrop overlay with blur */}
              <motion.div
                className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm backdrop-ok md:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                onClick={() => setMobileMenuOpen(false)}
              />
              
              {/* Mobile menu container */}
              <motion.div
                id="mobile-nav"
                className="md:hidden absolute left-0 right-0 top-full z-50 border-t shadow-2xl"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                {/* Glass morphism background */}
                <div className="relative bg-gradient-to-br from-background/95 via-background/90 to-background/95 backdrop-blur-xl backdrop-ok border-gradient">
                  {/* Animated gradient border */}
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-blue-500/20 animate-pulse-glow opacity-50" />
                  <div className="absolute inset-[1px] bg-background/95 backdrop-blur-xl backdrop-ok rounded-[inherit]" />
                  
                  {/* Content */}
                  <div className="relative px-6 py-8 space-y-2">
                    {navigation.map((item, index) => {
                      const IconComponent = item.icon
                      const active = isActive(pathname, item.href)
                      return (
                        <motion.div
                          key={item.key || (typeof item.name === 'string' ? item.name : 'element')}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ 
                            duration: 0.3, 
                            delay: index * 0.1,
                            ease: "easeOut"
                          }}
                        >
                          <PreloadLink
                            href={item.href}
                            disabled={item.disabled}
                            aria-current={active ? 'page' : undefined}
                            className={`group flex items-center space-x-4 p-4 rounded-xl transition-all duration-300 ${
                              item.disabled 
                                ? 'text-muted-foreground/50 opacity-60 hover:opacity-80 cursor-not-allowed' 
                                : `${active ? 'text-foreground bg-primary/10' : 'text-muted-foreground'} hover:text-foreground hover:bg-gradient-to-r hover:from-blue-500/10 hover:to-purple-500/10 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]`
                            }`}
                            onClick={() => !item.disabled && setMobileMenuOpen(false)}
                          >
                            {/* Icon with glow effect */}
                            <div className="relative">
                              <IconComponent className={`h-6 w-6 transition-all duration-300 ${
                                item.disabled 
                                  ? 'text-muted-foreground/50' 
                                  : 'group-hover:text-blue-500 group-hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]'
                              }`} />
                              {/* Subtle glow background */}
                              {!item.disabled && (
                                <div className="absolute inset-0 bg-blue-500/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-md" />
                              )}
                            </div>
                            
                            {/* Text */}
                            <span className="text-lg font-medium flex-1">
                              {item.name}
                            </span>
                            
                            {/* Animated arrow */}
                            {!item.disabled && (
                              <motion.div
                                className="text-blue-500 opacity-0 group-hover:opacity-100"
                                initial={{ x: -10 }}
                                whileHover={{ x: 0 }}
                                transition={{ duration: 0.2 }}
                              >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                              </motion.div>
                            )}
                          </PreloadLink>
                        </motion.div>
                      )
                    })}
                    
                    {/* Primary quiz CTA button */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ 
                        duration: 0.4, 
                        delay: navigation.length * 0.1 + 0.2,
                        ease: "easeOut"
                      }}
                      className="pt-4 mt-4 border-t border-gradient-to-r from-transparent via-border to-transparent"
                    >
                      <Button 
                        asChild 
                        className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <Link href="/quiz" className="flex items-center justify-center space-x-2">
                          <span>Need help?</span>
                          <motion.div
                            animate={{ x: [0, 4, 0] }}
                            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                          >
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                          </motion.div>
                        </Link>
                      </Button>
                    </motion.div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}