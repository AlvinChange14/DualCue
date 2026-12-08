import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../../extension/shared/store.js';

const memKv = () => { const m = new Map(); return { get: async (k) => structuredClone(m.get(k)), set: async (k, v) => { m.set(k, structuredClone(v)); } }; };

test('saving the same word twice keeps one entry and updates the translation', async () => {
  const s = new globalThis.DC_Store(memKv());
  await s.saveWord({ type: 'word', text: 'Ubiquitous', translation: '' });
  await s.saveWord({ type: 'word', text: 'ubiquitous', translation: '無所不在的' });
  const words = await s.list('word');
  assert.equal(words.length, 1);
  assert.equal(words[0].translation, '無所不在的');
});

test('spaced repetition: known doubles the interval, again comes back soon', async () => {
  const s = new globalThis.DC_Store(memKv());
  const w = await s.saveWord({ type: 'word', text: 'gist' });
  assert.equal((await s.due()).length, 1);
  assert.equal((await s.review(w.id, true)).days, 1);
  assert.equal((await s.due()).length, 0);
  assert.equal((await s.review(w.id, true)).days, 2);
  assert.equal((await s.review(w.id, true)).days, 4);
  await s.review(w.id, false);
  assert.equal((await s.get('word', w.id)).reviewCount, 0);
});

test('export / import round-trip and concurrent writes are not lost', async () => {
  const s = new globalThis.DC_Store(memKv());
  await Promise.all(Array.from({ length: 50 }, (_, i) => s.saveWord({ type: 'word', text: `w${i}` })));
  assert.equal((await s.list('word')).length, 50);
  const backup = await s.exportAll();
  const s2 = new globalThis.DC_Store(memKv());
  assert.equal(await s2.importAll(backup), 50);
  assert.equal(await s2.importAll(backup), 0);
  assert.equal(await s2.importAll({ items: [{ kind: 1 }, null, 'x'] }), 0);
});
