import { type CSSProperties, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { NoteGlyph, PauseGlyph, PlayGlyph } from '../music/glyphs'
import { useNowPlayingTrack } from '../../dashboard/useNowPlaying'
import { smoothThrough } from './curve'
import { useWallpapers } from '../../state/looks'
import { isVideoWallpaper, pickVariant, prepareWallpaper } from '../../wallpapers'
import { type Appearance, resolveAppearance } from '../../state/appearance'
import { useAppIcon, useLook, useScreenProfile } from '../../state/hooks'
import { engineName, SEARCH_ENGINES } from '../safari/address'
import {
  CLEAR_TIMEFRAMES,
  type ClearTimeframe,
  clearHistory,
  setEngine,
  setPageColour,
  setTabBar,
  timeframeStart,
  useSafari,
} from '../safari/safari'
import { timeframeName } from '../safari/SafariApp'
import { type DashboardWidget, useCabin, useLive } from '../../state/store'
import {
  availablePositions,
  type CardDetailOptions,
  MAP_PRESETS,
  type MapPosition,
  type MapPreset,
  WIDGET_SIZES,
  type WidgetSize,
} from '../../dashboard/gridLayout'
import { CURRENCY_SETTINGS, currencyOptionLabel, currencyShortLabel } from '../vehicle/units'
import { useText } from '../../state/text'
import { TEXT_SIZES } from '../../state/textSize'
import {
  AppearanceGlyph,
  CheckGlyph,
  ChevronGlyph,
  ClockGlyph,
  DashboardGlyph,
  NowPlayingGlyph,
  SoundGlyph,
  SunGlyph,
  WallpaperGlyph,
} from './glyphs'
import { type SettingsPage, useSettings } from './settings'
import './settings.css'
import { cabClock, EQUALIZER_BANDS, EQUALIZER_MOST, type Equalizer, isInHost, postToHost } from '../../../shared/host'

/**
 * The Settings app, in iOS 26's Settings look: a large title, inset grouped cards, coloured tiles, chevrons
 * and pill switches, in Apple's colours (shell/apple.css). Only the player's own CarPlay choices live here;
 * WestPlay's management (the cab's sound, the companion's options) belongs to the companion window.
 *
 * Appearance (with Text Size), Wallpaper, the Dashboard's widgets, Now Playing's album art, the Equalizer, and the
 * clock's 24-hour time.
 */
export function SettingsApp() {
  const text = useText()
  const page = useSettings((state) => state.page)
  const went = useSettings((state) => state.went)
  // Opened again, the page it was left on comes with the window, without a slide of its own.
  useEffect(() => () => useSettings.setState({ went: 'none' }), [])
  return (
    <section className="app-panel settings-app" aria-label={text.apps.settings}>
      <div key={page} className={`settings-page went-${went}`}>
        <PageContent page={page} />
      </div>
    </section>
  )
}

function PageContent({ page }: { page: SettingsPage }) {
  switch (page) {
    case 'list':
      return <ListPage />
    case 'appearance':
      return <AppearancePage />
    case 'wallpaper':
      return <WallpaperPage />
    case 'dashboard':
      return <DashboardPage />
    case 'nowPlaying':
      return <NowPlayingPage />
    case 'sound':
      return <SoundPage />
    case 'equalizer':
      return <EqualizerPage />
    case 'textSize':
      return <TextSizePage />
    case 'dateTime':
      return <DateTimePage />
    case 'currency':
      return <CurrencyPage />
    case 'safari':
      return <SafariPage />
    case 'searchEngine':
      return <SearchEnginePage />
    case 'clearHistory':
      return <ClearHistoryPage />
  }
}

/** The appearance the mode asks for now (before a wallpaper with one variant only overrules it). */
function useWantedAppearance(): Appearance {
  const mode = useCabin((state) => state.appearanceMode)
  const gameTime = useLive((state) => (state.telemetry ? cabClock(state.telemetry, state.clockShift) : null))
  const lowBeam = useLive((state) => state.telemetry?.lowBeam ?? false)
  return resolveAppearance(mode, { gameTime, lowBeam })
}

function ListPage() {
  const text = useText()
  const open = useSettings((state) => state.open)
  const safariIcon = useAppIcon('safari')
  const mode = useCabin((state) => state.appearanceMode)
  const currency = useCabin((state) => state.currency)
  const gameCurrencyInfo = useLive((state) => state.gameCurrencyInfo)
  const isZh = text.locale.toLowerCase().startsWith('zh')
  const wanted = useWantedAppearance()
  return (
    <Page title={text.apps.settings} list>
      <Group>
        <NavRow
          tile="var(--apple-blue)"
          icon={<AppearanceGlyph />}
          label={text.settings.appearance}
          value={mode === 'auto' ? text.settings.automatic : text.settings[wanted]}
          onOpen={() => open('appearance')}
        />
        <NavRow
          tile="var(--apple-cyan)"
          icon={<WallpaperGlyph />}
          label={text.settings.wallpaper}
          onOpen={() => open('wallpaper')}
        />
      </Group>
      <Group>
        <NavRow
          tile="var(--apple-indigo)"
          icon={<DashboardGlyph />}
          label={text.settings.dashboard}
          onOpen={() => open('dashboard')}
        />
        <NavRow
          tile="var(--apple-pink)"
          icon={<NowPlayingGlyph />}
          label={text.nowPlaying}
          onOpen={() => open('nowPlaying')}
        />
      </Group>
      <Group>
        <NavRow
          tile="var(--apple-red)"
          icon={<SoundGlyph />}
          label={text.settings.sound}
          onOpen={() => open('sound')}
        />
      </Group>
      <Group>
        <NavRow
          tile="var(--apple-gray)"
          icon={<ClockGlyph />}
          label={text.settings.dateTime}
          onOpen={() => open('dateTime')}
        />
        <NavRow
          tile="var(--apple-green)"
          icon={<CurrencyGlyph />}
          label={isZh ? '幣別' : 'Currency'}
          value={currencyShortLabel(currency, isZh, gameCurrencyInfo)}
          onOpen={() => open('currency')}
        />
      </Group>
      <Group>
        <NavRow
          tile="transparent"
          icon={<img className="settings-app-icon" src={safariIcon} alt="" />}
          label={text.apps.safari}
          onOpen={() => open('safari')}
        />
      </Group>
    </Page>
  )
}

/** Safari's settings, as iOS's Settings › Apps › Safari has them (those the cab's Safari has): its search engine,
 * the tab bar (Separate or Compact, and Show Color in Tab Bar), and History and Website Data. */
function SafariPage() {
  const text = useText()
  const open = useSettings((state) => state.open)
  const engine = useSafari((state) => state.engine)
  const tabBar = useSafari((state) => state.tabBar)
  const tinted = useSafari((state) => state.pageColour)
  return (
    <Page title={text.apps.safari}>
      <Group>
        <NavRow label={text.safari.searchEngine} value={engineName(engine)} onOpen={() => open('searchEngine')} />
      </Group>
      <Group header={text.safari.tabs}>
        <CheckRow label={text.safari.separateTabBar} on={tabBar === 'separate'} onPick={() => setTabBar('separate')} />
        <CheckRow label={text.safari.compactTabBar} on={tabBar === 'compact'} onPick={() => setTabBar('compact')} />
        <SwitchRow label={text.safari.showColor} on={tinted} onToggle={setPageColour} />
      </Group>
      <Group header={text.safari.historyAndData}>
        <button type="button" className="settings-row settings-action" onClick={() => open('clearHistory')}>
          {text.safari.clearData}
        </button>
      </Group>
    </Page>
  )
}

/** Clear History and Website Data, as Safari's sheet: how much (a timeframe), Close All Tabs, and Clear History. */
function ClearHistoryPage() {
  const text = useText()
  const back = useSettings((state) => state.back)
  const count = useSafari((state) => state.tabs.length)
  const [timeframe, setTimeframe] = useState<ClearTimeframe>('lastHour')
  const [closeTabs, setCloseTabs] = useState(false)
  return (
    <Page title={text.safari.clearHistory}>
      <Group header={text.safari.clearTimeframe}>
        {CLEAR_TIMEFRAMES.map((choice) => (
          <CheckRow
            key={choice}
            label={timeframeName(choice, text)}
            on={timeframe === choice}
            onPick={() => setTimeframe(choice)}
          />
        ))}
      </Group>
      <Group header={text.safari.additionalOptions} footer={text.safari.closesTabs(count)}>
        <SwitchRow label={text.safari.closeAllTabs} on={closeTabs} onToggle={setCloseTabs} />
      </Group>
      <Group>
        <button
          type="button"
          className="settings-row settings-action destructive"
          onClick={() => {
            clearHistory(timeframeStart(timeframe, Date.now()), closeTabs)
            back()
          }}
        >
          {text.safari.clearHistory}
        </button>
      </Group>
    </Page>
  )
}

/** Safari's search engine (owner 2026-11-07: the player picks; Google as an iPad's starts). */
function SearchEnginePage() {
  const text = useText()
  const engine = useSafari((state) => state.engine)
  return (
    <Page title={text.safari.searchEngine}>
      <Group>
        {SEARCH_ENGINES.map((choice) => (
          <CheckRow key={choice} label={engineName(choice)} on={engine === choice} onPick={() => setEngine(choice)} />
        ))}
      </Group>
    </Page>
  )
}

/** Date & Time: 24-Hour Time, as iOS's (owner 2026-10-28); off, every time WestPlay shows is 12-hour, with AM and
 * PM but in the sidebar. */
function DateTimePage() {
  const text = useText()
  const hours24 = useCabin((state) => state.hours24)
  const setHours24 = useCabin((state) => state.setHours24)
  return (
    <Page title={text.settings.dateTime}>
      <Group>
        <SwitchRow label={text.settings.hours24} on={hours24} onToggle={setHours24} />
      </Group>
    </Page>
  )
}

/** Light or Dark, each a little picture of the screen, and Automatic (iOS's Display & Brightness). */
function AppearancePage() {
  const text = useText()
  const mode = useCabin((state) => state.appearanceMode)
  const setMode = useCabin((state) => state.setAppearanceMode)
  const wanted = useWantedAppearance()
  // The Vehicle Bar: only on a screen that has one (the truck's own bar, beside WestPlay).
  const hasBar = useScreenProfile().oemStrip !== null
  const oemMode = useCabin((state) => state.oemMode)
  const chooseOemMode = useCabin((state) => state.chooseOemMode)
  const reduceTransparency = useCabin((state) => state.reduceTransparency)
  const setReduceTransparency = useCabin((state) => state.setReduceTransparency)
  const open = useSettings((state) => state.open)
  return (
    <Page title={text.settings.appearance}>
      <Group footer={text.settings.automaticFooter}>
        <div className="appearance-choices">
          {(['light', 'dark'] as const).map((appearance) => (
            <button
              key={appearance}
              type="button"
              className="appearance-choice"
              aria-pressed={wanted === appearance}
              onClick={() => setMode(appearance)}
            >
              <ScreenPicture appearance={appearance} />
              <span className="appearance-name">{text.settings[appearance]}</span>
              <span className={wanted === appearance ? 'settings-radio on' : 'settings-radio'}>
                {wanted === appearance && <CheckGlyph />}
              </span>
            </button>
          ))}
        </div>
        <SwitchRow
          label={text.settings.automatic}
          on={mode === 'auto'}
          // Off, it keeps what Automatic shows now.
          onToggle={(on) => setMode(on ? 'auto' : wanted)}
        />
      </Group>
      <Group header={text.settings.brightness}>
        <BrightnessSlider />
      </Group>
      <Group>
        <NavRow label={text.settings.textSize} onOpen={() => open('textSize')} />
        <SwitchRow
          label={text.settings.reduceTransparency}
          on={reduceTransparency}
          onToggle={setReduceTransparency}
        />
      </Group>
      {hasBar && (
        <Group footer={text.settings.vehicleBarFooter}>
          <SwitchRow
            label={text.settings.vehicleBar}
            on={oemMode === 'auto'}
            onToggle={(on) => chooseOemMode(on ? 'auto' : 'off')}
          />
        </Group>
      )}
    </Page>
  )
}

/**
 * The screen's brightness, as iOS's (Display & Brightness): a slider between a small and a large sun, dragged or
 * tapped, the screen following it at once. Its light is scaled by the host, for everything on the screen
 * (store.ts `brightness`).
 */
function BrightnessSlider() {
  const text = useText()
  const level = useCabin((state) => state.brightness)
  const setLevel = useCabin((state) => state.setBrightness)
  const track = useRef<HTMLDivElement>(null)
  const [held, setHeld] = useState(false)
  const follow = (event: PointerEvent) => {
    const box = track.current?.getBoundingClientRect()
    if (!box || box.width === 0) return
    setLevel(Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)))
  }
  const at = `${level * 100}%`
  return (
    <div className="text-size-row">
      <span className="brightness-sun">
        <SunGlyph />
      </span>
      <div
        ref={track}
        className={held ? 'text-size-track dragging' : 'text-size-track'}
        data-own-drag
        role="slider"
        aria-label={text.settings.brightness}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(level * 100)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          setHeld(true)
          follow(event)
        }}
        onPointerMove={(event) => held && follow(event)}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
      >
        <span className="text-size-line" />
        <span className="brightness-fill" style={{ width: at }} />
        <span className="text-size-thumb" style={{ left: at }} />
      </div>
      <span className="brightness-sun">
        <SunGlyph large />
      </span>
    </div>
  )
}

