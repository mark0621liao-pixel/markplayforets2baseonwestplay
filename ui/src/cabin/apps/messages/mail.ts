import { create } from 'zustand'
import { isInHost, type MailItem, type MailSnapshot, postToHost } from '../../../shared/host'

/**
 * In-cabin Messages state: holds both in-game emails (from ETS2/ATS `game.sii`) and real inbox
 * messages (read-only IMAP via Windows Schannel + DPAPI in the host).
 *
 * `readIds` tracks messages opened inside MarkPlay without ever mutating the remote IMAP server's
 * `\Seen` flags (strictly read-only `EXAMINE INBOX`).
 */
export interface MailState {
  game: MailItem[]
  imap: MailItem[]
  imapConfigured: boolean
  imapEmail: string | null
  imapError: string | null
  imapLoading: boolean
  imapUpdatedAt: number | null
  /** IDs the driver has viewed inside MarkPlay during this session. */
  localRead: Record<string, true>
  /** Currently displayed top notification banner (auto-dismissed after a few seconds). */
  banner: MailItem | null
  markRead(id: string): void
  dismissBanner(): void
}

const seenIds = new Set<string>()
let seeded = false
let bannerTimer: ReturnType<typeof setTimeout> | null = null

export const useMail = create<MailState>()((set) => ({
  game: [],
  imap: [],
  imapConfigured: false,
  imapEmail: null,
  imapError: null,
  imapLoading: false,
  imapUpdatedAt: null,
  localRead: {},
  banner: null,
  markRead: (id) =>
    set((state) => (state.localRead[id] ? state : { localRead: { ...state.localRead, [id]: true } })),
  dismissBanner: () => {
    if (bannerTimer !== null) {
      clearTimeout(bannerTimer)
      bannerTimer = null
    }
    set({ banner: null })
  },
}))

/** Applies a fresh mail snapshot pushed by the host, triggering a top banner for newly arrived unread mail. */
export function receiveMail(snapshot: MailSnapshot, showBanner: boolean): void {
  const all = [...snapshot.game, ...snapshot.imap]
  let newestUnread: MailItem | null = null

  if (!seeded) {
    for (const item of all) seenIds.add(item.id)
    seeded = true
  } else {
    for (const item of all) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id)
        if (item.unread && (!newestUnread || item.timestamp >= newestUnread.timestamp)) {
          newestUnread = item
        }
      }
    }
  }

  useMail.setState({
    game: snapshot.game,
    imap: snapshot.imap,
    imapConfigured: snapshot.imapConfigured,
    imapEmail: snapshot.imapEmail ?? null,
    imapError: snapshot.imapError ?? null,
    imapLoading: false,
    imapUpdatedAt: snapshot.imapUpdatedAt ?? null,
    ...(newestUnread && showBanner ? { banner: newestUnread } : {}),
  })

  if (newestUnread && showBanner && typeof setTimeout === 'function') {
    if (bannerTimer !== null) clearTimeout(bannerTimer)
    bannerTimer = setTimeout(() => {
      bannerTimer = null
      useMail.setState({ banner: null })
    }, 6500)
  }
}

/** Asks the host to refresh IMAP and in-game mail right away. */
export function refreshMail(): void {
  useMail.setState({ imapLoading: true })
  if (isInHost()) postToHost({ type: 'mail', command: { action: 'refresh' } })
  else setTimeout(() => useMail.setState({ imapLoading: false }), 300)
}

/** Effective unread state taking local MarkPlay views into account. */
export function isMailUnread(item: MailItem, localRead: Readonly<Record<string, true>>): boolean {
  return item.unread && !localRead[item.id]
}

/** Unread count across a list of messages. */
export function countUnread(items: readonly MailItem[], localRead: Readonly<Record<string, true>>): number {
  let count = 0
  for (const item of items) {
    if (isMailUnread(item, localRead)) count++
  }
  return count
}

/** Most recent message across both tabs, preferring unread IMAP or newest timestamp. */
export function latestMessage(
  game: readonly MailItem[],
  imap: readonly MailItem[],
  localRead: Readonly<Record<string, true>>,
): MailItem | null {
  const combined = [...imap, ...game]
  if (combined.length === 0) return null
  const unread = combined.filter((item) => isMailUnread(item, localRead))
  const pool = unread.length > 0 ? unread : combined
  return pool.reduce((best, cur) => (cur.timestamp > best.timestamp ? cur : best), pool[0])
}
