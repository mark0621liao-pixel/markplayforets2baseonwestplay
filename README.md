<div align="center">
  <img src="ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>專為 Euro Truck Simulator 2 與 American Truck Simulator 打造的個人化車機系統</strong></p>
  <p>整合即時導航地圖、工作與車輛行車電腦、Spotify（含 Podcast／有聲書）、原生 Twitch 實況、無廣告串流、通用空間音場與多人聯運玩家標註。</p>

  <p>
    <a href="README.md"><img alt="繁體中文" src="https://img.shields.io/badge/%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-2563EB?style=for-the-badge" /></a>
    <a href="docs/readme/README.zh-CN.md"><img alt="简体中文" src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.en.md"><img alt="English" src="https://img.shields.io/badge/English-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.ja.md"><img alt="日本語" src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.ko.md"><img alt="한국어" src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.es.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.pt-BR.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.pl.md"><img alt="Polski" src="https://img.shields.io/badge/Polski-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.tr.md"><img alt="Türkçe" src="https://img.shields.io/badge/T%C3%BCrk%C3%A7e-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.ru.md"><img alt="Русский" src="https://img.shields.io/badge/%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-334155?style=for-the-badge" /></a>
    <a href="docs/readme/README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-334155?style=for-the-badge" /></a>
  </p>

  <p>
    <a href="https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe">
      <img alt="下載最新 MarkPlay-Setup.exe" src="https://img.shields.io/badge/%E4%B8%8B%E8%BC%89%E6%9C%80%E6%96%B0%E5%AE%89%E8%A3%9D%E6%AA%94-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
    </a>
    <a href="#更新日誌">
      <img alt="更新日誌" src="https://img.shields.io/badge/%E6%9B%B4%E6%96%B0%E6%97%A5%E8%AA%8C-Changelog-10B981?style=for-the-badge" />
    </a>
  </p>
  <p>
    <img alt="Platform: Windows 10/11" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20(x64)-0078D6?style=flat-square" />
    <img alt="Games: ETS2 & ATS" src="https://img.shields.io/badge/ETS2%20%26%20ATS-1.61%20%2F%201.62-0EA5E9?style=flat-square" />
    <a href="https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest"><img alt="Latest Release" src="https://img.shields.io/github/v/release/mark0621liao-pixel/markplayforets2baseonwestplay?style=flat-square&color=10B981" /></a>
    <a href="LICENSE"><img alt="License: GPL-3.0-or-later" src="https://img.shields.io/badge/License-GPL--3.0--or--later-6366F1?style=flat-square" /></a>
  </p>
</div>

---

## 下載與安裝

### 一鍵下載最新版（免登入 GitHub）

- **直接下載安裝程式**：👉 **[MarkPlay-Setup.exe（最新版本）](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe)**
- **查看所有版本與更新紀錄**：[GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest) ｜ [完整 CHANGELOG.md](CHANGELOG.md)

### 安裝與使用步驟

1. 下載並執行 **`MarkPlay-Setup.exe`** 完成安裝。
2. 啟動 **MarkPlay** 伴生程式，系統會自動偵測本機的 **ETS2 / ATS** 路徑、安裝插件與螢幕模組並建置地圖。
3. 啟動遊戲即可在卡車儀表螢幕使用 MarkPlay；日後發布新版時，伴生程式會透過 **Ed25519 Minisign 數位簽章自動檢查並一鍵更新**，無須重複手動下載安裝。

> **系統需求**：Windows 10 / 11（64-bit）、Microsoft Edge WebView2 Runtime、Euro Truck Simulator 2 或 American Truck Simulator。

---

## 核心特色

