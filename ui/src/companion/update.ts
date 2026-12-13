import { useEffect, useState } from 'react'
import { call, on } from './bridge'

/** An update to WestPlay, found on its releases. Mirrors the app's `update::Offer`. */
export interface Offer {
  version: string
  /** What's new: the changelog's notes for it (Markdown, optionally multi-version & multi-language). */
  notes: string
  /** When it was released, `YYYY-MM-DD`. */
  date: string | null
}

/** How far the download is. */
export interface Progress {
  done: number
  total: number | null
}

/** One release's localized bullet list (version is `null` for plain single-version notes without `## X.Y.Z`). */
export interface NoteSection {
  version: string | null
  items: string[]
}

/** The update found, if one is: as the app had it when asked, then looked for at once (the companion opening:
 * whichever page it opens on, an update is offered), then as the app finds one (every few hours). */
export function useUpdateOffer(): Offer | null {
  const [offer, setOffer] = useState<Offer | null>(null)
  useEffect(() => {
    let live = true
    call<Offer | null>('update_offer').then((found) => live && found && setOffer(found), () => {})
    lookForUpdate().then((found) => live && setOffer(found), () => {})
    const stopFound = on<Offer>('update-found', (found) => live && setOffer(found))
    const stopCleared = on<unknown>('update-cleared', () => live && setOffer(null))
    return () => {
      live = false
      stopFound()
      stopCleared()
    }
  }, [])
  return offer
}

/** Looks for an update now. */
export function lookForUpdate(): Promise<Offer | null> {
  return call('look_for_update')
}

/** Installs the update found: comes back only if it couldn't (WestPlay quits for the installer). */
export function installUpdate(): Promise<void> {
  return call('install_update')
}

/** Follows the download of the update being installed. */
export function onUpdateProgress(handler: (progress: Progress) => void): () => void {
  return on<Progress>('update-progress', handler)
}

function splitVersion(raw: string): { core: number[]; pre: string[] | null } {
  const clean = raw.trim().replace(/^v/i, '').split('+')[0]
  const dash = clean.indexOf('-')
  const coreStr = dash === -1 ? clean : clean.slice(0, dash)
  const preStr = dash === -1 ? null : clean.slice(dash + 1)
  return {
    core: coreStr.split('.').map((n) => Number.parseInt(n, 10) || 0),
    pre: preStr && preStr.length > 0 ? preStr.split('.') : null,
  }
}

/** Compares two SemVer strings including `-beta.N` prereleases (`"2.5.0"` > `"2.5.0-beta.2"` > `"2.5.0-beta.1"` > `"2.4.10"`). */
export function compareVersions(a: string, b: string): number {
  const va = splitVersion(a)
  const vb = splitVersion(b)
  const coreLen = Math.max(va.core.length, vb.core.length)
  for (let i = 0; i < coreLen; i++) {
    const diff = (va.core[i] ?? 0) - (vb.core[i] ?? 0)
    if (diff !== 0) return diff
  }
  if (!va.pre && !vb.pre) return 0
  if (!va.pre) return 1
  if (!vb.pre) return -1
  const preLen = Math.max(va.pre.length, vb.pre.length)
  for (let i = 0; i < preLen; i++) {
    const sa = va.pre[i]
    const sb = vb.pre[i]
    if (sa === undefined) return -1
    if (sb === undefined) return 1
    const na = /^\d+$/.test(sa)
    const nb = /^\d+$/.test(sb)
    if (na && nb) {
      const diff = Number(sa) - Number(sb)
      if (diff !== 0) return diff
    } else if (na !== nb) {
      return na ? -1 : 1
    } else if (sa !== sb) {
      return sa < sb ? -1 : 1
    }
  }
  return 0
}

/** Normalizes a locale tag (`zh_TW`, `zh-Hant-TW`, `ja-JP`) to canonical lowercase hyphenated form. */
function normalizeLocale(tag: string): string {
  return tag.trim().toLowerCase().replace(/_/g, '-')
}

/** Picks the user's `### [lang]` section, strictly falling back to English (`en`) when that language is not listed. */
function pickLocalizedBlock(block: string, locale?: string): string {
  const sections: { tag: string; lines: string[] }[] = []
  let current: { tag: string; lines: string[] } | null = null
  for (const raw of block.split(/\r?\n/)) {
    const match = raw.trim().match(/^###\s+\[([A-Za-z0-9_-]+)\]/)
    if (match) {
      current = { tag: normalizeLocale(match[1]), lines: [] }
      sections.push(current)
    } else if (current) {
      current.lines.push(raw)
    }
  }
  if (sections.length === 0) return block

  const wanted = normalizeLocale(locale ?? 'en')
  const candidates: string[] = [wanted]
  if (wanted.startsWith('zh-hant') || wanted.includes('-tw') || wanted.includes('-hk') || wanted.includes('-mo')) {
    candidates.push('zh-tw', 'zh-hant')
  } else if (wanted.startsWith('zh-hans') || wanted.includes('-cn') || wanted.includes('-sg')) {
    candidates.push('zh-cn', 'zh-hans')
  } else {
    const base = wanted.split('-')[0]
    if (base && base !== 'zh') candidates.push(base)
  }
  // Always fall back to English when the user's language is not included in the changelog.
  candidates.push('en')

  for (const candidate of candidates) {
    const exact = sections.find((s) => s.tag === candidate)
    if (exact) return exact.lines.join('\n')
    const prefix = sections.find((s) => s.tag.startsWith(`${candidate}-`))
    if (prefix) return prefix.lines.join('\n')
  }
  return sections[0].lines.join('\n')
}

/** Extracts cleaned list items from a Markdown block (joins wrapped indented continuation lines). */
function extractListItems(markdown: string): string[] {
  const items: string[] = []
  let inItem = false
  for (const raw of markdown.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('- ') || line.startsWith('* ')) {
      items.push(line.slice(2))
      inItem = true
    } else if (inItem && line && /^\s/.test(raw)) {
      items[items.length - 1] += ` ${line}`
    } else {
      inItem = false
    }
  }
  return items.map((item) => item.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`(.+?)`/g, '$1'))
}

