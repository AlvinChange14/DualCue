# Privacy

DualCue has no accounts, no analytics and no tracking. The authors run no server that receives your data.

**Stored on your device** (browser extension storage): your settings, wordbook, watch history and a cache of subtitle translations. Remove it any time from *Settings → Your data → Delete all data*, or by removing the extension.

**Sent over the network, only as needed:**

| What | Where | When |
|---|---|---|
| Subtitle lines and looked-up words | The translation engine you selected (Google, DeepL or your LLM provider). With the browser's built-in AI, nothing leaves your device. | When you turn DualCue on for a video, or hover a word |
| English words you look up | [dictionaryapi.dev](https://dictionaryapi.dev/) | When you hover an English word |
| Your wordbook and history | Your own sync server | Only if you connect one |

API keys you enter are stored in your browser and sent only to the provider they belong to.
The extension only runs on `www.youtube.com`. It asks for access to other sites (your LLM endpoint or sync server) only when you configure them.
