import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { postToHost } from '../../shared/host'
import type { PowerPhase } from '../state/power'
import { useLive } from '../state/store'
import { logoBrands } from './brand'
import './boot.css'

/**
 * Full-screen boot visuals for the power phases before `on` (see state/power.ts):
 * - `splash`: sleek ice-blue & white illuminated brand startup (or custom logo if present).
 * - `connecting`: MarkPlay emblem glide & ice-blue/white metallic light-sweep intro.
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

function BrandSplash() {
  const truck = useLive((state) => state.truck)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (truck) postToHost({ type: 'startup', stage: 'truck logo shown' })
  }, [truck])
  if (!truck) return null

  const sources = logoSources(truck.brandId, truck.brand)

  return (
    <div className="boot-brand">
      <div className="boot-ambient" />
      <div className="boot-horizon-line" />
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
