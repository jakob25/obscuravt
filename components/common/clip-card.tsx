'use client'

import { useState, useEffect } from 'react'
import type { Clip } from '@/lib/types'
import { useVTuberById } from '@/hooks/use-data'
import {
  getYouTubeEmbedUrl,
  formatTimestamp,
  getYouTubeThumbnailUrl,
  extractVideoId,
  getTwitchClipEmbedUrl,
} from '@/lib/embed-utils'
import { Play, Clock, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { ShareButton } from '@/components/common/share-button'

interface ClipCardProps {
  clip: Clip
  onPlay?: () => void
  credit?: React.ReactNode
}

export function ClipCard({ clip, onPlay, credit }: ClipCardProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [thumb, setThumb] = useState<string | null>(clip.thumbnailUrl ?? null)
  const { vtuber } = useVTuberById(clip.vtuberId)

  const extracted = extractVideoId(clip.videoId)
  const platform = clip.platform || extracted?.platform || 'twitch'
  const rawId = extracted?.videoId ?? clip.videoId

  const linkOnly = platform === 'kick' || platform === 'rumble' || platform === 'twitter'
  const platformLabel = platform === 'twitter' ? 'X' : platform

  // Kick/X have no reliable preview: verify the image loads, else keep the quiet badge.
  const [thumbOk, setThumbOk] = useState(!linkOnly)
  useEffect(() => {
    if (!linkOnly || !thumb) return
    let cancelled = false
    const img = new Image()
    img.onload = () => { if (!cancelled) setThumbOk(true) }
    img.onerror = () => { if (!cancelled) setThumbOk(false) }
    img.src = thumb
    return () => { cancelled = true }
  }, [linkOnly, thumb])
  const shownThumb = thumb && thumbOk ? thumb : null

  // Resolve thumbnail: stored → YouTube formula → Twitch via clip-meta
  useEffect(() => {
    if (thumb) return
    if (platform === 'youtube') {
      const yt = getYouTubeThumbnailUrl(clip.videoId)
      if (yt) setThumb(yt)
      return
    }
    if ((platform === 'twitch' || platform === 'kick' || platform === 'rumble') && clip.videoId.startsWith('http')) {
      let cancelled = false
      fetch(`/api/clip-meta?url=${encodeURIComponent(clip.videoId)}`)
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (!cancelled && data?.thumbnail) setThumb(data.thumbnail as string)
        })
        .catch(() => {})
      return () => {
        cancelled = true
      }
    }
  }, [clip.videoId, platform, thumb])

  const handlePlay = () => {
    if (linkOnly) {
      window.open(externalUrl, '_blank', 'noopener,noreferrer')
      return
    }
    setIsPlaying(true)
    onPlay?.()
  }

  const embedUrl =
    platform === 'youtube'
      ? getYouTubeEmbedUrl(rawId, clip.startTime, clip.endTime)
      : platform === 'twitch'
        ? getTwitchClipEmbedUrl(rawId, typeof window !== 'undefined' ? window.location.hostname : 'obscuravt.com')
        : null

  const duration =
    clip.startTime !== undefined && clip.endTime !== undefined
      ? formatTimestamp(clip.endTime - clip.startTime)
      : null

  const externalUrl =
    platform === 'youtube'
      ? `https://youtube.com/watch?v=${rawId}${clip.startTime ? `&t=${clip.startTime}` : ''}`
      : clip.videoId.startsWith('http')
        ? clip.videoId
        : `https://clips.twitch.tv/${rawId}`

  return (
    <div className="group flex flex-col items-center pb-3">
      <div className="relative w-full max-w-[320px] overflow-hidden rounded-surface border border-vault-bronze/30 bg-vault-scrim" style={{ aspectRatio: '16 / 9' }}>
        {isPlaying && embedUrl ? (
          <iframe
            src={embedUrl + (platform === 'youtube' ? '&autoplay=1' : '&autoplay=true')}
            title={clip.title}
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={handlePlay}
            aria-label={`Play clip: ${clip.title}`}
            className="absolute inset-0 h-full w-full overflow-hidden bg-vault-scrim outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vault-gold/70"
            style={
              shownThumb
                ? {
                    backgroundImage: `url(${shownThumb})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : undefined
            }
          >
            <div className="absolute inset-0 bg-gradient-to-br from-vault-charcoal/40 to-vault-scrim/50" />
            <div className="relative z-10 flex h-full items-center justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-vault-gold/90 shadow-lg transition-all group-hover:scale-110 group-hover:bg-vault-gold motion-safe:group-active:scale-95 motion-reduce:group-active:opacity-80">
                <Play className="ml-1 h-7 w-7 text-vault-deep" fill="currentColor" />
              </div>
            </div>
            {duration && (
              <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-control bg-vault-scrim/80 px-2 py-1 text-label text-vault-on-scrim">
                <Clock className="h-3 w-3" />
                {duration}
              </div>
            )}
            <div
              className={`absolute left-2 top-2 rounded-control border px-2 py-0.5 text-label font-medium ${
                clip.type === 'raw'
                  ? 'border-vault-gold/30 bg-vault-gold/20 text-vault-gold'
                  : 'border-vault-bronze/30 bg-vault-bronze/20 text-vault-bronze'
              }`}
            >
              {clip.type === 'raw' ? 'Raw Clip' : 'Edited'}
            </div>
            <div className="absolute right-2 top-2 rounded-control bg-vault-scrim/80 px-2 py-1 text-label capitalize text-vault-on-scrim/70">
              {platformLabel}
            </div>
            {linkOnly && !shownThumb && (
              <div className="absolute bottom-2 left-2 rounded-control bg-vault-scrim/80 px-2 py-1 font-mono text-label uppercase tracking-[0.1em] text-vault-on-scrim/80">
                Opens on {platformLabel}
              </div>
            )}
          </button>
        )}
      </div>

      <div className="mt-2 w-full max-w-[320px] px-2 text-left">
        <div className="font-mono text-vault-cream line-clamp-2 text-sm leading-tight">
          {clip.title}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          {vtuber ? (
            <Link
              href={`/vtuber/${vtuber.id}`}
              className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-vault-cream"
            >
              <img
                src={vtuber.avatarUrl}
                alt={vtuber.name}
                className="h-6 w-6 shrink-0 rounded-full border border-vault-bronze/30"
              />
              <span className="truncate">{vtuber.name}</span>
            </Link>
          ) : (
            <span className="min-w-0" />
          )}
          <ShareButton
            url={externalUrl}
            title={clip.title}
            label="Share"
            ariaLabel={`Share clip: ${clip.title}`}
            className="flex shrink-0 items-center gap-1 text-vault-gold/90 hover:text-vault-gold"
          />
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex shrink-0 items-center gap-1 text-vault-gold/90 hover:text-vault-gold"
            onClick={e => e.stopPropagation()}
          >
            <ExternalLink className="h-3 w-3" />
            Watch
          </a>
        </div>
        {credit}
      </div>
    </div>
  )
}
