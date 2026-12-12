<div align="center">
  <img src="../../ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>Бортовая мультимедийная система в стиле CarPlay для Euro Truck Simulator 2 и American Truck Simulator</strong></p>
  <p>Навигация в реальном времени, бортовой компьютер заказов и грузовика, Spotify (с подкастами и аудиокнигами), нативный Twitch с чатом и AdBlock, 3D пространственный звук в кабине и имена игроков TruckersMP.</p>

  <p>
    <a href="../../README.md"><img alt="繁體中文" src="https://img.shields.io/badge/%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="README.zh-CN.md"><img alt="简体中文" src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-334155?style=for-the-badge" /></a>
    <a href="README.ja.md"><img alt="日本語" src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=for-the-badge" /></a>
    <a href="README.ko.md"><img alt="한국어" src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=for-the-badge" /></a>
    <a href="README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-334155?style=for-the-badge" /></a>
    <a href="README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-334155?style=for-the-badge" /></a>
    <a href="README.es.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-334155?style=for-the-badge" /></a>
    <a href="README.pt-BR.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-334155?style=for-the-badge" /></a>
    <a href="README.pl.md"><img alt="Polski" src="https://img.shields.io/badge/Polski-334155?style=for-the-badge" /></a>
    <a href="README.tr.md"><img alt="Türkçe" src="https://img.shields.io/badge/T%C3%BCrk%C3%A7e-334155?style=for-the-badge" /></a>
    <a href="README.ru.md"><img alt="Русский" src="https://img.shields.io/badge/%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-2563EB?style=for-the-badge" /></a>
    <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-334155?style=for-the-badge" /></a>
  </p>

  <p>
    <a href="https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe">
      <img alt="Скачать MarkPlay-Setup.exe" src="https://img.shields.io/badge/%D0%A1%D0%BA%D0%B0%D1%87%D0%B0%D1%82%D1%8C-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
    </a>
    <a href="#список-изменений">
      <img alt="Список изменений" src="https://img.shields.io/badge/%D0%A1%D0%BF%D0%B8%D1%81%D0%BE%D0%BA%20%D0%B8%D0%B7%D0%BC%D0%B5%D0%BD%D0%B5%D0%BD%D0%B8%D0%B9-Changelog-10B981?style=for-the-badge" />
    </a>
  </p>
</div>

---

## Скачивание и установка

- **Прямое скачивание (без входа в GitHub)**: 👉 **[MarkPlay-Setup.exe (Последняя версия)](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe)**
- **Все релизы**: [GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest) | [Полный CHANGELOG.md](../../CHANGELOG.md)

1. Запустите **`MarkPlay-Setup.exe`** для установки.
2. Откройте **MarkPlay** — приложение автоматически найдёт **ETS2 / ATS**, установит плагин и соберёт карты.
3. Будущие версии обновляются автоматически с проверкой **цифровой подписи Ed25519 Minisign**.

---

## Основные возможности

- **Бортовой компьютер заказов и грузовика**: прогресс маршрута, прогноз запаса хода, сводка WoT, износ узлов и автоматическое определение валюты и курса из `def/economy_data.sii` (включая моды вроде Project Japan).
- **Лёгкость и лимит 60 FPS**: строгий потолок **≤ 60 FPS** для карты и захвата экрана, а также автоматическое закрытие неактивных фоновых WebView2 через 3 минуты для освобождения ОЗУ.
- **3D пространственный звук в кабине**: профили HRTF для стандартных европейских грузовиков и универсальная симметричная 2-полосная сцена для модовых грузовиков (Fuso, Hino, ATS и др.).
- **Медиа и стриминг**: Spotify (музыка, подкасты и аудиокниги), нативный Twitch (**автовыбор из 30 языков трансляций** по языку интерфейса, чат и AdBlock), YouTube (AdBlock), YouTube Music, Apple Music, локальная музыка и Safari.
- **Живые обои, гибкий рабочий стол и обновления**: видеообои MP4/WebM и анимированные GIF/WebP (подсказка 16:9 и автопауза), скрытие и восстановление приложений, ручная проверка обновлений в настройках и локализованные списки изменений.
- **43 встроенных языка** (синхронизируются с ETS2 / ATS или выбираются в **Настройки › Язык**):
  > Български, Català, Čeština, Dansk, Deutsch, Ελληνικά, English (UK), English (US), Español (España), Español (Latinoamérica), Eesti, Euskara, Suomi, Français (Canada), Français (France), Galego, Hrvatski, Magyar, Italiano, 日本語, ქართული, 한국어, Lietuvių, Latviešu, Македонски, Nederlands, Norsk, Polski, Ślōnsko godka, Português (Brasil), Português (Portugal), Română, Русский, Slovenčina, Slovenščina, Srpski (latinica), Српски (ћирилица), Svenska, Türkçe, Українська, Tiếng Việt, 简体中文, 繁體中文.

---

## Список изменений

- **v2.4.10 (2026-12-12)**: автоматический подбор из 30 официальных языков трансляций Twitch под текущий язык интерфейса (с возвратом к глобальным трансляциям).
- **v2.4.9 (2026-12-12)**: ручная проверка обновлений в Настройках и разделе «О программе», а также значительное ускорение CI-сборки.
- **v2.4.8 (2026-12-12)**: строгий фильтр только новых неустановленных версий в окне обновлений с переходом на английский; подпись «Support WestPlay Creator».
- **v2.4.7 (2026-12-12)**: живые обои (MP4/WebM/GIF/WebP), скрытие/восстановление приложений на главном экране, уменьшение размера и мультиязычные заметки об обновлениях.
- **v2.4.6 (2026-12-12)**: универсальный 2-полосный 3D-звук для модовых грузовиков (Fuso, ATS…), автоочистка ОЗУ от простаивающих WebView2, строгий лимит 60 FPS, README на 13 языках.
- **v2.4.5 (2026-12-12)**: автоопределение валюты и курса из `def/economy_data.sii` и `config_local.cfg`.
- **v2.4.4 (2026-12-12)**: подготовка к публичному релизу и перенос подписанных автообновлений в основной репозиторий.
- **v2.4.3 (2026-12-12)**: безрамочное окно с эффектом матового стекла, точное выравнивание чата Twitch, исправление сводки WoT.

Полная история доступна в [CHANGELOG.md](../../CHANGELOG.md).

---

## Лицензия и благодарности

- Распространяется под лицензией **[GPL-3.0-or-later](../../LICENSE)**.
- **Based on WestPlay v2.4.1**: создано на основе открытого проекта **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)** от `enes-less`. Сторонние лицензии: [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) и [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
