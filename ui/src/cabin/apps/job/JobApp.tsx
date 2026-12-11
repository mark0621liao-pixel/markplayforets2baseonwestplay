import { cabClock } from '../../../shared/host'
import { formatGameTime, formatTripDistance, formatTripTime } from '../../../shared/format'
import { useAppIcon, useClockStyle } from '../../state/hooks'
import { useLive } from '../../state/store'
import { useText } from '../../state/text'
import { clampPercent, formatDistanceKm, formatIncome, formatMass, wearTone } from '../vehicle/units'
import './job.css'

/**
 * Job Information App: displays the active ETS2 / ATS contract (cargo, weight, market, route,
 * progress bar, remaining distance, delivery countdown / late alert, reward, cargo damage, and
 * trailer health), or an idle screen when no job is active.
 */
export function JobApp() {
  const text = useText()
  const w = text.markplay.job
  const job = useLive((state) => state.job)
  const telemetry = useLive((state) => state.telemetry)
  const mph = useLive((state) => state.mph)
  const clockShift = useLive((state) => state.clockShift)
  const isAts = useLive((state) => state.truckersmpGame === 'ats')
  const clockStyle = useClockStyle()
  const icon = useAppIcon('job')

  if (!job || !job.active) {
    return (
      <section className="app-panel job-app job-idle" aria-label={text.apps.job}>
        <img className="job-idle-icon" src={icon} alt="" />
        <h1 className="job-idle-title">{w.idleTitle}</h1>
        <p className="job-idle-hint">{w.idleHint}</p>
      </section>
    )
  }

  const marketKey = (job.market ?? '') as keyof typeof w.markets
  const marketLabel = job.special
    ? w.specialTransport
    : (w.markets[marketKey] ?? w.markets.unknown)

  const plannedKm = Math.max(0, job.plannedDistanceKm || 0)
  const navMeters = Math.max(0, telemetry?.navigationDistance ?? 0)
  const navKm = navMeters / 1000
  // Estimate progress from planned distance and GPS remaining distance when delivering.
  const progress =
    job.cargoLoaded && plannedKm > 0
      ? Math.max(0, Math.min(100, Math.round(((plannedKm - navKm) / plannedKm) * 100)))
      : 0

  const gameTime = telemetry?.gameTime ?? 0
  const remainingMinutes = job.deliveryTime > 0 && telemetry ? job.deliveryTime - gameTime : null
  const isLate = remainingMinutes !== null && remainingMinutes < 0
  const deadlineClock =
    job.deliveryTime > 0
      ? `${text.days[Math.floor((job.deliveryTime + (telemetry ? cabClock(telemetry, clockShift) - gameTime : 0)) / 1440) % 7] ?? ''} ${formatGameTime(
          job.deliveryTime + (telemetry ? cabClock(telemetry, clockShift) - gameTime : 0),
          clockStyle,
        )}`.trim()
      : '—'

  const cargoDamage = clampPercent(telemetry?.cargoDamage)
  const cargoTone = wearTone(telemetry?.cargoDamage ?? 0)
  const trailerConnected = telemetry?.trailerConnected ?? job.cargoLoaded
  const trailerParts = [
    { label: w.trailerBody, pct: clampPercent(telemetry?.trailerWearBody), tone: wearTone(telemetry?.trailerWearBody ?? 0) },
    { label: w.trailerChassis, pct: clampPercent(telemetry?.trailerWearChassis), tone: wearTone(telemetry?.trailerWearChassis ?? 0) },
    { label: w.trailerWheels, pct: clampPercent(telemetry?.trailerWearWheels), tone: wearTone(telemetry?.trailerWearWheels ?? 0) },
  ]

  return (
    <section className="app-panel job-app" aria-label={text.apps.job}>
      <div className="job-scroll">
        {/* Header: cargo, market, status & reward */}
        <header className="job-hero">
          <div className="job-hero-main">
            <div className="job-badges">
              <span className={`job-badge status ${job.cargoLoaded ? 'delivering' : 'pickup'}`}>
                {job.cargoLoaded ? w.statusDelivering : w.statusPickup}
              </span>
              <span className="job-badge market">{marketLabel}</span>
            </div>
            <h1 className="job-cargo">{job.cargo || w.title}</h1>
            <div className="job-meta">
              <span>
                {w.mass}: <strong>{formatMass(job.cargoMass, mph, text.locale, text.decimal)}</strong>
              </span>
            </div>
          </div>
          <div className="job-reward-box">
            <span className="job-label">{w.income}</span>
            <span className="job-reward">{formatIncome(job.income, mph, isAts, text.locale)}</span>
          </div>
        </header>

        {/* Route & Progress */}
        <article className="job-card">
          <div className="job-route">
            <div className="job-stop">
              <span className="job-label">{w.origin}</span>
              <span className="job-city">{job.sourceCity || '—'}</span>
              {job.sourceCompany && <span className="job-company">{job.sourceCompany}</span>}
            </div>
            <div className="job-arrow" aria-hidden>
              →
            </div>
            <div className="job-stop end">
              <span className="job-label">{w.destination}</span>
              <span className="job-city">{job.destinationCity || '—'}</span>
              {job.destinationCompany && <span className="job-company">{job.destinationCompany}</span>}
            </div>
          </div>

          <div className="job-progress-head">
            <span className="job-label">{w.progress}</span>
            <span className="job-progress-pct">{progress}%</span>
          </div>
          <div className="job-progress-bar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="job-progress-fill" style={{ width: `${progress}%` }} />
          </div>

          <div className="job-stats">
            <div className="job-stat">
              <span className="job-label">{w.remainingDistance}</span>
              <span className="job-stat-val">
                {navMeters > 0 ? formatTripDistance(navMeters, text.decimal, mph) : '—'}
              </span>
            </div>
            <div className="job-stat">
              <span className="job-label">{w.plannedDistance}</span>
              <span className="job-stat-val">
                {plannedKm > 0 ? formatDistanceKm(plannedKm, mph, text.locale) : '—'}
              </span>
            </div>
            <div className="job-stat">
              <span className="job-label">{w.timeRemaining}</span>
              <span className={`job-stat-val${isLate ? ' late' : ''}`}>
                {remainingMinutes === null
                  ? '—'
                  : isLate
                    ? w.lateBy(formatTripTime(-remainingMinutes, text))
                    : formatTripTime(remainingMinutes, text)}
              </span>
            </div>
            <div className="job-stat">
              <span className="job-label">{w.deadline}</span>
              <span className="job-stat-val">{deadlineClock}</span>
            </div>
          </div>
        </article>

        {/* Cargo Damage & Trailer Health */}
        <div className="job-bottom-grid">
          <article className="job-card">
            <div className="job-card-head">
              <span className="job-label">{w.cargoDamage}</span>
              <span className={`job-damage-val tone-${cargoTone}`}>{cargoDamage}%</span>
            </div>
            <div className="job-meter">
              <div className={`job-meter-fill tone-${cargoTone}`} style={{ width: `${cargoDamage}%` }} />
            </div>
          </article>

          <article className="job-card">
            <div className="job-card-head">
              <span className="job-label">{w.trailerStatus}</span>
              <span className={`job-conn ${trailerConnected ? 'on' : 'off'}`}>
                {trailerConnected ? w.trailerConnected : w.trailerDetached}
              </span>
            </div>
            <div className="job-trailer-rows">
              {trailerParts.map((part) => (
                <div key={part.label} className="job-trailer-row">
                  <span className="job-trailer-name">{part.label}</span>
                  <div className="job-meter small">
                    <div className={`job-meter-fill tone-${part.tone}`} style={{ width: `${part.pct}%` }} />
                  </div>
                  <span className={`job-trailer-pct tone-${part.tone}`}>{part.pct}%</span>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
