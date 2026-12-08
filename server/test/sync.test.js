import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp, parseTokens } from '../src/app.js';
import { openDb } from '../src/sqlite.js';
import '../../extension/shared/store.js';

const TOKEN_A = 'alice-token-0123456789abcdef';
const TOKEN_B = 'bob-token-0123456789abcdef';
const env = { ACCESS_TOKENS: `alice:${TOKEN_A},bob:${TOKEN_B}` };

function setup(e = env) {
  const db = openDb(':memory:');
  const app = createApp({ db: () => db, env: () => e });
  const sync = (token, body) => app.request('/api/sync', {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  // fetch shim so the real client Store talks to the in-memory app
  const fetchImpl = (url, init) => app.request(new URL(url).pathname, init);
  return { app, sync, fetchImpl };
}
const memKv = () => { const m = new Map(); return { get: async (k) => structuredClone(m.get(k)), set: async (k, v) => { m.set(k, structuredClone(v)); } }; };

test('parseTokens supports named and single tokens and ignores short ones', () => {
  assert.deepEqual(parseTokens('a:0123456789abcdef,0123456789abcdefXYZ,b:short'), [
    { user: 'a', token: '0123456789abcdef' }, { user: 'default', token: '0123456789abcdefXYZ' },
  ]);
});

test('health works without auth', async () => {
  const { app } = setup();
  const r = await app.request('/api/health');
  assert.equal(r.status, 200);
  assert.equal((await r.json()).tokensConfigured, true);
});

test('sync rejects missing or wrong tokens, and refuses when no tokens are configured', async () => {
  const { sync } = setup();
  assert.equal((await sync('nope', { changes: [] })).status, 401);
  assert.equal((await sync('', { changes: [] })).status, 401);
  const empty = setup({ ACCESS_TOKENS: '' });
  assert.equal((await empty.sync(TOKEN_A, { changes: [] })).status, 503);
});

test('push, pull, last-write-wins and per-user isolation', async () => {
  const { sync } = setup();
  const w = { kind: 'word', id: 'word:hello', data: { text: 'hello', translation: '你好' }, updatedAt: 1000 };
  let r = await (await sync(TOKEN_A, { cursor: 0, changes: [w] })).json();
  assert.equal(r.changes.length, 1);
  const cursor = r.cursor;

  // older write loses
  await sync(TOKEN_A, { cursor, changes: [{ ...w, data: { text: 'hello', translation: 'old' }, updatedAt: 500 }] });
  r = await (await sync(TOKEN_A, { cursor: 0, changes: [] })).json();
  assert.equal(r.changes[0].data.translation, '你好');

  // newer write wins and shows up after the cursor
  await sync(TOKEN_A, { cursor, changes: [{ ...w, data: { text: 'hello', translation: '哈囉' }, updatedAt: 2000 }] });
  r = await (await sync(TOKEN_A, { cursor, changes: [] })).json();
  assert.equal(r.changes.length, 1);
  assert.equal(r.changes[0].data.translation, '哈囉');

  // bob sees nothing of alice's
  r = await (await sync(TOKEN_B, { cursor: 0, changes: [] })).json();
  assert.equal(r.changes.length, 0);
});

test('invalid items are ignored', async () => {
  const { sync } = setup();
  const r = await (await sync(TOKEN_A, { changes: [{ kind: 'evil', id: 'x', data: {}, updatedAt: 1 }, { kind: 'word', id: '', updatedAt: 1 }, { kind: 'word', id: 'a', updatedAt: 'x' }, null] })).json();
  assert.equal(r.changes.length, 0);
});

test('two browsers stay in sync through the real client store, including deletes', async () => {
  const { fetchImpl } = setup();
  const a = new globalThis.DC_Store(memKv());
  const b = new globalThis.DC_Store(memKv());
  const auth = { url: 'http://x', token: TOKEN_A, cursor: 0 };
  let ca = 0, cb = 0;

  await a.saveWord({ type: 'word', text: 'serendipity', translation: '意外的驚喜' });
  await a.put('video', 'abc123', { title: 'Demo', vocab: [] });
  ca = (await a.sync({ ...auth, cursor: ca }, fetchImpl)).cursor;
  cb = (await b.sync({ ...auth, cursor: cb }, fetchImpl)).cursor;
  assert.equal((await b.list('word'))[0].text, 'serendipity');
  assert.equal((await b.get('video', 'abc123')).title, 'Demo');

  await b.review('word:serendipity', true);
  await b.remove('video', 'abc123');
  cb = (await b.sync({ ...auth, cursor: cb }, fetchImpl)).cursor;
  ca = (await a.sync({ ...auth, cursor: ca }, fetchImpl)).cursor;
  assert.equal((await a.list('word'))[0].reviewCount, 1);
  assert.equal(await a.get('video', 'abc123'), null);

  // nothing dirty after a clean round-trip
  const r = await a.sync({ ...auth, cursor: ca }, fetchImpl);
  assert.equal(r.pushed, 0);
});

test('large pulls are paginated', async () => {
  const { fetchImpl } = setup();
  const a = new globalThis.DC_Store(memKv());
  for (let i = 0; i < 2500; i++) a.items = { ...(await a.load()), [`word:word:w${i}`]: { kind: 'word', id: `word:w${i}`, data: { type: 'word', text: `w${i}` }, updatedAt: 1 + i, deleted: false, dirty: true } };
  await a.sync({ url: 'http://x', token: TOKEN_A, cursor: 0 }, fetchImpl);
  const b = new globalThis.DC_Store(memKv());
  const r = await b.sync({ url: 'http://x', token: TOKEN_A, cursor: 0 }, fetchImpl);
  assert.equal((await b.list('word')).length, 2500);
  assert.equal(r.pulled, 2500);
});
