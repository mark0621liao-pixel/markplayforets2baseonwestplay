import { type PointerEvent as ReactPointerEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAppIcon } from '../state/hooks'
import { type AppId, APPS } from '../state/apps'
import { useLaunchStyle } from '../state/launch'
import { go, useCabin } from '../state/store'
import { useText } from '../state/text'
import { textScale } from '../state/textSize'
import { DRAG_FROM, releaseSpeed } from '../shell/dragScroll'
import { canHideApp, moveApp, orderedApps, visibleApps } from './order'
import { CELL, COMPACT_CELL, EDGE_GIVE, LABEL_LINES, pagesOf, pageSize, rowLayout, settlePage } from './pages'
import './home.css'

/** Hold duration (ms) on any icon to enter smartphone-style jiggle edit mode. */
const LONG_PRESS_MS = 450
/** Edge dwell (ms) while dragging an icon near left/right edge to turn pages. */
const EDGE_TURN_MS = 520

/**
 * CarPlay-style Home: the app grid next to the sidebar, in pages as CarPlay's.
 * Long-press any app icon to enter jiggle edit mode, then drag icons freely (or tap two icons
 * to move) to arrange the Home screen just like a smartphone; order is saved automatically.
 */
export function Home() {
  const homeRef = useRef<HTMLElement>(null)
  const pagesElement = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ columns: 4, rows: 2, compact: false, height: 0 })
  const [page, setPage] = useState(0)
  const track = useRef<HTMLDivElement>(null)

  const savedOrder = useCabin((state) => state.appOrder)
  const hiddenApps = useCabin((state) => state.hiddenApps)
  const setAppOrder = useCabin((state) => state.setAppOrder)
  const resetAppOrder = useCabin((state) => state.resetAppOrder)
  const hideApp = useCabin((state) => state.hideApp)
  const showApp = useCabin((state) => state.showApp)
  const resetHiddenApps = useCabin((state) => state.resetHiddenApps)
  const appIds = useMemo(() => visibleApps(savedOrder, hiddenApps), [savedOrder, hiddenApps])

  const [editing, setEditing] = useState(false)
  const [hiddenDrawerOpen, setHiddenDrawerOpen] = useState(false)
  const [picked, setPicked] = useState<AppId | null>(null)
  const [draggingIcon, setDraggingIcon] = useState<{
    app: AppId
    x: number
    y: number
    pointerId: number
  } | null>(null)

  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const edgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const suppressClick = useRef(false)

  const press = useRef<{
    pointer: number
    x: number
    y: number
    dragging: boolean
    samples: [number, number][]
    ratio: number
  } | null>(null)

  const scale = textScale(useCabin((state) => state.textSize))
  const text = useText()
  const names = text.apps
  const [lines, setLines] = useState<Partial<Record<AppId, number>>>({})

  const clearTimers = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
    if (edgeTimer.current) {
      clearTimeout(edgeTimer.current)
      edgeTimer.current = null
    }
  }

  useEffect(() => () => clearTimers(), [])

  useLayoutEffect(() => {
    const element = pagesElement.current
    if (!element) return
    const measure = () => {
      const next = { ...pageSize(element.clientWidth, element.clientHeight, scale), height: element.clientHeight }
      setSize((current) =>
        current.columns === next.columns &&
        current.rows === next.rows &&
        current.compact === next.compact &&
        current.height === next.height
          ? current
          : next,
      )
    }
    measure()
    const resized = new ResizeObserver(measure)
    resized.observe(element)
    return () => resized.disconnect()
  }, [scale])

  useLayoutEffect(() => {
    const element = pagesElement.current
    if (!element) return
    const count = () => {
      const found: Partial<Record<AppId, number>> = {}
      for (const label of element.querySelectorAll<HTMLElement>('.app .label')) {
        const app = label.parentElement?.dataset.app as AppId | undefined
        if (!app) continue
        const style = getComputedStyle(label)
        const line = parseFloat(style.lineHeight)
        const textH = label.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
        found[app] = line > 0 ? Math.min(LABEL_LINES, Math.max(1, Math.round(textH / line))) : 1
      }
      setLines((current) => (appIds.every((app) => current[app] === found[app]) ? current : found))
    }
    count()
    let active = true
    document.fonts.ready.then(() => active && count())
    return () => {
      active = false
    }
  }, [size.columns, size.compact, scale, names, appIds])

  const cell = size.compact ? COMPACT_CELL : CELL
  const rows = rowLayout(
    cell,
    scale,
    size.height,
    size.columns,
    size.rows,
    appIds.map((app) => lines[app] ?? 1),
  )
  const pages = pagesOf(appIds, size.columns * rows.rows)
  const last = pages.length - 1
  const shown = Math.min(page, last)

  const place = (at: number, offset: number, animate: boolean) => {
    const element = track.current
    if (!element) return
    element.classList.toggle('dragging', !animate)
    element.style.transform = `translateX(calc(${-at * 100}% + ${offset}px))`
  }
  useLayoutEffect(() => place(shown, 0, true), [shown])

  const turnTo = (index: number) => {
    const clamped = Math.max(0, Math.min(last, index))
    setPage(clamped)
    place(clamped, 0, true)
  }

  const exitEdit = () => {
    clearTimers()
    setEditing(false)
    setHiddenDrawerOpen(false)
    setPicked(null)
    setDraggingIcon(null)
  }

  // Hit-test which app icon sits beneath client coordinates (ignoring the lifted ghost).
  const appAtPoint = (clientX: number, clientY: number): AppId | null => {
    const hit = document.elementFromPoint(clientX, clientY)
    const btn = hit?.closest<HTMLElement>('.home-grid .app[data-app]')
    return (btn?.dataset.app as AppId | undefined) ?? null
  }

  const toHomePoint = (clientX: number, clientY: number) => {
    const el = homeRef.current
    if (!el) return { x: clientX, y: clientY }
    const box = el.getBoundingClientRect()
    const ratio = el.clientWidth > 0 ? box.width / el.clientWidth : 1
    return {
      x: (clientX - box.left) / (ratio || 1),
      y: (clientY - box.top) / (ratio || 1),
    }
  }

  const startIconDrag = (app: AppId, pointerId: number, clientX: number, clientY: number) => {
    suppressClick.current = true
    setPicked(null)
    const pt = toHomePoint(clientX, clientY)
    setDraggingIcon({ app, x: pt.x, y: pt.y, pointerId })
  }

  const handleIconPointerDown = (app: AppId, event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    if ((event.target as HTMLElement | null)?.closest('.app-hide-badge')) return
    if (editing) {
      // In edit mode: start tracking either a tap-to-swap or a drag-to-reorder.
      event.stopPropagation()
      const startX = event.clientX
      const startY = event.clientY
      const pointerId = event.pointerId
      const target = event.currentTarget
      let startedDrag = false

      const onMove = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return
        if (!startedDrag && Math.hypot(e.clientX - startX, e.clientY - startY) >= 10) {
          startedDrag = true
          startIconDrag(app, pointerId, e.clientX, e.clientY)
        }
        if (startedDrag) {
          const pt = toHomePoint(e.clientX, e.clientY)
          setDraggingIcon((cur) => (cur ? { ...cur, x: pt.x, y: pt.y } : null))
          const over = appAtPoint(e.clientX, e.clientY)
          if (over && over !== app) {
            const currentOrder = orderedApps(useCabin.getState().appOrder)
            const next = moveApp(currentOrder, app, over)
            setAppOrder(next)
          }
          // Auto-flip page when holding dragged icon near left/right edge.
          const box = pagesElement.current?.getBoundingClientRect()
          if (box && pages.length > 1) {
            const nearLeft = e.clientX < box.left + 70 && shown > 0
            const nearRight = e.clientX > box.right - 70 && shown < last
            if (nearLeft || nearRight) {
              if (!edgeTimer.current) {
                edgeTimer.current = setTimeout(() => {
                  edgeTimer.current = null
                  turnTo(nearRight ? shown + 1 : shown - 1)
                }, EDGE_TURN_MS)
              }
            } else if (edgeTimer.current) {
              clearTimeout(edgeTimer.current)
              edgeTimer.current = null
            }
          }
        }
      }

      const onFinish = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onFinish)
        window.removeEventListener('pointercancel', onFinish)
        if (edgeTimer.current) {
          clearTimeout(edgeTimer.current)
          edgeTimer.current = null
        }
        if (startedDrag) {
          setDraggingIcon(null)
          setTimeout(() => {
            suppressClick.current = false
          }, 50)
        } else {
          // Tap in edit mode: pick first app, tap second app to move it there.
          setPicked((prev) => {
            if (!prev) return app
            if (prev === app) return null
            const currentOrder = orderedApps(useCabin.getState().appOrder)
            setAppOrder(moveApp(currentOrder, prev, app))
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

    // Not in edit mode: arm long-press timer to enter smartphone jiggle mode.
    clearTimers()
    const startX = event.clientX
    const startY = event.clientY
    const pointerId = event.pointerId
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null
      suppressClick.current = true
      press.current = null
      setEditing(true)
      setPicked(app)
      setTimeout(() => {
        suppressClick.current = false
      }, 250)
    }, LONG_PRESS_MS)

    const cancelIfMoved = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) {
        clearTimers()
        cleanup()
      }
    }
    const cleanup = () => {
      clearTimers()
      window.removeEventListener('pointermove', cancelIfMoved)
      window.removeEventListener('pointerup', cleanup)
      window.removeEventListener('pointercancel', cleanup)
    }
    window.addEventListener('pointermove', cancelIfMoved)
    window.addEventListener('pointerup', cleanup)
    window.addEventListener('pointercancel', cleanup)
  }

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || draggingIcon) return
    const element = event.currentTarget
    const ratio = element.clientWidth > 0 ? element.getBoundingClientRect().width / element.clientWidth : 1
    press.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
      samples: [],
      ratio: ratio > 0 ? ratio : 1,
    }
  }
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pressed = press.current
    if (!pressed || pressed.pointer !== event.pointerId) return
    if ((event.buttons & 1) === 0) {
      up(event)
      return
    }
    const dx = (event.clientX - pressed.x) / pressed.ratio
    if (!pressed.dragging) {
      const dy = (event.clientY - pressed.y) / pressed.ratio
      if (Math.hypot(dx, dy) < DRAG_FROM) return
      if (Math.abs(dy) > Math.abs(dx)) {
        press.current = null
        return
      }
      clearTimers()
      pressed.dragging = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    pressed.samples.push([event.timeStamp, event.clientX / pressed.ratio])
    if (pressed.samples.length > 32) pressed.samples.shift()
    const beyond = (shown === 0 && dx > 0) || (shown === last && dx < 0)
    place(shown, beyond ? dx * EDGE_GIVE : dx, false)
  }
  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pressed = press.current
    if (!pressed || pressed.pointer !== event.pointerId) return
    press.current = null
    if (!pressed.dragging) {
      // Tapping empty space in edit mode exits edit mode cleanly.
      if (editing && !(event.target as HTMLElement | null)?.closest('.app, .home-edit-bar, .home-hidden-tray, .home-dots')) {
        exitEdit()
      }
      return
    }
    const swallow = (click: Event) => {
      click.stopPropagation()
      click.preventDefault()
    }
    window.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
    const here = event.type === 'pointerup' || event.type === 'pointermove'
    const x = here ? event.clientX / pressed.ratio : (pressed.samples.at(-1)?.[1] ?? pressed.x / pressed.ratio)
    if (here) pressed.samples.push([event.timeStamp, x])
    const width = pagesElement.current?.clientWidth ?? 1
    const offset = x - pressed.x / pressed.ratio
    const target = settlePage(shown, pages.length, offset, width, releaseSpeed(pressed.samples))
    setPage(target)
    place(target, 0, true)
  }

  return (
    <section ref={homeRef} className={`screen home${editing ? ' editing' : ''}`} aria-label="Home">
      {editing && (
        <div className="home-edit-bar">
          {hiddenApps.length > 0 && (
            <button
              type="button"
              className={`glass clear no-lens home-edit-btn secondary${hiddenDrawerOpen ? ' active' : ''}`}
              onClick={() => setHiddenDrawerOpen((open) => !open)}
            >
              {text.locale.toLowerCase().startsWith('zh')
                ? `+ 已隱藏 (${hiddenApps.length})`
                : `+ Hidden (${hiddenApps.length})`}
            </button>
          )}
          {(savedOrder.length > 0 || hiddenApps.length > 0) && (
            <button
              type="button"
              className="glass clear no-lens home-edit-btn secondary"
              onClick={() => {
                resetAppOrder()
                resetHiddenApps()
                setHiddenDrawerOpen(false)
                setPicked(null)
              }}
            >
              {text.locale.toLowerCase().startsWith('zh') ? '重設桌面' : 'Reset'}
            </button>
          )}
          <button type="button" className="glass clear no-lens home-edit-btn done" onClick={exitEdit}>
            {text.safari.done}
          </button>
        </div>
      )}

      {editing && hiddenDrawerOpen && hiddenApps.length > 0 && (
        <div className="home-hidden-tray" role="region" aria-label={text.locale.toLowerCase().startsWith('zh') ? '已隱藏的 App' : 'Hidden Apps'}>
          <div className="home-hidden-head">
            <span>
              {text.locale.toLowerCase().startsWith('zh')
                ? '點選圖示加回主畫面'
                : 'Tap an app to add it back to Home'}
            </span>
            <button
              type="button"
              className="home-hidden-restore-all"
              onClick={() => {
                resetHiddenApps()
                setHiddenDrawerOpen(false)
              }}
            >
              {text.locale.toLowerCase().startsWith('zh') ? '全部還原' : 'Restore All'}
            </button>
          </div>
          <div className="home-hidden-list">
            {hiddenApps.map((id) => (
              <HiddenAppChip
                key={id}
                app={id}
                onRestore={() => {
                  showApp(id)
                  if (hiddenApps.length <= 1) setHiddenDrawerOpen(false)
                }}
              />
            ))}
          </div>
        </div>
      )}

      <div
        ref={pagesElement}
        className={size.compact ? 'home-pages compact' : 'home-pages'}
        data-own-drag
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
      >
        <div ref={track} className="home-track">
          {pages.map((apps, index) => (
            <div
              key={index}
              className="home-grid"
              style={{
                gridTemplateColumns: `repeat(${size.columns}, minmax(0, 1fr))`,
                gridTemplateRows: rows.heights.map((height) => `${height}px`).join(' '),
                rowGap: rows.gap,
              }}
            >
              {apps.map((id, idx) => (
                <HomeApp
                  key={id}
                  app={id}
                  jiggleDelay={(idx % 4) * 55}
                  editing={editing}
                  picked={picked === id}
                  ghost={draggingIcon?.app === id}
                  onPointerDown={(e) => handleIconPointerDown(id, e)}
                  onHide={canHideApp(id) ? () => {
                    hideApp(id)
                    if (picked === id) setPicked(null)
                  } : undefined}
                  onOpen={() => {
                    if (editing || suppressClick.current) return
                    go({ type: 'openApp', app: id }, 'home')
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {draggingIcon && <FloatingDragIcon app={draggingIcon.app} x={draggingIcon.x} y={draggingIcon.y} compact={size.compact} />}

      {pages.length > 1 && (
        <div className="home-dots">
          {pages.map((_, index) => (
            <button
              key={index}
              type="button"
              className={index === shown ? 'home-dot shown' : 'home-dot'}
              aria-label={`${index + 1} / ${pages.length}`}
              aria-current={index === shown}
              onClick={() => turnTo(index)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function HomeApp({
  app,
  jiggleDelay,
  editing,
  picked,
  ghost,
  onPointerDown,
  onHide,
  onOpen,
}: {
  app: AppId
  jiggleDelay: number
  editing: boolean
  picked: boolean
  ghost: boolean
  onPointerDown(event: ReactPointerEvent<HTMLButtonElement>): void
  onHide?: () => void
  onOpen(): void
}) {
  const launch = useLaunchStyle(app, { kind: 'icon', origin: 'home' })
  const text = useText()
  const icon = useAppIcon(APPS[app].icon)
  return (
    <button
      type="button"
      className={`app${editing ? ' jiggle' : ''}${picked ? ' picked' : ''}${ghost ? ' ghost' : ''}`}
      style={editing ? { animationDelay: `-${jiggleDelay}ms` } : undefined}
      data-app={app}
      onPointerDown={onPointerDown}
      onClick={onOpen}
    >
      <span className="app-icon-wrap">
        <img src={icon} alt="" style={launch} draggable={false} />
        {editing && onHide && (
          <span
            role="button"
            tabIndex={0}
            className="app-hide-badge"
            aria-label={text.locale.toLowerCase().startsWith('zh') ? `隱藏 ${text.apps[app]}` : `Hide ${text.apps[app]}`}
            onPointerDown={(e) => {
              e.stopPropagation()
            }}
            onClick={(e) => {
              e.stopPropagation()
              onHide()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                e.stopPropagation()
                onHide()
              }
            }}
          >
            −
          </span>
        )}
      </span>
      <span className="label">{text.apps[app]}</span>
    </button>
  )
}

function HiddenAppChip({ app, onRestore }: { app: AppId; onRestore(): void }) {
  const text = useText()
  const icon = useAppIcon(APPS[app].icon)
  return (
    <button type="button" className="home-hidden-chip" onClick={onRestore}>
      <img src={icon} alt="" draggable={false} />
      <span>{text.apps[app]}</span>
    </button>
  )
}

function FloatingDragIcon({ app, x, y, compact }: { app: AppId; x: number; y: number; compact: boolean }) {
  const text = useText()
  const icon = useAppIcon(APPS[app].icon)
  return (
    <div
      className={`home-drag-ghost${compact ? ' compact' : ''}`}
      style={{ left: x, top: y }}
      aria-hidden
    >
      <img src={icon} alt="" draggable={false} />
      <span className="label">{text.apps[app]}</span>
    </div>
  )
}
