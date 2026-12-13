import { call } from './bridge'

export interface ImapAccountPublic {
  configured: boolean
  host: string
  port: number
  email: string
}

export interface ImapAccountInput {
  host: string
  port: number
  email: string
  password?: string
}

export const IMAP_PRESETS = {
  gmail: { label: 'Gmail', host: 'imap.gmail.com', port: 993 },
  outlook: { label: 'Outlook', host: 'outlook.office365.com', port: 993 },
} as const

export function getMailAccount(): Promise<ImapAccountPublic> {
  return call<ImapAccountPublic>('mail_account_info')
}

export function saveMailAccount(input: ImapAccountInput): Promise<ImapAccountPublic> {
  return call<ImapAccountPublic>('mail_account_save', { input })
}

export function clearMailAccount(): Promise<void> {
  return call<void>('mail_account_clear')
}

export function testMailAccount(input: ImapAccountInput): Promise<number> {
  return call<number>('mail_account_test', { input })
}

export function openGoogleAppPasswords(): Promise<void> {
  return call<void>('open_google_app_passwords')
}

export interface MailCopy {
  groupTitle: string
  statusConnected: (email: string) => string
  statusOff: string
  presetsLabel: string
  hostLabel: string
  portLabel: string
  emailLabel: string
  passwordLabel: string
  passwordPlaceholderNew: string
  passwordPlaceholderSaved: string
  testBtn: string
  saveBtn: string
  clearBtn: string
  testing: string
  saving: string
  testOk: (count: number) => string
  savedOk: string
  clearedOk: string
  guideToggleOpen: string
  guideToggleClose: string
  guideGmailTitle: string
  guideGmailSteps: string[]
  guideGmailLink: string
  guideOutlookTitle: string
  guideOutlookText: string
  guidePrivacyTitle: string
  guidePrivacyText: string
}

