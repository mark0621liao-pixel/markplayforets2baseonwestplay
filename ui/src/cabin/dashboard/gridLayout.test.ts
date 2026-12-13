import { describe, expect, it } from 'vitest'
import {
  availablePositions,
  cloneDefaultLayout,
  cycleWidgetSize,
  DASHBOARD_CARD_IDS,
  DEFAULT_DASHBOARD_LAYOUT,
  GRID_COLS,
  GRID_ROWS,
  isWithinGrid,
  MAP_PRESETS,
  moveCardOrder,
  pinCardAt,
  rectsOverlap,
  reorderCardTo,
  resolveDashboardGrid,
  sanitizeDashboardLayout,
} from './gridLayout'

describe('6×4 dashboard grid layout engine', () => {
  it('places the default layout with zero overlap and every card inside 6×4 bounds', () => {
    const resolved = resolveDashboardGrid(DEFAULT_DASHBOARD_LAYOUT, DASHBOARD_CARD_IDS)
    expect(resolved.map).toEqual({ col: 1, row: 1, colSpan: 4, rowSpan: 4 })
    expect(resolved.cards).toHaveLength(5)
    expect(resolved.cards.map((c) => c.id)).toEqual(['nowPlaying', 'destination', 'vehicle', 'weather', 'messages'])
    // Row 4 holds Weather (S) and Messages (S) side by side at columns 5 and 6.
    const weather = resolved.cards.find((c) => c.id === 'weather')!
    const messages = resolved.cards.find((c) => c.id === 'messages')!
    expect(weather.rect).toEqual({ col: 5, row: 4, colSpan: 1, rowSpan: 1 })
    expect(messages.rect).toEqual({ col: 6, row: 4, colSpan: 1, rowSpan: 1 })

    const allRects = [resolved.map, ...resolved.cards.map((c) => c.rect)]
    for (const rect of allRects) {
      expect(isWithinGrid(rect)).toBe(true)
    }
    for (let i = 0; i < allRects.length; i++) {
      for (let j = i + 1; j < allRects.length; j++) {
        expect(rectsOverlap(allRects[i], allRects[j])).toBe(false)
      }
    }
  })

  it('never overflows or overlaps across every map preset and position combination', () => {
    for (const preset of MAP_PRESETS) {
      for (const pos of availablePositions(preset)) {
        const layout = {
          ...cloneDefaultLayout(),
          mapSize: preset,
          mapPosition: pos,
          sizes: {
            nowPlaying: 'XL' as const,
            destination: 'L' as const,
            vehicle: 'M' as const,
            weather: 'S' as const,
            messages: 'M' as const,
          },
        }
        const resolved = resolveDashboardGrid(layout, DASHBOARD_CARD_IDS)
        expect(isWithinGrid(resolved.map)).toBe(true)
        if (preset === '6x4') {
          expect(resolved.cards).toHaveLength(0)
          continue
        }
        const all = [resolved.map, ...resolved.cards.map((c) => c.rect)]
        for (const rect of all) {
          expect(isWithinGrid(rect)).toBe(true)
          expect(rect.col + rect.colSpan - 1).toBeLessThanOrEqual(GRID_COLS)
          expect(rect.row + rect.rowSpan - 1).toBeLessThanOrEqual(GRID_ROWS)
        }
        for (let i = 0; i < all.length; i++) {
          for (let j = i + 1; j < all.length; j++) {
            expect(rectsOverlap(all[i], all[j])).toBe(false)
          }
        }
      }
    }
  })

  it('degrades XL/L cards cleanly in a 1-row 6×3 strip and allows 3×2 in 3×4 half-screen', () => {
    const wideTop = {
      ...cloneDefaultLayout(),
      mapSize: '6x3' as const,
      mapPosition: 'top' as const,
      sizes: {
        nowPlaying: 'XL' as const,
        destination: 'L' as const,
        vehicle: 'M' as const,
        weather: 'S' as const,
        messages: 'S' as const,
      },
    }
    const strip = resolveDashboardGrid(wideTop, ['nowPlaying', 'destination', 'vehicle'])
    expect(strip.map).toEqual({ col: 1, row: 1, colSpan: 6, rowSpan: 3 })
    expect(strip.cards.every((c) => c.rect.row === 4 && c.rect.rowSpan === 1)).toBe(true)
    expect(strip.cards[0].effectiveSize).toBe('M')

    const half = {
      ...cloneDefaultLayout(),
      mapSize: '3x4' as const,
      mapPosition: 'right' as const,
      sizes: {
        nowPlaying: 'XL' as const,
        destination: 'L' as const,
        vehicle: 'S' as const,
        weather: 'S' as const,
        messages: 'S' as const,
      },
    }
    const resolvedHalf = resolveDashboardGrid(half, ['nowPlaying', 'destination', 'vehicle', 'weather'])
    expect(resolvedHalf.map).toEqual({ col: 4, row: 1, colSpan: 3, rowSpan: 4 })
    expect(resolvedHalf.cards[0].effectiveSize).toBe('XL')
    expect(resolvedHalf.cards[0].rect).toEqual({ col: 1, row: 1, colSpan: 3, rowSpan: 2 })
  })

  it('respects valid card pins and falls back safely when a pin collides with the map', () => {
    const layout = {
      ...cloneDefaultLayout(),
      pins: {
        weather: { col: 5, row: 1 },
        // Collides with 4×4 left map at col 1, row 1 -> must auto-relocate cleanly.
        messages: { col: 1, row: 1 },
      },
    }
    const resolved = resolveDashboardGrid(layout, ['weather', 'messages'])
    expect(resolved.cards.find((c) => c.id === 'weather')!.rect).toEqual({ col: 5, row: 1, colSpan: 1, rowSpan: 1 })
    const msg = resolved.cards.find((c) => c.id === 'messages')!
    expect(rectsOverlap(msg.rect, resolved.map)).toBe(false)
    expect(isWithinGrid(msg.rect)).toBe(true)
  })

  it('sanitizes partial or malformed stored layouts and supports reordering/size cycling', () => {
    const clean = sanitizeDashboardLayout({
      mapSize: '9x9',
      mapPosition: 'bottom',
      order: ['messages', 'unknown', 'messages'],
      sizes: { nowPlaying: 'L', weather: 'HUGE' },
      pins: { weather: { col: 99, row: 1 }, messages: { col: 6, row: 4 } },
      details: { vehicleFuelBar: false, weatherLocation: 'yes' },
    })
    expect(clean.mapSize).toBe('4x4')
    expect(clean.mapPosition).toBe('left')
    expect(clean.order).toEqual(['messages', 'nowPlaying', 'destination', 'vehicle', 'weather'])
    expect(clean.sizes.nowPlaying).toBe('L')
    expect(clean.sizes.weather).toBe('S')
    expect(clean.pins).toEqual({ messages: { col: 6, row: 4 } })
    expect(clean.details.vehicleFuelBar).toBe(false)
    expect(clean.details.weatherLocation).toBe(true)

    expect(moveCardOrder(clean.order, 'messages', -1)).toEqual(clean.order)
    expect(moveCardOrder(clean.order, 'messages', 1)[1]).toBe('messages')
    expect(cycleWidgetSize('S')).toBe('M')
    expect(cycleWidgetSize('XL')).toBe('S')

    expect(reorderCardTo(clean.order, 'weather', 'messages')).toEqual([
      'weather',
      'messages',
      'nowPlaying',
      'destination',
      'vehicle',
    ])

    const pinned = pinCardAt(cloneDefaultLayout(), 'weather', 5, 1)
    expect(pinned.pins.weather).toEqual({ col: 5, row: 1 })
    const resolvedPinned = resolveDashboardGrid(pinned, ['weather', 'nowPlaying', 'messages'])
    expect(resolvedPinned.cards.find((c) => c.id === 'weather')!.rect).toEqual({ col: 5, row: 1, colSpan: 1, rowSpan: 1 })
    // Attempting to pin over the map (col 1, row 1) is ignored cleanly.
    const blocked = pinCardAt(cloneDefaultLayout(), 'weather', 1, 1)
    expect(blocked.pins.weather).toBeUndefined()
  })
})
