'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useVibeTags, useVTubers } from '@/hooks/use-data'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'
import { validateClipUrl, extractVideoId, extractTwitchChannel } from '@/lib/embed-utils'
import { Plus, AlertCircle, CheckCircle, Link as LinkIcon, Loader2 } from 'lucide-react'
import type { VTuber } from '@/lib/types'
import { clipPostAwardMessage } from '@/lib/clip-rewards'

interface ClipSubmitFormProps {
  prefillVtuberId?: string
  prefillName?: string
  onSuccess?: () => void
  onCancel?: () => void
}

/** Strip spaces/punctuation so twitch login "maikyua" matches display name "Mai Kuyua". */
function compactName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function matchVtuberFromHint(vtubers: VTuber[], hint: string, strict = false): VTuber | undefined {
  const h = hint.trim()
  if (!h) return undefined
  const compact = compactName(h)
  if (!compact) return undefined

  // Exact name (case-insensitive)
  const exact = vtubers.find(v => v.name.toLowerCase() === h.toLowerCase())
  if (exact) return exact

  // Compact match: "maikyua" ↔ "Mai Kuyua" / "Mai_Kuyua"
  const byCompact = vtubers.find(v => compactName(v.name) === compact)
  if (byCompact) return byCompact

  // Twitch/YouTube link contains the login (e.g. twitch.tv/maikyua)
  const byLink = vtubers.find(v =>
    (v.externalLinks ?? []).some(l => {
      const url = l.url.toLowerCase().replace(/\/+$/, '')
      if (strict) return url.endsWith(`/${h.toLowerCase()}`) || url.endsWith(`/${compact}`)
      return url.includes(`/${compact}`) || url.includes(`/${h.toLowerCase()}`)
    })
  )
  if (byLink) return byLink

  // Name contains login as substring (last resort; skipped when strict)
  if (strict) return undefined
  return vtubers.find(v => compactName(v.name).includes(compact) || v.name.toLowerCase().includes(h.toLowerCase()))
}

/** Send signed-out visitors to /login and back to this form afterwards (login honors ?next=). */
function goToLoginWithNext(e: React.MouseEvent<HTMLAnchorElement>) {
  const { pathname, search } = window.location
  const back = pathname === '/clips' ? '/clips?submit=1' : pathname + search
  e.currentTarget.href = '/login?next=' + encodeURIComponent(back)
}

