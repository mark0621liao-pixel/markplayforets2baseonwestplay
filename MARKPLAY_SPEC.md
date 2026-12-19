# MarkPlay 車機系統開發規格書

> **專案定位**：以 GPLv3 開源 `WestPlay v2.4.1` 為底層架構，強化行車電腦、工作面板與串流影音體驗，打造專為 ETS2／ATS 設計的個人化車機系統 **MarkPlay**。

---

## 1. 專案基本資訊與原則

| 項目 | 規格 |
| --- | --- |
| **產品名稱** | **MarkPlay**（保留 GPL-3.0-or-later 授權與 `Based on WestPlay v2.4.1` 來源聲明） |
| **支援遊戲** | **Euro Truck Simulator 2（1.61 / 1.62）** 與 **American Truck Simulator（1.61 / 1.62）**<br>維持同一個伴生應用程式，分別獨立偵測、安裝插件／螢幕模組與建立地圖 |
| **GitHub 儲存庫** | https://github.com/markliao9453-pixelneon/markplayforets2baseonwestplay |
| **已就緒視覺資產** | MarkPlay 主圖示（款式一：CarPlay 深灰立體圓角方塊＋電光藍青色漸層立體 M），已去背寫入 `ui/public/markplay.png` 與 `app/icons/` 全套 `.png`／`.ico` |
| **建置與發版流程** | 透過 **GitHub Actions（`windows-latest`）** 雲端自動測試、編譯並封裝 Windows NSIS 安裝包（`.exe`） |
| **倒車顯影原則** | 維持原版 WestPlay 行為（保留 Coaches DLC 原生倒車鏡頭自動讓位，不另做額外 3D 攝影機） |

---

## 2. Phase 1：MarkPlay 1.0 核心版本（全公開接口、穩定優先）

### 2.1 品牌重塑與更新隔離
- **開機動畫**（`ui/src/cabin/boot/BootScreen.tsx`）：開機圖示改用 `markplay.png`，展開文字改為 `MarkPlay`（不另行內建車廠品牌 Logo 圖片）。
- **應用程式與安裝包**（`app/tauri.conf.json`、`app/tauri.release.conf.json`、伴生頁面文案）：產品名稱、視窗標題、安裝檔名稱與介面字樣全面改為 `MarkPlay`；保留 `LICENSE` 與第三方授權宣告。
- **更新隔離**：將自動更新端點替換為 MarkPlay 獨立簽章來源，與上游 `enes-less/WestPlay` 更新頻道隔離，避免跨分支覆蓋。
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

## 4. Phase 3：美卡（ATS）原廠中控螢幕、小車（Road Trip DLC）與大空間多聲道音響支援

> 原則：透過專案內建 `westplay-mapdata`（`.scs`／`.sii`／`.pmd`／`.pmg`）解析各車型 `gps_path`、螢幕 UV 裁切範圍與長寬比，全面打通美卡卡車與小車的原廠中控螢幕、平板掛點與美卡專屬多聲道空間音場。

### 4.1 美卡官方卡車原廠中控螢幕（已盤點 17 款 DLC 車型）
- **專屬中控車機腳本（8 款，優先支援高畫質直出，並保留倒車顯影疊層）**：
  - `1024×512` 原生高解析（5 款）：
    - Freightliner Cascadia 2019（ICC5：`ui/dashboard/freightliner_cascadia_icc5_gps.sii`）
    - Freightliner Cascadia 2024（`ui/dashboard/freightliner_cascadia_2024_gps.sii`）
    - Kenworth T680 2022（`ui/dashboard/kenworth_t680_2022_gps.sii`）
    - Volvo VNL 2025（`ui/dashboard/volvo_vnl2025_gps.sii`）
    - Western Star 57X（`ui/dashboard/westernstar_57x_gps.sii`）
  - `512×512`（1 款）：Western Star 5700XE（`ui/dashboard/westernstar_5700xe_gps.sii`）
  - `512×256`（2 款，比照歐卡巴士拉升 `gps_drawable_size` 至 `1024×512`）：
    - Volvo VNL 2018（`ui/dashboard/volvo_vnl2018_gps.sii`）
    - Volvo VNR Electric（`ui/dashboard/volvo_vnr_e_gps.sii`）
