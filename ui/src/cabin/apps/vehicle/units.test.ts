import { describe, expect, it } from 'vitest'
import { currencyOptionLabel, currencyShortLabel, formatIncome } from './units'

describe('formatIncome with dynamic game economy currency', () => {
  it('uses exact mod ratio and prefix when in automatic mode (Project Japan JPY)', () => {
    const jpy = { index: 13, code: 'JPY', ratio: 160, prefix: '¥', suffix: '' }
    expect(formatIncome(4219, false, false, 'en-US', 'auto', 13, jpy)).toBe('¥675,040')
  })

  it('supports suffix currency signs from economy_data.sii', () => {
    const jpySuffix = { index: 1, code: 'JPY', ratio: 150, prefix: '', suffix: ' 円' }
    expect(formatIncome(1000, false, false, 'en-US', 'auto', 1, jpySuffix)).toBe('150,000 円')
  })

  it('still allows manual override even when game currency is detected', () => {
    const jpy = { index: 13, code: 'JPY', ratio: 160, prefix: '¥', suffix: '' }
    expect(formatIncome(100, false, false, 'en-US', 'EUR', 13, jpy)).toBe('€100')
    expect(formatIncome(100, false, false, 'en-US', 'TWD', 13, jpy)).toBe('NT$3,500')
  })

  it('shows detected currency code in Automatic settings labels', () => {
    const jpy = { index: 13, code: 'JPY', ratio: 160, prefix: '¥', suffix: '' }
    expect(currencyShortLabel('auto', true, jpy)).toBe('自動 (JPY)')
    expect(currencyOptionLabel('auto', true, jpy)).toBe('自動（跟隨遊戲設定：¥ JPY）')
  })
})
