// DualCue background worker: translation engines, dictionary, local data store and optional sync.
// Everything network-related runs here so YouTube's page CSP/CORS never gets in the way.
if (typeof importScripts === 'function' && !globalThis.DC_Store) importScripts('shared/store.js');

const ext = globalThis.browser ?? chrome;
const store = new DC_Store({
  get: async (k) => (await ext.storage.local.get(k))[k],
  set: (k, v) => ext.storage.local.set({ [k]: v }),
});

async function getSettings() { return (await ext.storage.local.get('settings')).settings || {}; }

// ---------------------------------------------------------------------------
// Translation engines (the browser's built-in Translator API runs in the content script,
// because it needs a page context and a user click to download its model)
// ---------------------------------------------------------------------------
const memo = new Map();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Google Translate's free web endpoint. No key, but unofficial: fine for personal use. */
async function google(text, sl, tl) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url);
    if (res.ok) return ((await res.json())[0] || []).map((seg) => seg[0] || '').join('');
    await wait(800 * (attempt + 1));
  }
  throw new Error('Google Translate is temporarily unavailable');
}
const googleLang = (c) => (c === 'zh' ? 'zh-CN' : c);

async function googleBatch(lines, sl, tl) {
  // Join lines with newlines and send in ~1200-char batches; fall back to one-by-one if line counts drift.
  const out = new Array(lines.length).fill(null);
  const batches = [];
  let cur = [], len = 0;
  lines.forEach((text, i) => {
    if (len + text.length > 1200 && cur.length) { batches.push(cur); cur = []; len = 0; }
    cur.push({ i, text }); len += text.length + 1;
  });
  if (cur.length) batches.push(cur);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(4, batches.length) }, async () => {
    while (next < batches.length) {
      const b = batches[next++];
      const parts = (await google(b.map((x) => x.text).join('\n'), googleLang(sl), tl)).split('\n');
      if (parts.length === b.length) b.forEach((x, k) => { out[x.i] = parts[k].trim(); });
      else for (const x of b) out[x.i] = (await google(x.text, googleLang(sl), tl)).trim();
    }
  }));
  return out;
}

