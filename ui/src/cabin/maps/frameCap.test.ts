import { describe, expect, it } from 'vitest'
import { MAX_PACE, displayClock, displayFrameMs, framesApart, mapFrameDue } from './frameCap'

/** The display's frames over `seconds` at `hz` (each a little early or late by `waver` of a frame, in turn): those
 * the map is drawn on, as liveMap.ts asks. */
function drawn(hz: number, seconds = 2, waver = 0): number[] {
  const clock = displayClock()
  let last = -Infinity
  const at: number[] = []
  for (let tick = 0; tick < hz * seconds; tick++) {
    const now = ((tick + (tick % 2 ? waver : -waver)) * 1000) / hz
    const frameMs = clock.tick(now)
    if (!mapFrameDue(now, last, frameMs)) continue
    last = now
    at.push(now)
  }
  // The second second's: the display measured by then.
  return at.filter((time) => time >= 1000)
}

/** The display frames from each one drawn on to the next. */
function apart(hz: number, waver = 0): Set<number> {
  const at = drawn(hz, 2, waver)
  return new Set(at.slice(1).map((time, i) => Math.round(((time - at[i]) * hz) / 1000)))
}

describe('the map drawn evenly, strictly capped at 60 FPS', () => {
  it('draws on every frame of displays at or under 60 Hz', () => {
    for (const hz of [50, 60]) {
      expect(apart(hz), `${hz} Hz`).toEqual(new Set([1]))
      expect(apart(hz, 0.1), `${hz} Hz, wavering`).toEqual(new Set([1]))
    }
  })

  it('skips frames evenly on high-refresh displays and never exceeds 60 FPS', () => {
    for (const [hz, every] of [
      [75, 2],
      [120, 2],
      [144, 3],
      [165, 3],
      [180, 3],
      [240, 4],
      [360, 6],
    ] as const) {
      expect(apart(hz), `${hz} Hz`).toEqual(new Set([every]))
      expect(apart(hz, 0.1), `${hz} Hz, wavering`).toEqual(new Set([every]))
      expect(hz / every).toBeLessThanOrEqual(MAX_PACE)
    }
  })

  it('hits exact 60 FPS on integer multiples of 60 Hz (60, 120, 180, 240, 360 Hz)', () => {
    for (const hz of [60, 120, 180, 240, 360]) {
      expect(1000 / ((1000 / hz) * framesApart(1000 / hz))).toBeCloseTo(60, 4)
    }
  })

  it('measures the display by its frames, a frame the page was late for not counting', () => {
    expect(displayFrameMs([])).toBeCloseTo(1000 / 60)
    const at75 = 1000 / 75
    expect(displayFrameMs([at75, at75, 3 * at75, at75, at75])).toBeCloseTo(at75)
  })

  it('draws at once after a pause', () => {
    expect(mapFrameDue(5000, 100, 1000 / 144)).toBe(true)
  })

  it('locks down to 30 FPS across 60/120/144/240 Hz when maxPace is 30', () => {
    expect(framesApart(1000 / 60, 30)).toBe(2)
    expect(framesApart(1000 / 120, 30)).toBe(4)
    expect(framesApart(1000 / 144, 30)).toBe(5)
    expect(framesApart(1000 / 240, 30)).toBe(8)
    for (const hz of [60, 120, 144, 240]) {
      expect(hz / framesApart(1000 / hz, 30)).toBeLessThanOrEqual(30)
    }
    expect(mapFrameDue(1000 / 60, 0, 1000 / 60, 30)).toBe(false)
    expect(mapFrameDue((2 * 1000) / 60, 0, 1000 / 60, 30)).toBe(true)
  })
})
