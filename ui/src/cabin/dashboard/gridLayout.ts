/**
 * Pure 6×4 responsive dashboard grid collision and bounds engine.
 *
 * Intentionally DOM/window-free so unit tests run directly under Node/Vitest.
 * Coordinates are 1-based (`col` in 1..6, `row` in 1..4) matching CSS Grid line numbers.
 */

export const GRID_COLS = 6
export const GRID_ROWS = 4

export const DASHBOARD_CARD_IDS = ['nowPlaying', 'destination', 'vehicle', 'weather', 'messages'] as const
export type DashboardCardId = (typeof DASHBOARD_CARD_IDS)[number]

export const MAP_PRESETS = ['4x4', '3x4', '6x3', '6x4'] as const
export type MapPreset = (typeof MAP_PRESETS)[number]

export const MAP_POSITIONS = ['left', 'right', 'top', 'bottom'] as const
export type MapPosition = (typeof MAP_POSITIONS)[number]

export const WIDGET_SIZES = ['S', 'M', 'L', 'XL'] as const
export type WidgetSize = (typeof WIDGET_SIZES)[number]

export interface GridRect {
  /** 1-based starting column (1..GRID_COLS). */
  col: number
  /** 1-based starting row (1..GRID_ROWS). */
  row: number
  /** Column span (>= 1). */
  colSpan: number
  /** Row span (>= 1). */
  rowSpan: number
}

export interface CardPin {
  col: number
  row: number
}

export interface CardDetailOptions {
  nowPlayingControls: boolean
  nowPlayingArtist: boolean
  destinationProgress: boolean
  destinationDeadline: boolean
  vehicleFuelBar: boolean
  vehicleEconomy: boolean
  weatherLocation: boolean
  messagesPreview: boolean
}

export interface DashboardLayout {
  mapSize: MapPreset
  mapPosition: MapPosition
  order: DashboardCardId[]
  sizes: Record<DashboardCardId, WidgetSize>
  pins: Partial<Record<DashboardCardId, CardPin>>
  details: CardDetailOptions
}

export interface PlacedCard {
  id: DashboardCardId
  rect: GridRect
  /** Effective size actually fitted into the grid (may degrade gracefully when space is tight). */
  effectiveSize: WidgetSize
}

export interface ResolvedGrid {
  map: GridRect
  cards: PlacedCard[]
}

export const DEFAULT_CARD_DETAILS: CardDetailOptions = {
  nowPlayingControls: true,
  nowPlayingArtist: true,
  destinationProgress: true,
  destinationDeadline: true,
  vehicleFuelBar: true,
  vehicleEconomy: true,
  weatherLocation: true,
  messagesPreview: true,
}

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayout = {
  mapSize: '4x4',
  mapPosition: 'left',
  order: ['nowPlaying', 'destination', 'vehicle', 'weather', 'messages'],
  sizes: {
    nowPlaying: 'M',
    destination: 'M',
    vehicle: 'M',
    weather: 'S',
    messages: 'S',
  },
  pins: {},
  details: { ...DEFAULT_CARD_DETAILS },
}

export function sizeSpan(size: WidgetSize): { colSpan: number; rowSpan: number } {
  switch (size) {
    case 'S':
      return { colSpan: 1, rowSpan: 1 }
    case 'M':
      return { colSpan: 2, rowSpan: 1 }
    case 'L':
      return { colSpan: 2, rowSpan: 2 }
    case 'XL':
      return { colSpan: 3, rowSpan: 2 }
  }
}

export function availablePositions(preset: MapPreset): readonly MapPosition[] {
  switch (preset) {
    case '4x4':
    case '3x4':
      return ['left', 'right']
    case '6x3':
      return ['top', 'bottom']
    case '6x4':
      return ['left']
  }
}

export function normalizeMapPosition(preset: MapPreset, position: MapPosition): MapPosition {
  const valid = availablePositions(preset)
  return valid.includes(position) ? position : valid[0]
}