export function ClipSubmitForm({ prefillVtuberId, prefillName, onSuccess, onCancel }: ClipSubmitFormProps) {
  const { vibeTags } = useVibeTags()
  const { vtubers } = useVTubers()
  const { user } = useAuth()
  const [guestOk, setGuestOk] = useState(false)

  const [url, setUrl] = useState('')
  const [urlError, setUrlError] = useState<string | null>(null)
  const [urlValid, setUrlValid] = useState(false)
  // Existing clip on file with the same Twitch/YouTube id (link target), if any
  const [duplicate, setDuplicate] = useState<{ href: string } | null>(null)
  const [extractedInfo, setExtractedInfo] = useState<{ platform: string; videoId: string } | null>(null)
  const [title, setTitle] = useState('')
  const [selectedVTuber, setSelectedVTuber] = useState(prefillVtuberId ?? '')
  const [freeTextName, setFreeTextName] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [clipType, setClipType] = useState<'raw' | 'edited'>('raw')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [awardMessage, setAwardMessage] = useState<string | null>(null)

  // Auto-pull meta from link
  const [metaLoading, setMetaLoading] = useState(false)
  const [thumbnail, setThumbnail] = useState<string | null>(null)
  const [titleAutoFilled, setTitleAutoFilled] = useState(false)
  const [authorFromMeta, setAuthorFromMeta] = useState<string | null>(null)
  // Handle-based creator suggestion (never display name) from /api/creator-match
  const [hintHandles, setHintHandles] = useState<string[]>([])
  const [suggestion, setSuggestion] = useState<
    | { status: 'match' | 'pending'; creator: { id: string; name: string } }
    | { status: 'unsure'; candidates: { id: string; name: string }[] }
    | { status: 'none' }
    | null
  >(null)
  const titleTouchedRef = useRef(false)
  const nameTouchedRef = useRef(false)
  const lastFetchedUrlRef = useRef('')

  useEffect(() => {
    let cancelled = false
    fetch('/api/flags/guest-clip-submit')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!cancelled && data?.enabled) setGuestOk(true)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const applyCreatorHint = (hint: string, displayName?: string | null) => {
    if (!hint || nameTouchedRef.current) return
    // On a creator's page, only switch on a strong match; otherwise keep the page's creator
    const strict = !!prefillVtuberId
    const match = matchVtuberFromHint(vtubers, hint, strict)
      || (displayName ? matchVtuberFromHint(vtubers, displayName, strict) : undefined)
    if (strict && !match) return
    if (match) {
      setSelectedVTuber(match.id)
      setFreeTextName('')
      setAuthorFromMeta(match.name)
    } else if (!selectedVTuber) {
      // Prefer a human display name when oEmbed provides one; keep channel for matching
      const label = displayName?.trim() || hint
      setFreeTextName(label)
      setAuthorFromMeta(label)
    }
  }

  const handleUrlChange = (value: string) => {
    setUrl(value)
    setUrlError(null)
    setUrlValid(false)
    setExtractedInfo(null)
    setThumbnail(null)
    setAuthorFromMeta(null)
    setSuggestion(null)
    setHintHandles([])
    if (!value) return
    const validation = validateClipUrl(value)
    if (!validation.valid) {
      setUrlError(validation.error || null)
    } else {
      const info = extractVideoId(value)
      if (info) {
        setExtractedInfo(info)
        setUrlValid(true)
        // Instant Twitch channel from path (no network wait)
        const channel = extractTwitchChannel(value)
        if (channel) applyCreatorHint(channel)
      }
    }
  }

  // Warn before submit when the same clip id is already on file
  useEffect(() => {
    setDuplicate(null)
    const id = extractedInfo?.videoId
    if (!id) return
    let cancelled = false
    supabase
      .from('clips')
      .select('id, clip_url, profile_id')
      .ilike('clip_url', `%${id.replace(/^v(\d+)$/, '$1')}%`)
      .limit(10)
      .then(({ data }) => {
        if (cancelled) return
        const hit = (data ?? []).find(
          (c: { clip_url: string | null }) => extractVideoId(c.clip_url || '')?.videoId === id
        ) as { profile_id: string | null } | undefined
        if (hit) setDuplicate({ href: hit.profile_id ? `/vtuber/${hit.profile_id}` : '/clips' })
      })
    return () => { cancelled = true }
  }, [extractedInfo?.videoId])

  // Fetch title + thumbnail + author when URL becomes valid
  useEffect(() => {
    if (!urlValid || !url || url === lastFetchedUrlRef.current) return

    let cancelled = false
    setMetaLoading(true)
    lastFetchedUrlRef.current = url

    fetch(`/api/clip-meta?url=${encodeURIComponent(url)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (cancelled || !data) return
        if (data.thumbnail) setThumbnail(data.thumbnail)
        if (data.title && !titleTouchedRef.current) {
          setTitle(data.title)
          setTitleAutoFilled(true)
        }
        const channel = (data.channel as string | undefined) || extractTwitchChannel(url)
        const author = data.author as string | undefined
        // Channel login is identity; author may be spaced display name from oEmbed
        if (channel) {
          applyCreatorHint(channel, author && compactName(author) !== compactName(channel) ? author : null)
        } else if (author) {
          applyCreatorHint(author)
        }
        const handles = [channel, data.xHandle, ...(Array.isArray(data.mentions) ? data.mentions : [])]
          .filter((h): h is string => typeof h === 'string' && !!h)
        setHintHandles(handles)
        const qs = new URLSearchParams({ url })
        handles.forEach(h => qs.append('handle', h))
        return fetch(`/api/creator-match?${qs}`)
          .then(r => (r.ok ? r.json() : null))
          .then(m => {
            if (cancelled || !m) return
            setSuggestion(m)
            if (prefillVtuberId || nameTouchedRef.current) return
            if (m.status === 'match' && vtubers.some(v => v.id === m.creator.id)) {
              setSelectedVTuber(m.creator.id)
              setFreeTextName('')
              setAuthorFromMeta(m.creator.name)
            } else if (m.status === 'pending') {
              setSelectedVTuber('')
              setFreeTextName(m.creator.name)
              setAuthorFromMeta(m.creator.name)
            }
          })
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setMetaLoading(false)
      })

    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, urlValid, vtubers, prefillVtuberId])

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId) ? prev.filter(t => t !== tagId) : prev.length < 5 ? [...prev, tagId] : prev
    )
  }

  const canSubmit = !!user || guestOk

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) { setSubmitError('You must be signed in to submit a clip.'); return }
    if (!urlValid || !extractedInfo || !title) return
    if (!selectedVTuber && !freeTextName.trim()) return

    setSubmitting(true)
    setSubmitError(null)

    const selectedName = selectedVTuber
      ? (vtubers.find(v => v.id === selectedVTuber)?.name ?? prefillName ?? '')
      : freeTextName.trim()

    const res = await fetch('/api/clips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile_id: selectedVTuber || null,
        username: user?.username ?? 'guest',
        title,
        url,
        type: clipType,
        tags: selectedTags,
        vtuber_name: selectedName || freeTextName.trim() || null,
        handles: hintHandles,
      }),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      // Plain words only: 4xx errors are already written for people; a server fault
      // gets one calm line instead of a raw database message.
      const plain = res.status < 500 && typeof data.error === 'string'
        ? data.error
        : "We couldn't save the clip just now. Nothing was posted, so try again in a minute."
      setSubmitError(plain)
      setSubmitting(false)
      return
    }

    setAwardMessage(clipPostAwardMessage(data.scrap_award))
    setDone(true)
    setSubmitting(false)
    setTimeout(() => onSuccess?.(), 1200)
  }

  const isValid = urlValid && !duplicate && !!title && (!!selectedVTuber || !!freeTextName.trim())

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <CheckCircle className="h-10 w-10 text-vault-gold" />
        <p className="font-semibold text-vault-cream">Clip submitted!</p>
        <p className="text-sm text-muted-foreground">Thanks for contributing to the Vault.</p>
        {awardMessage && (
          <p className="text-sm text-vault-gold">{awardMessage}</p>
        )}
        {!selectedVTuber && freeTextName.trim() && (
          <p className="text-xs text-muted-foreground max-w-sm">
            This creator isn&apos;t in the Vault yet.{' '}
            <Link href="/nominator" className="text-vault-gold hover:underline">
              Nominate them
            </Link>{' '}
            so they can get a full profile.
          </p>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!canSubmit && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-vault-gold/10 border border-vault-gold/30 text-sm text-vault-gold">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>
            <a href="/login" onClick={goToLoginWithNext} className="underline hover:text-vault-amber">Sign in</a> to submit clips. You&apos;ll come straight back here.
          </span>
        </div>
      )}

      {/* URL */}
      <div>
        <label htmlFor="clip-url" className="block text-sm font-medium text-vault-cream mb-1.5">Video URL</label>
        <div className="relative">
          <Input
            id="clip-url"
            type="url"
            placeholder="https://youtube.com/watch?v=... or https://twitch.tv/..."
            value={url}
            onChange={e => handleUrlChange(e.target.value)}
            aria-invalid={!!urlError || undefined}
            aria-describedby={urlError ? 'clip-url-error' : undefined}
            className={`bg-muted/30 border-border text-vault-cream placeholder:text-muted-foreground pr-10 ${urlError ? 'border-destructive' : ''} ${urlValid ? 'border-vault-gold' : ''}`}
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {metaLoading && <Loader2 className="h-4 w-4 text-vault-gold animate-spin" />}
            {!metaLoading && urlError && <AlertCircle className="h-4 w-4 text-destructive" />}
            {!metaLoading && urlValid && <CheckCircle className="h-4 w-4 text-vault-gold" />}
          </div>
        </div>
        {urlError && <p id="clip-url-error" role="alert" className="mt-1 text-xs text-destructive">{urlError}</p>}
        {extractedInfo && (
          <p className="mt-1 text-xs text-vault-gold flex items-center gap-1">
            <LinkIcon className="h-3 w-3" /> Detected: {extractedInfo.platform}
            {authorFromMeta && ` · ${authorFromMeta}`}
            {metaLoading && ' · pulling title…'}
            {!metaLoading && titleAutoFilled && ' · title pulled from link'}
          </p>
        )}
        {duplicate && (
          <div role="alert" className="mt-2 rounded-lg border border-vault-gold/60 bg-vault-gold/10 px-3 py-2 text-sm text-vault-gold flex items-center gap-2">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>
              This clip is already in the archive.{' '}
              <a href={duplicate.href} className="font-medium underline hover:text-vault-cream">View it</a>
            </span>
          </div>
        )}
      </div>

      {/* Thumbnail preview when available */}
      {thumbnail && (
        <div className="rounded-lg overflow-hidden border border-border bg-muted/20">
          <img
            src={thumbnail}
            alt="Clip preview"
            className="w-full aspect-video object-cover"
          />
        </div>
      )}

      {/* Title */}
      <div>
        <label htmlFor="clip-title" className="block text-sm font-medium text-vault-cream mb-1.5">
          Clip Title
          {titleAutoFilled && !titleTouchedRef.current && (
            <span className="ml-2 text-xs text-vault-gold font-normal">auto-filled from link</span>
          )}
        </label>
        <Input
          id="clip-title"
          placeholder="Give this moment a memorable title..."
          value={title}
          onChange={e => {
            titleTouchedRef.current = true
            setTitleAutoFilled(false)
            setTitle(e.target.value)
          }}
          className="bg-muted/30 border-border text-vault-cream placeholder:text-muted-foreground"
        />
      </div>

      {/* VTuber — existing or not-yet-in-Vault */}
      <div className="space-y-3">
        {prefillVtuberId && (
          <p className="text-sm text-vault-cream">
            Filing this clip on <span className="font-semibold">{vtubers.find(v => v.id === selectedVTuber)?.name || prefillName || 'this file'}</span>
          </p>
        )}
        <div className={prefillVtuberId ? 'hidden' : undefined}>
          <label htmlFor="clip-vtuber" className="block text-sm font-medium text-vault-cream mb-1.5">VTuber</label>
          <select
            id="clip-vtuber"
            value={selectedVTuber}
            onChange={e => {
              setSelectedVTuber(e.target.value)
              if (e.target.value) {
                setFreeTextName('')
                nameTouchedRef.current = false
              }
            }}
            className="w-full px-3 py-2 rounded-md bg-muted/30 border border-border text-vault-cream text-sm"
          >
            <option value="">Not in the Vault yet / type name below</option>
            {[...vtubers].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })).map(v => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
          {suggestion && !prefillVtuberId && (
            <p className="mt-1 text-xs text-muted-foreground" data-testid="creator-suggestion">
              {suggestion.status === 'match' && (
                <>Suggested from the link: <span className="text-vault-gold">{suggestion.creator.name}</span>. Change it if that&apos;s not right.</>
              )}
              {suggestion.status === 'pending' && (
                <>{suggestion.creator.name} is waiting on a nomination. This clip will be filed with it and move to their profile once approved.</>
              )}
              {suggestion.status === 'unsure' && (
                <>More than one creator uses this handle. Pick the right one, or the clip posts unlinked for review.</>
              )}
              {suggestion.status === 'none' && (
                <>Not on ObscuraVT yet.{' '}
                  <Link href="/nominator" className="text-vault-gold hover:underline">Nominate this creator</Link>
                  {' '}so they get a profile. Your clip still posts right away.</>
              )}
            </p>
          )}
        </div>

        {!selectedVTuber && (
          <div>
            <label htmlFor="clip-creator-name" className="block text-sm font-medium text-vault-cream mb-1.5">
              Creator name
              {authorFromMeta && !nameTouchedRef.current && freeTextName && (
                <span className="ml-2 text-xs text-vault-gold font-normal">from link</span>
              )}
            </label>
            <Input
              id="clip-creator-name"
              placeholder="Name of the VTuber in this clip"
              value={freeTextName}
              onChange={e => {
                nameTouchedRef.current = true
                setFreeTextName(e.target.value)
              }}
              className="bg-muted/30 border-border text-vault-cream placeholder:text-muted-foreground"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Clip still goes through. You can{' '}
              <Link href="/nominator" className="text-vault-gold hover:underline">
                nominate this creator
              </Link>{' '}
              so they get a full profile later.
            </p>
          </div>
        )}
      </div>

      {/* Type */}
      <div>
        <label className="block text-sm font-medium text-vault-cream mb-1.5">Clip Type</label>
        <div className="flex gap-3">
          {(['raw', 'edited'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setClipType(t)}
              className={`flex-1 p-3 rounded-lg border text-left transition-colors ${
                clipType === t
                  ? 'bg-vault-gold/10 border-vault-gold text-vault-gold'
                  : 'bg-muted/20 border-border text-muted-foreground hover:border-vault-bronze/50'
              }`}
            >
              <div className="font-medium text-sm">{t === 'raw' ? 'Raw Highlight' : 'Edited Clip'}</div>
              <div className="text-xs opacity-70 mt-0.5">
                {t === 'raw' ? 'Unedited, straight from stream' : 'Has been edited or compiled'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Tags */}
      <div>
        <label className="block text-sm font-medium text-vault-cream mb-1.5">
          Vibe Tags <span className="text-muted-foreground font-normal">(up to 5)</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {vibeTags.slice(0, 20).map(tag => (
            <button
              key={tag.id}
              type="button"
              onClick={() => toggleTag(tag.id)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                selectedTags.includes(tag.id)
                  ? 'bg-vault-gold/20 border-vault-gold text-vault-gold'
                  : 'bg-muted/20 border-border text-muted-foreground hover:border-vault-bronze/50'
              }`}
            >
              {tag.name}
            </button>
          ))}
        </div>
      </div>

      {submitError && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {submitError}
        </div>
      )}

      <div className="flex gap-3 pt-2 border-t border-border">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} className="border-border text-vault-cream">
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={!isValid || submitting || !canSubmit}
          className="flex-1 bg-vault-gold hover:bg-vault-amber text-vault-deep font-semibold disabled:opacity-50"
        >
          {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
          Submit Clip
        </Button>
      </div>
    </form>
  )
}