/**
 * The apps' text size, as iOS's Text Size (owner 2026-10-22): its own text at the size chosen, and a slider
 * of nine steps between a small and a large A, dragged or tapped (state/textSize.ts).
 */
function TextSizePage() {
  const text = useText()
  return (
    <Page title={text.settings.textSize}>
      <p className="text-size-about">{text.settings.textSizeAbout}</p>
      <Group>
        <TextSizeSlider />
      </Group>
    </Page>
  )
}

/** The slider: a line with a tick at each step and the thumb on the one chosen. Dragged, the thumb follows the
 * finger and the size changes at each step it passes; let go, it settles on the step. */
function TextSizeSlider() {
  const text = useText()
  const step = useCabin((state) => state.textSize)
  const setStep = useCabin((state) => state.setTextSize)
  const track = useRef<HTMLDivElement>(null)
  // Where along the track the finger is while it drags (0 to 1), `null` otherwise.
  const [held, setHeld] = useState<number | null>(null)
  const last = TEXT_SIZES.length - 1
  const follow = (event: PointerEvent) => {
    const box = track.current?.getBoundingClientRect()
    if (!box || box.width === 0) return
    const along = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width))
    setHeld(along)
    const nearest = Math.round(along * last)
    if (nearest !== step) setStep(nearest)
  }
  const at = (index: number) => `${(index / last) * 100}%`
  return (
    <div className="text-size-row">
      <span className="text-size-a small" aria-hidden>
        A
      </span>
      <div
        ref={track}
        className={held === null ? 'text-size-track' : 'text-size-track dragging'}
        data-own-drag
        role="slider"
        aria-label={text.settings.textSize}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={step}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          follow(event)
        }}
        onPointerMove={(event) => held !== null && follow(event)}
        onPointerUp={() => setHeld(null)}
        onPointerCancel={() => setHeld(null)}
      >
        <span className="text-size-line" />
        {TEXT_SIZES.map((_, index) => (
          <span key={index} className="text-size-tick" style={{ left: at(index) }} />
        ))}
        <span className="text-size-thumb" style={{ left: held === null ? at(step) : `${held * 100}%` }} />
      </div>
      <span className="text-size-a large" aria-hidden>
        A
      </span>
    </div>
  )
}

