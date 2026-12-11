import { create } from 'zustand'
import { isInHost, postToHost, type SafariCommand } from '../../../shared/host'

const IN_HOST = typeof window !== 'undefined' && isInHost()
function send(command: SafariCommand): void {
  if (IN_HOST) postToHost({ type: 'safari', command })
}

/** Reserved WebView2 tab id for the dedicated Twitch app (below host OPENED_FROM = 2^30). */
export const TWITCH_TAB = 900_000
export const TWITCH_HOME = 'https://www.twitch.tv'

interface TwitchState {
  /** Currently displayed tab id (normally `TWITCH_TAB`, or an OAuth popup opened by it). */
  activeTab: number
  /** Current URL requested for `activeTab`. */
  url: string
  /** Stack of popup tab ids opened from Twitch. */
  popups: number[]
}

export const useTwitch = create<TwitchState>()(() => ({
  activeTab: TWITCH_TAB,
  url: TWITCH_HOME,
  popups: [],
}))

const ownedTabs = new Set<number>([TWITCH_TAB])

export function isTwitchTab(id: number): boolean {
  return ownedTabs.has(id)
}

export function twitchOpenedPopup(id: number): void {
  ownedTabs.add(id)
  useTwitch.setState((state) => ({
    activeTab: id,
    popups: [...state.popups, id],
  }))
}

export function twitchClosedTab(id: number): void {
  if (id === TWITCH_TAB) return
  ownedTabs.delete(id)
  send({ action: 'close', tab: id })
  useTwitch.setState((state) => {
    const popups = state.popups.filter((tab) => tab !== id)
    return {
      popups,
      activeTab: state.activeTab === id ? (popups.at(-1) ?? TWITCH_TAB) : state.activeTab,
    }
  })
}

export function twitchGoHome(): void {
  const state = useTwitch.getState()
  for (const popup of state.popups) {
    ownedTabs.delete(popup)
    send({ action: 'close', tab: popup })
  }
  useTwitch.setState({ activeTab: TWITCH_TAB, url: TWITCH_HOME, popups: [] })
  send({ action: 'open', tab: TWITCH_TAB, url: TWITCH_HOME })
}

export function twitchBack(): void {
  send({ action: 'back', tab: useTwitch.getState().activeTab })
}

export function twitchForward(): void {
  send({ action: 'forward', tab: useTwitch.getState().activeTab })
}

export function twitchReloadOrStop(loading: boolean): void {
  send({ action: loading ? 'stop' : 'reload', tab: useTwitch.getState().activeTab })
}

export function twitchExitFullScreen(): void {
  send({ action: 'exitFullScreen', tab: useTwitch.getState().activeTab })
}
