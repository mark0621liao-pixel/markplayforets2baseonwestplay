<div align="center">
  <img src="../../ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>Système d'infodivertissement embarqué style CarPlay pour Euro Truck Simulator 2 &amp; American Truck Simulator</strong></p>
  <p>Navigation en direct, ordinateur de bord missions &amp; véhicule, Spotify (Podcasts &amp; livres audio), Twitch natif avec chat &amp; bloqueur de pub, audio spatial 3D cabine et noms TruckersMP.</p>

  <p>
    <a href="../../README.md"><img alt="繁體中文" src="https://img.shields.io/badge/%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="README.zh-CN.md"><img alt="简体中文" src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-334155?style=for-the-badge" /></a>
    <a href="README.ja.md"><img alt="日本語" src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=for-the-badge" /></a>
    <a href="README.ko.md"><img alt="한국어" src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=for-the-badge" /></a>
    <a href="README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-334155?style=for-the-badge" /></a>
    <a href="README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-2563EB?style=for-the-badge" /></a>
    <a href="README.es.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-334155?style=for-the-badge" /></a>
    <a href="README.pt-BR.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-334155?style=for-the-badge" /></a>
    <a href="README.pl.md"><img alt="Polski" src="https://img.shields.io/badge/Polski-334155?style=for-the-badge" /></a>
    <a href="README.tr.md"><img alt="Türkçe" src="https://img.shields.io/badge/T%C3%BCrk%C3%A7e-334155?style=for-the-badge" /></a>
    <a href="README.ru.md"><img alt="Русский" src="https://img.shields.io/badge/%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-334155?style=for-the-badge" /></a>
    <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-334155?style=for-the-badge" /></a>
  </p>

  <p>
    <a href="https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe">
      <img alt="Télécharger MarkPlay-Setup.exe" src="https://img.shields.io/badge/T%C3%A9l%C3%A9charger-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
    </a>
    <a href="#journal-des-modifications">
      <img alt="Journal des modifications" src="https://img.shields.io/badge/Journal%20des%20modifications-Changelog-10B981?style=for-the-badge" />
    </a>
  </p>
</div>

---

## Téléchargement et installation

- **Téléchargement direct (sans compte GitHub)** : 👉 **[MarkPlay-Setup.exe (Dernière version)](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe)**
- **Toutes les versions** : [GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest) | [CHANGELOG.md complet](../../CHANGELOG.md)

1. Exécutez **`MarkPlay-Setup.exe`** pour installer.
2. Lancez **MarkPlay** pour détecter automatiquement **ETS2 / ATS**, installer le plugin et générer les cartes.
3. Les futures mises à jour sont vérifiées par **signature Ed25519 Minisign** et installées automatiquement.

---

## Fonctionnalités principales

- **Ordinateur Missions &amp; Véhicule** : progression du trajet, autonomie carburant, résumé WoT, usure/jauges et détection automatique de la devise/taux depuis `def/economy_data.sii` (y compris les mods comme Project Japan).
- **Légèreté &amp; plafond 60 FPS** : rendu carte et capture strictement limités à **60 FPS max**, et fermeture automatique des lecteurs WebView2 inactifs après 3 minutes pour libérer la RAM.
- **Audio spatial 3D en cabine** : profils HRTF dédiés aux camions européens + scène 2 voies symétrique universelle pour camions mods (Fuso, Hino, ATS, etc.).
- **Multimédia** : Spotify (musique, Podcasts &amp; livres audio), Twitch natif (**30 langues de stream détectées automatiquement** selon votre interface, chat &amp; AdBlock), YouTube (AdBlock), YouTube Music, Apple Music, lecteur local et Safari.
- **Fonds d'écran animés, accueil modulable &amp; mises à jour** : vidéos MP4/WebM et GIF/WebP animés (guide 16:9 &amp; pause automatique), masquage/restauration des apps sur l'accueil, bouton manuel de vérification des mises à jour et notes multi-versions localisées.
- **43 langues intégrées** (synchronisées avec ETS2 / ATS ou modifiables dans **Configuration › Langue**) :
  > Български, Català, Čeština, Dansk, Deutsch, Ελληνικά, English (UK), English (US), Español (España), Español (Latinoamérica), Eesti, Euskara, Suomi, Français (Canada), Français (France), Galego, Hrvatski, Magyar, Italiano, 日本語, ქართული, 한국어, Lietuvių, Latviešu, Македонски, Nederlands, Norsk, Polski, Ślōnsko godka, Português (Brasil), Português (Portugal), Română, Русский, Slovenčina, Slovenščina, Srpski (latinica), Српски (ћирилица), Svenska, Türkçe, Українська, Tiếng Việt, 简体中文, 繁體中文.

---

## Journal des modifications

- **v2.4.10 (2026-12-12)** : correspondance automatique des 30 langues officielles Twitch selon la langue de l'interface (avec repli global).
- **v2.4.9 (2026-12-12)** : vérification manuelle des mises à jour dans Configuration &amp; À propos et accélération des builds CI.
- **v2.4.8 (2026-12-12)** : filtrage strict des versions non installées dans les notes de mise à jour avec repli anglais ; mention « Support WestPlay Creator ».
- **v2.4.7 (2026-12-12)** : fonds d'écran animés (MP4/WebM/GIF/WebP), masquage/restauration d'apps sur l'accueil, allègement binaire et notes multi-versions.
- **v2.4.6 (2026-12-12)** : audio spatial 3D générique 2 voies pour camions mods (Fuso, ATS…), libération RAM automatique des WebView2 inactifs, verrouillage strict 60 FPS, README en 13 langues.
- **v2.4.5 (2026-12-12)** : détection automatique de la devise et du taux depuis `def/economy_data.sii` et `config_local.cfg`.
- **v2.4.4 (2026-12-12)** : nettoyage pré-publication et unification des mises à jour signées dans le dépôt principal.
- **v2.4.3 (2026-12-12)** : fenêtre verre dépoli sans bordure, alignement précis du chat Twitch, correction du résumé WoT.

Historique complet dans [CHANGELOG.md](../../CHANGELOG.md).

---

## Licence et attribution

- Distribué sous licence **[GPL-3.0-or-later](../../LICENSE)**.
- **Based on WestPlay v2.4.1** : dérivé du projet open-source **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)** par `enes-less`. Licences tierces : [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) &amp; [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
