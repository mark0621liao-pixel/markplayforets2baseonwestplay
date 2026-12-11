/**
 * Metric / Imperial unit formatting & wear severity helpers for Job and Vehicle screens.
 * Follows the game profile's `mph` flag (`g_mph` in ETS2/ATS).
 */

const KM_PER_MILE = 1.609344
const LITRES_PER_US_GAL = 3.785411784
const PSI_TO_BAR = 0.06894757
const LB_PER_KG = 2.20462262
const MPG_NUMERATOR = 235.214583

export type WearTone = 'good' | 'fair' | 'critical'

/** Wear ratio (0..1) → green (<10%), amber (10..25%), red (>25%). */
export function wearTone(ratio: number): WearTone {
  const pct = clampPercent(ratio)
  if (pct > 25) return 'critical'
  if (pct >= 10) return 'fair'
  return 'good'
}

export function clampPercent(ratio: number | undefined): number {
  if (typeof ratio !== 'number' || !Number.isFinite(ratio)) return 0
  return Math.max(0, Math.min(100, Math.round(ratio * 100)))
}

export function formatDistanceKm(km: number, mph: boolean, locale: string, decimals = 0): string {
  const value = Math.max(0, Number.isFinite(km) ? km : 0)
  const converted = mph ? value / KM_PER_MILE : value
  const formatted = converted.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return `${formatted} ${mph ? 'mi' : 'km'}`
}

export function formatVolume(litres: number, mph: boolean, locale: string): string {
  const value = Math.max(0, Number.isFinite(litres) ? litres : 0)
  const converted = mph ? value / LITRES_PER_US_GAL : value
  const formatted = Math.round(converted).toLocaleString(locale)
  return `${formatted} ${mph ? 'gal' : 'L'}`
}

/** `litresPerKm` comes from SCS `truck.fuel.consumption.average`. */
export function formatFuelEconomy(litresPerKm: number, mph: boolean, decimal: string): string {
  if (!Number.isFinite(litresPerKm) || litresPerKm <= 0.001) return '—'
  const lPer100 = litresPerKm * 100
  if (mph) {
    const mpg = MPG_NUMERATOR / lPer100
    return `${mpg.toFixed(1).replace('.', decimal)} mpg`
  }
  return `${lPer100.toFixed(1).replace('.', decimal)} L/100km`
}

/** `celsius` comes from SCS water/oil temperature channels. */
export function formatTemp(celsius: number, mph: boolean): string {
  if (!Number.isFinite(celsius)) return '—'
  const value = mph ? (celsius * 9) / 5 + 32 : celsius
  return `${Math.round(value)}°${mph ? 'F' : 'C'}`
}

/** `psi` comes from SCS brake air pressure & oil pressure channels. */
export function formatPressure(psi: number, mph: boolean, decimal: string): string {
  if (!Number.isFinite(psi)) return '—'
  if (mph) return `${Math.round(psi)} psi`
  return `${(psi * PSI_TO_BAR).toFixed(1).replace('.', decimal)} bar`
}

export function formatMass(kg: number, mph: boolean, locale: string, decimal: string): string {
  if (!Number.isFinite(kg) || kg <= 0) return '—'
  if (mph) {
    const lb = Math.round(kg * LB_PER_KG)
    return `${lb.toLocaleString(locale)} lb`
  }
  if (kg >= 1000) {
    return `${(kg / 1000).toFixed(1).replace('.', decimal)} t`
  }
  return `${Math.round(kg).toLocaleString(locale)} kg`
}

export function formatIncome(amount: number, mph: boolean, isAts: boolean, locale: string): string {
  if (!Number.isFinite(amount) || amount <= 0) return '—'
  const symbol = isAts || mph ? '$' : '€'
  return `${symbol}${Math.round(amount).toLocaleString(locale)}`
}
