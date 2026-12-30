'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

export interface VarietyCreatorItem {
  id: string
  name: string
  avatar_url: string | null
  tags: string[]
}

interface SubVibeDef {
  id: string
  label: string
  description: string
  matchTags: readonly string[]
}

const VARIETY_SUB_VIBES: readonly SubVibeDef[] = [
  {
    id: 'yap-banter',
    label: 'Yap / Banter',
    description: 'Talk-first, tangents, roasting chat',
    matchTags: ['vibe_yap_banter', 'vibe_zatsudan', 'cont_chatting', 'vibe_chatting'],
  },
  {
    id: 'casual-gaming',
    label: 'Casual Gaming',
    description: 'Playthroughs, RPGs, co-op',
    matchTags: ['vibe_casual_gaming', 'cont_gaming', 'cont_rpg', 'nclust_arcade'],
  },
  {
    id: 'chill-hangout',
    label: 'Chill Hangout',
    description: 'Low-key background stream energy',
    matchTags: ['vibe_chill_hangout', 'vibe_chill', 'vibe_comfy'],
  },
  {
    id: 'creative-mix',
    label: 'Creative Mix',
    description: 'Art, music, and games hybrids',
    matchTags: ['vibe_creative_mix', 'cont_art', 'cont_drawing', 'cont_music', 'vibe_original_music', 'nclust_atelier', 'nclust_studio'],
  },
  {
    id: 'comedy-skits',
    label: 'Comedy / Skits',
    description: 'Bits, improv, and chaotic energy',
    matchTags: ['vibe_comedy_skits', 'vibe_gremlin', 'vibe_scuff', 'vibe_chaotic'],
  },
]

function matchesSubVibe(tags: string[], def: SubVibeDef): boolean {
  if (!tags.length) return false
  const tagSet = new Set(tags)
  return def.matchTags.some((t) => tagSet.has(t))
}

export function VarietyCreatorGrid({ creators }: { creators: VarietyCreatorItem[] }) {
  const [activeVibe, setActiveVibe] = useState<string>('all')

  const chips = useMemo(() => {
    return VARIETY_SUB_VIBES.map((def) => ({
      ...def,
      count: creators.filter((c) => matchesSubVibe(c.tags, def)).length,
    })).filter((chip) => chip.count > 0)
  }, [creators])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const param = new URLSearchParams(window.location.search).get('vibe')
    if (param && chips.some((c) => c.id === param)) {
      setActiveVibe(param)
    }
  }, [chips])

  const selectVibe = (id: string) => {
    setActiveVibe(id)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      if (id === 'all') {
        url.searchParams.delete('vibe')
      } else {
        url.searchParams.set('vibe', id)
      }
      window.history.replaceState(null, '', url.toString())
    }
  }

  const activeChip = chips.find((c) => c.id === activeVibe) ?? null
  const visibleCreators = useMemo(() => {
    if (!activeChip) return creators
    return creators.filter((c) => matchesSubVibe(c.tags, activeChip))
  }, [creators, activeChip])

  return (
    <div className="space-y-4">
      {chips.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter Variety creators by sub-vibe">
            <button
              type="button"
              role="tab"
              aria-selected={activeVibe === 'all'}
              onClick={() => selectVibe('all')}
              className={`rounded-pill border px-3 py-1.5 text-label font-mono uppercase tracking-[0.14em] transition-colors ${
                activeVibe === 'all'
                  ? 'border-vault-gold bg-vault-gold/15 text-vault-gold'
                  : 'border-border/70 bg-black/20 text-vault-cream/80 hover:border-vault-gold/50 hover:text-vault-cream'
              }`}
            >
              All · {creators.length}
            </button>
            {chips.map((chip) => {
              const selected = activeVibe === chip.id
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => selectVibe(chip.id)}
                  className={`rounded-pill border px-3 py-1.5 text-label font-mono uppercase tracking-[0.14em] transition-colors ${
                    selected
                      ? 'border-vault-gold bg-vault-gold/15 text-vault-gold'
                      : 'border-border/70 bg-black/20 text-vault-cream/80 hover:border-vault-gold/50 hover:text-vault-cream'
                  }`}
                >
                  {chip.label} · {chip.count}
                </button>
              )
            })}
          </div>
          {activeChip && (
            <p className="text-xs text-muted-foreground">{activeChip.description}</p>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visibleCreators.map((creator) => (
          <Link
            key={creator.id}
            href={`/vtuber/${creator.id}`}
            className="rounded-surface border border-border/70 bg-black/20 p-3 transition-colors hover:border-vault-gold/50 hover:bg-black/30"
          >
            <div className="flex items-center gap-3">
              <img
                src={creator.avatar_url || `https://api.dicebear.com/7.x/bottts-neutral/svg?seed=${encodeURIComponent(creator.id)}`}
                alt={creator.name}
                className="h-10 w-10 rounded-full border border-vault-gold/30 object-cover"
              />
              <div className="min-w-0">
                <div className="font-medium text-vault-cream">{creator.name}</div>
                <div className="text-xs text-muted-foreground">Open dossier</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
