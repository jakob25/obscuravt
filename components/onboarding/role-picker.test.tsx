// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRoot, type Root } from 'react-dom/client'
import { act } from 'react'
import { RolePicker } from './role-picker'

const refreshUser = vi.fn(async () => {})
vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: { username: 'mika', role: null }, refreshUser }),
}))

let host: HTMLDivElement
let root: Root

describe('RolePicker', () => {
  afterEach(async () => {
    await act(async () => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  })

  async function mount() {
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
    await act(async () => root.render(<RolePicker onComplete={() => {}} />))
  }

  it('shows Clipper instead of Creator', async () => {
    await mount()
    const labels = Array.from(host.querySelectorAll('button p.font-semibold')).map(p => p.textContent)
    expect(labels).toEqual(['VTuber', 'Clipper', 'Fan'])
    expect(host.textContent).not.toContain('Creator')
  })

  it('still saves the stored role as Creator when Clipper is picked', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({}) }))
    vi.stubGlobal('fetch', fetchMock)
    await mount()
    const buttons = Array.from(host.querySelectorAll('button'))
    await act(async () => { buttons.find(b => b.textContent?.includes('Clipper'))!.click() })
    await act(async () => { buttons.find(b => b.textContent === 'Continue')!.click() })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, { body: string }]
    expect(url).toBe('/api/users/mika')
    expect(JSON.parse(init.body)).toEqual({ role: 'Creator' })
  })
})
