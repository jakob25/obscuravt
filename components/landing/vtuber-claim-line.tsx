import Link from 'next/link'
import { CREATOR_WAY_IN } from '@/lib/site-copy'

/** One quiet line on the homepage for VTubers who may already have a file. */
export function VtuberClaimLine() {
  return (
    <p className="mt-3 text-xs text-muted-foreground" data-testid="home-claim-line">
      {CREATOR_WAY_IN.homeLine}{' '}
      <Link href="/claim" className="font-semibold text-vault-gold hover:underline">
        {CREATOR_WAY_IN.homeLink}
      </Link>
    </p>
  )
}
