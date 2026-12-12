import { useEffect, useRef, useState } from 'react'
import { isInHost, type TwitchQuality } from '../../../shared/host'
import { useCabin } from '../../state/store'
import { useText } from '../../state/text'
import { type ChatMessage, type ChatStatus, connectTwitchChat } from './chat'
import {
  closePlayer,
  command,
  followTwitchArea,
  formatViewers,
  leavePlayer,
  reloadStream,
  setQuality,
  setVolume,
  stopStream,
  toggleChat,
  toggleMute,
  togglePlayPause,
  TWITCH_QUALITIES,
  useTwitch,
} from './twitch'

const CONTROLS_MS = 3500
const CHAT_MAX_MESSAGES = 80

/**
 * Native fullscreen Twitch player overlay, mounted inside `Shell.tsx` beside YouTube's `<Player />`.
 * The video itself is rendered by the hidden desktop Twitch WebView2 placed underneath `.carplay`.
 * Defaults to 100% fullscreen video; toggling Chat shrinks the video rect to the left and opens
 * a compact right-hand live IRC chat drawer aligned to the exact pixel.
 */
export function TwitchPlayer() {
  const open = useTwitch((store) => store.open)
  const route = useCabin((state) => state.navigation.route)
  const handedOver = useCabin((state) => state.truckScreen)

  useEffect(() => {
    if (open && (handedOver || route.kind !== 'app' || route.app !== 'twitch')) {
      leavePlayer()
    }
  }, [open, route, handedOver])

  return open ? <OpenTwitchPlayer /> : null
}

