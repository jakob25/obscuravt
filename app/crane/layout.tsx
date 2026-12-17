import { notFound } from 'next/navigation'
import { FEATURES } from '@/lib/features'

/** Vault Crane is hidden until it's live (lib/features.ts). */
export default function CraneLayout({ children }: { children: React.ReactNode }) {
  if (!FEATURES.craneGame) notFound()
  return children
}
