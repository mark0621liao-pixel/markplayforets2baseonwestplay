---
trigger: always_on
description: MarkPlay CI build/test safety rules, historical failure archive, and self-updating rulebook.
---

# MarkPlay CI 編譯與測試防呆規則（持續累積版）

> 本規則檔由 MarkPlay 專案維護，目標是在「本機不裝 Rust／Node、全靠 GitHub Actions 雲端編譯」的開發模式下，確保每次推送**一次綠燈**，避免重編與浪費 token。

## 規則 0：持續歸檔新地雷（強制執行）
- **凡是日後 GitHub Actions 編譯或測試失敗並找出真實程式碼／CI 根因後，必須立刻將該次原因與防呆規則追加記錄到本檔案（`.agents/rules/markplay-ci-safety.md`），作為往後所有對話的永久規則。**
- 本倉庫為公開專案，本檔案與所有提交中**嚴禁出現本機絕對路徑或任何私鑰／Token**。

---

## 核心開發與發版鐵則

### 1. 前端單元測試跑在 Node 環境（無 `window` / DOM）
- **歷史原因**：`ui/src/cabin/apps/job/jobTracker.test.ts` 匯入到模組載入階段就呼叫 `isInHost()`（讀取 `window.chrome?.webview`）的檔案，導致 Vitest 報 `ReferenceError: window is not defined`。
- **防呆規則**：
  - 純計算／轉換／語系邏輯必須抽成獨立純 `.ts` 檔（例如 `ui/src/cabin/apps/twitch/language.ts`、`ui/src/companion/update.ts`），不要與 Zustand store 或 `isInHost()` 混在同一層測試。
  - 任何在模組頂層可能執行的瀏覽器檢查一律加 `typeof window !== 'undefined'` 保護。

### 2. TypeScript 嚴格型別與路徑邊界（`tsc -b`）
- **歷史原因**：
  - `Wallpaper.tsx` 誤用不存在的 `s.navigation.view`（實際欄位是 `s.navigation.route`）。
  - `ui/tsconfig.app.json` 設定 `"include": ["src"]`，從 `ui/src/` 跨出目錄匯入 `../../../package.json` 會直接編譯失敗。
  - Zustand v5 `persist` 的 `migrate` 必須回傳完整 Store 型別（不能只回傳 `Partial<Store>`）。
- **防呆規則**：
  - 修改 `.ts` / `.tsx` 前必先讀目標型別與介面定義，不可猜測屬性名。
  - 讀取目前版本號一律使用編譯期常數 `__WESTPLAY_VERSION__` 或 `appVersion()`。
  - Zustand `persist` 的 `migrate` 回傳值明確轉型為完整 Store 型別（例如 `as TwitchStore`）。

### 3. 伴生視窗 43 語系鍵值一致性測試（`words.test.ts`）
- **歷史原因**：`ui/src/companion/pages/words/words.test.ts` 會強制比對全部 **43 個語系檔**，確保每個檔的 key 結構、非空字串與 `{placeholder}` 佔位符與 `en_us.ts` 完全一致。
- **防呆規則**：
  - 修改既有 key 的翻譯字串是安全的。
  - 如需新增顯示標籤，若非同步補齊全部 43 份語系檔，請改寫成 locale helper 函式並以既有 key 作為回退（例如 `checkUpdateLabel(locale, cw.update.row)`）。

### 4. Rust 測試在 `--release` 最佳化下的行為差異
- **歷史原因**：CI 為了消除 Debug 重複編譯與加速，統一執行 `cargo test --release`。`crates/shared/src/crash.rs` 的 `tells_the_calls_that_led_somewhere` 在 Debug 正常，但在 `--release` 下因 `callers()` 被內聯、且 `found[1]` 仍落在測試函式內部不同行號而連續失敗兩次。
- **防呆規則**：
  - 撰寫任何 Rust 單元測試（特別是堆疊追蹤、時間、最佳化行為、`cfg!(debug_assertions)`）都必須保證在 `--release` 模式下 100% 穩定通過。
  - 堆疊相關函式加上 `#[inline(never)]`，測試比對基準應取執行緒呼叫堆疊最外層（例如 `found[found.len() - 2]`），絕不依賴測試函式內部的行號回傳位址。

