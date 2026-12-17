import { useEffect, useRef, useState } from 'react'
import { Button, Checking, Group, Note, Panel, Row, Status, Switch, Tick } from '../room/parts'
import { banner, explain, gameSummary, useGameRunning, useWords } from '../room/room'
import { ownName } from '../languages'
import { GLOW, useScreen, useScreenAt } from '../room/screen'
import { checkGame, GAME_KINDS, GAME_NAMES, GAME_SHORT_NAMES, type GameInfo, type InstallReport, installIntoGame } from '../setup'
import { autoExitCopy, autoExitValueLabel, nextAutoExitMinutes } from '../autoExit'
import { betaUpdatesCopy, checkUpdateLabel, lookForUpdate } from '../update'
import { allChecked, type PageProps, useGameCheck } from './page'

/**
 * Where WestPlay is installed and how to put it right: each game it's in (ETS2's, ATS's), the plugin as it is
 * there, and a reinstall into each (the onboarding's install, again, while the games are closed); and a game found
 * but not set up (ATS beside an ETS2 set up before it), to install into. On the room's
 * screen, the checks' scan while the games are looked at, and WestPlay booting again after a reinstall.
 */
export function Setup(props: PageProps) {
  const { setup, refreshSetup, cw, checked, uninstall, tutorial, chooseLanguage, settings, update, showUpdate } = props
  const screen = useScreen()
  const words = useWords()
  const w = cw.setup
  const error = useGameCheck(props)
  const running = useGameRunning()
  const [installing, setInstalling] = useState(false)
  // Manual update check state inside Settings (`idle` → `checking` → `upToDate` / `failed`).
  const [updateCheck, setUpdateCheck] = useState<'idle' | 'checking' | 'upToDate' | 'failed'>('idle')
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  // What reinstalling did in each game, by its folder.
  const [reports, setReports] = useState<Record<string, InstallReport>>({})
  const [installError, setInstallError] = useState<string | null>(null)
  const games = setup.games
  const checkedAll = allChecked(props)
  const done = games.length > 0 && games.every((game) => reports[game.dir]?.done)

  useEffect(() => {
    screen.scan(!checkedAll && !error)
    return () => screen.scan(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedAll, error])
  useScreenAt(
    'home',
    checkedAll ? GLOW.home : GLOW.scan,
    installing
      ? banner({ ...words.install.banners.installing, text: words.install.plugin }, true)
      : done
        ? banner({ title: w.reinstalled, text: words.install.pluginDetail })
        : checkedAll
          ? banner(w.checked)
          : error
            ? null
            : banner(w.checking, true),
  )

  // The games found but not set up: the first install found of each.
  const notSetUp = GAME_KINDS.filter((kind) => !games.some((game) => game.kind === kind))
    .map((kind) => setup.found.find((game) => game.kind === kind))
    .filter((game): game is GameInfo => !!game)

  // Into each game (`into`: those set up), one after the other; one that can't go on (Windows' permission, the game
  // in use) stops there.
  const reinstall = async (administrator: boolean, into: GameInfo[] = games) => {
    setInstalling(true)
    setInstallError(null)
    try {
      let all = true
      for (const game of into) {
        const result = await installIntoGame(game.dir, administrator)
        setReports((known) => ({ ...known, [game.dir]: result }))
        if (!result.done) {
          all = false
          break
        }
        // Checked again: the plugin and the mod as they are now.
        checkGame(game.dir).then(
          (check) => checked(game.dir, check),
          () => {},
        )
      }
      // A game not set up before is now.
      if (into.some((game) => !games.includes(game))) refreshSetup()
      if (all) screen.reboot()
    } catch (e) {
      setInstallError(explain(words, e))
    } finally {
      setInstalling(false)
    }
  }

  const checkForUpdates = async () => {
    if (update) {
      showUpdate()
      return
    }
    setUpdateCheck('checking')
    try {
      const found = await lookForUpdate()
      if (!mounted.current) return
      if (found) {
        setUpdateCheck('idle')
        showUpdate()
      } else {
        setUpdateCheck('upToDate')
      }
    } catch {
      if (mounted.current) setUpdateCheck('failed')
    }
  }

  const currentSettings = settings.settings
  const betaCopy = betaUpdatesCopy(words.locale)
  const autoExit = autoExitCopy(words.locale)
  // The report that says what to do now: the first game's not done.
  const waiting =
    [...games, ...notSetUp].map((game) => reports[game.dir]).find((report) => report && !report.done) ?? null
  const plugin = waiting?.plugin
  const asAdministrator = plugin?.state === 'needsAdministrator' || plugin?.state === 'declined'
  return (
    <Panel
      place="page"
      title={w.title}
      sub={w.sub}
      action={
        games.length > 0 && (
          <Button glass onClick={() => reinstall(asAdministrator)} busy={installing} disabled={running !== false}>
            {asAdministrator ? words.install.asAdministrator : w.reinstall}
          </Button>
        )
      }
    >
      {games.map((game, at) => (
        <GameSetUp
          key={game.dir}
          game={game}
          titled={games.length + notSetUp.length > 1}
          place={4 + at}
          {...props}
          error={error}
        />
      ))}
      {notSetUp.map((game, at) => (
        <Group key={game.dir} title={GAME_NAMES[game.kind]} place={4 + games.length + at}>
          <Row title={w.folder} detail={game.dir} />
          <Row
            title={words.install.install}
            link
            onClick={installing || running !== false ? undefined : () => reinstall(asAdministrator, [game])}
          />
        </Group>
      ))}
      {running && (
        <Note>
          <b>{w.closeGame.title}</b> {w.closeGame.text}
        </Note>
      )}
      {plugin?.state === 'needsAdministrator' && (
        <Note tone="calm">
          <b>{words.install.needsAdministrator.title}</b> {words.install.needsAdministrator.text}
        </Note>
      )}
      {plugin?.state === 'declined' && (
        <Note>
          <b>{words.install.declined.title}</b> {words.install.declined.text}
        </Note>
      )}
      {plugin?.state === 'inUse' && (
        <Note>
          <b>{words.install.inUse.title}</b> {words.install.inUse.text}
        </Note>
      )}
      {plugin?.state === 'failed' && (
        <Note tone="bad">
          <b>{words.install.pluginFailed}</b> {explain(words, plugin.error)}
        </Note>
      )}
      {waiting?.modError && (
        <Note tone="bad">
          <b>{words.install.modFailed}</b> {explain(words, waiting.modError)}
        </Note>
      )}
      {(installError ?? error) && <Note tone="bad">{installError ?? error}</Note>}
      <Group place={4 + games.length + notSetUp.length}>
        <Row
          title={w.language}
          value={settings.settings?.language ? ownName(settings.settings.language) : w.languageAutomatic}
          link
          onClick={chooseLanguage}
        />
        <Row
          title={checkUpdateLabel(words.locale, cw.update.row)}
          value={
            update
              ? cw.update.available.replace('{version}', update.version)
              : updateCheck === 'upToDate'
                ? cw.update.upToDate
                : updateCheck === 'failed'
                  ? cw.values.failed
                  : undefined
          }
          accessory={updateCheck === 'checking' ? <Checking /> : undefined}
          link={updateCheck !== 'checking'}
          onClick={updateCheck === 'checking' ? undefined : () => void checkForUpdates()}
        />
        {currentSettings && (
          <Row
            title={betaCopy.title}
            detail={betaCopy.detail}
            accessory={
              <Switch
                on={currentSettings.receiveBetaUpdates}
                label={betaCopy.title}
                change={(receiveBetaUpdates) => {
                  setUpdateCheck('idle')
                  void settings.update({ ...currentSettings, receiveBetaUpdates })
                }}
              />
            }
          />
        )}
        {currentSettings && (
          <Row
            title={autoExit.title}
            detail={autoExit.detail}
            value={autoExitValueLabel(words.locale, currentSettings.autoExitMinutes, cw.values.off)}
            link
            onClick={() =>
              void settings.update({
                ...currentSettings,
                autoExitMinutes: nextAutoExitMinutes(currentSettings.autoExitMinutes),
              })
            }
          />
        )}
        <Row title={w.tutorial} link onClick={tutorial} />
        <Row title={cw.uninstall.row} danger onClick={uninstall} />
      </Group>
    </Panel>
  )
}

function convoyWords(locale: string) {
  if (locale.startsWith('zh-TW') || locale.startsWith('zh-Hant')) {
    return {
      title: 'Convoy 聯運偵測',
      ok: '相容（綠燈）',
      warn: '可能失效（需降級）',
      copy: '複製精簡診斷資訊',
      copied: '已複製',
      warnText: '遊戲版本特徵碼未完全吻合，進入遊戲後將自動安全停用聯運成員偵測以避免閃退。未命中規則：{rules}',
    }
  }
  if (locale.startsWith('zh')) {
    return {
      title: 'Convoy 联运检测',
      ok: '兼容（绿灯）',
      warn: '可能失效（已降级）',
      copy: '复制精简诊断信息',
      copied: '已复制',
      warnText: '游戏版本特征码未完全吻合，进入游戏后将自动安全停用联运成员检测以避免崩溃。未命中规则：{rules}',
    }
  }
  if (locale.startsWith('ja')) {
    return {
      title: 'Convoy マルチプレイ互換性',
      ok: '互換（正常）',
      warn: '未検証（安全停止）',
      copy: '診断情報をコピー',
      copied: 'コピー済み',
      warnText: 'ゲームのシグネチャが一致しないため、起動時は安全のため Convoy 読み取りを無効化します。不一致: {rules}',
    }
  }
  return {
    title: 'Convoy Multiplayer Check',
    ok: 'Compatible',
    warn: 'Degraded (Safe off)',
    copy: 'Copy Convoy Diagnostics',
    copied: 'Copied',
    warnText: 'Game executable signatures did not uniquely match; Convoy reader will safely disable in-game. Unmatched: {rules}',
  }
}

/** One game set up: its folder and version, WestPlay's plugin in it, and what its check found wrong. Titled with
 * its name when there are two. */
function GameSetUp({
  game,
  titled,
  place,
  checks,
  cw,
  error,
}: PageProps & { game: GameInfo; titled: boolean; place: number; error: string | null }) {
  const words = useWords()
  const w = cw.setup
  const mc = convoyWords(words.locale)
  const check = checks[game.dir]
  const pluginState = check?.plugin
  const convoy = check?.convoy ?? null
  const [copiedDiag, setCopiedDiag] = useState(false)

  const copyConvoyDiag = () => {
    if (!convoy) return
    const diag = [
      `game=${GAME_SHORT_NAMES[game.kind]}`,
      `version=${game.version ?? 'unknown'}`,
      `pe=${convoy.fingerprint}`,
      `compatible=${convoy.compatible}`,
      convoy.unmatched.length ? `unmatched=${convoy.unmatched.join(',')}` : 'unmatched=none',
      convoy.error ? `error=${convoy.error}` : null,
    ]
      .filter(Boolean)
      .join(' | ')
    navigator.clipboard.writeText(diag).then(
      () => {
        setCopiedDiag(true)
        window.setTimeout(() => setCopiedDiag(false), 2500)
      },
      () => {},
    )
  }

  return (
    <>
      <Group title={titled ? GAME_NAMES[game.kind] : w.game} place={place}>
        <Row title={w.folder} detail={game.dir} />
        <Row
          title={words.check.version}
          detail={gameSummary(words, game)}
          accessory={game.tested ? <Tick done /> : undefined}
        />
        <Row
          title={w.plugin}
          detail={words.install.pluginDetail}
          value={pluginState ? w.pluginStates[pluginState] : undefined}
          accessory={
            !check && !error ? (
              <Checking />
            ) : pluginState === 'current' ? (
              <Tick done />
            ) : (
              <Status tone={pluginState === 'missing' ? 'bad' : 'idle'} />
            )
          }
        />
        {convoy && (
          <Row
            title={mc.title}
            detail={`PE ${convoy.fingerprint}`}
            value={convoy.compatible ? mc.ok : mc.warn}
            accessory={<Status tone={convoy.compatible ? 'good' : 'busy'} />}
          />
        )}
        {convoy && (
          <Row
            title={mc.copy}
            value={copiedDiag ? mc.copied : undefined}
            link
            onClick={copyConvoyDiag}
          />
        )}
      </Group>
      {convoy && !convoy.compatible && (
        <Note tone="calm">
          {mc.warnText.replace('{rules}', convoy.unmatched.length ? convoy.unmatched.join(', ') : convoy.error ?? 'mismatch')}
        </Note>
      )}
      {check?.modProblem && (
        <Note tone="bad">
          <b>{words.check.cantInstall}</b> {check.modProblem}
        </Note>
      )}
      {check?.otherApps.includes('ymnOne') && (
        <Note tone="bad">
          <b>{words.check.otherCarPlay.title}</b> {words.check.otherCarPlay.text}
        </Note>
      )}
    </>
  )
}
