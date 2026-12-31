import Link from 'next/link'
import { Film, Palette, Sparkles, Trophy, MessageSquare, ExternalLink, ArrowRight, HandHelping } from 'lucide-react'
import { GlitchHeading } from '@/components/vault/glitch-heading'
import { VaultDivider, VaultPanel, GalleryWall, GalleryWallItem } from '@/components/vault/vault-surfaces'
import { PulseSectionShell } from '@/components/landing/pulse-section-shell'
import { StartHere } from '@/components/landing/start-here'
import { VtuberClaimLine } from '@/components/landing/vtuber-claim-line'
import { HOME_HERO } from '@/lib/site-copy'
import { FEATURES } from '@/lib/features'
import { supabaseAdmin } from '@/lib/supabase'
import { approvedCreatorCount } from '@/lib/creator-count'
import { resolveClipThumbnail } from '@/lib/embed-utils'
import { reconcileDuplicateEmptyVtuberStubs, isNeedsHelpFile, compactVtuberKey } from '@/lib/vtuber-stub-reconcile'
import { hydrateEmptyVtubersFromTwitch } from '@/lib/vtuber-twitch-hydrate'
import { runAtMostEvery } from '@/lib/run-throttle'
import { sizedAvatarUrl } from '@/lib/avatar-size'

export const revalidate = 30

async function safeQuery<T>(fn: () => PromiseLike<{ data: T | null; error?: any }>, fallback: T): Promise<T> {
  try {
    const res = await fn()
    return (res.data ?? fallback) as T
  } catch {
    return fallback
  }
}

/**
 * Stub cleanup + Twitch/YouTube fill write to the DB and call outside APIs. They used to run on
 * every homepage visit (~1 s+ each time); results are saved, so once per 10 minutes per server
 * instance is enough. Still inline on the request that runs them — nothing runs in the background.
 */
const ENRICH_WINDOW_MS = 10 * 60 * 1000