/** A little picture of the screen in an appearance: a wallpaper, the sidebar and the Dashboard's widgets. */
function ScreenPicture({ appearance }: { appearance: Appearance }) {
  return (
    <span className={`screen-picture ${appearance}`} aria-hidden>
      <span className="screen-picture-sidebar" />
      <span className="screen-picture-widget large" />
      <span className="screen-picture-widget" />
      <span className="screen-picture-widget" />
    </span>
  )
}

function WallpaperPage() {
  const text = useText()
  const wallpaperId = useCabin((state) => state.wallpaperId)
  const setWallpaper = useCabin((state) => state.setWallpaper)
  const wallpapers = useWallpapers()
  const { appearance } = useLook()
  const isZh = text.locale.toLowerCase().startsWith('zh')
  return (
    <Page title={text.settings.wallpaper}>
      <Group
        footer={
          isZh
            ? '建議比例 16:9（如 1920×1080 或 1280×720），支援靜態圖片與 MP4／WebM／GIF 動態桌布（全螢幕或暫停時會自動暫停以節省效能）。'
            : 'Recommended aspect ratio: 16:9 (e.g. 1920×1080 or 1280×720). Supports images and MP4 / WebM / GIF live wallpapers (auto-pauses when covered or paused).'
        }
      >
        <div className="wallpaper-choices">
          {wallpapers.map((wallpaper) => (
            <button
              key={wallpaper.id}
              type="button"
              className="wallpaper-choice"
              aria-pressed={wallpaper.id === wallpaperId}
              onClick={() => setWallpaper(wallpaper.id)}
            >
              <WallpaperThumbnail src={pickVariant(wallpaper, appearance).src} />
              <span className="wallpaper-name">{wallpaper.name}</span>
            </button>
          ))}
        </div>
      </Group>
    </Page>
  )
}

