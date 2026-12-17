/**
 * Run a task at most once per window on this server instance. Calls inside the window
 * skip the task (returns false) instead of queueing it. No timers, no background work:
 * the task still runs inline, on the request that finds the window expired.
 */
const lastRun = new Map<string, number>()

export async function runAtMostEvery(key: string, windowMs: number, task: () => Promise<unknown>, now: () => number = Date.now): Promise<boolean> {
  const t = now()
  const prev = lastRun.get(key)
  if (prev !== undefined && t - prev < windowMs) return false
  // Mark before awaiting so concurrent requests on the same instance don't all run it.
  lastRun.set(key, t)
  await task()
  return true
}

/** Test-only: forget all recorded runs. */
export function resetRunThrottle(): void {
  lastRun.clear()
}
