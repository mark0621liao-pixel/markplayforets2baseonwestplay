import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  isInHost,
  postToHost,
  type TwitchAccount,
  type TwitchAnswer,
  type TwitchCommand,
  type TwitchLanguage,
  type TwitchQuality,
  type TwitchState,
  type TwitchStream,
} from '../../../shared/host'
import { whenTransitionEnds } from '../../state/launch'
import {
  nativeTwitchLanguageName,
  resolveTwitchLanguage,
  SUPPORTED_TWITCH_LANGUAGES,
  twitchLanguageChoices,
  twitchLanguageForLocale,
  type TwitchLanguageChoice,
} from './language'

export type TwitchTab = 'following' | 'live' | 'search'

export {
  nativeTwitchLanguageName,
  resolveTwitchLanguage,
  SUPPORTED_TWITCH_LANGUAGES,
  twitchLanguageChoices,
  twitchLanguageForLocale,
  type TwitchLanguageChoice,
}

export const TWITCH_QUALITIES: TwitchQuality[] = ['auto', 'chunked', '1080p60', '720p60', '480p30', '360p30']

interface TwitchStore {
  /** Playback state reported by `twitch.rs` (`null` when not running). */
  state: TwitchState | null
  /** Account sign-in state reported by `twitch.rs`. */
  account: TwitchAccount | null
  /** Whether the Twitch sign-in window is open on the desktop. */
  signingIn: boolean
  /** Stream currently loaded / watching. */
  current: TwitchStream | null
  /** Fullscreen player overlay is open. */
  open: boolean
  /** Player was left open when switching to another cabin screen: reopen on return. */
  returnToPlayer: boolean
  /** Briefly hold sidebar visible when returning onto an already-playing stream. */
  holdSidebar: boolean
  /** Active browse tab. */
  tab: TwitchTab
  /** Cached feeds. */
  following: TwitchStream[] | null
  live: TwitchStream[] | null
  searchResults: TwitchStream[] | null
  searchQuery: string
  loading: boolean
  failed: boolean
  /** Persisted user preferences. */
  volume: number
  muted: boolean
  quality: TwitchQuality
  /** Preferred language filter for Top Live (`AUTO` follows active UI language, or an explicit Twitch code). */
  language: TwitchLanguageChoice
  /** Right-side live chat drawer toggle (defaults to fullscreen video without chat). */
  chatOpen: boolean
  recentSearches: string[]
}

const RECENT_SEARCHES_LIMIT = 6

const PREVIEW_STREAMS: TwitchStream[] = [
  {
    login: 'scssoftware',
    name: 'SCS Software',
    title: 'Euro Truck Simulator 2 — Nordic Horizons & Convoy Drive!',
    game: 'Euro Truck Simulator 2',
    viewers: 4820,
    thumbnail: null,
    avatar: null,
    live: true,
  },
  {
    login: 'truckersmp_official',
    name: 'TruckersMP',
    title: 'Calais - Duisburg Live Traffic & Event Convoy',
    game: 'Euro Truck Simulator 2',
    viewers: 2150,
    thumbnail: null,
    avatar: null,
    live: true,
  },
  {
    login: 'lofigirl',
    name: 'Lofi Girl',
    title: 'lofi hip hop radio — beats to drive / relax to',
    game: 'Music',
    viewers: 18400,
    thumbnail: null,
    avatar: null,
    live: true,
  },
]

export const useTwitch = create<TwitchStore>()(
  persist(
    (): TwitchStore => ({
      state: null,
      account: null,
      signingIn: false,
      current: null,
      open: false,
      returnToPlayer: false,
      holdSidebar: false,
      tab: 'live',
      following: null,
      live: null,
      searchResults: null,
      searchQuery: '',
      loading: false,
      failed: false,
      volume: 80,
      muted: false,
      quality: 'auto',
      language: 'AUTO',
      chatOpen: false,
      recentSearches: [],
    }),
    {
      name: 'markplay.twitch',
      version: 4,
      storage: createJSONStorage(() => localStorage),
      migrate: (persisted, version) => {
        const state = (persisted as Partial<TwitchStore> | null) ?? {}
        // Earlier versions hardcoded `language: 'ZH'` as default; migrate to `'AUTO'` so every user gets their own language.
        if (version < 4) {
          return { ...state, language: 'AUTO' as TwitchLanguageChoice } as TwitchStore
        }
        return state as TwitchStore
      },
      partialize: (state) => ({
        volume: state.volume,
        muted: state.muted,
        quality: state.quality,
        language: state.language,
        chatOpen: state.chatOpen,
        recentSearches: state.recentSearches,
      }),
    },
  ),
)

let nextQueryId = 1
const pendingQueries = new Map<number, { kind: 'following' | 'live' | 'search'; timer: ReturnType<typeof setTimeout> }>()
let shows = 0