/** Thumbnails, each drawn once from its wallpaper: the files are up to 4000 px wide. */
const thumbnails = new Map<string, Promise<string>>()

function WallpaperThumbnail({ src }: { src: string }) {
  const video = isVideoWallpaper(src)
  const [thumbnail, setThumbnail] = useState<string | null>(null)
  useEffect(() => {
    if (video) return
    let current = true
    let made = thumbnails.get(src)
    if (!made) {
      made = prepareWallpaper(src, THUMBNAIL_WIDTH, (THUMBNAIL_WIDTH * 9) / 16).catch(() => src)
      thumbnails.set(src, made)
    }
    void made.then((url) => current && setThumbnail(url))
    return () => {
      current = false
    }
  }, [src, video])
  if (video) {
    return <video src={src} muted loop autoPlay playsInline preload="metadata" disablePictureInPicture />
  }
  return thumbnail ? <img src={thumbnail} alt="" /> : <span className="wallpaper-thumbnail-empty" />
}

/** Twice a thumbnail's width on the screen, so it stays sharp. */
const THUMBNAIL_WIDTH = 600

/** Which widgets the Dashboard shows (turn-by-turn always does while there's a route), and whether its map fills
 * it while driving (dashboard/idle.ts). */
function DashboardPage() {
  const text = useText()
  const isZh = text.locale.toLowerCase().startsWith('zh')
  const widgets = useCabin((state) => state.dashboardWidgets)
  const setWidget = useCabin((state) => state.setDashboardWidget)
  const layout = useCabin((state) => state.dashboardLayout)
  const setMapPreset = useCabin((state) => state.setMapPreset)
  const setMapPosition = useCabin((state) => state.setMapPosition)
  const setCardSize = useCabin((state) => state.setCardSize)
  const moveCard = useCabin((state) => state.moveCard)
  const setCardDetail = useCabin((state) => state.setCardDetail)
  const resetDashboardLayout = useCabin((state) => state.resetDashboardLayout)
  const mailBanner = useCabin((state) => state.mailBanner)
  const setMailBanner = useCabin((state) => state.setMailBanner)
  const mapGrows = useCabin((state) => state.mapGrows)
  const setMapGrows = useCabin((state) => state.setMapGrows)
  const mapSpeedZoom = useCabin((state) => state.mapSpeedZoom)
  const setMapSpeedZoom = useCabin((state) => state.setMapSpeedZoom)
  const mapPlayerNames = useCabin((state) => state.mapPlayerNames)
  const setMapPlayerNames = useCabin((state) => state.setMapPlayerNames)
  const mapSmartZoom = useCabin((state) => state.mapSmartZoom)
  const setMapSmartZoom = useCabin((state) => state.setMapSmartZoom)
  const targetFps = useCabin((state) => state.targetFps)
  const setTargetFps = useCabin((state) => state.setTargetFps)

  const names: Record<DashboardWidget, string> = {
    nowPlaying: text.nowPlaying,
    destination: text.destination,
    vehicle: text.markplay.settings.vehicleWidget,
    weather: text.apps.weather,
    messages: text.apps.messages,
  }
  const mapPresetLabels: Record<MapPreset, string> = {
    '4x4': isZh ? '預設 4×4' : 'Default 4×4',
    '3x4': isZh ? '半屏 3×4' : 'Half 3×4',
    '6x3': isZh ? '橫幅 6×3' : 'Wide 6×3',
    '6x4': isZh ? '滿屏 6×4' : 'Full 6×4',
  }
  const mapPosLabels: Record<MapPosition, string> = {
    left: isZh ? '靠左' : 'Left',
    right: isZh ? '靠右' : 'Right',
    top: isZh ? '上方' : 'Top',
    bottom: isZh ? '下方' : 'Bottom',
  }
  const sizeLabels: Record<WidgetSize, string> = {
    S: 'S',
    M: 'M',
    L: 'L',
    XL: 'XL',
  }
  const positions = availablePositions(layout.mapSize)
  const detailRows: { key: keyof CardDetailOptions; label: string }[] = [
    { key: 'nowPlayingControls', label: isZh ? '正在播放：播放控制鈕' : 'Now Playing: Playback Controls' },
    { key: 'nowPlayingArtist', label: isZh ? '正在播放：藝人名稱' : 'Now Playing: Artist Name' },
    { key: 'destinationProgress', label: isZh ? '目的地：卡車進度條' : 'Destination: Progress Bar' },
    { key: 'destinationDeadline', label: isZh ? '目的地：交貨期限／剩餘時間' : 'Destination: Deadline & ETA' },
    { key: 'vehicleFuelBar', label: isZh ? '車輛狀態：油量條' : 'Vehicle Status: Fuel Bar' },
    { key: 'vehicleEconomy', label: isZh ? '車輛狀態：平均油耗' : 'Vehicle Status: Fuel Economy' },
    { key: 'weatherLocation', label: isZh ? '天氣：所在城市' : 'Weather: Nearest City' },
    { key: 'messagesPreview', label: isZh ? '訊息：內文摘要' : 'Messages: Message Preview' },
  ]

  return (
    <Page title={text.settings.dashboard}>
      <Group
        header={isZh ? '地圖網格（6×4 自由桌面）' : 'Map Grid (6×4 Free Desktop)'}
        footer={
          isZh
            ? '導航轉彎提示會自動去背疊在地圖右上角，不額外佔用桌面格位。'
            : 'Turn-by-turn guidance floats transparently in the map’s top-right corner without taking extra grid slots.'
        }
      >
        <div className="settings-row settings-grid-row">
          <span className="settings-label">{isZh ? '地圖尺寸' : 'Map Size'}</span>
          <div className="settings-seg">
            {MAP_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`settings-seg-btn${layout.mapSize === preset ? ' on' : ''}`}
                onClick={() => setMapPreset(preset)}
              >
                {mapPresetLabels[preset]}
              </button>
            ))}
          </div>
        </div>
        {positions.length > 1 && (
          <div className="settings-row settings-grid-row">
            <span className="settings-label">{isZh ? '地圖位置' : 'Map Position'}</span>
            <div className="settings-seg">
              {positions.map((pos) => (
                <button
                  key={pos}
                  type="button"
                  className={`settings-seg-btn${layout.mapPosition === pos ? ' on' : ''}`}
                  onClick={() => setMapPosition(pos)}
                >
                  {mapPosLabels[pos]}
                </button>
              ))}
            </div>
          </div>
        )}
      </Group>

      <Group
        header={isZh ? '桌面小卡順序與尺寸（S 1×1 / M 2×1 / L 2×2 / XL 3×2）' : 'Widget Cards (S 1×1 / M 2×1 / L 2×2 / XL 3×2)'}
        footer={
          isZh
            ? 'S 小方塊可兩張並排；剩餘空間不足時會自動防破版縮放。'
            : 'Small (1×1) squares pair side by side; oversized cards scale down safely to prevent overlap.'
        }
      >
        {layout.order.map((widget, index) => (
          <div key={widget} className="settings-row settings-card-row">
            <div className="settings-card-main">
              <div className="settings-card-order">
                <button
                  type="button"
                  className="settings-order-btn"
                  aria-label="Move up"
                  disabled={index === 0}
                  onClick={() => moveCard(widget, -1)}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className="settings-order-btn"
                  aria-label="Move down"
                  disabled={index === layout.order.length - 1}
                  onClick={() => moveCard(widget, 1)}
                >
                  ▼
                </button>
              </div>
              <span className="settings-label">{names[widget]}</span>
            </div>
            <div className="settings-card-actions">
              <div className="settings-seg compact">
                {WIDGET_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`settings-seg-btn${layout.sizes[widget] === sz ? ' on' : ''}`}
                    onClick={() => setCardSize(widget, sz)}
                  >
                    {sizeLabels[sz]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                role="switch"
                aria-label={names[widget]}
                aria-checked={widgets[widget]}
                className={widgets[widget] ? 'settings-switch on' : 'settings-switch'}
                onClick={() => setWidget(widget, !widgets[widget])}
              >
                <span className="settings-switch-knob" />
              </button>
            </div>
          </div>
        ))}
      </Group>

      <Group header={isZh ? '小卡細項顯示' : 'Card Detail Options'}>
        {detailRows.map((item) => (
          <SwitchRow
            key={item.key}
            label={item.label}
            on={layout.details[item.key]}
            onToggle={(on) => setCardDetail(item.key, on)}
          />
        ))}
      </Group>

      <Group header={isZh ? '訊息通知' : 'Message Notifications'}>
        <SwitchRow
          label={isZh ? '收到新訊息時顯示頂部通知橫幅' : 'Show Top Banner on New Messages'}
          on={mailBanner}
          onToggle={setMailBanner}
        />
      </Group>

      <Group>
        <button type="button" className="settings-row settings-action" onClick={resetDashboardLayout}>
          {isZh ? '一鍵還原預設版面' : 'Reset Default Dashboard Layout'}
        </button>
      </Group>

      <Group footer={text.settings.mapWhileDrivingFooter}>
        <SwitchRow label={text.settings.mapWhileDriving} on={mapGrows} onToggle={setMapGrows} />
      </Group>
      <Group header={text.markplay.settings.mapSection} footer={text.markplay.settings.mapSpeedZoomFooter}>
        <SwitchRow label={text.markplay.settings.mapSpeedZoom} on={mapSpeedZoom} onToggle={setMapSpeedZoom} />
      </Group>
      <Group footer={text.markplay.settings.mapPlayerNamesFooter}>
        <SwitchRow label={text.markplay.settings.mapPlayerNames} on={mapPlayerNames} onToggle={setMapPlayerNames} />
      </Group>
      <Group footer={text.markplay.settings.mapSmartZoomFooter}>
        <SwitchRow label={text.markplay.settings.mapSmartZoom} on={mapSmartZoom} onToggle={setMapSmartZoom} />
      </Group>
      <Group header={text.markplay.settings.fpsSection} footer={text.markplay.settings.fpsFooter}>
        <CheckRow label={text.markplay.settings.fps60} on={targetFps === 60} onPick={() => setTargetFps(60)} />
        <CheckRow label={text.markplay.settings.fps30} on={targetFps === 30} onPick={() => setTargetFps(30)} />
      </Group>
    </Page>
  )
}