- **公版 `/ui/gps.sii` 車型（9 款＋舊內裝）**：
  - International 9900i／LoneStar／LT、Kenworth T680／W900、Mack Anthem／Pinnacle、Peterbilt 389／579、Volvo VNL、Western Star 49X（與 Cascadia 2019 舊內裝），比照歐卡 Scania 7" 依 `.pmg` 螢幕 UV 裁切範圍支援並拉高解析度。
- 於 `crates/shared/screen_layouts.txt`、`crates/shared/src/lib.rs`、`crates/setup/src/trucks.rs`、`crates/setup/src/game_mod.rs` 與 `crates/plugin/src/screens.rs` 補齊各車型 `ScreenLayout` 與 `ShownPart`。

### 4.2 美卡小車（Road Trip DLC / `def/vehicle/car/`）與無紅點掛載支援
- **車型目錄擴充**：於 `crates/setup/src/trucks.rs` 新增 `Source::Car`（讀取 `def/vehicle/car/<id>/data.sii`），並於 `crates/setup/src/tablet.rs` 同步掃描 `def/vehicle/car/`。
- **已盤點 Ford DLC（`dlc_rt_ford.scs`）4 款車型規劃**：
  - **2023 Ford F-150（`car/ford.f150_23`）**：接管原廠 `1280×800`（畫布 `1024×512`）大中控螢幕 `ui/dashboard/ford_f150_gps_23.sii`，保留 `parking1`／`parking2` 倒車顯影群組。
  - **2024 Ford Bronco（`car/ford.bronco_24`）**：接管原廠 `1280×800`（畫布 `1024×512`）大中控螢幕 `ui/dashboard/ford_bronco_gps_24.sii`，保留 `parking1` 倒車顯影群組。
  - **2006 Crown Victoria（`car/ford.victoria_06`）**：具公版 `/ui/gps.sii`（儀表 `ford_victoria_06.sii` 僅 256×256 里程小窗，不適合塞車機），改以外掛平板為主。
  - **1967 Mustang（`car/ford.mustang_67`）**：無原廠中控與數位儀表（純指針），以外掛平板為主。
- **解決小車無 `set_dashbrd` 小紅點問題**：
  - 4 款福特小車均具備 `toyhang`（後照鏡吊飾）與 `set_lglass`（前擋風玻璃吸盤槽）。除擴充 `tablet.rs` 支援 `car/` 的 `toyhang` 外，規劃新增支援 **`set_lglass` 前擋吸盤支架**，讓沒有中控紅點槽的小車（如 1967 Mustang、Crown Victoria 及未來其他 Road Trip 小車）都能穩固安裝 MarkPlay 平板。
  - **方向盤後方數位儀表方案（選配）**：針對未來若出現「無中控螢幕、無小紅點，但具備大型數位儀表（`dashboard_path`）」的小車，可透過修補 `dashboard_path` 疊加 MarkPlay 圖層（保留快速鍵切換，避免遮蔽時速與油量）。

### 4.3 美卡大空間多聲道音響系統（較歐卡增加揚聲器配置）
- **設計理念**：美卡長頭臥鋪駕駛室（Sleeper Cab）縱深與容積遠大於歐卡平頭車（歐卡現有 Scania S 為 6 顆、DAF XG 為 7 顆），因此在 `crates/host/src/speakers.rs` 為美卡規劃**更多單體、更具空間包圍感的多聲道車內音響配置（8～12 顆喇叭＋臥鋪環繞＋獨立重低音）**：
  - **前場三音路（6 顆）**：左右門板中低音（Mid-bass）＋ 左右 A 柱／儀表台高音（Tweeter）＋ 左右前頂棚／儀表上緣中音（Midrange），精準分頻不互搶人聲。
  - **中置人聲補償（1 顆）**：中控台中央中置喇叭（Center fill），修正主駕偏左坐姿造成的音場偏移。
  - **後場與臥鋪環繞（2～4 顆，配置 `delay` 延遲毫秒）**：B 柱後方與臥鋪兩側／後牆環繞單體（Sleeper Surround），利用適當延遲維持前場定位，同時展現美卡大座艙獨有的寬廣環繞感。
  - **獨立重低音箱（1～2 顆，Subwoofer）**：座椅下方／臥鋪床底低音單體（80 Hz 以下低頻分頻），強化美卡長途巡航的低頻厚度。
