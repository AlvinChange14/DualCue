# Changelog

All notable changes are listed here. This project follows [Semantic Versioning](https://semver.org/).

## [1.0.1] – 2026-12-08

- Fixed: subtitles could stay stuck loading in browsers whose built-in Translator API never answers; DualCue now falls back to Google Translate after 5 seconds.
- Fixed: the "downloading offline model" message no longer appears when the model is already installed.
- Docs: explain the "Manifest file is missing" error when the Source code zip is loaded by mistake.

## [1.0.0] – 2026-12-08

First public release.

- Dual subtitles on YouTube with separate styling for original and translation, in-player settings that work in full screen.
- Vocabulary picked for your level (A2–C1) with bundled frequency lists for 13 languages; word list on the video.
- Hover dictionary card with phonetics, definitions and examples (English), translation for every language.
- Wordbook for words, phrases and sentences; flashcards with swipe gestures and spaced repetition.
- Bilingual transcript panel and end-of-video review.
- Translation engines: browser built-in AI (Translator API), Google Translate (free), DeepL, any OpenAI-compatible LLM.
- Local-first storage, JSON/CSV/Anki export, backup import.
- Optional self-hosted sync server: Cloudflare Workers + D1 (one-click deploy) or Node.js/Docker with SQLite; web library for phones.
- UI in English, 繁體中文, 简体中文, 日本語, 한국어, Español.
