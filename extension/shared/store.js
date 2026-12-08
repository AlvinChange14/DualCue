// Local-first data store shared by the extension background worker and the web library.
//
// Everything lives in one `items` map: { "<kind>:<id>": { kind, id, data, updatedAt, deleted, dirty } }
//   kind "word"  – wordbook entries (words, phrases, sentences) with spaced-repetition fields
//   kind "video" – watch history with the words picked for that video
// Items are merged last-write-wins on `updatedAt`, which makes the optional sync server simple.
(() => {
  const DAY = 86400000;

  const wordId = (type, text) => `${type}:${String(text).trim().toLowerCase()}`;

  class Store {
    /** @param {{ get(key: string): Promise<any>, set(key: string, value: any): Promise<void> }} kv */
    constructor(kv) { this.kv = kv; this.items = null; this.queue = Promise.resolve(); this.listeners = new Set(); }

    async load() {
      if (!this.items) this.items = (await this.kv.get('items')) || {};
      return this.items;
    }
    // Writes are serialized so concurrent saves never lose each other.
    mutate(fn, { silent = false } = {}) {
      const run = this.queue.then(async () => {
        const items = await this.load();
        const result = await fn(items);
        await this.kv.set('items', items);
        this.listeners.forEach((l) => l({ silent }));
        return result;
      });
      this.queue = run.catch(() => {});
      return run;
    }
    onChange(fn) { this.listeners.add(fn); }

    async list(kind) {
      const items = await this.load();
      return Object.values(items).filter((x) => x.kind === kind && !x.deleted).map((x) => ({ id: x.id, updatedAt: x.updatedAt, ...x.data }));
    }
    async get(kind, id) {
      const x = (await this.load())[`${kind}:${id}`];
      return x && !x.deleted ? { id: x.id, updatedAt: x.updatedAt, ...x.data } : null;
    }
    put(kind, id, data, { merge = true } = {}) {
      return this.mutate((items) => {
        const key = `${kind}:${id}`;
        const old = items[key];
        const base = merge && old && !old.deleted ? old.data : {};
        items[key] = { kind, id, data: { ...base, ...data }, updatedAt: Date.now(), deleted: false, dirty: true };
        return { id, ...items[key].data };
      });
    }
    remove(kind, id) {
      return this.mutate((items) => {
        const key = `${kind}:${id}`;
        if (items[key]) items[key] = { kind, id, data: {}, updatedAt: Date.now(), deleted: true, dirty: true };
      });
    }

    // ---------- wordbook ----------
    saveWord({ type = 'word', text, translation = '', note = '', videoId = '', videoTitle = '', timeSec = 0, sentence = '', lang = '' }) {
      const id = wordId(type, text);
      return this.mutate((items) => {
        const key = `word:${id}`;
        const old = items[key] && !items[key].deleted ? items[key].data : null;
        const data = old
          ? { ...old, translation: translation || old.translation }
          : { type, text: String(text).trim(), translation, note, videoId, videoTitle, timeSec, sentence, lang, createdAt: Date.now(), reviewCount: 0, nextReviewAt: 0 };
        items[key] = { kind: 'word', id, data, updatedAt: Date.now(), deleted: false, dirty: true };
        return { id, ...data };
      });
    }
    async due(limit = 100) {
      const now = Date.now();
      return (await this.list('word')).filter((w) => !w.nextReviewAt || w.nextReviewAt <= now)
        .sort((a, b) => (a.nextReviewAt || 0) - (b.nextReviewAt || 0)).slice(0, limit);
    }
    // Simple spaced repetition: remembered → interval doubles (1, 2, 4 … 60 days); forgot → back to tomorrow.
    review(id, known) {
      return this.mutate((items) => {
        const x = items[`word:${id}`];
        if (!x || x.deleted) return null;
        const count = known ? (x.data.reviewCount || 0) + 1 : 0;
        const days = known ? Math.min(2 ** (count - 1), 60) : 1;
        const nextReviewAt = known ? Date.now() + days * DAY : Date.now() + 10 * 60000;
        x.data = { ...x.data, reviewCount: count, nextReviewAt, lastReviewedAt: Date.now() };
        x.updatedAt = Date.now(); x.dirty = true;
        return { days };
      });
    }

    // ---------- backup ----------
    async exportAll() {
      const items = await this.load();
      return { app: 'dualcue', version: 1, exportedAt: new Date().toISOString(), items: Object.values(items).filter((x) => !x.deleted).map(({ dirty, ...x }) => x) };
    }
    importAll(backup) {
      const list = Array.isArray(backup?.items) ? backup.items : [];
      return this.mutate((items) => {
        let n = 0;
        for (const x of list) {
          if (!x || typeof x.kind !== 'string' || typeof x.id !== 'string' || typeof x.data !== 'object') continue;
          const key = `${x.kind}:${x.id}`;
          if (items[key] && items[key].updatedAt >= (x.updatedAt || 0)) continue;
          items[key] = { kind: x.kind, id: x.id, data: x.data, updatedAt: x.updatedAt || Date.now(), deleted: !!x.deleted, dirty: true };
          n++;
        }
        return n;
      });
    }
    clear() { return this.mutate((items) => { for (const k of Object.keys(items)) delete items[k]; }); }

    // ---------- optional sync with a self-hosted server ----------
    async sync({ url, token, cursor = 0 }, fetchImpl = fetch) {
      const items = await this.load();
      let changes = Object.values(items).filter((x) => x.dirty).map(({ dirty, ...x }) => x);
      const sent = new Map(changes.map((x) => [`${x.kind}:${x.id}`, x.updatedAt]));
      let pulled = 0, more = true;
      const pushed = changes.length;
      while (more) {
        const res = await fetchImpl(url.replace(/\/$/, '') + '/api/sync', {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
          body: JSON.stringify({ cursor, changes }),
        });
        if (res.status === 401) throw new Error('Invalid access token');
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        const out = await res.json();
        await this.mutate((cur) => {
          for (const [key, at] of sent) if (cur[key] && cur[key].updatedAt === at) cur[key].dirty = false;
          for (const x of out.changes || []) {
            const key = `${x.kind}:${x.id}`;
            if (cur[key] && (cur[key].updatedAt > x.updatedAt || (cur[key].dirty && cur[key].updatedAt === x.updatedAt))) continue;
            cur[key] = { kind: x.kind, id: x.id, data: x.data || {}, updatedAt: x.updatedAt, deleted: !!x.deleted, dirty: false };
          }
        }, { silent: true });
        sent.clear();
        changes = [];
        pulled += (out.changes || []).length;
        cursor = out.cursor ?? cursor;
        more = !!out.more;
      }
      return { cursor, pushed, pulled };
    }
  }

  globalThis.DC_Store = Store;
  globalThis.DC_wordId = wordId;
})();
