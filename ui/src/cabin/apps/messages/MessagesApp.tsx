import { useEffect, useState } from 'react'
import { useText } from '../../state/text'
import { countUnread, isMailUnread, refreshMail, useMail } from './mail'
import './messages.css'

type MailTab = 'game' | 'imap'

/**
 * CarPlay-style Messages app: dual tabs for ETS2/ATS in-game emails (parsed from `game.sii`) and
 * optional read-only IMAP real inbox (encrypted locally via Windows DPAPI).
 */
export function MessagesApp() {
  const text = useText()
  const isZh = text.locale.toLowerCase().startsWith('zh')
  const game = useMail((s) => s.game)
  const imap = useMail((s) => s.imap)
  const imapConfigured = useMail((s) => s.imapConfigured)
  const imapEmail = useMail((s) => s.imapEmail)
  const imapError = useMail((s) => s.imapError)
  const imapLoading = useMail((s) => s.imapLoading)
  const localRead = useMail((s) => s.localRead)
  const markRead = useMail((s) => s.markRead)

  const [tab, setTab] = useState<MailTab>(() => (imapConfigured && imap.length > 0 ? 'imap' : 'game'))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [zoomedImage, setZoomedImage] = useState<string | null>(null)

  const list = tab === 'game' ? game : imap
  const gameUnread = countUnread(game, localRead)
  const imapUnread = countUnread(imap, localRead)

  const selected = list.find((m) => m.id === selectedId) ?? list[0] ?? null

  useEffect(() => {
    if (selected && isMailUnread(selected, localRead)) {
      markRead(selected.id)
    }
  }, [selected, localRead, markRead])

  return (
    <section className="app-panel messages-app" aria-label={text.apps.messages}>
      <header className="msg-header">
        <div className="msg-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'game'}
            className={`msg-tab${tab === 'game' ? ' active' : ''}`}
            onClick={() => {
              setTab('game')
              setSelectedId(null)
            }}
          >
            <span>{isZh ? '遊戲信箱' : 'Game Mail'}</span>
            {gameUnread > 0 && <span className="msg-tab-badge">{gameUnread}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'imap'}
            className={`msg-tab${tab === 'imap' ? ' active' : ''}`}
            onClick={() => {
              setTab('imap')
              setSelectedId(null)
            }}
          >
            <span>{isZh ? '真實信箱' : 'Real Inbox'}</span>
            {imapUnread > 0 && <span className="msg-tab-badge">{imapUnread}</span>}
          </button>
        </div>

        <div className="msg-header-right">
          {tab === 'imap' && imapEmail && <span className="msg-account-pill">{imapEmail}</span>}
          <button
            type="button"
            className="msg-refresh-btn"
            disabled={imapLoading}
            onClick={() => refreshMail()}
          >
            {imapLoading ? (isZh ? '同步中…' : 'Syncing…') : isZh ? '重新整理' : 'Refresh'}
          </button>
        </div>
      </header>

      {tab === 'imap' && !imapConfigured ? (
        <div className="msg-setup-guide">
          <div className="msg-guide-icon" aria-hidden>
            ✉
          </div>
          <h2>{isZh ? '尚未設定真實信箱（IMAP 唯讀）' : 'Real Inbox Not Configured'}</h2>
          <p className="msg-guide-lead">
            {isZh
              ? '請在電腦上的 MarkPlay 伴生視窗前往「帳號 → 真實信箱（IMAP 唯讀）」，填入信箱與 16 碼應用程式密碼即可在此同步最近 20 封信件。'
              : 'Open the MarkPlay companion window on your PC, go to Accounts › Real Inbox (Read-Only IMAP), and enter your email and 16-digit App Password.'}
          </p>
          <div className="msg-guide-steps">
            <div>
              <strong>{isZh ? '步驟 1' : 'Step 1'}</strong>
              <span>
                {isZh
                  ? '在伴生視窗點選 Gmail 或 Outlook 快速填入伺服器設定（內附 Google 應用程式密碼一鍵連結與完整教學）。'
                  : 'Use the Gmail or Outlook quick-fill preset in the companion app (with built-in step-by-step App Password guide).'}
              </span>
            </div>
            <div>
              <strong>{isZh ? '步驟 2' : 'Step 2'}</strong>
              <span>
                {isZh
                  ? '點擊「測試連線」確認通過後按下「加密儲存」，車機將自動每 2 分鐘唯讀更新。'
                  : 'Click Test Connection and Save Encrypted; the cab refreshes read-only every 2 minutes.'}
              </span>
            </div>
            <div>
              <strong>{isZh ? '隱私保護' : 'Privacy'}</strong>
              <span>
                {isZh
                  ? '全程採用純唯讀 EXAMINE INBOX（絕不改動原信箱已讀狀態），密碼僅由 Windows DPAPI 本機加密保存，不經第三方伺服器。'
                  : 'Strictly read-only EXAMINE INBOX (never changes read flags), with local Windows DPAPI encryption and direct TLS.'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="msg-split">
          <div className="msg-list" role="list">
            {tab === 'imap' && imapError && (
              <div className="msg-error-box">
                <strong>{isZh ? '同步失敗' : 'Sync Error'}</strong>
                <span>{imapError}</span>
              </div>
            )}
            {list.length === 0 ? (
              <div className="msg-empty-list">
                <p>
                  {tab === 'game'
                    ? isZh
                      ? '目前尚未讀到遊戲內信件。進入 ETS2／ATS 並自動存檔後，銀行、車商與特種運輸信件會自動出現在這裡。'
                      : 'No in-game emails found yet. Bank, dealer, and special transport emails appear here automatically once ETS2/ATS saves.'
                    : isZh
                      ? '收件匣目前沒有信件，可按右上角「重新整理」立即同步。'
                      : 'No messages in inbox yet. Tap Refresh to sync now.'}
                </p>
              </div>
            ) : (
              list.map((item) => {
                const unread = isMailUnread(item, localRead)
                const active = selected?.id === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="listitem"
                    className={`msg-row${active ? ' active' : ''}${unread ? ' unread' : ''}`}
                    onClick={() => {
                      setSelectedId(item.id)
                      markRead(item.id)
                    }}
                  >
                    <div className="msg-row-top">
                      <span className="msg-row-sender">
                        {unread && <i className="msg-dot" aria-hidden />}
                        {item.sender}
                      </span>
                      <span className="msg-row-date">{item.date}</span>
                    </div>
                    <div className="msg-row-subject">{item.subject}</div>
                    {item.preview && <div className="msg-row-preview">{item.preview}</div>}
                  </button>
                )
              })
            )}
          </div>

          <article className="msg-detail">
            {selected ? (
              <>
                <div className="msg-detail-meta">
                  <span className="msg-source-tag">
                    {selected.source === 'game'
                      ? isZh
                        ? '遊戲信箱'
                        : 'Game Mail'
                      : isZh
                        ? '真實信箱 · 唯讀'
                        : 'Real Inbox · Read-Only'}
                  </span>
                  <span className="msg-detail-date">{selected.date}</span>
                </div>
                <h2 className="msg-detail-subject">{selected.subject}</h2>
                <div className="msg-detail-sender">{selected.sender}</div>
                <div className="msg-detail-body">{selected.body}</div>
                {selected.images && selected.images.length > 0 && (
                  <div className="msg-detail-images">
                    {selected.images.map((src, idx) => (
                      <button
                        key={`${selected.id}-img-${idx}`}
                        type="button"
                        className="msg-detail-image-btn"
                        onClick={() => setZoomedImage(src)}
                        aria-label={isZh ? '放大檢視圖片' : 'View full image'}
                      >
                        <img
                          src={src}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const btn = e.currentTarget.closest('.msg-detail-image-btn') as HTMLElement | null
                            if (btn) btn.style.display = 'none'
                          }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="msg-detail-empty">
                {isZh ? '選擇左側信件以閱讀內容' : 'Select a message to read'}
              </div>
            )}
          </article>
        </div>
      )}
      {zoomedImage && (
        <div
          className="msg-lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedImage(null)}
        >
          <img
            src={zoomedImage}
            alt=""
            referrerPolicy="no-referrer"
            className="msg-lightbox-img"
          />
          <button
            type="button"
            className="msg-lightbox-close"
            onClick={() => setZoomedImage(null)}
            aria-label={isZh ? '關閉圖片預覽' : 'Close image preview'}
          >
            ✕
          </button>
        </div>
      )}
    </section>
  )
}
