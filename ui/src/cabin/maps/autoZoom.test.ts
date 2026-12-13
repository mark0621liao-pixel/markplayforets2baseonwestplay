import { describe, expect, it } from 'vitest'
import {
  INITIAL_SMART_ZOOM_STATE,
  INTERCHANGE_CLOSEUP_ZOOM,
  INTERCHANGE_MIN_BOOST,
  PEER_CLOSEUP_ZOOM,
  PEER_MIN_BOOST,
  stepSmartZoom,
} from './autoZoom'
import type { Guidance } from './guidance'

const SELF_MOVING = { x: 0, z: 0, heading: 0, speedMps: 22 } // ~80 km/h heading north (bearing 0°)

describe('smart auto-zoom', () => {
  it('zooms in when a same-direction peer approaches within 190m and ignores opposite traffic', () => {
    // Opposite direction (heading 0.5 -> 180°) should not trigger
    const opposite = stepSmartZoom(INITIAL_SMART_ZOOM_STATE, {
      enabled: true,
      nowMs: 1000,
      self: SELF_MOVING,
      peers: [{ x: 4, z: -120, heading: 0.5 }],
      guidance: null,
      interchanges: [],
    })
    expect(opposite.targetZoom).toBeNull()
    expect(opposite.state.reason).toBe('none')

    // Same direction within ±35° (heading 0.05 -> 342°, delta = -18°) triggers close-up
    const sameDir = stepSmartZoom(INITIAL_SMART_ZOOM_STATE, {
      enabled: true,
      nowMs: 1000,
      self: SELF_MOVING,
      peers: [{ x: 4, z: -170, heading: 0.05 }],
      guidance: null,
      interchanges: [],
    })
    expect(sameDir.state.reason).toBe('peer')
    expect(sameDir.targetZoom).toBe(PEER_CLOSEUP_ZOOM)
  })

  it('applies distance hysteresis and minimum hold duration to avoid oscillation', () => {
    const entered = stepSmartZoom(INITIAL_SMART_ZOOM_STATE, {
      enabled: true,
      nowMs: 1000,
      self: SELF_MOVING,
      peers: [{ x: 0, z: -180, heading: 0 }],
      guidance: null,
      interchanges: [],
    })
    expect(entered.state.reason).toBe('peer')

    // Peer drifts out to 220m (between 190m enter and 250m exit): stays zoomed
    const inHysteresis = stepSmartZoom(entered.state, {
      enabled: true,
      nowMs: 5000,
      self: SELF_MOVING,
      peers: [{ x: 0, z: -220, heading: 0 }],
      guidance: null,
      interchanges: [],
    })
    expect(inHysteresis.state.reason).toBe('peer')
    expect(inHysteresis.targetZoom).toBe(PEER_CLOSEUP_ZOOM)

    // Peer jumps to 400m before hold expires: still held
    const earlyClear = stepSmartZoom(entered.state, {
      enabled: true,
      nowMs: 2000,
      self: SELF_MOVING,
      peers: [{ x: 0, z: -400, heading: 0 }],
      guidance: null,
      interchanges: [],
    })
    expect(earlyClear.state.reason).toBe('peer')

    // After hold expires and beyond exit distance: cleanly returns to base zoom
    const exited = stepSmartZoom(entered.state, {
      enabled: true,
      nowMs: 5000,
      self: SELF_MOVING,
      peers: [{ x: 0, z: -400, heading: 0 }],
      guidance: null,
      interchanges: [],
    })
    expect(exited.state.reason).toBe('none')
    expect(exited.targetZoom).toBeNull()
  })

  it('zooms in before complex interchanges via route guidance or map hotspots', () => {
    const exitGuidance: Guidance = {
      step: { kind: 'turn', maneuver: { node: 0, turn: 'exit-right', angle: 45, exit: null } },
      then: null,
      distance: 380,
    }
    const guided = stepSmartZoom(INITIAL_SMART_ZOOM_STATE, {
      enabled: true,
      nowMs: 2000,
      self: SELF_MOVING,
      peers: [],
      guidance: exitGuidance,
      interchanges: [],
    })
    expect(guided.state.reason).toBe('interchange')
    expect(guided.targetZoom).toBe(INTERCHANGE_CLOSEUP_ZOOM)

    const hotspot = stepSmartZoom(INITIAL_SMART_ZOOM_STATE, {
      enabled: true,
      nowMs: 2000,
      self: SELF_MOVING,
      peers: [],
      guidance: null,
      interchanges: [[100, -250, 260]],
    })
    expect(hotspot.state.reason).toBe('interchange')
    expect(hotspot.targetZoom).toBe(INTERCHANGE_CLOSEUP_ZOOM)

    // Disabled setting resets immediately
    const off = stepSmartZoom(hotspot.state, {
      enabled: false,
      nowMs: 3000,
      self: SELF_MOVING,
      peers: [{ x: 0, z: -50, heading: 0 }],
      guidance: exitGuidance,
      interchanges: [[0, 0, 300]],
    })
    expect(off.state.reason).toBe('none')
    expect(off.targetZoom).toBeNull()
    expect(off.boost).toBe(0)
  })

  it('zooms in with a relative boost for standard guided turns (mod maps) as well as peers', () => {
    const standardTurn: Guidance = {
      step: { kind: 'turn', maneuver: { node: 0, turn: 'left', angle: -90, exit: null } },
      then: null,
      distance: 220,
    }
    const turned = stepSmartZoom(INITIAL_SMART_ZOOM_STATE, {
      enabled: true,
      nowMs: 1000,
      self: SELF_MOVING,
      peers: [],
      guidance: standardTurn,
      interchanges: [],
    })
    expect(turned.state.reason).toBe('interchange')
    expect(turned.targetZoom).toBe(INTERCHANGE_CLOSEUP_ZOOM)
    expect(turned.boost).toBe(INTERCHANGE_MIN_BOOST)

    const peer = stepSmartZoom(INITIAL_SMART_ZOOM_STATE, {
      enabled: true,
      nowMs: 1000,
      self: SELF_MOVING,
      peers: [{ x: 0, z: -120, heading: 0 }],
      guidance: null,
      interchanges: [],
    })
    expect(peer.boost).toBe(PEER_MIN_BOOST)
  })
})
