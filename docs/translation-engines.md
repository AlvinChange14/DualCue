# Translation engines

Choose in **Settings → Translation engine**. Subtitles are translated once per video and cached locally.

## Automatic (default)

Tries the browser's built-in AI first; if it is not available for your browser or language pair, uses Google Translate.

## Browser built-in AI (Translator API)

- **Where:** Chrome 138+ and Edge 148+ on desktop (Windows, macOS, Linux, ChromeOS). Not on mobile, Firefox or Safari yet.
- **Cost / privacy:** free and on-device. After a one-time model download per language pair, nothing is sent anywhere.
- **First use:** the model downloads after you click the DualCue button; you'll see progress in a small notice.
- **Requirements:** roughly 22 GB free disk space and 16 GB RAM or a capable GPU (see [Chrome's docs](https://developer.chrome.com/docs/ai/translator-api)).

## Google Translate (free)

Uses the public endpoint behind Google Translate's web widget. No key, good quality, but unofficial: heavy use can be rate-limited. Fine for personal learning.

## DeepL

1. Create a free account at [deepl.com/pro-api](https://www.deepl.com/pro-api) (500,000 characters/month free).
2. Copy your key (free keys end with `:fx`) into DualCue.

Not every language is supported by DeepL (for example Vietnamese, Thai, Hindi); pick another engine for those.

## OpenAI-compatible LLM

Any service with a `/chat/completions` endpoint. Enter the base URL, key and model, then press **Test**.

| Provider | Base URL | Example model |
|---|---|---|
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-2.5-flash` |
| OpenRouter | `https://openrouter.ai/api/v1` | `meta-llama/llama-3.3-70b-instruct` |
| Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| Ollama (local) | `http://localhost:11434/v1` | `qwen2.5:7b` |
| LM Studio (local) | `http://localhost:1234/v1` | the loaded model |

**Ollama:** allow the extension to call it by starting Ollama with `OLLAMA_ORIGINS=chrome-extension://*` (Windows: set it as a user environment variable and restart Ollama).

Model names change often; use whatever your provider currently lists. Subtitles are sent in batches of 40 lines and the model is asked to return a JSON array.

## Dictionary

English words also get phonetics, definitions and examples from the free [dictionaryapi.dev](https://dictionaryapi.dev/). Other languages show the translation of the word.
