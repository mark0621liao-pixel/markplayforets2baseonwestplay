import type { Appearance } from '../state/appearance'

/** Image ids registered in MapLibre for the light and dark hollow teardrop peer icons. */
export const PLAYER_ICON_LIGHT = 'westplay-player-light'
export const PLAYER_ICON_DARK = 'westplay-player-dark'

const SIZE = 64
const CENTER_X = 32
const CENTER_Y = 38
const OUTER_R = 14
const INNER_R = 6
const TIP_Y = 6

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
  ctx.bezierCurveTo(CENTER_X + 9, 19, CENTER_X + OUTER_R, 28, CENTER_X + OUTER_R, CENTER_Y)
  ctx.arc(CENTER_X, CENTER_Y, OUTER_R, 0, Math.PI, false)
  ctx.bezierCurveTo(CENTER_X - OUTER_R, 28, CENTER_X - 9, 19, CENTER_X, TIP_Y)
  ctx.closePath()
}

function traceCutout(ctx: CanvasRenderingContext2D, anticlockwise: boolean) {
  ctx.arc(CENTER_X, CENTER_Y, INNER_R, 0, Math.PI * 2, anticlockwise)
}

/**
 * Draws a crisp hollow teardrop marker whose sharp tip faces north (`0°` heading):
 * - Light mode: white teardrop with subtle dark stroke and soft shadow.
 * - Dark mode: black teardrop with light/white stroke so it stands out on dark roads.
 */
export function drawPlayerIcon(appearance: Appearance): { width: number; height: number; data: Uint8Array } {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  const dark = appearance === 'dark'

  ctx.save()
  ctx.shadowColor = dark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0.25)'
  ctx.shadowBlur = 4
  ctx.shadowOffsetY = 1.5

  // Punch a real circular hole through the center using evenodd winding.
  ctx.beginPath()
  ctx.moveTo(CENTER_X, TIP_Y)
  ctx.bezierCurveTo(CENTER_X + 9, 19, CENTER_X + OUTER_R, 28, CENTER_X + OUTER_R, CENTER_Y)
  ctx.arc(CENTER_X, CENTER_Y, OUTER_R, 0, Math.PI, false)
  ctx.bezierCurveTo(CENTER_X - OUTER_R, 28, CENTER_X - 9, 19, CENTER_X, TIP_Y)
  ctx.closePath()
  ctx.moveTo(CENTER_X + INNER_R, CENTER_Y)
  traceCutout(ctx, true)
  ctx.closePath()
  ctx.fillStyle = dark ? '#111214' : '#ffffff'
  ctx.fill('evenodd')
  ctx.restore()

  // Crisp inner & outer borders.
  ctx.lineWidth = 2
  ctx.lineJoin = 'round'
  ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.88)' : 'rgba(28, 28, 30, 0.72)'
  traceTeardrop(ctx)
  ctx.stroke()

  ctx.beginPath()
  traceCutout(ctx, false)
  ctx.stroke()

  const image = ctx.getImageData(0, 0, SIZE, SIZE)
  return { width: SIZE, height: SIZE, data: new Uint8Array(image.data.buffer) }
}