### 5. 版本號四處同步與解耦規則（`app/tests/version.rs`）
- **歷史原因**：`app/tests/version.rs` 強制要求 `app/Cargo.toml`、`app/tauri.conf.json`、`ui/package.json` 版本號完全一致，且 `CHANGELOG.md` 必須已有對應的 `## X.Y.Z (...)` 區段。
- **防呆規則**：
  - 每次正式發版必須同步更新：`app/Cargo.toml`、`app/tauri.conf.json`、`ui/package.json`、`ui/package-lock.json`（兩處 `version`）與 `CHANGELOG.md`（附 `### [zh-TW]` / `[zh-CN]` / `[ja]` / `[en]`）。
  - **版號解耦**：純前端 UI 更新**不要動根目錄 `Cargo.toml`** 的 `[workspace.package] version`，讓底層 7 個 Rust crate 100% 命中快取；只有改到遊戲插件／地圖引擎／主機協議需要更新 `westplay.dll` 或 MOD 版本時才同步升根目錄 `Cargo.toml`。
  - **更新日誌撰寫規範**：`CHANGELOG.md` 與各語系 `README` 的更新日誌**只保留使用者有感的功能與 UI 重點**，簡短條列即可；**不要寫入** CI 編譯加速、程式減肥、GitHub 文件／倉庫遷移、或更新日誌系統本身等內部開發優化項目。

### 6. GitHub Actions 的 PowerShell（`pwsh`）退出碼與陣列展開
- **歷史原因**：在 `.github/workflows/build.yml` 中呼叫 `gh release view` 或 `gh api` 查無目標時，會留下 `$LASTEXITCODE = 1`；即使設定 `$ErrorActionPreference = 'Continue'`，若未在腳本尾端歸零，Actions 仍會判整個步驟失敗。另外在 PowerShell 裡將多個旗標拼成單一字串傳給 `cargo` 會被當成單一參數而失敗。
- **防呆規則**：
  - 凡允許外部 CLI 回傳非零狀態的 `pwsh` 步驟，結束前務必加上 `$global:LASTEXITCODE = 0` 與 `exit 0`。
  - 動態參數（如 `-p crate1 -p crate2`）一律組成 PowerShell 陣列並用 `@pkgArgs` 展開（splatting）。

### 7. Rust 內部 API 簽章與 Clippy 安全規則
- **歷史原因**：`westplay-mapdata` 的 `Archive::list()` 回傳 `Result<Option<Listing>, ArchiveError>`（清單在 `listing.files`），不是 `Vec<String>`；根目錄 `Cargo.toml` 啟用了 `undocumented_unsafe_blocks` 與 `missing_safety_doc`。
- **防呆規則**：
  - 呼叫 workspace 內其他 crate 的函式前必先閱讀原始定義。
  - 所有 `unsafe` 區塊必補 `// SAFETY:` 說明；`unsafe fn` 必補 `# Safety` 文件註解。

### 8. Tauri 簽章設定與不浪費編譯的提交習慣
- **歷史原因**：Tauri 內建簽章器遇到無密碼 Minisign 私鑰會報 `incorrect updater private key password: Key is not encrypted`。
- **防呆規則**：
  - **嚴禁更動簽章金鑰與環境變數**：未經使用者明確要求，**絕不修改 `.github/workflows/` 裡的簽章環境變數設定（如 `TAURI_SIGNING_PRIVATE_KEY`），也絕不修改 `app/tauri.conf.json` 的 `pubkey`**，以免中斷既有使用者的自動更新驗簽鏈。
  - 保持 `app/tauri.release.conf.json` 的 `"createUpdaterArtifacts": false`，由 `.github/workflows/build.yml` 使用獨立 `minisign.exe` 簽章並以 `app/tauri.conf.json` 的 `pubkey` 自我驗證後產生 `latest.json`。
  - 只修改規格書或規則檔（例如 `MARKPLAY_SPEC.md`、`.agents/rules/*.md`）時，commit 訊息務必帶上 `[skip ci]`；修改 `README.md` 與 `docs/readme/**` 已由 `paths-ignore` 自動跳過編譯。
  - **編譯設定原則**：維持 `Cargo.toml` 的 `debug = false`、`strip = "symbols"`、`lto = false`、`codegen-units = 64`、`opt-level = 2`，不隨意改換 `lld-link` 以避免 `WebView2LoaderStatic.lib` 的 `/GL` 連結相容風險。

