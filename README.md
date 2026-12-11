<div align="center">
  <img src="ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>專為 Euro Truck Simulator 2 與 American Truck Simulator 打造的個人化車機系統</strong></p>
  <p>整合即時導航地圖、工作與車輛行車電腦、Spotify（含 Podcast／有聲書）、Twitch 實況與多人聯運玩家標註。</p>
  <p>
    <img alt="Platform: Windows 10/11" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20(x64)-0078D6?style=flat-square" />
    <img alt="Games: ETS2 & ATS" src="https://img.shields.io/badge/ETS2%20%26%20ATS-1.61%20%2F%201.62-0EA5E9?style=flat-square" />
    <img alt="Build: GitHub Actions" src="https://img.shields.io/badge/Cloud%20Build-GitHub%20Actions-10B981?style=flat-square" />
    <a href="LICENSE"><img alt="License: GPL-3.0-or-later" src="https://img.shields.io/badge/License-GPL--3.0--or--later-6366F1?style=flat-square" /></a>
  </p>
</div>

---

## 核心特色

### 1. 行車與工作電腦（Job & Vehicle Computer）
- **工作資訊 App（Job Info）**：即時顯示目前接取的貨物、重量、任務市場類型、起訖城市與公司、行程進度條、剩餘距離、交貨截止時間（遲到紅字警示）、預估報酬、貨損與拖車狀態。
- **車輛資訊 App（Vehicle Info）**：聚焦於卡車原裝儀表不易一次看全的關鍵狀態——車型／車牌／軸數／總里程、燃油與 AdBlue 液位條、平均油耗與預估續航、引擎／變速箱／車頭／底盤／輪胎／拖車磨損分級（綠／黃／紅）、氣壓／水溫／油溫／油壓／電瓶讀數、輔助系統與異常告警徽章。
- **首頁精簡小工具**：首頁 Dashboard 支援獨立開關的「車輛狀態卡」與可點擊直達「工作資訊」的任務卡，並自動跟隨遊戲設定切換公制／英制單位。

### 2. 導航地圖與多人聯運
- **可選式自動放大與縮放**：於「設定 › 儀表板」提供兩組獨立開關——「行車時自動展開地圖」與「依車速自動縮放地圖」，可依個人習慣固定縮放倍率與常駐右側卡片。
- **TruckersMP 聯運成員名稱**：整合 TruckersMP Client SDK 與地圖即時資料流，近距離時於其他卡車旁顯示防重疊的玩家名稱標籤，並可一鍵開關。
- **支援原版與模組地圖**：由遊戲本機檔案自動建置地圖（支援 ProMods 等主流地圖模組），並支援路線規劃與停靠點搜尋。

### 3. 影音串流與實況娛樂
- **Spotify 完整支援**：除了音樂播放與歌詞外，原生支援瀏覽與播放 **Podcast 單集**、**有聲書章節**與「**你的單集（Your Episodes）**」。
- **Twitch 獨立車機 App**：內建紫色 Twitch 專屬瀏覽器視窗，保留登入狀態、支援全螢幕觀看與車內揚聲器音效路由，並與其他媒體 App 互斥播放及隨遊戲暫停自動靜音。
- **多元音訊來源**：同時內建 YouTube、YouTube Music、Apple Music、本機音樂資料夾播放器與 Safari 瀏覽器。

---

## 下載與雲端編譯

本專案採用 **GitHub Actions 雲端編譯**，無須在本機安裝 Rust 或 Node.js：

1. 開啟本儲存庫的 **[Actions](../../actions)** 頁面，選擇最新的 **`Build MarkPlay (Windows)`** 執行紀錄（亦可點擊 **Run workflow** 手動觸發）。
2. 待所有測試與建置步驟完成後，於頁面最下方 **Artifacts** 下載 **`MarkPlay-Windows-Installer`**。
3. 解壓縮並執行 `MarkPlay_*_x64-setup.exe` 完成安裝，啟動 MarkPlay 伴生程式即可自動偵測 ETS2／ATS 並建立地圖。

> **系統需求**：Windows 10 / 11（64-bit）、Microsoft Edge WebView2 Runtime、Euro Truck Simulator 2 或 American Truck Simulator。

---

## 專案結構

```text
├── app/                     # Tauri 桌面伴生應用與 NSIS 安裝包設定
├── crates/
│   ├── shared/              # 跨行程共享記憶體橋接協定與遙測資料結構
│   ├── plugin/              # SCS Telemetry SDK 1.15 + DirectX + TruckersMP 插件 (DLL)
│   ├── host/                # 離屏 WebView2 宿主、車艙音訊路由與串流腳本
│   ├── mapdata/             # 遊戲地圖檔案解析器
│   ├── maps/                # 獨立地圖建置工具
│   ├── probe/               # DirectX Hook 位址探測器
│   └── setup/               # 遊戲模組安裝與設定檔偵測
├── ui/                      # React + TypeScript + Vite 車機與伴生前端介面
└── .github/workflows/       # Windows 雲端自動測試與打包流程
```

---

## 授權與致謝

- 本專案依 **[GNU General Public License v3.0 or later (GPL-3.0-or-later)](LICENSE)** 授權釋出。
- **Based on WestPlay v2.4.1**：底層車機渲染、地圖引擎與伴生架構衍生自開源專案 WestPlay v2.4.1，並已停用指向原版倉庫之自動更新端點以避免衝突。第三方元件授權請見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 與 [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)。
