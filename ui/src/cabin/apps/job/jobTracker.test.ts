import { describe, expect, it } from 'vitest'
import type { JobInfo, Telemetry } from '../../../shared/host'
import { stepJobRun } from './jobTracker'

const baseJob: JobInfo = {
  active: true,
  cargoLoaded: true,
  special: false,
  cargo: 'Beverages',
  cargoMass: 17800,
  sourceCity: 'Frankfurt am Main',
  sourceCompany: 'Tradeaux',
  destinationCity: 'Praha',
  destinationCompany: 'Posped',
  deliveryTime: 2000,
  plannedDistanceKm: 466,
  income: 6840,
  market: 'freight_market',
}

const tel = (overrides: Partial<Telemetry>): Telemetry => ({
  x: 0,
  y: 0,
  z: 0,
  heading: 0,
  pitch: 0,
  roll: 0,
  speed: 20,
  engineRpm: 1200,
  gear: 12,
  displayedGear: 12,
  cruiseControlSpeed: 0,
  fuel: 600,
  fuelRange: 1000,
  navigationDistance: 184000,
  navigationTime: 9420,
  navigationSpeedLimit: 22,
  gameTime: 1000,
  multiplayerTimeOffset: 0,
  localScale: 19,
  dashboardBacklight: 1,
  electricEnabled: true,
  engineEnabled: true,
  parkingBrake: false,
  lowBeam: false,
  highBeam: false,
  leftBlinker: false,
  rightBlinker: false,
  paused: false,
  odometer: 10000,
  cargoDamage: 0.01,
  ...overrides,
})

describe('Job trip tracker', () => {
  it('tracks mid-trip refuels and produces a delivery summary when the job finishes', () => {
    const s1 = stepJobRun(null, baseJob, tel({ gameTime: 1000, odometer: 10000, fuel: 500 }), false)
    expect(s1.active).not.toBeNull()
    expect(s1.completed).toBeNull()

    // Drive halfway, burn 100 L
    const s2 = stepJobRun(s1.active, baseJob, tel({ gameTime: 1200, odometer: 10230, fuel: 400 }), false)
    // Refuel +200 L
    const s3 = stepJobRun(s2.active, baseJob, tel({ gameTime: 1210, odometer: 10230, fuel: 600 }), false)
    // Finish job after burning another 55 L, 174 min early
    const s4 = stepJobRun(
      s3.active,
      { ...baseJob, active: false },
      tel({ gameTime: 1435, odometer: 10466, fuel: 545, cargoDamage: 0.01 }),
      false,
    )

    expect(s4.active).toBeNull()
    expect(s4.completed).not.toBeNull()
    expect(s4.completed?.drivenKm).toBe(466)
    expect(s4.completed?.durationMin).toBe(435)
    expect(s4.completed?.marginMin).toBe(565)
    expect(s4.completed?.fuelUsedLitres).toBe(155)
    expect(s4.completed?.cargoDamagePct).toBe(1)
  })
})
