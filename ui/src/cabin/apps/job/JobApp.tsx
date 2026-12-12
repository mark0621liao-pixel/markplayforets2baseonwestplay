import { formatTripDistance } from '../../../shared/format'
import type { GameCurrencyInfo } from '../../../shared/host'
import { useAppIcon } from '../../state/hooks'
import { useCabin, useLive } from '../../state/store'
import { useText } from '../../state/text'
import {
  clampPercent,
  type CurrencySetting,
  formatDistanceKm,
  formatIncome,
  formatMass,
  formatVolume,
  wearTone,
} from '../vehicle/units'
import { hasValidDeadline } from './jobRun'
import { type CompletedDelivery, useJobTracker } from './jobTracker'
import './job.css'

/** Formats game minutes nicely (`2 h 37 min` / `2 小時 37 分` or `45 min` / `45 分`). */
function formatDuration(minutes: number, isZh: boolean): string {
  const whole = Math.max(0, Math.round(minutes))
  const h = Math.floor(whole / 60)
  const m = whole % 60
  if (h === 0) return isZh ? `${m} 分` : `${m} min`
  const mm = String(m).padStart(2, '0')
  return isZh ? `${h} 小時 ${mm} 分` : `${h} h ${mm} min`
}

/**
 * Job Information App:
 * - Active job: Route timeline card (with sliding truck marker & spare/late pill),
 *   Fuel reachability bar (reaches destination + estimated fuel left on arrival),
 *   and compact cargo / reward / damage / trailer strip.
 * - After delivery: Automatic Delivery Summary card (reward, route, early/late time bar,
 *   cargo damage, and trip run stats: driven km, duration, fuel used).
 */
