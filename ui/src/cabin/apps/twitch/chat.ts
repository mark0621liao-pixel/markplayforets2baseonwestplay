/**
 * Lightweight anonymous Twitch IRC WebSocket client (`wss://irc-ws.chat.twitch.tv:443`).
 * Connects read-only as `justinfan<digits>` with `twitch.tv/tags` so the cabin player's
 * right-hand live chat drawer displays real-time colored usernames, role badges, and messages
 * without spawning a second browser WebView.
 */

export type ChatBadge = 'broadcaster' | 'moderator' | 'vip' | 'subscriber'

export interface ChatMessage {
  id: string
  user: string
  color: string
  badges: ChatBadge[]
  text: string
  at: number
}

export type ChatStatus = 'connecting' | 'connected' | 'disconnected'

const PALETTE = [
  '#FF6B6B',
  '#4ECDC4',
  '#FFD166',
  '#A78BFA',
  '#60A5FA',
  '#F472B6',
  '#34D399',
  '#FB923C',
  '#C084FC',
  '#38BDF8',
]

function fallbackColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0
  return PALETTE[Math.abs(hash) % PALETTE.length]
}

function unescapeTag(value: string): string {
  return value.replace(/\\([:s\\rn])/g, (_, ch: string) => {
    if (ch === ':') return ';'
    if (ch === 's') return ' '
    if (ch === 'r') return '\r'
    if (ch === 'n') return '\n'
    return '\\'
  })
}

function parseBadges(raw: string): ChatBadge[] {
  if (!raw) return []
  const badges: ChatBadge[] = []
  for (const entry of raw.split(',')) {
    const kind = entry.split('/')[0]
    if (kind === 'broadcaster' || kind === 'moderator' || kind === 'vip' || kind === 'subscriber') {
      badges.push(kind)
    }
  }
  return badges
}

let seq = 0

/** Parses one IRC `PRIVMSG` line with optional IRCv3 `@tags`. */
export function parseIrcPrivmsg(line: string): ChatMessage | null {
  let rest = line
  const tags: Record<string, string> = {}
  if (rest.startsWith('@')) {
    const space = rest.indexOf(' ')
    if (space < 0) return null
    const rawTags = rest.slice(1, space)
    for (const pair of rawTags.split(';')) {
      const eq = pair.indexOf('=')
      if (eq > 0) tags[pair.slice(0, eq)] = unescapeTag(pair.slice(eq + 1))
    }
    rest = rest.slice(space + 1)
  }

  const match = /^:([^!\s]+)![^\s]+\s+PRIVMSG\s+#[^\s]+\s+:(.*)$/.exec(rest)
  if (!match) return null
  const [, login, rawText] = match
  const user = (tags['display-name'] || login || '').trim()
  if (!user) return null
  let text = rawText.trim()
  // Strip IRC ACTION wrapper (\x01ACTION ...\x01)
  if (text.startsWith('\u0001ACTION ') && text.endsWith('\u0001')) {
    text = text.slice(8, -1).trim()
  }
  if (!text) return null

  const color = /^#[0-9a-fA-F]{6}$/.test(tags.color || '') ? tags.color : fallbackColor(user)
  const id = tags.id || `tw-${Date.now()}-${++seq}`
  return {
    id,
    user,
    color,
    badges: parseBadges(tags.badges || ''),
    text,
    at: Date.now(),
  }
}

export interface ChatConnection {
  close(): void
}

/**
 * Opens an anonymous read-only Twitch chat connection for `channel`.
 * Reconnects automatically with backoff until `close()` is called.
 */
export function connectTwitchChat(
  channel: string,
  onMessage: (message: ChatMessage) => void,
  onStatus: (status: ChatStatus) => void,
): ChatConnection {
  const login = channel.trim().toLowerCase()
  let closed = false
  let socket: WebSocket | null = null
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  let attempt = 0

  const connect = () => {
    if (closed || !login) return
    onStatus('connecting')
    try {
      socket = new WebSocket('wss://irc-ws.chat.twitch.tv:443')
    } catch {
      scheduleReconnect()
      return
    }
    socket.addEventListener('open', () => {
      if (closed || !socket) return
      attempt = 0
      const nick = `justinfan${10000 + Math.floor(Math.random() * 89999)}`
      socket.send('CAP REQ :twitch.tv/tags')
      socket.send('PASS SCHMOOPIIE')
      socket.send(`NICK ${nick}`)
      socket.send(`JOIN #${login}`)
      onStatus('connected')
    })
    socket.addEventListener('message', (event) => {
      if (closed || typeof event.data !== 'string') return
      const lines = event.data.split('\r\n')
      for (const line of lines) {
        if (!line) continue
        if (line.startsWith('PING')) {
          try {
            socket?.send(line.replace('PING', 'PONG'))
          } catch {}
          continue
        }
        if (line.includes(' PRIVMSG ')) {
          const parsed = parseIrcPrivmsg(line)
          if (parsed) onMessage(parsed)
        }
      }
    })
    socket.addEventListener('close', () => {
      if (closed) return
      onStatus('disconnected')
      scheduleReconnect()
    })
    socket.addEventListener('error', () => {
      try {
        socket?.close()
      } catch {}
    })
  }

  const scheduleReconnect = () => {
    if (closed || retryTimer) return
    const delay = Math.min(15000, 1500 * Math.pow(1.6, Math.min(attempt++, 6)))
    retryTimer = setTimeout(() => {
      retryTimer = null
      connect()
    }, delay)
  }

  connect()

  return {
    close() {
      closed = true
      if (retryTimer) {
        clearTimeout(retryTimer)
        retryTimer = null
      }
      if (socket) {
        try {
          socket.close()
        } catch {}
        socket = null
      }
    },
  }
}
