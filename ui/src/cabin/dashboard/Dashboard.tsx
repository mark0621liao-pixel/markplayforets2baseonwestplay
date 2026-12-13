import { type CSSProperties, useEffect, useMemo } from 'react'
import { resizeLiveMap } from '../maps/liveMap'
import { useCabin } from '../state/store'
import { type DashboardCardId, type GridRect, resolveDashboardGrid } from './gridLayout'
import { useMapGrown } from './idle'
import { MapView } from './MapView'
import { useActiveDashboardCards } from './widgetState'
import { DestinationWidget, MessagesWidget, NowPlayingWidget, VehicleWidget, WeatherWidget } from './widgets'
import './dashboard.css'

/** Must match --motion-duration in shell.css: how long the auto-expand transition takes. */
const MOTION_MS = 650

function gridAreaStyle(rect: GridRect): CSSProperties {
  return {
    gridColumn: `${rect.col} / span ${rect.colSpan}`,
    gridRow: `${rect.row} / span ${rect.rowSpan}`,
  }
}

/**
 * Full-screen 6×4 free Dashboard grid: the Map itself is a resizable/movable widget (with turn-by-turn
 * guidance floating transparently in its own top-right corner), surrounded by phone-style S/M/L/XL cards.
 * Driving at 30 km/h+ with the screen idle for 30 s smoothly expands the map to cover the whole grid.
 */
export function Dashboard() {
  const layout = useCabin((state) => state.dashboardLayout)
  const growing = useCabin((state) => state.mapGrows)
  const activeCards = useActiveDashboardCards()

  const resolved = useMemo(() => resolveDashboardGrid(layout, activeCards), [layout, activeCards])
  const hasVisibleCards = resolved.cards.length > 0 && layout.mapSize !== '6x4'
  const grown = useMapGrown(growing && hasVisibleCards)

  // Resize MapLibre ONCE when map grid geometry changes or when auto-expand toggles — never per frame.
  const mapGeoKey = `${resolved.map.col}:${resolved.map.row}:${resolved.map.colSpan}:${resolved.map.rowSpan}:${grown ? 1 : 0}`
  useEffect(() => {
    const raf = requestAnimationFrame(() => resizeLiveMap())
    const settled = setTimeout(() => resizeLiveMap(), MOTION_MS + 40)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(settled)
    }
  }, [mapGeoKey])

  const classes = ['screen', 'dashboard', 'dashboard-grid']
  if (hasVisibleCards) classes.push('has-widgets')
  if (grown) classes.push('map-grown')

  return (
    <section className={classes.join(' ')} aria-label="Dashboard">
      <div
        className={`dashboard-map-cell${grown ? ' grown' : ''}`}
        style={grown ? undefined : gridAreaStyle(resolved.map)}
      >
        <MapView />
      </div>
      {resolved.cards.map((card) => (
        <div
          key={card.id}
          className={`dashboard-card-cell size-${card.effectiveSize.toLowerCase()}`}
          style={gridAreaStyle(card.rect)}
        >
          <CardContent id={card.id} size={card.effectiveSize} />
        </div>
      ))}
    </section>
  )
}

function CardContent({ id, size }: { id: DashboardCardId; size: 'S' | 'M' | 'L' | 'XL' }) {
  switch (id) {
    case 'nowPlaying':
      return <NowPlayingWidget size={size} />
    case 'destination':
      return <DestinationWidget size={size} />
    case 'vehicle':
      return <VehicleWidget size={size} />
    case 'weather':
      return <WeatherWidget size={size} />
    case 'messages':
      return <MessagesWidget size={size} />
  }
}
