import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { resizeLiveMap } from '../maps/liveMap'
import { useCabin } from '../state/store'
import { useText } from '../state/text'
import {
  availablePositions,
  DASHBOARD_CARD_IDS,
  type DashboardCardId,
  GRID_COLS,
  GRID_ROWS,
  type GridRect,
  MAP_PRESETS,
  type MapPosition,
  type MapPreset,
  resolveDashboardGrid,
  WIDGET_SIZES,
  type WidgetSize,
} from './gridLayout'
import { useMapGrown } from './idle'
import { MapView } from './MapView'
import { useActiveDashboardCards } from './widgetState'
import { DestinationWidget, MessagesWidget, NowPlayingWidget, VehicleWidget, WeatherWidget } from './widgets'
import './dashboard.css'

/** Must match --motion-duration in shell.css: how long the auto-expand transition takes. */
const MOTION_MS = 650
/** Hold duration on any card to enter smartphone-style jiggle edit mode (matches Home.tsx). */
const LONG_PRESS_MS = 420
/** Pointer movement (px) before a press in edit mode turns into a live drag. */
const DRAG_THRESHOLD_PX = 10

function gridAreaStyle(rect: GridRect): CSSProperties {
  return {
    gridColumn: `${rect.col} / span ${rect.colSpan}`,
    gridRow: `${rect.row} / span ${rect.rowSpan}`,
  }
}

interface DragState {
  card: DashboardCardId
  x: number
  y: number
  width: number
  height: number
  pointerId: number
}

/**
 * Full-screen 6×4 free Dashboard grid: the Map itself is a resizable/movable widget (with turn-by-turn
 * guidance floating transparently in its own top-right corner), surrounded by phone-style S/M/L/XL cards.
 * Long-press any card to enter live WYSIWYG jiggle edit mode (drag to reorder/reposition, resize S/M/L/XL
 * right on the card, hide/restore cards, and adjust map preset/side without leaving the Dashboard).
 */
