import type { GameCurrencyInfo } from '../../../shared/host'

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

export type CurrencyCode =
  | 'EUR'
  | 'JPY'
  | 'TWD'
  | 'USD'
  | 'GBP'
  | 'CNY'
  | 'KRW'
  | 'CHF'
  | 'PLN'
  | 'CZK'
  | 'HUF'
  | 'DKK'
  | 'SEK'
  | 'NOK'
  | 'RUB'
  | 'BGN'
  | 'RON'
  | 'TRY'

export type CurrencySetting = 'auto' | CurrencyCode

interface CurrencyInfo {
  symbol: string
  suffix?: boolean
  /** Approximate units per 1 EUR (ETS2 internal base currency). */
  perEur: number
  zh: string
  en: string
}

const CURRENCY_INFO: Record<CurrencyCode, CurrencyInfo> = {
  EUR: { symbol: '€', perEur: 1, zh: '歐元 (EUR)', en: 'Euro (EUR)' },
  JPY: { symbol: '¥', perEur: 160, zh: '日圓 (JPY)', en: 'Japanese Yen (JPY)' },
  TWD: { symbol: 'NT$', perEur: 35, zh: '新台幣 (TWD)', en: 'New Taiwan Dollar (TWD)' },
  USD: { symbol: '$', perEur: 1.1, zh: '美元 (USD)', en: 'US Dollar (USD)' },
  GBP: { symbol: '£', perEur: 0.85, zh: '英鎊 (GBP)', en: 'British Pound (GBP)' },
  CNY: { symbol: '¥', perEur: 7.8, zh: '人民幣 (CNY)', en: 'Chinese Yuan (CNY)' },
  KRW: { symbol: '₩', perEur: 1450, zh: '韓元 (KRW)', en: 'South Korean Won (KRW)' },
  CHF: { symbol: 'CHF ', perEur: 1.0, zh: '瑞士法郎 (CHF)', en: 'Swiss Franc (CHF)' },
  PLN: { symbol: ' zł', suffix: true, perEur: 4.3, zh: '波蘭茲羅提 (PLN)', en: 'Polish Złoty (PLN)' },
  CZK: { symbol: ' Kč', suffix: true, perEur: 25, zh: '捷克克朗 (CZK)', en: 'Czech Koruna (CZK)' },
  HUF: { symbol: ' Ft', suffix: true, perEur: 390, zh: '匈牙利福林 (HUF)', en: 'Hungarian Forint (HUF)' },
  DKK: { symbol: ' kr', suffix: true, perEur: 7.5, zh: '丹麥克朗 (DKK)', en: 'Danish Krone (DKK)' },
  SEK: { symbol: ' kr', suffix: true, perEur: 11.4, zh: '瑞典克朗 (SEK)', en: 'Swedish Krona (SEK)' },
  NOK: { symbol: ' kr', suffix: true, perEur: 11.6, zh: '挪威克朗 (NOK)', en: 'Norwegian Krone (NOK)' },
  RUB: { symbol: '₽', perEur: 100, zh: '俄羅斯盧布 (RUB)', en: 'Russian Ruble (RUB)' },
  BGN: { symbol: ' лв', suffix: true, perEur: 1.96, zh: '保加利亞列弗 (BGN)', en: 'Bulgarian Lev (BGN)' },
  RON: { symbol: ' lei', suffix: true, perEur: 5.0, zh: '羅馬尼亞列伊 (RON)', en: 'Romanian Leu (RON)' },
  TRY: { symbol: '₺', perEur: 36, zh: '土耳其里拉 (TRY)', en: 'Turkish Lira (TRY)' },
}

/** Vanilla ETS2 `g_currency` index order in `def/economy_data.sii`. */
const ETS2_GAME_CURRENCIES: readonly CurrencyCode[] = [
  'EUR',
  'CHF',
  'CZK',
  'GBP',
  'PLN',
  'HUF',
  'DKK',
  'SEK',
  'NOK',
  'RUB',
  'BGN',
  'RON',
  'TRY',
]