### 1. 行車與工作電腦（Job & Vehicle Computer）
- **工作資訊 App**：即時顯示貨物、重量、任務市場類型、起訖城市與公司、卡車路線進度條、剩餘距離、燃油預估可達距離、交貨截止時間（相容 World of Trucks 外部合約）、交貨總結、貨損與拖車狀態。
- **遊戲與模組幣別自動偵測**：自動讀取 `def/economy_data.sii`（含 Project Japan 等模組地圖）與設定檔中的幣別、符號與匯率，並可於車機「設定 › 幣別」手動切換歐元、日圓、台幣、美元等。
- **車輛資訊 App**：集中呈現車型／車牌／軸數／總里程、燃油與 AdBlue 液位條、平均油耗與預估續航、各部位磨損分級（綠／黃／紅）、氣壓／水溫／油溫／油壓／電瓶讀數與告警徽章。
- **首頁精簡小工具與自由排版**：首頁內建精簡版路線進度卡與「車輛狀態卡」（可獨立開關）；主畫面 App 圖示支援長按拖曳自由排序、點擊左上角「`−`」隱藏不需要的 App，並隨時透過「`+ 已隱藏`」一鍵還原。
- **動態桌布（Live Wallpapers）**：支援匯入 **MP4／WebM** 影片與動態 **GIF／WebP** 作為車機桌布（附 16:9 建議比例提示），在開啟全螢幕 App 或遊戲暫停時自動休眠暫停播放以節省資源。

### 2. 導航地圖、多人聯運與效能輕量化
- **最高 60 FPS 鎖幀省資源**：車機畫面擷取與地圖渲染皆嚴格限制於 ≤ 60 FPS，大幅降低高更新率螢幕（120 / 144 / 165 / 240 Hz）上的 GPU 負擔。
- **背景閒置自動回收記憶體**：閒置超過 3 分鐘（已隱藏、暫停且非登入中）的背景串流 WebView2 會自動關閉釋放記憶體，同時保留登入狀態，再次點開即自動恢復。
- **可選式自動放大與縮放**：可獨立開關「行車時自動展開地圖」與「依車速自動縮放地圖」。
- **TruckersMP 聯運成員名稱**：於地圖上近距離顯示其他卡車玩家名稱標籤（防重疊、可開關）。

### 3. 影音串流與 3D 車內空間音場
- **通用 3D 車內空間音效**：除了歐卡原廠車型專車喇叭座標與改裝內裝偵測外，所有第三方模組車（如 Fuso、Hino、Isuzu、UD）與 ATS 卡車皆自動享有左右駕對稱 2 音路 HRTF 空間音場（含車外隔音濾波與 3 段 EQ）。
- **Spotify 完整支援**：原生支援音樂、歌詞、**Podcast 單集**、**有聲書章節**與「你的單集」。
- **Twitch 原生 CarPlay 介面**：支援追蹤清單、**全球 30 種直播語系自動匹配**（預設依介面語言顯示在地頻道，找不到時自動回退全球熱門，也可隨時一鍵切換其他語系）、側邊即時聊天室、3D 空間音效與廣告過濾。
- **多元媒體、在地化內容與毛玻璃伴生視窗**：內建 YouTube（自動跟隨介面語言與帳號、附廣告過濾）、YouTube Music、Apple Music（自動對應帳號 Storefront）、本機音樂播放器、Safari（自動傳送目前語系 `Accept-Language`）與 Windows 11 Acrylic 無邊框毛玻璃介面。
- **智慧自動更新與手動檢查**：伴生視窗「設定」與「關於」皆支援一鍵「檢查更新」；更新彈窗僅顯示尚未安裝的新版本並自動對應介面語系（未收錄語系一律以英文顯示），跨版本升級時逐版標註中間所有改動。

---

## 支援語言（程式內建 43 種語系）

MarkPlay 介面與車機系統完整支援與 ETS2／ATS 同步的 **43 種語言**（預設自動跟隨遊戲語言，也可於伴生視窗「設定 › 語言」手動切換）：

> **中文／東亞**：繁體中文、简体中文、日本語、한국어、Tiếng Việt
> **英語／西歐**：English (US)、English (UK)、Deutsch、Français (France)、Français (Canada)、Español (España)、Español (Latinoamérica)、Português (Brasil)、Português (Portugal)、Italiano、Nederlands、Català、Euskara、Galego
> **北歐**：Dansk、Suomi、Norsk、Svenska
> **中歐／東歐／巴爾幹／其他**：Polski、Ślōnsko godka、Čeština、Slovenčina、Magyar、Română、Български、Ελληνικά、Hrvatski、Slovenščina、Srpski (latinica)、Српски (ћирилица)、Македонски、Eesti、Latviešu、Lietuvių、Русский、Українська、Türkçe、ქართული

---

## 更新日誌