- **實作順序**：
  1. 先建立「**美卡長頭大臥鋪多聲道通用音場**」（10～12 顆配置）與「**美卡小車／皮卡緊湊座艙多聲道音場**」（如 F-150／Bronco 8 顆四門＋高音＋中置＋重低音），讓所有美卡車款上線即享有超越歐卡的立體包圍感。
  2. 後續再針對主力美卡（如 Volvo VNL 2025、Cascadia 2024、Kenworth T680 2022、Ford F-150 等）依實車座艙尺寸與 `.pmg` 結構逐台精調各單體 3D 座標與分頻。

### 4.4 輕量化自動收尾與非地圖 MOD／DLC 防重製
- **遊戲關閉後閒置自動退出（模式 B — 輕量化省記憶體）**：
  - 於伴生視窗「設定」頁新增「遊戲關閉後自動退出」選項（`關閉` / `5 分鐘` / `10 分鐘` / `15 分鐘` / `30 分鐘`）。
  - **觸發邏輯（模式 B）**：僅在偵測到 ETS2／ATS（`westplay_setup::game::running()`）**曾經啟動過、隨後關閉**之後才開始倒數；剛開啟 MarkPlay 尚未開遊戲、或正在調整設定時絕不誤關。
  - **防誤關保護**：符合以下任一條件即歸零或暫停計時——遊戲重新啟動、正在建置地圖、正在檢查／下載更新、伴生視窗位於前景操作中或處於首次設定引導頁。倒數屆滿後安全呼叫 `app.exit(0)`，將伴生視窗與所有 WebView2 子程序（及背景 IMAP 輪詢）一次收乾淨，RAM 歸零。
  - 延續輕量化設計理念，不預設常駐系統匣，避免背景長期佔用記憶體。
- **非地圖 MOD 與非地圖 DLC 不再觸發地圖重製**：
  - **DLC 篩選**（`crates/setup/src/map.rs`）：`source()` 的 `"dlcs"` 改為僅納入實際影響地圖的擴充包（複用 `crates/setup/src/dlc.rs` 之 `dlc.map` 篩選），新增／移除塗裝、輪胎、內裝配件或車頭 DLC 不再觸發地圖重建。
  - **MOD 精準判定**（`crates/setup/src/profiles.rs`）：收緊 `map_content()` 規則，排除僅攜帶 `def/country/`（AI 車流設定）或 `def/company/`（貨櫃貨物設定）的卡車／拖車／AI 車 MOD，並避免未含地圖特徵的鎖檔車包被 `hidden` 誤判為地圖 MOD。

---

## 5. Phase 4：MarkPlay 神盾測速與道路預警系統（多語系語音＋警示音）

> 定位：結合 MarkPlay 自建地圖資料（相容 ETS2／ATS 原版、ProMods、日本地圖等第三方 Mod）與官方 Telemetry SDK，打造內建於車機、不依賴外部工具且不怕遊戲改版失效的「神盾級」道路預警系統。

### 5.1 地圖預警資料擷取（`crates/mapdata`）
- **固定測速照相點**：擴充 `crates/mapdata/src/sector.rs`（`read_trigger`）與相關物件解析，從 `.base`／`.aux` 區塊中收錄固定測速照相 Trigger／模型座標與生效方向，一併匯出至車機地圖資料（跨原版與第三方地圖 Mod 自動生效）。
- **既有設施整合**：直接複用 `crates/mapdata/src/area.rs` 已解析之 **美卡地磅站（`WeighStation`）**、**收費站（`Toll`）** 與 **邊境檢查站（`Border`）** 座標。
- **選配項目**：紅綠燈路口（`semaphore`）闖紅燈提醒、區間測速成對點平均車速計算、導航前方速限驟降偵測（如 90 → 50 進城／下交流道前提醒）。
- **已知邊界**：僅針對地圖固定點與官方 SDK 限速，不包含隨機巡邏的動態 AI 警車（避免高維護成本之 AI 車流記憶體逆向）。

