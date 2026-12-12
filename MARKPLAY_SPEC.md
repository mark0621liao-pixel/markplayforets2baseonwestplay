# MarkPlay 車機系統開發規格書

> **專案定位**：以 GPLv3 開源 `WestPlay v2.4.1` 為底層架構，融合 YMN One 最實用的行車電腦與工作面板體驗，打造專屬於 ETS2／ATS 的個人化車機系統 **MarkPlay**。

---

## 1. 專案基本資訊與原則

| 項目 | 規格 |
| --- | --- |
| **產品名稱** | **MarkPlay**（保留 GPL-3.0-or-later 授權與 `Based on WestPlay v2.4.1` 來源聲明） |
| **支援遊戲** | **Euro Truck Simulator 2（1.61 / 1.62）** 與 **American Truck Simulator（1.61 / 1.62）**<br>維持同一個伴生應用程式，分別獨立偵測、安裝插件／螢幕模組與建立地圖 |
| **GitHub 儲存庫** | https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay |
| **已就緒視覺資產** | MarkPlay 主圖示（款式一：CarPlay 深灰立體圓角方塊＋電光藍青色漸層立體 M），已去背寫入 `ui/public/markplay.png` 與 `app/icons/` 全套 `.png`／`.ico` |
| **開發與編譯模式** | **本機零編譯負擔**（不裝 Rust／Node.js），透過 **GitHub Actions（`windows-latest`）** 雲端自動編譯並下載 Windows NSIS 安裝包（`.exe`） |
| **倒車顯影原則** | 維持原版 WestPlay 行為（保留 Coaches DLC 原生倒車鏡頭自動讓位，不另做額外 3D 攝影機） |

---

## 2. Phase 1：MarkPlay 1.0 核心版本（全公開接口、穩定優先）

### 2.1 品牌重塑與更新隔離
- **開機動畫**（`ui/src/cabin/boot/BootScreen.tsx`）：開機圖示改用 `markplay.png`，展開文字改為 `MarkPlay`（不另行內建車廠品牌 Logo 圖片）。
- **應用程式與安裝包**（`app/tauri.conf.json`、`app/tauri.release.conf.json`、伴生頁面文案）：產品名稱、視窗標題、安裝檔名稱與介面字樣全面改為 `MarkPlay`；保留 `LICENSE` 與第三方授權宣告。
- **更新隔離**：移除／停用指向原版 `enes-less/WestPlay` 的自動更新端點，避免被官方閉源 3.0 覆蓋。
- **共享記憶體隔離**（`crates/shared/src/lib.rs`）：遞增 `BRIDGE_VERSION`（並視需要區分命名），確保不與原版 WestPlay 插件發生記憶體結構衝突。

### 2.2 Rust 遙測層擴充（`crates/shared`、`crates/plugin`、`crates/host`）
全部使用 SCS 官方 Telemetry SDK（`tools/scs_sdk_1_15`）標準頻道，確保跨版本高度穩定。

- **工作資訊擴充（`JobInfo` + 即時頻道）**
  - 既有保留：任務狀態（`active`）、貨物名稱、重量、起訖城市與公司、交貨期限、計畫里程、預估報酬、特種運輸。
  - 新增欄位：
    - 任務市場類型（`job.market`：貨運市場／快速任務／外部契約／外部市場等）
    - 即時貨物損壞率（`cargo_damage`）
    - 拖車連接狀態（`trailer_connected`）與拖車損壞率（底盤、車身、輪胎）
- **車輛資訊擴充（`TruckInfo` + `Telemetry`）**
  - 既有保留：品牌、車型、車牌（開放序列化給前端）、軸數（開放序列化給前端）、時速、轉速、檔位／顯示檔位、定速巡航、油量、預估續航、燈光狀態。
  - 新增欄位：
    - 容量與上限：油箱容量（`fuel.capacity`）、AdBlue 尿素容量（`adblue.capacity`）、最高轉速（`rpm.limit`）、緩速器段數上限（`retarder.step.count`）
    - 行車數據：總里程（`truck.odometer`）、平均油耗（`truck.fuel.consumption.average`）、AdBlue 剩餘量（`truck.adblue`）
    - 各部位損壞率：引擎、變速箱、駕駛室、底盤、輪胎（`truck.wear.*`）
    - 儀表讀數：煞車氣壓、水溫、油溫、油壓、電瓶電壓
    - 輔助與燈號：緩速器目前段位、引擎煞車、差速器鎖、雙黃警示燈、車頂警示燈、雨刷
    - 儀表告警旗標：低油量、低尿素、氣壓過低／緊急氣壓、油壓異常、水溫過高、電瓶異常

### 2.3 新增車機 App 與首頁精簡卡片（`ui/src/cabin/`）
- **「工作資訊」獨立 App（`job`）**
  - 頂部顯示貨物名稱、重量與任務類型標籤。
  - 路線區塊：起點（公司／城市）→ 終點（公司／城市）、進度條、剩餘距離與計畫總里程。
  - 時間與收益區塊：剩餘交貨時間（預估會遲到時以紅／橘色高亮警示）、預估報酬。
  - 安全區塊：貨物完整度／損壞率、拖車連接與損壞狀態。
  - 無任務時顯示簡潔待命畫面（目前無進行中任務）。
