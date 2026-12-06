import type { Metadata } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import { isClerkConfigured } from '@/lib/clerk-config'

export const metadata: Metadata = {
  title: 'Signatures',
  description: 'Sign in with GitHub, LinkedIn, or Google and leave a note.',
}

// Clerk is only needed here, so the rest of the site doesn't download its client.
export default function Layout({ children }: { children: React.ReactNode }) {
  if (!isClerkConfigured()) {
    return children
  }

  return <ClerkProvider>{children}</ClerkProvider>
}
