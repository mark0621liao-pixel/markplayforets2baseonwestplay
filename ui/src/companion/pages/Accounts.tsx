import { useEffect, useState } from 'react'
import type { Service, SignedIn } from '../accounts'
import {
  clearMailAccount,
  getMailAccount,
  IMAP_PRESETS,
  type ImapAccountPublic,
  mailCopy,
  openGoogleAppPasswords,
  saveMailAccount,
  testMailAccount,
} from '../mail'
import type { Note, Words } from '../onboarding/words'
import { Button, Checking, Group, Panel, Row } from '../room/parts'
import { banner, useSignOut, useWords } from '../room/room'
import { GLOW, useScreenAt } from '../room/screen'
import type { AppId } from '../../cabin/state/apps'
import {
  type HostStatus,
  appleMusicSignIn,
  appleMusicSignOut,
  spotifySignIn,
  spotifySignOut,
  twitchSignIn,
  twitchSignOut,
  youtubeSignIn,
  youtubeSignOut,
} from '../useHostStatus'
import type { PageProps } from './page'
import './mailAccount.css'

/** Each service: its name, its app on the screen, its sign-in and sign-out, and what its status says. */
const SERVICES: Record<
  Service,
  {
    name: string
    app: AppId
    glow: string
    signIn(): Promise<void>
    signOut(): Promise<void>
    signingIn(status: HostStatus | null): boolean
    /** Its words while signing in (YouTube's are the accounts' own). */
    words(words: Words): { finishInWindow: string; signingIn: Note }
  }
> = {
  youtube: {
    name: 'YouTube',
    app: 'youtube',
    glow: GLOW.youtube,
    signIn: youtubeSignIn,
    signOut: youtubeSignOut,
    signingIn: (status) => status?.youtubeSigningIn ?? false,
    words: (words) => words.accounts,
  },
  spotify: {
    name: 'Spotify',
    app: 'spotify',
    glow: GLOW.spotify,
    signIn: spotifySignIn,
    signOut: spotifySignOut,
    signingIn: (status) => status?.spotifySigningIn ?? false,
    words: (words) => words.spotify,
  },
  appleMusic: {
    name: 'Apple Music',
    app: 'music',
    glow: GLOW.music,
    signIn: appleMusicSignIn,
    signOut: appleMusicSignOut,
    signingIn: (status) => status?.appleMusicSigningIn ?? false,
    words: (words) => words.appleMusic,
  },
  twitch: {
    name: 'Twitch',
    app: 'twitch',
    glow: GLOW.twitch,
    signIn: twitchSignIn,
    signOut: twitchSignOut,
    signingIn: (status) => status?.twitchSigningIn ?? false,
    words: (words) =>
      words.locale.startsWith('zh-TW') || words.locale.startsWith('zh-Hant')
        ? {
            finishInWindow: '請在 Twitch 視窗中完成登入',
            signingIn: { title: '正在登入 Twitch', text: '請在 Twitch 視窗中繼續' },
          }
        : words.locale.startsWith('zh')
          ? {
              finishInWindow: '请在 Twitch 窗口中完成登录',
              signingIn: { title: '正在登录 Twitch', text: '请在 Twitch 窗口中继续' },
            }
          : {
              finishInWindow: 'Finish signing in in the Twitch window',
              signingIn: { title: 'Signing in to Twitch', text: 'Continue in the Twitch window' },
            },
  },
}

const ORDER: Service[] = ['youtube', 'spotify', 'appleMusic', 'twitch']

/**
 * The services WestPlay plays from, each signed in (in its own window, on the desktop) or not. WestPlay only
 * ever knows whether it is. On the room's screen, the app of the service the pointer is on.
 */
