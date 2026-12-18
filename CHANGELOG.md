# Changelog

What changed in each release of MarkPlay. The newest release's notes are what the app shows when it offers the
update.

## 2.6.0-beta.6 (2026-12-18)
### [zh-TW] 繁體中文
- **Beta 測試版（ATS Dodge / Ram Road Trip DLC 車款支援）**：本版為 Beta 測試版，僅推送給已開啟「接收 Beta 測試版更新」的使用者。
- **新增 Dodge / Ram Road Trip DLC 四款車型**：
  - **Dodge Challenger SRT (2023)** 與 **Ram 1500 (2025)**（直立式螢幕）：支援原廠中控螢幕顯示 MarkPlay（含倒車影像自動讓位）。
  - **Dodge Charger (1970)** 與 **Dodge Viper GTS (2002)**：支援透過車內平板掛點使用 MarkPlay。

### [zh-CN] 简体中文
- **Beta 测试版（ATS Dodge / Ram Road Trip DLC 车型支持）**：本版为 Beta 测试版，仅推送给已开启「接收 Beta 测试版更新」的用户。
- **新增 Dodge / Ram Road Trip DLC 四款车型**：
  - **Dodge Challenger SRT (2023)** 与 **Ram 1500 (2025)**（竖屏）：支持原厂中控屏幕显示 MarkPlay（含倒车影像自动让位）。
  - **Dodge Charger (1970)** 与 **Dodge Viper GTS (2002)**：支持通过车内平板支架使用 MarkPlay。

### [ja] 日本語
- **Beta 先行版（ATS Dodge / Ram Road Trip DLC 車種対応）**：本リリースは Beta 先行版です。「Beta 版アップデートを受け取る」をオンにしているユーザーのみに配信されます。
- **Dodge / Ram Road Trip DLC の 4 車種を追加**：
  - **Dodge Challenger SRT (2023)**・**Ram 1500 (2025)**（縦型ディスプレイ）：純正センターディスプレイでの MarkPlay 表示に対応（バックカメラ自動切り替え維持）。
  - **Dodge Charger (1970)**・**Dodge Viper GTS (2002)**：車内タブレットマウントでの MarkPlay 利用に対応。

### [en] English
- **Beta Preview (ATS Dodge / Ram Road Trip DLC Support)**: This is a Beta pre-release delivered only to users who opted in to "Receive Beta updates".
- **Added 4 Dodge / Ram Road Trip DLC Vehicles**:
  - **Dodge Challenger SRT (2023)** & **Ram 1500 (2025)** (portrait display): Native in-cabin infotainment screen support with parking camera preservation.
  - **Dodge Charger (1970)** & **Dodge Viper GTS (2002)**: Supported via the in-cabin WestPlay tablet mount.

## 2.6.0-beta.5 (2026-12-18)
### [zh-TW] 繁體中文
- **Beta 測試版（Apple Music Select 精選／類型電台相容修正）**：本版為 Beta 測試版，僅推送給已開啟「接收 Beta 測試版更新」的使用者。
- **修正 Apple Music Select 類型電台無法播放的問題**：當 MusicKit 直接起播電台被回傳訂閱錯誤時，改由隱藏 WebView 直接開啟該電台的官方網頁並觸發原生播放按鈕，讓 iCloud+ Apple Music Select 方案也能正常收聽各類型電台。

### [zh-CN] 简体中文
- **Beta 测试版（Apple Music Select 精选／类型电台兼容修复）**：本版为 Beta 测试版，仅推送给已开启「接收 Beta 测试版更新」的用户。
- **修复 Apple Music Select 类型电台无法播放的问题**：当 MusicKit 直接起播电台被返回订阅错误时，改由隐藏 WebView 直接打开该电台的官方网页并触发原生播放按钮，让 iCloud+ Apple Music Select 方案也能正常收听各类型电台。

### [ja] 日本語
- **Beta 先行版（Apple Music Select ジャンル別ラジオ対応修正）**：本リリースは Beta 先行版です。「Beta 版アップデートを受け取る」をオンにしているユーザーのみに配信されます。
- **Apple Music Select で一部ラジオ局が再生できない不具合を修正**：MusicKit からの直接再生がサブスクリプションエラーで拒否された場合、隠し WebView 内で該当ステーションの公式ページを開きネイティブ再生ボタンから起動するようフォールバックを追加しました。

### [en] English
- **Beta Preview (Apple Music Select Curated/Genre Station Fix)**: This is a Beta pre-release delivered only to users who opted in to "Receive Beta updates".
- **Fixed Apple Music Select Genre/Curated Stations Failing to Play**: When direct MusicKit station playback rejects with `SUBSCRIPTION_ERROR`, the hidden WebView now automatically opens the station's official `music.apple.com` page and triggers its native Play button so iCloud+ Apple Music Select accounts can play curated and genre stations seamlessly.

## 2.6.0-beta.4 (2026-12-18)
### [zh-TW] 繁體中文
- **Beta 測試版（Apple Music 直播電台暫停修正）**：本版為 Beta 測試版，僅推送給已開啟「接收 Beta 測試版更新」的使用者。
- **修正 Apple Music 直播電台無法暫停／停不下來的問題**：針對直播電台（Live Radio）於按暫停、遊戲暫停或熄火時自動改以 `stop()` 並停止音訊元素，再次按下播放時則自動重新連線原電台。

### [zh-CN] 简体中文
- **Beta 测试版（Apple Music 直播电台暂停修复）**：本版为 Beta 测试版，仅推送给已开启「接收 Beta 测试版更新」的用户。
- **修复 Apple Music 直播电台无法暂停／停不下来的问题**：针对直播电台（Live Radio）在按暂停、游戏暂停或熄火时自动改用 `stop()` 并停止音频元素，再次按下播放时自动重新连接原电台。

### [ja] 日本語
- **Beta 先行版（Apple Music ライブラジオ停止修正）**：本リリースは Beta 先行版です。「Beta 版アップデートを受け取る」をオンにしているユーザーのみに配信されます。
- **Apple Music ライブラジオが一時停止できない不具合を修正**：ライブ放送の停止・一時停止・エンジン停止時に `stop()` と音声要素の停止を実行するようにし、再開時は元のステーションへ自動再接続するようにしました。

### [en] English
- **Beta Preview (Apple Music Live Radio Pause Fix)**: This is a Beta pre-release delivered only to users who opted in to "Receive Beta updates".
- **Fixed Apple Music Live Radio Unable to Pause/Stop**: Live radio streams now invoke `stop()` and pause active audio elements when paused (including game pause or engine off), and automatically reconnect the active station when resuming playback.

## 2.6.0-beta.3 (2026-12-17)
### [zh-TW] 繁體中文
- **Beta 測試版（Apple Music 電台與登入修正）**：本版為 Beta 測試版，僅推送給已開啟「接收 Beta 測試版更新」的使用者。
- **Apple Music 電台播放修正（支援 Apple Music Select／直播電台）**：播放電台時不再附帶歌曲佇列專用的 `startWith` 與隨機模式設定，並在起播失敗時自動改以 `startPlaying: true` 重試，同時於日誌補齊安全狀態診斷標記。
- **Apple Music 登入視窗授權寫入緩衝**：偵測到登入完成後稍候 1.5 秒再關閉視窗，避免 Apple 網頁版尚未完成 Cookie 與訂閱／Apple Music Select 權限同步即被關閉。

### [zh-CN] 简体中文
- **Beta 测试版（Apple Music 电台与登录修复）**：本版为 Beta 测试版，仅推送给已开启「接收 Beta 测试版更新」的用户。
- **Apple Music 电台播放修复（支持 Apple Music Select／直播电台）**：播放电台时不再附带歌曲队列专用的 `startWith` 与随机模式设置，并在起播失败时自动改以 `startPlaying: true` 重试，同时在日志补齐安全状态诊断标记。
- **Apple Music 登录窗口授权写入缓冲**：检测到登录完成后稍候 1.5 秒再关闭窗口，避免 Apple 网页版尚未完成 Cookie 与订阅／Apple Music Select 权限同步即被关闭。

### [ja] 日本語
- **Beta 先行版（Apple Music ラジオ＆サインイン修正）**：本リリースは Beta 先行版です。「Beta 版アップデートを受け取る」をオンにしているユーザーのみに配信されます。
- **Apple Music ラジオ再生の修正（Apple Music Select／ライブステーション対応）**：ステーション再生時に曲キュー用の `startWith` やシャッフル切替を送らないようにし、再生開始エラー時は `startPlaying: true` での再試行と安全な診断ログ出力を追加しました。
- **Apple Music サインイン完了時の待機処理**：サインイン検出後 1.5 秒待機してからウィンドウを閉じるようにし、Cookie およびサブスクリプション／Apple Music Select 権限の保存前に閉じられるのを防ぎます。

### [en] English
- **Beta Preview (Apple Music Radio & Sign-In Fixes)**: This is a Beta pre-release delivered only to users who opted in to "Receive Beta updates".
- **Apple Music Radio Station Playback Fix (Apple Music Select & Live Stations)**: Stopped passing song-queue `startWith` and toggling `shuffleMode` when playing radio stations, added `startPlaying: true` fallback retry on playback rejection, and added safe diagnostic state tags to playback logs.
- **Apple Music Sign-In Entitlement Settle Window**: Added a 1.5 s settle wait after MusicKit reports authorized so Apple's web player finishes persisting cookies and subscription / Apple Music Select entitlements before closing the sign-in window.

## 2.6.0-beta.2 (2026-12-17)
### [zh-TW] 繁體中文
- **Beta 測試版（原廠螢幕與支架修正）**：本版為 Beta 測試版，僅推送給已開啟「接收 Beta 測試版更新」的使用者。
- **美卡（ATS）原廠中控大螢幕直出支援（含福特小車倒車顯影保留）**：新增直接接管 **Volvo VNL (2025)**、**Volvo VNL (2018)**、**Volvo VNR Electric**（同步升級為 1024×512 高解析）、**Kenworth T680 (2022)**、**Freightliner Cascadia (2019 ICC5 / 2024 數位儀表)**、**Western Star 57X**，以及 Road Trip DLC **2023 Ford F-150** 與 **2024 Ford Bronco** 的原廠中控大螢幕，並完整保留 F-150 雙視角與 Bronco 倒車顯影畫面。
- **歐卡（ETS2）Isuzu GIGA 原廠 2-DIN 中控螢幕支援**：直接接管 Isuzu GIGA（`isuzu.giga`）內裝 2-DIN 中控導航螢幕，並依真實 1.53:1 螢幕比例精準裁切排版，免再外掛平板即可直接顯示 MarkPlay。
- **平板支架破圖與位置修正**：於 DIN 中控支架與 `set_lglass` 前擋吸盤支架後方加入墊塊，徹底消除螢幕中央的銀色小三角破圖；右駕／左駕 DIN 懸浮支架往駕駛側與上方微調（改善 Fuso／GIGA 觀看角度）；`set_lglass` 前擋吸盤改為向上抬升並往座艙內側收進，解決平板下緣插進儀表台與碰觸 A 柱的問題。
- **Apple Music 播放穩定性與防重載修正**：將佇列建立與起播拆開處理並加入曲目清單備援重試與進度條推進保底，修正停在音樂頁時每 180 秒閒置強制重載循環，並於日誌補齊起播錯誤代碼以便排查。

### [zh-CN] 简体中文
- **Beta 测试版（原厂屏幕与支架修复）**：本版为 Beta 测试版，仅推送给已开启「接收 Beta 测试版更新」的用户。
- **美卡（ATS）原厂中控大屏直出支持（含福特小车倒车影像保留）**：新增直接接管 **Volvo VNL (2025)**、**Volvo VNL (2018)**、**Volvo VNR Electric**（同步升级为 1024×512 高解析）、**Kenworth T680 (2022)**、**Freightliner Cascadia (2019 ICC5 / 2024 数字仪表)**、**Western Star 57X**，以及 Road Trip DLC **2023 Ford F-150** 与 **2024 Ford Bronco** 的原厂中控大屏，并完整保留 F-150 双视角与 Bronco 倒车影像画面。
- **欧卡（ETS2）Isuzu GIGA 原厂 2-DIN 中控屏幕支持**：直接接管 Isuzu GIGA（`isuzu.giga`）内饰 2-DIN 中控导航屏幕，并按真实 1.53:1 屏幕比例精准裁切排版，免再外挂平板即可直接显示 MarkPlay。
- **平板支架破图与位置修复**：在 DIN 中控支架与 `set_lglass` 前挡吸盘支架后方加入垫块，彻底消除屏幕中央的银色小三角破图；右舵／左舵 DIN 悬浮支架往驾驶侧与上方微调（改善 Fuso／GIGA 观看角度）；`set_lglass` 前挡吸盘改为向上抬升并往座舱内侧收进，解决平板下缘插进仪表台与碰触 A 柱的问题。
- **Apple Music 播放稳定性与防重载修复**：将队列建立与起播拆开处理并加入曲目清单备用重试与进度条推进保底，修复停在音乐页时每 180 秒闲置强制重载循环，并在日志补齐起播错误代码以便排查。