/** Sends a command to the native Twitch WebView2 host engine. */
export function command(cmd: TwitchCommand): void {
  if (cmd.action === 'show') shows++
  postToHost({ type: 'twitch', command: cmd })
}

/** Ensures the background Twitch WebView2 is started so account status & feeds are ready. */
export function startTwitch(): void {
  if (isInHost()) {
    command({ action: 'start' })
  } else if (useTwitch.getState().account === null) {
    useTwitch.setState({ account: { signedIn: false, name: null, avatar: null } })
  }
}

export function setTab(tab: TwitchTab, locale = 'en-US'): void {
  useTwitch.setState({ tab, failed: false })
  if (tab === 'following') {
    const cur = useTwitch.getState().following
    loadFeed('following', !cur || cur.length === 0, locale)
  } else if (tab === 'live') {
    loadFeed('live', false, locale)
  }
}

export function setLanguage(language: TwitchLanguage, locale = 'en-US'): void {
  const currentResolved = resolveTwitchLanguage(useTwitch.getState().language, locale)
  if (currentResolved === language && useTwitch.getState().live !== null) return
  const nextChoice: TwitchLanguageChoice = language === twitchLanguageForLocale(locale) ? 'AUTO' : language
  useTwitch.setState({ language: nextChoice, live: null, failed: false })
  loadFeed('live', true, locale)
}

export function loadFeed(which: 'following' | 'live', force = false, locale = 'en-US'): void {
  const store = useTwitch.getState()
  if (!force) {
    if (which === 'following' && store.following !== null) return
    if (which === 'live' && store.live !== null) return
  }
  if (!isInHost()) {
    const items = which === 'following' ? (store.account?.signedIn ? PREVIEW_STREAMS.slice(0, 2) : []) : PREVIEW_STREAMS
    useTwitch.setState({
      loading: false,
      failed: false,
      ...(which === 'following' ? { following: items } : { live: items }),
    })
    return
  }
  const id = nextQueryId++
  useTwitch.setState({ loading: true, failed: false })
  const timer = setTimeout(() => {
    if (!pendingQueries.delete(id)) return
    useTwitch.setState({ loading: false, failed: true })
  }, 12_000)
  pendingQueries.set(id, { kind: which, timer })
  const effectiveLang = resolveTwitchLanguage(store.language, locale)
  command(which === 'live' ? { action: 'feed', id, which, language: effectiveLang } : { action: 'feed', id, which })
}

export function searchChannels(rawQuery: string): void {
  const query = rawQuery.trim()
  if (!query) {
    useTwitch.setState({ searchQuery: '', searchResults: null, loading: false, failed: false })
    return
  }
  useTwitch.setState((store) => ({
    tab: 'search',
    searchQuery: query,
    loading: true,
    failed: false,
    recentSearches: [
      query,
      ...store.recentSearches.filter((item) => item.toLocaleLowerCase() !== query.toLocaleLowerCase()),
    ].slice(0, RECENT_SEARCHES_LIMIT),
  }))

  if (!isInHost()) {
    const lower = query.toLocaleLowerCase()
    const matches = PREVIEW_STREAMS.filter(
      (s) =>
        s.name.toLocaleLowerCase().includes(lower) ||
        s.login.toLocaleLowerCase().includes(lower) ||
        s.title.toLocaleLowerCase().includes(lower) ||
        s.game.toLocaleLowerCase().includes(lower),
    )
    useTwitch.setState({ searchResults: matches, loading: false, failed: false })
    return
  }

  const id = nextQueryId++
  const timer = setTimeout(() => {
    if (!pendingQueries.delete(id)) return
    useTwitch.setState({ loading: false, failed: true })
  }, 12_000)
  pendingQueries.set(id, { kind: 'search', timer })
  command({ action: 'search', id, query })
}

export function clearRecentSearches(): void {
  useTwitch.setState({ recentSearches: [] })
}

/** Starts watching a live channel in fullscreen CarPlay mode. */
export function playStream(stream: TwitchStream): void {
  const { volume, muted, quality } = useTwitch.getState()
  useTwitch.setState({ current: stream, open: true, returnToPlayer: false, holdSidebar: false })
  command({ action: 'load', channel: stream.login })
  command({ action: 'volume', percent: muted ? 0 : Math.round(volume) })
  command({ action: 'quality', quality })
  if (!isInHost()) {
    useTwitch.setState({
      state: {
        channel: stream.login,
        playing: true,
        buffering: false,
        volume: muted ? 0 : volume / 100,
        muted,
      },
    })
  }
}

/** Reopens the fullscreen player for the currently playing stream. */
export function reopenPlayer(hold = false): void {
  if (useTwitch.getState().current) {
    useTwitch.setState({ open: true, returnToPlayer: false, holdSidebar: hold })
  }
}

/** Closes the fullscreen overlay while keeping stream audio playing in the background. */
export function closePlayer(): void {
  useTwitch.setState({ open: false, returnToPlayer: false, holdSidebar: false })
  command({ action: 'hide' })
}