export function Accounts({ status, cw, signedIn }: PageProps) {
  const words = useWords()
  const [shown, setShown] = useState<Service | 'messages'>('youtube')
  const signingIn = ORDER.find((service) => SERVICES[service].signingIn(status)) ?? null
  const activeService = signingIn ?? (shown === 'messages' ? null : shown)
  const previewApp: AppId = activeService ? SERVICES[activeService].app : 'messages'
  const previewGlow = activeService ? SERVICES[activeService].glow : '#34c759'
  useScreenAt(previewApp, previewGlow, signingIn ? banner(SERVICES[signingIn].words(words).signingIn, true) : null)
  return (
    <Panel place="page" title={cw.accounts.title} sub={cw.accounts.sub}>
      <Group place={4}>
        {ORDER.map((each) => (
          <Account key={each} service={each} status={status} signedIn={signedIn} hover={() => setShown(each)} />
        ))}
      </Group>
      <ImapAccountSection locale={words.locale} hover={() => setShown('messages')} />
    </Panel>
  )
}

function ImapAccountSection({ locale, hover }: { locale: string; hover(): void }) {
  const copy = mailCopy(locale)
  const [info, setInfo] = useState<ImapAccountPublic>({ configured: false, host: '', port: 993, email: '' })
  const [host, setHost] = useState('')
  const [port, setPort] = useState('993')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState<'test' | 'save' | 'clear' | null>(null)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [expanded, setExpanded] = useState<boolean | null>(null)
  const isOpen = expanded ?? !info.configured

  useEffect(() => {
    let active = true
    getMailAccount()
      .then((loaded) => {
        if (!active) return
        setInfo(loaded)
        setHost(loaded.host)
        setPort(String(loaded.port || 993))
        setEmail(loaded.email)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const payload = () => ({
    host: host.trim(),
    port: Number.parseInt(port, 10) || 993,
    email: email.trim(),
    password: password.trim() || undefined,
  })

  const applyPreset = (preset: (typeof IMAP_PRESETS)['gmail'] | (typeof IMAP_PRESETS)['outlook']) => {
    setHost(preset.host)
    setPort(String(preset.port))
    setFeedback(null)
  }

  const onTest = async () => {
    setBusy('test')
    setFeedback(null)
    try {
      const count = await testMailAccount(payload())
      setFeedback({ kind: 'ok', text: copy.testOk(count) })
    } catch (err) {
      setFeedback({ kind: 'err', text: String(err) })
    } finally {
      setBusy(null)
    }
  }

  const onSave = async () => {
    setBusy('save')
    setFeedback(null)
    try {
      const saved = await saveMailAccount(payload())
      setInfo(saved)
      setPassword('')
      setFeedback({ kind: 'ok', text: copy.savedOk })
    } catch (err) {
      setFeedback({ kind: 'err', text: String(err) })
    } finally {
      setBusy(null)
    }
  }

  const onClear = async () => {
    setBusy('clear')
    setFeedback(null)
    try {
      await clearMailAccount()
      setInfo({ configured: false, host: '', port: 993, email: '' })
      setHost('')
      setPort('993')
      setEmail('')
      setPassword('')
      setFeedback({ kind: 'ok', text: copy.clearedOk })
    } catch (err) {
      setFeedback({ kind: 'err', text: String(err) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Group title={copy.groupTitle} place={5}>
      <Row
        title={copy.groupTitle}
        detail={info.configured ? copy.statusConnected(info.email) : copy.statusOff}
        onClick={() => setExpanded(!isOpen)}
        hover={hover}
        accessory={
          <svg
            className="mail-chevron"
            data-open={isOpen || undefined}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        }
      />
      {isOpen && (
      <div className="mail-card" onPointerEnter={hover}>
        <div className="mail-presets">
          <span className="mail-presets-label">{copy.presetsLabel}</span>
          <div className="mail-preset-buttons">
            <Button glass small onClick={() => applyPreset(IMAP_PRESETS.gmail)}>
              {IMAP_PRESETS.gmail.label}
            </Button>
            <Button glass small onClick={() => applyPreset(IMAP_PRESETS.outlook)}>
              {IMAP_PRESETS.outlook.label}
            </Button>
          </div>
        </div>

        <div className="mail-fields">
          <div className="mail-field">
            <label htmlFor="mp-imap-host">{copy.hostLabel}</label>
            <input
              id="mp-imap-host"
              type="text"
              value={host}
              placeholder="imap.gmail.com"
              onChange={(e) => setHost(e.target.value)}
            />
          </div>
          <div className="mail-field">
            <label htmlFor="mp-imap-port">{copy.portLabel}</label>
            <input
              id="mp-imap-port"
              type="number"
              min={1}
              max={65535}
              value={port}
              onChange={(e) => setPort(e.target.value)}
            />
          </div>
          <div className="mail-field full">
            <label htmlFor="mp-imap-email">{copy.emailLabel}</label>
            <input
              id="mp-imap-email"
              type="email"
              value={email}
              placeholder="you@gmail.com"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="mail-field full">
            <label htmlFor="mp-imap-pass">{copy.passwordLabel}</label>
            <input
              id="mp-imap-pass"
              type="password"
              value={password}
              placeholder={info.configured ? copy.passwordPlaceholderSaved : copy.passwordPlaceholderNew}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <div className="mail-actions">
          <Button glass small busy={busy === 'test'} disabled={busy !== null} onClick={() => void onTest()}>
            {busy === 'test' ? copy.testing : copy.testBtn}
          </Button>
          <Button small busy={busy === 'save'} disabled={busy !== null} onClick={() => void onSave()}>
            {busy === 'save' ? copy.saving : copy.saveBtn}
          </Button>
          {info.configured && (
            <Button glass small danger busy={busy === 'clear'} disabled={busy !== null} onClick={() => void onClear()}>
              {copy.clearBtn}
            </Button>
          )}
        </div>

        {feedback && <p className={`mail-feedback ${feedback.kind}`}>{feedback.text}</p>}

        <button type="button" className="mail-guide-toggle" onClick={() => setGuideOpen((v) => !v)}>
          {guideOpen ? `▾ ${copy.guideToggleClose}` : `▸ ${copy.guideToggleOpen}`}
        </button>

        {guideOpen && (
          <div className="mail-guide">
            <div>
              <h4>{copy.guideGmailTitle}</h4>
              <ul>
                {copy.guideGmailSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
            <div className="mail-guide-link">
              <Button glass small onClick={() => void openGoogleAppPasswords()}>
                {copy.guideGmailLink}
              </Button>
              <span className="mail-guide-url">myaccount.google.com/apppasswords</span>
            </div>
            <div>
              <h4>{copy.guideOutlookTitle}</h4>
              <p>{copy.guideOutlookText}</p>
            </div>
            <div className="mail-guide-privacy">
              <h4>{copy.guidePrivacyTitle}</h4>
              <p>{copy.guidePrivacyText}</p>
            </div>
          </div>
        )}
      </div>
      )}
    </Group>
  )
}

/** A service: signed in or not (as last known; found out as the companion opened if never known), and its
 * button. */
function Account({
  service,
  status,
  signedIn: all,
  hover,
}: {
  service: Service
  status: HostStatus | null
  signedIn: SignedIn
  hover(): void
}) {
  const words = useWords()
  const w = words.accounts
  const s = SERVICES[service]
  const known = all[service]
  const signedIn = known ?? false
  const signingIn = s.signingIn(status)
  const checking = known === null
  const signOut = useSignOut(signedIn, s.signOut)
  return (
    <Row
      title={s.name}
      detail={checking ? undefined : signingIn ? s.words(words).finishInWindow : signedIn ? w.signedIn : w.notSignedIn}
      hover={hover}
      accessory={
        checking ? (
          <Checking />
        ) : signedIn ? (
          <Button glass small busy={signOut.signingOut} onClick={signOut.start}>
            {w.signOut}
          </Button>
        ) : (
          <Button glass small busy={signingIn} onClick={() => s.signIn()}>
            {w.signIn}
          </Button>
        )
      }
    />
  )
}