/** The album art on Now Playing and in Music. */
function NowPlayingPage() {
  const text = useText()
  const albumArt = useCabin((state) => state.albumArt)
  const setAlbumArt = useCabin((state) => state.setAlbumArt)
  return (
    <Page title={text.nowPlaying}>
      <Group>
        <SwitchRow label={text.settings.showAlbumArt} on={albumArt} onToggle={setAlbumArt} />
      </Group>
    </Page>
  )
}

/** Sound: the Equalizer (more of the sound's settings may come here). */
function SoundPage() {
  const text = useText()
  const open = useSettings((state) => state.open)
  const custom = useCabin((state) => state.equalizerCustom)
  return (
    <Page title={text.settings.sound}>
      <Group>
        <NavRow
          label={text.settings.equalizer}
          value={custom ? text.settings.custom : text.settings.recommended}
          onOpen={() => open('equalizer')}
        />
      </Group>
    </Page>
  )
}

/**
 * The players' tone, as iOS 27's AirPods Equalizer (owner 2026-10-22): Recommended (the speakers as tuned) or
 * Custom (the player's own curve, kept while Recommended plays); the track playing, to hear it by; and the
 * curve over its three bands, Low, Mid and High, each dragged up or down (one for every truck, ±6 dB).
 */
function EqualizerPage() {
  const text = useText()
  const custom = useCabin((state) => state.equalizerCustom)
  const curve = useCabin((state) => state.equalizer)
  const choose = useCabin((state) => state.chooseEqualizer)
  const reset = useCabin((state) => state.resetEqualizer)
  const flat = EQUALIZER_BANDS.every((band) => curve[band] === 0)
  // The music's spectrum, for the graph's waveform, while the page is open.
  useEffect(() => {
    if (!isInHost()) return
    postToHost({ type: 'spectrum', on: true })
    return () => postToHost({ type: 'spectrum', on: false })
  }, [])
  return (
    <Page title={text.settings.equalizer}>
      <Group footer={text.settings.equalizerFooter}>
        <CheckRow label={text.settings.recommended} on={!custom} onPick={() => choose(false)} />
        <CheckRow label={text.settings.custom} on={custom} onPick={() => choose(true)} />
      </Group>
      <Group>
        <TrackRow />
        {/* In a box of its own: the card's separator lines are drawn before its rows, which an svg can't take. */}
        <div>
          <EqualizerGraph />
        </div>
      </Group>
      <Group>
        <button type="button" className="settings-row settings-action" disabled={!custom || flat} onClick={reset}>
          {text.settings.resetEqualizer}
        </button>
      </Group>
    </Page>
  )
}

