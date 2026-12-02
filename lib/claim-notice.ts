/**
 * Notices sent to the requester when an admin decides a profile claim. They go through the
 * site's existing notifications table (createNotification); related_id holds the file id.
 * Claims are checked by hand, so the copy says nothing about automatic matching.
 */
export type ClaimNoticeType = 'claim_approved' | 'claim_rejected'

export function claimDecisionNotice(decision: 'approved' | 'rejected', fileName: string): { type: ClaimNoticeType; title: string; message: string } {
  const name = fileName.trim() || 'this file'
  if (decision === 'approved') {
    return {
      type: 'claim_approved',
      title: 'FILE TRANSFERRED',
      message: `${name} is yours. Open your Creator Dashboard →`,
    }
  }
  return {
    type: 'claim_rejected',
    title: 'CLAIM NOT VERIFIED',
    message: `We couldn't confirm ${name} is yours. Try again with a proof link, like a post from your channel.`,
  }
}

/** Where tapping a claim notice goes, or null for any other notification. */
export function claimNoticeHref(type: string, relatedId: string | null): string | null {
  if (type === 'claim_approved') return '/creator'
  if (type === 'claim_rejected') return relatedId ? `/claim?file=${encodeURIComponent(relatedId)}` : '/claim'
  return null
}
