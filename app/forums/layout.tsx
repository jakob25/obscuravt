import { notFound } from 'next/navigation'
import { FEATURES } from '@/lib/features'
import { pageMetadata } from '@/lib/og/page-meta'
import { PAGE_META } from '@/lib/site-copy'

export const metadata = pageMetadata({ ...PAGE_META.forums, path: '/forums' })

/** Forums are hidden until Jacob turns them back on (lib/features.ts). Covers /forums and /forums/[clusterId]. */
export default function Layout({ children }: { children: React.ReactNode }) {
  if (!FEATURES.forums) notFound()
  return children
}
