---
trigger: model_decision
description: 僅在更新、修改、除錯或維護 ETS2 / ATS Convoy 聯運功能、遊戲執行檔 PE 特徵碼與記憶體讀取邏輯時才啟動此規則；處理其他非 Convoy 功能時請勿套用。
---

# MarkPlay Convoy 聯運維護與防呆規則

> **觸發範圍**：本規則**僅在要更新或維護 Convoy 相關功能時啟動**（包含 `crates/shared/src/convoy.rs`、`crates/plugin/src/convoy.rs`、伴生視窗 Convoy 相容健檢，以及前端 `nearby` 的 Convoy 顯示）。

## 1. 單一特徵碼來源（Single Source of Truth）
- 所有遊戲執行檔 PE64 解析與特徵碼／offset 規則一律集中在 `crates/shared/src/convoy.rs`（`westplay-shared`）。
- 伴生視窗離線 PE 健檢（以 `PeFingerprint` 快取於 `crates/setup/src/record.rs`）與遊戲內插件（`crates/plugin/src/convoy.rs`）必須共用同一套規則，禁止各寫一份。

## 2. 嚴格 Fail-safe 防閃退原則
- 特徵碼必須**唯一命中且主副規則解出結果完全一致**才啟用；任一規則缺失、重複命中或主副不一致時一律停用。
- 遊戲內讀取記憶體前必須檢查：
  - 使用者態位址區間（`MIN_USER_ADDR..=MAX_USER_ADDR`）
  - `VirtualQuery` 確認頁面為 `MEM_COMMIT` 且具可讀權限
  - 玩家數量上限（`MAX_PLAYERS_CAP`）與世界座標上限（`MAX_WORLD_COORD`）
- 執行期遇到任何指標或數值異常時，僅記錄一次 log 並整場安全停用，絕不可造成遊戲閃退。

## 3. 遊戲大改版更新步驟
- 當 ETS2 / ATS 更新後伴生視窗健檢回報不相容時，先確認 `PeFingerprint`（`TimeDateStamp:SizeOfImage`）。
- 僅更新 `crates/shared/src/convoy.rs` 中的特徵碼規則與合成 PE 單元測試；外層記憶體保護邏輯與前端渲染層維持不動。
- 若有調整共享記憶體結構或欄位語意，務必同步遞增 `crates/shared/src/lib.rs` 的 `BRIDGE_VERSION`，並提醒實測時透過伴生視窗重新安裝 `westplay.dll`。

## 4. 共用 `nearby` 通道分流檢查
- Convoy 與 TruckersMP 共用 `bridge.plugin.nearby` 通道，以 `server === 0`（Convoy）與 `server > 0`（TruckersMP）區分。
- 修改 `ui/src/cabin/state/store.ts`、`crates/host/src/lib.rs` 或 `crates/plugin/src/truckersmp.rs` 的連線／清空邏輯時，必須保留另一方來源資料，並同步檢查 `ui/src/cabin/state/connectHost.test.ts`。
