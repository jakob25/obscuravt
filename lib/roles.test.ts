import { describe, expect, it } from 'vitest'
import { ROLES, ROLE_PICKER_DISPLAY, canUseCreatorTools } from './roles'

describe('canUseCreatorTools', () => {
  it('keeps the VTuber and Creator roles allowed, including legacy values', () => {
    expect(canUseCreatorTools('VTuber', 0)).toBe(true)
    expect(canUseCreatorTools('Creator', 0)).toBe(true)
    expect(canUseCreatorTools('Streamer', 0)).toBe(true)
    expect(canUseCreatorTools('Clipper', 0)).toBe(true)
  })

  it('keeps Fans and role-less users out unless they own a file', () => {
    expect(canUseCreatorTools('Fan', 0)).toBe(false)
    expect(canUseCreatorTools(null, 0)).toBe(false)
    expect(canUseCreatorTools(undefined, 0)).toBe(false)
    expect(canUseCreatorTools('mystery', 0)).toBe(false)
  })

  it('lets anyone who owns a claimed file in, whatever their role', () => {
    expect(canUseCreatorTools('Fan', 1)).toBe(true)
    expect(canUseCreatorTools(null, 2)).toBe(true)
    expect(canUseCreatorTools('user', 1)).toBe(true)
  })
})

describe('role picker display', () => {
  it('shows Clipper for the stored Creator role without changing the stored values', () => {
    expect(ROLES).toEqual(['VTuber', 'Creator', 'Fan'])
    expect(ROLE_PICKER_DISPLAY.Creator.name).toBe('Clipper')
    expect(ROLE_PICKER_DISPLAY.Creator.hint).toContain('clip and curate')
    expect(ROLE_PICKER_DISPLAY.VTuber.name).toBe('VTuber')
    expect(ROLE_PICKER_DISPLAY.Fan.name).toBe('Fan')
  })
})
