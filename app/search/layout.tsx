import { WhatsHere } from '@/components/common/whats-here'
import { pageMetadata } from '@/lib/og/page-meta'
import { PAGE_META } from '@/lib/site-copy'

export const metadata = pageMetadata({ ...PAGE_META.search, path: '/search' })

export const revalidate = 300

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <noscript>
        <WhatsHere />
      </noscript>
    </>
  )
}
