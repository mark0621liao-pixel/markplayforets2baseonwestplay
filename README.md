<div align="center">
  <img src="ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>專為 Euro Truck Simulator 2 與 American Truck Simulator 打造的個人化車機系統</strong></p>
  <p>整合即時導航地圖、工作與車輛行車電腦、Spotify（含 Podcast／有聲書）、原生 Twitch 實況、無廣告串流與多人聯運玩家標註。</p>
  <p>
    <a href="https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe">
      <img alt="Download Latest MarkPlay-Setup.exe" src="https://img.shields.io/badge/下載最新安裝檔-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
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
- **查看所有版本與更新紀錄**：[GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest)

### 安裝與使用步驟

1. 下載並執行 **`MarkPlay-Setup.exe`** 完成安裝。
2. 啟動 **MarkPlay** 伴生程式，系統會自動偵測本機的 **ETS2 / ATS** 路徑、安裝插件與螢幕模組並建置地圖。
3. 啟動遊戲即可在卡車儀表螢幕使用 MarkPlay；日後發布新版時，伴生程式會透過 **Ed25519 Minisign 數位簽章自動檢查並一鍵更新**，無須重複手動下載安裝。

> **系統需求**：Windows 10 / 11（64-bit）、Microsoft Edge WebView2 Runtime、Euro Truck Simulator 2 或 American Truck Simulator。

---

## 核心特色

### 1. 行車與工作電腦（Job & Vehicle Computer）
- **工作資訊 App（Job Info）**：即時顯示目前接取的貨物、重量、任務市場類型、起訖城市與公司、卡車路線進度條、剩餘距離、燃油預估可達距離、交貨截止時間（相容 World of Trucks 外部合約與遲到紅字警示）、交貨總結、貨損與拖車狀態。
- **遊戲幣別自動同步**：報酬幣別自動讀取遊戲設定（`g_currency`），並可於車機「設定」內手動切換歐元、日圓、美元、台幣等常用幣別。
- **車輛資訊 App（Vehicle Info）**：聚焦於卡車原裝儀表不易一次看全的關鍵狀態——車型／車牌／軸數／總里程、燃油與 AdBlue 液位條、平均油耗與預估續航、引擎／變速箱／車頭／底盤／輪胎／拖車磨損分級（綠／黃／紅）、氣壓／水溫／油溫／油壓／電瓶讀數、輔助系統與異常告警徽章。
- **首頁精簡小工具與自由排版**：首頁 Dashboard 內建精簡版路線進度卡與「車輛狀態卡」（皆可獨立開關），主畫面 App 圖示支援長按拖曳自由調整排序。

### 2. 導航地圖與多人聯運
- **可選式自動放大與縮放**：於伴生程式或車機「設定 › 儀表板」提供兩組獨立開關——「行車時自動展開地圖」與「依車速自動縮放地圖」，可依個人習慣固定縮放倍率與常駐右側卡片。
- **TruckersMP 聯運成員名稱**：整合 TruckersMP Client SDK 與地圖即時資料流，近距離時於其他卡車旁顯示防重疊的玩家名稱標籤，並可一鍵開關。
- **支援原版與模組地圖**：由遊戲本機檔案自動建置地圖（支援 ProMods 等主流地圖模組），並支援路線規劃與停靠點搜尋。

### 3. 影音串流與實況娛樂
- **Spotify 完整支援**：除了音樂播放與歌詞外，原生支援瀏覽與播放 **Podcast 單集**、**有聲書章節**與「**你的單集（Your Episodes）**」。
- **Twitch 原生 CarPlay 介面**：內建專為車機螢幕設計的 Twitch 實況 App，支援登入追蹤列表、繁體中文頻道篩選、側邊即時聊天室、車內 3D 空間音效路由與廣告過濾，並與其他媒體 App 互斥播放及隨遊戲暫停自動靜音。
- **多元音訊與無廣告體驗**：同時內建 YouTube（附廣告過濾）、YouTube Music、Apple Music、本機音樂資料夾播放器與 Safari 瀏覽器。
- **現代化無邊框毛玻璃介面**：桌面伴生程式採用 Windows 11 Acrylic 一體化無邊框毛玻璃外觀。

---

## 雲端編譯（從原始碼建置）

本專案透過 **GitHub Actions（`windows-latest`）** 自動執行前後端測試、Rust 外掛編譯、NSIS 安裝包打包與簽章發布（見 [.github/workflows/build.yml](.github/workflows/build.yml)），無須在本機安裝 Rust 或 Node.js：

1. Fork 本倉庫並開啟 **Actions** 分頁。
2. 執行 **`Build MarkPlay (Windows)`**（或推送 commit 至 `main`），等待完成後即可在 Releases 或 Actions Artifacts 取得 `MarkPlay-Setup.exe`。

---

## 專案結構

```text
├── app/                     # Tauri 桌面伴生應用、自動更新模組與 NSIS 安裝包設定
├── crates/
│   ├── shared/              # 跨行程共享記憶體橋接協定與遙測資料結構
│   ├── plugin/              # SCS Telemetry SDK 1.15 + DirectX + TruckersMP 插件 (DLL)
│   ├── host/                # 離屏 WebView2 宿主、車艙音訊路由與串流腳本
│   ├── mapdata/             # 遊戲地圖檔案解析器
│   ├── maps/                # 獨立地圖建置工具
│   ├── probe/               # DirectX Hook 位址探測器
│   └── setup/               # 遊戲模組安裝與設定檔偵測
├── ui/                      # React + TypeScript + Vite 車機與伴生前端介面
└── .github/workflows/       # Windows 雲端自動測試、簽章與 Release 發布流程
```

---

## 授權與來源標註（License & Attribution）

- **授權條款**：本專案依 **[GNU General Public License v3.0 or later (GPL-3.0-or-later)](LICENSE)** 授權開源釋出。
- **上游來源（Based on WestPlay v2.4.1）**：本專案為開源專案 **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)**（by `enes-less`，採 GPL-3.0-or-later 授權）之衍生改作版本，保留完整 GPLv3 授權條款與原始第三方致謝；原版指向官方倉庫之自動更新端點已替換為 MarkPlay 獨立簽章更新來源，不與原版衝突。
- **第三方元件與授權**：所有內嵌函式庫與演算法參考之授權全文請見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 與 [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)。
