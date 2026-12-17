/**
 * Ask the image CDN for a smaller avatar when we show it small. Only rewrites URL shapes
 * those CDNs document: Twitch profile images (-600x600. -> -150x150. / -300x300.) and Google
 * yt3/ggpht images (=s900... -> =s<px>...). Anything else is returned unchanged.
 */
const TWITCH_SIZES = [70, 150, 300, 600] as const

export function sizedAvatarUrl(url: string | null | undefined, px: number): string | null | undefined {
  if (!url) return url
  let u: URL
  try { u = new URL(url) } catch { return url }
  if (u.hostname === 'static-cdn.jtvnw.net' && u.pathname.includes('/jtv_user_pictures/')) {
    const size = TWITCH_SIZES.find(s => s >= px) ?? 600
    return url.replace(/-profile_image-\d+x\d+\./, `-profile_image-${size}x${size}.`)
  }
  if (/(^|\.)(yt3\.ggpht\.com|yt3\.googleusercontent\.com)$/.test(u.hostname)) {
    return url.replace(/=s\d+(?=-|$)/, `=s${px}`)
  }
  return url
}
