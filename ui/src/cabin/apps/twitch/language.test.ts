import { describe, expect, it } from 'vitest'
import {
  nativeTwitchLanguageName,
  resolveTwitchLanguage,
  twitchLanguageChoices,
  twitchLanguageForLocale,
} from './language'

describe('Twitch global language auto-matching', () => {
  it('maps cabin locales to their matching official Twitch stream language', () => {
    expect(twitchLanguageForLocale('zh-TW')).toBe('ZH')
    expect(twitchLanguageForLocale('zh-CN')).toBe('ZH')
    expect(twitchLanguageForLocale('ja-JP')).toBe('JA')
    expect(twitchLanguageForLocale('ko-KR')).toBe('KO')
    expect(twitchLanguageForLocale('en-US')).toBe('EN')
    expect(twitchLanguageForLocale('de-DE')).toBe('DE')
    expect(twitchLanguageForLocale('fr-FR')).toBe('FR')
    expect(twitchLanguageForLocale('es-419')).toBe('ES')
    expect(twitchLanguageForLocale('pt-BR')).toBe('PT')
    expect(twitchLanguageForLocale('tr-TR')).toBe('TR')
    expect(twitchLanguageForLocale('pl-PL')).toBe('PL')
    expect(twitchLanguageForLocale('ru-RU')).toBe('RU')
    expect(twitchLanguageForLocale('nb')).toBe('NO')
    // Languages without a dedicated Twitch enum fall back cleanly to ALL.
    expect(twitchLanguageForLocale('hr-HR')).toBe('ALL')
    expect(twitchLanguageForLocale('ca-ES')).toBe('ALL')
  })

  it('puts the user language first in quick choices, followed by ALL without duplicates', () => {
    const twChoices = twitchLanguageChoices('zh-TW')
    expect(twChoices[0]).toBe('ZH')
    expect(twChoices[1]).toBe('ALL')
    expect(new Set(twChoices).size).toBe(twChoices.length)

    const plChoices = twitchLanguageChoices('pl-PL')
    expect(plChoices[0]).toBe('PL')
    expect(plChoices[1]).toBe('ALL')
    expect(new Set(plChoices).size).toBe(plChoices.length)

    const hrChoices = twitchLanguageChoices('hr-HR')
    expect(hrChoices[0]).toBe('ALL')
  })

  it('respects explicit user overrides while AUTO follows the active locale', () => {
    expect(resolveTwitchLanguage('AUTO', 'de-DE')).toBe('DE')
    expect(resolveTwitchLanguage('AUTO', 'zh-TW')).toBe('ZH')
    expect(resolveTwitchLanguage('JA', 'zh-TW')).toBe('JA')
    expect(resolveTwitchLanguage('ALL', 'zh-TW')).toBe('ALL')
  })

  it('returns readable native names for Twitch languages', () => {
    expect(nativeTwitchLanguageName('DE')).toBe('Deutsch')
    expect(nativeTwitchLanguageName('TR')).toBe('Türkçe')
    expect(nativeTwitchLanguageName('ALL')).toBe('All')
  })
})