### [ja] 日本語
- **Beta 先行版（純正画面対応＆マウント修正）**：本リリースは Beta 先行版です。「Beta 版アップデートを受け取る」をオンにしているユーザーのみに配信されます。
- **ATS 純正センターディスプレイ対応（Ford 小型車のバックカメラ保護付き）**：**Volvo VNL (2025)**、**Volvo VNL (2018)**、**Volvo VNR Electric**（1024×512 高解像度化）、**Kenworth T680 (2022)**、**Freightliner Cascadia (2019 ICC5 / 2024 デジタル)**、**Western Star 57X**、さらに Road Trip DLC の **2023 Ford F-150**・**2024 Ford Bronco** の純正画面にネイティブ対応。F-150（2 視点）と Bronco のバックカメラ表示もそのまま維持されます。
- **ETS2 Isuzu GIGA 純正 2-DIN ナビ画面対応**：Isuzu GIGA（`isuzu.giga`）の純正 2-DIN ナビ画面を実寸 1.53:1 比率でそのまま MarkPlay 化できるようになりました。
- **タブレットマウント貫通・位置修正**：DIN／`set_lglass` マウント背面にジョイントブロックを追加し画面中央の三角クリップを完全解消。RHD／LHD の DIN マウントを運転席寄り・上方へ調整し、`set_lglass` 吸盤マウントも上方・車内側へオフセットしてダッシュボードや A ピラーへのめり込みを解消しました。
- **Apple Music 再生安定化＆再読み込みループ修正**：キュー作成と再生開始を分離しトラック一覧フォールバックと進行バー補正を追加。音楽ページ表示中に 180 秒ごとのアイドル終了→即再起動を繰り返す不具合を修正し、再生エラー診断ログも強化しました。

