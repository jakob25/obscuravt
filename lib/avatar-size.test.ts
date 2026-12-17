import { describe, expect, it } from 'vitest'
import { sizedAvatarUrl } from './avatar-size'

describe('sizedAvatarUrl', () => {
  it('shrinks Twitch profile images to the next documented size', () => {
    expect(sizedAvatarUrl('https://static-cdn.jtvnw.net/jtv_user_pictures/abc-profile_image-600x600.png', 80))
      .toBe('https://static-cdn.jtvnw.net/jtv_user_pictures/abc-profile_image-150x150.png')
  })
  it('shrinks yt3 images', () => {
    expect(sizedAvatarUrl('https://yt3.ggpht.com/xyz=s900-c-k-c0x00ffffff-no-rj', 88))
      .toBe('https://yt3.ggpht.com/xyz=s88-c-k-c0x00ffffff-no-rj')
  })
  it('leaves other hosts and empty values alone', () => {
    expect(sizedAvatarUrl('https://example.com/a.png', 80)).toBe('https://example.com/a.png')
    expect(sizedAvatarUrl(null, 80)).toBe(null)
    expect(sizedAvatarUrl('/avatars/x.png', 80)).toBe('/avatars/x.png')
  })
})