### 5.2 車機預警邏輯、視覺浮窗與多語音播報（`ui/src/cabin/`）
- **沿路線／行車方向前方掃描**：依車頭朝向與導航路線向前掃描 300m～1km（可調距離），只針對前方同向路段的照相點與設施觸發，避免對向車道誤報。
- **視覺呈現**：
  - 地圖圖層顯示醒目測速照相機／地磅站／收費站預警標記。
  - 接近目標時於車機頂部／側邊彈出神盾風格倒數浮窗（距離倒數、路段限速、目前車速、超速紅框警示），通過後自動收合。
- **多語系語音＋通用警示音雙軌引擎**：
  - **動態多語語音（Web Speech API）**：支援繁中、簡中、日、英、韓、德、法等多國語言，預設自動跟隨車機語系（亦可獨立選擇播報語言），動態唸出精準距離與速限，不增加安裝包體積。
  - **跨語言神盾經典警示音（Web Audio 即時合成）**：不依賴系統語音包 100% 必響——速限內接近輕「叮咚」、超速隨距離逼近加快「逼逼逼」、通過播放解除提示音；若電腦未安裝對應語音包則無縫降級為「警示音＋多語浮窗」。
  - **進階選配**：支援讀取本機自訂語音包資料夾（`.mp3`／`.wav`）。
- **設定頁客製選項**：獨立開關（固定測速／地磅站／收費站／即時超速）、預警距離（300m／500m／800m）、超速容許值（+0／+5／+10 km/h）、提醒模式（語音＋警示音／僅警示音／僅視覺）。

---

## 6. 明確不在範圍內的項目（Non-Goals）

- ❌ 不重製一般卡車的額外 3D 倒車鏡頭渲染（保留原版 Coaches DLC 相容即可）。
- ❌ 不依賴本機手動封裝發版，主要編譯、簽章與打包流程皆交由 GitHub Actions 雲端自動執行。
- ❌ 不在專案中內附 SCS 遊戲本體素材或第三方車廠商標 Logo。

---

## 7. 驗收檢查清單（Phase 1 完成標準）

- [x] GitHub Actions `windows-latest` 綠燈通過並產出可安裝的 MarkPlay NSIS `.exe`
- [x] 同一個 MarkPlay 程式可分別偵測並安裝至本機 ETS2（1.62）與 ATS
- [x] 車機開機顯示新 MarkPlay 圖示與 `MarkPlay` 字樣，且不會觸發原版自動更新
- [x] 「工作資訊」與「車輛資訊」App 可正常開啟並即時顯示完整遙測數據，首頁卡片可獨立開關與點擊跳轉
- [x] Spotify 可直接於車機內點開 Podcast 節目與有聲書並播放，無須手機連線
- [x] 「行駛時自動展開地圖」與「依車速自動縮放」皆可於設定獨立開關
- [x] 主畫面可開啟 Twitch 觀看實況，音訊、聊天室、30 語系自動匹配與暫停行為正常
- [x] TruckersMP 連線時地圖可依設定開關顯示其他玩家名稱

---

## 8. 已修正項目紀錄（Resolved in v2.5.7）

### 8.1 螢幕亮度會亂跑 ＋ 遊戲外誤觸 4／5 改亮度（✅ 已於 v2.5.7 修正）
- **現象**：使用過程中車機螢幕亮度會亂跑；實測在**切出遊戲視窗（外部視窗）**時按鍵盤上的 `4`、`5`，竟然會直接改動 MarkPlay 亮度設定。
- **已確認根因**：
  1. **`game_shown()` 未檢查視窗焦點**（`crates/plugin/src/d3d.rs:837-841`）：`game_shown()` 只判斷 `IsWindowVisible && !IsIconic`，**完全沒有檢查 `GetForegroundWindow()`**。在無邊框全螢幕、視窗化或雙螢幕情境下，即使切到桌面／瀏覽器／Discord，遊戲視窗仍屬可見且未最小化，導致 `game_shown()` 持續回傳 `true`。
  2. **全域輪詢 `GetAsyncKeyState` + 聯運切視窗不暫停**（`crates/plugin/src/keybinds.rs:34-76`、`crates/plugin/src/input.rs:648-695`）：
     - `input::on_frame()` 與 `keybinds::on_frame()` 皆直接呼叫 OS 全域的 `GetAsyncKeyState`，不判斷焦點。
     - 玩家按 `Alt+Tab` 切出遊戲時，若處於切換模式（Toggle）還會順手把 `TOGGLED` 翻成開啟；加上 Convoy／TMP 聯運切視窗時遊戲不會暫停（`telemetry::paused() == false`），之後在遊戲外按到 `4`／`5`（甚至 `1`~`3`）就直接觸發亮度（與音量）調整。
  3. **打字時未擋互動鍵組合**（`crates/plugin/src/keybinds.rs:126-128`）：`counts(with_interaction_key)` 在 `with_interaction_key == true` 分支漏了 `!typing::typing()`，在車機輸入框打字時按 `4`／`5` 也會改到亮度。
  4. **次要項目（併查）**：`SettingsApp.tsx` 的 `BrightnessSlider` 上下捲動誤觸，以及 `capture.rs`／`brightness.rs` 管線重建與 `light == 1.0` 邊界一致性。
