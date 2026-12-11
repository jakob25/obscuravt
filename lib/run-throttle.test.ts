import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetRunThrottle, runAtMostEvery } from './run-throttle'

describe('runAtMostEvery', () => {
  beforeEach(() => resetRunThrottle())

  it('runs the first time, skips inside the window, runs again after it', async () => {
    let t = 1_000
    const now = () => t
    const task = vi.fn(async () => {})
    expect(await runAtMostEvery('k', 60_000, task, now)).toBe(true)
    t += 30_000
    expect(await runAtMostEvery('k', 60_000, task, now)).toBe(false)
    t += 30_000
    expect(await runAtMostEvery('k', 60_000, task, now)).toBe(true)
    expect(task).toHaveBeenCalledTimes(2)
  })

  it('tracks keys separately', async () => {
    const a = vi.fn(async () => {})
    const b = vi.fn(async () => {})
    await runAtMostEvery('a', 60_000, a, () => 0)
    await runAtMostEvery('b', 60_000, b, () => 0)
    expect(a).toHaveBeenCalledTimes(1)
    expect(b).toHaveBeenCalledTimes(1)
  })

  it('lets a failing task throw to the caller and still counts the attempt', async () => {
    const bad = vi.fn(async () => { throw new Error('boom') })
    await expect(runAtMostEvery('x', 60_000, bad, () => 0)).rejects.toThrow('boom')
    expect(await runAtMostEvery('x', 60_000, bad, () => 1)).toBe(false)
  })
})
