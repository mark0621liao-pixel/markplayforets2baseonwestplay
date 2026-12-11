import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { JobInfo, Telemetry } from '../../../shared/host'
import { useLive } from '../../state/store'
import { clampPercent } from '../vehicle/units'

export interface ActiveJobRun {
  key: string
  startedAtGameTime: number
  startOdometerKm: number
  startFuelLitres: number
  fuelAddedLitres: number
  lastFuelLitres: number
  lastOdometerKm: number
  lastGameTime: number
  lastCargoDamage: number
  sourceCity: string
  sourceCompany: string
  destinationCity: string
  destinationCompany: string
  cargo: string
  cargoMass: number
  income: number
  deliveryTime: number
  plannedDistanceKm: number
  isAts: boolean
}

export interface CompletedDelivery {
  sourceCity: string
  sourceCompany: string
  destinationCity: string
  destinationCompany: string
  cargo: string
  cargoMass: number
  income: number
  isAts: boolean
  drivenKm: number
  durationMin: number
  deadlineTotalMin: number
  /** Positive = early by X min, negative = late by X min. */
  marginMin: number
  fuelUsedLitres: number
  cargoDamagePct: number
  completedAt: number
}

interface JobTrackerStore {
  active: ActiveJobRun | null
  lastDelivery: CompletedDelivery | null
  dismissLastDelivery(): void
}

export const useJobTracker = create<JobTrackerStore>()(
  persist(
    (set) => ({
      active: null,
      lastDelivery: null,
      dismissLastDelivery: () => set({ lastDelivery: null }),
    }),
    {
      name: 'markplay.jobTracker',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ active: state.active, lastDelivery: state.lastDelivery }),
    },
  ),
)

export function jobKeyOf(job: JobInfo): string {
  return `${job.sourceCity}|${job.destinationCity}|${job.cargo}|${job.deliveryTime}|${job.income}`
}

/** Pure state transition for live telemetry + job updates (exported for unit tests). */
export function stepJobRun(
  prev: ActiveJobRun | null,
  job: JobInfo | null,
  telemetry: Telemetry | null,
  isAts: boolean,
): { active: ActiveJobRun | null; completed: CompletedDelivery | null } {
  if (!telemetry) return { active: prev, completed: null }

  if (job && job.active) {
    const key = jobKeyOf(job)
    const odo = telemetry.odometer ?? 0
    const fuel = Math.max(0, telemetry.fuel ?? 0)
    const gameTime = telemetry.gameTime
    const dmg = telemetry.cargoDamage ?? 0

    if (!prev || prev.key !== key) {
      return {
        active: {
          key,
          startedAtGameTime: gameTime,
          startOdometerKm: odo,
          startFuelLitres: fuel,
          fuelAddedLitres: 0,
          lastFuelLitres: fuel,
          lastOdometerKm: odo,
          lastGameTime: gameTime,
          lastCargoDamage: dmg,
          sourceCity: job.sourceCity,
          sourceCompany: job.sourceCompany,
          destinationCity: job.destinationCity,
          destinationCompany: job.destinationCompany,
          cargo: job.cargo,
          cargoMass: job.cargoMass,
          income: job.income,
          deliveryTime: job.deliveryTime,
          plannedDistanceKm: job.plannedDistanceKm,
          isAts,
        },
        completed: null,
      }
    }

    // Track mid-trip refueling cleanly (+5L threshold avoids sensor jitter).
    const added = fuel > prev.lastFuelLitres + 5 ? fuel - prev.lastFuelLitres : 0
    return {
      active: {
        ...prev,
        fuelAddedLitres: prev.fuelAddedLitres + added,
        lastFuelLitres: fuel,
        lastOdometerKm: odo > 0 ? odo : prev.lastOdometerKm,
        lastGameTime: gameTime > 0 ? gameTime : prev.lastGameTime,
        lastCargoDamage: dmg,
        income: job.income || prev.income,
        isAts,
      },
      completed: null,
    }
  }

  // Job transitioned from active -> inactive: summarize the completed run.
  if (prev) {
    const endOdo = telemetry.odometer ?? prev.lastOdometerKm
    const endFuel = Math.max(0, telemetry.fuel ?? prev.lastFuelLitres)
    const endGameTime = telemetry.gameTime > 0 ? telemetry.gameTime : prev.lastGameTime
    const deltaOdo = endOdo > prev.startOdometerKm ? endOdo - prev.startOdometerKm : 0
    const drivenKm = Math.round(deltaOdo > 1 ? deltaOdo : prev.plannedDistanceKm)
    const durationMin = Math.max(1, Math.round(Math.max(0, endGameTime - prev.startedAtGameTime)))
    const deadlineTotalMin =
      prev.deliveryTime > prev.startedAtGameTime
        ? Math.max(1, Math.round(prev.deliveryTime - prev.startedAtGameTime))
        : durationMin
    const marginMin = prev.deliveryTime > 0 ? Math.round(prev.deliveryTime - endGameTime) : 0
    const fuelUsedLitres = Math.max(0, Math.round(prev.startFuelLitres + prev.fuelAddedLitres - endFuel))

    return {
      active: null,
      completed: {
        sourceCity: prev.sourceCity,
        sourceCompany: prev.sourceCompany,
        destinationCity: prev.destinationCity,
        destinationCompany: prev.destinationCompany,
        cargo: prev.cargo,
        cargoMass: prev.cargoMass,
        income: prev.income,
        isAts: prev.isAts,
        drivenKm,
        durationMin,
        deadlineTotalMin,
        marginMin,
        fuelUsedLitres,
        cargoDamagePct: clampPercent(prev.lastCargoDamage),
        completedAt: Date.now(),
      },
    }
  }

  return { active: null, completed: null }
}

/** Subscribes to `useLive` once at cabin startup so deliveries are recorded even when JobApp is closed. */
export function startJobTracker(): () => void {
  const sync = () => {
    const { job, telemetry, truckersmpGame } = useLive.getState()
    const current = useJobTracker.getState().active
    const { active, completed } = stepJobRun(current, job, telemetry, truckersmpGame === 'ats')
    if (completed) {
      useJobTracker.setState({ active: null, lastDelivery: completed })
    } else if (active !== current) {
      useJobTracker.setState({ active })
    }
  }
  sync()
  return useLive.subscribe(sync)
}
