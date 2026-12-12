import { describe, expect, it, vi } from 'vitest'
import { checkUpdateLabel, compareVersions, noteLines, noteSections, versionHeading } from './update'

// The app's line isn't there in a test (bridge.ts reads the page's address as it loads).
vi.mock('./bridge', () => ({ call: vi.fn(), on: vi.fn() }))

describe('noteLines', () => {
  it('takes the changelog’s list items, without their Markdown', () => {
    const notes = ['- Song lyrics on Now Playing.', '* **Fixed:** the map’s `zoom` on roundabouts.'].join('\n')
    expect(noteLines(notes)).toEqual(['Song lyrics on Now Playing.', 'Fixed: the map’s zoom on roundabouts.'])
  })

  it('leaves out what isn’t a list item: headings, blank lines, text between', () => {
    const notes = [
      '### Added',
      '',
      '- Song lyrics.',
      'Thanks to everyone who tried it.',
      '  - Indented, still one.',
    ].join('\r\n')
    expect(noteLines(notes)).toEqual(['Song lyrics.', 'Indented, still one.'])
  })

  it('joins an item the changelog wraps onto indented lines', () => {
    const notes = [
      '- With map mods, the route follows the mod’s own junctions and the',
      '  Maps app gives its turns there.',
      '- One line.',
    ].join('\r\n')
    expect(noteLines(notes)).toEqual([
      'With map mods, the route follows the mod’s own junctions and the Maps app gives its turns there.',
      'One line.',
    ])
  })

  it('has nothing for notes without a list', () => {
    expect(noteLines('')).toEqual([])
    expect(noteLines('First release.')).toEqual([])
  })
})

describe('localized & multi-version noteSections', () => {
  const multi = [
    '## 2.4.7 (2026-12-12)',
    '### [zh-TW] 繁體中文',
    '- 動態桌布支援 MP4。',
    '### [en] English',
    '- Live MP4 wallpapers.',
    '',
    '## 2.4.6 (2026-12-12)',
    '### [zh-TW] 繁體中文',
    '- 通用空間音效。',
    '### [en] English',
    '- Generic spatial audio.',
    '',
    '## 2.4.5 (2026-12-12)',
    '### [zh-TW] 繁體中文',
    '- 自動偵測幣別。',
    '### [en] English',
    '- Auto currency detection.',
  ].join('\n')

  it('filters strictly newer versions and localizes every intermediate release', () => {
    expect(compareVersions('2.4.7', '2.4.5')).toBeGreaterThan(0)
    expect(noteSections(multi, 'zh-Hant-TW', '2.4.5')).toEqual([
      { version: '2.4.7', items: ['動態桌布支援 MP4。'] },
      { version: '2.4.6', items: ['通用空間音效。'] },
    ])
    expect(noteSections(multi, 'en-US', '2.4.6')).toEqual([
      { version: '2.4.7', items: ['Live MP4 wallpapers.'] },
    ])
    // Already up-to-date: never shows installed or older versions.
    expect(noteSections(multi, 'zh-TW', '2.4.7')).toEqual([])
  })

  it('falls back strictly to English when the user language is not listed', () => {
    expect(noteSections(multi, 'de-DE', '2.4.6')).toEqual([
      { version: '2.4.7', items: ['Live MP4 wallpapers.'] },
    ])
    expect(noteSections(multi, 'ko-KR', '2.4.6')).toEqual([
      { version: '2.4.7', items: ['Live MP4 wallpapers.'] },
    ])
    expect(noteSections(multi, 'zh-CN', '2.4.6')).toEqual([
      { version: '2.4.7', items: ['Live MP4 wallpapers.'] },
    ])
  })

  it('formats version headings cleanly per locale', () => {
    expect(versionHeading('2.4.7', 'zh-TW')).toBe('v2.4.7 更新內容')
    expect(versionHeading('2.4.7', 'zh-CN')).toBe('v2.4.7 更新内容')
    expect(versionHeading('2.4.7', 'ja-JP')).toBe('v2.4.7 の更新内容')
    expect(versionHeading('2.4.7', 'en-US')).toBe('v2.4.7')
    expect(versionHeading('2.4.7', 'de-DE')).toBe('v2.4.7')
  })

  it('provides localized Check for Updates labels with fallback', () => {
    expect(checkUpdateLabel('zh-TW', 'Software Update')).toBe('檢查更新')
    expect(checkUpdateLabel('zh-CN', 'Software Update')).toBe('检查更新')
    expect(checkUpdateLabel('ja-JP', 'Software Update')).toBe('アップデートを確認')
    expect(checkUpdateLabel('ko-KR', 'Software Update')).toBe('업데이트 확인')
    expect(checkUpdateLabel('en-US', 'Software Update')).toBe('Check for Updates')
    expect(checkUpdateLabel('de-DE', 'Softwareupdate')).toBe('Softwareupdate')
  })
})
