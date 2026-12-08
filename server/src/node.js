// Node.js / Docker entry: API + the web library (so you can review flashcards on your phone).
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, parseTokens, VERSION } from './app.js';
import { openDb } from './sqlite.js';

const here = dirname(fileURLToPath(import.meta.url));
const env = process.env;
const db = openDb(env.DB_PATH || join(here, '..', 'data', 'dualcue.db'));
const staticRoot = relative(process.cwd(), env.STATIC_DIR || join(here, '..', '..', 'extension')) || '.';

const root = new Hono();
root.route('/', createApp({ db: () => db, env: () => env }));
root.use('/*', serveStatic({ root: staticRoot }));

const port = Number(env.PORT || 8787);
serve({ fetch: root.fetch, port, hostname: env.HOST || '0.0.0.0' }, () => {
  console.log(`DualCue server ${VERSION} on http://localhost:${port}`);
  if (!parseTokens(env.ACCESS_TOKENS).length) console.warn('⚠ ACCESS_TOKENS is not set: sync is disabled until you set it (see .env.example).');
});
