import { notFound } from 'next/navigation'
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase'

interface Props {
  children: React.ReactNode
  params: Promise<{ username: string }>
}

/**
 * The profile page is a client component that only calls notFound() after its fetch, so a
 * missing user answered 200. Checking here on the server (same lookup as
 * /api/users/[username], read-only) gives a real 404 status. If the lookup itself fails,
 * the page renders as before.
 */
export default async function UserProfileLayout({ children, params }: Props) {
  const { username } = await params
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('username')
      .eq('username', username)
      .maybeSingle()
    if (!error && !data) notFound()
  }
  return children
}
