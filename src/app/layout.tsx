import type { Metadata } from 'next'
import '@/styles/globals.css'
import { satoshi } from '@/lib/fonts'
import { ThemeProvider, ThemeScript } from '@/components/providers/theme-provider'
import { PerfProvider } from '@/components/providers/perf-provider'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { SITE_URL } from '@/lib/site'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Navid Madani | The Practical Cinematic Engineer',
    template: '%s | Navid Madani',
  },
  description: 'Navid Madani builds websites and automations and shoots photo and video. Projects, a self-hosted homelab, n8n templates, and a blog.',
  keywords: ['Navid Madani', 'web development', 'n8n templates', 'automation', 'homelab', 'photography', 'video production'],
  authors: [{ name: 'Navid Madani' }],
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
  openGraph: {
    title: 'Navid Madani | The Practical Cinematic Engineer',
    description: 'Websites, automations, photo and video. Projects, homelab notes, n8n templates, and a blog.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={satoshi.variable} suppressHydrationWarning>
      <head>
        <ThemeScript defaultTheme="system" />
      </head>
      <body className={`${satoshi.className} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <PerfProvider>
            <div className="min-h-screen flex flex-col">
              <Header />
              <main className="flex-1">
                {children}
              </main>
              <Footer />
            </div>
          </PerfProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}