/**
 * How often the map is drawn: evenly on display frames and strictly capped at [`MAX_PACE`] (60 FPS)
 * to save GPU power on high-refresh monitors (120 / 144 / 165 / 240 Hz) while staying in sync with
 * the host's 60 FPS capture ceiling (`crates/host/src/capture.rs` `MAX_FPS`).
 */

/** Maximum map render pace (frames per second) by default. */
export const MAX_PACE = 60

export type FrameCap = 30 | 60

/** Clamps any requested pace to a supported frame cap (`30` or `60` FPS). */
export function normalizePace(pace?: number): FrameCap {
  return pace !== undefined && pace > 0 && pace <= 30 ? 30 : 60
}

/** Backwards-compatible alias kept for existing callers/tests. */
export const LEAST_PACE = MAX_PACE

/** How many display frames' lengths the display's is measured over (the mean of their middle half: a frame the page
 * was late for doesn't move it, nor frames whose timing wavers either way). */
const MEASURED = 32

/** The display frames from one the map is drawn on to the next, at a display frame of `frameMs` and target `maxPace`:
 * every frame at <= 60 Hz when 60 FPS, every 2nd at 60 Hz when 30 FPS, etc. */
export function framesApart(frameMs: number, maxPace = MAX_PACE): number {
  const pace = normalizePace(maxPace)
  return Math.max(1, Math.ceil((1000 / frameMs - 0.5) / pace))
}

/** The display's frame length, ms, from the times between the last display frames (`gaps`, newest last); a 60th
 * of a second until there are any. */
export function displayFrameMs(gaps: readonly number[]): number {
  if (gaps.length === 0) return 1000 / 60
  const sorted = [...gaps].sort((a, b) => a - b)
  const middle = sorted.slice(Math.floor(sorted.length / 4), Math.max(Math.ceil((sorted.length * 3) / 4), 1))
  return middle.reduce((sum, gap) => sum + gap, 0) / middle.length
}

/** Whether the display frame at `now` is one the map is drawn on, the map last drawn at `last` (ms) with `maxPace`:
 * when [`framesApart`] frames have gone by since (half a frame early is in time: a frame's timing wavers). */
export function mapFrameDue(now: number, last: number, frameMs: number, maxPace = MAX_PACE): boolean {
  return now - last >= (framesApart(frameMs, maxPace) - 0.5) * frameMs
}

/** The display's frames as they come: their lengths, kept for [`displayFrameMs`]. */
export function displayClock(): { tick(now: number): number } {
  const gaps: number[] = []
  let previous: number | null = null
  return {
    /** The display frame at `now`: the display's frame length, measured with it. */
    tick(now: number) {
      if (previous !== null && now > previous) {
        gaps.push(now - previous)
        if (gaps.length > MEASURED) gaps.shift()
      }
      previous = now
      return displayFrameMs(gaps)
    },
  }
}