/** Choices shown in Settings › Currency. */
export const CURRENCY_SETTINGS: readonly CurrencySetting[] = [
  'auto',
  'EUR',
  'JPY',
  'TWD',
  'USD',
  'GBP',
  'CNY',
  'KRW',
  'CHF',
  'PLN',
  'CZK',
  'SEK',
  'NOK',
  'DKK',
  'HUF',
  'TRY',
]

export function isCurrencySetting(value: unknown): value is CurrencySetting {
  return value === 'auto' || (typeof value === 'string' && value in CURRENCY_INFO)
}

export function currencyOptionLabel(
  setting: CurrencySetting,
  isZh: boolean,
  detected?: GameCurrencyInfo | null,
): string {
  if (setting === 'auto') {
    if (detected?.code) {
      const sign = (detected.prefix || detected.suffix).trim()
      const tag = sign ? `${sign} ${detected.code}` : detected.code
      return isZh ? `自動（跟隨遊戲設定：${tag}）` : `Automatic (Game: ${tag})`
    }
    return isZh ? '自動（跟隨遊戲設定）' : 'Automatic (Game)'
  }
  const info = CURRENCY_INFO[setting]
  return `${info.symbol.trim()}  ${isZh ? info.zh : info.en}`
}

export function currencyShortLabel(
  setting: CurrencySetting,
  isZh: boolean,
  detected?: GameCurrencyInfo | null,
): string {
  if (setting === 'auto') {
    if (detected?.code) {
      return isZh ? `自動 (${detected.code})` : `Auto (${detected.code})`
    }
    return isZh ? '自動' : 'Auto'
  }
  return `${CURRENCY_INFO[setting].symbol.trim()} ${setting}`
}

export function resolveCurrency(
  setting: CurrencySetting,
  mph: boolean,
  isAts: boolean,
  gameCurrencyIndex: number | null,
): CurrencyCode {
  if (setting !== 'auto') return setting
  if (isAts) return 'USD'
  if (typeof gameCurrencyIndex === 'number' && gameCurrencyIndex >= 0 && gameCurrencyIndex < ETS2_GAME_CURRENCIES.length) {
    return ETS2_GAME_CURRENCIES[gameCurrencyIndex]
  }
  return mph ? 'GBP' : 'EUR'
}

export function formatIncome(
  amount: number,
  mph: boolean,
  isAts: boolean,
  locale: string,
  currencySetting: CurrencySetting = 'auto',
  gameCurrencyIndex: number | null = null,
  gameCurrencyInfo: GameCurrencyInfo | null = null,
): string {
  if (!Number.isFinite(amount) || amount <= 0) return '—'
  if (
    currencySetting === 'auto' &&
    gameCurrencyInfo &&
    Number.isFinite(gameCurrencyInfo.ratio) &&
    gameCurrencyInfo.ratio > 0
  ) {
    const converted = Math.round(amount * gameCurrencyInfo.ratio)
    const formatted = converted.toLocaleString(locale)
    const prefix = gameCurrencyInfo.prefix ?? ''
    const suffix = gameCurrencyInfo.suffix ?? ''
    if (prefix.trim() || suffix.trim()) {
      return `${prefix}${formatted}${suffix}`
    }
    if (gameCurrencyInfo.code in CURRENCY_INFO) {
      const known = CURRENCY_INFO[gameCurrencyInfo.code as CurrencyCode]
      return known.suffix ? `${formatted}${known.symbol}` : `${known.symbol}${formatted}`
    }
    return `${gameCurrencyInfo.code} ${formatted}`
  }
  const code = resolveCurrency(currencySetting, mph, isAts, gameCurrencyIndex)
  const info = CURRENCY_INFO[code]
  const basePerEur = isAts ? CURRENCY_INFO.USD.perEur : 1
  const converted = Math.round(amount * (info.perEur / basePerEur))
  const formatted = converted.toLocaleString(locale)
  return info.suffix ? `${formatted}${info.symbol}` : `${info.symbol}${formatted}`
}