### [en] English
- **Beta Preview (Factory Screens & Mount Fixes)**: This is a Beta pre-release delivered only to users who opted in to "Receive Beta updates".
- **ATS Factory Infotainment Screens (with Ford Parking Camera Support)**: Added native screen takeover for **Volvo VNL (2025)**, **Volvo VNL (2018)**, **Volvo VNR Electric** (upgraded to 1024×512), **Kenworth T680 (2022)**, **Freightliner Cascadia (2019 ICC5 / 2024 digital dash)**, **Western Star 57X**, and the Road Trip DLC **2023 Ford F-150** & **2024 Ford Bronco** (preserving both F-150 camera views and Bronco's parking camera above MarkPlay).
- **ETS2 Isuzu GIGA Factory 2-DIN Screen**: Added direct screen takeover for the Isuzu GIGA (`isuzu.giga`) built-in 2-DIN navigation display, cropped precisely to its 1.53:1 glass aspect ratio.
- **Tablet Mount Clipping & Placement Fixes**: Added rear joint bosses behind the DIN and `set_lglass` mounts to eliminate the metallic triangle poking through the glass center; shifted the DIN floating mount upward and toward the driver (better RHD placement in Fuso/GIGA); lifted and shifted the `set_lglass` suction mount inward so the tablet clears the dashboard top and A-pillar cleanly.
- **Apple Music Playback Reliability & Idle-Reload Fix**: Separated queue setup from playback start with explicit song-list fallback and playback-progress fallback, stopped the 180 s idle-close reload loop while browsing the Music app, and added safe playback error codes to `app.log`.

## 2.6.0-beta.1 (2026-12-17)
### [zh-TW] 繁體中文
- **Beta 測試版（Phase 3 先行功能）**：本版為 Beta 測試版，僅推送給已開啟「接收 Beta 測試版更新」的使用者搶先體驗以下美卡與模組車功能。
- **中控 DIN 與通用前擋吸盤平板支架（支援美卡 Road Trip 小車與模組車）**：新增 `din_casel`／`din_caser` 85% 精巧無底座懸浮中控支架，並新增 `set_lglass` 前擋下緣吸盤＋微降短懸臂支架（平板自然落在中控區不擋視線）；同步擴充掃描美卡小車（`def/vehicle/car/`，含 Ford Road Trip DLC 車型）與無原廠螢幕／中控紅點的歐美卡模組車。
- **美卡大空間多聲道音響系統**：為美卡長頭大臥鋪建立 12 聲道空間音場（前場三音路 6 顆＋中置人聲補償＋B 柱／臥鋪延遲環繞 4 顆＋獨立臥鋪重低音），並為美卡小車／皮卡建立 8 聲道緊湊座艙音場；同步修復無 `cab_mark` 模組車轉頭看窗外時聲音誤判為車外變悶的問題。
- **輕量化自動收尾與非地圖 MOD／DLC 防重製**：伴生視窗「設定」頁新增「遊戲關閉後自動退出」（關閉／5／10／15／30 分鐘，僅在遊戲曾啟動並關閉後才倒數，前景操作／建圖／更新／引導中自動暫停）；安裝或移除塗裝、車頭、拖車、AI 車流等非地圖 DLC／MOD 與無地圖特徵鎖檔車包不再觸發整張地圖重製。

### [zh-CN] 简体中文
- **Beta 测试版（Phase 3 先行功能）**：本版为 Beta 测试版，仅推送给已开启「接收 Beta 测试版更新」的用户抢先体验以下美卡与模组车功能。
- **中控 DIN 与通用前挡吸盘平板支架（支持美卡 Road Trip 小车与模组车）**：新增 `din_casel`／`din_caser` 85% 精巧无底座悬浮中控支架，并新增 `set_lglass` 前挡下缘吸盘＋微降短悬臂支架（平板自然落在中控区不挡视线）；同步扩展扫描美卡小车（`def/vehicle/car/`，含 Ford Road Trip DLC 车型）与无原厂屏幕／中控红点的欧美卡模组车。
- **美卡大空间多声道音响系统**：为美卡长头大卧铺建立 12 声道空间音场（前场三音路 6 颗＋中置人声补偿＋B 柱／卧铺延迟环绕 4 颗＋独立卧铺重低音），并为美卡小车／皮卡建立 8 声道紧凑座舱音场；同步修复无 `cab_mark` 模组车转头看窗外时声音误判为车外变闷的问题。
- **轻量化自动收尾与非地图 MOD／DLC 防重制**：伴生窗口「设置」页新增「游戏关闭后自动退出」（关闭／5／10／15／30 分钟，仅在游戏曾启动并关闭后才倒计时，前台操作／构图／更新／引导中自动暂停）；安装或移除涂装、车头、拖车、AI 车流等非地图 DLC／MOD 与无地图特征锁档车包不再触发整张地图重制。

### [ja] 日本語
- **Beta 先行版（Phase 3 プレビュー）**：本リリースは Beta 先行版です。「Beta 版アップデートを受け取る」をオンにしているユーザーのみに配信されます。
- **センターコンソール DIN ＆汎用フロントガラス吸盤マウント（ATS Road Trip 小型車・Mod 車対応）**：`din_casel`／`din_caser` 用の 85% コンパクト浮遊型 DIN マウントと、視界を妨げずコンソール付近へ自然に収まる `set_lglass` 吸盤＋短アームマウントを追加。ATS 小型車（`def/vehicle/car/`、Ford Road Trip DLC 含む）および純正画面・ダッシュボードスロットのないトラック Mod に対応しました。
- **ATS ワイドキャビン多チャンネル音響＆Mod 車の車外誤判定修正**：北米スリーパーキャブ向け 12 スピーカー空間音響（フロント 3 ウェイ 6 基＋センター＋遅延付き B ピラー／スリーパーサラウンド 4 基＋独立サブウーファー）および小型車／ピックアップ向け 8 スピーカー音響を追加。さらに `cab_mark` のない Mod 車で首を振った際に車外判定されて音がこもる不具合を修正しました。
- **ゲーム終了後の自動終了＆非マップ Mod／DLC の地図再生成防止**：コンパニオン「設定」に「ゲーム終了後に自動終了」（オフ／5／10／15／30 分、ゲーム起動→終了後のみカウントダウンし操作中・地図生成中・更新中は自動停止）を追加。ペイント・車両・トレーラー・AI 交通などの非マップ DLC／Mod やロック済み車両パックによる不要な地図再生成を防ぎます。

### [en] English
- **Beta Preview (Phase 3 Early Access)**: This is a Beta pre-release delivered only to users who opted in to "Receive Beta updates".
- **Center-Console DIN & Universal Windshield Suction Mounts (ATS Road Trip Cars & Mod Trucks)**: Added 85% compact floating DIN mounts (`din_casel`/`din_caser`) and lower-windshield suction mounts (`set_lglass`) with a short downward cantilever arm that positions the tablet cleanly in the console zone without blocking forward sightlines; expanded vehicle scanning to ATS Road Trip cars (`def/vehicle/car/`, including the Ford DLC) and mod trucks lacking factory screens or dashboard red dots.
- **ATS Multi-Channel Cabin Audio & Head-Turn Fix**: Added a 12-speaker American sleeper-cab spatial audio layout (6-unit 3-way front stage + center fill + 4 delayed B-pillar/sleeper surrounds + dedicated under-bunk subwoofer) and an 8-speaker compact car/pickup layout; fixed unmarked mod trucks falsely muffling audio as "outside the cab" when turning the head away from the tablet.
- **Lightweight Auto-Exit & Smarter Map Rebuild Filtering**: Added "Auto-exit after game closes" (Off / 5 / 10 / 15 / 30 min) in Companion Settings (arms only after ETS2/ATS has run and closed, pausing while in foreground, building maps, updating, or onboarding); adding/removing non-map DLCs (paint, vehicle, trailer) or non-map/locked-vehicle mods no longer triggers unnecessary full map rebuilds.

## 2.5.7 (2026-12-16)
### [zh-TW] 繁體中文
- **右駕平板與日卡 Mod 相容性**：修正右駕（RHD）卡車平板模型朝向與 256×64 改裝商店縮圖，並支援自動辨識 Fuso 等日卡 Mod 掛點帶出平板紅點（實際是否顯示平板視該模組車輛本身是否具備相容掛載點而定）。
- **輸入鎖定、快捷鍵與焦點保護**：修正切出遊戲視窗誤觸 `4`／`5` 改亮度與 `Alt+Tab` 狀態殘留；修復快捷鍵漏接與 `1~5` 視角衝突；強化車機打字防漏鍵（`WM_CHAR`／`Esc`／`GetKeyboardState`）、中文輸入法相容與微溜坡防誤解鎖。
- **倒車地圖箭頭與伴生視窗介面**：修正 TruckersMP 與 Convoy 倒車時地圖箭頭掉頭問題，維持指向車頭；伴生視窗「螢幕頁」雙遊戲改為分行完整顯示，「帳號頁」IMAP 區塊支援點擊展開／收合（已設定預設收合）。

### [zh-CN] 简体中文
- **右舵平板与日卡 Mod 兼容性**：修复右舵（RHD）卡车平板模型朝向与 256×64 改装商店缩略图，并支持自动识别 Fuso 等日卡 Mod 挂点带出平板红点（实际是否显示平板视该模组车辆本身是否具备兼容挂载点而定）。
- **输入锁定、快捷键与焦点保护**：修复切出游戏窗口误触 `4`／`5` 改亮度与 `Alt+Tab` 状态残留；修复快捷键漏接与 `1~5` 视角冲突；强化车机打字防漏键（`WM_CHAR`／`Esc`／`GetKeyboardState`）、中文输入法兼容与微溜坡防误解锁。
- **倒车地图箭头与伴生窗口界面**：修复 TruckersMP 与 Convoy 倒车时地图箭头掉头问题，保持指向车头；伴生窗口「屏幕页」双游戏改为分行完整显示，「账号页」IMAP 区块支持点击展开／收起（已配置默认收起）。

### [ja] 日本語
- **右ハンドル車タブレット＆日本トラック Mod 対応**：右ハンドル（RHD）車のタブレット向きと 256×64 ショップアイコンを修正し、Fuso などの日本車 Mod ロケータを自動検出してタブレット用スロットに対応（表示可否は該当 Mod 車両側に対応ロケータ／マウントが存在するかに依存します）。
- **入力ロック・ショートカット・フォーカス保護**：ゲーム外での `4`／`5` 誤操作による輝度変更や `Alt+Tab` 残留を修正；ショートカット取りこぼしと `1~5` カメラ切替の競合を解消；文字入力時のキー漏れ（`WM_CHAR`／`Esc`／`GetKeyboardState`）、IME 入力、微速ずり下がり誤解除対策を強化。
- **後退時の地図矢印＆コンパニオン UI 改善**：TruckersMP／Convoy で後退時に地図矢印が反転しないよう修正；コンパニオン「画面」ページの 2 タイトル同時表示を改行表示にし、「アカウント」ページの IMAP 設定を折りたたみ可能（設定済み時は既定で折りたたみ）にしました。

### [en] English
- **RHD Tablet & Japanese Truck Mod Support**: Fixed right-hand-drive (RHD) tablet orientation and 256×64 shop preview icons, and added automatic locator detection so Japanese truck mods such as Fuso expose the tablet accessory slot (availability depends on whether the mod truck provides a compatible interior mount locator).
- **Input Focus, Hotkey & Typing Protection**: Fixed out-of-focus `4`/`5` brightness triggers and `Alt+Tab` state leaks; eliminated missed hotkeys and `1–5` camera-view conflicts; hardened in-cab typing isolation (`WM_CHAR`/`Esc`/`GetKeyboardState`), IME handling, and low-speed creep debounce.
- **Reverse Map Arrow & Companion UI**: Fixed TruckersMP and Convoy map arrows flipping backwards while reversing; split ETS2/ATS status onto separate lines on the Screen page, and made the IMAP mailbox section collapsible on Accounts (collapsed by default once configured).

## 2.5.6 (2026-12-13)
### [zh-TW] 繁體中文
- **真實信箱多語編碼與亂碼修正**：新增 Windows 原生字元集轉碼（Big5、GBK、Shift_JIS、EUC-KR、Windows-1252 等）與純位元組 MIME 分段切割，徹底解決台灣銀行通知信（如中國信託）與各類舊式郵件內文亂碼問題；同步完整解碼 HTML 實體並清除 `&zwnj;` 等隱形填充字元與截斷尾碼。
- **信件內嵌圖片顯示**：自動擷取信件 HTML 外連圖與 `cid:` 內嵌圖片（智慧過濾 1×1 追蹤像素）並擴大內文讀取上限至 64 KiB，在訊息閱讀區直接瀏覽圖片，點擊還可全螢幕放大檢視。

### [zh-CN] 简体中文
- **真实邮箱多语编码与乱码修复**：新增 Windows 原生字符集转码（Big5、GBK、Shift_JIS、EUC-KR、Windows-1252 等）与纯字节 MIME 分段切割，彻底解决银行通知邮件与传统编码邮件正文乱码问题；同步完整解码 HTML 实体并清理 `&zwnj;` 等隐形填充字符与截断尾码。
- **邮件图片显示**：自动提取邮件 HTML 图片与 `cid:` 内嵌图（智能过滤 1×1 追踪像素）并将正文抓取上限提升至 64 KiB，在信息阅读区直接浏览图片并支持点击全屏放大。

### [ja] 日本語
- **リアルメールの文字化け修正（多言語エンコード対応）**：Windows ネイティブ変換による Shift_JIS / ISO-2022-JP / Big5 / GBK / EUC-KR 等のデコードとバイト単位の MIME 分割に対応し、銀行通知などの文字化けを解消。`&zwnj;` 等の不可視文字や数値 HTML エンティティ、途切れた Quoted-Printable 末尾もクリーン化しました。
- **メール内画像の表示対応**：HTML 画像や `cid:` 埋め込み画像を自動抽出（1×1 トラッキング画像を除外）して本文下に表示し、タップで拡大プレビューに対応しました。

### [en] English
- **Real Inbox Encoding & Garbled Text Fix**: Added native Windows charset decoding (Big5, GBK, Shift_JIS, EUC-KR, Windows-1252, UTF-16) and byte-safe multipart parsing to eliminate mojibake in legacy/banking emails, plus full HTML entity decoding, `&zwnj;` preheader cleanup, and truncated Quoted-Printable tail protection.
- **Email Image Viewer**: Extracts and renders email HTML images and inline `cid:` attachments (automatically filtering out 1×1 tracking pixels, with expanded 64 KiB body fetch) right inside Messages, with tap-to-zoom full preview.

## 2.5.5 (2026-12-13)
### [zh-TW] 繁體中文
- **2.5.4 fix（聯運水滴圖示放大高對比＋真實玩家名稱讀取）**：修正淺色／深色地圖水滴圖示反差過低問題（淺色改為深墨黑＋白外框、深色改為純白＋深外框），放大圖示約 1.5 倍並上移名稱標籤；同步於 Convoy 聯運讀取隊友真實玩家名稱（讀不到才回退 `Convoy #N`）。

### [zh-CN] 简体中文
- **2.5.4 fix（联运水滴图标放大高对比＋真实玩家名称读取）**：修复浅色／深色地图水滴图标反差过低问题（浅色改为深墨黑＋白外框、深色改为纯白＋深外框），放大图标约 1.5 倍并上移名称标签；同步在 Convoy 联运读取队友真实玩家名称（读不到才回退 `Convoy #N`）。

### [ja] 日本語
- **2.5.4 fix（マルチプレイ水滴アイコンの拡大・高コントラスト化＆プレイヤー名表示）**：ライト／ダーク地図での視認性を改善（ライト時は濃色＋白縁取り、ダーク時は白＋濃色縁取り）して約 1.5 倍に拡大；Convoy 仲間の実プレイヤー名読み取りにも対応。

### [en] English
- **2.5.4 fix (High-Contrast Larger Peer Teardrops & Real Convoy Names)**: Flipped and enlarged the hollow teardrop peer markers (~1.5× bigger, dark-charcoal with white halo on light maps and white with dark halo on dark maps), and added safe memory reading of teammates' real Convoy display names (falling back to `Convoy #N`).

## 2.5.4 (2026-12-13)
### [zh-TW] 繁體中文
- **2.5.3 fix（Convoy 聯運隊友讀取修正）**：修正 Convoy 隊友在 `unit_ptr` 為空或座標落於子單位指標時被過濾導致地圖未顯示隊友圖示的問題，並新增執行期一次性診斷紀錄（更新後請依提示重新覆蓋遊戲外掛）。

### [zh-CN] 简体中文
- **2.5.3 fix（Convoy 联运队友读取修复）**：修复 Convoy 队友在 `unit_ptr` 为空或坐标位于子单位指针时被过滤导致地图未显示队友图标的问题，并新增运行期一次性诊断日志（更新后请按提示重新覆盖游戏插件）。

### [ja] 日本語
- **2.5.3 fix（Convoy マルチプレイ読み取り修正）**：Convoy の他プレイヤーが `unit_ptr` 空やサブユニット座標のため除外されていた不具合を修正し、1回限りの実行時診断ログを追加（更新後は案内どおりプラグインを再導入してください）。

### [en] English
- **2.5.3 fix (Convoy Peer Reader Fix)**: Fixed Convoy teammates being filtered out when `unit_ptr` is null or coordinates live on the validated spawned unit, and added one-shot runtime diagnostics in `plugin.log` (reinstall the updated plugin when prompted).

## 2.5.3 (2026-12-13)
### [zh-TW] 繁體中文
- **2.5.2 fix（訊息小卡摘要開關修正）**：關閉「訊息：主旨與內文摘要」時一併隱藏主旨與內文，在 `S` 等小尺寸卡片上也能即時生效。
- **螢幕四角卡片貼合與淺色對比修正**：位於螢幕四角的卡片自動貼合螢幕大圓角並留出安全內距，避免未讀徽章或圖示貼邊被切；同步調深淺色模式「車輛狀態」磨損徽章字色以提升辨識度。

### [zh-CN] 简体中文
- **2.5.2 fix（消息小卡摘要开关修复）**：关闭「信息：主题与正文摘要」时同步隐藏主题与正文，在 `S` 等小尺寸卡片上也能即时生效。
- **屏幕四角卡片贴合与浅色对比度修复**：位于屏幕四角的卡片自动贴合屏幕大圆角并预留安全内距，避免未读徽章或图标贴边被裁；同步加深浅色模式「车辆状态」磨损徽章字色以提升清晰度。

### [ja] 日本語
- **2.5.2 fix（メッセージカード要約切替の修正）**：「メッセージ：件名と本文プレビュー」をオフにした際、件名と本文の両方を非表示にし、`S` サイズカードでも確実に反映。
- **画面四隅の角丸フィット＆ライトモード視認性改善**：画面四隅に配置されたカードの外角をディスプレイ角丸へ自然に合わせ、バッジやアイコンの切れを防止；ライトモードの車両摩耗バッジ配色も高コントラスト化。

### [en] English
- **2.5.2 fix (Messages Preview Toggle)**: Turning off "Messages: Subject & Preview" now hides both subject and preview across all card sizes including `1×1` (`S`).
- **Bezel Corner Fit & Light-Mode Badge Contrast**: Cards touching the outer screen corners now concentrically match the bezel radius with extra safe inset, and Vehicle Status wear badges use deeper high-contrast colors in Light Mode.

## 2.5.2 (2026-12-13)
### [zh-TW] 繁體中文
- **首頁小卡直覺編輯**：改為跟 App 圖示一樣在首頁**長按任一張小卡**即可拖曳換位、現場直接點選 `S / M / L / XL` 調整大小、隱藏／加回小卡與切換地圖比例，並將設定頁面精簡。
- **小卡圓角與信箱解析修正**：修正 `1×1` 小卡圓角過大導致天氣地名、月亮圖示與訊息未讀徽章被切到的問題；修正 Gmail IMAP 區段順序與巢狀 MIME／Base64 解碼亂碼，並修復遊戲信箱範本載入與內建多語範本（不再顯示 `ovs upd routes` 等原始代號或空白內文）。
- **地圖過橋道路與智慧放大修正**：修正模組地圖（如日本地圖）過橋時因縮放切換或 3D 橋體深度遮擋導致橋面道路／路線消失的問題；智慧放大改為相對放大比例尺並支援一般導航轉彎，拉近更明顯流暢。

### [zh-CN] 简体中文
- **首页小卡直觉编辑**：支持像 App 图标一样在首页**长按任意小卡**直接拖动换位、现场点击 `S / M / L / XL` 调整尺寸、隐藏／恢复小卡与切换地图比例，并精简设置页面。
- **小卡圆角与邮箱解析修复**：修复 `1×1` 小卡圆角过大导致天气地名、月亮图标与消息未读徽章被裁切的问题；修复 Gmail IMAP 区段顺序与嵌套 MIME／Base64 解码乱码，并修复游戏信箱模板加载与内置多语模板（不再显示 `ovs upd routes` 等原始代号或空白正文）。
- **地图过桥道路与智慧放大修复**：修复模组地图（如日本地图）过桥时因缩放切换或 3D 桥体深度遮挡导致桥面道路／路线消失的问题；智慧放大改为相对放大比例尺并支持普通导航转弯，拉近更明显流畅。

### [ja] 日本語
- **ホームウィジェット直感編集**：アプリアイコンと同様にホーム上で**ウィジェットを長押し**してドラッグ移動・その場で `S / M / L / XL` サイズ切替・非表示／再表示・マップ比率変更に対応し、設定画面を簡素化。
- **小カード角丸とメール解析修正**：`1×1` カードで地名・アイコン・未読バッジが角丸に切れる不具合、Gmail IMAP のレスポンス順／入れ子 MIME による文字化け、およびゲーム内メールのテンプレート未読込（生キー表示・本文空白）を修正。
- **橋の道路消失＆スマートズーム改善**：日本マップ等の MOD マップで橋を渡る際に道路やルートが消える WebGL 描画不具合を修正し、一般右左折にも対応した分かりやすい相対ズーム拡大へ調整。

### [en] English
- **Direct Dashboard Widget Editing**: Long-press any widget right on the Dashboard (just like Home app icons) to drag/reorder, resize `S / M / L / XL` live on the card, hide/restore widgets, and adjust map size without digging through Settings.
- **Small Card Corners & Mail Parsing Fix**: Fixed oversized corner radius clipping on `1×1` cards, fixed Gmail IMAP reversed header/body order and nested MIME/Base64 decoding, and fixed in-game mail template loading with localized fallbacks so raw keys like `ovs upd routes` and blank bodies no longer appear.
- **Bridge Road Visibility & Smart Zoom**: Fixed disappearing bridge roads/routes on mod maps (e.g. Project Japan) caused by low-zoom flat-surface hiding and 3D bridge-mesh depth occlusion; upgraded smart zoom with relative scale boost and standard turn support.

## 2.5.1 (2026-12-13)
### [zh-TW] 繁體中文
- **2.5.0 fix（伴生視窗信箱說明按鈕修正）**：修正「帳號 → 真實信箱」設定教學中「開啟 Google 應用程式密碼頁面」按鈕文字過長導致撐破高度與右側裁切的問題，並將網址獨立顯示於按鈕下方。

### [zh-CN] 简体中文
- **2.5.0 fix（伴生窗口邮箱说明按钮修复）**：修复「账号 → 真实邮箱」配置指南中「打开 Google 应用专用密码页面」按钮文字过长导致撑破高度与右侧裁切的问题，并将网址独立显示于按钮下方。

### [ja] 日本語
- **2.5.0 fix（コンパニオン画面メール手順ボタンの修正）**：「アカウント → リアルメール」ガイド内の「Google アプリパスワードを開く」ボタンが長文で縦横にはみ出していた問題を修正し、URL をボタン下部に分離表示。

### [en] English
- **2.5.0 fix (Companion Mail Guide Button Layout)**: Fixed the "Open Google App Passwords" button in the Accounts → Real Inbox setup guide overflowing vertically and clipping horizontally; the URL is now displayed cleanly beneath the button.

## 2.5.0 (2026-12-13)
### [zh-TW] 繁體中文
- **Twitch 全螢幕播放修正**：修正 Twitch 網頁容器改版導致的畫面縮小與右下方裁切問題，恢復滿版顯示與正常自動畫質。
- **Beta 更新通道開關**：於伴生視窗「設定」與「關於」新增「接收 Beta 測試版更新」開關（預設關閉，僅推送正式版；開啟後才會收到 Beta 測試版通知）。
- **2.5.0 正式版整合**：正式推出 Convoy 原生聯運顯示、真實車道線與智慧放大、30 / 60 FPS 幀率切換、6×4 自由桌面網格、去背導航疊層與訊息 App（遊戲信箱＋唯讀 IMAP）。

### [zh-CN] 简体中文
- **Twitch 全屏播放修复**：修复 Twitch 网页容器改版导致的画面缩小与右下方裁切问题，恢复满屏显示与正常自动画质。
- **Beta 更新通道开关**：在伴生窗口「设置」与「关于」新增「接收 Beta 测试版更新」开关（默认关闭，仅推送正式版；开启后才会收到 Beta 测试版通知）。
- **2.5.0 正式版整合**：正式推出 Convoy 原生联运显示、真实车道线与智慧放大、30 / 60 FPS 帧率切换、6×4 自由桌面网格、去背导航叠层与信息 App（游戏信箱＋只读 IMAP）。

### [ja] 日本語
- **Twitch 全画面再生の修正**：Twitch のページ仕様変更による映像縮小・右下切れを修正し、全画面表示と適切な自動画質を復元。
- **Beta アップデート受信切替**：コンパニオン画面の「セットアップ」「情報」に「Beta 版アップデートを受け取る」スイッチを追加（既定オフ：正式版のみ通知、オン時のみ Beta 先行版を通知）。
- **2.5.0 正式リリース**：Convoy マルチプレイ表示、リアル車線ライン・スマート自動ズーム、30 / 60 FPS 上限切替、6×4 自由グリッド、透過ナビ案内、メッセージ App（ゲーム内メール＋読み取り専用 IMAP）を正式版として統合。

### [en] English
- **Twitch Fullscreen Playback Fix**: Fixed shrunk and cropped Twitch streams caused by Twitch's `.persistent-player` transform/overflow change, restoring true edge-to-edge playback and proper Auto quality.
- **Beta Update Channel Toggle**: Added a "Receive Beta updates" switch in the companion window's Settings and About pages (off by default for stable-only updates; enable to opt in to Beta preview notifications).
- **2.5.0 Stable Release**: Graduates Convoy peer display, true lane lines & smart zoom, 30 / 60 FPS cap, 6×4 free dashboard grid, transparent turn-by-turn overlay, and Messages app (game mail + read-only IMAP) to stable.

## 2.5.0-beta.2 (2026-12-13)
### [zh-TW] 繁體中文
- **Beta 搶先版（6×4 自由桌面網格）**：首頁改為全畫面 6×4 響應式網格，地圖與小卡皆可自由調整尺寸（地圖 `4×4`/`3×4`/`6×3`/`6×4` 與靠左／靠右／上／下；小卡 `S`/`M`/`L`/`XL`、排序與細項開關），並支援一鍵還原預設版面。
- **導航轉彎提示去背疊層**：轉彎提示移至地圖右上角去背浮動顯示，深淺色地圖皆清晰易讀且不再額外佔用桌面格位。
- **訊息 App（遊戲信箱＋真實信箱 IMAP 唯讀）**：支援閱讀 ETS2 / ATS 遊戲內信件與可選的真實信箱（伴生視窗「帳號」內建 Gmail／Outlook 一鍵填入與 16 碼應用程式密碼步驟教學，採 Windows DPAPI 本機加密與純唯讀 `EXAMINE INBOX`，不改動原信箱已讀狀態）；新增首頁「訊息」小卡與新信件頂部通知橫幅。

### [zh-CN] 简体中文
- **Beta 抢先版（6×4 自由桌面网格）**：首页升级为全画面 6×4 响应式网格，地图与小卡均可自由调节尺寸（地图 `4×4`/`3×4`/`6×3`/`6×4` 与左／右／上／下；小卡 `S`/`M`/`L`/`XL`、排序与细项开关），并支持一键还原默认版面。
- **导航转向提示去背叠层**：转向提示浮动显示于地图右上角，深浅色地图皆清晰可读，不再额外占用桌面格位。
- **信息 App（游戏信箱＋真实邮箱 IMAP 只读）**：支持阅读 ETS2 / ATS 游戏内邮件与可选真实邮箱（伴生窗口「账号」内置 Gmail／Outlook 一键填入与 16 位应用专用密码步骤说明，采用 Windows DPAPI 本地加密与纯只读 `EXAMINE INBOX`，不改动原邮箱已读状态）；新增首页「信息」小卡与新邮件顶部通知横幅。

### [ja] 日本語
- **Beta 先行版（6×4 自由デスクトップグリッド）**：ホーム画面を 6×4 グリッドに刷新し、マップ（`4×4`/`3×4`/`6×3`/`6×4`・配置選択）とカード（`S`/`M`/`L`/`XL`・並び替え・表示項目設定）を自由にカスタマイズ可能（ワンクリック初期レイアウト復元対応）。
- **ナビ案内をマップ右上へ透過オーバーレイ表示**：背景枠を外し、ライト／ダークマップ両対応で見やすく配置。
- **メッセージ App（ゲーム内メール＋リアルメール IMAP 読み取り専用）**：ETS2 / ATS のゲーム内メールに加え、任意のリアルメール受信トレイを同期可能（コンパニオン画面「アカウント」に Gmail／Outlook かんたん入力と 16 桁アプリパスワード手順ガイド内蔵・Windows DPAPI 暗号化・既読状態を変えない読み取り専用 `EXAMINE INBOX`）。ホーム用メッセージカードと新着通知バナーも追加。

### [en] English
- **Beta Preview (6×4 Free Dashboard Grid)**: Full-screen 6×4 responsive grid where both the Map (`4×4`/`3×4`/`6×3`/`6×4`, left/right/top/bottom) and widget cards (`S`/`M`/`L`/`XL`, ordering, and per-card detail toggles) can be customized freely, with one-click Reset Default Layout.
- **Transparent Top-Right Turn-by-Turn Overlay**: Navigation guidance floats cleanly in the map widget's own top-right corner with light/dark adaptive contrast and no extra grid slot taken.
- **Messages App (Game Mail + Read-Only IMAP Inbox)**: Read ETS2 / ATS in-game emails alongside an optional real inbox configured in the companion window's Accounts page (Gmail / Outlook quick-fill, built-in 16-digit App Password guide, local Windows DPAPI encryption, strictly read-only `EXAMINE INBOX` that never alters read flags), plus a Messages dashboard widget and top notification banner.

## 2.5.0-beta.1 (2026-12-13)
### [zh-TW] 繁體中文
- **Beta 搶先版（Convoy 聯運顯示）**：ETS2 / ATS 原生 Convoy 聯運免隊友安裝即可在地圖即時顯示隊友位置，並於伴生視窗自動進行版本特徵碼相容健檢與安全降級保護。
- **鏤空水滴聯運圖示**：成員圖示改為隨行進方向旋轉的鏤空水滴造型，支援淺色／深色自動對比並相容原版與 ProMods 等第三方地圖。
- **真實車道線與智慧自動放大**：高倍率下清晰呈現同向虛線與對向實線（請於伴生視窗「地圖 → 重新製作地圖」以啟用真實車道線與交流道熱區）；支援同向成員逼近與複雜交流道智慧自動放大。
- **效能 30 / 60 FPS 上限切換**：設定頁新增 30 / 60 FPS 幀率上限切換（預設 60 FPS），畫面擷取與地圖渲染即時連動生效。

### [zh-CN] 简体中文
- **Beta 抢先版（Convoy 联运显示）**：ETS2 / ATS 原生 Convoy 联运无需队友安装即可在地图实时显示队友位置，并在伴生窗口自动执行版本特征码兼容体检与安全降级保护。
- **镂空水滴联运图标**：成员图标升级为指向行进方向的镂空水滴造型，支持浅色／深色自适应对比并兼容原版及 ProMods 等第三方地图。
- **真实车道线与智慧自动放大**：高缩放下呈现同向虚线与对向实线（请在伴生窗口「地图 → 重新制作地图」以启用真实车道线与立交热区）；支持同向成员逼近与复杂立交智慧自动放大。
- **性能 30 / 60 FPS 上限切换**：设置页新增 30 / 60 FPS 帧率上限切换（默认 60 FPS），画面采集与地图渲染实时同步生效。

### [ja] 日本語
- **Beta 先行版（Convoy マルチプレイ表示）**：ETS2 / ATS 標準 Convoy で仲間の導入不要のまま現在位置をマップ表示し、コンパニオン画面で実行ファイルの互換性チェックと安全フォールバックを行います。
- **中抜きティアドロップアイコン**：進行方向を指すシンプルな中抜きドロップ型マーカーを採用し、ライト／ダーク表示と各種マップ MOD に自動対応。
- **リアル車線ライン＆スマート自動ズーム**：高倍率で同一方向破線・対向実線を表示（有効化にはマップの再作成が必要です）。並走接近や大型ジャンクション付近での自動ズームに対応。
- **30 / 60 FPS フレーム上限設定**：設定から 30 / 60 FPS の即時切り替えに対応（既定 60 FPS）。

### [en] English
- **Beta Preview (Convoy Peer Display)**: Shows ETS2 / ATS Convoy teammates on the map without requiring them to install anything, with automatic executable signature healthcheck and safe degradation in the companion window.
- **Hollow Teardrop Peer Markers**: Single hollow teardrop icons rotated to each driver's heading, with light/dark adaptive contrast across base and mod maps (e.g., ProMods).
- **True Lane Markings & Smart Auto-Zoom**: Renders dashed same-direction and solid opposing lane dividers up close (rebuild maps in the companion window to enable lane lines and interchange hotspots), plus smooth close-up zoom for approaching same-direction peers and complex interchanges.
- **30 / 60 FPS Cap Setting**: Live-switchable 30 / 60 FPS capture and map render cap in Settings (60 FPS default).

## 2.4.10 (2026-12-12)
### [zh-TW] 繁體中文
- **Twitch 全球語系支援**：支援 30 種直播語言，自動依介面語系優先顯示在地頻道。

### [zh-CN] 简体中文
- **Twitch 全球语言支持**：支持 30 种直播语言，自动按界面语言优先显示本地频道。

### [ja] 日本語
- **Twitch 30 言語対応**：UI 言語に合わせて該当地域のライブ配信を自動表示。

### [en] English
- **Twitch 30-Language Support**: automatically matches live streams to your UI language.

## 2.4.9 (2026-12-12)
### [zh-TW] 繁體中文
- **手動檢查更新**：於「設定」與「關於」頁新增「檢查更新」按鈕。

### [zh-CN] 简体中文
- **手动检查更新**：在「设置」与「关于」页新增「检查更新」按钮。

### [ja] 日本語
- **手動アップデート確認**：「セットアップ」「情報」画面に「アップデートを確認」を追加。

### [en] English
- **Manual Check for Updates**: added a "Check for Updates" button in Settings and About.

## 2.4.8 (2026-12-12)
### [zh-TW] 繁體中文
- **介面文字更新**：將「支持我」更名為「支持 WestPlay 創作者」。

### [zh-CN] 简体中文
- **界面文字更新**：将「支持我」更名为「支持 WestPlay 创作者」。

### [ja] 日本語
- **表記変更**：「応援する」を「WestPlay 開発者を支援」に変更。

### [en] English
- **UI Label Update**: renamed "Support me" to "Support WestPlay Creator".

## 2.4.7 (2026-12-12)
### [zh-TW] 繁體中文
- **動態桌布**：支援 MP4／WebM／GIF／WebP 動態桌布（附 16:9 建議比例提示）。
- **主畫面自訂**：長按編輯模式可隱藏不需要的 App 並隨時還原。

### [zh-CN] 简体中文
- **动态壁纸**：支持 MP4／WebM／GIF／WebP 动态壁纸（附 16:9 推荐比例提示）。
- **主屏自定义**：长按编辑模式可隐藏不需要的应用并随时恢复。

### [ja] 日本語
- **ライブ壁紙**：MP4／WebM／GIF／WebP ライブ壁紙に対応（16:9 推奨表示付き）。
- **ホーム画面編集**：長押し編集で不要なアプリの非表示・復元に対応。

### [en] English
- **Live Wallpapers**: added MP4 / WebM / GIF / WebP animated wallpaper support (with 16:9 guide).
- **Hide & Restore Home Apps**: hide unused apps from Home in edit mode and restore anytime.

## 2.4.6 (2026-12-12)
### [zh-TW] 繁體中文
- **通用 3D 空間音效**：模組卡車（如 Fuso、Hino）與美卡全面支援車內 3D 空間音場。
- **效能與記憶體節省**：畫面鎖定最高 60 FPS；背景閒置影音自動釋放記憶體。

### [zh-CN] 简体中文
- **通用 3D 空间音效**：模组卡车（如 Fuso、Hino）与美卡全面支持车内 3D 空间声场。
- **性能与内存优化**：画面最高锁定 60 FPS；后台闲置影音自动释放内存。

### [ja] 日本語
- **汎用 3D 空間オーディオ**：MOD トラック（Fuso 等）・ATS 全車種で車内 3D 音響に対応。
- **軽量化**：最大 60 FPS 制限とアイドル中バックグラウンド再生のメモリ自動解放。

### [en] English
- **Generic 3D Cab Audio**: spatial cab audio for mod trucks (Fuso, Hino, etc.) and ATS trucks.
- **Performance**: 60 FPS cap and automatic memory release for idle background media.

## 2.4.5 (2026-12-12)
### [zh-TW] 繁體中文
- **幣別自動偵測**：工作資訊自動識別遊戲與模組幣別、符號與匯率。

### [zh-CN] 简体中文
- **币种自动识别**：工作信息自动识别游戏与模组币种、符号与汇率。

### [ja] 日本語
- **通貨自動検出**：ゲームや MOD（Project Japan 等）の通貨記号とレートを自動取得。

### [en] English
- **Auto Currency Detection**: automatically reads active game and mod currencies and exchange rates.

## 2.4.3 (2026-12-12)
### [zh-TW] 繁體中文
- **無邊框毛玻璃視窗**：移除原生標題列，改為一體化極簡縮小／關閉控制列。
- **介面與數據修復**：修正 Twitch 聊天室對齊與 WoT 外部合約交貨時間顯示。

### [zh-CN] 简体中文
- **无边框毛玻璃窗口**：移除原生标题栏，改为一体化极简最小化／关闭栏。
- **界面与数据修复**：修复 Twitch 聊天室对齐与 WoT 外部合约交货时间显示。

### [ja] 日本語
- **フレームレス UI**：標準タイトルバーを撤去し一体型すりガラスウィンドウへ刷新。
- **表示修正**：Twitch チャット位置ズレと WoT 外部契約の残り時間表示を修正。

### [en] English
- **Frameless Glass Window**: unified borderless companion window with minimal Minimize / Close buttons.
- **UI & Telemetry Fixes**: fixed Twitch chat alignment and WoT External Contract delivery timers.

## 2.4.2 (2026-12-12)
### [zh-TW] 繁體中文
- **Twitch 與 Spotify 修復**：修復 Twitch 暫停、追蹤清單與空間音效；支援 Spotify Podcast／有聲書播放。
- **介面調整**：修正首頁小卡排版並新增工作幣別切換。

### [zh-CN] 简体中文
- **Twitch 与 Spotify 修复**：修复 Twitch 暂停、关注列表与空间音效；支持 Spotify 播客／有声书播放。
- **界面调整**：修正首页卡片排版并新增工作币种切换。

### [ja] 日本語
- **Twitch・Spotify 修正**：Twitch の一時停止・フォロー・空間音響と Spotify ポッドキャスト再生を修正。
- **UI 調整**：ホームカードの余白修正と通貨切替を追加。

### [en] English
- **Twitch & Spotify Fixes**: fixed Twitch pause/following/spatial audio and restored Spotify Podcasts & Audiobooks.
- **UI Polish**: fixed dashboard widget spacing and added Job currency selection.

## 2.4.1 (2026-11-17)
- Liquid Glass, as on iOS 26: the sidebar, the Dashboard's widgets, Apple Music's bar, buttons, mini player and
  menus, the map's buttons and search, the keyboard and the volume pill are glass again, made the way Apple's is.
  Clearer, so what's behind them shows through, softened; at their edge the glass bends what's behind it like a lens,
  and the edge's shine is the light of what's behind it (bright over a bright wallpaper, all but gone over a dark
  one), never a white line. Glass appears and goes by its frost and bend coming in, rather than fading; pressed, it
  lights up under the cursor and gives a little. The sidebar and the widgets stay readable over any wallpaper, in
  either look. In Apple Music, a page blurs softly as it scrolls under the bar and the mini player.
- Reduce Transparency (Settings › Appearance), as on the iPhone: the sidebar and every glass panel turn flat and
  solid, nothing behind them showing through or blurred.
- The music apps fit every screen: Now Playing's cover takes at most about a third of the screen in Apple Music,
  Spotify, YouTube Music and Player, so the song and its controls have room (on the MAN Lion's Coach's screen the
  artist was cut and repeat went off the screen). YouTube Music's Up next, Lyrics and Related open beside the
  controls instead of over them. On the Scania 7", Apple Music's, Spotify's and YouTube Music's bars, headers and
  tiles no longer run over each other.
- In a bus, the WestPlay tablet now shows WestPlay instead of the bus's own screen: fit the tablet in a coach of the
  Coaches DLC or in a bus mod with a WestPlay screen and, once the tablet comes into view, WestPlay moves onto it and
  the bus's screen shows the game's navigation and parking camera again, until you change vehicles. Without a tablet,
  WestPlay stays on the bus's screen. The bus mods with their own WestPlay screen now get the tablet too.
- Oyuncuyusbis' coaches now show WestPlay on their GPS part, as the Setra S 516 HD/2 already did: the Travego 16 SHD's
  tablet, the Setra S 531 DT's GPS and, in the MAN Lion's Coach, the game's portable navigator, each laid out in its
  own screen's shape. Their own dashboard screens show the game's navigation again, and WestPlay no longer copies
  anything of these bus mods.
- The WestPlay tablet now shows WestPlay in the Mercedes-Benz Travego 16 SHD, on TruckersMP too.
- A small game update (a hotfix, as 1.62.3.2 to 1.62.3.3) no longer prepares every map again: only a new release of
  the game (as 1.63) does. Maps already prepared for 1.62 stay as they are.
- A map with PL Rebuilding no longer stops at 98–99% for ever ("stuck at 99%"): it stretches a few of ProMods'
  village houses 130,000 times as long, and looking for bridges over a house 1,744 km long never ended. Only where
  there are bridges is looked at now; every other map comes out the same as before.
- Fixed the maps not being prepared after installing or updating WestPlay: WestPlay could start before the one the
  installer closed was fully gone, and stopped. It now waits for it.
- Fixed the Coaches DLC's coaches showing the game's navigation instead of WestPlay when the DLC was installed after
  WestPlay: WestPlay now sets its mod up again by itself, with the game closed, when a DLC with a WestPlay screen is
  installed or a game update changes one of the screens.
- Fixed WestPlay listing profiles the game doesn't have, with more than one Steam account on the PC: it read every
  account's Steam Cloud profiles, and now reads only the account signed in, as the game does. A map prepared for
  another account's profile is no longer kept.
- Fixed the game crashing on TruckersMP when a car or truck mod installed for single player has a dashboard at the
  same place as one of TruckersMP's own vehicles (a Škoda Superb mod and TruckersMP's Škoda Superb): WestPlay no
  longer copies any mod's dashboard into its mod, only the game's own.