const DEEPL_TARGET = { 'zh-TW': 'ZH-HANT', 'zh-CN': 'ZH-HANS', en: 'EN-US', pt: 'PT-BR' };
async function deeplBatch(lines, sl, tl, cfg) {
  if (!cfg.deeplKey) throw new Error('Add your DeepL API key in Settings');
  const host = cfg.deeplKey.trim().endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
  const out = [];
  for (let i = 0; i < lines.length; i += 50) {
    const res = await fetch(`${host}/v2/translate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `DeepL-Auth-Key ${cfg.deeplKey.trim()}` },
      body: JSON.stringify({ text: lines.slice(i, i + 50), source_lang: sl.split('-')[0].toUpperCase(), target_lang: DEEPL_TARGET[tl] || tl.toUpperCase() }),
    });
    if (!res.ok) throw new Error(`DeepL error ${res.status}${res.status === 403 ? ' (check your key)' : ''}`);
    out.push(...(await res.json()).translations.map((x) => x.text));
  }
  return out;
}

const LANG_NAMES = { en: 'English', 'zh-TW': 'Traditional Chinese (Taiwan)', 'zh-CN': 'Simplified Chinese', zh: 'Chinese', ja: 'Japanese', ko: 'Korean', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese', ru: 'Russian', vi: 'Vietnamese', th: 'Thai', id: 'Indonesian', tr: 'Turkish', ar: 'Arabic', hi: 'Hindi' };
async function llmBatch(lines, sl, tl, cfg) {
  if (!cfg.llmBaseUrl || !cfg.llmModel) throw new Error('Set the LLM base URL and model in Settings');
  const out = [];
  for (let i = 0; i < lines.length; i += 40) {
    const chunk = lines.slice(i, i + 40);
    let parsed = null;
    for (let attempt = 0; attempt < 2 && !parsed; attempt++) {
      const res = await fetch(cfg.llmBaseUrl.replace(/\/$/, '') + '/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(cfg.llmKey ? { authorization: `Bearer ${cfg.llmKey.trim()}` } : {}) },
        body: JSON.stringify({
          model: cfg.llmModel,
          temperature: 0.2,
          messages: [
            { role: 'system', content: `You translate video subtitles from ${LANG_NAMES[sl] || sl} into ${LANG_NAMES[tl] || tl}. Keep it natural and short, like subtitles. Reply with ONLY a JSON array of strings with exactly the same number of items as the input, in the same order.` },
            { role: 'user', content: JSON.stringify(chunk) },
          ],
        }),
      });
      if (!res.ok) throw new Error(`LLM error ${res.status}`);
      const text = (await res.json()).choices?.[0]?.message?.content || '';
      try {
        const arr = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
        if (Array.isArray(arr) && arr.length === chunk.length) parsed = arr.map(String);
      } catch { /* retry */ }
    }
    if (!parsed) throw new Error('The LLM did not return a valid translation list');
    out.push(...parsed);
  }
  return out;
}

async function translate(lines, sl, tl, engine) {
  const cfg = await getSettings();
  engine = engine || cfg.engine || 'auto';
  if (engine === 'auto' || engine === 'builtin') engine = 'google'; // the content script already tried the built-in model
  const out = new Array(lines.length).fill(null);
  const todo = [];
  lines.forEach((raw, i) => {
    const text = String(raw ?? '').replace(/\n/g, ' ').trim();
    const key = `${engine}|${sl}|${tl}|${text}`;
    if (!text) out[i] = '';
    else if (memo.has(key)) out[i] = memo.get(key);
    else todo.push({ i, text, key });
  });
  if (todo.length) {
    const fn = engine === 'deepl' ? deeplBatch : engine === 'llm' ? llmBatch : googleBatch;
    const res = await fn(todo.map((x) => x.text), sl, tl, cfg);
    todo.forEach((x, k) => { out[x.i] = res[k]; memo.set(x.key, res[k]); });
    if (memo.size > 20000) memo.clear();
  }
  return out;
}

// ---------------------------------------------------------------------------
// Dictionary: free dictionaryapi.dev for English, translation for everything else
// ---------------------------------------------------------------------------
async function lookup(word, sl, tl, engine) {
  const [dict, meaning] = await Promise.all([
    sl === 'en'
      ? fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : null,
    engine === 'skip' ? '' : translate([word], sl, tl, engine).then((r) => r[0]).catch(() => ''),
  ]);
  const entry = Array.isArray(dict) ? dict[0] : null;
  const senses = [], examples = [];
  for (const m of entry?.meanings || []) {
    const d = m.definitions?.[0];
    if (d) senses.push({ pos: m.partOfSpeech, def: d.definition });
    for (const dd of m.definitions || []) if (dd.example && examples.length < 2) examples.push(dd.example);
  }
  return { word, phonetic: entry?.phonetic || entry?.phonetics?.find((p) => p.text)?.text || '', meaning, senses: senses.slice(0, 3), examples };
}

// ---------------------------------------------------------------------------
// Word frequency lists (bundled; used to pick words that fit your level)
// ---------------------------------------------------------------------------
const freqCache = new Map();
async function freq(lang) {
  if (!freqCache.has(lang)) {
    freqCache.set(lang, fetch(ext.runtime.getURL(`freq/${lang}.txt`)).then((r) => (r.ok ? r.text() : '')).catch(() => ''));
  }
  return freqCache.get(lang);
}

// ---------------------------------------------------------------------------
// Per-video translation cache (local only, trimmed to the 300 most recent videos)
// ---------------------------------------------------------------------------
async function cacheSet(key, value) {
  await ext.storage.local.set({ [`cache:${key}`]: { ...value, at: Date.now() } });
  const all = await ext.storage.local.get(null);
  const keys = Object.keys(all).filter((k) => k.startsWith('cache:')).sort((a, b) => (all[b].at || 0) - (all[a].at || 0));
  if (keys.length > 300) await ext.storage.local.remove(keys.slice(300));
}

// ---------------------------------------------------------------------------
// Optional sync with a self-hosted DualCue server
// ---------------------------------------------------------------------------
let syncing = null;
async function syncNow() {
  const { sync } = await ext.storage.local.get('sync');
  if (!sync?.url || !sync?.token) return { ok: false, error: 'not_configured' };
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      const r = await store.sync(sync);
      await ext.storage.local.set({ sync: { ...sync, cursor: r.cursor, lastSyncAt: Date.now(), lastError: '' } });
      return { ok: true, ...r };
    } catch (e) {
      await ext.storage.local.set({ sync: { ...sync, lastError: e.message } });
      return { ok: false, error: e.message };
    } finally { syncing = null; }
  })();
  return syncing;
}
let syncTimer = null;
store.onChange(({ silent }) => { if (silent) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 8000); });
ext.alarms?.create('dc-sync', { periodInMinutes: 30 });
ext.alarms?.onAlarm.addListener((a) => { if (a.name === 'dc-sync') syncNow(); });

// ---------------------------------------------------------------------------
// Messages from content scripts, the popup and the library page
// ---------------------------------------------------------------------------
const handlers = {
  translate: (m) => translate(m.lines, m.sl, m.tl, m.engine),
  lookup: (m) => lookup(m.word, m.sl, m.tl, m.engine),
  freq: (m) => freq(m.lang),
  cacheGet: async (m) => (await ext.storage.local.get(`cache:${m.key}`))[`cache:${m.key}`] || null,
  cacheSet: (m) => cacheSet(m.key, m.value),
  list: (m) => store.list(m.kind),
  get: (m) => store.get(m.kind, m.id),
  put: (m) => store.put(m.kind, m.id, m.data),
  remove: (m) => store.remove(m.kind, m.id),
  saveWord: (m) => store.saveWord(m.word),
  due: () => store.due(),
  review: (m) => store.review(m.id, m.known),
  exportAll: () => store.exportAll(),
  importAll: (m) => store.importAll(m.backup),
  clearAll: async () => {
    await store.clear();
    const all = await ext.storage.local.get(null);
    await ext.storage.local.remove(Object.keys(all).filter((k) => k.startsWith('cache:')));
  },
  syncNow: () => syncNow(),
  openLibrary: (m) => ext.tabs.create({ url: ext.runtime.getURL(`app/library.html${m.hash || ''}`) }),
};

ext.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const fn = handlers[msg?.type];
  if (!fn) return false;
  Promise.resolve().then(() => fn(msg)).then(
    (data) => sendResponse({ ok: true, data }),
    (e) => sendResponse({ ok: false, error: e?.message || String(e) }),
  );
  return true;
});

ext.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') ext.tabs.create({ url: ext.runtime.getURL('app/library.html#/welcome') });
});
