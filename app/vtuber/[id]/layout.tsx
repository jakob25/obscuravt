import { notFound } from 'next/navigation'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase'

interface Props {
  children: React.ReactNode
  params: Promise<{ id: string }>
}

/**
 * Existence check for the dossier and its sub-pages, with the same filter as the page
 * (approved files only). It lives in the layout, above the (dossier) loading.tsx boundary,
 * so a missing file answers with a real 404 status before streaming starts. If the lookup
 * itself fails, the page decides what to show, as before.
 */
export default async function DossierLayout({ children, params }: Props) {
  const { id } = await params
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseClient()
      .from('vtubers')
      .select('id')
      .eq('id', id)
      .eq('approved', true)
      .maybeSingle()
    if (!error && !data) notFound()
  }
  return children
}
