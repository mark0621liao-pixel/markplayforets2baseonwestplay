import { bearingDelta, bearingOf } from './camera'
import type { Guidance } from './guidance'

/**
 * Pure smart auto-zoom controller for close-up lane inspection without DOM/`window` dependencies.
 * Computes temporary close-up zoom targets with distance/time hysteresis for:
 * 1. Same-direction peers (`±35°` heading) rapidly approaching or overtaking within `~150-200 m`.
 * 2. Approaching complex multi-ramp highway interchanges (via active GPS guidance or map interchange hotspots).
 */

export interface PeerSample {
  x: number
  z: number
  heading: number
}

export type InterchangeHotspot = readonly [x: number, z: number, radius: number]

export interface SmartZoomInput {
  enabled: boolean
  nowMs: number
  self: {
    x: number
    z: number
    heading: number
    speedMps: number
  }
  peers: readonly PeerSample[]
  guidance: Guidance | null
  interchanges: readonly InterchangeHotspot[]
}

export type SmartZoomReason = 'none' | 'peer' | 'interchange'

export interface SmartZoomState {
  reason: SmartZoomReason
  enteredAtMs: number
}

export const INITIAL_SMART_ZOOM_STATE: SmartZoomState = { reason: 'none', enteredAtMs: 0 }

/** Maximum heading difference (degrees) to treat a peer as traveling in the same direction. */
const SAME_DIRECTION_DEG = 35
/** Distance hysteresis thresholds (metres) for same-direction peer approach. */
const PEER_ENTER_M = 190
const PEER_EXIT_M = 250
/** Minimum truck speed (m/s, ~18 km/h) before smart auto-zoom engages. */
const MIN_SPEED_MPS = 5
/** Distance hysteresis thresholds (metres) for guided highway exits / roundabouts / chained turns. */
const GUIDANCE_ENTER_M = 400
const GUIDANCE_EXIT_M = 520
/** Distance hysteresis thresholds (metres) for standard turns (works reliably on mod maps too). */
const TURN_ENTER_M = 280
const TURN_EXIT_M = 360
/** Extra margin around precomputed map interchange hotspots (metres). */
const HOTSPOT_ENTER_PAD_M = 120
const HOTSPOT_EXIT_PAD_M = 210
/** Minimum dwell time (ms) after entering a zoom state before stepping back out. */
const MIN_HOLD_MS = 2500
/** Target close-up zooms in MapLibre units (floor zoom when moving fast). */
export const PEER_CLOSEUP_ZOOM = 18.5
export const INTERCHANGE_CLOSEUP_ZOOM = 18.1
/** Minimum relative zoom increase so the map scale visibly enlarges even at low/medium speeds. */
export const PEER_MIN_BOOST = 1.65
export const INTERCHANGE_MIN_BOOST = 1.35

function sameDirectionPeerNear(
  self: SmartZoomInput['self'],
  peers: readonly PeerSample[],
  maxDist: number,
): boolean {
  if (self.speedMps < MIN_SPEED_MPS || peers.length === 0) return false
  const myBearing = bearingOf(self.heading)
  const maxDistSq = maxDist * maxDist
  for (const peer of peers) {
    const dx = peer.x - self.x
    const dz = peer.z - self.z
    const distSq = dx * dx + dz * dz
    if (distSq > maxDistSq || distSq < 0.25) continue
    const peerBearing = bearingOf(peer.heading)
    if (Math.abs(bearingDelta(myBearing, peerBearing)) <= SAME_DIRECTION_DEG) {
      return true
    }
  }
  return false
}

function isComplexInterchangeTurn(guidance: Guidance): boolean {
  const { step, then } = guidance
  if (step.kind !== 'turn') return false
  const k = step.maneuver.turn
  if (k === 'exit-left' || k === 'exit-right' || k === 'keep-left' || k === 'keep-right' || k === 'roundabout') {
    return true
  }
  return then !== null
}

function guidedTurnNear(guidance: Guidance | null, complexMaxDist: number, standardMaxDist: number): boolean {
  if (!guidance || guidance.step.kind !== 'turn') return false
  if (isComplexInterchangeTurn(guidance)) {
    return guidance.distance <= complexMaxDist
  }
  return guidance.distance <= standardMaxDist
}

function hotspotInterchangeNear(
  self: SmartZoomInput['self'],
  interchanges: readonly InterchangeHotspot[],
  padMetres: number,
): boolean {
  if (self.speedMps < MIN_SPEED_MPS || interchanges.length === 0) return false
  for (const [cx, cz, radius] of interchanges) {
    const reach = radius + padMetres
    const dx = self.x - cx
    const dz = self.z - cz
    if (dx * dx + dz * dz <= reach * reach) {
      return true
    }
  }
  return false
}

/**
 * Evaluates smart auto-zoom state and returns `{ state, targetZoom, boost }` where `targetZoom` is `null`
 * when normal speed/manual zoom should govern.
 */
export function stepSmartZoom(
  prev: SmartZoomState,
  input: SmartZoomInput,
): { state: SmartZoomState; targetZoom: number | null; boost: number } {
  if (!input.enabled) {
    return { state: INITIAL_SMART_ZOOM_STATE, targetZoom: null, boost: 0 }
  }

  const peerEnter = sameDirectionPeerNear(input.self, input.peers, PEER_ENTER_M)
  const peerKeep = prev.reason === 'peer' && sameDirectionPeerNear(input.self, input.peers, PEER_EXIT_M)

  const interchangeEnter =
    guidedTurnNear(input.guidance, GUIDANCE_ENTER_M, TURN_ENTER_M) ||
    hotspotInterchangeNear(input.self, input.interchanges, HOTSPOT_ENTER_PAD_M)
  const interchangeKeep =
    prev.reason === 'interchange' &&
    (guidedTurnNear(input.guidance, GUIDANCE_EXIT_M, TURN_EXIT_M) ||
      hotspotInterchangeNear(input.self, input.interchanges, HOTSPOT_EXIT_PAD_M))

  const heldLongEnough = input.nowMs - prev.enteredAtMs >= MIN_HOLD_MS

  if (peerEnter) {
    return {
      state: { reason: 'peer', enteredAtMs: prev.reason === 'peer' ? prev.enteredAtMs : input.nowMs },
      targetZoom: PEER_CLOSEUP_ZOOM,
      boost: PEER_MIN_BOOST,
    }
  }
  if (prev.reason === 'peer' && (peerKeep || !heldLongEnough)) {
    return { state: prev, targetZoom: PEER_CLOSEUP_ZOOM, boost: PEER_MIN_BOOST }
  }

  if (interchangeEnter) {
    return {
      state: {
        reason: 'interchange',
        enteredAtMs: prev.reason === 'interchange' ? prev.enteredAtMs : input.nowMs,
      },
      targetZoom: INTERCHANGE_CLOSEUP_ZOOM,
      boost: INTERCHANGE_MIN_BOOST,
    }
  }
  if (prev.reason === 'interchange' && (interchangeKeep || !heldLongEnough)) {
    return { state: prev, targetZoom: INTERCHANGE_CLOSEUP_ZOOM, boost: INTERCHANGE_MIN_BOOST }
  }

  return { state: INITIAL_SMART_ZOOM_STATE, targetZoom: null, boost: 0 }
}
