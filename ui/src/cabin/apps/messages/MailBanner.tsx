import { go, useCabin } from '../../state/store'
import { useText } from '../../state/text'
import { useMail } from './mail'
import './messages.css'

/**
 * Lightweight CarPlay-style top notification banner shown briefly when a new unread message arrives.
 * Controlled by `Settings › Dashboard › Show Top Banner on New Messages`.
 */
export function MailBanner() {
  const enabled = useCabin((s) => s.mailBanner)
  const banner = useMail((s) => s.banner)
  const dismiss = useMail((s) => s.dismissBanner)
  const text = useText()
  const isZh = text.locale.toLowerCase().startsWith('zh')

  if (!enabled || !banner) return null

  return (
    <div className="mail-banner glass" role="status" aria-live="polite">
      <button
        type="button"
        className="mail-banner-body"
        onClick={() => {
          dismiss()
          go({ type: 'openApp', app: 'messages' })
        }}
      >
        <div className="mail-banner-top">
          <span className="mail-banner-tag">
            {banner.source === 'game' ? (isZh ? '遊戲信箱' : 'Game') : isZh ? '信箱' : 'Mail'}
          </span>
          <span className="mail-banner-sender">{banner.sender}</span>
        </div>
        <div className="mail-banner-subject">{banner.subject}</div>
      </button>
      <button
        type="button"
        className="mail-banner-close"
        aria-label={text.close}
        onClick={() => dismiss()}
      >
        ×
      </button>
    </div>
  )
}