async function getPulse() {
  try {
    await runAtMostEvery('pulse:stub-reconcile', ENRICH_WINDOW_MS, () => reconcileDuplicateEmptyVtuberStubs())
  } catch (e) {
    console.error('stub reconcile', e)
  }

  try {
    await runAtMostEvery('pulse:twitch-hydrate', ENRICH_WINDOW_MS, () => hydrateEmptyVtubersFromTwitch(12))
  } catch (e) {
    console.error('twitch hydrate', e)
  }

  const [
    clipsRaw,
    fanArt,
    vtubers,
    posts,
    predictions,
    vtuberCount,
    clipCount,
    userCount,
    needsHelp,
  ] = await Promise.all([
    safeQuery(
      () =>
        supabaseAdmin
          .from('clips')
          .select('id,title,clip_url,profile_id,submitter,upvotes,created_at,vtuber_name,thumbnail_url')
          .order('created_at', { ascending: false })
          .limit(6),
      [] as any[]
    ),
    safeQuery(
      () =>
        supabaseAdmin
          .from('fan_art')
          .select('id,vtuber_id,submitted_by,twitter_url,image_url,created_at')
          .eq('reported', false)
          .order('created_at', { ascending: false })
          .limit(6),
      [] as any[]
    ),
    safeQuery(
      () =>
        supabaseAdmin
          .from('vtubers')
          .select('id,name,avatar_url,bio,created_at')
          .eq('approved', true)
          // Undated rows are older imports; without this they sort first and read as "new"
          .not('created_at', 'is', null)
          .order('created_at', { ascending: false })
          .limit(6),
      [] as any[]
    ),
    safeQuery(
      () =>
        supabaseAdmin
          .from('cluster_posts')
          .select('id,constellation_id,username,content,created_at')
          .order('created_at', { ascending: false })
          .limit(5),
      [] as any[]
    ),
    safeQuery(
      () =>
        supabaseAdmin
          .from('bets')
          .select('id,title,vtuber_name,status,created_at')
          .eq('status', 'open')
          .order('created_at', { ascending: false })
          .limit(5),
      [] as any[]
    ),
    safeQuery(
      async () => {
        return approvedCreatorCount()
      },
      0
    ),
    safeQuery(
      async () => {
        const res = await supabaseAdmin.from('clips').select('id', { count: 'exact', head: true })
        return { data: res.count ?? 0 }
      },
      0
    ),
    safeQuery(
      async () => {
        const res = await supabaseAdmin.from('users').select('username', { count: 'exact', head: true })
        return { data: res.count ?? 0 }
      },
      0
    ),
    safeQuery(
      () =>
        supabaseAdmin
          .from('vtubers')
          .select('id,name,handle,avatar_url,bio,tags,claimed_by,link,created_at')
          .eq('approved', true)
          .order('created_at', { ascending: false })
          .limit(80),
      [] as any[]
    ),
  ])

  const clips = await Promise.all(
    (clipsRaw as any[]).map(async c => {
      if (c.thumbnail_url) return c
      if (!c.clip_url) return c
      try {
        const thumb = await resolveClipThumbnail(c.clip_url)
        if (thumb) {
          await supabaseAdmin.from('clips').update({ thumbnail_url: thumb }).eq('id', c.id)
          return { ...c, thumbnail_url: thumb }
        }
      } catch {
        /* ignore */
      }
      return c
    })
  )

  const clipOwnerIds = new Set((clips as any[]).map(c => c.profile_id).filter(Boolean))
  // Canonical creator name (vtubers.name) for each clip; clips.vtuber_name is free text typed at submit time.
  const ownerNameById: Record<string, string> = {}
  if (clipOwnerIds.size) {
    const { data: owners } = await supabaseAdmin.from('vtubers').select('id,name').eq('approved', true).in('id', Array.from(clipOwnerIds))
    for (const o of owners || []) if (o.name) ownerNameById[o.id] = o.name
  }
  const clipOwnerKeys = new Set(
    (clips as any[])
      .flatMap(c => [compactVtuberKey(c.vtuber_name || '')])
      .filter((k: string) => k.length >= 3)
  )

  const accountedKeys = new Set(
    (needsHelp as any[])
      .filter(v => !isNeedsHelpFile(v))
      .flatMap((v: any) => [compactVtuberKey(v.name || ''), compactVtuberKey(v.handle || '')])
      .filter((k: string) => k.length >= 3)
  )
  for (const k of clipOwnerKeys) accountedKeys.add(k)

  const needsHelpList = (needsHelp as any[])
    .filter(v => isNeedsHelpFile(v, accountedKeys))
    .filter(v => !clipOwnerIds.has(v.id))
    .slice(0, 6)

  const clipsOnFile: Record<string, number> = {}
  try {
    const ids = (vtubers as any[]).map(v => v.id).filter(Boolean)
    if (ids.length) {
      const { data } = await supabaseAdmin.from('clips').select('profile_id').in('profile_id', ids)
      for (const row of data || []) {
        if (!row.profile_id) continue
        clipsOnFile[row.profile_id] = (clipsOnFile[row.profile_id] || 0) + 1
      }
    }
  } catch (e) {
    console.error('pulse clip counts', e)
  }

  return {
    clips,
    fanArt,
    vtubers,
    posts,
    predictions,
    needsHelpList,
    clipsOnFile,
    ownerNameById,
    stats: { vtuberCount, clipCount, userCount },
  }
}

/** "Nov 14" from a stored timestamp; null when the date is missing or unreadable. */
function addedLabel(createdAt: unknown): string | null {
  if (typeof createdAt !== 'string' || !createdAt.trim()) return null
  // Postgres text form ("2026-11-14 22:09:13+00") → ISO the Date parser accepts
  const iso = createdAt.trim().replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

function SectionHeader({
  icon: Icon,
  title,
  href,
}: {
  icon: React.ElementType
  title: string
  href: string
}) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-vault-gold" />
        <h2 className="text-xl font-bold text-vault-cream">{title}</h2>
      </div>
      <Link href={href} className="text-sm text-vault-gold hover:text-vault-amber flex items-center gap-1">
        View all <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  )
}