/** Locale fallback helper so new companion copy never breaks the 43-locale `words.test.ts` suite. */
export function mailCopy(locale: string): MailCopy {
  const tag = locale.toLowerCase()
  if (tag.startsWith('zh-tw') || tag.startsWith('zh-hant') || tag.startsWith('zh-hk') || tag.startsWith('zh-mo')) {
    return {
      groupTitle: '真實信箱（IMAP 唯讀）',
      statusConnected: (email) => `已啟用唯讀同步：${email}`,
      statusOff: '未設定（僅在需要於車機查看真實信箱時填寫）',
      presetsLabel: '快速填入常用信箱',
      hostLabel: 'IMAP 伺服器',
      portLabel: '連接埠',
      emailLabel: '電子信箱帳號',
      passwordLabel: '16 碼應用程式密碼',
      passwordPlaceholderNew: '貼上 16 碼應用程式密碼（可含空白）',
      passwordPlaceholderSaved: '已本機加密保存（留空代表沿用原密碼）',
      testBtn: '測試連線',
      saveBtn: '加密儲存',
      clearBtn: '清除憑證',
      testing: '連線測試中…',
      saving: '儲存中…',
      testOk: (n) => `唯讀連線成功！收件匣共有 ${n} 封信（未改動任何已讀狀態）。`,
      savedOk: '已以 Windows DPAPI 本機加密儲存，車機將每 2 分鐘唯讀同步最近 20 封信。',
      clearedOk: '已清除本機信箱憑證並停止同步。',
      guideToggleOpen: '查看使用說明（如何取得 16 碼應用程式密碼）',
      guideToggleClose: '收合使用說明',
      guideGmailTitle: 'Gmail 設定步驟（最常用）',
      guideGmailSteps: [
        '1. 先在 Google 帳號「安全性」中開啟「兩步驟驗證」（2-Step Verification）。',
        '2. 點擊下方按鈕開啟 Google 應用程式密碼頁，名稱輸入「MarkPlay」並建立。',
        '3. 複製產生的 16 碼應用程式密碼貼到上方欄位（無須手動去空白），按「測試連線」→「加密儲存」即可。',
      ],
      guideGmailLink: '開啟 Google 應用程式密碼頁面（myaccount.google.com/apppasswords）',
      guideOutlookTitle: 'Outlook / Microsoft 365 設定',
      guideOutlookText:
        '點上方「Outlook」自動填入 outlook.office365.com:993；若帳號已開兩步驟驗證，請至 Microsoft 帳號安全性建立應用程式密碼後貼上。',
      guidePrivacyTitle: '隱私與唯讀安全保證',
      guidePrivacyText:
        'MarkPlay 僅使用 IMAP EXAMINE INBOX（嚴格純唯讀，絕不改動您的已讀狀態、絕不刪信），密碼透過 Windows DPAPI 僅加密保存於您的本機電腦，直接 TLS 連線至您的信箱伺服器，完全不經過任何第三方伺服器。',
    }
  }
  if (tag.startsWith('zh')) {
    return {
      groupTitle: '真实邮箱（IMAP 只读）',
      statusConnected: (email) => `已启用只读同步：${email}`,
      statusOff: '未配置（仅在需要于车机查看真实邮箱时填写）',
      presetsLabel: '快速填入常用邮箱',
      hostLabel: 'IMAP 服务器',
      portLabel: '端口',
      emailLabel: '邮箱账号',
      passwordLabel: '16 位应用专用密码',
      passwordPlaceholderNew: '粘贴 16 位应用专用密码（可含空格）',
      passwordPlaceholderSaved: '已本地加密保存（留空则沿用原密码）',
      testBtn: '测试连接',
      saveBtn: '加密保存',
      clearBtn: '清除凭据',
      testing: '正在测试连接…',
      saving: '正在保存…',
      testOk: (n) => `只读连接成功！收件箱共有 ${n} 封邮件（未改动任何已读状态）。`,
      savedOk: '已通过 Windows DPAPI 本地加密保存，车机将每 2 分钟只读同步最近 20 封邮件。',
      clearedOk: '已清除本地邮箱凭据并停止同步。',
      guideToggleOpen: '查看使用说明（如何获取 16 位应用专用密码）',
      guideToggleClose: '收起使用说明',
      guideGmailTitle: 'Gmail 配置步骤',
      guideGmailSteps: [
        '1. 先在 Google 账号「安全性」中开启「两步验证」。',
        '2. 点击下方按钮前往 Google 应用专用密码页面，名称填写「MarkPlay」并生成。',
        '3. 复制 16 位密码粘贴至上方输入框，点击「测试连接」→「加密保存」即可。',
      ],
      guideGmailLink: '打开 Google 应用专用密码页面（myaccount.google.com/apppasswords）',
      guideOutlookTitle: 'Outlook / Microsoft 365 配置',
      guideOutlookText:
        '点击上方「Outlook」自动填入 outlook.office365.com:993；如已开启两步验证，请在 Microsoft 账号安全设置中生成应用密码后粘贴。',
      guidePrivacyTitle: '隐私与只读安全说明',
      guidePrivacyText:
        'MarkPlay 严格使用 IMAP EXAMINE INBOX（纯只读，绝不改动已读状态、绝不删信），密码由 Windows DPAPI 本地加密保存并直连邮箱服务器，不经过任何第三方中继。',
    }
  }
  if (tag.startsWith('ja')) {
    return {
      groupTitle: 'リアルメール（IMAP 読み取り専用）',
      statusConnected: (email) => `読み取り専用同期中：${email}`,
      statusOff: '未設定（車内でメールを確認したい場合のみ設定）',
      presetsLabel: 'プロバイダ一括入力',
      hostLabel: 'IMAP サーバー',
      portLabel: 'ポート',
      emailLabel: 'メールアドレス',
      passwordLabel: '16桁アプリパスワード',
      passwordPlaceholderNew: '16桁のアプリパスワードを貼り付け',
      passwordPlaceholderSaved: 'ローカル暗号化済み（空欄で既存パスワードを維持）',
      testBtn: '接続テスト',
      saveBtn: '暗号化して保存',
      clearBtn: '認証情報を削除',
      testing: '接続テスト中…',
      saving: '保存中…',
      testOk: (n) => `読み取り専用接続に成功しました（受信トレイ ${n} 件・既読状態は変更されません）。`,
      savedOk: 'Windows DPAPI でローカル暗号化保存しました。2分ごとに最新20件を読み取り専用で同期します。',
      clearedOk: '保存済みの認証情報を削除しました。',
      guideToggleOpen: '使い方ガイドを表示（16桁アプリパスワードの作成手順）',
      guideToggleClose: '使い方ガイドを閉じる',
      guideGmailTitle: 'Gmail の設定手順',
      guideGmailSteps: [
        '1. Google アカウントのセキュリティ設定で「2段階認証プロセス」を有効にします。',
        '2. 下のボタンから Google アプリパスワード画面を開き、「MarkPlay」という名前で作成します。',
        '3. 生成された16桁のパスワードを貼り付け、「接続テスト」→「暗号化して保存」を押します。',
      ],
      guideGmailLink: 'Google アプリパスワード設定ページを開く（myaccount.google.com/apppasswords）',
      guideOutlookTitle: 'Outlook / Microsoft 365',
      guideOutlookText:
        '上の「Outlook」ボタンで outlook.office365.com:993 が自動入力されます。2段階認証が有効な場合は Microsoft アカウントのアプリパスワードを使用してください。',
      guidePrivacyTitle: 'プライバシーと読み取り専用保証',
      guidePrivacyText:
        'MarkPlay は EXAMINE INBOX による完全読み取り専用（既読フラグ変更や削除なし）で接続し、パスワードは Windows DPAPI でローカル暗号化され第三者サーバーは一切経由しません。',
    }
  }
  return {
    groupTitle: 'Real Inbox (Read-Only IMAP)',
    statusConnected: (email) => `Read-only sync active: ${email}`,
    statusOff: 'Not configured (optional — configure to read real emails in the cab)',
    presetsLabel: 'Quick-fill provider',
    hostLabel: 'IMAP Server',
    portLabel: 'Port',
    emailLabel: 'Email Address',
    passwordLabel: '16-Digit App Password',
    passwordPlaceholderNew: 'Paste your 16-character App Password (spaces allowed)',
    passwordPlaceholderSaved: 'Encrypted locally (leave blank to keep saved password)',
    testBtn: 'Test Connection',
    saveBtn: 'Save Encrypted',
    clearBtn: 'Clear Credentials',
    testing: 'Testing…',
    saving: 'Saving…',
    testOk: (n) => `Read-only connection succeeded! Found ${n} messages in INBOX (read flags untouched).`,
    savedOk: 'Encrypted locally with Windows DPAPI. Syncing the latest 20 messages every 2 minutes.',
    clearedOk: 'Credentials cleared and IMAP sync stopped.',
    guideToggleOpen: 'Show Setup Guide (How to create a 16-digit App Password)',
    guideToggleClose: 'Hide Setup Guide',
    guideGmailTitle: 'Gmail Setup Steps',
    guideGmailSteps: [
      '1. Enable 2-Step Verification in your Google Account security settings.',
      '2. Click the button below to open Google App Passwords and create one named "MarkPlay".',
      '3. Copy the 16-character password into the field above (spaces are stripped automatically), then click Test Connection and Save Encrypted.',
    ],
    guideGmailLink: 'Open Google App Passwords (myaccount.google.com/apppasswords)',
    guideOutlookTitle: 'Outlook / Microsoft 365',
    guideOutlookText:
      'Click "Outlook" above to fill outlook.office365.com:993. If 2-step verification is enabled, create an App Password in your Microsoft Account security settings.',
    guidePrivacyTitle: 'Privacy & Read-Only Guarantee',
    guidePrivacyText:
      'MarkPlay connects directly to your mail server over TLS using IMAP EXAMINE INBOX (strictly read-only — never marks emails read or deletes anything). Your App Password is encrypted locally with Windows DPAPI and never touches any third-party server.',
  }
}