/** A row picked from those in its card, a blue tick on the one picked. */
function CheckRow({ label, on, onPick }: { label: string; on: boolean; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} className="settings-row" onClick={onPick}>
      <span className="settings-label">{label}</span>
      {on && (
        <span className="settings-check">
          <CheckGlyph />
        </span>
      )}
    </button>
  )
}

/** The track Now Playing shows (the Dashboard's), to hear the tone by: its cover, title and artist, and a
 * button to play or pause it; none, an empty cover and the button greyed. */
function TrackRow() {
  const text = useText()
  const track = useNowPlayingTrack()
  const albumArt = useCabin((state) => state.albumArt)
  const cover = albumArt ? (track?.artwork ?? null) : null
  return (
    <div className="eq-track">
      <span className="eq-track-art">{cover ? <img src={cover} alt="" /> : track && <NoteGlyph size={32} />}</span>
      <span className="eq-track-lines">
        {track && <span className="eq-track-title">{track.title}</span>}
        {track && <span className="eq-track-by">{track.by}</span>}
      </span>
      <button
        type="button"
        className="eq-track-play"
        aria-label={track?.playing ? text.pause : text.play}
        disabled={!track?.playPause}
        onClick={() => track?.playPause?.()}
      >
        {track?.playing ? <PauseGlyph size={34} /> : <PlayGlyph size={34} />}
      </button>
    </div>
  )
}