### 9. 遊戲記憶體讀取功能（如 Convoy）與大型跨端發版規範
- **架構與防閃退鐵則**：
  - **單一特徵碼來源**：凡涉及遊戲執行檔特徵碼／offset 解析（如 `crates/shared/src/convoy.rs`），一律放在 `westplay-shared`，讓伴生視窗離線 PE 健檢（以 `PeFingerprint` 快取於 `crates/setup/src/record.rs`）與遊戲內插件（`crates/plugin/src/convoy.rs`）共用同一套規則，禁止各寫一份。
  - **嚴格 Fail-safe 降級**：特徵碼必須**唯一命中且主副規則一致**才啟用；遊戲內讀取記憶體一律先做使用者態位址區間、`VirtualQuery` 可讀頁與數值上下限檢查，任一異常即記錄一次並整場停用，絕不可讓遊戲閃退。日後遊戲大改版若健檢回報不相容，只需更新 `crates/shared/src/convoy.rs` 的特徵碼與合成 PE 測試。
  - **共用通道必須明確分流**：若複用既有共享結構（例如 `bridge.plugin.nearby` 以 `server === 0` 區分 Convoy、`server > 0` 區分 TruckersMP），變更任一來源的清理／重置邏輯時必須同步檢查所有來源與既有單元測試，不可整包清空。
- **跨端提交與多版本分支習慣**：
  - 跨 Rust + UI 的大型改動避免單筆提交一次塞入過多無關功能；優先讓底層協議／核心邏輯先綠燈，再疊加外圍 UI 與附加體驗，減少純雲端 CI 反覆重編。
  - 前一版本在遠端 CI 尚未綠燈前，下一版本開發應先切獨立分支，避免在 `main` 上疊交不同版本而增加發版與 rebase 複雜度。

---

## 日後新增失敗紀錄區（依日期追加）
- **2026-12-13｜`2.5.0-beta.1`（`store.ts` / `connectHost.test.ts` / `style.test.ts` / `style.ts`）**：
  - **原因**：
    1. PowerShell 5.1 的 `Select-String -Path ui\src\**\*.ts` 不會遞迴深層目錄，漏掃了 `ui/src/cabin/state/connectHost.test.ts`（該測試驗證 `truckersmp: false` 會清掉 `server > 0` 的 TMP `nearby`）與 `ui/src/cabin/maps/style.test.ts`（測試物件缺少新增的必填欄位 `interchanges`）。
    2. MapLibre `validateStyleMin` 對 `icon-rotate` 嚴格要求 `number` 型別，直接寫 `['get', 'bearing']` 會因回傳 `value` 而失敗。
  - **新規則**：
    - Windows PowerShell 搜尋全倉庫引用一律改用 `Get-ChildItem -Recurse | Select-String`，禁用 `**` 單層萬用字元。
    - 修改 `store.ts` `truckersmp` / `nearby` 邏輯時，必須區分 `server === 0`（Convoy）與 `server !== 0`（TruckersMP）並同步確認 `connectHost.test.ts`。
    - 擴充 `MapData` 欄位盡量宣告為可選（`?`）並同步更新 `style.test.ts`；MapLibre 數值型 layout/paint 屬性讀取 feature property 時一律包上 `['coalesce', ['to-number', ['get', ...]], 0]`。
- **2026-12-13｜`2.5.0-beta.1`（`crates/mapdata/src/surface/mod.rs`）**：
  - **原因**：將 `[f64; 2]` 陣列（`section.inner.unwrap_or([0.0, 0.0])`）誤以 tuple 語法 `let (inner_r, inner_l)` 解構，觸發 `E0308`。
  - **新規則**：Rust 定長陣列 `[T; N]` 解構一律使用方括號 `let [a, b]`，提交前靜態檢查所有新增的 `let (` 解構是否對到 `[T; N]`。
- **2026-12-13｜`2.5.0-beta.1`（`crates/host/src/capture.rs`）**：
  - **原因**：`Mailbox::set_fps` 只更新了 `AtomicU32`，未同步依最新週期重算已排程的 `slot.due`；在 30 FPS 發送完一幀後立即切回 60 FPS 時，`slot.due` 仍停留在 `+33.3 ms`，導致 `switching_fps_cap_updates_pacing_immediately` 在 `+18 ms` 呼叫 `flush()` 回傳 `None` 而失敗。
  - **新規則**：凡動態調整定時／節流週期（如 `set_fps`），必須在狀態內保留基準時間點（`last_grid`）並於變更當下重算下次到期時間 `due`，撰寫單元測試前務必手工逐步演練時間軸數值。