- **規劃修正方向**：
  - **新增前景焦點判斷（相容 Lossless Scaling）**：在 `d3d.rs` 新增輸入專用的前景檢查（`GetForegroundWindow() == game_window`，僅對 Lossless Scaling 這類已知透明縮放覆蓋層放行，其餘外部視窗一律視為失焦）。
  - **失焦自動歸零狀態**：當遊戲失焦時，`input::on_frame()` 立刻關閉 `TOGGLED` 並重置 `WAS_DOWN`／`HELD`；`keybinds::on_frame()` 必須在遊戲聚焦時才計數。
  - **防 `Alt+Tab` 誤切 Toggle**：互動鍵為 `Alt` 且同時按下 `Tab`（或視窗隨即失焦）時不切換 `TOGGLED`。
  - **補上 `!typing::typing()` 與解綁選項**：`counts()` 無論是否搭配互動鍵都排除打字中，並檢視伴生 App 是否讓亮度快捷鍵可單獨設為「無綁定」；另同步改善 `BrightnessSlider` 拖曳門檻。

### 8.2 快捷鍵偶爾偵測不到，且與遊戲切換視角鍵（`1`~`5`）衝突（✅ 已於 v2.5.7 修正）
- **現象**：在遊戲內按 MarkPlay 快捷鍵（預設 `Alt + 1~5`）時，偶爾沒有反應，同時按鍵會漏進遊戲觸發 ETS2／ATS 的切換視角（`1`~`5`）。
- **已確認根因**：
  1. **每幀輪詢漏接快按（偵測不到）**（`crates/plugin/src/keybinds.rs:55-74`）：`keybinds::on_frame()` 只在每幀 `Present` 呼叫一次 `GetAsyncKeyState(key) & 0x8000`；若按鍵按下到放開的時間短於單幀間隔（或遇卡頓），`on_frame()` 兩幀都看到「未按下」，就會完全漏接，但遊戲的緩衝事件（`GetDeviceData` / `WM_KEYDOWN`）卻收到了該次點擊。
  2. **延遲判定導致放開 `Alt` 時漏攔截（切到視角）**（`crates/plugin/src/input.rs:452-485`、`crates/plugin/src/keyboard.rs:142-148`）：
     - `dik_taken()` 與 `take_message()` 是在遊戲「取出事件當下」才去查 `counts_now()`（也就是當下 `Alt` 是否按著）。若玩家快按 `Alt+1~5` 後 `Alt` 比遊戲下一次 `GetDeviceData` 早幾毫秒放開，取出緩衝事件時 `interaction_active()` 已經變 `false`，事件直接放行給遊戲切視角。
  3. **`GetDeviceState` 與 `GetDeviceData` 共用 `DIK_TAKEN` 互相覆寫**（`crates/plugin/src/input.rs:358, 462, 476-485`）：兩處共用同一個 `DIK_TAKEN` 陣列；只要 `GetDeviceState` 先看到按鍵已放開，就會執行 `ours.swap(false)` 把標記清掉，緊接著 `GetDeviceData` 讀到佇列裡殘留的事件時就不再攔截。
  4. **預設鍵位衝突與 `WM_CHAR` 遺漏**：預設 `1`~`5` 正好全撞 ETS2／ATS 核心視角鍵；另 `keyboard.rs:143` 攔截快捷鍵時未同步吞掉對應的 `WM_CHAR`／`WM_SYSCHAR`。
