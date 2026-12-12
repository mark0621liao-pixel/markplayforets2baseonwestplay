import type { TwitchLanguage } from '../../../shared/host'

/** Official Twitch GraphQL `Language` enum codes supported by `twitch.rs` and `twitch.js`. */
export const SUPPORTED_TWITCH_LANGUAGES = new Set<TwitchLanguage>([
  'AR', 'BG', 'CS', 'DA', 'DE', 'EL', 'EN', 'ES', 'FI', 'FR', 'HI', 'HU', 'ID', 'IT',
  'JA', 'KO', 'NL', 'NO', 'PL', 'PT', 'RO', 'RU', 'SK', 'SV', 'TH', 'TL', 'TR', 'UK', 'VI', 'ZH',
])

export type TwitchLanguageChoice = 'AUTO' | TwitchLanguage

/** Maps any BCP 47 cabin locale (`zh-TW`, `de-DE`, `nb-NO`, `tr-TR`…) to its Twitch stream language (`ALL` if unsupported). */
export function twitchLanguageForLocale(locale: string): TwitchLanguage {
  const base = locale.trim().toLowerCase().replace(/_/g, '-').split('-')[0] ?? ''
  if (base === 'nb' || base === 'nn') return 'NO'
  if (base === 'fil') return 'TL'
  const upper = base.toUpperCase() as TwitchLanguage
  return SUPPORTED_TWITCH_LANGUAGES.has(upper) ? upper : 'ALL'
}

/** Resolves a persisted choice (`AUTO` or an explicit code) into the Twitch GraphQL language sent to the host. */
export function resolveTwitchLanguage(choice: TwitchLanguageChoice, locale: string): TwitchLanguage {
  return choice === 'AUTO' ? twitchLanguageForLocale(locale) : choice
}

/** Builds the quick-filter chips for Top Live: the user's own language first, then ALL, then popular global languages. */
export function twitchLanguageChoices(locale: string): TwitchLanguage[] {
  const local = twitchLanguageForLocale(locale)
  const ordered: TwitchLanguage[] = []
  const push = (code: TwitchLanguage) => {
    if (!ordered.includes(code)) ordered.push(code)
  }
  if (local !== 'ALL') push(local)
  push('ALL')
  for (const code of ['ZH', 'JA', 'EN', 'KO', 'DE', 'FR', 'ES', 'PT', 'RU', 'TR'] as TwitchLanguage[]) {
    push(code)
  }
  return ordered
}

/** Native display label for any Twitch language code (e.g. `DE` → `Deutsch`, `TR` → `Türkçe`). */
export function nativeTwitchLanguageName(code: TwitchLanguage): string {
  if (code === 'ALL') return 'All'
  const tag = code === 'NO' ? 'nb' : code.toLowerCase()
  try {
    const label = new Intl.DisplayNames([tag], { type: 'language' }).of(tag)
    if (label && label.toLowerCase() !== tag) {
      return label.charAt(0).toLocaleUpperCase(tag) + label.slice(1)
    }
  } catch {
    // Fallback to uppercase ISO code below.
  }
  return code
}
