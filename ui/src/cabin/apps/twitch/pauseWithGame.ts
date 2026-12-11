import type { TwitchState } from '../../../shared/host'
import { type MusicPlayer, pauseMusicWithGame } from '../musicWithGame'
import { command, setVolume, useTwitch } from './twitch'

function isPlaying(state: TwitchState | null): boolean {
  return state !== null && Boolean(state.channel) && (state.playing || state.buffering)
}

/** Twitch as one of the cab's players (`oneAtATime.ts`, `keybinds.ts`, `musicWithGame.ts`). */
export const twitchPlayer: MusicPlayer = {
  name: 'twitch',
  playingHere: () => isPlaying(useTwitch.getState().state),
  pauseHere: () => command({ action: 'pause' }),
  resumeHere: () => command({ action: 'play' }),
  volume: () => {
    const { volume, muted } = useTwitch.getState()
    return muted ? 0 : volume / 100
  },
  sendVolume: (share) => command({ action: 'volume', percent: Math.round(share * 100) }),
  setVolume: (share) => setVolume(share * 100),
  subscribe: (changed) =>
    useTwitch.subscribe((twitch, before) => changed(isPlaying(twitch.state) && !isPlaying(before.state))),
}

/** Pauses Twitch when the game pauses/tabs out or truck electrics turn off, and resumes after. */
export function pauseTwitchWithGame(): () => void {
  return pauseMusicWithGame(twitchPlayer)
}
