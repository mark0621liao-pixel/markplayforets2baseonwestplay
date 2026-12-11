import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { useLive } from '../../state/store'
import { type ActiveJobRun, type CompletedDelivery, stepJobRun } from './jobRun'

export type { ActiveJobRun, CompletedDelivery } from './jobRun'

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
