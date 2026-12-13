import type { Appearance } from '../state/appearance'

/** Image ids registered in MapLibre for the light and dark hollow teardrop peer icons. */
export const PLAYER_ICON_LIGHT = 'westplay-player-light'
export const PLAYER_ICON_DARK = 'westplay-player-dark'

const SIZE = 64
const CENTER_X = 32
const CENTER_Y = 39
const OUTER_R = 17
const INNER_R = 6.5
const TIP_Y = 4

export function playerIconId(appearance: Appearance): string {
  return appearance === 'dark' ? PLAYER_ICON_DARK : PLAYER_ICON_LIGHT
}

export function isPlayerIconId(id: string): boolean {
  return id === PLAYER_ICON_LIGHT || id === PLAYER_ICON_DARK
}

function traceTeardrop(ctx: CanvasRenderingContext2D) {
  ctx.beginPath()
  // Start at sharp heading tip pointing north (-y) and trace teardrop clockwise.
  ctx.moveTo(CENTER_X, TIP_Y)
  ctx.bezierCurveTo(CENTER_X + 11, 18, CENTER_X + OUTER_R, 28, CENTER_X + OUTER_R, CENTER_Y)
  ctx.arc(CENTER_X, CENTER_Y, OUTER_R, 0, Math.PI, false)
  ctx.bezierCurveTo(CENTER_X - OUTER_R, 28, CENTER_X - 11, 18, CENTER_X, TIP_Y)
  ctx.closePath()
}

function traceCutout(ctx: CanvasRenderingContext2D, anticlockwise: boolean) {
  ctx.arc(CENTER_X, CENTER_Y, INNER_R, 0, Math.PI * 2, anticlockwise)
}

/**
 * Draws a crisp, high-contrast hollow teardrop marker whose sharp tip faces north (`0°` heading):
 * - Light mode (white/light roads): deep charcoal fill with crisp white outer halo so it pops immediately.
 * - Dark mode (dark roads): pure white fill with dark outer halo so it stands out cleanly at night.
 */
export function drawPlayerIcon(appearance: Appearance): { width: number; height: number; data: Uint8Array } {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  const dark = appearance === 'dark'

  // Outer contrast halo drawn first so the marker never blends into road fills of any colour.
  ctx.save()
  ctx.shadowColor = dark ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.35)'
  ctx.shadowBlur = 5
  ctx.shadowOffsetY = 2
  ctx.lineWidth = 5
  ctx.lineJoin = 'round'
  ctx.strokeStyle = dark ? 'rgba(14, 16, 22, 0.94)' : 'rgba(255, 255, 255, 0.96)'
  traceTeardrop(ctx)
  ctx.stroke()
  ctx.restore()

  // Punch a real circular hole through the center using evenodd winding.
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(CENTER_X, TIP_Y)
  ctx.bezierCurveTo(CENTER_X + 11, 18, CENTER_X + OUTER_R, 28, CENTER_X + OUTER_R, CENTER_Y)
  ctx.arc(CENTER_X, CENTER_Y, OUTER_R, 0, Math.PI, false)
  ctx.bezierCurveTo(CENTER_X - OUTER_R, 28, CENTER_X - 11, 18, CENTER_X, TIP_Y)
  ctx.closePath()
  ctx.moveTo(CENTER_X + INNER_R, CENTER_Y)
  traceCutout(ctx, true)
  ctx.closePath()
  ctx.fillStyle = dark ? '#ffffff' : '#181c24'
  ctx.fill('evenodd')
  ctx.restore()

  // Crisp inner ring edge.
  ctx.lineWidth = 2
  ctx.lineJoin = 'round'
  ctx.strokeStyle = dark ? 'rgba(14, 16, 22, 0.72)' : 'rgba(255, 255, 255, 0.85)'
  ctx.beginPath()
  traceCutout(ctx, false)
  ctx.stroke()

  const image = ctx.getImageData(0, 0, SIZE, SIZE)
  return { width: SIZE, height: SIZE, data: new Uint8Array(image.data.buffer) }
}
