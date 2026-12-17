import { describe, expect, it } from 'vitest'
import { claimDecisionNotice, claimNoticeHref } from './claim-notice'

describe('claimDecisionNotice', () => {
  it('uses the approved copy', () => {
    expect(claimDecisionNotice('approved', 'Pipuru')).toEqual({
      type: 'claim_approved',
      title: 'FILE TRANSFERRED',
      message: 'Pipuru is yours. Open your Creator Dashboard →',
    })
  })

  it('uses the rejected copy and promises nothing automatic', () => {
    const n = claimDecisionNotice('rejected', 'Pipuru')
    expect(n.type).toBe('claim_rejected')
    expect(n.title).toBe('CLAIM NOT VERIFIED')
    expect(n.message).toBe("We couldn't confirm Pipuru is yours. Try again with a proof link, like a post from your channel.")
    expect(n.message.toLowerCase()).not.toContain('automatic')
  })

  it('falls back when the file has no name', () => {
    expect(claimDecisionNotice('approved', '  ').message).toBe('this file is yours. Open your Creator Dashboard →')
  })
})

describe('claimNoticeHref', () => {
  it('sends approvals to the dashboard and rejections back to the claim form for that file', () => {
    expect(claimNoticeHref('claim_approved', 'vt_a')).toBe('/creator')
    expect(claimNoticeHref('claim_rejected', 'vt_a')).toBe('/claim?file=vt_a')
    expect(claimNoticeHref('claim_rejected', null)).toBe('/claim')
  })
  it('ignores other notifications', () => {
    expect(claimNoticeHref('bet_won', 'x')).toBeNull()
  })
})