export function JobApp() {
  const text = useText()
  const w = text.markplay.job
  const isZh = text.locale.toLowerCase().startsWith('zh')
  const job = useLive((state) => state.job)
  const telemetry = useLive((state) => state.telemetry)
  const mph = useLive((state) => state.mph)
  const gameCurrency = useLive((state) => state.gameCurrency)
  const gameCurrencyInfo = useLive((state) => state.gameCurrencyInfo)
  const currency = useCabin((state) => state.currency)
  const isAts = useLive((state) => state.truckersmpGame === 'ats')
  const icon = useAppIcon('job')

  const activeRun = useJobTracker((s) => s.active)
  const lastDelivery = useJobTracker((s) => s.lastDelivery)
  const dismissLastDelivery = useJobTracker((s) => s.dismissLastDelivery)

  if (!job || !job.active) {
    if (lastDelivery) {
      return (
        <DeliverySummary
          delivery={lastDelivery}
          mph={mph}
          currency={currency}
          gameCurrency={gameCurrency}
          gameCurrencyInfo={gameCurrencyInfo}
          isZh={isZh}
          onDismiss={dismissLastDelivery}
        />
      )
    }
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
  const progress =
    job.cargoLoaded && plannedKm > 0
      ? Math.max(2, Math.min(98, Math.round(((plannedKm - navKm) / plannedKm) * 100)))
      : 4

  const gameTime = telemetry?.gameTime ?? 0
  const validDeadline = telemetry !== null && hasValidDeadline(job.deliveryTime, gameTime)
  const dueInMinutes = validDeadline ? job.deliveryTime - gameTime : null
  const etaMinutes = telemetry && telemetry.navigationTime > 0 ? telemetry.navigationTime / 60 : null
  const elapsedMinutes =
    activeRun && telemetry && gameTime >= activeRun.startedAtGameTime
      ? gameTime - activeRun.startedAtGameTime
      : null
  const spareMinutes =
    dueInMinutes !== null && etaMinutes !== null ? dueInMinutes - etaMinutes : dueInMinutes
  const isOnTime = spareMinutes === null || spareMinutes >= 0

  // Fuel reachability calculation
  const fuelLitres = Math.max(0, telemetry?.fuel ?? 0)
  const fuelRangeKm = Math.max(0, telemetry?.fuelRange ?? 0)
  const remainingKm = navKm > 0 ? navKm : plannedKm
  const reachesDest = fuelRangeKm > 0 ? fuelRangeKm >= remainingKm : true
  const litresPerKm =
    telemetry?.fuelAvgConsumption && telemetry.fuelAvgConsumption > 0.001
      ? telemetry.fuelAvgConsumption
      : fuelRangeKm > 1
        ? fuelLitres / fuelRangeKm
        : 0
  const estFuelLeft = Math.max(0, Math.round(fuelLitres - remainingKm * litresPerKm))
  const shortKm = Math.max(0, Math.round(remainingKm - fuelRangeKm))
  // Position of destination marker along total fuel range (clamped cleanly between 12% and 88%)
  const fuelMarkerPct =
    reachesDest && fuelRangeKm > 0
      ? Math.max(12, Math.min(88, Math.round((remainingKm / fuelRangeKm) * 100)))
      : remainingKm > 0
        ? Math.max(12, Math.min(88, Math.round((fuelRangeKm / remainingKm) * 100)))
        : 50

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
        {/* Card 1: Live Route Timeline Card */}
        <article className="job-card job-timeline-card">
          <div className="job-route-head">
            <div className="job-stop">
              <span className="job-kicker">
                {elapsedMinutes !== null ? w.setOffAgo(formatDuration(elapsedMinutes, isZh)) : w.origin}
              </span>
              <span className="job-city">{job.sourceCity || '—'}</span>
              {job.sourceCompany && <span className="job-company">{job.sourceCompany}</span>}
            </div>

            <div className="job-stop end">
              <span className={`job-kicker${dueInMinutes !== null && dueInMinutes < 0 ? ' late' : ''}`}>
                {dueInMinutes === null
                  ? w.destination
                  : dueInMinutes < 0
                    ? w.lateBy(formatDuration(-dueInMinutes, isZh))
                    : w.dueIn(formatDuration(dueInMinutes, isZh))}
              </span>
              <span className="job-city">{job.destinationCity || '—'}</span>
              {job.destinationCompany && <span className="job-company">{job.destinationCompany}</span>}
            </div>
          </div>

          {spareMinutes !== null && (
            <div className="job-status-center">
              <span className={`job-spare-pill${isOnTime ? ' ontime' : ' late'}`}>
                <span className="job-spare-dot" />
                {isOnTime
                  ? w.onTimeSpare(formatDuration(spareMinutes, isZh))
                  : w.projectedLate(formatDuration(-spareMinutes, isZh))}
              </span>
            </div>
          )}

          {/* Sliding Truck Route Bar */}
          <div className="job-track-wrap" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <span className="job-track-dot start" />
            <div className="job-track-line">
              <div className="job-track-done" style={{ width: `${progress}%` }} />
            </div>
            <span className="job-truck-knob" style={{ left: `${progress}%` }} aria-hidden>
              <MiniTruckIcon />
            </span>
            <span className="job-track-dot end" />
          </div>

          {/* Big ETA + Remaining Distance Readout */}
          <div className="job-eta-line">
            <span className="job-eta-big">
              {etaMinutes !== null ? formatDuration(etaMinutes, isZh) : '—'}
            </span>
            <span className="job-eta-dist">
              {navMeters > 0
                ? w.leftDist(formatTripDistance(navMeters, text.decimal, mph))
                : plannedKm > 0
                  ? formatDistanceKm(plannedKm, mph, text.locale)
                  : ''}
            </span>
          </div>
        </article>

        {/* Card 2: Fuel Reachability Predictor Card */}
        <article className="job-card job-fuel-card">
          <div className="job-kicker">{w.fuelSection}</div>
          <div className={`job-fuel-headline${reachesDest ? '' : ' warn'}`}>
            {reachesDest ? w.reachesDestination : w.needsRefuel}
          </div>

          <div className="job-fuel-track">
            <span className="job-truck-knob static" aria-hidden>
              <MiniTruckIcon />
            </span>
            <div className="job-fuel-bar">
              {reachesDest ? (
                <>
                  <div className="job-fuel-seg used" style={{ width: `${fuelMarkerPct}%` }} />
                  <div className="job-fuel-seg reserve" style={{ width: `${100 - fuelMarkerPct}%` }} />
                </>
              ) : (
                <>
                  <div className="job-fuel-seg short-ok" style={{ width: `${fuelMarkerPct}%` }} />
                  <div className="job-fuel-seg short-miss" style={{ width: `${100 - fuelMarkerPct}%` }} />
                </>
              )}
              <span className="job-fuel-dest-dot" style={{ left: `${fuelMarkerPct}%` }} />
            </div>
          </div>

          <div className="job-fuel-foot">
            <div className="job-fuel-col">
              <span className="job-fuel-num">
                {navMeters > 0
                  ? formatTripDistance(navMeters, text.decimal, mph)
                  : formatDistanceKm(remainingKm, mph, text.locale)}
              </span>
              <span className="job-fuel-sub">{w.toDestination}</span>
            </div>
            <div className="job-fuel-col end">
              <span className={`job-fuel-num${reachesDest ? '' : ' warn'}`}>
                {reachesDest
                  ? `~${formatVolume(estFuelLeft, mph, text.locale)}`
                  : w.shortBy(formatDistanceKm(shortKm, mph, text.locale))}
              </span>
              <span className="job-fuel-sub">
                {reachesDest ? w.leftOnArrival : w.needsRefuel}
              </span>
            </div>
          </div>
        </article>

        {/* Card 3: Cargo, Reward, Damage & Trailer Strip */}
        <div className="job-bottom-grid">
          <article className="job-card job-compact-meta">
            <div className="job-compact-top">
              <div className="job-compact-title">
                <div className="job-badges">
                  <span className={`job-badge status ${job.cargoLoaded ? 'delivering' : 'pickup'}`}>
                    {job.cargoLoaded ? w.statusDelivering : w.statusPickup}
                  </span>
                  <span className="job-badge market">{marketLabel}</span>
                </div>
                <div className="job-cargo-name">{job.cargo || w.title}</div>
                <div className="job-meta">
                  {formatMass(job.cargoMass, mph, text.locale, text.decimal)}
                </div>
              </div>
              <div className="job-reward-box">
                <span className="job-kicker">{w.income}</span>
                <span className="job-reward">
                  {formatIncome(job.income, mph, isAts, text.locale, currency, gameCurrency, gameCurrencyInfo)}
                </span>
              </div>
            </div>

            <div className="job-damage-inline">
              <span className="job-kicker">{w.cargoDamage}</span>
              <div className="job-meter small">
                <div className={`job-meter-fill tone-${cargoTone}`} style={{ width: `${cargoDamage}%` }} />
              </div>
              <span className={`job-trailer-pct tone-${cargoTone}`}>{cargoDamage}%</span>
            </div>
          </article>

          <article className="job-card">
            <div className="job-card-head">
              <span className="job-kicker">{w.trailerStatus}</span>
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

/** Last Delivery Summary View (shown cleanly when a delivery completes). */
function DeliverySummary({
  delivery,
  mph,
  currency,
  gameCurrency,
  gameCurrencyInfo,
  isZh,
  onDismiss,
}: {
  delivery: CompletedDelivery
  mph: boolean
  currency: CurrencySetting
  gameCurrency: number | null
  gameCurrencyInfo: GameCurrencyInfo | null
  isZh: boolean
  onDismiss(): void
}) {
  const text = useText()
  const w = text.markplay.job
  // Guard against persisted WoT External Contracts (where SDK sent u32::MAX sentinel).
  const hasDeadline =
    delivery.hasDeadline !== false &&
    Number.isFinite(delivery.deadlineTotalMin) &&
    delivery.deadlineTotalMin > 0 &&
    delivery.deadlineTotalMin < 1_000_000 &&
    Number.isFinite(delivery.marginMin) &&
    Math.abs(delivery.marginMin) < 1_000_000
  const early = !hasDeadline || delivery.marginMin >= 0
  const dmgTone = wearTone(delivery.cargoDamagePct / 100)
  const timeFillPct = !hasDeadline
    ? 96
    : delivery.deadlineTotalMin > 0
      ? Math.max(12, Math.min(96, Math.round((delivery.durationMin / delivery.deadlineTotalMin) * 100)))
      : 75

  return (
    <section className="app-panel job-app" aria-label={text.apps.job}>
      <div className="job-summary-grid">
        {/* Left Hero Card: Delivery Reward & Completed Route */}
        <article className="job-card job-sum-hero">
          <div className="job-sum-top">
            <span className="job-kicker">{w.deliveryComplete}</span>
            <button type="button" className="job-dismiss-btn" onClick={onDismiss}>
              {w.dismissSummary}
            </button>
          </div>

          <div className="job-sum-reward-row">
            <span className="job-check-circle" aria-hidden>
              <CheckGlyph />
            </span>
            <div className="job-sum-reward-text">
              <div className="job-sum-money">
                +{formatIncome(delivery.income, mph, delivery.isAts, text.locale, currency, gameCurrency, gameCurrencyInfo)}
              </div>
              <div className="job-sum-cargo">
                {delivery.cargo}
                {delivery.cargoMass > 0
                  ? `, ${formatMass(delivery.cargoMass, mph, text.locale, text.decimal)}`
                  : ''}
              </div>
            </div>
          </div>

          <div className="job-sum-route-block">
            <div className="job-sum-route-line">
              <span className="job-track-dot start" />
              <div className="job-sum-line-bar" />
              <span className="job-check-small" aria-hidden>
                <CheckGlyph small />
              </span>
            </div>
            <div className="job-route-head">
              <div className="job-stop">
                <span className="job-city">{delivery.sourceCity || '—'}</span>
                {delivery.sourceCompany && <span className="job-company">{delivery.sourceCompany}</span>}
              </div>
              <div className="job-stop end">
                <span className="job-city">{delivery.destinationCity || '—'}</span>
                {delivery.destinationCompany && (
                  <span className="job-company">{delivery.destinationCompany}</span>
                )}
              </div>
            </div>
          </div>
        </article>

        {/* Right 3 Summary Cards: TIME, DAMAGE, THE RUN */}
        <div className="job-sum-right">
          {/* TIME Card */}
          <article className="job-card job-sum-card">
            <span className="job-kicker">{w.timeSection}</span>
            <div className={`job-sum-big ${early ? 'tone-good' : 'tone-critical'}`}>
              {!hasDeadline
                ? (isZh ? '準時送達' : 'Completed')
                : early
                  ? w.earlyBy(formatDuration(delivery.marginMin, isZh))
                  : w.lateBy(formatDuration(-delivery.marginMin, isZh))}
            </div>
            <div className="job-sum-time-track">
              <div className="job-sum-time-base">
                <div
                  className={`job-sum-time-seg ${early ? 'early' : 'late'}`}
                  style={
                    !hasDeadline
                      ? { left: '0%', width: '100%' }
                      : { left: `${early ? timeFillPct : 0}%`, width: `${early ? 100 - timeFillPct : 100}%` }
                  }
                />
              </div>
              <span
                className={`job-sum-time-check ${early ? 'early' : 'late'}`}
                style={{ left: `${early ? timeFillPct : 95}%` }}
              >
                <CheckGlyph small />
              </span>
              <span className="job-track-dot end" />
            </div>
            <div className="job-fuel-foot">
              <div className="job-fuel-col">
                <span className="job-sum-mini-val">+{formatDuration(delivery.durationMin, isZh)}</span>
                <span className="job-fuel-sub">{w.deliveredAt}</span>
              </div>
              <div className="job-fuel-col end">
                <span className="job-sum-mini-val">
                  {hasDeadline ? `+${formatDuration(delivery.deadlineTotalMin, isZh)}` : (isZh ? '外部合約' : 'External')}
                </span>
                <span className="job-fuel-sub">{w.deadlineLabel}</span>
              </div>
            </div>
          </article>

          {/* DAMAGE Card */}
          <article className="job-card job-sum-card">
            <span className="job-kicker">{w.damageSection}</span>
            <div className={`job-sum-big tone-${dmgTone}`}>{delivery.cargoDamagePct}%</div>
            <span className="job-fuel-sub">{w.cargoDamage}</span>
            <div className="job-meter">
              <div
                className={`job-meter-fill tone-${dmgTone}`}
                style={{ width: `${Math.max(2, delivery.cargoDamagePct)}%` }}
              />
            </div>
          </article>

          {/* THE RUN Card */}
          <article className="job-card job-sum-card">
            <span className="job-kicker">{w.theRunSection}</span>
            <div className="job-run-stats">
              <div className="job-run-col">
                <span className="job-run-val">{formatDistanceKm(delivery.drivenKm, mph, text.locale)}</span>
                <span className="job-fuel-sub">{w.drivenLabel}</span>
              </div>
              <div className="job-run-col">
                <span className="job-run-val">{formatDuration(delivery.durationMin, isZh)}</span>
                <span className="job-fuel-sub">{w.onTheJobLabel}</span>
              </div>
              <div className="job-run-col">
                <span className="job-run-val">~{formatVolume(delivery.fuelUsedLitres, mph, text.locale)}</span>
                <span className="job-fuel-sub">{w.fuelUsedLabel}</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}

function MiniTruckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 7h12v9H2z" />
      <path d="M14 10h4.5L21 13v3h-7v-6z" />
      <circle cx="6.5" cy="17.5" r="2" />
      <circle cx="17.5" cy="17.5" r="2" />
    </svg>
  )
}

function CheckGlyph({ small = false }: { small?: boolean }) {
  const size = small ? 14 : 30
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 13l4 4L19 7" />
    </svg>
  )
}