- Fixed YouTube Music turning repeat back off: one press of repeat could go round all three modes to off.
- Fixed an app (Music on the MAN Lion's Coach's screen) pushing the whole screen up as it opened, a blank band below.

## 2.4.0 (2026-11-13)
- The Coaches DLC: WestPlay on the screens of the Scania Touring and the MAN Lion's Coach, shaped to each and drawn
  sharp. The game's parking camera shows over WestPlay, as on the game's own screen, and WestPlay under it takes no
  clicks while it shows. The Volvo 9700 keeps the game's navigation (its real one has no CarPlay); the WestPlay tablet
  in its dashboard shows WestPlay.
- The coaches play through their own speakers, from the moment you get in: the MAN Lion's Coach and the Scania
  Touring (both lengths each) and the Volvo 9700. The driver's pair, or every speaker over the passengers' seats,
  heard from the driver's seat: a choice in the companion (Truck Screen › Coach speakers), greyed out in a truck. In a
  coach it says how many speakers that coach's passengers' set plays at once, which a weak processor can feel.
- The screen's brightness on keys: Alt+4 darker, Alt+5 brighter (with WestPlay's key), shown at the top of the screen
  as the volume is. Both can be changed in the companion's Controls; a key you had already put another keybind on
  stays yours.
- Holding Volume up or Volume down changes the song after one second (it took two).
- The sidebar laid out as CarPlay's: its apps in the very middle of it on every screen, the clock at the top, the truck
  and Home/Dashboard buttons together at the bottom (a gap of most of a button stood between the two). Its buttons are
  larger, about half an app icon as on CarPlay (the tablet's stay as they were). The Scania 7" shows three apps (it
  had two).
