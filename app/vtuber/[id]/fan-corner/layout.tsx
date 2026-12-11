import { notFound } from 'next/navigation'
import { FEATURES } from '@/lib/features'

/** The Fan Corner page is hidden until it's live (lib/features.ts). */
export default function FanCornerLayout({ children }: { children: React.ReactNode }) {
  if (!FEATURES.fanCornerPage) notFound()
  return children
}
