import { notFound } from 'next/navigation'
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase'

interface Props {
  children: React.ReactNode
  params: Promise<{ slug: string }>
}

/**
 * The collective page is a client component that loads the group after render, so a missing
 * slug answered 200. Checking here on the server (same lookup as /api/corpo?slug=,
 * read-only) gives a real 404 status. If the lookup itself fails, the page renders as before.
 */
export default async function CorpoLayout({ children, params }: Props) {
  const { slug } = await params
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin
      .from('corpo_groups')
      .select('slug')
      .eq('slug', slug)
      .maybeSingle()
    if (!error && !data) notFound()
  }
  return children
}
