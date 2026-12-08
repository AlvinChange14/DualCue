<div align="center">

<img src="docs/images/logo.svg" width="96" height="96" alt="DualCue logo">

# DualCue

**Learn languages from any YouTube video.**<br>
Dual subtitles · words picked for your level · hover dictionary · wordbook · flashcards

[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/AlvinChange14/dualcue?color=6366f1)](https://github.com/AlvinChange14/dualcue/releases)
[![CI](https://github.com/AlvinChange14/dualcue/actions/workflows/ci.yml/badge.svg)](https://github.com/AlvinChange14/dualcue/actions/workflows/ci.yml)
![Chrome](https://img.shields.io/badge/Chrome-supported-4285F4?logo=googlechrome&logoColor=white)
![Edge](https://img.shields.io/badge/Edge-supported-0078D7?logo=microsoftedge&logoColor=white)
![Firefox](https://img.shields.io/badge/Firefox-supported-FF7139?logo=firefoxbrowser&logoColor=white)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**English** · [繁體中文](docs/i18n/README.zh-TW.md) · [简体中文](docs/i18n/README.zh-CN.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md) · [Español](docs/i18n/README.es.md)

<img src="docs/images/demo.gif" alt="DualCue demo: dual subtitles, hover dictionary and word list on a YouTube video" width="788">

</div>

---

DualCue is a free, open-source browser extension that turns YouTube into a language course. Press one button in the player and you get the original subtitle with a translation under it, the words worth learning highlighted as they are spoken, a dictionary card when you hover a word, and a wordbook you review with flashcards.

**No account. No API key. No server required.** Everything stays in your browser. If you want sync across devices, you can run your own tiny server for free.

## ✨ Features

| | |
|---|---|
| 🎬 **Dual subtitles** | Original + translation, styled separately (size, color, height, background). Works in full screen. |
| 🧠 **Words for your level** | Picks the words worth learning (CEFR A2–C1) using word-frequency lists for 13 languages, as they are spoken. |
| 🖱️ **Hover dictionary** | Hover any word: meaning, phonetics, definitions and examples. The video pauses while you read. |
| ⭐ **Wordbook** | Save words, phrases or whole sentences with one click, each linked back to the exact moment in the video. |
| 🃏 **Flashcards** | Swipe right if you knew it, left to see it again. Simple spaced repetition (1 → 2 → 4 … 60 days). |
| 📜 **Transcript** | Full bilingual transcript in the sidebar; click a line to jump there. |
| 🏁 **End-of-video review** | A quick recap of every word from the video when it ends. |
| 🌍 **16 languages to learn, 17 to translate into** | English, Spanish, French, German, Italian, Portuguese, Russian, Japanese, Korean, Chinese, Vietnamese, Thai, Indonesian, Turkish, Arabic, Hindi. UI in 6 languages. |
| 🔒 **Private by default** | Local-first storage. With the built-in browser AI, translation happens on your device. |
| 🔌 **Your choice of translator** | Browser built-in AI (offline), Google Translate (free), DeepL, or any OpenAI-compatible LLM (OpenAI, Gemini, OpenRouter, Ollama, LM Studio…). |
| ☁️ **Optional self-hosted sync** | One-click deploy to Cloudflare (free tier) or `docker compose up`. Review flashcards on your phone. |
| 📤 **Your data is yours** | Export to JSON, CSV or Anki. Import backups. |

## 📸 Screenshots

| Dual subtitles & word list | Hover dictionary |
|---|---|
| <img src="docs/images/player.png" alt="Dual subtitles" width="420"> | <img src="docs/images/lookup.png" alt="Hover dictionary card" width="420"> |
| **Vocabulary & transcript panel** | **Flashcards** |
| <img src="docs/images/panel.png" alt="Sidebar panel" width="420"> | <img src="docs/images/flashcards.png" alt="Flashcards" width="420"> |
| **Any language pair** | **Subtitle style, even in full screen** |
| <img src="docs/images/languages.png" alt="The same subtitle translated into Chinese, Japanese, Spanish and Korean" width="420"> | <img src="docs/images/settings.png" alt="In-player settings" width="420"> |

<sub>Screenshots and demo were captured on real YouTube. Video: Tim Urban, “Inside the Mind of a Master Procrastinator”, © TED, shown for illustration only.</sub>

## 🚀 Quick start (1 minute)

DualCue is not on the extension stores yet, so you install it in developer mode. It is safe and takes a minute.

**Chrome / Edge / Brave / Arc**

1. Download `dualcue-chrome-x.y.z.zip` from the [latest release](https://github.com/AlvinChange14/dualcue/releases/latest) and unzip it.
2. Open `chrome://extensions` (Edge: `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and pick the unzipped folder (the one that contains `manifest.json`).
   > Seeing "Manifest file is missing or unreadable"? You picked the **Source code** zip. Either use `dualcue-chrome-x.y.z.zip` from **Assets**, or pick the `extension` folder inside the source code.
4. A welcome page opens: choose the language you are learning and your own language.
5. Open any YouTube video with captions and click the **DualCue button** <img src="extension/icons/16.png" width="14" alt=""> in the player bar. That's it.

**Firefox**: download `dualcue-firefox-x.y.z.zip`, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick the zip.

> From source: `git clone https://github.com/AlvinChange14/dualcue` and load the `extension/` folder.

## 🎓 How to use

1. **Turn it on**: click the DualCue button in the YouTube player bar. It glows when active. Want it on every video? Enable *Start automatically on every video*.
2. **Watch**: subtitles appear in two languages. Words worth learning are underlined and collected in the top-right corner of the video.
3. **Hover a word**: a dictionary card appears in the corner (it never covers the middle of the video). Click **Save** to add it to your wordbook. Click **＋** after a subtitle to save the whole sentence.
4. **Adjust**: click **Aa** in the player for size, colors, height, word density and level. Works in full screen.
5. **Review**: click the toolbar icon → **Review**. Flip the card, then swipe or use ← / →.

## 🔤 Translation engines

Pick one in **Settings → Translation engine**. Keys never leave your browser except to go to the provider you chose.

| Engine | Cost | Key | Privacy | Notes |
|---|---|---|---|---|
| **Automatic** (default) | Free | – | – | Uses the browser's built-in AI when available, otherwise Google. |
| **Browser built-in AI** | Free | – | On-device | [Translator API](https://developer.chrome.com/docs/ai/translator-api): Chrome 138+ / Edge 148+ on desktop. Downloads a language model once. |
| **Google Translate** | Free | – | Sent to Google | Uses the public web endpoint; fine for personal use, may be rate-limited. |
| **DeepL** | Free tier 500k chars/month | Yes | Sent to DeepL | [Get a key](https://www.deepl.com/pro-api). |
| **OpenAI-compatible LLM** | Depends | Usually | Depends | OpenAI, Gemini (`https://generativelanguage.googleapis.com/v1beta/openai`), OpenRouter, Groq, or fully local with Ollama / LM Studio. |

More in [docs/translation-engines.md](docs/translation-engines.md).

## ☁️ Self-hosting (optional)

DualCue works 100% without a server. Run one if you want to **sync your wordbook between browsers/devices**, **keep a backup**, or **review flashcards on your phone** (the server also hosts a mobile-friendly web version of the library).

**Cloudflare Workers + D1** (free tier is plenty):

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/AlvinChange14/dualcue)

**Docker**

```bash
git clone https://github.com/AlvinChange14/dualcue && cd dualcue
echo "ACCESS_TOKENS=me:$(openssl rand -hex 24)" > .env
docker compose up -d        # → http://localhost:8787
```

**Node.js 22.13+** (no native dependencies, uses the built-in `node:sqlite`)

```bash
npm install && cp .env.example .env   # edit ACCESS_TOKENS
npm start
```

Then in the extension: **Settings → Sync server**, enter the server URL and your token, and click **Connect & sync**. Full guide, including HTTPS and multiple users: [docs/self-hosting.md](docs/self-hosting.md).

## 🏗️ How it works

```
YouTube page ──► hook.js (page world)      reads caption tracks / captures the player's caption request
             └─► content.js                 subtitles, word picking, hover card, panel, settings
                     │  messages
                     ▼
               background.js                translation engines, dictionary, local store, sync
                     │  optional, HTTPS + bearer token
                     ▼
               server/ (Hono)               POST /api/sync  ·  Cloudflare D1 or SQLite
```

* **Captions** come from YouTube's own caption tracks (manual captions preferred, auto-generated as fallback). No audio is uploaded anywhere.
* **Word picking** uses bundled frequency lists ([FrequencyWords](https://github.com/hermitdave/FrequencyWords)) and `Intl.Segmenter` for languages without spaces. No AI needed.
* **Storage** is local-first (`chrome.storage`); sync is last-write-wins per item.

Details: [docs/architecture.md](docs/architecture.md).

## ❓ FAQ

<details><summary><b>Is it really free? What's the catch?</b></summary>

Yes, MIT-licensed, no account, no ads, no tracking. The default engines (browser AI / Google web) cost nothing. You only pay if you choose a paid engine with your own key.
</details>

<details><summary><b>The button does nothing / "This video has no captions"</b></summary>

DualCue needs captions (manual or auto-generated). Check that the video's CC button works. If subtitles don't appear right away, press play: YouTube only loads captions while the video plays.
</details>

<details><summary><b>Does it work on YouTube Shorts, the mobile site or the YouTube app?</b></summary>

Not yet: it works on `www.youtube.com/watch` pages in desktop browsers. You can review flashcards on your phone through the self-hosted web library.
</details>

<details><summary><b>The built-in browser AI says it's unavailable</b></summary>

It needs Chrome 138+ or Edge 148+ on desktop, enough disk space and RAM, and the language pair must be supported. DualCue falls back to Google automatically in Automatic mode.
</details>

<details><summary><b>How do I use a local model with Ollama?</b></summary>

Choose *OpenAI-compatible LLM*, base URL `http://localhost:11434/v1`, model e.g. `qwen2.5:7b`, no key. Start Ollama with `OLLAMA_ORIGINS=chrome-extension://*` so the extension may call it.
</details>

<details><summary><b>Where is my data stored? Can I move it?</b></summary>

In your browser's extension storage. Export it any time from **Settings → Your data** (JSON backup, CSV, Anki), or connect a sync server.
</details>

<details><summary><b>Is this affiliated with YouTube or Google?</b></summary>

No. DualCue is an independent project. YouTube is a trademark of Google LLC.
</details>

## 🗺️ Roadmap

- [ ] Chrome Web Store / Edge Add-ons / Firefox Add-ons listings
- [ ] Phrase and idiom detection
- [ ] Better word picking for Japanese and Thai (no frequency list yet)
- [ ] More sites (Netflix, local video files)
- [ ] More UI languages: [help translate](CONTRIBUTING.md#translating-the-ui)

Ideas? [Open an issue](https://github.com/AlvinChange14/dualcue/issues/new/choose).

## 🤝 Contributing

Bug reports, translations and pull requests are very welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Adding a UI language is a single file edit.

If DualCue helps you learn, a ⭐ helps other learners find it.

[![Star History Chart](https://api.star-history.com/svg?repos=AlvinChange14/dualcue&type=Date)](https://star-history.com/#AlvinChange14/dualcue&Date)

## 📄 License

[MIT](LICENSE) for the code. Word frequency lists in `extension/freq/` come from [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (CC BY-SA 4.0). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
