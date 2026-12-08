<div align="center">

<img src="../images/logo.svg" width="96" height="96" alt="DualCue logo">

# DualCue

**用任何 YouTube 视频学外语。**<br>
双语字幕 · 按水平挑单词 · 划词查询 · 生词本 · 卡片复习

[English](../../README.md) · [繁體中文](README.zh-TW.md) · **简体中文** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md)

<img src="../images/demo.gif" alt="DualCue demo" width="788">

</div>

DualCue 是免费、开源的浏览器扩展，把 YouTube 变成语言课。点一下播放器上的按钮，就能看到原文字幕和下方的翻译；值得学的单词在说出来时被标出，鼠标移到单词上就出现词典卡片，加入生词本后用卡片复习。

**无需注册、无需 API 密钥、无需服务器。** 数据都留在你的浏览器里。想跨设备同步，可以免费自建一个小服务器。

## ✨ 功能

- 🎬 **双语字幕**：原文、译文分别设置大小、颜色、高度；全屏也能用。
- 🧠 **按水平挑单词**：使用 13 种语言的词频表，按 A2–C1 水平挑出值得学的词。
- 🖱️ **划词查询**：释义、音标、英英解释和例句；查看时视频自动暂停。
- ⭐ **生词本**：一键收藏单词、短语或整句，并链接回视频的那一秒。
- 🃏 **卡片复习**：记得向右滑、忘了向左滑，间隔重复。
- 🌍 **16 种学习语言 × 17 种翻译语言**，界面支持 6 种语言。
- 🔌 **翻译引擎任选**：浏览器内置 AI（离线）、Google 翻译（免费）、DeepL、任何 OpenAI 兼容 LLM（含 Ollama 本地模型）。
- ☁️ **可选自建同步**：一键部署到 Cloudflare 或 `docker compose up`，手机也能复习。
- 📤 **导出** JSON、CSV、Anki。

## 🚀 快速开始

1. 在 [最新版本](https://github.com/AlvinChange14/dualcue/releases/latest) 下载 `dualcue-chrome-x.y.z.zip` 并解压。
2. 打开 `chrome://extensions`（Edge：`edge://extensions`），开启「**开发者模式**」。
3. 点击「**加载已解压的扩展程序**」，选择解压后的文件夹。
4. 在欢迎页选择要学的语言和你的母语。
5. 打开有字幕的 YouTube 视频，点击播放器工具栏上的 **DualCue 按钮**。

Firefox：下载 `dualcue-firefox-x.y.z.zip`，在 `about:debugging#/runtime/this-firefox` 点击「临时载入附加组件」。

## ☁️ 自建同步（可选）

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/AlvinChange14/dualcue) 或 Docker：

```bash
git clone https://github.com/AlvinChange14/dualcue && cd dualcue
echo "ACCESS_TOKENS=me:$(openssl rand -hex 24)" > .env
docker compose up -d
```

详细说明见 [docs/self-hosting.md](../self-hosting.md)（英文）。

## 🤝 参与贡献

欢迎提交问题、翻译和 PR，见 [CONTRIBUTING.md](../../CONTRIBUTING.md)。如果 DualCue 对你有帮助，请点个 ⭐！

## 📄 许可证

代码采用 [MIT](../../LICENSE)；词频表来自 [FrequencyWords](https://github.com/hermitdave/FrequencyWords)（CC BY-SA 4.0）。DualCue 与 YouTube／Google 无关。
