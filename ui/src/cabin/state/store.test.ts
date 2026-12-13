import { afterEach, describe, expect, it, vi } from 'vitest'

/** A browser's storage holding what an earlier WestPlay saved (and the page around it, outside WestPlay). */
function savedStorage(state: unknown, version = 1) {
  vi.stubGlobal('window', {})
  vi.stubGlobal('location', { search: '' })
  const items = new Map([['westplay.cabin', JSON.stringify({ state, version })]])
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('the saved Settings choices', () => {
  it('come back as they were', async () => {
    vi.stubGlobal(
      'localStorage',
      savedStorage({
        dashboardWidgets: { nowPlaying: false, destination: true, vehicle: false, weather: false, messages: false },
        dashboardLayout: { mapSize: '3x4', mapPosition: 'right' },
        mailBanner: false,
        albumArt: false,
        mapSpeedZoom: false,
        mapPlayerNames: false,
        mapSmartZoom: false,
        targetFps: 30,
        hours24: false,
      }),
    )
    const { useCabin } = await import('./store')
    expect(useCabin.getState().hours24).toBe(false)
    expect(useCabin.getState().dashboardWidgets).toEqual({
      nowPlaying: false,
      destination: true,
      vehicle: false,
      weather: false,
      messages: false,
    })
    expect(useCabin.getState().dashboardLayout.mapSize).toBe('3x4')
    expect(useCabin.getState().dashboardLayout.mapPosition).toBe('right')
    expect(useCabin.getState().mailBanner).toBe(false)
    expect(useCabin.getState().albumArt).toBe(false)
    expect(useCabin.getState().mapSpeedZoom).toBe(false)
    expect(useCabin.getState().mapPlayerNames).toBe(false)
    expect(useCabin.getState().mapSmartZoom).toBe(false)
    expect(useCabin.getState().targetFps).toBe(30)
  })

  it('keep a widget shown unless it was turned off, and ignore what isn’t a choice', async () => {
    vi.stubGlobal(
      'localStorage',
      savedStorage({ dashboardWidgets: { weather: false, nowPlaying: 'no' }, albumArt: 'off' }),
    )
    const { useCabin } = await import('./store')
    expect(useCabin.getState().dashboardWidgets).toEqual({
      nowPlaying: true,
      destination: true,
      vehicle: true,
      weather: false,
      messages: true,
    })
    expect(useCabin.getState().albumArt).toBe(true)
  })

  it('keep Reduce Transparency as it was, off when it wasn’t saved or isn’t a choice', async () => {
    vi.stubGlobal('localStorage', savedStorage({ reduceTransparency: true }))
    const { useCabin } = await import('./store')
    expect(useCabin.getState().reduceTransparency).toBe(true)
    vi.resetModules()
    vi.stubGlobal('localStorage', savedStorage({ reduceTransparency: 'yes' }))
    const again = await import('./store')
    expect(again.useCabin.getState().reduceTransparency).toBe(false)
  })

  it('are all on when nothing was saved (an earlier WestPlay)', async () => {
    vi.stubGlobal('localStorage', savedStorage({ appearanceMode: 'dark' }))
    const { useCabin } = await import('./store')
    expect(useCabin.getState().dashboardWidgets).toEqual({
      nowPlaying: true,
      destination: true,
      vehicle: true,
      weather: true,
      messages: true,
    })
    expect(useCabin.getState().mapSpeedZoom).toBe(true)
    expect(useCabin.getState().mapPlayerNames).toBe(true)
    expect(useCabin.getState().mapSmartZoom).toBe(true)
    expect(useCabin.getState().targetFps).toBe(60)
    expect(useCabin.getState().albumArt).toBe(true)
    expect(useCabin.getState().hours24).toBe(true)
    expect(useCabin.getState().appearanceMode).toBe('dark')
  })
})

describe('the saved Text Size', () => {
  it('stays the size it was when smaller steps are added below it', async () => {
    // 1.7, the sixth step of seven before 0.8 and 0.9 were added.
    vi.stubGlobal('localStorage', savedStorage({ textSize: 5 }, 2))
    const { useCabin } = await import('./store')
    const { textScale } = await import('./textSize')
    expect(textScale(useCabin.getState().textSize)).toBe(1.7)
  })

  it('starts on the default when it was kept from before the steps moved larger', async () => {
    vi.stubGlobal('localStorage', savedStorage({ textSize: 5 }, 1))
    const { useCabin } = await import('./store')
    const { DEFAULT_TEXT_SIZE } = await import('./textSize')
    expect(useCabin.getState().textSize).toBe(DEFAULT_TEXT_SIZE)
  })
})
