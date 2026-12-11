import { pageMetadata } from '@/lib/og/page-meta'
import { PAGE_META } from '@/lib/site-copy'

export const metadata = pageMetadata({ ...PAGE_META.weekly, path: '/weekly' })

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
