import Link from 'next/link'
import type { Metadata } from 'next'
import { SITE_NAME } from '@/lib/site-copy'

export const metadata: Metadata = { title: `Not on file · ${SITE_NAME}` }

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/discover', label: 'Discover' },
  { href: '/search', label: 'Search' },
  { href: '/clips', label: 'Clips' },
]

/** Site-wide 404. Renders inside the root layout, so the nav stays. */
export default function NotFound() {
  return (
    <div className="container mx-auto max-w-lg px-4 py-20 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">Error 404</p>
      <h1 className="mt-2 text-2xl font-bold text-vault-cream">Not on file.</h1>
      <p className="mt-3 text-sm text-muted-foreground">This page doesn&apos;t exist, or it was moved.</p>
      <nav aria-label="Try one of these" className="mt-8 flex flex-wrap justify-center gap-3">
        {LINKS.map(l => (
          <Link
            key={l.href}
            href={l.href}
            className="rounded-md border border-border px-4 py-2 text-sm text-vault-cream hover:border-vault-gold/50 hover:text-vault-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
