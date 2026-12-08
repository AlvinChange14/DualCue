// Cloudflare Workers entry. Static files (the web library) are served from ./extension by Workers Assets.
import { createApp } from './app.js';
import schema from '../migrations/0001_init.sql';

let ready = null;
// Create tables on first use, so a fresh deploy needs no manual migration step.
const ensureSchema = (DB) => (ready ||= DB.batch(schema.replace(/^--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean).map((s) => DB.prepare(s))).catch((e) => { ready = null; throw e; }));

const d1 = (DB) => ({
  all: async (sql, params = []) => { await ensureSchema(DB); return (await DB.prepare(sql).bind(...params).all()).results; },
  batch: async (stmts) => { await ensureSchema(DB); return DB.batch(stmts.map(([sql, params]) => DB.prepare(sql).bind(...params))); },
});

const app = createApp({ db: (c) => d1(c.env.DB), env: (c) => c.env });
export default app;