/** The graph's drawing, in its own units: its width and height, where the three bands stand across it, and
 * how high a band is from its dB (flat in the middle, ±EQUALIZER_MOST at the top and bottom margins). */
const GRAPH = { width: 600, height: 300, top: 24, bottom: 236 }
const BAND_AT: Record<keyof Equalizer, number> = { bass: 100, mid: 300, treble: 500 }
const heightOf = (db: number) =>
  (GRAPH.top + GRAPH.bottom) / 2 - (db / EQUALIZER_MOST) * ((GRAPH.bottom - GRAPH.top) / 2)

/**
 * The curve over the three bands (Low, Mid, High: each a dashed line down the graph, the middle one's column
 * shaded), as iOS draws it: the music's waveform along the middle and, Custom, a smooth line through each
 * band's point over it. A band follows the finger up and down anywhere in its third of the graph, in whole
 * dB; moving one picks Custom.
 */
function EqualizerGraph() {
  const text = useText()
  const custom = useCabin((state) => state.equalizerCustom)
  const curve = useCabin((state) => state.equalizer)
  const setBand = useCabin((state) => state.setEqualizerBand)
  const svg = useRef<SVGSVGElement>(null)
  const [dragging, setDragging] = useState<keyof Equalizer | null>(null)
  const inGraph = (event: PointerEvent) => {
    const matrix = svg.current?.getScreenCTM()?.inverse()
    if (!matrix) return null
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix)
  }
  const drag = (band: keyof Equalizer, event: PointerEvent) => {
    const at = inGraph(event)
    if (!at) return
    const middle = (GRAPH.top + GRAPH.bottom) / 2
    const db = Math.round(((middle - at.y) / ((GRAPH.bottom - GRAPH.top) / 2)) * EQUALIZER_MOST)
    const kept = Math.max(-EQUALIZER_MOST, Math.min(EQUALIZER_MOST, db))
    if (kept !== curve[band] || !custom) setBand(band, kept)
  }
  const shown = custom ? curve : { bass: 0, mid: 0, treble: 0 }
  const points: [number, number][] = [
    [0, heightOf(shown.bass)],
    ...EQUALIZER_BANDS.map((band): [number, number] => [BAND_AT[band], heightOf(shown[band])]),
    [GRAPH.width, heightOf(shown.treble)],
  ]
  const names: Record<keyof Equalizer, string> = {
    bass: text.settings.low,
    mid: text.settings.mid,
    treble: text.settings.high,
  }
  return (
    <svg
      ref={svg}
      className={dragging ? 'eq-graph dragging' : 'eq-graph'}
      viewBox={`0 0 ${GRAPH.width} ${GRAPH.height}`}
      role="group"
      aria-label={text.settings.equalizer}
      // Its own drags (the page's drag to scroll leaves them: shell/dragScroll.ts).
      data-own-drag
      onPointerDown={(event) => {
        const at = inGraph(event)
        if (!at) return
        const band: keyof Equalizer = at.x < GRAPH.width / 3 ? 'bass' : at.x < (2 * GRAPH.width) / 3 ? 'mid' : 'treble'
        event.currentTarget.setPointerCapture(event.pointerId)
        setDragging(band)
        drag(band, event)
      }}
      onPointerMove={(event) => dragging && drag(dragging, event)}
      onPointerUp={() => setDragging(null)}
      onPointerCancel={() => setDragging(null)}
    >
      <defs>
        <linearGradient id="eq-middle-column" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="eq-column-edge" />
          <stop offset="0.5" className="eq-column-middle" />
          <stop offset="1" className="eq-column-edge" />
        </linearGradient>
      </defs>
      <rect x={200} y={0} width={200} height={GRAPH.bottom + 14} fill="url(#eq-middle-column)" />
      {EQUALIZER_BANDS.map((band) => (
        <line key={band} className="eq-band-line" x1={BAND_AT[band]} x2={BAND_AT[band]} y1={8} y2={GRAPH.bottom + 6} />
      ))}
      <Waveform />
      {custom && (
        <>
          <path className="eq-curve" d={smoothThrough(points)} />
          {EQUALIZER_BANDS.map((band) => (
            <circle
              key={band}
              className={dragging === band ? 'eq-point dragged' : 'eq-point'}
              cx={BAND_AT[band]}
              cy={heightOf(curve[band])}
              r={14}
              role="slider"
              aria-label={names[band]}
              aria-valuemin={-EQUALIZER_MOST}
              aria-valuemax={EQUALIZER_MOST}
              aria-valuenow={curve[band]}
            />
          ))}
        </>
      )}
      {EQUALIZER_BANDS.map((band) => (
        <text key={band} className="eq-band-name" x={BAND_AT[band]} y={GRAPH.height - 16}>
          {names[band]}
        </text>
      ))}
    </svg>
  )
}

/** How many of the waveform's bars there are, and how far up and down from the middle the loudest reaches. */
const WAVEFORM = { bars: 48, reach: 84, thick: 6 }

/**
 * The music's waveform, as iOS draws it under the curve: a row of dots along the middle, each a part of the
 * music's spectrum (the lows on the left, the highs on the right, as the bands stand), growing up and down
 * with its loudness as it plays; stopped, or nothing playing, the dots at rest.
 */
