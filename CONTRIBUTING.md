# Contributing to DualCue

Thanks for helping! Every kind of contribution counts: bug reports, translations, docs, code.

## Development setup

```bash
git clone https://github.com/AlvinChange14/dualcue && cd dualcue
npm install          # only needed for the server and checks
npm run lint         # syntax + i18n completeness checks
npm test             # server + data store tests
npm run build        # dist/dualcue-chrome-*.zip and dist/dualcue-firefox-*.zip
```

The extension has **no build step**. Load `extension/` with *Load unpacked* in `chrome://extensions`, edit a file, then click the reload icon on the extension card and refresh YouTube.

Run the server locally with `npm run dev` (Node) or `npm run cf:dev` (Cloudflare's local runtime). Put `ACCESS_TOKENS=me:some-long-dev-token` in `.env` (Node) or `.dev.vars` (Wrangler).

## Project layout

```
extension/
  manifest.json         MV3 manifest (Chrome, Edge, Firefox)
  background.js         translation engines, dictionary, store, sync
  content/hook.js       runs in the YouTube page: caption tracks
  content/content.js    everything you see on YouTube
  shared/i18n.js        UI strings + language lists
  shared/store.js       local-first data store (also used by the web library)
  app/                  library: videos, wordbook, flashcards, settings
  popup/                toolbar popup
  freq/                 word frequency lists (CC BY-SA 4.0)
server/
  src/app.js            Hono app: /api/health, /api/sync
  src/worker.js         Cloudflare Workers entry (D1)
  src/node.js           Node.js entry (node:sqlite)
  test/                 node:test tests
```

## Translating the UI

1. Open `extension/shared/i18n.js`.
2. Copy the `S.en = { … }` block, name it after your language (for example `S.fr`), and translate the values. Keep the `(n) => …` functions as functions.
3. Add `['fr', 'Français']` to `UI_LANGS`.
4. Optionally add `extension/_locales/fr/messages.json` for the store name and description.
5. Run `npm run lint`: it tells you if any string is missing.

## Pull requests

- Keep PRs focused; one feature or fix per PR.
- Run `npm run lint && npm test` before pushing.
- For UI changes, add a screenshot or short GIF to the PR.
- Use plain, friendly wording in the UI. Many users are language learners.

## Reporting bugs

Use the [bug report form](https://github.com/AlvinChange14/dualcue/issues/new?template=bug_report.yml). Include the browser and version, the YouTube video link, the languages you chose and the translation engine. Screenshots of the console (F12) help a lot.

By contributing you agree that your contributions are licensed under the MIT License.
