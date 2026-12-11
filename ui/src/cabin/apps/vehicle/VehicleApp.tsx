import type { ReactNode } from 'react'
import { useAppIcon } from '../../state/hooks'
import { useLive } from '../../state/store'
import { useText } from '../../state/text'
import {
  clampPercent,
  formatDistanceKm,
  formatFuelEconomy,
  formatPressure,
  formatTemp,
  formatVolume,
  wearTone,
  type WearTone,
} from './units'
import './vehicle.css'

/** Formats ETS2/ATS `displayedGear` into clean cockpit gear label (`D12`, `R1`, `N`). */
function formatGear(displayedGear: number | undefined): string {
  const g = Math.round(displayedGear ?? 0)
  if (g === 0) return 'N'
  if (g < 0) return `R${Math.abs(g)}`
  return `D${g}`
}

/**
 * MarkPlay Graphical Cockpit Trip Computer:
 * - Live SVG Speedometer & RPM Tachometer arc dials with gear, cruise control, and speed limit
 * - Stylized Truck + Semi-Trailer X-Ray Cutaway showing real-time color-coded wear & light beams
 * - Visual Fuel / AdBlue tank bars, 5 mini arc sensor dials, and illuminated dashboard tell-tales
 */
export function VehicleApp() {
  const text = useText()
  const w = text.markplay.vehicle
  const truck = useLive((state) => state.truck)
  const t = useLive((state) => state.telemetry)
  const mph = useLive((state) => state.mph)
  const icon = useAppIcon('vehicle')

  if (!t && !truck) {
    return (
      <section className="app-panel vehicle-app vehicle-empty" aria-label={text.apps.vehicle}>
        <img className="vehicle-empty-icon" src={icon} alt="" />
        <h1 className="vehicle-empty-title">{w.noTruck}</h1>
        <p className="vehicle-empty-hint">{w.noTruckHint}</p>
      </section>
    )
  }

  const speedFactor = mph ? 2.236936 : 3.6
  const speedUnit = mph ? 'mph' : 'km/h'
  const speedValue = Math.round(Math.abs(t?.speed ?? 0) * speedFactor)
  const speedMax = mph ? 90 : 140
  const speedRatio = Math.min(1, speedValue / speedMax)
  const limitValue = t && t.navigationSpeedLimit > 0 ? Math.round(t.navigationSpeedLimit * speedFactor) : 0
  const speeding = limitValue > 0 && speedValue > limitValue + 3
  const cruiseValue = t && t.cruiseControlSpeed > 0.5 ? Math.round(t.cruiseControlSpeed * speedFactor) : 0

  const rpm = Math.max(0, Math.round(t?.engineRpm ?? 0))
  const rpmMax = Math.max(2000, Math.round(truck?.rpmLimit ?? 2500))
  const rpmRatio = Math.min(1, rpm / rpmMax)
  const rpmRed = rpmRatio > 0.84

  const fuel = Math.max(0, t?.fuel ?? 0)
  const fuelCap = Math.max(0, truck?.fuelCapacity ?? 0)
  const fuelPct = fuelCap > 0 ? Math.min(100, Math.round((fuel / fuelCap) * 100)) : 0
  const fuelLow = Boolean(t?.warningFuel) || (fuelCap > 0 && fuelPct <= 15)

  const adblue = Math.max(0, t?.adblue ?? 0)
  const adblueCap = Math.max(0, truck?.adblueCapacity ?? 0)
  const showAdblue = adblueCap > 0 || adblue > 0
  const adbluePct = adblueCap > 0 ? Math.min(100, Math.round((adblue / adblueCap) * 100)) : 0
  const adblueLow = Boolean(t?.warningAdblue) || (adblueCap > 0 && adbluePct <= 15)

  const wearEngine = t?.wearEngine ?? 0
  const wearTrans = t?.wearTransmission ?? 0
  const wearCabin = t?.wearCabin ?? 0
  const wearChassis = t?.wearChassis ?? 0
  const wearWheels = t?.wearWheels ?? 0
  const trailerConnected = Boolean(t?.trailerConnected)
  const trailerMaxWear = Math.max(
    t?.trailerWearBody ?? 0,
    t?.trailerWearChassis ?? 0,
    t?.trailerWearWheels ?? 0,
  )

  const wearParts = [
    { key: 'engine', label: w.engine, ratio: wearEngine },
    { key: 'trans', label: w.transmission, ratio: wearTrans },
    { key: 'cabin', label: w.cabin, ratio: wearCabin },
    { key: 'chassis', label: w.chassis, ratio: wearChassis },
    { key: 'wheels', label: w.wheels, ratio: wearWheels },
    ...(trailerConnected ? [{ key: 'trailer', label: w.trailer, ratio: trailerMaxWear }] : []),
  ]

  const airPsi = t?.brakeAirPressure ?? 0
  const waterC = t?.waterTemperature ?? 0
  const oilC = t?.oilTemperature ?? 0
  const oilPsi = t?.oilPressure ?? 0
  const battV = t?.batteryVoltage ?? 0

  const miniDials = [
    {
      label: w.airPressure,
      value: t?.brakeAirPressure !== undefined ? formatPressure(airPsi, mph, text.decimal) : '—',
      ratio: Math.min(1, Math.max(0, airPsi / 145)),
      warn: Boolean(t?.warningAirPressure || t?.warningAirEmergency),
      accent: '#38bdf8',
    },
    {
      label: w.waterTemp,
      value: t?.waterTemperature !== undefined ? formatTemp(waterC, mph) : '—',
      ratio: Math.min(1, Math.max(0, (waterC - 40) / 80)),
      warn: Boolean(t?.warningWaterTemp),
      accent: '#fb923c',
    },
    {
      label: w.oilTemp,
      value: t?.oilTemperature !== undefined ? formatTemp(oilC, mph) : '—',
      ratio: Math.min(1, Math.max(0, (oilC - 40) / 90)),
      warn: false,
      accent: '#f59e0b',
    },
    {
      label: w.oilPressure,
      value: t?.oilPressure !== undefined ? formatPressure(oilPsi, mph, text.decimal) : '—',
      ratio: Math.min(1, Math.max(0, oilPsi / 90)),
      warn: Boolean(t?.warningOilPressure),
      accent: '#a78bfa',
    },
    {
      label: w.battery,
      value: battV > 0 ? `${battV.toFixed(1).replace('.', text.decimal)} V` : '—',
      ratio: Math.min(1, Math.max(0, (battV - 18) / 12)),
      warn: Boolean(t?.warningBattery),
      accent: '#34d399',
    },
  ]

  const retarderSteps = truck?.retarderSteps ?? 0
  const retarderLevel = t?.retarderLevel ?? 0

  const tellTales: { id: string; label: string; active: boolean; tone: 'green' | 'blue' | 'amber' | 'red'; badge?: string; glyph: ReactNode }[] = [
    { id: 'park', label: w.parkingBrake, active: Boolean(t?.parkingBrake), tone: 'red', glyph: <ParkGlyph /> },
    { id: 'diff', label: w.diffLock, active: Boolean(t?.differentialLock), tone: 'amber', glyph: <DiffGlyph /> },
    { id: 'ebrake', label: w.motorBrake, active: Boolean(t?.motorBrake), tone: 'amber', glyph: <EngineBrakeGlyph /> },
    {
      id: 'retarder',
      label: w.retarder,
      active: retarderLevel > 0,
      tone: 'amber',
      badge: retarderLevel > 0 ? (retarderSteps > 0 ? `${retarderLevel}/${retarderSteps}` : `${retarderLevel}`) : undefined,
      glyph: <RetarderGlyph />,
    },
    {
      id: 'beam',
      label: t?.highBeam ? w.highBeam : w.lowBeam,
      active: Boolean(t?.highBeam || t?.lowBeam),
      tone: t?.highBeam ? 'blue' : 'green',
      glyph: <BeamGlyph high={Boolean(t?.highBeam)} />,
    },
    { id: 'beacon', label: w.beacon, active: Boolean(t?.beacon), tone: 'amber', glyph: <BeaconGlyph /> },
    { id: 'hazard', label: w.hazard, active: Boolean(t?.hazardWarning), tone: 'red', glyph: <HazardGlyph /> },
    { id: 'wipers', label: w.wipers, active: Boolean(t?.wipers), tone: 'blue', glyph: <WiperGlyph /> },
  ]

  const activeWarnings = [
    t?.warningAirEmergency && { label: w.warnAirEmergency, critical: true },
    t?.warningAirPressure && !t?.warningAirEmergency && { label: w.warnAir, critical: false },
    t?.warningOilPressure && { label: w.warnOil, critical: true },
    t?.warningWaterTemp && { label: w.warnWater, critical: true },
    t?.warningBattery && { label: w.warnBattery, critical: false },
    t?.warningFuel && { label: w.warnFuel, critical: false },
    t?.warningAdblue && { label: w.warnAdblue, critical: false },
  ].filter((x): x is { label: string; critical: boolean } => Boolean(x))

  const title = [truck?.brand, truck?.name].filter(Boolean).join(' ') || w.title

  return (
    <section className="app-panel vehicle-app" aria-label={text.apps.vehicle}>
      <div className="vh-cockpit">
        {/* Top Cockpit Header */}
        <header className="vh-header">
          <div className="vh-identity">
            <h1 className="vh-title">{title}</h1>
            <div className="vh-chips">
              {truck?.plate && (
                <span className="vh-plate">
                  {truck.plateCountry ? `${truck.plateCountry.slice(0, 3).toUpperCase()} · ` : ''}
                  {truck.plate}
                </span>
              )}
              {truck?.axles ? <span className="vh-chip">{w.axles(truck.axles)}</span> : null}
              <span className="vh-chip odo">{formatDistanceKm(t?.odometer ?? 0, mph, text.locale)}</span>
            </div>
          </div>

          <div className="vh-status-strip">
            {activeWarnings.length === 0 ? (
              <span className="vh-ok-pill">
                <span className="vh-status-dot" />
                {w.allClear}
              </span>
            ) : (
              activeWarnings.slice(0, 3).map((warn) => (
                <span key={warn.label} className={`vh-warn-pill${warn.critical ? ' critical' : ''}`}>
                  ▲ {warn.label}
                </span>
              ))
            )}
          </div>
        </header>

        {/* Hero Row: Speedometer Arc + Truck Cutaway Diagram + RPM Arc */}
        <div className="vh-hero">
          {/* Speedometer Dial */}
          <article className="vh-dial-card">
            <div className="vh-blinkers" aria-hidden>
              <span className={`vh-blinker${t?.leftBlinker ? ' on' : ''}`}>◀</span>
              {limitValue > 0 && (
                <span className={`vh-speed-limit${speeding ? ' over' : ''}`}>{limitValue}</span>
              )}
              <span className={`vh-blinker${t?.rightBlinker ? ' on' : ''}`}>▶</span>
            </div>
            <ArcDial
              ratio={speedRatio}
              value={String(speedValue)}
              unit={speedUnit}
              accent={speeding ? '#ef4444' : '#38bdf8'}
              subPill={
                <div className="vh-dial-badges">
                  <span className="vh-gear-pill">{formatGear(t?.displayedGear)}</span>
                  {cruiseValue > 0 && <span className="vh-cc-pill">CC {cruiseValue}</span>}
                </div>
              }
            />
          </article>

          {/* Center Graphical Truck + Trailer Cutaway Schematic */}
          <article className="vh-schematic-card">
            <TruckCutaway
              cabinTone={wearTone(wearCabin)}
              engineTone={wearTone(wearEngine)}
              transTone={wearTone(wearTrans)}
              chassisTone={wearTone(wearChassis)}
              wheelsTone={wearTone(wearWheels)}
              trailerConnected={trailerConnected}
              trailerTone={wearTone(trailerMaxWear)}
              lowBeam={Boolean(t?.lowBeam)}
              highBeam={Boolean(t?.highBeam)}
              beacon={Boolean(t?.beacon)}
              hazard={Boolean(t?.hazardWarning)}
            />
            <div className="vh-part-pills">
              {wearParts.map((part) => {
                const health = Math.max(0, 100 - clampPercent(part.ratio))
                const tone = wearTone(part.ratio)
                return (
                  <div key={part.key} className={`vh-part-pill tone-${tone}`}>
                    <span className="vh-part-dot" />
                    <span className="vh-part-name">{part.label}</span>
                    <span className="vh-part-val">{health}%</span>
                  </div>
                )
              })}
            </div>
          </article>

          {/* RPM Tachometer Dial */}
          <article className="vh-dial-card">
            <div className="vh-rpm-head">
              <span className={`vh-eng-pill${t?.engineEnabled ? ' on' : ''}`}>
                {t?.engineEnabled ? 'RPM' : 'OFF'}
              </span>
              {retarderLevel > 0 && <span className="vh-ret-pill">R{retarderLevel}</span>}
            </div>
            <ArcDial
              ratio={rpmRatio}
              value={rpm > 0 ? String(rpm) : '0'}
              unit="RPM"
              accent={rpmRed ? '#ef4444' : rpm >= 1000 && rpm <= 1550 ? '#22c55e' : '#a78bfa'}
              subPill={
                <div className="vh-dial-badges">
                  <span className="vh-rpm-sub">
                    {formatDistanceKm(t?.fuelRange ?? 0, mph, text.locale)}
                  </span>
                </div>
              }
            />
          </article>
        </div>

        {/* Bottom Row: Fuel/AdBlue Tanks + Mini Sensor Dials & Tell-Tales */}
        <div className="vh-bottom">
          <article className="vh-panel vh-tanks-panel">
            <div className="vh-tank-block">
              <div className="vh-tank-top">
                <span className="vh-tank-title">
                  <FuelGlyph /> {w.fuel}
                </span>
                <span className={`vh-tank-pct${fuelLow ? ' warn' : ''}`}>
                  {fuelCap > 0 ? `${fuelPct}%` : formatVolume(fuel, mph, text.locale)}
                </span>
              </div>
              <div className="vh-liquid-bar">
                <div
                  className={`vh-liquid-fill${fuelLow ? ' warn' : ' fuel'}`}
                  style={{ width: `${fuelCap > 0 ? fuelPct : 0}%` }}
                />
              </div>
              <div className="vh-tank-foot">
                <span>
                  {formatVolume(fuel, mph, text.locale)}
                  {fuelCap > 0 ? ` / ${formatVolume(fuelCap, mph, text.locale)}` : ''}
                </span>
                <span>{formatFuelEconomy(t?.fuelAvgConsumption ?? 0, mph, text.decimal)}</span>
              </div>
            </div>

            {showAdblue && (
              <div className="vh-tank-block compact">
                <div className="vh-tank-top">
                  <span className="vh-tank-title sub">{w.adblue}</span>
                  <span className={`vh-tank-pct sub${adblueLow ? ' warn' : ''}`}>
                    {adblueCap > 0 ? `${adbluePct}%` : formatVolume(adblue, mph, text.locale)}
                  </span>
                </div>
                <div className="vh-liquid-bar thin">
                  <div
                    className={`vh-liquid-fill${adblueLow ? ' warn' : ' adblue'}`}
                    style={{ width: `${adblueCap > 0 ? adbluePct : 0}%` }}
                  />
                </div>
              </div>
            )}
          </article>

          <article className="vh-panel vh-cluster-panel">
            <div className="vh-mini-dials">
              {miniDials.map((d) => (
                <MiniArcGauge
                  key={d.label}
                  label={d.label}
                  value={d.value}
                  ratio={d.ratio}
                  accent={d.warn ? '#ef4444' : d.accent}
                  warn={d.warn}
                />
              ))}
            </div>
            <div className="vh-telltales">
              {tellTales.map((lamp) => (
                <div
                  key={lamp.id}
                  className={`vh-lamp${lamp.active ? ` on tone-${lamp.tone}` : ''}`}
                  title={lamp.label}
                >
                  <span className="vh-lamp-icon">{lamp.glyph}</span>
                  <span className="vh-lamp-label">{lamp.badge ?? lamp.label}</span>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}

/** 240-degree glowing cockpit arc dial (Speedometer & Tachometer). */
function ArcDial({
  ratio,
  value,
  unit,
  accent,
  subPill,
}: {
  ratio: number
  value: string
  unit: string
  accent: string
  subPill?: ReactNode
}) {
  const r = 74
  const c = 2 * Math.PI * r
  const arcLen = c * (240 / 360)
  const filled = arcLen * Math.max(0, Math.min(1, ratio))

  return (
    <div className="vh-arc-wrap">
      <svg viewBox="0 0 180 180" className="vh-arc-svg" aria-hidden>
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke="var(--vh-track)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${arcLen} ${c}`}
          transform="rotate(150 90 90)"
        />
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke={accent}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c}`}
          transform="rotate(150 90 90)"
          className="vh-arc-progress"
        />
      </svg>
      <div className="vh-arc-center">
        <div className="vh-arc-val">{value}</div>
        <div className="vh-arc-unit">{unit}</div>
        {subPill}
      </div>
    </div>
  )
}

/** Compact semi-circular instrument gauge (Air, Water, Oil, Battery). */
function MiniArcGauge({
  label,
  value,
  ratio,
  accent,
  warn,
}: {
  label: string
  value: string
  ratio: number
  accent: string
  warn: boolean
}) {
  const r = 30
  const half = Math.PI * r
  const filled = half * Math.max(0.04, Math.min(1, ratio))
  return (
    <div className={`vh-mini-gauge${warn ? ' warn' : ''}`}>
      <svg viewBox="0 0 76 46" className="vh-mini-svg" aria-hidden>
        <path
          d="M 8 40 A 30 30 0 0 1 68 40"
          fill="none"
          stroke="var(--vh-track)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 8 40 A 30 30 0 0 1 68 40"
          fill="none"
          stroke={accent}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${half * 2}`}
        />
      </svg>
      <div className="vh-mini-val">{value}</div>
      <div className="vh-mini-lbl">{label}</div>
    </div>
  )
}

function toneColor(tone: WearTone): string {
  if (tone === 'critical') return '#ef4444'
  if (tone === 'fair') return '#f59e0b'
  return '#22c55e'
}

/** Stylized European Tractor + Semi-Trailer X-Ray Schematic with live wear colors & lighting beams. */
function TruckCutaway({
  cabinTone,
  engineTone,
  transTone,
  chassisTone,
  wheelsTone,
  trailerConnected,
  trailerTone,
  lowBeam,
  highBeam,
  beacon,
  hazard,
}: {
  cabinTone: WearTone
  engineTone: WearTone
  transTone: WearTone
  chassisTone: WearTone
  wheelsTone: WearTone
  trailerConnected: boolean
  trailerTone: WearTone
  lowBeam: boolean
  highBeam: boolean
  beacon: boolean
  hazard: boolean
}) {
  const cabC = toneColor(cabinTone)
  const engC = toneColor(engineTone)
  const trnC = toneColor(transTone)
  const chsC = toneColor(chassisTone)
  const whlC = toneColor(wheelsTone)
  const trlC = trailerConnected ? toneColor(trailerTone) : 'rgba(148,163,184,0.28)'

  return (
    <svg viewBox="0 0 540 165" className="vh-truck-svg" role="img" aria-label="Truck schematic">
      <defs>
        <linearGradient id="vh-beam-low" x1="1" y1="0.5" x2="0" y2="0.5">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="vh-beam-high" x1="1" y1="0.5" x2="0" y2="0.5">
          <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Road baseline */}
      <line x1="20" y1="146" x2="520" y2="146" stroke="var(--vh-track)" strokeWidth="2.5" strokeLinecap="round" />

      {/* Live Headlight Beam Cone (faces left) */}
      {(lowBeam || highBeam) && (
        <polygon
          points={highBeam ? '108,108 10,82 10,142' : '108,112 36,102 36,142'}
          fill={highBeam ? 'url(#vh-beam-high)' : 'url(#vh-beam-low)'}
        />
      )}

      {/* Live Roof Beacon Halo */}
      {beacon && (
        <g className="vh-beacon-pulse">
          <circle cx="155" cy="24" r="14" fill="#f59e0b" opacity="0.28" />
          <circle cx="155" cy="24" r="5" fill="#fbbf24" />
        </g>
      )}

      {/* Semi-Trailer Body */}
      <g opacity={trailerConnected ? 1 : 0.32}>
        <rect
          x="244"
          y="26"
          width="264"
          height="84"
          rx="10"
          fill={trlC}
          fillOpacity={trailerConnected ? 0.14 : 0.04}
          stroke={trlC}
          strokeWidth="2.6"
          strokeDasharray={trailerConnected ? undefined : '7 6'}
        />
        {/* Trailer side ribs */}
        <line x1="296" y1="34" x2="296" y2="102" stroke={trlC} strokeOpacity="0.3" strokeWidth="1.5" />
        <line x1="352" y1="34" x2="352" y2="102" stroke={trlC} strokeOpacity="0.3" strokeWidth="1.5" />
        <line x1="408" y1="34" x2="408" y2="102" stroke={trlC} strokeOpacity="0.3" strokeWidth="1.5" />
        <line x1="464" y1="34" x2="464" y2="102" stroke={trlC} strokeOpacity="0.3" strokeWidth="1.5" />
        {/* Trailer chassis */}
        <rect x="252" y="112" width="248" height="10" rx="4" fill={trlC} fillOpacity="0.55" />
        {/* Trailer triple axles */}
        {[404, 442, 480].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="130" r="15" fill="#111827" stroke={trlC} strokeWidth="3.2" />
            <circle cx={cx} cy="130" r="6" fill={trlC} fillOpacity="0.7" />
          </g>
        ))}
      </g>

      {/* Tractor Cab Shell */}
      <path
        d="M 118 32 L 222 32 Q 230 32 230 40 L 230 112 L 106 112 L 106 76 Q 106 42 118 32 Z"
        fill={cabC}
        fillOpacity="0.16"
        stroke={cabC}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Cab Windshield */}
      <path
        d="M 122 44 L 160 44 L 160 76 L 114 76 Q 116 54 122 44 Z"
        fill="#38bdf8"
        fillOpacity="0.22"
        stroke={cabC}
        strokeWidth="1.8"
      />

      {/* Engine Block (front lower cab cutaway) */}
      <rect x="122" y="84" width="42" height="24" rx="5" fill={engC} fillOpacity="0.35" stroke={engC} strokeWidth="2.4" />
      <line x1="132" y1="90" x2="154" y2="90" stroke={engC} strokeWidth="2" />
      <line x1="132" y1="98" x2="154" y2="98" stroke={engC} strokeWidth="2" />

      {/* Transmission / Gearbox (behind engine) */}
      <rect x="170" y="88" width="38" height="18" rx="4" fill={trnC} fillOpacity="0.38" stroke={trnC} strokeWidth="2.4" />

      {/* Tractor Chassis Rail + Fifth Wheel */}
      <rect x="104" y="114" width="168" height="11" rx="4" fill={chsC} fillOpacity="0.65" stroke={chsC} strokeWidth="1.6" />
      <rect x="228" y="106" width="30" height="8" rx="3" fill={chsC} />

      {/* Tractor Wheels (steer + drive axle) */}
      {[138, 232, 268].map((cx, i) => (
        <g key={cx} opacity={i === 2 && !trailerConnected ? 0.85 : 1}>
          <circle cx={cx} cy="130" r="16" fill="#111827" stroke={whlC} strokeWidth="3.6" />
          <circle cx={cx} cy="130" r="6.5" fill={whlC} fillOpacity="0.75" />
        </g>
      ))}

      {/* Hazard lights */}
      {hazard && (
        <g className="vh-beacon-pulse">
          <circle cx="107" cy="108" r="5" fill="#fb923c" />
          <circle cx="508" cy="112" r="5" fill="#fb923c" />
        </g>
      )}
    </svg>
  )
}

function FuelGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 20V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15" />
      <path d="M15 11h2a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2v0a2 2 0 0 0 2-2V9.8a2 2 0 0 0-.6-1.4L19 5" />
      <path d="M4 11h11" />
    </svg>
  )
}

function ParkGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="8" />
      <path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3" />
    </svg>
  )
}

function DiffGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 5v14M18 5v14M6 12h12" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" />
    </svg>
  )
}

function EngineBrakeGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="7" width="16" height="10" rx="2.5" />
      <path d="M9 7V5h6v2M9 12h6" />
    </svg>
  )
}

function RetarderGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 8v4l3 2" />
    </svg>
  )
}

function BeamGlyph({ high }: { high: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M13 6a6 6 0 0 1 0 12h-2V6h2z" />
      <path d={high ? 'M3 8h5M3 12h5M3 16h5' : 'M3 10l5 1.5M3 14l5 1.5M3 18l5 1.5'} />
    </svg>
  )
}

function BeaconGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 18h10l-1-7a4 4 0 0 0-8 0l-1 7z" />
      <path d="M12 2v3M4 7l2 1.5M20 7l-2 1.5" />
    </svg>
  )
}

function HazardGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 4L3 19h18L12 4z" />
      <path d="M12 10v4M12 16.8h.01" />
    </svg>
  )
}

function WiperGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 17a9 9 0 0 1 16 0" />
      <path d="M12 17l5-9" />
    </svg>
  )
}