function OpenTwitchPlayer() {
  const text = useText()
  const w = text.markplay.twitch
  const current = useTwitch((store) => store.current)
  const state = useTwitch((store) => store.state)
  const volume = useTwitch((store) => store.volume)
  const muted = useTwitch((store) => store.muted)
  const quality = useTwitch((store) => store.quality)
  const chatOpen = useTwitch((store) => store.chatOpen)

  const [controls, setControls] = useState(true)
  const [qualityMenu, setQualityMenu] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const touched = useRef(0)

  const channel = current?.login?.toLowerCase() ?? null
  const mine = state !== null && channel !== null && state.channel?.toLowerCase() === channel
  const [startedChannel, setStartedChannel] = useState<string | null>(null)
  if (mine && state && state.playing && startedChannel !== channel) {
    setStartedChannel(channel)
  }
  const playing = mine && state ? state.playing : false
  const buffering = mine && state !== null && startedChannel === channel && state.buffering

  // Position the offscreen Twitch WebView2 directly to `.tw-stage`'s exact on-screen box
  // (automatically matches CSS scaling, sidebar, and chat drawer width with zero gap or overlap).
  useEffect(() => {
    const place = () => {
      const rect = stageRef.current?.getBoundingClientRect() ?? document.querySelector('.carplay')?.getBoundingClientRect()
      if (!rect || rect.width < 16 || rect.height < 16) return
      const scale = window.devicePixelRatio || 1
      command({
        action: 'show',
        x: Math.round(rect.left * scale),
        y: Math.round(rect.top * scale),
        width: Math.round(rect.width * scale),
        height: Math.round(rect.height * scale),
      })
    }
    const raf = requestAnimationFrame(place)
    const stageEl = stageRef.current
    const stageObserver = stageEl ? new ResizeObserver(place) : null
    if (stageEl && stageObserver) stageObserver.observe(stageEl)
    const stopArea = followTwitchArea(place)
    return () => {
      cancelAnimationFrame(raf)
      stageObserver?.disconnect()
      stopArea()
    }
  }, [chatOpen])

  const touch = () => {
    touched.current = performance.now()
    setControls(true)
  }

  useEffect(() => {
    if (!controls || !playing || qualityMenu) return
    const timer = setTimeout(() => setControls(false), CONTROLS_MS)
    return () => clearTimeout(timer)
  }, [controls, playing, qualityMenu])

  if (!current) return null
  const showCover = startedChannel !== channel && isInHost()
  const shownVolume = muted ? 0 : volume

  const qualityLabel = (q: TwitchQuality): string => {
    if (q === 'auto') return w.qualityAuto
    if (q === 'chunked') return w.qualitySource
    return q
  }

  return (
    <div className={`tw-player${controls ? ' controls' : ''}${chatOpen ? ' chat-open' : ''}`}>
      <div
        ref={stageRef}
        className="tw-stage"
        onPointerDown={(event) => {
          if (event.target !== event.currentTarget) return
          if (qualityMenu) {
            setQualityMenu(false)
            touch()
            return
          }
          if (controls && playing && performance.now() - touched.current > 300) {
            setControls(false)
          } else {
            touch()
          }
        }}
        onPointerMove={() => controls && touch()}
      >
        {!isInHost() && (
          <div className="tw-preview-backdrop" aria-hidden>
            <span className="tw-preview-badge">{w.liveBadge}</span>
            <strong>{current.name}</strong>
            <span>{current.title}</span>
          </div>
        )}

        {showCover && (
          <div className="tw-cover">
            {current.thumbnail && <img src={current.thumbnail} alt="" />}
            <div className="tw-spinner" role="progressbar" />
          </div>
        )}

        {buffering && <div className="tw-spinner floating" role="progressbar" />}

        <div className="tw-player-top">
          <button
            type="button"
            className="glass clear no-lens tw-ctrl-round"
            aria-label={w.back}
            onClick={() => {
              touch()
              closePlayer()
            }}
          >
            <BackIcon />
          </button>

          <div className="tw-player-meta">
            {current.avatar && <img className="tw-player-avatar" src={current.avatar} alt="" />}
            <div className="tw-player-info">
              <div className="tw-player-headline">
                <span className="tw-live-pill">{w.liveBadge}</span>
                <span className="tw-player-channel">{current.name}</span>
                {current.viewers > 0 && (
                  <span className="tw-player-viewers">{w.viewers(formatViewers(current.viewers))}</span>
                )}
              </div>
              {current.title && <div className="tw-player-title">{current.title}</div>}
            </div>
          </div>

          <div className="tw-player-top-actions">
            <button
              type="button"
              className={`glass clear no-lens tw-ctrl-pill${chatOpen ? ' active' : ''}`}
              aria-pressed={chatOpen}
              onClick={() => {
                touch()
                toggleChat()
              }}
            >
              <ChatIcon />
              <span>{w.chat}</span>
            </button>
            <button
              type="button"
              className="glass clear no-lens tw-ctrl-round danger"
              aria-label={w.stop}
              onClick={stopStream}
            >
              <StopIcon />
            </button>
          </div>
        </div>

        <div className="tw-player-bottom">
          <div className="tw-player-left-ctrls">
            <button
              type="button"
              className="glass clear no-lens tw-ctrl-round primary"
              aria-label={playing ? w.pause : w.play}
              onClick={() => {
                touch()
                togglePlayPause()
              }}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>

            <button
              type="button"
              className="glass clear no-lens tw-ctrl-round"
              aria-label={w.reload}
              onClick={() => {
                touch()
                reloadStream()
              }}
            >
              <ReloadIcon />
            </button>

            <div className="tw-quality-wrap">
              <button
                type="button"
                className={`glass clear no-lens tw-ctrl-pill${qualityMenu ? ' active' : ''}`}
                aria-expanded={qualityMenu}
                onClick={() => {
                  touch()
                  setQualityMenu((v) => !v)
                }}
              >
                <span>{qualityLabel(quality)}</span>
              </button>
              {qualityMenu && (
                <div className="tw-quality-menu" role="menu">
                  {TWITCH_QUALITIES.map((q) => (
                    <button
                      key={q}
                      type="button"
                      role="menuitemradio"
                      aria-checked={quality === q}
                      className={`tw-quality-option${quality === q ? ' selected' : ''}`}
                      onClick={() => {
                        setQuality(q)
                        setQualityMenu(false)
                        touch()
                      }}
                    >
                      <span>{qualityLabel(q)}</span>
                      {quality === q && <span className="tw-check">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="glass clear no-lens tw-volume-pill">
            <button
              type="button"
              className="tw-vol-btn"
              aria-label={muted ? w.unmute : w.mute}
              onClick={() => {
                touch()
                toggleMute()
              }}
            >
              <VolumeIcon muted={muted || shownVolume === 0} />
            </button>
            <input
              type="range"
              className="tw-vol-slider"
              aria-label={w.volume}
              min={0}
              max={100}
              value={shownVolume}
              onChange={(event) => {
                touch()
                setVolume(Number(event.target.value))
              }}
            />
          </div>
        </div>
      </div>

      {chatOpen && (
        <TwitchChatDrawer channel={current.login} onClose={toggleChat} />
      )}
    </div>
  )
}

function TwitchChatDrawer({
  channel,
  onClose,
}: {
  channel: string
  onClose(): void
}) {
  const text = useText()
  const w = text.markplay.twitch
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [status, setStatus] = useState<ChatStatus>('connecting')
  const [pinned, setPinned] = useState(true)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMessages([])
    setStatus('connecting')
    setPinned(true)
    const conn = connectTwitchChat(
      channel,
      (msg) => {
        setMessages((prev) => {
          const next = [...prev, msg]
          return next.length > CHAT_MAX_MESSAGES ? next.slice(next.length - CHAT_MAX_MESSAGES) : next
        })
      },
      setStatus,
    )
    return () => conn.close()
  }, [channel])

  useEffect(() => {
    if (!pinned || !listRef.current) return
    listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, pinned])

  const handleScroll = () => {
    const el = listRef.current
    if (!el) return
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 36
    setPinned(nearBottom)
  }

  return (
    <aside className="tw-chat-drawer" aria-label={w.chat}>
      <header className="tw-chat-header">
        <div className="tw-chat-heading">
          <span className={`tw-chat-dot ${status}`} aria-hidden />
          <span className="tw-chat-title">
            {status === 'connected' ? w.chatConnected : w.chatConnecting}
          </span>
        </div>
        <button type="button" className="tw-chat-close" aria-label={text.close} onClick={onClose}>
          <CloseIcon />
        </button>
      </header>

      <div ref={listRef} className="tw-chat-list" onScroll={handleScroll}>
        {messages.length === 0 ? (
          <div className="tw-chat-empty">
            {status === 'connected' ? w.chatEmpty : w.chatConnecting}
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="tw-chat-row">
              {msg.badges.map((badge) => (
                <span key={badge} className={`tw-badge ${badge}`}>
                  {badge === 'broadcaster' ? 'LIVE' : badge === 'moderator' ? 'MOD' : badge === 'vip' ? 'VIP' : 'SUB'}
                </span>
              ))}
              <span className="tw-chat-user" style={{ color: msg.color }}>
                {msg.user}
              </span>
              <span className="tw-chat-sep">: </span>
              <span className="tw-chat-text">{msg.text}</span>
            </div>
          ))
        )}
      </div>

      {!pinned && (
        <button
          type="button"
          className="tw-chat-jump"
          onClick={() => {
            setPinned(true)
            if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
          }}
        >
          ↓ {w.chatLatest}
        </button>
      )}
    </aside>
  )
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden>
      <path d="M8 5.5v13l11-6.5-11-6.5z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden>
      <rect x="6" y="5" width="4.5" height="14" rx="1.4" />
      <rect x="13.5" y="5" width="4.5" height="14" rx="1.4" />
    </svg>
  )
}

function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
      <rect x="5" y="5" width="14" height="14" rx="2.5" />
    </svg>
  )
}

function ReloadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  )
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function VolumeIcon({ muted }: { muted: boolean }) {
  return muted ? (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M22 9l-6 6M16 9l6 6" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  )
}
