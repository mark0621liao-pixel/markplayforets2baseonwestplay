/** Valid Mode B auto-exit idle delays in minutes (`0` = off). Mirrors `westplay_host::settings::AUTO_EXIT_CHOICES`. */
export const AUTO_EXIT_CHOICES = [0, 5, 10, 15, 30] as const

export type AutoExitMinutes = (typeof AUTO_EXIT_CHOICES)[number]

function normalizeLocale(tag: string): string {
  return tag.trim().toLowerCase().replace(/_/g, '-')
}

/** Clamps an arbitrary stored number to one of the supported auto-exit choices (`0` if unrecognized). */
export function normalizeAutoExitMinutes(value: number): AutoExitMinutes {
  for (const choice of AUTO_EXIT_CHOICES) {
    if (choice === value) return choice
  }
  return 0
}

/** Steps to the next auto-exit option (`0 → 5 → 10 → 15 → 30 → 0`). */
export function nextAutoExitMinutes(current: number): AutoExitMinutes {
  const normalized = normalizeAutoExitMinutes(current)
  const index = AUTO_EXIT_CHOICES.indexOf(normalized)
  return AUTO_EXIT_CHOICES[(index + 1) % AUTO_EXIT_CHOICES.length]
}

/** Localized title and description for the Mode B "Auto-exit after game closes" setting. */
export function autoExitCopy(locale: string | undefined): { title: string; detail: string } {
  const tag = normalizeLocale(locale ?? 'en')
  if (tag.startsWith('zh-hant') || tag.includes('-tw') || tag.includes('-hk') || tag.includes('-mo')) {
    return {
      title: '遊戲關閉後自動退出',
      detail: '僅在遊戲曾經啟動並關閉後開始倒數；若正在前景操作、建置地圖或更新時會自動暫停。',
    }
  }
  if (tag.startsWith('zh-hans') || tag.includes('-cn') || tag.includes('-sg')) {
    return {
      title: '游戏关闭后自动退出',
      detail: '仅在游戏曾经启动并关闭后开始倒计时；若正在前台操作、构建地图或更新时会自动暂停。',
    }
  }
  if (tag.startsWith('ja')) {
    return {
      title: 'ゲーム終了後に自動終了',
      detail: 'ゲームが起動・終了した後にのみカウントダウンします。操作中・マップ生成中・更新中は自動終了しません。',
    }
  }
  if (tag.startsWith('ko')) {
    return {
      title: '게임 종료 후 자동 종료',
      detail: '게임이 실행되었다가 종료된 후에만 카운트다운하며, 창 조작·지도 생성·업데이트 중에는 종료되지 않습니다.',
    }
  }
  return {
    title: 'Auto-exit after game closes',
    detail: 'Only counts down after ETS2/ATS has run and closed; pauses while in foreground, building maps, or updating.',
  }
}

/** Localized value label for the selected auto-exit delay, falling back to the 43-language `cw.values.off` key when off. */
export function autoExitValueLabel(locale: string | undefined, minutes: number, offFallback: string): string {
  const normalized = normalizeAutoExitMinutes(minutes)
  if (normalized === 0) return offFallback
  const tag = normalizeLocale(locale ?? 'en')
  if (tag.startsWith('zh-hant') || tag.includes('-tw') || tag.includes('-hk') || tag.includes('-mo')) {
    return `${normalized} 分鐘`
  }
  if (tag.startsWith('zh-hans') || tag.includes('-cn') || tag.includes('-sg')) {
    return `${normalized} 分钟`
  }
  if (tag.startsWith('ja')) return `${normalized} 分`
  if (tag.startsWith('ko')) return `${normalized}분`
  return `${normalized} min`
}
