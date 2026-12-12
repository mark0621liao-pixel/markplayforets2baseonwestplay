<div align="center">
  <img src="../../ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>专为 Euro Truck Simulator 2 与 American Truck Simulator 打造的个性化车机系统</strong></p>
  <p>集成实时导航地图、工作与车辆行车电脑、Spotify（含播客／有声书）、原生 Twitch 直播、去广告流媒体、通用 3D 车内空间音效与多人联运玩家标注。</p>

  <p>
    <a href="../../README.md"><img alt="繁體中文" src="https://img.shields.io/badge/%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="README.zh-CN.md"><img alt="简体中文" src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-2563EB?style=for-the-badge" /></a>
    <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-334155?style=for-the-badge" /></a>
    <a href="README.ja.md"><img alt="日本語" src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=for-the-badge" /></a>
    <a href="README.ko.md"><img alt="한국어" src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=for-the-badge" /></a>
    <a href="README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-334155?style=for-the-badge" /></a>
    <a href="README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-334155?style=for-the-badge" /></a>
    <a href="README.es.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-334155?style=for-the-badge" /></a>
    <a href="README.pt-BR.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-334155?style=for-the-badge" /></a>
    <a href="README.pl.md"><img alt="Polski" src="https://img.shields.io/badge/Polski-334155?style=for-the-badge" /></a>
    <a href="README.tr.md"><img alt="Türkçe" src="https://img.shields.io/badge/T%C3%BCrk%C3%A7e-334155?style=for-the-badge" /></a>
    <a href="README.ru.md"><img alt="Русский" src="https://img.shields.io/badge/%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-334155?style=for-the-badge" /></a>
    <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-334155?style=for-the-badge" /></a>
  </p>

  <p>
    <a href="https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe">
      <img alt="下载最新 MarkPlay-Setup.exe" src="https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD%E6%9C%80%E6%96%B0%E5%AE%89%E8%A3%85%E5%8C%85-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
    </a>
    <a href="#更新日志">
      <img alt="更新日志" src="https://img.shields.io/badge/%E6%9B%B4%E6%96%B0%E6%97%A5%E5%BF%97-Changelog-10B981?style=for-the-badge" />
    </a>
  </p>
</div>

---

## 下载与安装

- **一键下载安装包（免登录 GitHub）**：👉 **[MarkPlay-Setup.exe（最新版本）](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe)**
- **历史版本与发布页**：[GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest) ｜ [完整更新日志](../../CHANGELOG.md)

1. 运行 **`MarkPlay-Setup.exe`** 完成安装。
2. 打开 **MarkPlay** 伴生程序，自动检测本机 **ETS2 / ATS** 并安装插件、屏幕模组与地图。
3. 进入游戏即可使用；后续新版将通过 **Ed25519 Minisign 数字签名自动更新**，无需反复手动重装。

> **系统要求**：Windows 10 / 11 (64-bit)、Microsoft Edge WebView2 Runtime、ETS2 或 ATS。

---

## 核心特性

- **工作与车辆行车电脑**：货物／进度条／燃油可达预估／WoT 外部合约交货总结／车辆磨损与仪表监控；自动解析游戏与模组（如 Project Japan）的 `def/economy_data.sii` 币种与汇率，也支持手动切换。
- **轻量化与 60 FPS 锁帧**：地图与车机画面严格限制最高 **60 FPS**，后台闲置超过 3 分钟的流媒体 WebView2 自动回收释放内存并保留登录状态。
- **3D 车内空间音效**：覆盖欧卡原厂车型、改装内饰与所有第三方模组卡车（如 Fuso、Hino、ATS 等左右舵对称 2 分频 HRTF 声场）及车外隔音滤波。
- **全能影音娱乐**：Spotify（含播客与有声书）、原生 Twitch（聊天室／中文筛选／广告拦截）、YouTube（广告拦截）、YouTube Music、Apple Music、本地音乐与 Safari。
- **地图与多人联运**：可选驾驶自动展开地图与随速缩放、TruckersMP 附近玩家名称显示、Windows 11 无边框毛玻璃伴生界面。

---

## 更新日志

- **v2.4.6 (2026-12-12)**：新增通用模组卡车（含 Fuso / ATS）3D 空间音效；后台闲置 WebView2 自动回收释放内存；地图与画面严格锁定最高 60 FPS；新增 13 语言 README 切换。
- **v2.4.5 (2026-12-12)**：自动从游戏与模组 `def/economy_data.sii` 及 `config_local.cfg` 识别真实币种、符号与汇率。
- **v2.4.4 (2026-12-12)**：公开仓库整理并将签名自动更新统一合并回主仓库。
- **v2.4.3 (2026-12-12)**：无边框一体化毛玻璃窗口、Twitch 聊天室像素级对齐、修复 WoT 外部合约交货总结。
- **v2.4.2 (2026-12-12)**：修复 Twitch 暂停／关注／空间音效、Spotify 播客、首页卡片内边距与币种选择。

完整记录请查看 [CHANGELOG.md](../../CHANGELOG.md)。

---

## 开源许可与致谢

- 本项目遵循 **[GPL-3.0-or-later](../../LICENSE)** 开源协议。
- **Based on WestPlay v2.4.1**：衍生自开源项目 **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)**（by `enes-less`），完整保留 GPLv3 协议与第三方声明（见 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) 与 [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md)）。