> 完整歷史紀錄請見 [CHANGELOG.md](CHANGELOG.md) 或 [GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases)。

### v2.4.10（2026-12-12）
- **Twitch 全球 30 語系自動匹配**：解除過去僅限 5 種語系且預設中文的限制，全面支援 Twitch 官方 30 種直播語言並自動跟隨使用者介面語系（找不到時自動回退全球熱門），確保全球玩家都能順暢收看自己語言的頻道。

### v2.4.9（2026-12-12）
- **設定頁新增「檢查更新」**：於伴生視窗「設定」與「關於」頁面加入手動一鍵檢查更新按鈕與檢查中動畫。
- **CI 編譯加速**：關閉耗時的 Thin LTO（保留符號精簡）、統一以 Release 快取執行測試、快取 NSIS／Minisign 並消除重複建置。

### v2.4.8（2026-12-12）
- **更新日誌精準篩選與英文回退**：嚴格只顯示尚未安裝的新版本並消除開啟瞬間閃爍，未收錄語系一律自動以英文顯示。
- **贊助頁更名**：將「支持我」更名為「支持 WestPlay 創作者」，清楚標明贊助對象為上游原作者。

### v2.4.7（2026-12-12）
- **動態桌布**：支援 MP4／WebM 影片與動態 GIF／WebP 桌布（全螢幕覆蓋或暫停時自動休眠）並補上 16:9 建議比例提示。
- **主畫面移除與還原 App**：長按抖動編輯模式可點左上角「`−`」隱藏不需要的 App，並隨時透過「`+ 已隱藏`」還原。
- **程式減肥與多語系跨版本更新日誌**：精簡釋出符號、移除冗餘依賴與圖檔；內建多語系與跨版本逐版標註更新紀錄。

### v2.4.6（2026-12-12）
- **通用車內空間音場**：新增左右駕對稱 2 音路空間音場（門板 ≤ 2 kHz + A 柱 ≥ 2 kHz），讓 Fuso、日系／第三方模組車與 ATS 卡車全面支援 3D 車艙音效。
- **記憶體自動回收**：閒置超過 3 分鐘的背景影音 WebView2 自動釋放記憶體，保留登入 Cookie 隨點即開。
- **最高 60 FPS 鎖幀**：地圖渲染與擷取全面鎖定 ≤ 60 FPS，減輕高更新率螢幕 GPU 負載。
- **多語系文件**：新增 13 語系 GitHub README 一鍵切換按鈕，並讓 GitHub Release 自動帶入更新日誌。

### v2.4.5（2026-12-12）
- **遊戲與模組幣別自動偵測**：直接從 `def.scs` 與啟用模組解析 `def/economy_data.sii` 幣別、符號與匯率，並同步監聽 `config.cfg`／`config_local.cfg`（含 Steam Cloud）。

### v2.4.4（2026-12-12）
- **公開化與自動更新遷移**：將簽章更新與 Release 合併回主公開倉庫，提供過渡鏡像讓舊版無痛升級，並清理本機路徑與補齊開源授權標註。

### v2.4.3（2026-12-12）
- **無邊框一體化毛玻璃伴生視窗**：移除原生標題列改為無邊框拖曳頂欄（僅保留縮小／關閉）。
- **Twitch 聊天室精準對齊**：修正縮放螢幕開啟聊天室時的縫隙／位移。
- **WoT 外部合約總結修正**：防呆過濾 `u32::MAX` 異常剩餘時間顯示。

### v2.4.2（2026-12-12）
- 修復 Twitch 暫停、追蹤清單、空間音效與底部橫幅；改用 Pathfinder GraphQL 修復 Spotify Podcast／有聲書；修正首頁小卡內距並新增工作幣別切換。

---

## 授權與來源標註（License & Attribution）

- **授權條款**：本專案依 **[GNU General Public License v3.0 or later (GPL-3.0-or-later)](LICENSE)** 授權開源釋出。
- **上游來源（Based on WestPlay v2.4.1）**：本專案衍生自開源專案 **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)**（by `enes-less`，採 GPL-3.0-or-later 授權），保留完整 GPLv3 授權條款與原始第三方致謝；自動更新端點已替換為 MarkPlay 獨立簽章來源。
- **第三方元件授權**：詳見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 與 [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)。