- **規劃修正方向**：
  - **事件驅動攔截與觸發合一**：改在低延遲輸入事件入口（`WM_KEYDOWN`／`WM_SYSKEYDOWN` 與 DirectInput 緩衝事件，或搭配 `WH_KEYBOARD_LL`／即時鍵盤狀態記錄互動鍵時間窗）**第一時間**記錄「該次按下屬於 MarkPlay 快捷鍵」，同步完成「攔截給遊戲」與「計數給宿主」，不再依賴每幀 `Present` 才用 `GetAsyncKeyState` 猜測，徹底消除快按漏接與搶拍。
  - **互動鍵短暫釋放寬限（Grace Window）＋ 分離 Immediate／Buffered 狀態**：記錄互動鍵剛放開的極短時間戳（例如 ~50–80ms）供已入列的緩衝按鍵判斷，並讓 `GetDeviceState` 與 `GetDeviceData` 各自追蹤獨立攔截旗標，不再互相提前清除 `DIK_TAKEN`；同時一併攔截被吃掉按鍵衍生的 `WM_CHAR`／`WM_SYSCHAR`。
  - **確認預設鍵位／掃描碼對應**：核對數字列掃描碼（`DIK_1`..`DIK_5`）與非美式／中文輸入法狀態下的 `MapVirtualKeyW` 映射，避免輸入法開啟時攔截失效。

### 8.3 倒車時地圖箭頭會跟隨移動方向，而非指向車頭（✅ 已於 v2.5.7 修正）
- **現象**：倒車時地圖上的車輛方向箭頭會掉頭指向移動方向（車尾方向），而不是持續指向車頭朝向。
- **初步排查與根因**：
  1. **Convoy 聯運隊友（已確認）**：`crates/plugin/src/convoy.rs` 目前透過相鄰座標差分 `(dx, dz)` 計算 `velocity_heading(dx, dz)`，因此隊友倒車時箭頭必然反轉 180° 指向倒車移動方向，且靜止時可能維持初始朝向。
  2. **TruckersMP 遠端 Feed 玩家（已確認）**：`ui/src/cabin/maps/truckersmpFeed.ts` 的 `readFeed()` 雖已解析伺服器回傳的 `Heading`，但 `withRead()` 儲存 `Sample` 時未保留 `heading`；`ui/src/cabin/maps/liveMap.ts`（`syncPlayers`）退而改用 `trackAt(t)` 與 `trackAt(t - 0.5)` 的位移向量 `Math.atan2(-dx, -dz)` 算朝向，導致遠端玩家倒車時箭頭反向、靜止時歸零指北。
  3. **本車箭頭（待實測確認）**：`ui/src/cabin/maps/liveMap.ts`（`updateCamera`）目前使用官方遙測 `truck.heading` 轉 `bearingOf(truck.heading)`，理論上跟隨車體朝向；修正時一併實測確認倒車時本車箭頭與鏡頭跟隨（`dampBearing`／`snapToRoute`）有無異常。
- **規劃修正方向**：
  - **TruckersMP 遠端玩家**：在 `truckersmpFeed.ts` 的 `Sample` 保留 API 提供的真實車頭 `heading` 並做短弧插值（`trackAt` 同步回傳插值後的 `heading`），取代 `liveMap.ts` 內的位移向量推算；靜止時也能保持正確車頭方向。
  - **Convoy 聯運隊友**：遵循 `.agents/rules/convoy-maintenance.md`，從 `player_ptr`／`unit_ptr` 記憶體結構中定位並讀取卡車真實旋轉四元數或 yaw 偏移（比照 `crates/plugin/src/truckersmp.rs` 的 `heading_of()` 轉換），直接取得車頭朝向；若某偏移不可用時再做低速／180° 反轉防抖降級。
  - **本車驗證**：確認 `crates/plugin/src/telemetry.rs` 讀取的 `truck.world.placement.orientation.heading` 與前端 `liveMap.ts` 在倒車檔（`gear < 0`）下的箭頭與鏡頭表現。

