<div align="center">
  <img src="../../ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>Euro Truck Simulator 2 / American Truck Simulator 向けカスタム車載インフォテインメントシステム</strong></p>
  <p>リアルタイムナビ、配送・車両コンピューター、Spotify（ポッドキャスト・オーディオブック対応）、ネイティブ Twitch（チャット・広告ブロック）、MOD トラック対応 3D 車内空間オーディオ、TruckersMP プレイヤー名表示を統合。</p>

  <p>
    <a href="../../README.md"><img alt="繁體中文" src="https://img.shields.io/badge/%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="README.zh-CN.md"><img alt="简体中文" src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-334155?style=for-the-badge" /></a>
    <a href="README.ja.md"><img alt="日本語" src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-2563EB?style=for-the-badge" /></a>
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
      <img alt="最新版ダウンロード" src="https://img.shields.io/badge/%E6%9C%80%E6%96%B0%E7%89%88%E3%83%80%E3%82%A6%E3%83%B3%E3%83%AD%E3%83%BC%E3%83%89-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
    </a>
    <a href="#更新履歴">
      <img alt="更新履歴" src="https://img.shields.io/badge/%E6%9B%B4%E6%96%B0%E5%B1%A5%E6%AD%B4-Changelog-10B981?style=for-the-badge" />
    </a>
  </p>
</div>

---

## ダウンロードとインストール

- **最新インストーラー（ログイン不要）**：👉 **[MarkPlay-Setup.exe（最新版）](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe)**
- **リリース一覧**：[GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest) ｜ [完全版 CHANGELOG.md](../../CHANGELOG.md)

1. **`MarkPlay-Setup.exe`** を実行してインストールします。
2. **MarkPlay** を起動すると **ETS2 / ATS** を自動検出し、プラグイン導入とマップ構築を行います。
3. 次回以降は **Ed25519 Minisign 署名付き自動アップデート** でアプリ内から簡単に更新できます。

> **動作環境**：Windows 10 / 11 (64-bit)、Microsoft Edge WebView2 Runtime、ETS2 または ATS。

---

## 主な機能

- **配送・車両コンピューター**：配送進捗バー、燃料到達予測、WoT 外部契約対応、車両ダメージ・計器監視。Project Japan などの `def/economy_data.sii` から日本円（JPY）等の通貨記号とレートを自動取得。
- **軽量化・最大 60 FPS ロック**：マップ描画とキャプチャを **最大 60 FPS** に固定して GPU 負荷を削減。3 分以上アイドル状態のバックグラウンド WebView2 を自動終了してメモリを解放（ログイン状態は保持）。
- **3D 車内空間オーディオ**：純正欧州トラックに加え、三菱ふそう（Fuso）・日野・いすゞ・UD など右ハンドル／左ハンドル MOD トラックおよび ATS 全車種で対称 2 ウェイ HRTF 空間音響に対応。
- **ストリーミング**：Spotify（ポッドキャスト・オーディオブック対応）、ネイティブ Twitch（**全 30 言語自動マッチング**・チャット・広告ブロック）、YouTube（広告ブロック・多言語対応）、YouTube Music、Apple Music、ローカル音楽、Safari。
- **ライブ壁紙・自由ホーム画面・手動アップデート確認**：MP4／WebM 動画と GIF／WebP アニメ壁紙（16:9 推奨ガイド＆自動一時停止）、ホーム画面アプリアイコンの並べ替え／非表示・復元、設定画面からのワンクリック「アップデートを確認」、多言語＆バージョン跨ぎ更新履歴。
- **アプリ内 43 言語対応**（ETS2 / ATS の言語と自動同期、「セットアップ › 言語」から手動切替も可能）：
  > Български, Català, Čeština, Dansk, Deutsch, Ελληνικά, English (UK), English (US), Español (España), Español (Latinoamérica), Eesti, Euskara, Suomi, Français (Canada), Français (France), Galego, Hrvatski, Magyar, Italiano, 日本語, ქართული, 한국어, Lietuvių, Latviešu, Македонски, Nederlands, Norsk, Polski, Ślōnsko godka, Português (Brasil), Português (Portugal), Română, Русский, Slovenčina, Slovenščina, Srpski (latinica), Српски (ћирилица), Svenska, Türkçe, Українська, Tiếng Việt, 简体中文, 繁體中文。

---

## 更新履歴

- **v2.4.10 (2026-12-12)**：Twitch を全 30 公式配信言語の自動マッチングに拡張し、UI 言語に合わせた地域のライブ配信を自動表示。
- **v2.4.9 (2026-12-12)**：設定・情報画面に手動「アップデートを確認」を追加、CI ビルド時間を大幅短縮。
- **v2.4.8 (2026-12-12)**：未適用バージョンのみ表示する更新履歴フィルタと英語フォールバック、「WestPlay 開発者を支援」表記へ明確化。
- **v2.4.7 (2026-12-12)**：MP4／WebM／GIF／WebP ライブ壁紙、ホーム画面アプリ非表示・復元、アプリ軽量化、多言語＆バージョン跨ぎ更新履歴。
- **v2.4.6 (2026-12-12)**：Fuso 等の MOD トラック／ATS 向け汎用 2 ウェイ 3D 空間オーディオ追加、アイドル WebView2 自動メモリ解放、最大 60 FPS 固定、13 言語 README 対応。
- **v2.4.5 (2026-12-12)**：`def/economy_data.sii` と `config_local.cfg` からゲーム／MOD 通貨（日本円など）と為替レートを自動検出。
- **v2.4.4 (2026-12-12)**：リポジトリ公開整理および自動更新フィードをメインリポジトリへ統合。
- **v2.4.3 (2026-12-12)**：フレームレスすりガラスウィンドウ化、Twitch チャット配置修正、WoT 配送サマリー修正。
- **v2.4.2 (2026-12-12)**：Twitch 一時停止／フォロー／空間音響修正、Spotify ポッドキャスト修正、通貨切替機能追加。

詳細は [CHANGELOG.md](../../CHANGELOG.md) をご覧ください。

---

## ライセンスとクレジット

- **[GPL-3.0-or-later](../../LICENSE)** ライセンスで公開されています。
- **Based on WestPlay v2.4.1**：`enes-less` 氏によるオープンソースプロジェクト **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)** をベースに改変しています。サードパーティ表記は [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) および [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md) を参照してください。
