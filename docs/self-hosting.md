# Self-hosting the sync server

DualCue works fully without a server. A server adds:

- **Sync** of your wordbook and watch history between browsers and computers.
- **Backup** outside your browser.
- **Flashcards on your phone**: the server hosts a mobile-friendly web version of the library at `/`.

The server is ~150 lines ([server/src/app.js](../server/src/app.js)), stores data in SQLite (Cloudflare D1 or a local file), and has one endpoint, `POST /api/sync`.

## 1. Choose an access token

Each person gets a long random token. It is the only credential, so keep it secret.

```bash
openssl rand -hex 24          # or any password manager's generator (16+ characters)
```

`ACCESS_TOKENS` accepts one token, or several `name:token` pairs separated by commas, one per person (each person's data is separate):

```
ACCESS_TOKENS=alice:3f9c…e1,bob:a71b…09
```

## 2a. Cloudflare Workers + D1 (free, no server to maintain)

**One click:** press the button in the README, sign in to Cloudflare, and fill in `ACCESS_TOKENS` when asked. The D1 database is created for you and the server creates its tables on first use.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/AlvinChange14/dualcue)

**Or from the command line:**

```bash
git clone https://github.com/AlvinChange14/dualcue && cd dualcue
npm install
npx wrangler login
npx wrangler deploy                      # creates the D1 database automatically (Wrangler 4.45+)
npx wrangler secret put ACCESS_TOKENS    # paste your token(s)
```

Your server URL is printed at the end, e.g. `https://dualcue.<your-subdomain>.workers.dev`. Cloudflare's free plan (100k requests/day, 5 GB D1) is far more than one learner needs.

## 2b. Docker

```bash
git clone https://github.com/AlvinChange14/dualcue && cd dualcue
echo "ACCESS_TOKENS=me:$(openssl rand -hex 24)" > .env
docker compose up -d
curl http://localhost:8787/api/health
```

Data lives in the `dualcue-data` Docker volume. Update with `git pull && docker compose up -d --build`.

## 2c. Plain Node.js (22.13 or newer)

```bash
npm install
cp .env.example .env     # set ACCESS_TOKENS
npm start                # http://localhost:8787, data in ./data/dualcue.db
```

Environment variables: `ACCESS_TOKENS` (required), `PORT` (8787), `HOST` (0.0.0.0), `DB_PATH` (./data/dualcue.db).

## 3. HTTPS

Use HTTPS for anything beyond your own computer, because the token travels in a header. Cloudflare Workers already has it. For Docker/Node, put the server behind a reverse proxy, for example [Caddy](https://caddyserver.com/):

```
dualcue.example.com {
  reverse_proxy localhost:8787
}
```

or use [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) / [Tailscale](https://tailscale.com/) to reach a home server without opening ports.

## 4. Connect the extension

1. Click the DualCue toolbar icon → **Settings**.
2. Under **Sync server**, enter the URL and your token, then **Connect & sync**. The browser asks permission to access that address: allow it.
3. Do the same in your other browsers. Changes sync a few seconds after you make them, and every 30 minutes.

**On your phone:** open the server URL, enter your token, and review your flashcards. Add it to your home screen for an app-like experience.

## API

```
GET  /api/health   → { ok, app, version, tokensConfigured }
POST /api/sync     Authorization: Bearer <token>
     body  { cursor: number, changes: [{ kind: "word"|"video", id, data, updatedAt, deleted }] }
     reply { cursor, more, changes: [...] }
```

Items are merged last-write-wins by `updatedAt`. `cursor` is a per-user sequence number; ask again with the returned cursor while `more` is true.

## Troubleshooting

| Problem | Fix |
|---|---|
| `Invalid access token` | The token must match one in `ACCESS_TOKENS` exactly (16+ characters). |
| `Server returned 503` | `ACCESS_TOKENS` is not set on the server. |
| Permission was not granted | Click **Connect & sync** again and allow access in the browser prompt. |
| Phone page asks for token every time | Your browser may be clearing site data; allow storage for the site. |
