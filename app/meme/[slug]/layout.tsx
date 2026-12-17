import { notFound } from 'next/navigation'
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase'

interface Props {
  children: React.ReactNode
  params: Promise<{ slug: string }>
}

/**
 * The meme share page is a client component that loads the meme after render, so a missing
 * slug answered 200. Checking here on the server (same lookup as /api/memes?slug=,
 * read-only) gives a real 404 status. If the lookup itself fails (including when memes
 * aren't available), the page renders as before.
 */
export default async function MemeShareLayout({ children, params }: Props) {
  const { slug } = await params
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin
      .from('memes')
      .select('id')
      .eq('share_slug', slug)
      .maybeSingle()
    if (!error && !data) notFound()
  }
  return children
}
