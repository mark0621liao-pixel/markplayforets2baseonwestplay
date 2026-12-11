import { describe, expect, it } from 'vitest'
import { parseIrcPrivmsg } from './chat'

describe('Twitch IRC chat parser', () => {
  it('parses IRCv3 tags, badges, color, and message text', () => {
    const line =
      '@badge-info=subscriber/12;badges=moderator/1,subscriber/12;color=#9146FF;display-name=TruckerMark;id=abc-123 :truckermark!truckermark@truckermark.tmi.twitch.tv PRIVMSG #scssoftware :Hello ETS2 convoy!'
    const parsed = parseIrcPrivmsg(line)
    expect(parsed).not.toBeNull()
    expect(parsed?.id).toBe('abc-123')
    expect(parsed?.user).toBe('TruckerMark')
    expect(parsed?.color).toBe('#9146FF')
    expect(parsed?.badges).toEqual(['moderator', 'subscriber'])
    expect(parsed?.text).toBe('Hello ETS2 convoy!')
  })

  it('strips ACTION wrapper and falls back to login + deterministic color when tags are sparse', () => {
    const line = ':driver42!driver42@driver42.tmi.twitch.tv PRIVMSG #shroud :\u0001ACTION honks horn\u0001'
    const parsed = parseIrcPrivmsg(line)
    expect(parsed).not.toBeNull()
    expect(parsed?.user).toBe('driver42')
    expect(parsed?.color).toMatch(/^#[0-9A-F]{6}$/i)
    expect(parsed?.text).toBe('honks horn')
  })

  it('ignores non-PRIVMSG IRC lines', () => {
    expect(parseIrcPrivmsg('PING :tmi.twitch.tv')).toBeNull()
    expect(parseIrcPrivmsg(':tmi.twitch.tv 001 justinfan12345 :Welcome, GLHF!')).toBeNull()
  })
})
