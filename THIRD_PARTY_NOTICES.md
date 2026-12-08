# Third-party notices

## Word frequency lists (`extension/freq/*.txt`)

Derived from [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (2018 lists, built from OpenSubtitles),
licensed under [Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Changes: trimmed to the 25,000–30,000 most frequent entries, lowercased, removed numbers and punctuation-only entries,
and merged the Simplified and Traditional Chinese lists. These files remain under CC BY-SA 4.0.

## Online services used at runtime (not bundled)

- [Free Dictionary API](https://dictionaryapi.dev/) for English definitions and phonetics.
- Google Translate's public web endpoint, DeepL API, or an OpenAI-compatible API, only when you select that engine.
- The browser's built-in [Translator API](https://developer.chrome.com/docs/ai/translator-api) when available.

## npm dependencies (server)

- [Hono](https://github.com/honojs/hono) and [@hono/node-server](https://github.com/honojs/node-server): MIT.
- [Wrangler](https://github.com/cloudflare/workers-sdk) (development only): MIT OR Apache-2.0.

YouTube is a trademark of Google LLC. DualCue is not affiliated with or endorsed by Google or YouTube.
