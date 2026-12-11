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
} from './units'
import './vehicle.css'

/**
 * Vehicle Information App: truck overview, fuel & AdBlue levels/range/consumption, component wear
 * bars (engine, transmission, cabin, chassis, wheels, trailer), gauges (brake air, coolant, oil,
 * battery), auxiliaries, and active warning badges. Deliberately omits duplicate speedometer/RPM/gear.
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

  const fuel = Math.max(0, t?.fuel ?? 0)
  const fuelCap = Math.max(0, truck?.fuelCapacity ?? 0)
  const fuelPct = fuelCap > 0 ? Math.min(100, Math.round((fuel / fuelCap) * 100)) : 0
  const fuelLow = Boolean(t?.warningFuel) || (fuelCap > 0 && fuelPct <= 15)

  const adblue = Math.max(0, t?.adblue ?? 0)
  const adblueCap = Math.max(0, truck?.adblueCapacity ?? 0)
  const showAdblue = adblueCap > 0 || adblue > 0
  const adbluePct = adblueCap > 0 ? Math.min(100, Math.round((adblue / adblueCap) * 100)) : 0
  const adblueLow = Boolean(t?.warningAdblue) || (adblueCap > 0 && adbluePct <= 15)

  const trailerMaxWear = Math.max(
    t?.trailerWearBody ?? 0,
    t?.trailerWearChassis ?? 0,
    t?.trailerWearWheels ?? 0,
  )

  const wearItems = [
    { label: w.engine, ratio: t?.wearEngine ?? 0 },
    { label: w.transmission, ratio: t?.wearTransmission ?? 0 },
    { label: w.cabin, ratio: t?.wearCabin ?? 0 },
    { label: w.chassis, ratio: t?.wearChassis ?? 0 },
    { label: w.wheels, ratio: t?.wearWheels ?? 0 },
    ...(t?.trailerConnected ? [{ label: w.trailer, ratio: trailerMaxWear }] : []),
  ]

  const gauges = [
    {
      label: w.airPressure,
      value: t?.brakeAirPressure !== undefined ? formatPressure(t.brakeAirPressure, mph, text.decimal) : '—',
      warn: Boolean(t?.warningAirPressure || t?.warningAirEmergency),
    },
    {
      label: w.waterTemp,
      value: t?.waterTemperature !== undefined ? formatTemp(t.waterTemperature, mph) : '—',
      warn: Boolean(t?.warningWaterTemp),
    },
    {
      label: w.oilTemp,
      value: t?.oilTemperature !== undefined ? formatTemp(t.oilTemperature, mph) : '—',
      warn: false,
    },
    {
      label: w.oilPressure,
      value: t?.oilPressure !== undefined ? formatPressure(t.oilPressure, mph, text.decimal) : '—',
      warn: Boolean(t?.warningOilPressure),
    },
    {
      label: w.battery,
      value:
        t?.batteryVoltage !== undefined && t.batteryVoltage > 0
          ? `${t.batteryVoltage.toFixed(1).replace('.', text.decimal)} V`
          : '—',
      warn: Boolean(t?.warningBattery),
    },
  ]

  const retarderSteps = truck?.retarderSteps ?? 0
  const retarderLevel = t?.retarderLevel ?? 0
  const auxiliaries = [
    {
      label: w.retarder,
      active: retarderLevel > 0,
      text: retarderSteps > 0 ? `${retarderLevel}/${retarderSteps}` : retarderLevel > 0 ? String(retarderLevel) : w.off,
    },
    { label: w.motorBrake, active: Boolean(t?.motorBrake), text: t?.motorBrake ? w.on : w.off },
    { label: w.diffLock, active: Boolean(t?.differentialLock), text: t?.differentialLock ? w.on : w.off },
    { label: w.parkingBrake, active: Boolean(t?.parkingBrake), text: t?.parkingBrake ? w.on : w.off },
    { label: w.beacon, active: Boolean(t?.beacon), text: t?.beacon ? w.on : w.off },
    { label: w.hazard, active: Boolean(t?.hazardWarning), text: t?.hazardWarning ? w.on : w.off },
    { label: w.wipers, active: Boolean(t?.wipers), text: t?.wipers ? w.on : w.off },
    {
      label: t?.highBeam ? w.highBeam : w.lowBeam,
      active: Boolean(t?.highBeam || t?.lowBeam),
      text: t?.highBeam || t?.lowBeam ? w.on : w.off,
    },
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
      <div className="vh-scroll">
        {/* Overview header */}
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
            </div>
          </div>
          <div className="vh-odo-box">
            <span className="vh-label">{w.odometer}</span>
            <span className="vh-odo">{formatDistanceKm(t?.odometer ?? 0, mph, text.locale)}</span>
          </div>
        </header>

        {/* Warnings strip */}
        <div className={`vh-warnings${activeWarnings.length > 0 ? ' has-alerts' : ''}`}>
          {activeWarnings.length === 0 ? (
            <span className="vh-ok-pill">● {w.allClear}</span>
          ) : (
            activeWarnings.map((warn) => (
              <span key={warn.label} className={`vh-warn-pill${warn.critical ? ' critical' : ''}`}>
                ▲ {warn.label}
              </span>
            ))
          )}
        </div>

        {/* Main 2-column grid: Fuel/AdBlue + Wear & Health */}
        <div className="vh-grid">
          <article className="vh-card">
            <div className="vh-card-title">{w.fuel}</div>
            <div className="vh-tank-row">
              <div className="vh-tank-head">
                <span className="vh-tank-val">
                  {formatVolume(fuel, mph, text.locale)}
                  {fuelCap > 0 && <span className="vh-tank-cap"> / {formatVolume(fuelCap, mph, text.locale)}</span>}
                </span>
                {fuelCap > 0 && <span className={`vh-tank-pct${fuelLow ? ' warn' : ''}`}>{fuelPct}%</span>}
              </div>
              <div className="vh-bar">
                <div
                  className={`vh-bar-fill ${fuelLow ? 'tone-critical' : 'tone-fuel'}`}
                  style={{ width: `${fuelCap > 0 ? fuelPct : 0}%` }}
                />
              </div>
            </div>

            {showAdblue && (
              <div className="vh-tank-row">
                <div className="vh-tank-head">
                  <span className="vh-sub-label">
                    {w.adblue}: {formatVolume(adblue, mph, text.locale)}
                  </span>
                  {adblueCap > 0 && <span className={`vh-tank-pct${adblueLow ? ' warn' : ''}`}>{adbluePct}%</span>}
                </div>
                <div className="vh-bar small">
                  <div
                    className={`vh-bar-fill ${adblueLow ? 'tone-fair' : 'tone-adblue'}`}
                    style={{ width: `${adblueCap > 0 ? adbluePct : 0}%` }}
                  />
                </div>
              </div>
            )}

            <div className="vh-mini-stats">
              <div className="vh-mini-stat">
                <span className="vh-label">{w.range}</span>
                <span className="vh-mini-val">{formatDistanceKm(t?.fuelRange ?? 0, mph, text.locale)}</span>
              </div>
              <div className="vh-mini-stat">
                <span className="vh-label">{w.avgConsumption}</span>
                <span className="vh-mini-val">
                  {formatFuelEconomy(t?.fuelAvgConsumption ?? 0, mph, text.decimal)}
                </span>
              </div>
            </div>
          </article>

          <article className="vh-card">
            <div className="vh-card-title">{w.health}</div>
            <div className="vh-wear-list">
              {wearItems.map((item) => {
                const pct = clampPercent(item.ratio)
                const tone = wearTone(item.ratio)
                return (
                  <div key={item.label} className="vh-wear-row">
                    <span className="vh-wear-name">{item.label}</span>
                    <div className="vh-bar small">
                      <div className={`vh-bar-fill tone-${tone}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className={`vh-wear-pct tone-${tone}`}>{pct}%</span>
                  </div>
                )
              })}
            </div>
          </article>
        </div>

        {/* Gauges */}
        <article className="vh-card">
          <div className="vh-card-title">{w.gauges}</div>
          <div className="vh-gauges">
            {gauges.map((g) => (
              <div key={g.label} className={`vh-gauge${g.warn ? ' warn' : ''}`}>
                <span className="vh-label">{g.label}</span>
                <span className="vh-gauge-val">{g.value}</span>
              </div>
            ))}
          </div>
        </article>

        {/* Auxiliaries */}
        <article className="vh-card">
          <div className="vh-card-title">{w.auxiliaries}</div>
          <div className="vh-aux-grid">
            {auxiliaries.map((aux) => (
              <div key={aux.label} className={`vh-aux${aux.active ? ' on' : ''}`}>
                <span className="vh-aux-name">{aux.label}</span>
                <span className="vh-aux-state">{aux.text}</span>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}
