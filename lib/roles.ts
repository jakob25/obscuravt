import type { WidgetId } from '@/components/common/dashboard-customizer'

/** Canonical onboarding roles */
export const ROLES = ['VTuber', 'Creator', 'Fan'] as const
export type AppRole = typeof ROLES[number]

/** Maps legacy DB values to current roles */
const LEGACY_MAP: Record<string, AppRole> = {
  Viewer: 'Fan',
  Streamer: 'VTuber',
  Clipper: 'Creator',
  user: 'Fan',
}

export function normalizeRole(role: string | null | undefined): AppRole | null {
  if (!role) return null
  if ((ROLES as readonly string[]).includes(role)) return role as AppRole
  return LEGACY_MAP[role] ?? null
}

export function isValidRole(role: string): role is AppRole {
  return (ROLES as readonly string[]).includes(role)
}

/** Default dashboard widgets per role */
export const ROLE_DEFAULT_WIDGETS: Record<AppRole, WidgetId[]> = {
  Fan: ['your_circle', 'daily_loop', 'active_bets', 'my_clips'],
  Creator: ['your_circle', 'daily_loop', 'my_clips', 'trending_clips', 'tag_validator', 'active_bets'],
  VTuber: ['daily_loop', 'recent_notifications', 'your_circle', 'active_bets', 'leaderboard', 'tag_validator'],
}

/** Widgets a role is allowed to add in the customizer */
export const ROLE_ALLOWED_WIDGETS: Record<AppRole, WidgetId[]> = {
  Fan: ['your_circle', 'daily_loop', 'my_clips', 'trending_clips', 'find_my_oshi', 'forums', 'active_bets', 'weekly_digest', 'leaderboard', 'recent_notifications', 'constellations', 'featured_vtubers'],
  Creator: ['your_circle', 'daily_loop', 'my_clips', 'trending_clips', 'tag_validator', 'leaderboard', 'active_bets', 'forums', 'weekly_digest', 'recent_notifications', 'constellations', 'featured_vtubers', 'find_my_oshi'],
  VTuber: ['your_circle', 'daily_loop', 'recent_notifications', 'active_bets', 'leaderboard', 'tag_validator', 'featured_vtubers', 'trending_clips', 'forums', 'weekly_digest', 'constellations', 'find_my_oshi', 'my_clips'],
}

export const ROLE_LABELS: Record<AppRole, string> = {
  VTuber: 'VTuber — manage your claimed profile, streams, and fan engagement',
  Creator: 'Creator — clip, curate, and grow the community',
  Fan: 'Fan — discover oshis, save clips, and join the conversation',
}

/**
 * Who may open owner tools (/creator, /analytics): the VTuber and Creator roles, plus anyone
 * who owns a claimed file. Approving a claim does not change the requester's stored role, so
 * ownership has to count on its own. Stored roles are never changed by this.
 */
export function canUseCreatorTools(role: string | null | undefined, ownedFileCount: number): boolean {
  const r = normalizeRole(role)
  return r === 'VTuber' || r === 'Creator' || ownedFileCount > 0
}

/**
 * What the onboarding role picker shows. Display only: the stored value stays 'Creator'
 * (the dashboard check and existing accounts depend on it). 'Creator' means someone who clips.
 */
export const ROLE_PICKER_DISPLAY: Record<AppRole, { name: string; hint: string }> = {
  VTuber: { name: 'VTuber', hint: ROLE_LABELS.VTuber },
  Creator: { name: 'Clipper', hint: 'Clipper — you clip and curate' },
  Fan: { name: 'Fan', hint: ROLE_LABELS.Fan },
}
