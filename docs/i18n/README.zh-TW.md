<div align="center">

<img src="../images/logo.svg" width="96" height="96" alt="DualCue logo">

# DualCue

**用任何 YouTube 影片學外語。**<br>
雙語字幕 · 依程度挑單字 · 滑過查字 · 字庫 · 字卡複習

[English](../../README.md) · **繁體中文** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md)

<img src="../images/demo.gif" alt="DualCue 示範" width="788">

</div>

DualCue 是免費、開源的瀏覽器擴充套件，把 YouTube 變成語言課。按一下播放器上的按鈕，就會看到原文字幕和下方的翻譯；值得學的單字在說出來的當下被標出來，滑過單字就出現字典卡，存進字庫後用字卡複習。

**不用註冊、不用 API 金鑰、不需要伺服器。** 資料都留在你的瀏覽器。想跨裝置同步，可以免費自架一個小伺服器。

## ✨ 功能

- 🎬 **雙語字幕**：原文、翻譯分開設定大小、顏色、高度、背景；全螢幕也能用。
- 🧠 **依程度挑單字**：用 13 種語言的字頻表，依 A2–C1 程度挑出值得學的字，跟著影片出現。
- 🖱️ **滑過查字**：顯示意思、音標、英英解釋和例句；看字卡時影片自動暫停。
- ⭐ **字庫**：一鍵存單字、片語或整句，並連回影片的那一秒。
- 🃏 **字卡**：記得就往右滑、忘了往左滑，間隔複習（1 → 2 → 4 … 60 天）。
- 📜 **字幕全文**、🏁 **看完總複習**。
- 🌍 **16 種學習語言 × 17 種翻譯語言**，介面支援 6 種語言。
- 🔌 **翻譯引擎任選**：瀏覽器內建 AI（離線）、Google 翻譯（免費）、DeepL、任何 OpenAI 相容 LLM（含 Ollama 本機模型）。
- ☁️ **選用自架同步**：一鍵部署到 Cloudflare（免費額度）或 `docker compose up`，手機也能複習字卡。
- 📤 **資料是你的**：匯出 JSON、CSV、Anki，也能還原備份。

## 🚀 快速開始（1 分鐘）

**Chrome / Edge / Brave**

1. 到 [最新版本](https://github.com/AlvinChange14/dualcue/releases/latest) 下載 `dualcue-chrome-x.y.z.zip` 並解壓縮。
2. 打開 `chrome://extensions`（Edge 是 `edge://extensions`），開啟右上角的「**開發人員模式**」。
3. 按「**載入未封裝項目**」，選剛剛解壓縮的資料夾（裡面要有 `manifest.json`）。
   > 出現「資訊清單檔案遺失或無法讀取」？代表你下載的是 **Source code** 壓縮檔。請改下載 **Assets** 裡的 `dualcue-chrome-x.y.z.zip`，或選原始碼裡面的 `extension` 資料夾。
4. 會開啟歡迎頁：選你要學的語言和你的母語。
5. 打開任何有字幕的 YouTube 影片，按播放器工具列上的 **DualCue 按鈕**，完成！

**Firefox**：下載 `dualcue-firefox-x.y.z.zip`，打開 `about:debugging#/runtime/this-firefox`，按「載入暫時附加元件」選 zip。

## 🎓 使用方式

1. **開啟**：按播放器工具列的 DualCue 按鈕，亮起來就開始。想每部影片都自動開，在設定勾「開啟影片時自動啟動」。
2. **看影片**：字幕變雙語，值得學的單字會加底線，並收集在影片右上角。
3. **滑過單字**：右上角出現字典卡（不擋畫面中央），按「存入字庫」。字幕後面的「＋」可存整句。
4. **調整**：按播放器上的「Aa」調字幕大小、顏色、高度、單字量和程度，全螢幕也能用。
5. **複習**：按瀏覽器右上角的 DualCue 圖示 →「複習」，翻面後左右滑或按 ← / →。

## 🔤 翻譯引擎

| 引擎 | 費用 | 金鑰 | 隱私 |
|---|---|---|---|
| 自動（預設） | 免費 | 不用 | 有內建 AI 就用內建，否則用 Google |
| 瀏覽器內建 AI | 免費 | 不用 | 在你電腦上翻譯（Chrome 138+／Edge 148+ 桌面版） |
| Google 翻譯 | 免費 | 不用 | 送到 Google |
| DeepL | 每月 50 萬字免費 | 要 | 送到 DeepL |
| OpenAI 相容 LLM | 看服務 | 通常要 | OpenAI、Gemini、OpenRouter，或用 Ollama 完全本機 |

詳見 [docs/translation-engines.md](../translation-engines.md)。

## ☁️ 自架同步（選用）

不架伺服器也能完整使用。架了可以：跨瀏覽器／電腦同步字庫、備份、用手機複習字卡。

- **Cloudflare（免費）**：[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/AlvinChange14/dualcue)，部署時填入 `ACCESS_TOKENS`。
- **Docker**：
  ```bash
  git clone https://github.com/AlvinChange14/dualcue && cd dualcue
  echo "ACCESS_TOKENS=me:$(openssl rand -hex 24)" > .env
  docker compose up -d
  ```
- **Node.js 22.13+**：`npm install && cp .env.example .env && npm start`

接著在擴充套件「設定 → 同步伺服器」填網址和權杖，按「連線並同步」。完整教學：[docs/self-hosting.md](../self-hosting.md)。

## ❓ 常見問題

- **真的免費嗎？** 是，MIT 授權，沒有帳號、廣告或追蹤。只有你自己選付費引擎並填自己的金鑰才會花錢。
- **按了沒反應／說沒有字幕？** 影片要有字幕（人工或自動產生）。字幕沒馬上出現就按播放，YouTube 只在播放時載入字幕。
- **支援 Shorts、手機版嗎？** 目前支援桌面瀏覽器的 `youtube.com/watch` 頁面；手機可透過自架的網頁版複習字卡。
- **資料存在哪？** 存在瀏覽器的擴充套件儲存空間，隨時可在「設定 → 我的資料」匯出。
- **和 YouTube／Google 有關係嗎？** 沒有，DualCue 是獨立專案。

## 🤝 參與貢獻

歡迎回報問題、翻譯和 PR，請看 [CONTRIBUTING.md](../../CONTRIBUTING.md)。如果 DualCue 對你有幫助，按個 ⭐ 讓更多學習者找到它！

## 📄 授權

程式碼採用 [MIT](../../LICENSE)。`extension/freq/` 字頻表來自 [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords)（CC BY-SA 4.0），見 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md)。
