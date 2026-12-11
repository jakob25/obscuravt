'use client'

import Link from 'next/link'

/** Route-level error screen (instead of Next's bare error page). Renders inside the root layout. */
export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container mx-auto max-w-lg px-4 py-20 text-center" role="alert">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">Something broke</p>
      <h1 className="mt-2 text-2xl font-bold text-vault-cream">This file didn&apos;t load.</h1>
      <p className="mt-3 text-sm text-muted-foreground">Try again in a moment.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-vault-gold px-4 py-2 text-sm font-semibold text-vault-deep hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-md border border-border px-4 py-2 text-sm text-vault-cream hover:border-vault-gold/50 hover:text-vault-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Home
        </Link>
      </div>
    </div>
  )
}