export function mapRectFor(preset: MapPreset, position: MapPosition): GridRect {
  const pos = normalizeMapPosition(preset, position)
  switch (preset) {
    case '4x4':
      return { col: pos === 'right' ? 3 : 1, row: 1, colSpan: 4, rowSpan: 4 }
    case '3x4':
      return { col: pos === 'right' ? 4 : 1, row: 1, colSpan: 3, rowSpan: 4 }
    case '6x3':
      return { col: 1, row: pos === 'bottom' ? 2 : 1, colSpan: 6, rowSpan: 3 }
    case '6x4':
      return { col: 1, row: 1, colSpan: 6, rowSpan: 4 }
  }
}

export function isWithinGrid(rect: GridRect): boolean {
  return (
    Number.isInteger(rect.col) &&
    Number.isInteger(rect.row) &&
    Number.isInteger(rect.colSpan) &&
    Number.isInteger(rect.rowSpan) &&
    rect.col >= 1 &&
    rect.row >= 1 &&
    rect.colSpan >= 1 &&
    rect.rowSpan >= 1 &&
    rect.col + rect.colSpan - 1 <= GRID_COLS &&
    rect.row + rect.rowSpan - 1 <= GRID_ROWS
  )
}

export function rectsOverlap(a: GridRect, b: GridRect): boolean {
  const aRight = a.col + a.colSpan - 1
  const aBottom = a.row + a.rowSpan - 1
  const bRight = b.col + b.colSpan - 1
  const bBottom = b.row + b.rowSpan - 1
  return !(aRight < b.col || bRight < a.col || aBottom < b.row || bBottom < a.row)
}

function makeOccupancy(): boolean[][] {
  return Array.from({ length: GRID_ROWS }, () => Array.from({ length: GRID_COLS }, () => false))
}

function canPlace(grid: boolean[][], rect: GridRect): boolean {
  if (!isWithinGrid(rect)) return false
  for (let r = rect.row - 1; r < rect.row - 1 + rect.rowSpan; r++) {
    for (let c = rect.col - 1; c < rect.col - 1 + rect.colSpan; c++) {
      if (grid[r][c]) return false
    }
  }
  return true
}

function occupy(grid: boolean[][], rect: GridRect): void {
  for (let r = rect.row - 1; r < rect.row - 1 + rect.rowSpan; r++) {
    for (let c = rect.col - 1; c < rect.col - 1 + rect.colSpan; c++) {
      grid[r][c] = true
    }
  }
}

function fallbackSizes(size: WidgetSize): readonly WidgetSize[] {
  switch (size) {
    case 'XL':
      return ['XL', 'L', 'M', 'S']
    case 'L':
      return ['L', 'M', 'S']
    case 'M':
      return ['M', 'S']
    case 'S':
      return ['S']
  }
}

function findFirstSlot(grid: boolean[][], colSpan: number, rowSpan: number): GridRect | null {
  for (let row = 1; row <= GRID_ROWS - rowSpan + 1; row++) {
    for (let col = 1; col <= GRID_COLS - colSpan + 1; col++) {
      const candidate: GridRect = { col, row, colSpan, rowSpan }
      if (canPlace(grid, candidate)) return candidate
    }
  }
  return null
}

/**
 * Resolves exact, non-overlapping 6×4 grid coordinates for the map and all active widget cards.
 * Cards degrade size gracefully (`XL -> L -> M -> S`) if the chosen size cannot fit the remaining space.
 */
export function resolveDashboardGrid(
  layout: DashboardLayout,
  activeCards: readonly DashboardCardId[],
): ResolvedGrid {
  const occupied = makeOccupancy()
  const map = mapRectFor(layout.mapSize, layout.mapPosition)
  occupy(occupied, map)

  const activeSet = new Set<DashboardCardId>(activeCards)
  const ordered = layout.order.filter((id) => activeSet.has(id))
  for (const id of activeCards) {
    if (!ordered.includes(id)) ordered.push(id)
  }

  const cards: PlacedCard[] = []
  for (const id of ordered) {
    const requested = layout.sizes[id] ?? DEFAULT_DASHBOARD_LAYOUT.sizes[id]
    const pin = layout.pins[id]
    let placed: PlacedCard | null = null

    for (const candidateSize of fallbackSizes(requested)) {
      const { colSpan, rowSpan } = sizeSpan(candidateSize)
      if (pin) {
        const pinnedRect: GridRect = { col: pin.col, row: pin.row, colSpan, rowSpan }
        if (canPlace(occupied, pinnedRect)) {
          placed = { id, rect: pinnedRect, effectiveSize: candidateSize }
          break
        }
      }
      const autoRect = findFirstSlot(occupied, colSpan, rowSpan)
      if (autoRect) {
        placed = { id, rect: autoRect, effectiveSize: candidateSize }
        break
      }
    }

    if (placed) {
      occupy(occupied, placed.rect)
      cards.push(placed)
    }
  }

  return { map, cards }
}