- The map's speed limit sign keeps its figures inside its red ring at every Text Size, three-digit limits too (they
  grew with the Text Size and ran through the ring).
- Swiping the Home screen's pages no longer sticks when the mouse is let go at the screen's edge.
- Maps (and the Dashboard's map) move smoothly at 60 frames a second on every display: on displays faster than 60 Hz
  the game was handed as few as 45 new map frames a second (36 at 144 Hz), the map holding still up to 40 ms at a
  time, "moving like steps" whatever the graphics card. The map is now drawn evenly, so each of the 60 frames a second
  the game takes is a new one.
- Through every toll plaza and border crossing the route runs through the booth or gate the game's route drives
  through, wherever it stands: on many it ran straight through between the booths (south of Innsbruck), and where
  a booth or gate stood off the plaza's middle, beside it. On ETS2's map the line now passes through the booth on
  all 449 ways through toll plazas (252 before) and the gate on all 181 through border crossings (95 before).
- The game no longer crashes a while after it starts when the Steam overlay's code is in it (even switched off in Steam)
  and something makes another swap chain, as Trucky's app does as it connects: where the overlay had hooked the
  game's picture before WestPlay, the two called each other round until the game's stack ran out. WestPlay now leaves
  the overlay nothing to hook again.
- WestPlay starts its cab's browser again if it doesn't start the first time (up to three tries), instead of stopping
  with "WestPlay engine stopped: … the timeout period expired". When it does stop, app.log now says why.
- Every map is prepared again once with this update.
- A map with a map mod made of older models (Oyuncuyusbis map) no longer fails to prepare: an older model's parts
  were read as the game's current ones, and the build asked for 13 GB at once. Models in the game's three older
  formats are now read as they are, so their buildings, stations and roads are on the map too (on the Oyuncuyusbis
  map, 702 of its 4,523 models).
- Map mods whose definitions are written scrambled, encrypted or binary (as the game reads them) are read: their
  roads' looks, junctions and water were left out without a word. Whatever still can't be read is named in app.log.
- A map mod with damaged map files is left out and named, instead of the whole map failing to prepare or the
  preparation sitting still (a zip cut short, damaged sectors, junctions or models, a road of impossible length,
  ground placed nowhere; where a mod's sector doesn't fit the game's own, that mod is left out). A damaged or
  protected archive can no longer make a preparation ask for gigabytes at once ("memory allocation of … bytes
  failed").
- A map whose parts lie far apart (map mods across the world's oceans, or a DLC far from the rest: one player's
  spans 1,561 x 1,389 km) no longer needs tens of gigabytes of memory, or hundreds of thousands of files of open
  sea on disk, and its sea comes out right. Small lakes and islands far from the map's middle are drawn the right
  way (a lake could come out as land, an island as a hole).
- Prepare Maps Faster no longer runs out of memory on PCs where other programs use a good part of it (a laptop of
  16 GB failed with "memory allocation ... failed"): it now counts everything the PC uses. Preparing a map also
  takes less memory and less time on its own.
- Starting the game while a map is being prepared stops the preparation, and the companion says so: it went on
  under the game, taking the PC's memory and processor from it. It starts again from the beginning once the game
  is closed.
- The map bar moves the whole way through, at the pace the work really goes ("stuck at 92%" for minutes), and gives
  each map an equal share however many profiles play it.
- A map that fails ends with what went wrong, and the next profile's map is prepared: it could sit still at a
  percentage for ever. A failed map says the fault itself, not "a scoped thread panicked", and one that couldn't
  get the memory it needed says how much it asked for.
- A preparation that's stopped or fails no longer leaves gigabytes of unfinished files behind.
- Maps prepared by an older WestPlay are prepared again when the map builder changes: a map prepared by 2.2.0 that
  left no mod out was taken as up to date, so ATS's start at San Francisco (2.2.1) never reached it.

## 2.3.0 (2026-11-11)
- Safari: the web in the cab, in iPad Safari's look (iPadOS 26). Tabs in a tab bar of their own, or Compact, in the
  toolbar (Settings › Safari › Tabs); the bars take the colour of the page's top as it changes; the tab overview,
  History, the Start Page with your most visited sites, and the page menu's text size. What you type is a website or
  a search with the search engine you pick (Google, Yahoo, Bing, DuckDuckGo or Ecosia). Every website opens as its
  mobile site, laid out at Safari's width, and follows WestPlay's light and dark appearance. Sites keep you signed in
  (Google as YouTube and YouTube Music are), your open tabs and history are there next time, and Clear History clears
  the last hour, today, today and yesterday or all of it. Drag a page to scroll it as a finger does; a website's
  drop-down list opens in Safari's own menu; the cab's keyboard and your own type into a site's fields. A page's
  sound plays through the truck's speakers and pauses with the game, as the music apps do. Cloudflare's and other
  sites' "are you human" checks pass. No downloads, and nothing a page asks for (camera, location, notifications).
- Brightness, in Settings › Appearance: a slider between a small and a large sun, as iOS's. It turns down the light
  the screen gives off, the whole screen together (a video playing and the cursor too), not a dark layer over it.
- Through a toll plaza the route runs where the game sends a truck: through the trucks' booth, often off to the
  right, not straight through the cars' booths. Each plaza says which booths trucks may use, per direction, so some
  routes still go straight through. A weigh station's scale is passed by where there's another way (the plazas at
  Edirne and Istanbul): it calls a truck in only now and then, and you then drive off the route into it.
- Home has two rows of apps at most, as CarPlay's, the rest on the next page (the Scania Smart Dash had three). Its
  pages always move on to the page a drag settles on, from wherever it's let go: let go part of the way, they jumped.
- The sidebar's Dashboard button is CarPlay's: one rounded square, as large as the Home button's app grid. The
  sidebar's fourth app (on screens with room for it) is Calendar, Weather, Settings or Safari, whichever you used
  last.
- The tablet: no truck button (it's no truck's screen, so there was no way back), its sidebar's app icons a quarter
  larger and its Home button twice the size (they were smaller than a finger), and its screen less bright by day
  (it was far too bright).
- The cursor goes dark over anything light and light over anything dark, from what's on the screen under it: a web
  page, a video, a picture, the truck's own screen (it went by what the app said, and was often wrong).
- The keyboard's corners follow the screen's, and it rises over what's on the screen and slides away smoothly:
  nothing moves or changes size for it (a field low on the page scrolls up into sight). Typing on your own keyboard
  no longer pops each letter up over its key.
- A video playing on the Dashboard goes with its card as the map grows over the widgets (its picture stayed over
  the map), and shows again once the card is back.
- A map that fails to prepare says why: the companion showed only Rust's "note: run with `RUST_BACKTRACE=1`…" line,
  never the reason above it.
- WestPlay works with OptiScaler, Snowy Moon's TAA/DLSS and lighting mods, RivaTuner, the Steam overlay and other
  tools that wrap or hook the game's picture: the game crashed on its first frame with OptiScaler, and with Snowy
  Moon's mods or RivaTuner the truck's screen stayed black. WestPlay finds what to hook with a small program of its
  own outside the game (westplay-probe.exe, beside the plugin), hooks in front of those tools without changing any of
  their code, and hooks again should another tool write over its hook (RivaTuner's overlay still shows).
- An American Truck Simulator folder with ETS2's program copied into it is taken for ATS: setup didn't show it, and
  chosen by hand it was set up as ETS2.
- When WestPlay's engine starts again (the cab moved to another graphics card), what the one before ran stops with
  it: the same map was prepared twice at once, and the game's weather and route read twice.
- When the game crashes, plugin.log says which error ended it and the calls that led to it, and whose code each of
  WestPlay's hooks went into: a crash with an upscaler or another tool in the game can now be found from the log.

## 2.2.2 (2026-11-06)
- Prepare Maps Faster, for strong PCs: a switch on the companion's Map page, and a step of its own before WestPlay
  is installed, off unless you turn it on (and tick that you've read what it does). It prepares the maps with every
  thread of the processor and up to four fifths of the memory, in a map builder of its own with a faster way of
  taking memory: ETS2's map in about two minutes on a 16-core PC, where it took over five.
- Each map is prepared in a process of its own: a map that fails to prepare no longer takes WestPlay down with it.
- No map stops preparing for the memory it takes any more: a very large map mod (or several) stopped at three
  fifths of the PC's memory (19.2 GB with 32 GB) and was left out.
- Prepare Maps Again asks which maps to prepare: all of them, or the ones you pick.
- Preparing a map is faster on every PC, and takes less memory at the most: the buildings are placed on every
  thread, and a junction shaped the same as one already worked out isn't worked out again.
- Tablet: the music is no longer muffled when you look away from the tablet in the newer American trucks'
  interiors (the Volvo VNL 2025's, the Kenworth T680 2022's, the Freightliner Cascadia 2024's), nor when a mod
  changing a truck's dashboard is installed but active in none of your profiles.
- The Dashboard's map grows and shrinks smoothly: it moved at a stutter, the map drawn again at a new size each
  step of the way.
- When WestPlay or the game's plugin crashes, its log says what happened and where, and app.log keeps the run
  before as app.old.log and starts with WestPlay's version; setting WestPlay up writes each of its steps there:
  a crash on a player's PC can now be found from their logs.

## 2.2.1 (2026-11-05)
- Preparing a map takes less than half the memory it did, the same map coming out (ETS2's about 5.5 GB at the most
  where it was 12, ATS's under 3 where it was over 7): the roads' and junctions' shapes were kept three times over
  while it was drawn, the parts in the air copied once more for each piece of the map, and the densest pieces (the
  cities) all drawn at once. It takes a little longer.
- With no truck to follow (the companion's screen, the cab before you drive), ATS's map starts at San Francisco: it
  started in the middle of the states you own, which can be empty desert, and the companion's screen showed nothing.
  Every map is prepared again once after the update.
- Adding an icon set or wallpapers in the companion reads only the files it takes, and none past its size limit: a
  folder or a .zip with other big files in it (a video, a zip that unpacks to gigabytes) made WestPlay read them all
  into memory first (reported by kocaemre).

## 2.2.0 (2026-11-04)
- WestPlay comes to American Truck Simulator, next to Euro Truck Simulator 2: one WestPlay for both. The companion
  finds both games and sets WestPlay up in each in one go; its setup, map and update steps show each game. In ATS,
  WestPlay is on the tablet in every truck; the trucks whose real counterparts have CarPlay get WestPlay on their own
  screens later. ATS's map has only the states you own, its landmarks (the Strip's casinos, the Golden Gate, St
  Louis's arch, the downtowns), and zoomed out it goes on into the game's own picture of North America. Go, Add
  Stop and alternative routes work on ATS 1.62, and WestPlay finds the game's GPS in the game's own code, so an
  update that moves it doesn't break them.
- New on Home: Player, for the songs you put in the game's own music folder (Documents › Euro Truck Simulator 2 ›
  music, or American Truck Simulator's): all of them in one list, Play and Shuffle, Now Playing with shuffle,
  repeat and a volume bar, played through the truck's speakers as the other music apps are. A song without tags
  shows its file's name, and songs added to the folder show up as you add them. Player takes the sidebar's music
  place when you use it, shows on the Dashboard's Now Playing, and pauses with the game and when another app plays.
- WestPlay speaks your language on the truck's screen: the cab is in all 43 of the game's languages, not only
  English and Turkish, each saying things the way its players do, with the game's own words for the truck and its
  places. YouTube and YouTube Music answer in it too, and Apple Music names its Library's sorts in it. You can
  choose WestPlay's language in the companion (Setup › Language), over the game's own; place names on the map stay
  in the game's language. The companion's translations are written anew in every language.
- The on-screen keyboard has each language's own letters, laid out as on the iPhone: German's QWERTZ, French's
  AZERTY, the Nordic, Baltic and Central European letters, Greek, Cyrillic and Georgian. Korean's letters join into
  syllables as you type, and Japanese is typed in romaji that turns into kana. The globe key switches to English and
  back. Chinese and Vietnamese type Latin letters for now.
- Speeds and distances follow your profile's units (Options › Regional settings): with miles, the speed, the speed
  limit, the trip, turn-by-turn and search show mph, miles and feet.
- CarPlay's screen has its black rounded corners, as in a real car, round the sidebar at the same gap all the way, on
  every truck's screen. The Dashboard's widgets and map, the apps' windows and the keyboard round their corners as
  the sidebar does, the margin round CarPlay is smaller and the same on every screen, and the apps keep their buttons
  clear of the corners. The cursor goes under the corners, never over them.
- WestPlay fits each truck's screen as it really is, laid out to its shape instead of stretched onto it: it was drawn
  8% too narrow on the Scania Smart Dash, and a little out of shape on the Smart Dash Advanced, Volvo FH, Iveco S-Way
  and the tablet. Nothing is cut off at the screen's edges any more on the DAF, Iveco, Renault T and Volvo FH, and
  the bottom of the screen is no longer smeared. The coaches' screens are shown in their exact shape too.
- The sidebar works as CarPlay's: one app of each kind, the one you used last: Maps, then your music app, then
  Phone or Messages, and the Calendar where the screen has room.
- New on Home: Calendar, in Apple's look, its icon showing the day; and Phone and Messages, which aren't ready yet
  and say so.
- Driving at 30 km/h or more without touching the screen for 30 seconds, the Dashboard's map grows to fill it, the
  widgets sliding away; touch the screen or slow down and they come back. It can be turned off in Settings ›
  Dashboard.
- Hold Volume up for two seconds to skip to the next song, Volume down to go back. A short press still changes the
  volume.
- WestPlay's keys (Alt+1, Alt+2, Alt+3 or your own) are kept from the game from the moment you press them until you
  let go, also where the game reads the keyboard through DirectInput: there, Alt+1 and Alt+2 also switched the
  game's camera out of the cab.
- A new map, drawn from the game's own roads and junctions: intersections and bridges stand at their real heights,
  flyovers and interchange ramps rising over the roads under them and bridges over the sea and wide rivers as high
  as they are in the game, the route, your truck and the destination flag going up with them. The 3D buildings have
  their real shapes (pitched roofs, towers, domes, a stadium's bowl), from the game's own models. The companion's
  Map page has switches for the 3D roads and the 3D buildings; with the buildings off they lie flat in their shapes.
  The map is prepared again once, and takes more room.
- The map keeps its roads and yards as you zoom out, the streets the game leaves off its own map included, with a
  no-entry sign at their entrance. A filling station shows its road and forecourt, a tunnel stays a tunnel through
  its junctions, and the grass round junctions no longer shows as road.
- The route line runs on your side of the road: on any road without a wide central reservation it ran down the
  middle, and took your truck's mark there with it.
- Maps' search opens without the keyboard, its panel reaching down the map; the keyboard comes up when you press the
  search field, and the panel stops just above it on every screen. Find nearby's labels keep long words whole on
  small screens.
- On TruckersMP, WestPlay finds the server you're really on: it took most players to be on Simulation 1, its other
  players and traffic with it. On TruckersMP's ProMods servers the map is ProMods', kept beside the other servers'
  map. The TruckersMP map is no longer prepared again every time you quit the game.
- WestPlay shows on Oyuncuyusbis' coaches' screens again: their new versions scramble their files, which WestPlay
  couldn't read.
- The game could crash as it started, while WestPlay set itself up in it: WestPlay read a graphics object it had
  just let go of.
- Preparing a map takes half of your processor, never all of it, and the companion holds still behind the game on
  every PC, taking no processor time from it.
- The setup's last screen has its third step again: hitting the road, after starting the game and getting in the
  truck.
- The companion's YouTube and Discord buttons have Patreon beside them.

## 2.1.4 (2026-10-28)
- The cursor on WestPlay's screen stays where you left it when you let go of the interaction key, and fades away
  five seconds after you last moved it, as it does when you stop moving it: it went the moment you let go.
- The tablet stays blank in a truck whose own screen shows WestPlay (a Scania S with the tablet fitted): with both
  showing, WestPlay was laid out for one screen and then the other on every frame, and slowed down until it froze.
- YouTube Music plays songs YouTube shows a warning before ("this video may contain disturbing images"), as
  YouTube already does: the song stood still at its start behind the warning, which had no one to press continue.
- YouTube Music gets past YouTube's "Before you continue" cookie page in the EU, the UK and Switzerland: it could
  stay on it, nothing loading. WestPlay answers it as Reject all does, in YouTube too.
- Over a light album cover, Now Playing's words go dark, in Apple Music and in the Dashboard's widget, the
  sidebar's too: they stayed white on the light colours.
- The cab's sidebar is almost a pill again, its corners round, with more room at its top and bottom so the clock
  stays clear of its round ends: 2.1.3 left it nearly square.
- Music keeps playing while the game shows, with another window in front of it or not: with Lossless Scaling
  (its window is in front of the game it scales) YouTube, YouTube Music, Spotify and Apple Music paused as if
  you had tabbed out. It pauses as the game is minimised, and with the game's menu, as before. WestPlay's
  keybinds (volume, play/pause) work there too: they went dead with another window in front.
- With the camera outside the truck, music no longer plays for a moment as if you were in the cab while you
  go between the game's menus: WestPlay took the cab, drawn again behind a menu, for the menu gone and the
  camera back inside. The music now waits for the game to run again.
- With the game run as administrator, WestPlay says so: the companion's Truck Screen page, and Maps when you
  start a route ("The game didn't answer" before). WestPlay can't see the game's route, guidance or weather then;
  start the game normally, not as administrator.

## 2.1.3 (2026-10-27)
- The WestPlay tablet has a new look: a slim aluminium tablet with a black glass front, at a real tablet's size
  (24.8 x 17.9 cm), WestPlay laid out in the shape of its screen. The tablet's model is Art_bor's (Sketchfab,
  CC BY 4.0).
- Hanging, the tablet is held by a clamp over its top edge, on a short, sturdy arm: the long thin bar it hung
  from is gone.
- On the tablet, WestPlay uses more of the screen: the margin round it is smaller, as the tablet shows all of
  WestPlay's picture.
- Every panel's corners are rounded the same, as the Dashboard's widgets are: the sidebar, the map, the apps'
  windows and the keyboard each had their own.
- The truck's screen no longer freezes on its last picture after the game runs again from its menu: in some
  players' games, WestPlay stopped seeing the screen being drawn and left it as it was until the next pause.
- YouTube's videos fill the player: a video could play small in its top left corner, most often the next one
  after the first.
- Maps takes less of your graphics card and processor, most of all in towns with their 3D buildings: it was
  drawn as often as your monitor refreshes (144 times a second or more on some), though the game shows at most 60
  of WestPlay's frames. It's drawn at most 60 times a second now.
- In a truck with the tablet, the companion says WestPlay is on the truck's screen: it kept saying it was waiting
  for the cab, and its switch for WestPlay's screen stayed greyed out.
- The companion's window holds still while it isn't in front: its floating screen kept drawing behind the game,
  taking up to two processor threads the game could use. It goes on the moment you click it.
- The cursor on WestPlay's screen follows the mouse at once: it was drawn by the screen itself and showed three or
  four frames late, more at a low frame rate. WestPlay now draws it straight into the frame the game shows, the
  same dot as before, in a few milliseconds.
- WestPlay's log says more when its screen is slow: every 10 seconds instead of every minute, the screen's own
  frame rate beside the frames Windows delivers, the companion window's share of the processor, and the game's
  window (fullscreen, borderless or a window, and when it's in the background).
- The companion says when YMN One, another CarPlay mod, is installed in the game: it takes over the truck's GPS
  screen, so WestPlay can't show there, and the screen turns pink while YMN One isn't running. It says which file
  to delete.
- YouTube videos no longer stop playing altogether with "This content isn't available, try again later": the way
  WestPlay asks for a video without the ad's wait sometimes got that answer, and was kept for every video after it.
  That way is now dropped for the video asked again YouTube's own way, so it plays.
- YouTube and YouTube Music work in the EU, the UK and Switzerland: YouTube's "Before you continue to YouTube"
  cookie page stood in for them, with no one to answer it. WestPlay answers it for you as Reject all does.
- YouTube plays videos it shows a warning before ("this video may contain disturbing images"), such as some songs'
  videos: WestPlay's player stayed on the warning, which had no one to press continue.
- Spotify shows all your Liked Songs, and every song of a long playlist or album: the list stopped at the first
  50 (Liked Songs and albums) or 100 (playlists). The rest now load as you scroll down, as in Spotify.

## 2.1.2 (2026-10-26)
- On TruckersMP, your own truck no longer shows on the map as another player's dot following you.

## 2.1.1 (2026-10-26)
- Setup no longer says WebView2 isn't working on PCs where it is: 2.1.0's check looked in the wrong place in the
  registry, so it stopped every install and update.

## 2.1.0 (2026-10-26)
- WestPlay's plugin loads in the game on PCs without Microsoft's Visual C++ Redistributable: the game said
  "unable to load" (0000007E) in its game.log, and there was no WestPlay on the truck's screen while the app ran.
- Spotify pauses with the game and plays on as you come back, fading in, every time: leaving the game and
  coming back quickly could leave the music stopped, and a song could start late.
- Pausing with an outside camera no longer plays the music clear for a moment, as if from inside the cab: it
  stays muffled as it fades out.
- Text Size has two smaller steps, and Home's app names and Settings' titles follow it; the sidebar keeps its
  size, as in CarPlay.
- When a YouTube video doesn't start within 20 seconds, the log says why, as YouTube's page tells it: whether YouTube
  lets it play, its error, and what the video player has received. For players whose videos never start.
- The companion says when your truck isn't one WestPlay shows in ("This truck isn't supported"), instead of
  waiting for the cab, and that fitting the WestPlay tablet brings WestPlay into any truck.
- Setup checks that Microsoft Edge WebView2 Runtime works on your PC before installing: without it WestPlay
  couldn't start at all (it closed at once, showing nothing). Setup now says so, offers Microsoft's page to
  install it from, and stops.
- WestPlay in any truck: the WestPlay tablet, which you fit in the truck shop (Accessories: Hanging Items, or as
  a dashboard set), shows WestPlay in trucks with no screen of its own, the truck's own screen keeping the game's
  navigation. Hanging, it's on a short bar from the top of the dashboard, upright and level in every truck; on a
  dashboard set, it faces you. It also stands on the toy spots of a dashboard set you've fitted, such as a table's. As with the trucks' own screens, the music sounds from outside the cab as it would through its
  walls. It's in every truck with hanging items, mod trucks too: a truck mod you install later gets it the
  next time you start the game. The tablet's model is Kedi739's, used with his permission.
- Maps are prepared again for players with certain mods: a small packed file in a mod could stop WestPlay from
  preparing any map at all, leaving the setup's map step waiting for ever and Prepare Maps Again gone. A map
  that can't be made now fails on its own, with a reason, and the other profiles' maps are still made.
- YouTube Music starts at the volume you last set, instead of at full volume every time.
- Spotify no longer plays in silence once its volume is down to nothing: the volume bar disappeared at 0 (and
  with it the button to unmute), and the volume you last set was never given back, so a song seemed to play
  with no sound. The bar now stays, at 0, and Spotify is set back to your volume when it starts.
- More map mods show on the map: ones made with an older map editor (such as Sud de France and Bourges
  Updated), and ones protected in a way WestPlay couldn't read (such as Crni Kal). WestPlay had left them out
  of your map; a map that left a mod out is prepared again by itself, others are kept as they are.
- WestPlay's log (app.log) is always kept now. Where Windows' ransomware protection (Controlled folder access)
  or an antivirus keeps WestPlay out of Documents, there was no log at all; it's now kept in WestPlay's own
  folder, saying why, and About shows where it is. Starting WestPlay again while it was running also emptied
  the log; it no longer does.
- WestPlay on the screens of Oyuncuyusbis' coaches: the Mercedes-Benz Travego 16 SHD, the MAN Lion's Coach and the
  Setra S 531 DT on each one's own dashboard screen, and the Setra S 516 HD/2 on its tablet (its "Gps" part, fitted
  in the truck shop), each shaped to its screen and drawn sharp. Install the coach's mod and WestPlay sets its
  screen up by itself.
- Music plays from the speakers of JuseeTV's Scania PGR, as fitted in the truck shop: its door speakers, the
  A-pillars' tweeters, the top console's centre speaker (or Dark Diamond's pair), and the rear walls with
  speakers (JS Customs, V8 Power, Dark Diamond, Lights + speakers). A rear wall's biggest units play the bass;
  its smaller ones, where it has them, a quiet fill a moment after the front, so the music stays in front of
  you and the cab sounds bigger. Parts you change count once the game saves.
- The Renault T's speakers as each interior has them: the two speakers on the back wall over the bed in every
  T, the A-pillars' tweeters, and the door speakers only in the 2024 interiors. In the older interiors the music
  comes from the back wall, as in the truck. The low sleeper's speakers are now where its cab has them, no longer
  a high sleeper's, and right-hand-drive Ts have them mirrored. A truck you've just bought or changed counts once
  the game saves.
- The MAN TGX (2020)'s speakers: a woofer low in each door, a smaller unit above it for the voices, and a tweeter
  on each A-pillar, in every cab (GM, GN, GX), right-hand drive too.
- WestPlay on the screens of the DAF XF Electric and XD (the XF's screen, with its DAF strip) and the Scania S
  BEV (the S's 7" screen, drawn sharp as the S's is).
- The DAF XD's speakers: the XF and XG's, where its cab has them. The XF Electric has the XF's, and the Scania S
  BEV the S's, and the Renault E-Tech T the T 2024's.
- The Mercedes-Benz Actros (2014)'s speakers: a woofer low in each door, a unit high over each door for the voices,
  and a tweeter on each A-pillar, in every cab. The Actros (2009)'s: a woofer low in each door and a unit at each
  front corner of the overhead shelf. The Scania R (2009) and Streamline's: a woofer in each door, a tweeter in
  each A-pillar. The Volvo FH16 (2012) has the FH's, and the FH16 (2009) a speaker in each door. The DAF XF (105)'s
  as each cab has them: A-pillar tweeters, and two pairs on the overhead shelf in the Super Space Cab or one
  overhead speaker in the Space Cab and Space Cab Plus. The DAF XF Euro 6's: door woofers and A-pillar tweeters, with
  two pairs on the overhead shelf in the Super Space Cab or one overhead speaker in the other cabs. The MAN TGX's:
  door woofers, and in the XXL two small speakers high in each side wall. The MAN TGX Euro 6's: door woofers, and in
  the XL a small speaker in each roof corner. The Renault Magnum's: a speaker in each roof corner, and tweeters under
  the overhead console. The Renault Premium's: a speaker high in each side of the roof, as each roof has it.
  The Iveco Stralis's: a speaker in each end of the overhead console, and in the high roofs a small one high on the
  passenger's side; the Iveco Hi-Way's: the console's two, and one high on each side.

## 2.0.3 (2026-10-23)
- Spotify plays on when you come back to the game: leaving it and coming back could leave Spotify playing in
  silence, or quieter each time, its volume stuck part way through the fade.

## 2.0.2 (2026-10-23)
- WestPlay works on older versions of the game too, such as 1.58: 2.0.1 found what it needs in every version
  but there, where the game is built a little differently.
- The Companion's Map page shows its maps and its Prepare Maps Again button while WestPlay removes an old map
  no profile plays any more: removing a big one takes minutes, and until it was done the page had nothing to
  show and the button was gone.

## 2.0.1 (2026-10-23)
- WestPlay works on other versions of the game, not only the current Steam one: it now finds what it needs in
  the game itself, whatever its version. The VR version and older versions such as 1.60 included, and it should
  keep working through game updates.

## 2.0.0 (2026-10-22)
- TruckersMP: WestPlay works there, its screens brought into the game by its plugin as in single player.
  Maps uses TruckersMP's own map (its HQ and event cities), prepared as soon as TruckersMP is found.
- TruckersMP: the other players show on the map, live around you and further out every few seconds, and
  traffic on your route shows on the blue line in yellow and red where trucks are bunched up, as you choose
  a route and as you drive.
- Maps at night in Apple Maps' own dark colours: slate-blue ground, lighter buildings, deep blue water, teal
  parks, and roads as light lines further out and dark bands closer in.
- Maps by day in Apple Maps' own light colours: cream ground, white streets, grey motorways, sky-blue water;
  the 3D buildings in the colour of the flat ones, their walls softly shaded rather than near black.
- Maps shows the buildings in 3D as you drive, in their own shapes and heights from the game's models (a
  tower's pod, a roof over the pumps) and in the colour of the flat ones, as Apple Maps does. A filling
  station's or a border crossing's roof is left out while you're under it. Every map is prepared again once.
- Filling stations, garages, services, hotels, recruitment agencies and company depots stand in 3D too, their
  own buildings from the game's models, rather than lying flat.
- Warehouses and malls the game builds from walls stand as whole buildings, and the details on their roofs no
  longer stand in rows on the ground.
- Filling stations on Maps: no more white blobs where a station stands beside the road, and the roads through
  stations on the road join on at their own width instead of stopping short.
- One-way service roads in the Balkans join their forks and stations smoothly on Maps, without a step at each join.
- Tunnels on Maps: roads through tunnels are drawn as a faint band, as Apple Maps draws them.
- Text Size in Settings › Appearance, as on iPhone: seven steps from smaller to larger, for the text in every
  app and the names on the map, the icons and artwork as they are.
- An equalizer in Settings › Sound, as on iPhone: Recommended or Custom, Low, Mid and High dragged up or down
  (up to 6 dB each way) for every player and every truck, with the song playing and its waveform moving under
  the curve as you set it.
- The Volvo FH's own speakers: music plays from the woofers low in its doors, with the bass from the panels on
  its back wall.
- With head tracking, the truck's speakers no longer crackle as the tracker's small wobbles turn the sound:
  it follows your head only as it really moves.
- A truck mod is no longer taken for a map mod, so it doesn't get a map of its own prepared for nothing.
- The Companion's Map page shows one progress number in its bar and its sidebar, never running ahead of the
  map being prepared.
- WestPlay removes the maps no profile plays any more (a profile deleted, its map mods changed), freeing their
  space.
- Handing a route to the game's GPS: WestPlay's hidden waypoints go only on real road pieces, never on a
  junction or a border crossing's lanes, and at border crossings and toll plazas the game picks the lane trucks
  use. Before, the screen could flash several times and the game end up on its own way.
- Maps offers routes again where it found none, such as on a toll plaza's approach.
- Routes never go along roads no vehicle may drive.
- With the game's Time zones option on (Only time or Full info), the clock shows the time where you are, as
  the game's clock does: it was an hour early in Finland, the Baltics, Romania, Bulgaria, Greece and Turkey,
  and an hour late in the UK and Portugal. With it off, the clock stays the game's time. Every map is prepared
  again once.
- Pausing the game (its menu, its map) gives the mouse back to the game, also with "Press once instead of
  holding" on: the menu couldn't be used. Back in the game, press WestPlay's key again to use the screen.
- A stop you add goes where it fits along the way, as the game's own map puts one: from A to F, adding D and
  then B gives A, B, D, F. Without a job, a stop no longer becomes the end of the route.
- With stops on the route, the arrival pill shows the time to the next stop beside the time to the end
  ("30 min | 3 h 5 min"); once you reach it, the time to the one after.
- Closing the game's menu, the music comes back as the game's picture does, not 1.5 seconds later when the
  truck moves on.
- "Press once instead of holding" works: once on, pressing WestPlay's key again didn't turn it off.
- Apple Music's lyrics no longer pile up: each song's words stayed on the screen under the next song's. Spotify's
  home no longer risks showing a shelf twice or leaving one out when several share a title.
- Apple Music's synced lyrics follow every song: on songs whose times Apple writes in seconds, the last line had
  always shown as the one sung.
- Back in the game, the music fades in as it starts playing again, instead of staying silent for two seconds
  first (Spotify, Apple Music and YouTube Music).
- Apple Music's lyrics follow the song again, and a song from your Library no longer shows "couldn't load" over
  its own lyrics part way through.
- In Maps, pressing Go no longer makes the search panel jump from side to side while the game takes the route.
- Desktop icons can be clicked again while WestPlay runs: an invisible window of its truck screen covered the top
  left of the main screen and took the clicks there.
- WestPlay in the Volvo FH (2021 and 2024, their DLCs): the real FH has CarPlay with its INFOHIGH package.
- On the Scania S and R's 7" screen, WestPlay shows whole and sharp: its bottom was cut off, everything was
  drawn too tall, and the game drew the screen at a quarter of its resolution. Its sidebar shows two recent
  apps; the Dashboard's arrival time goes to the top of its map, clear of the speed and zoom buttons, and its
  next turn fits its column; Spotify's shortcuts show two across, with their names whole.
- A search box's hint too long for it shows its start, not its end. In Spotify, nothing shows under the player
  bar at the foot.
- The Dashboard's map has zoom buttons, as Maps does. They fade away after 15 seconds without using the map,
  and come back as you point at it.
- Keybinds: the music's volume up and down (5% a press) and play/pause, from the game. By default, hold
  WestPlay's key and press 1 (volume down), 2 (play/pause) or 3 (volume up); any of them can be any key, alone or with WestPlay's key, in the
  Companion's Controls. The volume shows at the top of the screen as it changes, as CarPlay shows it. A key
  bound to WestPlay no longer does anything in the game while it's WestPlay's.
- WestPlay's key can be any key now, not only the four offered, and it can be pressed once to use the screen
  and again to stop, instead of held (Controls, "Press once instead of holding").
- Leaving the game (its pause menu, the map, another window), the music fades out over half a second instead
  of cutting off, and fades back in as you return. Pausing it yourself still stops it at once.
- Spotify starts at the volume you last set, instead of its own every time (YouTube, YouTube Music and Apple
  Music already did).
- After switching from a truck WestPlay supports to one it doesn't, holding WestPlay's key no longer takes
  the mouse from the game.
- Maps shows the rest areas made without a rest area's own building block, where the game offers sleep by the
  road: over a thousand more on the base map, about 1,800 more with ProMods, as the game's own map shows them.
  Every map is prepared again once.
- WestPlay finds your game's folder when the game is started with `-homedir` in its Steam launch options, so
  it reads your own profiles and their mods (ProMods and others) instead of an old folder in Documents.
- In Light mode, the other routes Go offers are drawn pale, as Apple's are, instead of staying dark.
- Maps has a compass right over its zoom buttons, as CarPlay's Maps does: its red mark and N turn with the
  map, always pointing north. Tap it and the map turns north up, seen from above, still following your
  truck; the arrow then brings the view from behind the truck back.
- At toll plazas, the route on the map goes through a booth trucks may use, as the game's GPS sends you (often
  the right-hand ones), instead of straight through a booth for cars only.
- One player at a time, as on a phone: starting music or a video in Apple Music, Spotify, YouTube Music or
  YouTube pauses whichever of them was playing, instead of both playing over each other.
- When WestPlay offers an update, each change in its notes shows whole, instead of being cut off after its
  first line.
- A wallpaper of your own that's a single picture works in Light and Dark mode alike. It had kept the screen
  (and its icons) in one look, dark or light by the picture's brightness, with no way to switch.
- A map mod WestPlay can't read no longer stops a profile's map: the map is made without it, and the Map page
  names it on the profile. Mods whose archives give wrong sizes for their files (a trick of protected mods,
  which the game reads anyway) are read in full.
- On a route, Maps' search and Find nearby offer only places along the rest of the route, nearest along it
  first, with how far along the route each is and what stopping there adds ("+5 min"): no more stops
  behind you. Adding one says what it added, in the game's own distance and time.
- Go offers the routes to a place first, as Apple Maps does: the fastest, the shortest, one on small roads or
  another way, each with its time and distance, drawn on the map. The one you pick is handed to the game's
  GPS, which follows it, held to it by as few waypoints as it needs (up to nine, in the middle of roads); if
  it won't follow, it takes its own way, with none of them left behind. Every map is prepared again once, for
  its routes. The routes show whole, beside the card; a route can be picked on the map too, by tapping it; Go
  sits in the picked route's row. After Go, the map is back on the truck at the zoom it had before. Another
  way no longer leaves a motorway at an interchange only to come straight back onto it.
- WestPlay's truck screens no longer need turning on in Mod Manager, for each profile: WestPlay's plugin
  brings them into the game itself, in every profile and in Convoy, and they're not in your mod list at all.
  The old WestPlay mod is taken out of the game's mod folder and out of your profiles when WestPlay updates
  (with the game closed); uninstalling WestPlay still takes everything out.
- On the Scania Smart Dash Advanced (12.9"), WestPlay is laid out for its own screen: everything is smaller
  than on the 10.1", so it no longer looks too large, with text a little larger than the 10.1"'s so Maps'
  small print stays easy to read. WestPlay's
  screens mod now carries its own copies of those interiors' definitions to tell the two apart. Its taller
  sidebar shows five recent apps.
- Apple Music, Spotify and YouTube Music open smoothly the first time after the screen comes on: their window
  grows out of the icon showing a saved copy of how the app first looks (its own loading screens, signed
  in), and the app takes its place once open, its content loading as usual.
- Closing the game (or the game crashing) stops the music: Apple Music, Spotify, YouTube Music and YouTube
  are closed with it, instead of playing on, unseen, through the truck's speakers with no game. The screen
  starts afresh with the next game.
- When WestPlay's app and its game plugin are of different versions (one updated, the other not yet), they
  no longer try to work together: they had misread each other, and typing could take the truck's driving
  keys.

## 1.2.0 (2026-10-19)
- With map mods (ProMods, Türkiye maps and others), the route follows the mod's own junctions and the
  Maps app gives its turns there, instead of only where the mod left the game's roads as they were.
- WestPlay's screen is drawn on the same graphics card as the game, not on whichever card Windows lists
  first (the slow built-in one on many laptops). If it picks the wrong one, choose another under Truck
  Screen › Graphics Card. About shows WestPlay's card and the game's.
- ProMods maps show all their junctions: about 16,000 were missing, leaving roads cut short (most visible
  with ProMods Maghreb). ProMods players' maps are prepared again once, after the update.
- Maps with ProMods' Middle East add-on can be prepared: one of its roads was taken for a road 116 km away,
  and preparing the map ran out of memory.
- Preparing a map takes about half the memory (ProMods: 4 GB down to 2.2 GB) and runs faster on PCs with
  more cores. A map that would need more memory than the PC can spare is stopped, and the Map page says why.
- A filling station two fuel companies stand by is always named after the nearer one.
- Map mods are layered on the map as the game layers them: the one higher in the Mod Manager wins where two
  change the same thing (WestPlay had them the other way round). Every map is prepared again once.
- The Maps app shows the map of the profile you've loaded, as soon as you load it. It had followed the profile
  with the newest save, so a profile not saved for a while showed another profile's map (and garages).
- After Prepare Maps Again, the Map page's progress bar is all the maps being prepared, each profile an equal
  share (ten profiles: 10% each), instead of saying it's done once yours is. Each profile's row shows its own.

## 1.1.3 (2026-10-18)
- In a convoy, WestPlay's clock, day and night, weather times and arrival times follow the convoy's time,
  as the cab's own clock does, instead of your own game's.
- Preparing a map shows how far it is all the way through, not only at a few points.

## 1.1.2 (2026-10-18)
- ProMods 2.84's map can now be prepared: its older parts, which 1.1.1 still couldn't read, are read too
  (checked against ProMods' own map, all 1,247 of its parts).
- If the screen mod can't be installed, the message says which step failed and where.

## 1.1.1 (2026-10-18)
- Maps from map mods made with an older version of the game's editor, ProMods 2.84 among them, can be
  prepared. Water painted by those mods may be missing for now.
- WestPlay finds the game's folder when it's in OneDrive but Windows' Documents points elsewhere (or the
  other way round), so the screen mod installs and your profiles and maps are found.

## 1.1.0 (2026-10-18)
- WestPlay now appears only in the trucks it's made for: the DAF XF and XG 2021, the Scania S and R, the
  Iveco S-Way and the Renault T 2024. Other trucks (the Mercedes-Benz Actros MP4, say) keep their own screen,
  and holding the key no longer takes their mouse. More trucks come with the tablet.
- WestPlay prepares a map for every profile, one after another, starting with the one you play. A profile
  whose map can't be prepared no longer leaves your other profiles without one, and the Map page shows each
  profile's map: ready, being prepared, or why it couldn't be.
- The Map page has a Prepare Maps Again button: every profile's map is made anew, one by one, failed ones
  included. The cab keeps showing your map until the new one is ready.
- Maps by HVT are recognised whatever they're called, so WestPlay says they aren't allowed instead of failing
  to prepare the map.

## 1.0.4 (2026-10-18)
- Setup no longer counts the Feldbinder and Krone trailer packs as map DLCs.
- The tutorial at the end of setup reads better: rewritten in Turkish, and clearer in English and every
  other language.

## 1.0.3 (2026-10-18)
- Spotify no longer goes silent after a pause, or by itself between songs, when it plays through the truck's
  speakers.
- Uninstalling removes everything you asked it to, your maps and sign-ins included, and no window flashes up.
- Signing out of a service finishes properly, without the button spinning on.
- A truck from a mod (Jasper's DAF 2021, say) counts as installed even when no profile uses the mod yet.

## 1.0.2 (2026-10-17)
- You can join a friend's convoy, or have them join yours, when only one of you has WestPlay: its mod is
  marked as optional in convoys.

## 1.0.1 (2026-10-17)
- A new version of WestPlay is offered as soon as you open it, whichever page it opens on.
- If WestPlay can't check for updates (no internet, say), it tries again in half an hour instead of six hours.

## 1.0.0 (2026-10-17)
- First release.
