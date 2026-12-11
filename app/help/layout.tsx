import { pageMetadata } from '@/lib/og/page-meta'
import { PAGE_META } from '@/lib/site-copy'

export const metadata = pageMetadata({ ...PAGE_META.help, path: '/help' })

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
