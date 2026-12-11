import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { postToHost } from '../../shared/host'
import type { PowerPhase } from '../state/power'
import { useLive } from '../state/store'
import { logoBrands } from './brand'
import './boot.css'

/**
 * Full-screen boot visuals for the power phases before `on` (see state/power.ts):
 * - `splash`: OEM cockpit startup crest with brand-matched lighting & metallic gleam (or custom logo if present).
 * - `connecting`: MarkPlay emblem glide & metallic light-sweep intro.
 * - `off`: black (the game hides the screen anyway while the electrics are off).
 */
export function BootScreen({ phase }: { phase: Exclude<PowerPhase, 'on'> }) {
  return (
    <div className={`boot boot-${phase}`} aria-hidden>
      {phase === 'splash' && <BrandSplash />}
      {phase === 'connecting' && <MarkPlayIntro />}
    </div>
  )
}

interface LogoSource {
  src: string
  color: boolean
}

function logoSources(brandId: string, brand: string): LogoSource[] {
  return logoBrands(brandId, brand).flatMap((id) => [
    { src: `/brand-logos/${id}.color.svg`, color: true },
    { src: `/brand-logos/${id}.color.png`, color: true },
    { src: `/brand-logos/${id}.svg`, color: false },
    { src: `/brand-logos/${id}.png`, color: false },
  ])
}

/** Brand-matched ambient glow palette for the OEM startup crest. */
function brandAccent(brandId: string): string {
  const id = brandId.toLowerCase()
  if (id.includes('scania')) return '#dc2626'
  if (id.includes('volvo')) return '#2563eb'
  if (id.includes('mercedes')) return '#38bdf8'
  if (id.includes('daf')) return '#0ea5e9'
  if (id.includes('man')) return '#e11d48'
  if (id.includes('renault')) return '#f59e0b'
  if (id.includes('iveco')) return '#3b82f6'
  if (id.includes('kenworth') || id.includes('peterbilt')) return '#ef4444'
  if (id.includes('mack') || id.includes('western')) return '#eab308'
  return '#60a5fa'
}

function BrandSplash() {
  const truck = useLive((state) => state.truck)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (truck) postToHost({ type: 'startup', stage: 'truck logo shown' })
  }, [truck])
  if (!truck) return null

  const sources = logoSources(truck.brandId, truck.brand)
  const accent = brandAccent(truck.brandId)

  return (
    <div className="boot-brand" style={{ '--boot-accent': accent } as CSSProperties}>
      <div className="boot-ambient" />
      {attempt < sources.length ? (
        <img
          key={sources[attempt].src}
          className={sources[attempt].color ? 'boot-brand-logo color' : 'boot-brand-logo'}
          src={sources[attempt].src}
          alt=""
          onError={() => setAttempt((current) => current + 1)}
        />
      ) : (
        <div className="boot-oem-stage">
          <div className="boot-crest-wrap">
            <svg viewBox="0 0 140 140" className="boot-crest-svg" aria-hidden>
              <defs>
                <linearGradient id="boot-ring-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                  <stop offset="50%" stopColor={accent} stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0.3" />
                </linearGradient>
              </defs>
              {/* Outer precision cockpit ring */}
              <circle cx="70" cy="70" r="60" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
              <circle
                cx="70"
                cy="70"
                r="60"
                fill="none"
                stroke="url(#boot-ring-grad)"
                strokeWidth="3.2"
                strokeLinecap="round"
                className="boot-ring-draw"
              />
              {/* Inner stylized geometric road & cab shield */}
              <path
                d="M 42 84 L 58 46 L 82 46 L 98 84"
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="boot-path-draw"
              />
              <path
                d="M 52 72 H 88 M 62 58 H 78 M 36 96 Q 70 84 104 96"
                fill="none"
                stroke={accent}
                strokeWidth="3.2"
                strokeLinecap="round"
                className="boot-path-draw"
              />
            </svg>
          </div>

          <div className="boot-oem-text">
            <span className="boot-brand-wordmark">{truck.brand}</span>
            {truck.name && <span className="boot-brand-model">{truck.name}</span>}
          </div>

          <div className="boot-lightbar">
            <span className="boot-lightbar-fill" />
          </div>
        </div>
      )}
    </div>
  )
}

function MarkPlayIntro() {
  const wordmark = useRef<HTMLSpanElement>(null)
  const [shift, setShift] = useState(0)

  useLayoutEffect(() => {
    const element = wordmark.current
    if (!element) return
    const measure = () => {
      const gap = parseFloat(getComputedStyle(element.parentElement!).columnGap) || 0
      setShift((element.offsetWidth + gap) / 2)
    }
    measure()
    let active = true
    document.fonts.ready.then(() => active && measure())
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="boot-intro-wrap">
      <div className="boot-intro-glow" />
      <div className="boot-intro" style={{ '--mark-shift': `${shift}px` } as CSSProperties}>
        <span className="boot-intro-mark">
          <img src="/markplay.png" alt="" />
        </span>
        <span ref={wordmark} className="boot-intro-wordmark">
          MarkPlay
        </span>
      </div>
      <div className="boot-intro-sub">DIGITAL COCKPIT</div>
    </div>
  )
}