/** Leaves fullscreen when navigating to another screen; reopens when returning to Twitch. */
export function leavePlayer(): void {
  useTwitch.setState({
    open: false,
    returnToPlayer: useTwitch.getState().current !== null,
    holdSidebar: false,
  })
  const placed = shows
  whenTransitionEnds(() => {
    if (shows === placed && !useTwitch.getState().open) command({ action: 'hide' })
  })
}

/** Stops stream playback completely and returns the background player to idle. */
export function stopStream(): void {
  command({ action: 'stop' })
  command({ action: 'hide' })
  useTwitch.setState({
    current: null,
    open: false,
    returnToPlayer: false,
    holdSidebar: false,
    state: null,
  })
}

export function togglePlayPause(): void {
  const state = useTwitch.getState().state
  const isPlaying = state ? state.playing || state.buffering : true
  command({ action: isPlaying ? 'pause' : 'play' })
  if (state) {
    useTwitch.setState({ state: { ...state, playing: !isPlaying, buffering: false } })
  }
}

export function reloadStream(): void {
  command({ action: 'reload' })
}

export function setVolume(percent: number): void {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const muted = clamped === 0
  useTwitch.setState({ volume: clamped > 0 ? clamped : useTwitch.getState().volume, muted })
  command({ action: 'volume', percent: clamped })
  if (!isInHost()) {
    const state = useTwitch.getState().state
    if (state) useTwitch.setState({ state: { ...state, volume: clamped / 100, muted } })
  }
}

export function toggleMute(): void {
  const { muted, volume } = useTwitch.getState()
  const nextMuted = !muted
  useTwitch.setState({ muted: nextMuted })
  command({ action: 'volume', percent: nextMuted ? 0 : Math.round(volume) })
  if (!isInHost()) {
    const state = useTwitch.getState().state
    if (state) useTwitch.setState({ state: { ...state, muted: nextMuted, volume: nextMuted ? 0 : volume / 100 } })
  }
}

export function setQuality(quality: TwitchQuality): void {
  useTwitch.setState({ quality })
  command({ action: 'quality', quality })
}

export function toggleChat(): void {
  useTwitch.setState((store) => ({ chatOpen: !store.chatOpen }))
}

export function signIn(): void {
  command({ action: 'signIn' })
  if (!isInHost()) {
    useTwitch.setState({ account: { signedIn: true, name: 'MarkDriver', avatar: null }, following: null })
    if (useTwitch.getState().tab === 'following') loadFeed('following', true)
  }
}

export function signOut(): void {
  command({ action: 'signOut' })
  useTwitch.setState({ account: { signedIn: false, name: null, avatar: null }, following: null })
}

/** Receives `{"type":"twitch","state":...}` from the host. */
export function receiveTwitchState(state: TwitchState | null): void {
  useTwitch.setState({ state })
}

/** Receives `{"type":"twitchAccount",...}` from the host. */
export function receiveTwitchAccount(account: TwitchAccount): void {
  const before = useTwitch.getState().account
  useTwitch.setState({ account })
  if (before?.signedIn !== account.signedIn) {
    useTwitch.setState({ following: null })
    if (useTwitch.getState().tab === 'following' && account.signedIn) {
      loadFeed('following', true)
    }
  }
}

/** Receives `{"type":"twitchSignIn","open":...}` from the host. */
export function receiveTwitchSignIn(open: boolean): void {
  useTwitch.setState({ signingIn: open })
}

/** Receives `{"type":"twitchAnswer",...}` from the host. */
export function receiveTwitchAnswer(answer: TwitchAnswer): void {
  const pending = pendingQueries.get(answer.id)
  if (!pending) return
  clearTimeout(pending.timer)
  pendingQueries.delete(answer.id)
  if (answer.failed) {
    useTwitch.setState({ loading: false, failed: true })
    return
  }
  if (pending.kind === 'following') {
    useTwitch.setState({ following: answer.streams, loading: false, failed: false })
  } else if (pending.kind === 'live') {
    useTwitch.setState({ live: answer.streams, loading: false, failed: false })
  } else {
    useTwitch.setState({ searchResults: answer.streams, loading: false, failed: false })
  }
}

/** Runs `place` now and whenever the `.carplay` area or window resizes. */
export function followTwitchArea(place: () => void): () => void {
  place()
  const area = document.querySelector('.carplay')
  const observer = area ? new ResizeObserver(place) : null
  if (area && observer) observer.observe(area)
  window.addEventListener('resize', place)
  return () => {
    observer?.disconnect()
    window.removeEventListener('resize', place)
  }
}

/** Formats viewer counts cleanly (`12340` -> `12.3K`, `850` -> `850`). */
export function formatViewers(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`
  if (count >= 1_000) return `${(count / 1_000).toFixed(count >= 10_000 ? 0 : 1)}K`
  return String(Math.max(0, Math.round(count)))
}
