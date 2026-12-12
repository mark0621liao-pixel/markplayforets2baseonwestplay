import { type AppId, isReleasedApp, RELEASED_APP_IDS } from '../state/apps'

/**
 * Resolves the Home grid app order from persisted user order:
 * keeps valid released apps in saved order (deduplicated) and appends any newly released apps.
 */
export function orderedApps(saved: readonly AppId[] | undefined): AppId[] {
  const seen = new Set<AppId>()
  const result: AppId[] = []
  if (Array.isArray(saved)) {
    for (const id of saved) {
      if (isReleasedApp(id) && !seen.has(id)) {
        seen.add(id)
        result.push(id)
      }
    }
  }
  for (const id of RELEASED_APP_IDS) {
    if (!seen.has(id)) {
      seen.add(id)
      result.push(id)
    }
  }
  return result
}

/** Apps that cannot be removed from the Home screen so the user can always reach Settings. */
export function canHideApp(app: AppId): boolean {
  return app !== 'settings'
}

/** Visible Home grid apps in user order, omitting any apps the user chose to hide. */
export function visibleApps(
  saved: readonly AppId[] | undefined,
  hidden: readonly AppId[] | undefined,
): AppId[] {
  const hiddenSet = new Set<AppId>((hidden ?? []).filter(canHideApp))
  return orderedApps(saved).filter((id) => !hiddenSet.has(id))
}

/** Moves `from` app to `to` app's slot, shifting intermediate icons like iOS Home Screen. */
export function moveApp(order: readonly AppId[], from: AppId, to: AppId): AppId[] {
  if (from === to) return [...order]
  const fromIdx = order.indexOf(from)
  const toIdx = order.indexOf(to)
  if (fromIdx < 0 || toIdx < 0) return [...order]
  const next = [...order]
  const [moved] = next.splice(fromIdx, 1)
  next.splice(toIdx, 0, moved)
  return next
}