- **「車輛資訊（行車電腦）」獨立 App（`vehicle`）**（不重複顯示即時車速／轉速／檔位儀表，專注於卡車原裝儀表不易一次看全的車況資料）
  - 車輛概覽區：品牌、車型、車牌、軸數與總里程（Odometer）。
  - 能源與油耗區：油量條（現有／總容量＋百分比）、AdBlue 尿素條、平均油耗、預估續航里程。
  - 車輛健康度區：引擎、變速箱、駕駛室、底盤、輪胎（與拖車）損壞百分比與綠／黃／紅分級色條。
  - 車況監控與系統狀態區：水溫、油溫、油壓、煞車氣壓、電瓶電壓，以及定速、緩速器、引擎煞車、差速鎖、警示燈、雨刷與異常告警徽章。
- **單位自動適配**：依遊戲（ETS2 預設公制／ATS 預設英制）或車機設定自動切換 km/h↔mph、km↔mi、L↔gal、L/100km↔MPG、°C↔°F、bar↔psi、kg/t↔lb。
- **首頁 Dashboard 精簡卡片**
  - **車輛狀態卡（新增）**：聚焦顯示油量與預估續航、平均油耗、關鍵損壞率或儀表異常告警（不放重複的速度檔位），點擊直接進入「車輛資訊」App。
  - **工作／目的地卡（強化既有 `DestinationWidget`）**：點擊直接進入「工作資訊」App。
  - 兩張卡片皆可在「設定 → 儀表板」獨立開關。
- **圖示與多語系**
  - 新增「工作資訊」與「車輛資訊」的深／淺色 CarPlay 風格 SVG 圖示（`ui/public/icons/westplay/`）。
  - 完整補齊**繁體中文（`zh-Hant-TW`）**與英文（`en`）介面文案。

### 2.4 Spotify 修復：直接播放 Podcast 與有聲書（Audiobooks）
- **後端腳本修改**（`crates/host/src/spotify.js`）：
  - 解除 `track()` 僅允許 `Track` / `spotify:track:` 的限制，新增支援 `Episode`（`spotify:episode:`）與有聲書章節（`Chapter` / `Audiobook`）。
  - 解除 `library` / `collection` 中對「你的單集（Your Episodes）」的排除。
  - 在 `collection()` 補上 `spotify:show:`（Podcast 節目與有聲書）的 Pathfinder 查詢，回傳節目資訊與單集／章節列表（含時長、進度／已播狀態）。
  - 補上直接透過 Spotify Connect 對單集／章節發起播放的指令，免去手機轉連。
- **前端介面適配**（`ui/src/cabin/apps/spotify/`）：
  - 支援點擊 Podcast 節目與有聲書進入清單頁並直接選集播放，於正在播放畫面正確顯示節目名稱與單集標題。

### 2.5 開車時地圖自動放大改為可選
- 於車機「設定 → 儀表板／地圖」提供兩個清楚、獨立的開關：
  1. **行駛時自動展開地圖（隱藏右側卡片）**：控制 `Dashboard.tsx` 的 `mapGrows`（關閉時卡片常駐，不會在開車 30 秒後被收起）。
  2. **導航依車速自動縮放**：控制 `maps/camera.ts` 的 `zoomForSpeed`（關閉時維持使用者手動設定的固定縮放倍率）。

### 2.6 新增 Twitch（圖奇）車機 App
- 比照現有 YouTube／Safari 內嵌瀏覽器架構（`crates/host` + `ui/src/cabin/apps/twitch/`）。
- 主畫面新增專屬紫色 **Twitch** 深／淺色 SVG 圖示，開啟後載入 `https://www.twitch.tv`。
- 保留 WebView2 登入狀態、聲音接入車內音訊系統、與其他媒體 App 互斥播放（`oneAtATime`），並支援遊戲暫停時聯動靜音／暫停。

### 2.7 多人聯運顯示成員名稱（Phase 1：TruckersMP）
- **外掛端**（`crates/plugin/src/truckersmp.rs`）：補齊 TMP Client SDK `PlayerHandle` 函式表欄位，讀取附近串流玩家的名稱與 ID 寫入共享記憶體。
- **前端地圖**（`ui/src/cabin/maps/truckersmpFeed.ts`、`truckersmp.ts` 與地圖圖層）：保留遠端 feed 回傳的 `Name`／`PlayerId`，於其他卡車標記旁繪製玩家名稱標籤（含縮放避讓，避免塞車區過於雜亂）。
- **設定開關**：於地圖設定新增「顯示聯運成員名稱」開關。

### 2.8 GitHub Actions 雲端自動編譯
- 新增 `.github/workflows/build.yml`（執行環境：`windows-latest`）：
  - 支援 `workflow_dispatch`（手動一鍵觸發）與 `push` 觸發。
  - 啟用 Rust Cargo 快取與 npm 快取，大幅縮短二次編譯時間。
  - 自動完成：前端測試與建置（`ui/dist`）→ 編譯 `westplay.dll`、`westplay-probe.exe`、`westplay-maps.exe` → Tauri 打包 Windows NSIS 安裝檔（`.exe`）。
  - 將產出的安裝檔上傳至 GitHub Actions **Artifacts** 供直接下載安裝。

