<div align="center">

<img src="../images/logo.svg" width="96" height="96" alt="DualCue logo">

# DualCue

**どんな YouTube 動画でも語学学習に。**<br>
二言語字幕 · レベル別の単語 · マウスオーバー辞書 · 単語帳 · フラッシュカード

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · **日本語** · [한국어](README.ko.md) · [Español](README.es.md)

<img src="../images/demo.gif" alt="DualCue demo" width="788">

</div>

DualCue は YouTube を語学の教材に変える、無料・オープンソースのブラウザ拡張機能です。プレーヤーのボタンを押すだけで、原文字幕の下に翻訳が表示され、覚えるべき単語が話されたタイミングでハイライトされます。単語にマウスを乗せると辞書カードが表示され、単語帳に保存してフラッシュカードで復習できます。

**アカウント不要、API キー不要、サーバー不要。** データはすべてブラウザの中に保存されます。複数端末で同期したい場合は、無料で自分のサーバーを立てられます。

## ✨ 機能

- 🎬 **二言語字幕**：原文と翻訳のサイズ・色・位置を個別に設定。全画面でも使えます。
- 🧠 **レベル別の単語抽出**：13 言語の頻度リストで A2〜C1 に合った単語を抽出。
- 🖱️ **マウスオーバー辞書**：意味・発音記号・定義・例文。表示中は動画が一時停止。
- ⭐ **単語帳**：単語・フレーズ・文をワンクリックで保存。動画のその瞬間へのリンク付き。
- 🃏 **フラッシュカード**：覚えていたら右、忘れたら左へスワイプ。間隔反復。
- 🌍 **学習 16 言語 × 翻訳 17 言語**、UI は 6 言語。
- 🔌 **翻訳エンジンを選べる**：ブラウザ内蔵 AI（オフライン）、Google 翻訳（無料）、DeepL、OpenAI 互換 LLM（Ollama のローカルモデルも可）。
- ☁️ **任意のセルフホスト同期**：Cloudflare へワンクリックデプロイ、または `docker compose up`。スマホでも復習。
- 📤 JSON・CSV・Anki へ**書き出し**。

## 🚀 クイックスタート

1. [最新リリース](https://github.com/AlvinChange14/dualcue/releases/latest)から `dualcue-chrome-x.y.z.zip` をダウンロードして展開。
2. `chrome://extensions`（Edge は `edge://extensions`）を開き、「**デベロッパーモード**」をオン。
3. 「**パッケージ化されていない拡張機能を読み込む**」で展開したフォルダを選択。
4. ようこそページで学ぶ言語と母語を選択。
5. 字幕付きの YouTube 動画を開き、プレーヤーの **DualCue ボタン**を押すだけ。

Firefox：`dualcue-firefox-x.y.z.zip` を `about:debugging#/runtime/this-firefox` の「一時的なアドオンを読み込む」で読み込みます。

## ☁️ セルフホスト同期（任意）

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/AlvinChange14/dualcue) または Docker：

```bash
git clone https://github.com/AlvinChange14/dualcue && cd dualcue
echo "ACCESS_TOKENS=me:$(openssl rand -hex 24)" > .env
docker compose up -d
```

詳しくは [docs/self-hosting.md](../self-hosting.md)（英語）。

## 🤝 コントリビュート

バグ報告・翻訳・プルリクエスト歓迎です。[CONTRIBUTING.md](../../CONTRIBUTING.md) をご覧ください。役に立ったら ⭐ をお願いします！

## 📄 ライセンス

コードは [MIT](../../LICENSE)。頻度リストは [FrequencyWords](https://github.com/hermitdave/FrequencyWords)（CC BY-SA 4.0）。DualCue は YouTube／Google とは無関係です。