/**
 * Splits multi-version changelog notes (`## 2.4.7 ...`, `## 2.4.6 ...`) into per-version localized sections.
 * When `currentVersion` is supplied, only versions strictly newer than `currentVersion` are returned
 * (so jumping from 2.4.3 to 2.4.7 shows 2.4.7, 2.4.6, 2.4.5, and 2.4.4, each clearly labeled).
 */
export function noteSections(notes: string, locale?: string, currentVersion?: string): NoteSection[] {
  if (!notes.trim()) return []
  const versioned: { version: string; lines: string[] }[] = []
  let current: { version: string; lines: string[] } | null = null
  for (const raw of notes.split(/\r?\n/)) {
    const match = raw.trim().match(/^##\s+v?(\d+\.\d+(?:\.\d+)*(?:-[0-9A-Za-z.-]+)?)/)
    if (match) {
      current = { version: match[1], lines: [] }
      versioned.push(current)
    } else if (current) {
      current.lines.push(raw)
    }
  }

  if (versioned.length === 0) {
    const items = extractListItems(pickLocalizedBlock(notes, locale))
    return items.length > 0 ? [{ version: null, items }] : []
  }

  const chosen = currentVersion
    ? versioned.filter((entry) => compareVersions(entry.version, currentVersion) > 0)
    : versioned

  const out: NoteSection[] = []
  for (const entry of chosen) {
    const items = extractListItems(pickLocalizedBlock(entry.lines.join('\n'), locale))
    if (items.length > 0) {
      out.push({ version: entry.version, items })
    }
  }
  return out
}

/** The notes' lines: the changelog's list items, without their Markdown, each whole. */
export function noteLines(notes: string, locale?: string, currentVersion?: string): string[] {
  return noteSections(notes, locale, currentVersion).flatMap((section) => section.items)
}

/** Localized version header shown above each release block in multi-version update notes. */
export function versionHeading(version: string, locale?: string): string {
  const tag = normalizeLocale(locale ?? 'en')
  if (tag.startsWith('zh-hant') || tag.includes('-tw') || tag.includes('-hk') || tag.includes('-mo')) {
    return `v${version} 更新內容`
  }
  if (tag.startsWith('zh-hans') || tag.includes('-cn') || tag.includes('-sg')) {
    return `v${version} 更新内容`
  }
  if (tag.startsWith('ja')) {
    return `v${version} の更新内容`
  }
  return `v${version}`
}

/** Localized label for the manual "Check for Updates" action in Settings. */
export function checkUpdateLabel(locale: string | undefined, fallback: string): string {
  const tag = normalizeLocale(locale ?? 'en')
  if (tag.startsWith('zh-hant') || tag.includes('-tw') || tag.includes('-hk') || tag.includes('-mo')) {
    return '檢查更新'
  }
  if (tag.startsWith('zh-hans') || tag.includes('-cn') || tag.includes('-sg')) {
    return '检查更新'
  }
  if (tag.startsWith('ja')) return 'アップデートを確認'
  if (tag.startsWith('ko')) return '업데이트 확인'
  if (tag.startsWith('en')) return 'Check for Updates'
  return fallback
}

/** Localized title and description for the "Receive Beta updates" opt-in toggle. */
export function betaUpdatesCopy(locale: string | undefined): { title: string; detail: string } {
  const tag = normalizeLocale(locale ?? 'en')
  if (tag.startsWith('zh-hant') || tag.includes('-tw') || tag.includes('-hk') || tag.includes('-mo')) {
    return {
      title: '接收 Beta 測試版更新',
      detail: '開啟後有 Beta 測試版時會跳出更新通知；關閉時僅推送正式版更新。',
    }
  }
  if (tag.startsWith('zh-hans') || tag.includes('-cn') || tag.includes('-sg')) {
    return {
      title: '接收 Beta 测试版更新',
      detail: '开启后有 Beta 测试版时会弹出更新通知；关闭时仅推送正式版更新。',
    }
  }
  if (tag.startsWith('ja')) {
    return {
      title: 'Beta 版アップデートを受け取る',
      detail: 'オンにすると Beta 先行版の更新通知が届きます。オフの場合は正式版のみ通知されます。',
    }
  }
  if (tag.startsWith('ko')) {
    return {
      title: 'Beta 테스트 버전 업데이트 받기',
      detail: '켜면 Beta 프리뷰 업데이트 알림을 받습니다. 끄면 정식 버전 업데이트만 안내합니다.',
    }
  }
  return {
    title: 'Receive Beta updates',
    detail: 'Get notified when Beta preview releases are available; turn off for stable releases only.',
  }
}
