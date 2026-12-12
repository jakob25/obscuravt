import { notFound } from 'next/navigation'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase'

interface Props {
  children: React.ReactNode
  params: Promise<{ clusterId: string }>
}

/**
 * A forum belongs to a constellation (a canonical_tags 'cluster' row, the same set the
 * /cluster/[clusterId] page uses). Unknown ids get a real 404 instead of an empty "Forum".
 * If the lookup itself fails, the forum renders as before.
 */
export default async function ClusterForumLayout({ children, params }: Props) {
  const { clusterId } = await params
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseClient()
      .from('canonical_tags')
      .select('id')
      .eq('id', clusterId)
      .eq('category', 'cluster')
      .maybeSingle()
    if (!error && !data) notFound()
  }
  return children
}