export function Dashboard() {
  const text = useText()
  const isZh = text.locale.toLowerCase().startsWith('zh')
  const layout = useCabin((state) => state.dashboardLayout)
  const widgets = useCabin((state) => state.dashboardWidgets)
  const setWidget = useCabin((state) => state.setDashboardWidget)
  const setMapPreset = useCabin((state) => state.setMapPreset)
  const setMapPosition = useCabin((state) => state.setMapPosition)
  const setCardSize = useCabin((state) => state.setCardSize)
  const reorderCard = useCabin((state) => state.reorderCard)
  const pinCard = useCabin((state) => state.pinCard)
  const resetDashboardLayout = useCabin((state) => state.resetDashboardLayout)
  const editing = useCabin((state) => state.dashboardEditing)
  const setEditing = useCabin((state) => state.setDashboardEditing)
  const growing = useCabin((state) => state.mapGrows)
  const activeCards = useActiveDashboardCards()

  const sectionRef = useRef<HTMLElement>(null)
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const suppressClick = useRef(false)
  const [picked, setPicked] = useState<DashboardCardId | null>(null)
  const [dragging, setDragging] = useState<DragState | null>(null)
  const [hiddenDrawerOpen, setHiddenDrawerOpen] = useState(false)

  // Always exit edit mode cleanly when leaving the Dashboard screen.
  useEffect(() => {
    return () => {
      if (holdTimer.current) clearTimeout(holdTimer.current)
      useCabin.getState().setDashboardEditing(false)
    }
  }, [])

  // While editing, show every enabled card (even if destination/telemetry is currently idle) so the player can
  // position and resize every card live on screen.
  const shownCards = useMemo<DashboardCardId[]>(() => {
    if (!editing) return activeCards
    return DASHBOARD_CARD_IDS.filter((id) => widgets[id])
  }, [editing, activeCards, widgets])

  const activeSet = useMemo(() => new Set<DashboardCardId>(activeCards), [activeCards])
  const hiddenCards = useMemo(() => DASHBOARD_CARD_IDS.filter((id) => !widgets[id]), [widgets])

  const resolved = useMemo(() => resolveDashboardGrid(layout, shownCards), [layout, shownCards])
  const hasVisibleCards = resolved.cards.length > 0 && layout.mapSize !== '6x4'
  const grown = useMapGrown(growing && hasVisibleCards && !editing)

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

  const cardNames: Record<DashboardCardId, string> = {
    nowPlaying: text.nowPlaying,
    destination: text.destination,
    vehicle: text.markplay.settings.vehicleWidget,
    weather: text.apps.weather,
    messages: text.apps.messages,
  }
  const mapPresetLabels: Record<MapPreset, string> = {
    '4x4': '4×4',
    '3x4': '3×4',
    '6x3': '6×3',
    '6x4': '6×4',
  }
  const mapPosLabels: Record<MapPosition, string> = {
    left: isZh ? '靠左' : 'Left',
    right: isZh ? '靠右' : 'Right',
    top: isZh ? '上方' : 'Top',
    bottom: isZh ? '下方' : 'Bottom',
  }
  const positions = availablePositions(layout.mapSize)

  const clearHold = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
  }

  const exitEdit = () => {
    clearHold()
    setEditing(false)
    setPicked(null)
    setDragging(null)
    setHiddenDrawerOpen(false)
  }

  const toGridPoint = (clientX: number, clientY: number) => {
    const el = sectionRef.current
    if (!el) return { x: clientX, y: clientY, col: 1, row: 1 }
    const box = el.getBoundingClientRect()
    const ratio = el.clientWidth > 0 ? box.width / el.clientWidth : 1
    const safeRatio = ratio > 0 ? ratio : 1
    const x = (clientX - box.left) / safeRatio
    const y = (clientY - box.top) / safeRatio
    const col = Math.max(1, Math.min(GRID_COLS, Math.floor(((clientX - box.left) / Math.max(1, box.width)) * GRID_COLS) + 1))
    const row = Math.max(1, Math.min(GRID_ROWS, Math.floor(((clientY - box.top) / Math.max(1, box.height)) * GRID_ROWS) + 1))
    return { x, y, col, row }
  }

  const cardAtPoint = (clientX: number, clientY: number): DashboardCardId | null => {
    const hit = document.elementFromPoint(clientX, clientY)
    const cell = hit?.closest<HTMLElement>('.dashboard-card-cell[data-card]')
    return (cell?.dataset.card as DashboardCardId | undefined) ?? null
  }

  const handleCardPointerDown = (cardId: DashboardCardId, event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    // Let the on-card resize pills and hide badge handle their own clicks directly.
    if ((event.target as HTMLElement | null)?.closest('.dash-card-hide, .dash-card-sizes')) return

    if (editing) {
      event.stopPropagation()
      const startX = event.clientX
      const startY = event.clientY
      const pointerId = event.pointerId
      const target = event.currentTarget
      const rect = target.getBoundingClientRect()
      const el = sectionRef.current
      const ratio = el && el.clientWidth > 0 ? el.getBoundingClientRect().width / el.clientWidth : 1
      const safeRatio = ratio > 0 ? ratio : 1
      const ghostW = rect.width / safeRatio
      const ghostH = rect.height / safeRatio
      let startedDrag = false
      let lastSlotKey = ''

      const onMove = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return
        if (!startedDrag && Math.hypot(e.clientX - startX, e.clientY - startY) >= DRAG_THRESHOLD_PX) {
          startedDrag = true
          suppressClick.current = true
          setPicked(null)
          const pt = toGridPoint(e.clientX, e.clientY)
          setDragging({ card: cardId, x: pt.x, y: pt.y, width: ghostW, height: ghostH, pointerId })
        }
        if (startedDrag) {
          const pt = toGridPoint(e.clientX, e.clientY)
          setDragging((cur) => (cur ? { ...cur, x: pt.x, y: pt.y } : null))
          const over = cardAtPoint(e.clientX, e.clientY)
          if (over && over !== cardId) {
            const key = `card:${over}`
            if (key !== lastSlotKey) {
              lastSlotKey = key
              reorderCard(cardId, over)
            }
          } else if (!over) {
            const key = `slot:${pt.col}:${pt.row}`
            if (key !== lastSlotKey) {
              lastSlotKey = key
              pinCard(cardId, pt.col, pt.row)
            }
          }
        }
      }

      const onFinish = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onFinish)
        window.removeEventListener('pointercancel', onFinish)
        if (startedDrag) {
          setDragging(null)
          setTimeout(() => {
            suppressClick.current = false
          }, 80)
        } else {
          // Tap in edit mode: pick first card, tap second card to swap positions.
          setPicked((prev) => {
            if (!prev) return cardId
            if (prev === cardId) return null
            reorderCard(prev, cardId)
            return null
          })
        }
      }

      try {
        target.releasePointerCapture(pointerId)
      } catch {}
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onFinish)
      window.addEventListener('pointercancel', onFinish)
      return
    }

    // Not in edit mode: arm long-press timer to enter smartphone jiggle edit mode.
    clearHold()
    const startX = event.clientX
    const startY = event.clientY
    const pointerId = event.pointerId
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null
      suppressClick.current = true
      setEditing(true)
      setPicked(cardId)
      setTimeout(() => {
        suppressClick.current = false
      }, 260)
    }, LONG_PRESS_MS)

    const cancelIfMoved = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) {
        cleanup()
      }
    }
    const cleanup = () => {
      clearHold()
      window.removeEventListener('pointermove', cancelIfMoved)
      window.removeEventListener('pointerup', cleanup)
      window.removeEventListener('pointercancel', cleanup)
    }
    window.addEventListener('pointermove', cancelIfMoved)
    window.addEventListener('pointerup', cleanup)
    window.addEventListener('pointercancel', cleanup)
  }

  const handleSectionPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (!editing) return
    const target = event.target as HTMLElement | null
    if (!target?.closest('.dashboard-card-cell, .dash-edit-bar, .dash-hidden-tray')) {
      exitEdit()
    }
  }

  const classes = ['screen', 'dashboard', 'dashboard-grid']
  if (hasVisibleCards) classes.push('has-widgets')
  if (grown) classes.push('map-grown')
  if (editing) classes.push('editing')

  return (
    <section
      ref={sectionRef}
      className={classes.join(' ')}
      aria-label="Dashboard"
      onPointerDown={handleSectionPointerDown}
    >
      {editing && (
        <div className="dash-edit-bar" onPointerDown={(e) => e.stopPropagation()}>
          <div className="dash-edit-group" role="group" aria-label={isZh ? '地圖大小' : 'Map size'}>
            {MAP_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`dash-edit-chip${layout.mapSize === preset ? ' on' : ''}`}
                onClick={() => setMapPreset(preset)}
              >
                {mapPresetLabels[preset]}
              </button>
            ))}
          </div>
          {positions.length > 1 && (
            <div className="dash-edit-group" role="group" aria-label={isZh ? '地圖位置' : 'Map side'}>
              {positions.map((pos) => (
                <button
                  key={pos}
                  type="button"
                  className={`dash-edit-chip${layout.mapPosition === pos ? ' on' : ''}`}
                  onClick={() => setMapPosition(pos)}
                >
                  {mapPosLabels[pos]}
                </button>
              ))}
            </div>
          )}
          {hiddenCards.length > 0 && (
            <button
              type="button"
              className={`dash-edit-btn secondary${hiddenDrawerOpen ? ' active' : ''}`}
              onClick={() => setHiddenDrawerOpen((v) => !v)}
            >
              {isZh ? `+ 已隱藏 (${hiddenCards.length})` : `+ Hidden (${hiddenCards.length})`}
            </button>
          )}
          <button
            type="button"
            className="dash-edit-btn secondary"
            onClick={() => {
              resetDashboardLayout()
              setPicked(null)
              setHiddenDrawerOpen(false)
            }}
          >
            {isZh ? '重設' : 'Reset'}
          </button>
          <button type="button" className="dash-edit-btn done" onClick={exitEdit}>
            {text.safari.done}
          </button>
        </div>
      )}

      {editing && hiddenDrawerOpen && hiddenCards.length > 0 && (
        <div className="dash-hidden-tray" onPointerDown={(e) => e.stopPropagation()}>
          <div className="dash-hidden-head">
            <span>{isZh ? '點選小卡加回首頁' : 'Tap a widget to add it back'}</span>
            <button
              type="button"
              className="dash-hidden-restore-all"
              onClick={() => {
                for (const id of hiddenCards) setWidget(id, true)
                setHiddenDrawerOpen(false)
              }}
            >
              {isZh ? '全部顯示' : 'Show All'}
            </button>
          </div>
          <div className="dash-hidden-list">
            {hiddenCards.map((id) => (
              <button
                key={id}
                type="button"
                className="dash-hidden-chip"
                onClick={() => {
                  setWidget(id, true)
                  if (hiddenCards.length <= 1) setHiddenDrawerOpen(false)
                }}
              >
                + {cardNames[id]}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        className={`dashboard-map-cell${grown ? ' grown' : ''}`}
        style={grown ? undefined : gridAreaStyle(resolved.map)}
      >
        <MapView />
      </div>

      {resolved.cards.map((card, idx) => {
        const isDraggingThis = dragging?.card === card.id
        const isPicked = picked === card.id
        const requestedSize = layout.sizes[card.id]
        const jiggleDelay = (idx * 65) % 240
        const atTop = card.rect.row === 1
        const atBottom = card.rect.row + card.rect.rowSpan - 1 === GRID_ROWS
        const atLeft = card.rect.col === 1
        const atRight = card.rect.col + card.rect.colSpan - 1 === GRID_COLS
        const cellClasses = [
          'dashboard-card-cell',
          `size-${card.effectiveSize.toLowerCase()}`,
          atTop && atLeft ? 'corner-tl' : '',
          atTop && atRight ? 'corner-tr' : '',
          atBottom && atLeft ? 'corner-bl' : '',
          atBottom && atRight ? 'corner-br' : '',
          editing ? 'jiggle' : '',
          isPicked ? 'picked' : '',
          isDraggingThis ? 'ghost' : '',
        ]
          .filter(Boolean)
          .join(' ')

        return (
          <div
            key={card.id}
            data-card={card.id}
            className={cellClasses}
            style={{
              ...gridAreaStyle(card.rect),
              ...(editing ? { animationDelay: `-${jiggleDelay}ms` } : undefined),
            }}
            onPointerDown={(e) => handleCardPointerDown(card.id, e)}
            onClickCapture={(e) => {
              if (editing || suppressClick.current) {
                if (!(e.target as HTMLElement | null)?.closest('.dash-card-hide, .dash-card-sizes')) {
                  e.stopPropagation()
                  e.preventDefault()
                }
              }
            }}
          >
            {activeSet.has(card.id) ? (
              <CardContent id={card.id} size={card.effectiveSize} />
            ) : (
              <article className="widget glass lg-system dash-placeholder" data-size={card.effectiveSize}>
                <span className="dash-placeholder-name">{cardNames[card.id]}</span>
                <span className="dash-placeholder-hint">{isZh ? '行車時自動顯示' : 'Shown while driving'}</span>
              </article>
            )}

            {editing && (
              <>
                <button
                  type="button"
                  className="dash-card-hide"
                  aria-label={isZh ? `隱藏 ${cardNames[card.id]}` : `Hide ${cardNames[card.id]}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    setWidget(card.id, false)
                    if (picked === card.id) setPicked(null)
                  }}
                >
                  −
                </button>
                <div
                  className="dash-card-sizes"
                  role="group"
                  aria-label={isZh ? '小卡尺寸' : 'Widget size'}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {WIDGET_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`dash-size-pill${requestedSize === sz ? ' on' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setCardSize(card.id, sz)
                      }}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )
      })}

      {dragging && (
        <div
          className="dash-drag-ghost"
          style={{
            left: dragging.x,
            top: dragging.y,
            width: dragging.width,
            height: dragging.height,
          }}
        >
          <span>{cardNames[dragging.card]}</span>
        </div>
      )}
    </section>
  )
}

function CardContent({ id, size }: { id: DashboardCardId; size: WidgetSize }) {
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
