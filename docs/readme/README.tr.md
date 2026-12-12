<div align="center">
  <img src="../../ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>Euro Truck Simulator 2 ve American Truck Simulator için CarPlay Tarzı Kabin İçi Bilgi-Eğlence Sistemi</strong></p>
  <p>Canlı navigasyon, İş &amp; Araç yol bilgisayarı, Spotify (Podcast ve Sesli Kitap destekli), sohbetli ve reklam engelleyicili yerel Twitch, 3D kabin içi uzamsal ses ve TruckersMP oyuncu isimleri.</p>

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
    <a href="README.tr.md"><img alt="Türkçe" src="https://img.shields.io/badge/T%C3%BCrk%C3%A7e-2563EB?style=for-the-badge" /></a>
    <a href="README.ru.md"><img alt="Русский" src="https://img.shields.io/badge/%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-334155?style=for-the-badge" /></a>
    <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-334155?style=for-the-badge" /></a>
  </p>

  <p>
    <a href="https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe">
      <img alt="MarkPlay-Setup.exe İndir" src="https://img.shields.io/badge/Son%20S%C3%BCr%C3%BCm%C3%BC%20%C4%B0ndir-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
    </a>
    <a href="#değişiklik-günlüğü">
      <img alt="Değişiklik Günlüğü" src="https://img.shields.io/badge/De%C4%9Fi%C5%9Fiklik%20G%C3%BCnl%C3%BC%C4%9F%C3%BC-Changelog-10B981?style=for-the-badge" />
    </a>
  </p>
</div>

---

## İndirme ve Kurulum

- **Doğrudan İndir (GitHub girişi gerekmez)**: 👉 **[MarkPlay-Setup.exe (En Son Sürüm)](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe)**
- **Tüm Sürümler**: [GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest) | [Tam CHANGELOG.md](../../CHANGELOG.md)

1. Kurulum için **`MarkPlay-Setup.exe`** dosyasını çalıştırın.
2. **MarkPlay** uygulamasını açın; **ETS2 / ATS** otomatik algılanır, eklenti kurulur ve haritalar oluşturulur.
3. Yeni sürümler **Ed25519 Minisign dijital imza doğrulaması** ile uygulama içinden otomatik güncellenir.

---

## Öne Çıkan Özellikler

- **İş ve Araç Yol Bilgisayarı**: Rota ilerleme çubuğu, yakıt menzili tahmini, WoT teslimat özeti, hasar/gösterge takibi ve `def/economy_data.sii` üzerinden (Project Japan gibi modlar dahil) otomatik para birimi &amp; kur algılama.
- **Hafif Performans ve 60 FPS Kilidi**: Harita çizimi ve yakalama **en fazla 60 FPS** ile sınırlıdır; 3 dakika boşta kalan arka plan WebView2 oynatıcıları RAM tasarrufu için otomatik kapatılır.
- **3D Kabin İçi Uzamsal Ses**: Orijinal Avrupa tırları için özel HRTF profilleri ve mod tırlar (Fuso, Hino, ATS vb.) için simetrik 2 yollu genel ön sahne.
- **Yayın ve Medya**: Spotify (müzik, Podcast &amp; Sesli Kitap), yerel Twitch (**arayüz dilinize göre 30 yayın dilini otomatik eşleştirme**, sohbet ve AdBlock), YouTube (AdBlock), YouTube Music, Apple Music, yerel müzik ve Safari.
- **Canlı Duvar Kağıtları, Esnek Ana Ekran ve Güncellemeler**: MP4/WebM video ve hareketli GIF/WebP duvar kağıtları (16:9 rehberi ve otomatik duraklatma), ana ekranda uygulama gizleme/geri getirme, Ayarlar'da manuel güncelleme kontrolü ve çok dilli sürüm notları.
- **43 Uygulama İçi Dil** (ETS2 / ATS diliyle otomatik eşleşir veya **Kurulum › Dil** üzerinden seçilebilir):
  > Български, Català, Čeština, Dansk, Deutsch, Ελληνικά, English (UK), English (US), Español (España), Español (Latinoamérica), Eesti, Euskara, Suomi, Français (Canada), Français (France), Galego, Hrvatski, Magyar, Italiano, 日本語, ქართული, 한국어, Lietuvių, Latviešu, Македонски, Nederlands, Norsk, Polski, Ślōnsko godka, Português (Brasil), Português (Portugal), Română, Русский, Slovenčina, Slovenščina, Srpski (latinica), Српски (ћирилица), Svenska, Türkçe, Українська, Tiếng Việt, 简体中文, 繁體中文.

---

## Değişiklik Günlüğü

- **v2.4.10 (2026-12-12)**: Arayüz dilinize göre tüm 30 resmi Twitch yayın dilini otomatik eşleştirme (küresel yayınlara otomatik yedekleme ile).
- **v2.4.9 (2026-12-12)**: Kurulum ve Hakkında sayfalarına manuel güncelleme kontrolü eklendi; CI derleme süresi ciddi oranda hızlandırıldı.
- **v2.4.8 (2026-12-12)**: Güncelleme notlarında yalnızca henüz kurulmamış yeni sürümleri gösterme ve İngilizce yedekleme; "Support WestPlay Creator" etiketi.
- **v2.4.7 (2026-12-12)**: Canlı duvar kağıtları (MP4/WebM/GIF/WebP), ana ekranda uygulama gizleme/geri getirme, daha küçük boyut ve çok dilli güncelleme notları.
- **v2.4.6 (2026-12-12)**: Mod tırlar (Fuso, ATS…) için genel 2 yollu 3D kabin sesi, boşta kalan WebView2'ler için otomatik RAM temizliği, 60 FPS sınırı ve 13 dilli README desteği.
- **v2.4.5 (2026-12-12)**: `def/economy_data.sii` ve `config_local.cfg` üzerinden oyun/mod para birimi ve kurunun otomatik algılanması.
- **v2.4.4 (2026-12-12)**: Genel depo temizliği ve imzalı otomatik güncellemelerin ana depoda birleştirilmesi.
- **v2.4.3 (2026-12-12)**: Çerçevesiz buzlu cam pencere, Twitch sohbet hizalama düzeltmesi ve WoT teslimat özeti koruması.

Tam geçmiş için [CHANGELOG.md](../../CHANGELOG.md) dosyasına bakın.

---

## Lisans ve Kaynak Bildirimi

- **[GPL-3.0-or-later](../../LICENSE)** lisansı altında açık kaynak olarak sunulmaktadır.
- **Based on WestPlay v2.4.1**: `enes-less` tarafından geliştirilen açık kaynak **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)** projesinden türetilmiştir. Üçüncü taraf lisansları: [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) ve [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
