import { pageMetadata } from '@/lib/og/page-meta'
import { PAGE_META } from '@/lib/site-copy'

export const metadata = pageMetadata({ ...PAGE_META.discoveryGames, path: '/discovery-games' })

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