---

## 3. Phase 2：SCS 原生聯運（Convoy）成員顯示（獨立支線）

> 在 Phase 1 穩定上線、確認能透過 GitHub Actions 正常編譯並於 ETS2 1.62／ATS 運作後，再開獨立分支進行，避免拖慢 1.0 發布。

- **目標**：在 SCS 原生 Convoy 聯運中，於 MarkPlay 車機地圖即時顯示隊友卡車圖示（位置＋方向）與成員名稱。
- **優先路線 — Plan A（免隊友安裝，特徵碼掃描）**：
  - 沿用 `crates/plugin/src/navigation.rs` 與 `camera.rs` 的 `Image::unique_masked` 特徵碼掃描架構。
  - 分析 `eurotrucks2.exe` 與 `amtrucks.exe`（1.62）內繪製小地圖 Convoy 玩家名稱與位置的資料結構，建立安全特徵碼讀取器。
  - **安全降級機制**：未來若遇大版本改版導致特徵碼未命中，自動停用此模組並記錄日誌，絕不影響車機其他功能或造成遊戲閃退。
- **互補備案 — Plan B（房間碼車隊同步，零維護成本）**：
  - 若需跨版本永久穩定或想額外看到隊友即時時速／貨物／目的地，可選擇加入房間碼同步（透過免費雲端即時中繼，100% 走官方 Telemetry SDK）。

---

## 4. Phase 3：美卡（ATS）原廠中控螢幕與小車（Road Trip DLC）支援

> 原則：先專注打通「原廠中控螢幕像素級直出」與小車車型支援，音效直接沿用 MarkPlay 現有的通用 3D 空間音場（暫不做耗時的專車 `.pmg` 3D 喇叭精準座標，後續若有主力愛車想精調再單獨補做）。

### 4.1 美卡 11 款原廠卡車中控螢幕全開
- 批次掃描本機 ATS `.scs` 檔案，收集既有 `ATS_TRUCKS` 11 款卡車（Volvo VNL 2018／2025、VNR Electric、Freightliner Cascadia 2019／2024、Kenworth T680 2022、Western Star 57X／49X、Mack Anthem／Pinnacle、Peterbilt 579）的 `gps_path` 腳本、貼圖尺寸與資訊列範圍。
- 於 `crates/shared/src/lib.rs`、`crates/setup/src/trucks.rs`、`crates/setup/src/game_mod.rs` 與 `crates/plugin/src/screens.rs` 補上各車型的 `ScreenLayout`，解除目前只能用平板的限制，實現原廠中控螢幕直出（保留倒車顯影疊層）。

### 4.2 美卡小車（Road Trip DLC / `car` 車型）支援
- 擴充 `crates/setup/src/trucks.rs` 的 `Source`（比照歐卡巴士 DLC `Source::Bus` 新增 `Source::Car` 讀取 `def/vehicle/car/<id>/data.sii`）。
- 支援小車原廠中控螢幕直出；無內建大螢幕的小車則補上專屬平板掛架相容。

### 4.3 進階選配（選做）
- 未來若想將特定主力美卡卡車／小車升級為與原版 Scania S／DAF XG 同等級的專車 3D 喇叭座標（從 `.pmg` 讀取門板／A 柱／車頂分頻點與延遲），再逐台補寫至 `crates/host/src/speakers.rs`。

---

## 5. 明確不在範圍內的項目（Non-Goals）

- ❌ 不重製一般卡車的額外 3D 倒車鏡頭渲染（保留原版 Coaches DLC 相容即可）。
- ❌ 不在你的本機安裝 Rust、Node.js 等大型開發工具（僅使用 GitHub Actions 雲端編譯）。
- ❌ 不在專案中內附 SCS 遊戲本體素材或第三方車廠商標 Logo。

---

## 6. 驗收檢查清單（Phase 1 完成標準）

- [x] GitHub Actions `windows-latest` 綠燈通過並產出可安裝的 MarkPlay NSIS `.exe`
- [x] 同一個 MarkPlay 程式可分別偵測並安裝至本機 ETS2（1.62）與 ATS
- [x] 車機開機顯示新 MarkPlay 圖示與 `MarkPlay` 字樣，且不會觸發原版自動更新
- [x] 「工作資訊」與「車輛資訊」App 可正常開啟並即時顯示完整遙測數據，首頁卡片可獨立開關與點擊跳轉
- [x] Spotify 可直接於車機內點開 Podcast 節目與有聲書並播放，無須手機連線
- [x] 「行駛時自動展開地圖」與「依車速自動縮放」皆可於設定獨立開關
- [x] 主畫面可開啟 Twitch 觀看實況，音訊、聊天室、30 語系自動匹配與暫停行為正常
- [x] TruckersMP 連線時地圖可依設定開關顯示其他玩家名稱
