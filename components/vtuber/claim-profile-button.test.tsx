// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRoot, type Root } from 'react-dom/client'
import { act } from 'react'
import { ClaimProfileButton } from './claim-profile-button'
import { DOSSIER, SITE_CONTACT } from '@/lib/site-copy'

const auth = { user: null as { username: string; role: string } | null }

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => auth,
}))

let host: HTMLDivElement
let root: Root

async function mount(props: { claimedBy: string | null; approved?: boolean; variant?: 'actions' | 'top' }) {
  await act(async () => {
    root.render(
      <ClaimProfileButton
        vtuberId="vt_pipuru"
        vtuberName="Pipuru"
        claimedBy={props.claimedBy}
        approved={props.approved}
        variant={props.variant}
      />,
    )
  })
}

describe('ClaimProfileButton', () => {
  afterEach(async () => {
    if (root) await act(async () => root.unmount())
    host?.remove()
    auth.user = null
  })

  async function setup() {
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
  }

  it('links an unclaimed approved file to the /claim page, even when signed out', async () => {
    await setup()
    auth.user = null
    await mount({ claimedBy: null, approved: true })
    expect(host.textContent).toBe(DOSSIER.claimCta)
    expect(host.querySelector('button')).toBeNull()
    const link = host.querySelector('a')
    expect(link?.getAttribute('href')).toBe('/claim?file=vt_pipuru')
    expect(host.textContent).not.toContain(SITE_CONTACT.atHandle)
  })

  it('keeps the owner, claimed-by, and pending states', async () => {
    await setup()
    auth.user = { username: 'Pipuru', role: 'VTuber' }
    await mount({ claimedBy: 'Pipuru', approved: true })
    expect(host.textContent).toContain('Edit')

    await act(async () => root.unmount())
    host.remove()
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
    auth.user = { username: 'Nim', role: 'fan' }
    await mount({ claimedBy: 'Pipuru', approved: true })
    expect(host.textContent).toContain('Claimed by @Pipuru')

    await act(async () => root.unmount())
    host.remove()
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
    auth.user = { username: 'Nim', role: 'VTuber' }
    await mount({ claimedBy: null, approved: false })
    expect(host.textContent).toContain('Pending admin approval')
    expect(host.textContent).not.toContain(DOSSIER.requestLink)
  })

  it('offers the top-of-file claim link on unclaimed approved files only', async () => {
    await setup()
    await mount({ claimedBy: null, approved: true, variant: 'top' })
    expect(host.textContent).toBe('THIS IS MY FILE: CLAIM IT')
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/claim?file=vt_pipuru')

    await act(async () => root.unmount())
    host.remove()
    await setup()
    await mount({ claimedBy: 'Someone', approved: true, variant: 'top' })
    expect(host.textContent).toBe('')
    await act(async () => root.unmount())
    host.remove()
    await setup()
    await mount({ claimedBy: null, approved: false, variant: 'top' })
    expect(host.textContent).toBe('')
  })

  it('points the owner to the Creator Dashboard next to Edit', async () => {
    await setup()
    auth.user = { username: 'Pipuru', role: 'Fan' }
    await mount({ claimedBy: 'Pipuru', approved: true })
    expect(host.textContent).toContain('Edit')
    const link = Array.from(host.querySelectorAll('a')).find(a => a.textContent === 'YOUR FILE: Open Creator Dashboard →')
    expect(link?.getAttribute('href')).toBe('/creator')
  })
})
