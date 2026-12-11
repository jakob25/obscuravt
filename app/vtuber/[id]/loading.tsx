/**
 * Shown while a dossier loads after an in-app click (e.g. a Find My Oshi match). The page is
 * rendered on the server and can take 1-2 s; without this the old page stayed put and the
 * click looked like it did nothing.
 */
export default function DossierLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4" role="status" aria-live="polite">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground motion-safe:animate-pulse">
        Pulling the file…
      </p>
    </div>
  )
}