### 8.4 車機打字／輸入時按鍵漏進遊戲（全路徑健檢清單）（✅ 已於 v2.5.7 修正）
- **已確認 6 項根因**：
  1. **`WM_CHAR` 拿 UTF-16 字元碼去比對虛擬鍵碼 `stays_the_games()`（高嚴重度）**（`crates/plugin/src/keyboard.rs:127-133`）：`WM_CHAR`／`WM_SYSCHAR` 的 `wParam` 是字元碼而非 VK 碼，但程式拿它去比對 `VK_F1..=VK_F24`（`0x70..=0x87`）、`VK_LWIN..=VK_APPS`（`0x5B..=0x5D`）與 `VK_SNAPSHOT`（`0x2C`），導致小寫字母 **`p`～`z`**、**`[`、`\`、`]`**、**`,`（逗號）** 的 `WM_CHAR` 被誤判為遊戲保留鍵而直接放行。
  2. **打字結束瞬間（`Enter`／`Esc`／車輛滑動）未吞掉「已按下尚未放開的按鍵」**（`crates/plugin/src/keyboard.rs:126-152`、`crates/plugin/src/input.rs:351-361, 452-466`）：滑鼠有 `GAME_HELD`、快捷鍵有 `DIK_TAKEN`，唯獨打字完全沒有「已攔截按下、必須吞到放開（`KEYUP`）」的追蹤表；按下 `Enter`／`Esc` 送出後下一幀 `typing()` 變 `false`，幾毫秒後的按鍵放開或尚未鬆開的字鍵直接漏給遊戲（例如按 `Esc` 關閉搜尋框同時彈出遊戲暫停選單）。
  3. **微溜坡（`> 1.0 km/h`）立刻解除鍵盤鎖定且不會恢復**（`crates/plugin/src/typing.rs:23, 60-73`）：只要車速略超 `1.0 km/h`（沒拉手煞微滑、聯運輕碰），`Gate` 立即把 `TYPING` 切為 `Paused`，玩家未察覺繼續打字時整串字直接觸發遊戲按鍵（熄火、關燈、油門、開地圖等）。
  4. **未攔截輸入法（IME）訊息、Raw Input 鍵盤與 `GetKeyboardState`**（`crates/plugin/src/keyboard.rs:40-45, 128-139`、`crates/plugin/src/typing.rs:124-131`）：只攔 `WM_KEYDOWN/UP/CHAR/DEADCHAR`，漏攔 `WM_IME_*`（如 `WM_IME_CHAR`／`WM_IME_COMPOSITION`）與 `WM_INPUT`（Raw Input）及批次讀取的 `GetKeyboardState`；中文注音等 IME 組字期間 `VK_PROCESSKEY` 與 IME 訊息可能漏進遊戲或失效。
  5. **點擊輸入框首 1～2 幀同步延遲與內嵌網頁焦點漏報**（`ui/src/cabin/state/store.ts:644`、`crates/host/src/lib.rs:1181`、`crates/plugin/src/telemetry.rs:337`）：點下輸入框需經過 UI → Host → SharedMemory → 下一幀 `telemetry::update()` 才開鎖，手快先打的第 1～2 個字會漏進遊戲；另 YouTube／Twitch／Safari 內嵌網頁中未觸發 `useKeyboard` 焦點回報的輸入框（如部分聊天室／iframe）不會切換 `selection`，整段打字全數漏進遊戲。
  6. **DirectInput 鍵盤佇列查詢漏判 `typing` 狀態**（`crates/plugin/src/input.rs:420-424`）：`on_device_data` 在 `data.is_null()`（遊戲查詢緩衝事件筆數）時僅檢查 `if interacting`、未檢查 `typing::typing()`，加上與 8.2 共用的 `DIK_TAKEN` 競態問題，造成鍵盤事件外洩。
- **規劃修正方向**：
  - **修正 `WM_CHAR` 判斷**：`WM_CHAR`／`WM_SYSCHAR`／`WM_DEADCHAR`／`WM_SYSDEADCHAR` 在 `typing()` 期間一律直接攔截，不再拿字元碼去呼叫 `stays_the_games()`。
  - **新增 `TYPING_HELD`（VK 與 DIK 雙追蹤表）**：凡是在打字期間被攔截按下（`KEYDOWN`）的按鍵，即使下一毫秒 `typing()` 關閉（按 `Enter`／`Esc` 或停止打字），仍必須持續吞掉該鍵直到真正放開（`KEYUP`），徹底消除 `Esc` 彈出暫停選單與殘鍵漏出。
  - **強化狀態同步與防溜坡誤解鎖**：在 `keyboard.rs`／`input.rs` 檢查打字狀態時直接併讀 `bridge.typing.selection`（或加速更新週期）縮短首字延遲；拉高或加上短暫防抖（如 `2.5 km/h` 持續 0.3s）並在解除打字時於螢幕明確提示；補檢內嵌瀏覽器（Safari／Twitch／YouTube）輸入框焦點通報。
  - **補齊 `WM_IME_*`、`GetKeyboardState` 攔截與 DirectInput `data.is_null()` 檢查**：避免中文輸入法與不同鍵盤讀取路徑漏鍵，並與 8.2 同步拆分 `GetDeviceState`／`GetDeviceData` 的攔截狀態。

---

## 9. 日後更新排程

### 9.1 自動偵測並加入新遊戲／DLC／Mod 車輛（Auto-Discovery）
- **目標**：日後遊戲推出新 DLC（例如新 Road Trip 小車包、新卡車／巴士）或玩家安裝新車款 Mod 時，不需每次手動補寫固定車型清單，即可自動納入 MarkPlay 車機與平板掛點支援。
- **規劃方向**：
  - **自動掃描 `def/vehicle/{truck,bus,car}/*`**：透過 `westplay-mapdata` 於設定／建置 Mod 階段掃描玩家已安裝的 `.scs` 與 Mod 檔，自動辨識新車款 ID、讀取 `interior/*.sii`／`computers.sui` 的 `gps_path` 與 `gps_drawable_size`。
  - **自動量測螢幕尺寸與動態版面註冊**：從對應 `.pmd`／`.pmg` 擷取 `gps.tobj` 螢幕面積（長寬比、UV 裁切範圍）並自動套用自適應 `page_height`／縮放；若該車型無原廠螢幕，則自動依其 `accessory` 掛點（`toyhang`／`set_lglass`／`set_dashbrd`）掛載 WestPlay 平板與預設車內音響配置。

### 9.2 地圖放大時比例尺上限調大
- **目標**：讓導航／地圖畫面在手動或自動放大時，最大縮放比例尺可以再放得更大，方便在市區路口、交流道或調車時看清細節。
- **規劃方向**：檢視並調高地圖相機縮放上限（`ui/src/cabin/maps/camera.ts` 與 MapLibre 圖層 `maxZoom` 設定），確保道路細節與車輛／隊友圖示在高倍率下仍保持清晰。

### 9.3 日本地圖（Project Japan）海陸多邊形／圖磚破圖修正
- **現象**：行駛日本地圖（如沿海或高架／交流道周邊）時，地圖畫面偶爾出現方塊狀藍色水域蓋過陸地或道路切邊錯位的破圖現象。
- **規劃方向**：排查 `crates/mapdata/src/sea.rs`、`terrain.rs` 與向量圖磚（`tiles.rs`）在大型獨立地圖 Mod（如 Project Japan 非標準投影／邊界、海岸線或海面遮罩格網）下的判定與多邊形裁切，修正海陸邊界與圖層疊序。

### 9.4 Apple Music 試聽無聲與電台網頁備援排查
- **現象**：無完整訂閱進行試聽（90 秒預覽）時沒有聲音；部分類型電台在網頁備援模式下仍無法正常播放。
- **規劃方向**：
  - 修正 `crates/host/src/cab_sound.js` 對跨網域且未帶 CORS 的 `<audio>` 呼叫 `createMediaElementSource()` 導致 WebView2 強制靜音的問題（偵測跨網域試聽流時改為維持原音輸出）。
  - 依實機日誌排查 `crates/host/src/apple_music.js` 的 `playStationViaWeb`（包含 Shadow DOM 播放鈕選取與 Apple 網頁端權限／串流狀態）。

### 9.5 活動限定獨立地圖（Winterland／萬聖節等）支援
- **現象**：進入 World of Trucks 聖誕活動（`Snowy Peaks, Winterland`）或萬聖節活動（Halloween／Brackenreach）等獨立活動地圖時，車機地圖僅顯示遙測導航路線與本車箭頭，底圖完全空白（藍色海域）。
- **規劃方向**：
  - 偵測並一併建置活動 DLC 的獨立地圖檔（如 `map/winterland.mbd`、萬聖節活動 `.mbd`），並在玩家座標超出主地圖或進入活動地圖時動態切換對應地圖圖磚與投影設定。