export default async function PulseFeed() {
  const { clips, fanArt, vtubers, posts, predictions, needsHelpList, clipsOnFile, ownerNameById, stats } = await getPulse()

  return (
    <div className="min-h-screen">
      <section className="border-b border-border bg-vault-deep/70">
        <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-4 py-7 sm:py-9">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <GlitchHeading as="h1" className="text-3xl sm:text-4xl lg:text-[2.5rem] leading-[1.12] tracking-tight font-bold text-vault-cream text-balance">
                {HOME_HERO.title}
              </GlitchHeading>
              <p className="mt-3 max-w-2xl text-base sm:text-lg leading-relaxed text-vault-cream/75">
                <span className="block text-pretty"><span className="font-medium text-vault-cream">{HOME_HERO.sub.fans.label}</span> {HOME_HERO.sub.fans.text}</span>{' '}
                <span className="mt-1 block text-pretty"><span className="font-medium text-vault-cream">{HOME_HERO.sub.creators.label}</span> {HOME_HERO.sub.creators.text}</span>
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  href="/find-my-oshi"
                  className="inline-flex items-center rounded-control bg-vault-gold px-4 py-2.5 text-label font-bold tracking-wider text-vault-deep hover:bg-vault-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.97] transition-colors"
                >
                  {HOME_HERO.findOshi}
                </Link>
                <Link
                  href="/nominator"
                  data-testid="home-nominate"
                  className="inline-flex items-center rounded-control border border-vault-gold/60 px-4 py-2.5 text-label font-bold tracking-wider text-vault-gold hover:bg-vault-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.97] transition-colors"
                >
                  {HOME_HERO.nominate}
                </Link>
              </div>
              <VtuberClaimLine />
            </div>
            {/* Sharp archive stat strip — no dead space, no awkward CTA wrapping */}
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left lg:shrink-0" aria-label="On file">
              {[
                { label: 'Creators', value: stats.vtuberCount, action: null },
                { label: 'Clips', value: stats.clipCount, action: { href: '/clips?submit=1', text: HOME_HERO.fileClip } },
                { label: 'Fans in the Vault', value: stats.userCount, action: { href: '/login', text: HOME_HERO.joinVault } },
              ].map(s => (
                <div key={s.label} className="rounded-surface border border-border/70 bg-vault-card/60 px-4 py-3 flex flex-col justify-between gap-1 min-w-[10.5rem]">
                  <dt className="text-label font-mono uppercase tracking-wider text-muted-foreground whitespace-nowrap">{s.label}</dt>
                  <dd className="text-xl font-bold text-vault-cream tabular-nums leading-tight">{s.value.toLocaleString()}</dd>
                  {s.action ? (
                    <dd className="pt-0.5">
                      <Link href={s.action.href} className="text-label font-mono font-semibold tracking-wider text-vault-gold hover:underline whitespace-nowrap">
                        {s.action.text}
                      </Link>
                    </dd>
                  ) : (
                    <dd className="pt-0.5 text-label font-mono tracking-wider text-muted-foreground whitespace-nowrap">ON FILE</dd>
                  )}
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-4 py-6 pb-8 space-y-6">
        {(() => {
          const first = (clips as { profile_id?: string | null; vtuber_name?: string | null }[]).find(c => !!c.profile_id)
          return (
            <StartHere
              creatorHref={first?.profile_id ? `/vtuber/${first.profile_id}` : null}
              creatorName={first?.profile_id ? ownerNameById[first.profile_id] || first.vtuber_name || null : null}
            />
          )
        })()}
        <PulseSectionShell accent="from-sky-500/40 via-sky-500/15 to-transparent" staggerIndex={1}>
          <SectionHeader icon={Film} title="Fresh Clips" href="/clips" />
          {clips.length === 0 ? (
            <p className="text-muted-foreground text-sm">No clips yet. Be the first.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {clips.map((c: any, i: number) => (
                <div
                  key={c.id}
                  className={`vault-card rounded-surface overflow-hidden hover:border-vault-gold/30 transition-all bg-vault-deep/40 border border-border${i >= 3 ? ' max-sm:hidden' : ''}`}
                >
                  <a href={c.clip_url} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${c.title || 'clip'}`} className="relative aspect-video bg-vault-deep block">
                    {c.thumbnail_url ? (
                      <img src={c.thumbnail_url} alt="" loading={i < 3 ? undefined : 'lazy'} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-label">No preview</div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-vault-scrim/80 via-transparent to-transparent" />
                  </a>
                  <div className="p-2.5">
                    <p className="font-medium text-vault-cream text-sm line-clamp-1">
                      <a href={c.clip_url} target="_blank" rel="noopener noreferrer" className="hover:text-vault-gold">
                        {c.title}
                      </a>
                    </p>
                    <div className="flex items-center justify-between gap-1 text-xs text-muted-foreground mt-1">
                      <span className="truncate">
                        {c.profile_id ? (
                          <Link href={`/vtuber/${c.profile_id}`} className="hover:text-vault-cream">
                            {ownerNameById[c.profile_id] || c.vtuber_name || 'Open file'}
                          </Link>
                        ) : (
                          c.vtuber_name || 'Unknown creator'
                        )}
                      </span>
                      <a href={c.clip_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-vault-gold shrink-0" aria-label="Watch">
                        <ExternalLink className="h-3 w-3" /> <span>Watch</span>
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PulseSectionShell>

        {needsHelpList.length > 0 && (
          <PulseSectionShell accent="from-sky-500/45 via-sky-500/20 to-transparent" staggerIndex={0}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <HandHelping className="h-5 w-5 text-sky-400" />
                <h2 className="text-xl font-bold text-vault-cream">Needs your help</h2>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              These creators were added from clips and still have empty files. Sign in and fill in what you know.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {needsHelpList.map((v: any, i: number) => (
                <Link
                  key={v.id}
                  href={`/vtuber/${v.id}`}
                  className={`vault-card rounded-surface p-4 hover:border-sky-400/40 transition-all flex items-center gap-3 border border-sky-400/20 bg-vault-deep/40${i >= 3 ? ' max-sm:hidden' : ''}`}
                >
                  {v.avatar_url ? (
                    <img src={sizedAvatarUrl(v.avatar_url, 80) ?? undefined} alt="" width={40} height={40} loading="lazy" decoding="async" className="h-10 w-10 rounded-full object-cover flex-shrink-0" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-sky-400/20 flex items-center justify-center text-sky-300 font-bold flex-shrink-0">
                      {v.name?.[0] ?? '?'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-vault-cream truncate">{v.name}</p>
                    <p className="text-xs text-sky-300">Incomplete dossier · help fill it out</p>
                  </div>
                </Link>
              ))}
            </div>
          </PulseSectionShell>
        )}

        {(fanArt as any[]).some((a: any) => a.image_url) && (
          <PulseSectionShell accent="from-rose-500/40 via-rose-500/15 to-transparent" staggerIndex={2}>
            <SectionHeader icon={Palette} title="Fan Art" href="/fan-art" />
            <GalleryWall>
              {fanArt
                .filter((a: any) => a.image_url)
                .map((a: any, i: number) => (
                  <div key={a.id} className={i >= 3 ? 'max-sm:hidden' : undefined}>
                    <GalleryWallItem tilt={i % 3 === 0 ? 'right' : i % 3 === 1 ? 'left' : 'none'}>
                      <div className="bg-muted/20">
                        <img src={a.image_url} alt="fan art" loading="lazy" decoding="async" className="w-full object-cover" />
                        <div className="p-2 bg-vault-deep/80">
                          <span className="text-label text-muted-foreground">fan art · {a.submitted_by}</span>
                        </div>
                      </div>
                    </GalleryWallItem>
                  </div>
                ))}
            </GalleryWall>
          </PulseSectionShell>
        )}

        <PulseSectionShell accent="from-[#e056a0]/40 via-[#e056a0]/15 to-transparent" staggerIndex={3}>
          <SectionHeader icon={Sparkles} title="New here" href="/search" />
          {vtubers.length === 0 ? (
            <p className="text-muted-foreground text-sm">No new creators this cycle.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {vtubers.map((v: any, i: number) => (
                <Link
                  key={v.id}
                  href={`/vtuber/${v.id}`}
                  className={`vault-card rounded-surface p-4 hover:border-vault-gold/30 transition-all flex items-center gap-3 bg-vault-deep/40${i >= 3 ? ' max-sm:hidden' : ''}`}
                >
                  {v.avatar_url ? (
                    <img src={sizedAvatarUrl(v.avatar_url, 80) ?? undefined} alt="" width={40} height={40} loading="lazy" decoding="async" className="h-10 w-10 rounded-full object-cover flex-shrink-0" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-vault-gold/20 flex items-center justify-center text-vault-gold font-bold flex-shrink-0">
                      {v.name?.[0] ?? '?'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-vault-cream truncate">{v.name}</p>
                    {addedLabel(v.created_at) && (
                      <p className="text-label text-muted-foreground">added {addedLabel(v.created_at)}</p>
                    )}
                    {clipsOnFile[v.id] ? (
                      <p className="text-label text-vault-gold">{clipsOnFile[v.id]} on file</p>
                    ) : null}
                    {v.bio && <p className="text-xs text-muted-foreground line-clamp-1">{v.bio}</p>}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </PulseSectionShell>

        {(predictions.length > 0 || posts.length > 0) && (
          <div className="grid md:grid-cols-2 gap-5">
            {predictions.length > 0 && (
              <PulseSectionShell accent="from-vault-gold/40 via-vault-gold/15 to-transparent" staggerIndex={4}>
                <SectionHeader icon={Trophy} title="Live Predictions" href="/bets" />
                <div className="space-y-2">
                  {predictions.map((p: any, i: number) => (
                    <VaultPanel key={p.id} className={`p-3 bg-vault-deep/40${i >= 3 ? ' max-sm:hidden' : ''}`}>
                      <p className="text-sm text-vault-cream line-clamp-1">{p.title}</p>
                      <p className="text-xs text-vault-gold mt-0.5">{p.vtuber_name}</p>
                    </VaultPanel>
                  ))}
                </div>
              </PulseSectionShell>
            )}

            {FEATURES.forums && posts.length > 0 && (
              <PulseSectionShell accent="from-sky-500/40 via-sky-500/15 to-transparent" staggerIndex={5}>
                <SectionHeader icon={MessageSquare} title="From the Forums" href="/forums" />
                <div className="space-y-2">
                  {posts.map((p: any, i: number) => (
                    <VaultPanel key={p.id} className={`p-3 bg-vault-deep/40${i >= 3 ? ' max-sm:hidden' : ''}`}>
                      <p className="text-sm text-vault-cream line-clamp-2">{p.content}</p>
                      <p className="text-xs text-muted-foreground mt-1">{p.username}</p>
                    </VaultPanel>
                  ))}
                </div>
              </PulseSectionShell>
            )}
          </div>
        )}

        <VaultDivider />
        <p className="text-center text-sm text-muted-foreground">
          <span className="text-vault-gold">You found them first.</span>
        </p>
      </div>
    </div>
  )
}
