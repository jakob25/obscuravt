/**
 * Feature switches for things that are built but not live yet.
 * false = hidden from nav, menus and links, and its route returns 404.
 * Flip to true to bring a feature back; no code was deleted.
 */
export const FEATURES = {
  /** Vault Crane claw game (/crane). Catches are never saved: the crane_catches table doesn't exist. */
  craneGame: false,
  /**
   * Per-dossier Fan Corner page (/vtuber/[id]/fan-corner). Its gallery, clips and karaoke
   * blocks are static placeholders, "MORE" links to a /karaoke page that doesn't exist, and
   * its idea form posts to /api/cmdi/submit, whose cmdi_goals table doesn't exist.
   * The working idea board is /cmdmi?profile=<id>.
   */
  fanCornerPage: false,
  /** Forums (/forums and /forums/[clusterId]). Hidden from the More menu, the homepage "From the Forums" block and the sitemap; routes return 404. Posts and tables are untouched. */
  forums: false,
} as const

export type FeatureKey = keyof typeof FEATURES

export function isFeatureOn(key: FeatureKey): boolean {
  return FEATURES[key]
}