function Waveform() {
  const bars = useLive((state) => state.spectrum)
  const step = (GRAPH.width - 2 * WAVEFORM.thick) / (WAVEFORM.bars - 1)
  return (
    <g className="eq-waveform">
      {Array.from({ length: WAVEFORM.bars }, (_, i) => {
        const loud = Math.min(1, Math.max(0, (bars[i] ?? 0) / 255))
        const tall = WAVEFORM.thick + loud * 2 * WAVEFORM.reach
        return (
          <rect
            key={i}
            x={WAVEFORM.thick / 2 + i * step}
            y={heightOf(0) - tall / 2}
            width={WAVEFORM.thick}
            height={tall}
            rx={WAVEFORM.thick / 2}
          />
        )
      })}
    </g>
  )
}

/** Job reward currency: Automatic (follows game profile `g_currency`) or manual selection (EUR, JPY, TWD, USD...). */
function CurrencyPage() {
  const text = useText()
  const isZh = text.locale.toLowerCase().startsWith('zh')
  const currency = useCabin((state) => state.currency)
  const setCurrency = useCabin((state) => state.setCurrency)
  const gameCurrencyInfo = useLive((state) => state.gameCurrencyInfo)
  return (
    <Page title={isZh ? '幣別' : 'Currency'}>
      <Group
        footer={
          isZh
            ? '「自動」會直接讀取遊戲與模組（含 Project Japan 等）的經濟設定檔幣別與匯率；也可在此手動固定指定幣別。'
            : 'Automatic reads the active currency and rate directly from your game profile and mods (economy_data.sii); or pick one manually.'
        }
      >
        {CURRENCY_SETTINGS.map((option) => (
          <CheckRow
            key={option}
            label={currencyOptionLabel(option, isZh, gameCurrencyInfo)}
            on={currency === option}
            onPick={() => setCurrency(option)}
          />
        ))}
      </Group>
    </Page>
  )
}

function CurrencyGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6.5v11M15 9.2c-.6-.9-1.7-1.4-3-1.4-1.7 0-3 .9-3 2.1 0 1.4 1.3 1.9 3 2.2 1.7.3 3 .8 3 2.2 0 1.3-1.3 2.2-3 2.2-1.4 0-2.5-.5-3.1-1.5" />
    </svg>
  )
}

/**
 * A page: its content scrolling under a bar that holds the back button and the page's title. On the list,
 * the title is large at the top of the content, and the bar's small one takes over once it scrolls under.
 * Content scrolled under the bar fades and blurs away, iOS 26's edge.
 */
function Page({ title, list = false, children }: { title: string; list?: boolean; children: ReactNode }) {
  const text = useText()
  const back = useSettings((state) => state.back)
  const [scrolled, setScrolled] = useState(false)
  const [largeTitleGone, setLargeTitleGone] = useState(false)
  return (
    <>
      <div
        className={list ? 'settings-scroll list' : 'settings-scroll'}
        onScroll={(event) => {
          const top = event.currentTarget.scrollTop
          setScrolled(top > 0)
          setLargeTitleGone(top > LARGE_TITLE_HEIGHT)
        }}
      >
        {list && <h1 className="settings-large-title">{title}</h1>}
        {children}
      </div>
      <header className={scrolled ? 'settings-bar scrolled' : 'settings-bar'}>
        {!list && (
          <button type="button" className="settings-back" aria-label={text.settings.back} onClick={back}>
            <ChevronGlyph back />
          </button>
        )}
        <div className={!list || largeTitleGone ? 'settings-bar-title shown' : 'settings-bar-title'}>{title}</div>
      </header>
    </>
  )
}

/** How far the list scrolls before its large title is under the bar (settings.css: .settings-large-title). */
const LARGE_TITLE_HEIGHT = 56

function Group({ header, footer, children }: { header?: string; footer?: string; children: ReactNode }) {
  return (
    <div className="settings-group">
      {header && <h2 className="settings-group-header">{header}</h2>}
      <div className="settings-card">{children}</div>
      {footer && <p className="settings-group-footer">{footer}</p>}
    </div>
  )
}

interface RowLabel {
  label: string
  /** A coloured tile with a white glyph before the label (rows on the list have one). */
  tile?: string
  icon?: ReactNode
}

function RowStart({ label, tile, icon }: RowLabel) {
  return (
    <>
      {tile && (
        <span className="settings-tile" style={{ background: tile } as CSSProperties}>
          {icon}
        </span>
      )}
      <span className="settings-label">{label}</span>
    </>
  )
}

/** A row that opens a page: its value in grey, and a chevron. */
function NavRow({ value, onOpen, ...start }: RowLabel & { value?: string; onOpen: () => void }) {
  return (
    <button type="button" className={start.tile ? 'settings-row with-tile' : 'settings-row'} onClick={onOpen}>
      <RowStart {...start} />
      {value && <span className="settings-value">{value}</span>}
      <span className="settings-chevron">
        <ChevronGlyph />
      </span>
    </button>
  )
}

/** A row with a switch; the whole row flips it (a big target on a truck's screen). */
function SwitchRow({ on, onToggle, ...start }: RowLabel & { on: boolean; onToggle: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className={start.tile ? 'settings-row with-tile' : 'settings-row'}
      onClick={() => onToggle(!on)}
    >
      <RowStart {...start} />
      <span className={on ? 'apple-switch on' : 'apple-switch'} aria-hidden>
        <span className="apple-switch-thumb" />
      </span>
    </button>
  )
}