export function moveCardOrder(
  order: readonly DashboardCardId[],
  id: DashboardCardId,
  delta: -1 | 1,
): DashboardCardId[] {
  const copy = [...order]
  const index = copy.indexOf(id)
  if (index === -1) return copy
  const target = index + delta
  if (target < 0 || target >= copy.length) return copy
  const [moved] = copy.splice(index, 1)
  copy.splice(target, 0, moved)
  return copy
}

/** Moves `moving` directly to `target`'s slot in `order` (drag-and-drop / tap-to-swap on the Dashboard). */
export function reorderCardTo(
  order: readonly DashboardCardId[],
  moving: DashboardCardId,
  target: DashboardCardId,
): DashboardCardId[] {
  if (moving === target) return [...order]
  const copy = [...order]
  const from = copy.indexOf(moving)
  const to = copy.indexOf(target)
  if (from === -1 || to === -1) return copy
  copy.splice(from, 1)
  copy.splice(to, 0, moving)
  return copy
}

/** Pins `card` to a specific 1-based `(col, row)` grid slot if it fits without overlapping the map. */
export function pinCardAt(
  layout: DashboardLayout,
  card: DashboardCardId,
  col: number,
  row: number,
): DashboardLayout {
  const map = mapRectFor(layout.mapSize, layout.mapPosition)
  const requested = layout.sizes[card] ?? DEFAULT_DASHBOARD_LAYOUT.sizes[card]
  const { colSpan, rowSpan } = sizeSpan(requested)
  const clampedCol = Math.max(1, Math.min(GRID_COLS - colSpan + 1, Math.round(col)))
  const clampedRow = Math.max(1, Math.min(GRID_ROWS - rowSpan + 1, Math.round(row)))
  const candidate: GridRect = { col: clampedCol, row: clampedRow, colSpan, rowSpan }
  if (rectsOverlap(candidate, map)) {
    return layout
  }
  const nextPins: Partial<Record<DashboardCardId, CardPin>> = {}
  for (const [id, pin] of Object.entries(layout.pins) as [DashboardCardId, CardPin | undefined][]) {
    if (!pin || id === card) continue
    const otherSpan = sizeSpan(layout.sizes[id] ?? DEFAULT_DASHBOARD_LAYOUT.sizes[id])
    const otherRect: GridRect = { col: pin.col, row: pin.row, ...otherSpan }
    if (!rectsOverlap(candidate, otherRect)) {
      nextPins[id] = pin
    }
  }
  nextPins[card] = { col: clampedCol, row: clampedRow }
  const nextOrder = [card, ...layout.order.filter((id) => id !== card)]
  return {
    ...layout,
    order: nextOrder,
    pins: nextPins,
  }
}

export function cycleWidgetSize(size: WidgetSize): WidgetSize {
  const idx = WIDGET_SIZES.indexOf(size)
  return WIDGET_SIZES[(idx + 1) % WIDGET_SIZES.length]
}

function isCardId(value: unknown): value is DashboardCardId {
  return typeof value === 'string' && (DASHBOARD_CARD_IDS as readonly string[]).includes(value)
}

function isMapPreset(value: unknown): value is MapPreset {
  return typeof value === 'string' && (MAP_PRESETS as readonly string[]).includes(value)
}

function isMapPosition(value: unknown): value is MapPosition {
  return typeof value === 'string' && (MAP_POSITIONS as readonly string[]).includes(value)
}

function isWidgetSize(value: unknown): value is WidgetSize {
  return typeof value === 'string' && (WIDGET_SIZES as readonly string[]).includes(value)
}

