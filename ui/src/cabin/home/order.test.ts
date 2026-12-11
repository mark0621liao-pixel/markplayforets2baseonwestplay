import { describe, expect, it } from 'vitest'
import { RELEASED_APP_IDS } from '../state/apps'
import { moveApp, orderedApps } from './order'

describe('Home app icon ordering', () => {
  it('preserves saved order and appends any missing released apps', () => {
    const resolved = orderedApps(['twitch', 'spotify', 'twitch'])
    expect(resolved[0]).toBe('twitch')
    expect(resolved[1]).toBe('spotify')
    expect(resolved.length).toBe(RELEASED_APP_IDS.length)
    expect(new Set(resolved).size).toBe(RELEASED_APP_IDS.length)
  })

  it('moves an app smoothly into another slot', () => {
    const base = ['maps', 'job', 'vehicle', 'twitch'] as const
    expect(moveApp(base, 'twitch', 'maps')).toEqual(['twitch', 'maps', 'job', 'vehicle'])
    expect(moveApp(base, 'maps', 'vehicle')).toEqual(['job', 'vehicle', 'maps', 'twitch'])
  })
})
