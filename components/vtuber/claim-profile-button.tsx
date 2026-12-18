'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { DOSSIER, CREATOR_WAY_IN } from '@/lib/site-copy'
import { ShieldCheck, Clock, Pencil } from 'lucide-react'
import { OwnerFileEditor } from '@/components/creator/owner-file-editor'

interface Props {
  vtuberId: string
  vtuberName: string
  claimedBy: string | null
  approved?: boolean
  /** Top-of-file placement: only the claim CTA, with the 'THIS IS MY FILE' copy. */
  variant?: 'actions' | 'top'
}

export function ClaimProfileButton({ vtuberId, claimedBy, approved = true, variant = 'actions' }: Props) {
  const { user } = useAuth()
  const [editing, setEditing] = useState(false)

  if (variant === 'top') {
    if (claimedBy || !approved) return null
    return (
      <Link
        href={`/claim?file=${encodeURIComponent(vtuberId)}`}
        data-testid="claim-top"
        className="inline-flex items-center rounded-control border border-vault-gold/60 px-3 py-1.5 text-xs font-semibold tracking-wider text-vault-gold hover:bg-vault-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.97]"
      >
        {CREATOR_WAY_IN.claimTop}
      </Link>
    )
  }

  if (user && claimedBy === user.username) {
    return (
      <div className="inline-flex flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing(o => !o)}
            className="inline-flex items-center gap-1.5 rounded-control border border-vault-gold/60 px-3 py-1.5 text-xs font-semibold tracking-wider text-vault-gold hover:bg-vault-gold/10"
          >
            <Pencil className="h-3.5 w-3.5" />
            {editing ? 'Close' : 'Edit'}
          </button>
          <Link href="/creator" className="text-xs font-semibold tracking-wider text-vault-gold hover:underline">
            {CREATOR_WAY_IN.ownerDashboard}
          </Link>
        </div>
        {editing && (
          <div className="w-full max-w-lg">
            <OwnerFileEditor vtuberId={vtuberId} />
          </div>
        )}
      </div>
    )
  }
  if (user && claimedBy) {
    return (
      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
        <ShieldCheck className="h-3.5 w-3.5" /> Claimed by @{claimedBy}
      </p>
    )
  }
  if (user && !approved) {
    return (
      <div className="inline-flex flex-col items-start gap-1">
        <p className="text-xs text-amber-400 flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" /> Pending admin approval
        </p>
        <Link href="/nominator" className="text-label text-vault-gold hover:underline">
          Nomination status →
        </Link>
      </div>
    )
  }
  if (!claimedBy && approved) {
    return (
      <Link
        href={`/claim?file=${encodeURIComponent(vtuberId)}`}
        className="inline-flex items-center rounded-control border border-vault-gold/60 px-3 py-1.5 text-xs font-semibold tracking-wider text-vault-gold hover:bg-vault-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.97]"
      >
        {DOSSIER.claimCta}
      </Link>
    )
  }
  return null
}