export function sanitizeDashboardLayout(raw: unknown): DashboardLayout {
  if (typeof raw !== 'object' || raw === null) {
    return cloneDefaultLayout()
  }
  const src = raw as Partial<Record<keyof DashboardLayout, unknown>>
  const mapSize: MapPreset = isMapPreset(src.mapSize) ? src.mapSize : DEFAULT_DASHBOARD_LAYOUT.mapSize
  const rawPos: MapPosition = isMapPosition(src.mapPosition) ? src.mapPosition : DEFAULT_DASHBOARD_LAYOUT.mapPosition
  const mapPosition = normalizeMapPosition(mapSize, rawPos)

  const order: DashboardCardId[] = []
  if (Array.isArray(src.order)) {
    for (const item of src.order) {
      if (isCardId(item) && !order.includes(item)) order.push(item)
    }
  }
  for (const id of DASHBOARD_CARD_IDS) {
    if (!order.includes(id)) order.push(id)
  }

  const rawSizes =
    typeof src.sizes === 'object' && src.sizes !== null ? (src.sizes as Partial<Record<DashboardCardId, unknown>>) : {}
  const sizes = Object.fromEntries(
    DASHBOARD_CARD_IDS.map((id) => [id, isWidgetSize(rawSizes[id]) ? rawSizes[id] : DEFAULT_DASHBOARD_LAYOUT.sizes[id]]),
  ) as Record<DashboardCardId, WidgetSize>

  const pins: Partial<Record<DashboardCardId, CardPin>> = {}
  if (typeof src.pins === 'object' && src.pins !== null) {
    const rawPins = src.pins as Partial<Record<DashboardCardId, unknown>>
    for (const id of DASHBOARD_CARD_IDS) {
      const entry = rawPins[id]
      if (typeof entry === 'object' && entry !== null) {
        const { col, row } = entry as { col?: unknown; row?: unknown }
        if (
          typeof col === 'number' &&
          typeof row === 'number' &&
          Number.isInteger(col) &&
          Number.isInteger(row) &&
          col >= 1 &&
          col <= GRID_COLS &&
          row >= 1 &&
          row <= GRID_ROWS
        ) {
          pins[id] = { col, row }
        }
      }
    }
  }

  const rawDetails =
    typeof src.details === 'object' && src.details !== null
      ? (src.details as Partial<Record<keyof CardDetailOptions, unknown>>)
      : {}
  const details: CardDetailOptions = {
    nowPlayingControls:
      typeof rawDetails.nowPlayingControls === 'boolean'
        ? rawDetails.nowPlayingControls
        : DEFAULT_CARD_DETAILS.nowPlayingControls,
    nowPlayingArtist:
      typeof rawDetails.nowPlayingArtist === 'boolean'
        ? rawDetails.nowPlayingArtist
        : DEFAULT_CARD_DETAILS.nowPlayingArtist,
    destinationProgress:
      typeof rawDetails.destinationProgress === 'boolean'
        ? rawDetails.destinationProgress
        : DEFAULT_CARD_DETAILS.destinationProgress,
    destinationDeadline:
      typeof rawDetails.destinationDeadline === 'boolean'
        ? rawDetails.destinationDeadline
        : DEFAULT_CARD_DETAILS.destinationDeadline,
    vehicleFuelBar:
      typeof rawDetails.vehicleFuelBar === 'boolean'
        ? rawDetails.vehicleFuelBar
        : DEFAULT_CARD_DETAILS.vehicleFuelBar,
    vehicleEconomy:
      typeof rawDetails.vehicleEconomy === 'boolean'
        ? rawDetails.vehicleEconomy
        : DEFAULT_CARD_DETAILS.vehicleEconomy,
    weatherLocation:
      typeof rawDetails.weatherLocation === 'boolean'
        ? rawDetails.weatherLocation
        : DEFAULT_CARD_DETAILS.weatherLocation,
    messagesPreview:
      typeof rawDetails.messagesPreview === 'boolean'
        ? rawDetails.messagesPreview
        : DEFAULT_CARD_DETAILS.messagesPreview,
  }

  return { mapSize, mapPosition, order, sizes, pins, details }
}

export function cloneDefaultLayout(): DashboardLayout {
  return {
    mapSize: DEFAULT_DASHBOARD_LAYOUT.mapSize,
    mapPosition: DEFAULT_DASHBOARD_LAYOUT.mapPosition,
    order: [...DEFAULT_DASHBOARD_LAYOUT.order],
    sizes: { ...DEFAULT_DASHBOARD_LAYOUT.sizes },
    pins: {},
    details: { ...DEFAULT_CARD_DETAILS },
  }
}
