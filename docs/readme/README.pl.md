<div align="center">
  <img src="../../ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>System multimedialny w stylu CarPlay dla Euro Truck Simulator 2 i American Truck Simulator</strong></p>
  <p>Nawigacja na żywo, komputer pokładowy zleceń i pojazdu, Spotify (z podcastami i audiobookami), natywny Twitch z czatem i AdBlockiem, dźwięk przestrzenny 3D w kabinie oraz nazwy graczy TruckersMP.</p>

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
    <a href="README.pl.md"><img alt="Polski" src="https://img.shields.io/badge/Polski-2563EB?style=for-the-badge" /></a>
    <a href="README.tr.md"><img alt="Türkçe" src="https://img.shields.io/badge/T%C3%BCrk%C3%A7e-334155?style=for-the-badge" /></a>
    <a href="README.ru.md"><img alt="Русский" src="https://img.shields.io/badge/%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-334155?style=for-the-badge" /></a>
    <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-334155?style=for-the-badge" /></a>
  </p>

  <p>
    <a href="https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe">
      <img alt="Pobierz MarkPlay-Setup.exe" src="https://img.shields.io/badge/Pobierz%20najnowsz%C4%85-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
    </a>
    <a href="#lista-zmian">
      <img alt="Lista zmian" src="https://img.shields.io/badge/Lista%20zmian-Changelog-10B981?style=for-the-badge" />
    </a>
  </p>
</div>

---

## Pobieranie i instalacja

- **Bezpośrednie pobieranie (bez logowania na GitHub)**: 👉 **[MarkPlay-Setup.exe (Najnowsza wersja)](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe)**
- **Wszystkie wydania**: [GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest) | [Pełny CHANGELOG.md](../../CHANGELOG.md)

1. Uruchom **`MarkPlay-Setup.exe`**, aby zainstalować.
2. Włącz **MarkPlay** — aplikacja automatycznie wykryje **ETS2 / ATS**, zainstaluje wtyczkę i zbuduje mapy.
3. Przyszłe aktualizacje pobierają się automatycznie z **weryfikacją podpisu Ed25519 Minisign**.

---

## Główne funkcje

- **Komputer zleceń i pojazdu**: pasek postępu trasy, zasięg paliwa, podsumowanie dostaw WoT, zużycie podzespołów oraz automatyczne wykrywanie waluty i kursu z `def/economy_data.sii` (w tym modów jak Project Japan).
- **Lekkość i limit 60 FPS**: ścisły limit **≤ 60 FPS** dla mapy i przechwytywania oraz automatyczne zamykanie bezczynnych odtwarzaczy WebView2 po 3 minutach w celu zwolnienia pamięci RAM.
- **Dźwięk przestrzenny 3D w kabinie**: dedykowane profile HRTF dla oryginalnych ciężarówek oraz uniwersalna symetryczna scena 2-drożna dla ciężarówek z modów (Fuso, Hino, ATS itp.).
- **Multimedia**: Spotify (muzyka, podcasty i audiobooki), natywny Twitch (czat i AdBlock), YouTube (AdBlock), YouTube Music, Apple Music, lokalny odtwarzacz i Safari.

---

## Lista zmian

- **v2.4.6 (2026-12-12)**: uniwersalny 2-drożny dźwięk przestrzenny 3D dla ciężarówek z modów (Fuso, ATS…), automatyczne zwalnianie RAM bezczynnych WebView2, ścisły limit 60 FPS, README w 13 językach.
- **v2.4.5 (2026-12-12)**: automatyczne wykrywanie waluty i kursu gry/modyfikacji z `def/economy_data.sii` i `config_local.cfg`.
- **v2.4.4 (2026-12-12)**: uporządkowanie repozytorium publicznego i przeniesienie podpisanych aktualizacji do głównego repozytorium.
- **v2.4.3 (2026-12-12)**: bezramkowe okno akrylowe, dokładne wyrównanie czatu Twitch i poprawka podsumowania WoT.

Pełna historia w [CHANGELOG.md](../../CHANGELOG.md).

---

## Licencja i podziękowania

- Udostępniane na licencji **[GPL-3.0-or-later](../../LICENSE)**.
- **Based on WestPlay v2.4.1**: projekt oparty na otwartoźródłowym **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)** autorstwa `enes-less`. Licencje firm trzecich: [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) i [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
