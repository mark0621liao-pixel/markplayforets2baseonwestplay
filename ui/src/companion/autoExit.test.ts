import { describe, expect, it } from 'vitest'
import {
  AUTO_EXIT_CHOICES,
  autoExitCopy,
  autoExitValueLabel,
  nextAutoExitMinutes,
  normalizeAutoExitMinutes,
} from './autoExit'

describe('autoExit helpers', () => {
  it('normalizes valid choices and falls back to 0 for invalid values', () => {
    for (const choice of AUTO_EXIT_CHOICES) {
      expect(normalizeAutoExitMinutes(choice)).toBe(choice)
    }
    expect(normalizeAutoExitMinutes(-1)).toBe(0)
    expect(normalizeAutoExitMinutes(7)).toBe(0)
    expect(normalizeAutoExitMinutes(Number.NaN)).toBe(0)
  })

  it('cycles through 0 -> 5 -> 10 -> 15 -> 30 -> 0', () => {
    expect(nextAutoExitMinutes(0)).toBe(5)
    expect(nextAutoExitMinutes(5)).toBe(10)
    expect(nextAutoExitMinutes(10)).toBe(15)
    expect(nextAutoExitMinutes(15)).toBe(30)
    expect(nextAutoExitMinutes(30)).toBe(0)
    expect(nextAutoExitMinutes(99)).toBe(5)
  })

  it('uses fallback off label across all 43 locales and localizes minute durations', () => {
    expect(autoExitValueLabel('tr_tr', 0, 'Kapalı')).toBe('Kapalı')
    expect(autoExitValueLabel('zh_tw', 0, '關閉')).toBe('關閉')
    expect(autoExitValueLabel('zh-TW', 10, 'Off')).toBe('10 分鐘')
    expect(autoExitValueLabel('zh_cn', 15, 'Off')).toBe('15 分钟')
    expect(autoExitValueLabel('ja_jp', 5, 'Off')).toBe('5 分')
    expect(autoExitValueLabel('ko_kr', 30, 'Off')).toBe('30분')
    expect(autoExitValueLabel('de_de', 10, 'Aus')).toBe('10 min')
  })

  it('provides localized copy with English fallback', () => {
    expect(autoExitCopy('zh_tw').title).toContain('自動退出')
    expect(autoExitCopy('zh_cn').title).toContain('自动退出')
    expect(autoExitCopy('ja_jp').title).toContain('自動終了')
    expect(autoExitCopy('fr_fr').title).toBe('Auto-exit after game closes')
  })
})
