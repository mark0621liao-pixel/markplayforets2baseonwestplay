import { useEffect, useRef, useState } from 'react'
import type { TwitchLanguage, TwitchStream } from '../../../shared/host'
import { TextField } from '../../keyboard/TextField'
import { useText } from '../../state/text'
import {
  clearRecentSearches,
  formatViewers,
  loadFeed,
  nativeTwitchLanguageName,
  playStream,
  reopenPlayer,
  resolveTwitchLanguage,
  searchChannels,
  setLanguage,
  setTab,
  signIn,
  signOut,
  startTwitch,
  stopStream,
  twitchLanguageChoices,
  type TwitchTab,
  useTwitch,
} from './twitch'
import './twitch.css'

/**
 * Native CarPlay-style Twitch App: browse Followed live channels, Top Live streams,
 * and search channels directly without web chrome or mobile app prompts.
 * Video playback happens cleanly in `TwitchPlayer.tsx` backed by `crates/host/src/twitch.rs`.
 */
export function TwitchApp() {
  const text = useText()
  const w = text.markplay.twitch

  const tab = useTwitch((s) => s.tab)
  const language = useTwitch((s) => s.language)
  const account = useTwitch((s) => s.account)
  const signingIn = useTwitch((s) => s.signingIn)
  const following = useTwitch((s) => s.following)
  const live = useTwitch((s) => s.live)
  const searchResults = useTwitch((s) => s.searchResults)
  const searchQuery = useTwitch((s) => s.searchQuery)
  const recentSearches = useTwitch((s) => s.recentSearches)
  const loading = useTwitch((s) => s.loading)
  const failed = useTwitch((s) => s.failed)
  const current = useTwitch((s) => s.current)
  const returnToPlayer = useTwitch((s) => s.returnToPlayer)

  const [draftQuery, setDraftQuery] = useState(searchQuery)
  const [accountMenu, setAccountMenu] = useState(false)
  const activeLanguage = resolveTwitchLanguage(language, text.locale)
  const languageChoices = twitchLanguageChoices(text.locale)
  const prevLocale = useRef(text.locale)

  // Start background Twitch WebView and load the active feed on mount.
  useEffect(() => {
    startTwitch()
    if (returnToPlayer && current) {
      reopenPlayer(true)
      return
    }
    if (tab === 'following') loadFeed('following', false, text.locale)
    else if (tab === 'live') loadFeed('live', false, text.locale)
  }, [])

  // When the user switches MarkPlay's language while Twitch is on AUTO, reload Live streams for that language.
  useEffect(() => {
    if (prevLocale.current === text.locale) return
    prevLocale.current = text.locale
    if (language === 'AUTO' && tab === 'live') {
      loadFeed('live', true, text.locale)
    }
  }, [text.locale, language, tab])

  // Default to Following once signed in if user hasn't picked anything yet.
  useEffect(() => {
    if (account?.signedIn && tab === 'following' && following === null && !loading) {
      loadFeed('following', true, text.locale)
    }
  }, [account?.signedIn, tab, following, loading, text.locale])

  const handleRefresh = () => {
    if (tab === 'following') loadFeed('following', true, text.locale)
    else if (tab === 'live') loadFeed('live', true, text.locale)
    else if (searchQuery) searchChannels(searchQuery)
  }

  const tabs: { id: TwitchTab; label: string }[] = [
    { id: 'following', label: w.following },
    { id: 'live', label: w.live },
    { id: 'search', label: w.search },
  ]

  const langLabel = (lang: TwitchLanguage): string => {
    if (lang === 'ALL') return w.langAll
    if (lang === 'ZH') return w.langZh
    if (lang === 'JA') return w.langJa
    if (lang === 'EN') return w.langEn
    if (lang === 'KO') return w.langKo
    return nativeTwitchLanguageName(lang)
  }

  const activeStreams: TwitchStream[] | null =
    tab === 'following' ? following : tab === 'live' ? live : searchResults

  return (
    <section className="app-panel twitch-app" aria-label={text.apps.twitch}>
      <header className="tw-topbar">
        <div className="tw-brand-mark" aria-hidden>
          <TwitchLogo />
          <span>Twitch</span>
        </div>

        <nav className="tw-tabs" role="tablist" aria-label={w.home}>
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`tw-tab${tab === item.id ? ' active' : ''}`}
              onClick={() => {
                setAccountMenu(false)
                setTab(item.id, text.locale)
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="tw-topbar-right">
          {current && (
            <button type="button" className="tw-now-pill" onClick={() => reopenPlayer(false)}>
              <span className="tw-live-dot" aria-hidden />
              <span className="tw-now-name">{current.name}</span>
            </button>
          )}

          <button
            type="button"
            className="tw-icon-btn"
            aria-label={w.reload}
            disabled={loading}
            onClick={handleRefresh}
          >
            <RefreshGlyph spinning={loading} />
          </button>

          <div className="tw-account-wrap">
            {account?.signedIn ? (
              <button
                type="button"
                className="tw-account-btn signed-in"
                aria-expanded={accountMenu}
                onClick={() => setAccountMenu((v) => !v)}
              >
                {account.avatar ? (
                  <img src={account.avatar} alt="" className="tw-account-avatar" />
                ) : (
                  <span className="tw-account-initial">{(account.name || 'T').slice(0, 1).toUpperCase()}</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                className="tw-signin-pill"
                disabled={signingIn}
                onClick={signIn}
              >
                {signingIn ? w.signingIn : w.signIn}
              </button>
            )}

            {accountMenu && account?.signedIn && (
              <div className="tw-account-menu">
                <div className="tw-account-name">{account.name || 'Twitch'}</div>
                {current && (
                  <button
                    type="button"
                    className="tw-account-action"
                    onClick={() => {
                      setAccountMenu(false)
                      stopStream()
                    }}
                  >
                    {w.stop}
                  </button>
                )}
                <button
                  type="button"
                  className="tw-account-action danger"
                  onClick={() => {
                    setAccountMenu(false)
                    signOut()
                  }}
                >
                  {w.signOut}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="tw-body" onPointerDown={() => accountMenu && setAccountMenu(false)}>
        {tab === 'live' && (
          <div className="tw-lang-bar" role="group" aria-label={w.live}>
            {languageChoices.map((lang) => (
              <button
                key={lang}
                type="button"
                aria-pressed={activeLanguage === lang}
                className={`tw-lang-chip${activeLanguage === lang ? ' active' : ''}`}
                onClick={() => setLanguage(lang, text.locale)}
              >
                {langLabel(lang)}
              </button>
            ))}
          </div>
        )}

        {tab === 'search' && (
          <div className="tw-search-bar">
            <TextField
              id="twitch-search"
              value={draftQuery}
              onChange={setDraftQuery}
              onSubmit={() => searchChannels(draftQuery)}
              returnKind="search"
              hint={w.searchHint}
              label={w.search}
              icon={<SearchGlyph />}
            />
            <button
              type="button"
              className="tw-search-submit"
              onClick={() => searchChannels(draftQuery)}
            >
              {w.search}
            </button>
          </div>
        )}

        {tab === 'search' && !searchQuery && recentSearches.length > 0 && (
          <div className="tw-recent-block">
            <div className="tw-recent-header">
              <span>{w.recentSearches}</span>
              <button type="button" className="tw-text-btn" onClick={clearRecentSearches}>
                {text.safari.clear}
              </button>
            </div>
            <div className="tw-recent-chips">
              {recentSearches.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="tw-chip"
                  onClick={() => {
                    setDraftQuery(q)
                    searchChannels(q)
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Signed-out prompt on Following tab */}
        {tab === 'following' && account && !account.signedIn ? (
          <div className="tw-empty">
            <div className="tw-empty-icon">
              <TwitchLogo large />
            </div>
            <h2>{w.signInPrompt}</h2>
            <p>{w.signInHint}</p>
            <div className="tw-empty-actions">
              <button type="button" className="tw-primary-btn" disabled={signingIn} onClick={signIn}>
                {signingIn ? w.signingIn : w.signIn}
              </button>
              <button type="button" className="tw-secondary-btn" onClick={() => setTab('live', text.locale)}>
                {w.browseLive}
              </button>
            </div>
          </div>
        ) : failed && (!activeStreams || activeStreams.length === 0) ? (
          <div className="tw-empty">
            <h2>{w.cantOpen}</h2>
            <button type="button" className="tw-primary-btn" onClick={handleRefresh}>
              {w.tryAgain}
            </button>
          </div>
        ) : loading && (!activeStreams || activeStreams.length === 0) ? (
          <div className="tw-grid" aria-busy="true" aria-label={w.loading}>
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="tw-card skeleton" />
            ))}
          </div>
        ) : tab === 'search' && !searchQuery ? (
          <div className="tw-empty compact">
            <p>{w.searchPrompt}</p>
          </div>
        ) : activeStreams && activeStreams.length === 0 ? (
          <div className="tw-empty">
            <p>{tab === 'following' ? w.noFollowingLive : w.noResults}</p>
            {tab === 'following' && (
              <button type="button" className="tw-primary-btn" onClick={() => setTab('live', text.locale)}>
                {w.browseLive}
              </button>
            )}
          </div>
        ) : (
          <div className="tw-grid">
            {(activeStreams ?? []).map((stream) => (
              <StreamCard
                key={stream.login}
                stream={stream}
                active={current?.login === stream.login}
                onSelect={() => playStream(stream)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function StreamCard({
  stream,
  active,
  onSelect,
}: {
  stream: TwitchStream
  active: boolean
  onSelect(): void
}) {
  const w = useText().markplay.twitch
  return (
    <button
      type="button"
      className={`tw-card${active ? ' playing' : ''}`}
      onClick={onSelect}
    >
      <div className="tw-thumb">
        {stream.thumbnail ? (
          <img src={stream.thumbnail} alt="" loading="lazy" />
        ) : (
          <div className="tw-thumb-placeholder">
            <TwitchLogo large />
          </div>
        )}
        <div className="tw-thumb-badges">
          <span className={`tw-badge-live${stream.live ? '' : ' offline'}`}>
            {stream.live ? w.liveBadge : w.offlineBadge}
          </span>
          {stream.live && stream.viewers > 0 && (
            <span className="tw-badge-viewers">{formatViewers(stream.viewers)}</span>
          )}
        </div>
      </div>

      <div className="tw-card-meta">
        {stream.avatar ? (
          <img className="tw-card-avatar" src={stream.avatar} alt="" loading="lazy" />
        ) : (
          <span className="tw-card-avatar fallback">{stream.name.slice(0, 1).toUpperCase()}</span>
        )}
        <div className="tw-card-text">
          <div className="tw-card-title">{stream.title || stream.name}</div>
          <div className="tw-card-sub">
            <span className="tw-card-name">{stream.name}</span>
            {stream.game && <span className="tw-card-game">{stream.game}</span>}
          </div>
        </div>
      </div>
    </button>
  )
}

function TwitchLogo({ large = false }: { large?: boolean }) {
  const size = large ? 38 : 22
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M4.2 2L2 5.8v14.4h5.1V23l3.1-2.8h4.2L22 12.7V2H4.2zm15.8 9.8l-3.4 3.4h-5.3l-2.9 2.6v-2.6H4.7V4h15.3v7.8z" />
      <rect x="14.5" y="6.8" width="2" height="5.2" rx="0.5" />
      <rect x="9.5" y="6.8" width="2" height="5.2" rx="0.5" />
    </svg>
  )
}

function SearchGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.6-3.6" />
    </svg>
  )
}

function RefreshGlyph({ spinning }: { spinning: boolean }) {
  return (
    <svg
      className={spinning ? 'tw-spin' : undefined}
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  )
}
