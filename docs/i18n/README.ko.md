<div align="center">

<img src="../images/logo.svg" width="96" height="96" alt="DualCue logo">

# DualCue

**어떤 YouTube 영상으로든 외국어 공부.**<br>
이중 자막 · 수준별 단어 · 마우스 오버 사전 · 단어장 · 플래시카드

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · **한국어** · [Español](README.es.md)

<img src="../images/demo.gif" alt="DualCue demo" width="788">

</div>

DualCue는 YouTube를 언어 수업으로 바꿔 주는 무료 오픈 소스 브라우저 확장 프로그램입니다. 플레이어의 버튼 하나로 원문 자막 아래에 번역이 표시되고, 배울 만한 단어가 나오는 순간 강조됩니다. 단어에 마우스를 올리면 사전 카드가 나오고, 단어장에 저장해 플래시카드로 복습할 수 있습니다.

**계정, API 키, 서버 모두 필요 없습니다.** 데이터는 브라우저에만 저장됩니다. 여러 기기에서 동기화하려면 무료로 서버를 직접 운영할 수 있습니다.

## ✨ 기능

- 🎬 **이중 자막**: 원문과 번역의 크기·색·위치를 따로 설정, 전체 화면 지원.
- 🧠 **수준별 단어**: 13개 언어 빈도 목록으로 A2–C1 수준에 맞는 단어 추출.
- 🖱️ **마우스 오버 사전**: 뜻, 발음 기호, 정의, 예문. 보는 동안 영상 일시정지.
- ⭐ **단어장**: 단어·표현·문장을 한 번에 저장, 영상의 그 순간으로 연결.
- 🃏 **플래시카드**: 알면 오른쪽, 모르면 왼쪽으로 스와이프. 간격 반복.
- 🌍 **학습 16개 언어 × 번역 17개 언어**, UI 6개 언어.
- 🔌 **번역 엔진 선택**: 브라우저 내장 AI(오프라인), Google 번역(무료), DeepL, OpenAI 호환 LLM(Ollama 로컬 모델 포함).
- ☁️ **선택적 셀프 호스팅 동기화**: Cloudflare 원클릭 배포 또는 `docker compose up`. 휴대폰에서도 복습.
- 📤 JSON·CSV·Anki **내보내기**.

## 🚀 빠른 시작

1. [최신 릴리스](https://github.com/AlvinChange14/dualcue/releases/latest)에서 `dualcue-chrome-x.y.z.zip`을 받아 압축 해제.
2. `chrome://extensions`(Edge: `edge://extensions`)에서 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 눌러 폴더를 선택.
4. 환영 페이지에서 배울 언어와 모국어를 선택.
5. 자막이 있는 YouTube 영상에서 플레이어의 **DualCue 버튼**을 누르면 끝.

Firefox: `about:debugging#/runtime/this-firefox`에서 **임시 부가 기능 로드**로 `dualcue-firefox-x.y.z.zip`을 선택하세요.

## ☁️ 셀프 호스팅 동기화 (선택)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/AlvinChange14/dualcue) 또는 Docker:

```bash
git clone https://github.com/AlvinChange14/dualcue && cd dualcue
echo "ACCESS_TOKENS=me:$(openssl rand -hex 24)" > .env
docker compose up -d
```

자세한 내용: [docs/self-hosting.md](../self-hosting.md) (영어).

## 🤝 기여하기

버그 제보, 번역, PR 모두 환영합니다. [CONTRIBUTING.md](../../CONTRIBUTING.md)를 참고하세요. 도움이 되었다면 ⭐를 눌러 주세요!

## 📄 라이선스

코드는 [MIT](../../LICENSE), 빈도 목록은 [FrequencyWords](https://github.com/hermitdave/FrequencyWords)(CC BY-SA 4.0). DualCue는 YouTube/Google과 관련이 없습니다.
