import { pageMetadata } from '@/lib/og/page-meta'
import { PAGE_META } from '@/lib/site-copy'

export const metadata = pageMetadata({ ...PAGE_META.leaderboard, path: '/leaderboard' })

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
