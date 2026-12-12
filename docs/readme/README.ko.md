<div align="center">
  <img src="../../ui/public/markplay.png" width="120" alt="MarkPlay Logo" />
  <h1>MarkPlay</h1>
  <p><strong>Euro Truck Simulator 2 &amp; American Truck Simulator 전용 커스텀 차량 인포테인먼트 시스템</strong></p>
  <p>실시간 내비게이션, 배송/차량 트립 컴퓨터, Spotify(팟캐스트·오디오북 지원), 네이티브 Twitch(채팅·광고 차단), 모드 트럭 지원 3D 공간 오디오, TruckersMP 플레이어 이름 표시를 통합합니다.</p>

  <p>
    <a href="../../README.md"><img alt="繁體中文" src="https://img.shields.io/badge/%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="README.zh-CN.md"><img alt="简体中文" src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=for-the-badge" /></a>
    <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-334155?style=for-the-badge" /></a>
    <a href="README.ja.md"><img alt="日本語" src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=for-the-badge" /></a>
    <a href="README.ko.md"><img alt="한국어" src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-2563EB?style=for-the-badge" /></a>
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
      <img alt="최신 설치 파일 다운로드" src="https://img.shields.io/badge/%EC%B5%9C%EC%8B%A0%20%EB%8B%A4%EC%9A%B4%EB%A1%9C%EB%93%9C-MarkPlay--Setup.exe-2563EB?style=for-the-badge&logo=windows" />
    </a>
    <a href="#변경-내역">
      <img alt="변경 내역" src="https://img.shields.io/badge/%EB%B3%80%EA%B2%BD%20%EB%82%B4%EC%97%AD-Changelog-10B981?style=for-the-badge" />
    </a>
  </p>
</div>

---

## 다운로드 및 설치

- **최신 설치 파일 (로그인 불필요)**: 👉 **[MarkPlay-Setup.exe (최신 버전)](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest/download/MarkPlay-Setup.exe)**
- **릴리스 목록**: [GitHub Releases](https://github.com/mark0621liao-pixel/markplayforets2baseonwestplay/releases/latest) | [전체 CHANGELOG.md](../../CHANGELOG.md)

1. **`MarkPlay-Setup.exe`**를 실행해 설치합니다.
2. **MarkPlay**를 실행하면 **ETS2 / ATS**를 자동 감지하고 플러그인과 지도를 구성합니다.
3. 이후 새 버전은 **Ed25519 Minisign 서명 자동 업데이트**로 앱에서 바로 업데이트됩니다.

---

## 주요 기능

- **배송 및 차량 컴퓨터**: 화물 진행 바, 연료 도달 예측, WoT 외부 계약 요약, 차량 마모/계기판 모니터링, 게임 및 모드(`def/economy_data.sii`) 통화·환율 자동 감지.
- **경량화 및 최대 60 FPS 제한**: 지도 및 화면 캡처를 **최대 60 FPS**로 제한해 GPU 부하를 줄이고, 3분 이상 유휴 상태인 백그라운드 WebView2를 자동 종료해 RAM을 확보합니다.
- **3D 캐빈 공간 오디오**: 순정 유럽 트럭뿐만 아니라 Fuso 등 좌/우핸들 모드 트럭 및 ATS 트럭 전체에 대칭 2웨이 HRTF 공간 오디오를 지원합니다.
- **스트리밍 앱**: Spotify(팟캐스트·오디오북 포함), 네이티브 Twitch(**30개 방송 언어 자동 매칭**·채팅·광고 차단), YouTube(광고 차단), YouTube Music, Apple Music, 로컬 음악, Safari.
- **라이브 배경화면·홈 편집·수동 업데이트 확인**: MP4/WebM 동영상 및 GIF/WebP 라이브 배경화면(16:9 권장 가이드 및 자동 일시 정지), 홈 앱 정렬 및 숨기기/복원, 설정의 수동 '업데이트 확인', 다국어·버전 통합 업데이트 내역.
- **앱 내 43개 언어 지원** (ETS2 / ATS 언어 자동 동기화 또는 설정 › 언어에서 수동 선택):
  > Български, Català, Čeština, Dansk, Deutsch, Ελληνικά, English (UK), English (US), Español (España), Español (Latinoamérica), Eesti, Euskara, Suomi, Français (Canada), Français (France), Galego, Hrvatski, Magyar, Italiano, 日本語, ქართული, 한국어, Lietuvių, Latviešu, Македонски, Nederlands, Norsk, Polski, Ślōnsko godka, Português (Brasil), Português (Portugal), Română, Русский, Slovenčina, Slovenščina, Srpski (latinica), Српски (ћирилица), Svenska, Türkçe, Українська, Tiếng Việt, 简体中文, 繁體中文.

---

## 변경 내역

- **v2.4.10 (2026-12-12)**: Twitch 공식 30개 방송 언어 자동 매칭으로 UI 언어에 맞는 현지 생방송 자동 표시.
- **v2.4.9 (2026-12-12)**: 설정/정보 화면에 수동 '업데이트 확인' 추가 및 CI 빌드 속도 대폭 최적화.
- **v2.4.8 (2026-12-12)**: 미설치 버전만 표시하는 업데이트 내역 필터 및 영어 폴백, 'WestPlay 제작자 후원' 명칭 변경.
- **v2.4.7 (2026-12-12)**: MP4/WebM/GIF/WebP 라이브 배경화면, 홈 앱 숨기기/복원, 앱 경량화 및 다국어 업데이트 내역.
- **v2.4.6 (2026-12-12)**: 모드 트럭/ATS용 범용 2웨이 3D 공간 오디오 추가, 3분 유휴 WebView2 자동 메모리 회수, 최대 60 FPS 고정, 13개 언어 README 지원.
- **v2.4.5 (2026-12-12)**: `def/economy_data.sii` 및 `config_local.cfg`에서 게임·모드 통화와 환율 자동 감지.
- **v2.4.4 (2026-12-12)**: 공개 저장소 정리 및 메인 저장소 통합 서명 자동 업데이트 전환.
- **v2.4.3 (2026-12-12)**: 프레임리스 아크릴 유리 창, Twitch 채팅창 정렬 수정, WoT 배송 요약 수정.

전체 내역은 [CHANGELOG.md](../../CHANGELOG.md)에서 확인할 수 있습니다.

---

## 라이선스 및 출처

- **[GPL-3.0-or-later](../../LICENSE)** 라이선스로 배포됩니다.
- **Based on WestPlay v2.4.1**: `enes-less`의 오픈소스 프로젝트 **[WestPlay v2.4.1](https://github.com/enes-less/WestPlay)**을 기반으로 제작되었습니다. 서드파티 고지: [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) / [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
