// DualCue sync server. Works the same on Cloudflare Workers (D1) and Node.js (SQLite).
// The extension is local-first; this server only stores a copy of your wordbook and history so you can
// sync between browsers/devices and review flashcards on your phone.
import { Hono } from 'hono';
import { cors } from 'hono/cors';

export const VERSION = '1.0.0';
const KINDS = new Set(['word', 'video']);
const MAX_CHANGES = 5000;
const MAX_ITEM_BYTES = 100_000;
const PAGE = 2000;

const enc = new TextEncoder();
const sha256 = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
function sameBytes(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length && i < b.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/**
 * ACCESS_TOKENS: "alice:long-random-token,bob:another-token" (or a single token, which becomes user "default").
 * Each token is one person's private space on the server.
 */
export function parseTokens(raw = '') {
  return String(raw).split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    const i = x.indexOf(':');
    return i > 0 ? { user: x.slice(0, i).trim(), token: x.slice(i + 1).trim() } : { user: 'default', token: x };
  }).filter((x) => x.token.length >= 16);
}

/** @param {{ db: (c) => DB, env: (c) => Record<string,string> }} deps */
export function createApp(deps) {
  const app = new Hono();
  app.use('/api/*', cors({ origin: '*', allowHeaders: ['authorization', 'content-type'], allowMethods: ['GET', 'POST', 'OPTIONS'], maxAge: 86400 }));

  app.get('/', (c) => c.redirect('/app/library.html#/review'));
  app.get('/api/health', (c) => c.json({ ok: true, app: 'dualcue', version: VERSION, tokensConfigured: parseTokens(deps.env(c).ACCESS_TOKENS).length > 0 }));

  // Bearer-token auth (constant-time comparison of SHA-256 digests)
  app.use('/api/sync', async (c, next) => {
    const tokens = parseTokens(deps.env(c).ACCESS_TOKENS);
    if (!tokens.length) return c.json({ error: 'not_configured', message: 'Set ACCESS_TOKENS on the server (at least 16 characters each).' }, 503);
    const given = (c.req.header('authorization') || '').replace(/^Bearer\s+/i, '');
    const digest = await sha256(given);
    let user = null;
    for (const x of tokens) if (sameBytes(digest, await sha256(x.token))) user = x.user;
    if (!user || !given) return c.json({ error: 'unauthorized' }, 401);
    c.set('user', user);
    await next();
  });

  // POST /api/sync { cursor, changes: [{ kind, id, data, updatedAt, deleted }] }
  //   → { cursor, changes, more }   (last write wins, by updatedAt)
  app.post('/api/sync', async (c) => {
    const db = deps.db(c);
    const user = c.get('user');
    let body;
    try { body = await c.req.json(); } catch { return c.json({ error: 'bad_json' }, 400); }
    const cursor = Number.isFinite(body?.cursor) ? Math.max(0, Math.floor(body.cursor)) : 0;
    const changes = Array.isArray(body?.changes) ? body.changes : [];
    if (changes.length > MAX_CHANGES) return c.json({ error: 'too_many_changes', max: MAX_CHANGES }, 413);

    const stmts = [];
    for (const x of changes) {
      if (!x || !KINDS.has(x.kind) || typeof x.id !== 'string' || !x.id || x.id.length > 500) continue;
      if (!Number.isFinite(x.updatedAt)) continue;
      const data = JSON.stringify(x.deleted ? {} : (x.data && typeof x.data === 'object' ? x.data : {}));
      if (data.length > MAX_ITEM_BYTES) continue;
      stmts.push([
        `INSERT INTO items (user, kind, id, data, updated_at, deleted, seq)
         VALUES (?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(seq), 0) + 1 FROM items WHERE user = ?))
         ON CONFLICT (user, kind, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at,
           deleted = excluded.deleted, seq = excluded.seq
         WHERE excluded.updated_at > items.updated_at`,
        [user, x.kind, x.id, data, Math.floor(x.updatedAt), x.deleted ? 1 : 0, user],
      ]);
    }
    if (stmts.length) await db.batch(stmts);

    const rows = await db.all('SELECT kind, id, data, updated_at, deleted, seq FROM items WHERE user = ? AND seq > ? ORDER BY seq LIMIT ?', [user, cursor, PAGE + 1]);
    const more = rows.length > PAGE;
    const page = rows.slice(0, PAGE);
    return c.json({
      cursor: page.length ? page.at(-1).seq : cursor,
      more,
      changes: page.map((r) => ({ kind: r.kind, id: r.id, data: JSON.parse(r.data), updatedAt: r.updated_at, deleted: !!r.deleted })),
    });
  });

  app.notFound((c) => c.json({ error: 'not_found' }, 404));
  app.onError((err, c) => { console.error(err); return c.json({ error: 'server_error' }, 500); });
  return app;
}
