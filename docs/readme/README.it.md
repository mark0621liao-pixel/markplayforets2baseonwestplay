<div align="center">
  <img src="../../ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>Sistema di infotainment in stile CarPlay per Euro Truck Simulator 2 e American Truck Simulator</strong></p>
  <p>Navigazione in tempo reale, computer di bordo per lavori e veicolo, Spotify (con Podcast e audiolibri), Twitch nativo con chat e AdBlock, audio spaziale 3D in cabina e nomi giocatori TruckersMP.</p>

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
    <a href="README.ru.md"><img alt="Русский" src="https://img.shields.io/badge/%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-334155?style=for-the-badge" /></a>
    <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-2563EB?style=for-the-badge" /></a>
  </p>

  <p>
    <a href="https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe">
      <img alt="Scarica MarkPlay-Setup.exe" src="https://img.shields.io/badge/Scarica%20ultima-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
    </a>
    <a href="#registro-modifiche">
      <img alt="Registro modifiche" src="https://img.shields.io/badge/Registro%20modifiche-Changelog-10B981?style=for-the-badge" />
    </a>
  </p>
</div>

---

## Download e Installazione

- **Download diretto (senza accesso a GitHub)**: 👉 **[MarkPlay-Setup.exe (Ultima versione)](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe)**
- **Tutte le versioni**: [GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest) | [CHANGELOG.md completo](../../CHANGELOG.md)

1. Esegui **`MarkPlay-Setup.exe`** per installare.
2. Avvia **MarkPlay** per rilevare automaticamente **ETS2 / ATS**, installare il plugin e generare le mappe.
3. I futuri aggiornamenti vengono installati automaticamente con **verifica della firma Ed25519 Minisign**.

---

## Funzionalità principali

- **Computer Lavori e Veicolo**: barra di avanzamento, autonomia carburante, riepilogo consegne WoT, stato usura e rilevamento automatico di valuta e cambio da `def/economy_data.sii` (incluse mod come Project Japan).
- **Leggerezza e limite 60 FPS**: mappa e cattura limitati a **≤ 60 FPS** e chiusura automatica dei player WebView2 inattivi dopo 3 minuti per liberare RAM.
- **Audio spaziale 3D in cabina**: profili HRTF dedicati ai camion europei di serie e scena frontale simmetrica a 2 vie per camion mod (Fuso, Hino, ATS, ecc.).
- **Streaming**: Spotify (musica, Podcast e audiolibri), Twitch nativo (chat e AdBlock), YouTube (AdBlock), YouTube Music, Apple Music, musica locale e Safari.

---

## Registro modifiche

- **v2.4.6 (2026-12-12)**: audio spaziale 3D generico a 2 vie per camion mod (Fuso, ATS…), rilascio automatico della RAM dei WebView2 inattivi, limite rigoroso a 60 FPS, README in 13 lingue.
- **v2.4.5 (2026-12-12)**: rilevamento automatico di valuta e tasso di cambio da `def/economy_data.sii` e `config_local.cfg`.
- **v2.4.4 (2026-12-12)**: preparazione al repository pubblico e unificazione degli aggiornamenti firmati nel repository principale.
- **v2.4.3 (2026-12-12)**: finestra in vetro acrilico senza bordi, allineamento preciso della chat Twitch e correzione riepilogo WoT.

Cronologia completa in [CHANGELOG.md](../../CHANGELOG.md).

---

## Licenza e Attribuzione

- Rilasciato con licenza **[GPL-3.0-or-later](../../LICENSE)**.
- **Based on WestPlay v2.4.1**: derivato dal progetto open-source **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)** di `enes-less`. Licenze di terze parti: [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) e [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
