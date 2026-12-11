import { useRef } from 'react'
import { useText } from '../../state/text'
import { BackGlyph, CloseGlyph, ForwardGlyph, ReloadGlyph } from '../safari/glyphs'
import { useCover } from '../safari/hole'
import { PageDialog, PageList, WebField } from '../safari/SafariApp'
import { useSafari } from '../safari/safari'
import { WebPage } from '../safari/WebPage'
import {
  TWITCH_HOME,
  TWITCH_TAB,
  twitchBack,
  twitchClosedTab,
  twitchExitFullScreen,
  twitchForward,
  twitchGoHome,
  twitchReloadOrStop,
  useTwitch,
} from './twitch'
import './twitch.css'

/**
 * Twitch App: embedded live Twitch browser powered by MarkPlay's WebView2 tab host.
 * Preserves WebView2 login state, routes audio through cab speakers, pauses/mutes with the game,
 * and participates in oneAtATime media mutual exclusion automatically.
 */
export function TwitchApp() {
  const text = useText()
  const w = text.markplay.twitch
  const activeTab = useTwitch((state) => state.activeTab)
  const url = useTwitch((state) => state.url)
  const page = useSafari((state) => state.pages[activeTab])
  const full = Boolean(page?.fullScreen)
  const exitBtn = useRef<HTMLButtonElement>(null)
  useCover(exitBtn, full)

  const currentUrl = page?.url || url || TWITCH_HOME
  const title = page?.title || 'Twitch'
  const isPopup = activeTab !== TWITCH_TAB

  return (
    <section
      className={`app-panel safari-app twitch-app${full ? ' full-screen' : ''}`}
      aria-label={text.apps.twitch}
    >
      {!full && (
        <header className="tw-bar">
          <div className="tw-nav">
            <button
              type="button"
              className="tw-btn"
              aria-label={w.back}
              disabled={!page?.back}
              onClick={twitchBack}
            >
              <BackGlyph />
            </button>
            {page?.forward && (
              <button type="button" className="tw-btn" aria-label={w.forward} onClick={twitchForward}>
                <ForwardGlyph />
              </button>
            )}
            <button
              type="button"
              className="tw-btn"
              aria-label={page?.loading ? w.stop : w.reload}
              onClick={() => twitchReloadOrStop(Boolean(page?.loading))}
            >
              {page?.loading ? <CloseGlyph /> : <ReloadGlyph />}
            </button>
          </div>

          <button type="button" className="tw-brand" onClick={twitchGoHome} aria-label={w.home}>
            <span className="tw-dot" aria-hidden />
            <span className="tw-title">{title}</span>
            {page?.loading && <span className="tw-loading" aria-hidden />}
          </button>

          <div className="tw-actions">
            {isPopup && (
              <button
                type="button"
                className="tw-btn"
                aria-label={text.close}
                onClick={() => twitchClosedTab(activeTab)}
              >
                <CloseGlyph />
              </button>
            )}
            <button type="button" className="tw-home-btn" onClick={twitchGoHome}>
              {w.home}
            </button>
          </div>
        </header>
      )}

      <div className="sf-content tw-content">
        {page?.failed ? (
          <div className="tw-error">
            <h2>{w.cantOpen}</h2>
            <p>{page.failed}</p>
            <button type="button" className="tw-retry" onClick={twitchGoHome}>
              {w.tryAgain}
            </button>
          </div>
        ) : (
          <>
            <WebPage key={activeTab} tab={activeTab} url={currentUrl} />
            <WebField tab={activeTab} page={page} />
            <PageList tab={activeTab} list={page?.list} />
          </>
        )}
        {full && (
          <button
            ref={exitBtn}
            type="button"
            className="tw-exit-fs"
            aria-label={w.exitFullScreen}
            onClick={twitchExitFullScreen}
          >
            {w.exitFullScreen}
          </button>
        )}
      </div>
      <PageDialog />
    </section>
  )
}
