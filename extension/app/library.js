// DualCue library: videos, wordbook, flashcards and settings.
// Runs as an extension page, and also as a web page served by the optional self-hosted server
// (so you can review on your phone). In web mode the data lives in localStorage and syncs with the server.
const ext = globalThis.browser ?? globalThis.chrome;
const IS_EXT = !!ext?.runtime?.id;
const { t, setLang, LEARN_LANGS, NATIVE_LANGS, UI_LANGS, defaultLangs } = globalThis.DC_I18N;
const view = document.getElementById('view');

// ---------------------------------------------------------------------------
// Data access: the same calls work in both modes
// ---------------------------------------------------------------------------
let webStore = null;
if (!IS_EXT) {
  webStore = new DC_Store({
    get: async (k) => JSON.parse(localStorage.getItem(`dc_${k}`) || 'null'),
    set: async (k, v) => localStorage.setItem(`dc_${k}`, JSON.stringify(v)),
  });
  let timer = null;
  webStore.onChange(({ silent }) => { if (silent) return; clearTimeout(timer); timer = setTimeout(webSync, 1500); });
}
const webAuth = () => ({ url: location.origin, token: localStorage.getItem('dc_token') || '', cursor: Number(localStorage.getItem('dc_cursor') || 0) });
async function webSync() {
  const auth = webAuth();
  if (!auth.token) return;
  try {
    const r = await webStore.sync(auth);
    localStorage.setItem('dc_cursor', String(r.cursor));
    return r;
  } catch (e) {
    if (/token/i.test(e.message)) { localStorage.removeItem('dc_token'); location.hash = '#/login'; }
    throw e;
  }
}

async function send(type, data = {}) {
  if (IS_EXT) {
    const r = await ext.runtime.sendMessage({ type, ...data });
    if (!r?.ok) throw new Error(r?.error || 'Extension error');
    return r.data;
  }
  const s = webStore;
  switch (type) {
    case 'list': return s.list(data.kind);
    case 'get': return s.get(data.kind, data.id);
    case 'remove': return s.remove(data.kind, data.id);
    case 'saveWord': return s.saveWord(data.word);
    case 'due': return s.due();
    case 'review': return s.review(data.id, data.known);
    case 'exportAll': return s.exportAll();
    case 'importAll': return s.importAll(data.backup);
    case 'clearAll': return s.clear();
    case 'syncNow': return webSync();
    default: throw new Error(`Not available on the web: ${type}`);
  }
}
async function getSettings() {
  const raw = IS_EXT ? (await ext.storage.local.get('settings')).settings : JSON.parse(localStorage.getItem('dc_settings') || 'null');
  return { ...defaultLangs(), uiLang: 'auto', engine: 'auto', level: 'B1', density: 'mid', ...(raw || {}) };
}
async function setSettings(patch) {
  const s = { ...(await getSettings()), ...patch };
  if (IS_EXT) await ext.storage.local.set({ settings: s });
  else localStorage.setItem('dc_settings', JSON.stringify(s));
  return s;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ytUrl = (id, sec) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}${sec ? `&t=${Math.floor(sec)}s` : ''}`;
const SPEECH = { en: 'en-US', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', pt: 'pt-BR', ru: 'ru-RU', vi: 'vi-VN', th: 'th-TH', id: 'id-ID', ar: 'ar-SA', hi: 'hi-IN', tr: 'tr-TR' };
function speak(text, lang) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (lang) u.lang = SPEECH[lang] || lang;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
function toast(msg, ms = 2500) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, ms);
}
function download(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const select = (id, opts, value) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const typeName = (type) => t(type);

async function nav(cur) {
  const due = await send('due').catch(() => []);
  const items = [['videos', t('navVideos')], ['words', t('navWords')], ['review', t('navReview') + (due.length ? `<span class="badge">${due.length}</span>` : '')], ['settings', t('navSettings')]];
  document.getElementById('links').innerHTML = items.map(([k, l]) => `<a href="#/${k}" class="${k === cur ? 'cur' : ''}">${l}</a>`).join('');
  document.title = `DualCue · ${t('libTitle')}`;
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------
const pages = {
  async welcome() {
    const s = await getSettings();
    view.innerHTML = `
      <div class="hero"><h1>${t('wTitle')}</h1><p class="muted">${t('wSub')}</p></div>
      <div class="steps">
        <div class="step"><span class="n">1</span><div><b>${t('learn')}</b><br>${select('w-src', LEARN_LANGS, s.srcLang)}</div></div>
        <div class="step"><span class="n">2</span><div><b>${t('translateTo')}</b><br>${select('w-tgt', NATIVE_LANGS, s.tgtLang)}</div></div>
        <div class="step"><span class="n">3</span><div><b>${t('wStep3')}</b>
          <p><a class="btn" href="https://www.youtube.com/watch?v=arj7oStGLkU" target="_blank" rel="noopener">▶ ${t('wTry')}</a></p>
          <p class="muted small">${t('wDone')}</p></div></div>
      </div>`;
    document.getElementById('w-src').onchange = (e) => setSettings({ srcLang: e.target.value });
    document.getElementById('w-tgt').onchange = (e) => setSettings({ tgtLang: e.target.value });
  },

  async videos() {
    const [videos, words, due] = await Promise.all([send('list', { kind: 'video' }), send('list', { kind: 'word' }), send('due')]);
    videos.sort((a, b) => (b.lastWatchedAt || 0) - (a.lastWatchedAt || 0));
    view.innerHTML = `
      <div class="stats">
        <div class="stat"><span class="muted small">${t('videosStat')}</span><b>${videos.length}</b></div>
        <div class="stat"><span class="muted small">${t('total')}</span><b>${words.length}</b></div>
        <div class="stat"><span class="muted small">${t('due')}</span><b>${due.length}</b></div>
      </div>
      <div class="list">${videos.length ? videos.map((v) => `
        <div class="row">
          <a href="#/video/${esc(v.id)}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy"></a>
          <div class="grow"><a href="#/video/${esc(v.id)}"><b>${esc(v.title || v.id)}</b></a>
            <div class="muted small">${esc(t('watched', new Date(v.lastWatchedAt || v.updatedAt).toLocaleDateString(), Math.round((v.durationSec || 0) / 60), (v.vocab || []).length))}</div></div>
          <a class="btn ghost" href="${ytUrl(v.id)}" target="_blank" rel="noopener">${t('rewatch')}</a>
        </div>`).join('') : `<p class="empty">${t('emptyVideos')}</p>`}</div>`;
  },

  async video(id) {
    const [v, words] = await Promise.all([send('get', { kind: 'video', id }), send('list', { kind: 'word' })]);
    if (!v) { location.hash = '#/videos'; return; }
    const savedIds = new Set(words.map((w) => w.id));
    const fromHere = words.filter((w) => w.videoId === id);
    view.innerHTML = `
      <p><a href="#/videos">${t('back')}</a></p>
      <h1>${esc(v.title || id)}</h1>
      <p><a class="btn ghost" href="${ytUrl(id)}" target="_blank" rel="noopener">${t('rewatch')}</a></p>
      <h2>${t('vocabOfVideo', (v.vocab || []).length)}</h2>
      <div class="list">${(v.vocab || []).map((x, i) => `
        <div class="row"><div class="grow"><b>${esc(x.lemma || x.text)}</b> <span class="muted">${esc(x.tr || '')}</span>
          <div class="muted small">${esc(x.sentence || '')}</div></div>
          <a class="muted small" href="${ytUrl(id, x.start)}" target="_blank" rel="noopener">${fmt(x.start)}</a>
          <button class="icon" data-say="${esc(x.lemma || x.text)}" title="${esc(t('speak'))}">🔊</button>
          <button class="icon" data-add="${i}">${savedIds.has(DC_wordId(x.type || 'word', x.lemma || x.text)) ? '★' : '☆'}</button></div>`).join('')}</div>
      <h2>${t('savedFromVideo', fromHere.length)}</h2>
      <div class="list" id="saved">${fromHere.map(wordRow).join('') || `<p class="muted">—</p>`}</div>`;
    view.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => speak(b.dataset.say, v.lang); });
    view.querySelectorAll('[data-add]').forEach((b) => {
      b.onclick = async () => {
        const x = v.vocab[Number(b.dataset.add)];
        await send('saveWord', { word: { type: x.type || 'word', text: x.lemma || x.text, translation: x.tr, videoId: id, videoTitle: v.title, timeSec: x.start, sentence: x.sentence, lang: v.lang } });
        b.textContent = '★'; toast(t('savedToast'));
      };
    });
    bindRows(view, () => pages.video(id));
  },

  async words(filter = 'all') {
    const all = (await send('list', { kind: 'word' })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    view.innerHTML = `
      <div class="toolbar">
        ${[['all', t('all')], ['word', t('words')], ['phrase', t('phrases')], ['sentence', t('sentences')]].map(([k, l]) => `<button data-f="${k}" class="${k === filter ? 'cur' : ''}">${l}</button>`).join('')}
        <input id="q" type="search" placeholder="${esc(t('search'))}">
      </div>
      <div class="list" id="list"></div>`;
    const q = document.getElementById('q');
    const draw = () => {
      const needle = q.value.trim().toLowerCase();
      const rows = all.filter((w) => (filter === 'all' || w.type === filter) && (!needle || `${w.text} ${w.translation}`.toLowerCase().includes(needle)));
      document.getElementById('list').innerHTML = rows.length ? rows.map(wordRow).join('') : `<p class="empty">${t('emptyWords')}</p>`;
      bindRows(document.getElementById('list'), () => pages.words(filter));
    };
    view.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => pages.words(b.dataset.f); });
    q.oninput = draw;
    draw();
  },

  async review() {
    const due = await send('due');
    let i = 0, flipped = false;
    const draw = () => {
      if (i >= due.length) {
        view.innerHTML = `<div class="deck"><h1>${t('cardsTitle')}</h1><p class="empty" style="width:min(440px,100%)">${due.length ? t('cardsDone') : t('cardsNone')}</p>
          <a class="btn ghost" href="#/words">${t('navWords')}</a></div>`;
        nav('review');
        return;
      }
      const c = due[i];
      view.innerHTML = `<div class="deck">
        <h1>${t('cardsTitle')}</h1>
        <div class="progress"><i style="width:${(i / due.length) * 100}%"></i></div>
        <p class="muted small">${i + 1} / ${due.length}</p>
        <div class="card" id="card" dir="auto">
          <span class="stamp yes">✓</span><span class="stamp no">↺</span>
          <div class="front">${esc(c.text)}</div>
          ${flipped ? `<div class="back">${esc(c.translation || t('noTranslation'))}</div>
            ${c.sentence && c.sentence !== c.text ? `<div class="ctx">“${esc(c.sentence)}”</div>` : ''}
            ${c.videoId ? `<div class="ctx">${t('from')} <a href="${ytUrl(c.videoId, c.timeSec)}" target="_blank" rel="noopener">${esc(c.videoTitle || c.videoId)}</a></div>` : ''}` : ''}
          <span class="hint">${flipped ? t('cardsSwipe') : t('cardsTap')}</span>
        </div>
        <div class="actions">
          <button class="icon" id="say" title="${esc(t('speak'))}">🔊</button>
          ${flipped ? `<button class="ghost" id="again">${t('cardsAgain')}</button><button id="known">${t('cardsKnown')}</button>` : ''}
        </div></div>`;
      const card = document.getElementById('card');
      document.getElementById('say').onclick = () => speak(c.text, c.lang);
      document.getElementById('again')?.addEventListener('click', () => answer(false));
      document.getElementById('known')?.addEventListener('click', () => answer(true));
      bindSwipe(card);
    };
    const answer = async (known) => {
      const card = document.getElementById('card');
      if (card) { card.style.transform = `translateX(${known ? 120 : -120}%) rotate(${known ? 18 : -18}deg)`; card.style.opacity = '0'; }
      await send('review', { id: due[i].id, known });
      setTimeout(() => { i++; flipped = false; draw(); }, 220);
    };
    // Tap to flip; once flipped, swipe right = knew it, left = again.
    function bindSwipe(card) {
      let x0 = null, dx = 0;
      card.onpointerdown = (e) => { x0 = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.classList.add('dragging'); };
      card.onpointermove = (e) => {
        if (x0 == null) return;
        dx = e.clientX - x0;
        if (!flipped) return;
        card.style.transform = `translateX(${dx}px) rotate(${dx / 20}deg)`;
        card.querySelector('.stamp.yes').style.opacity = Math.max(0, dx / 120);
        card.querySelector('.stamp.no').style.opacity = Math.max(0, -dx / 120);
      };
      card.onpointerup = (e) => {
        if (x0 == null) return;
        card.classList.remove('dragging');
        x0 = null;
        if (e.target.closest('a')) return;
        if (flipped && Math.abs(dx) > 90) { answer(dx > 0); return; }
        card.style.transform = '';
        if (Math.abs(dx) < 8 && !flipped) { flipped = true; draw(); }
      };
    }
    document.onkeydown = (e) => {
      if (location.hash !== '#/review' || e.target.matches('input, select, textarea')) return;
      if (e.code === 'Space') { e.preventDefault(); if (!flipped && i < due.length) { flipped = true; draw(); } }
      else if (flipped && e.code === 'ArrowRight') answer(true);
      else if (flipped && e.code === 'ArrowLeft') answer(false);
    };
    draw();
  },

  async settings() {
    const s = await getSettings();
    const sync = IS_EXT ? (await ext.storage.local.get('sync')).sync || {} : webAuth();
    const engines = [['auto', t('eAuto')], ['builtin', t('eBuiltin')], ['google', t('eGoogle')], ['deepl', t('eDeepl')], ['llm', t('eLlm')]];
    const syncStatus = (x) => (x.lastError ? t('syncErr', x.lastError) : x.lastSyncAt ? t('syncOk', new Date(x.lastSyncAt).toLocaleString()) : t('syncNever'));
    view.innerHTML = `
      <h1>${t('navSettings')}</h1>
      <div class="panel"><h2>${t('sGeneral')}</h2>
        <div class="field"><label>${t('uiLang')}</label>${select('uiLang', [['auto', t('auto')], ...UI_LANGS], s.uiLang)}</div>
        <div class="field"><label>${t('learn')}</label>${select('srcLang', LEARN_LANGS, s.srcLang)}</div>
        <div class="field"><label>${t('translateTo')}</label>${select('tgtLang', NATIVE_LANGS, s.tgtLang)}</div>
        <div class="field"><label>${t('level')}</label>${select('level', [['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1']], s.level)}</div>
        <div class="field"><label>${t('density')}</label>${select('density', [['low', t('dLow')], ['mid', t('dMid')], ['high', t('dHigh')]], s.density)}</div>
      </div>
      ${IS_EXT ? `<div class="panel"><h2>${t('sEngine')}</h2>
        <div class="field"><label>${t('engine')}</label>${select('engine', engines, s.engine)}</div>
        <div id="deepl" hidden><div class="field"><label>DeepL ${t('apiKey')}</label><input id="deeplKey" type="password" value="${esc(s.deeplKey || '')}" placeholder="xxxxxxxx-xxxx-…:fx"></div></div>
        <div id="llm" hidden>
          <div class="field"><label>${t('baseUrl')}</label><input id="llmBaseUrl" value="${esc(s.llmBaseUrl || '')}" placeholder="https://api.openai.com/v1"></div>
          <div class="field"><label>${t('apiKey')}</label><input id="llmKey" type="password" value="${esc(s.llmKey || '')}" placeholder="sk-…"></div>
          <div class="field"><label>${t('model')}</label><input id="llmModel" value="${esc(s.llmModel || '')}" placeholder="gpt-4o-mini"></div>
        </div>
        <p class="muted small">${t('engineNote')}</p>
        <div class="actions"><button id="saveEngine">${t('save')}</button><button class="ghost" id="testEngine">${t('test')}</button><span id="testOut" class="muted small"></span></div>
      </div>` : ''}
      <div class="panel"><h2>${t('sSync')}</h2>
        <p class="muted small">${t('syncNote')} <a href="https://github.com/AlvinChange14/dualcue/blob/main/docs/self-hosting.md" target="_blank" rel="noopener">docs/self-hosting.md</a></p>
        ${IS_EXT ? `<div class="field"><label>${t('serverUrl')}</label><input id="syncUrl" value="${esc(sync.url || '')}" placeholder="https://dualcue.example.workers.dev"></div>` : ''}
        <div class="field"><label>${t('token')}</label><input id="syncToken" type="password" value="${esc(sync.token || '')}"></div>
        <p class="muted small" id="syncStatus">${esc(syncStatus(sync))}</p>
        <div class="actions"><button id="connect">${t('connect')}</button>${sync.token ? `<button class="ghost" id="syncNow">${t('syncNow')}</button><button class="ghost" id="disconnect">${t('disconnect')}</button>` : ''}</div>
      </div>
      <div class="panel"><h2>${t('sData')}</h2>
        <div class="actions">
          <button class="ghost" id="exportJson">${t('exportJson')}</button>
          <button class="ghost" id="importJson">${t('importJson')}</button>
          <button class="ghost" id="exportCsv">${t('exportCsv')}</button>
          <button class="ghost" id="exportAnki">${t('exportAnki')}</button>
          <button class="danger" id="clearAll">${t('clearAll')}</button>
        </div>
        <input id="file" type="file" accept="application/json" hidden>
      </div>`;
    const $ = (id) => document.getElementById(id);
    for (const k of ['uiLang', 'srcLang', 'tgtLang', 'level', 'density']) {
      $(k).onchange = async () => { await setSettings({ [k]: $(k).value }); if (k === 'uiLang') { setLang($(k).value); route(); } else toast(t('saved')); };
    }
    if (IS_EXT) {
      const showEngine = () => { $('deepl').hidden = $('engine').value !== 'deepl'; $('llm').hidden = $('engine').value !== 'llm'; };
      showEngine();
      $('engine').onchange = async () => { showEngine(); await setSettings({ engine: $('engine').value }); toast(t('saved')); };
      const saveEngine = async () => {
        const patch = { engine: $('engine').value, deeplKey: $('deeplKey').value.trim(), llmBaseUrl: $('llmBaseUrl').value.trim(), llmKey: $('llmKey').value.trim(), llmModel: $('llmModel').value.trim() };
        if (patch.engine === 'llm' && patch.llmBaseUrl) {
          // Ask for access to the LLM host (must happen directly in the click).
          const granted = await ext.permissions.request({ origins: [`${new URL(patch.llmBaseUrl).origin}/*`] }).catch(() => false);
          if (!granted) { toast(t('permDenied')); return null; }
        }
        await setSettings(patch);
        toast(t('saved'));
        return patch;
      };
      $('saveEngine').onclick = saveEngine;
      $('testEngine').onclick = async () => {
        const patch = await saveEngine();
        if (!patch) return;
        const cur = await getSettings();
        $('testOut').textContent = '…';
        try {
          let out;
          if (patch.engine === 'builtin' || (patch.engine === 'auto' && globalThis.Translator)) {
            const code = (c) => (c === 'zh-TW' ? 'zh-Hant' : c === 'zh-CN' ? 'zh' : c);
            const tr = await Translator.create({ sourceLanguage: 'en', targetLanguage: code(cur.tgtLang) });
            out = await tr.translate('Nice to meet you!');
          } else {
            out = (await send('translate', { lines: ['Nice to meet you!'], sl: 'en', tl: cur.tgtLang, engine: patch.engine }))[0];
          }
          $('testOut').textContent = t('testOk', out);
        } catch (e) { $('testOut').textContent = e.message; }
      };
    }
    $('connect').onclick = async () => {
      const url = IS_EXT ? $('syncUrl').value.trim().replace(/\/$/, '') : location.origin;
      const token = $('syncToken').value.trim();
      if (!url || !token) return;
      if (IS_EXT) {
        const granted = await ext.permissions.request({ origins: [`${new URL(url).origin}/*`] }).catch(() => false);
        if (!granted) { toast(t('permDenied')); return; }
        await ext.storage.local.set({ sync: { url, token, cursor: 0 } });
      } else {
        localStorage.setItem('dc_token', token); localStorage.setItem('dc_cursor', '0');
      }
      $('syncStatus').textContent = '…';
      try { await send('syncNow'); } catch (e) { toast(e.message); }
      pages.settings();
    };
    if ($('syncNow')) $('syncNow').onclick = async () => { $('syncStatus').textContent = '…'; try { await send('syncNow'); } catch (e) { toast(e.message); } pages.settings(); };
    if ($('disconnect')) $('disconnect').onclick = async () => {
      if (IS_EXT) await ext.storage.local.remove('sync'); else { localStorage.removeItem('dc_token'); localStorage.removeItem('dc_cursor'); }
      pages.settings();
    };
    $('exportJson').onclick = async () => download(`dualcue-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await send('exportAll'), null, 2), 'application/json');
    $('importJson').onclick = () => $('file').click();
    $('file').onchange = async () => {
      const f = $('file').files[0];
      if (!f) return;
      try { toast(t('imported', await send('importAll', { backup: JSON.parse(await f.text()) }))); } catch (e) { toast(e.message); }
    };
    const words = async () => (await send('list', { kind: 'word' })).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    $('exportCsv').onclick = async () => {
      const rows = [['type', 'text', 'translation', 'sentence', 'video', 'url', 'saved_at'], ...(await words()).map((w) => [w.type, w.text, w.translation, w.sentence, w.videoTitle, w.videoId ? ytUrl(w.videoId, w.timeSec) : '', new Date(w.createdAt || 0).toISOString()])];
      download('dualcue-wordbook.csv', '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
    };
    $('exportAnki').onclick = async () => {
      // Tab-separated: Front, Back, Tags — import into Anki with "Fields separated by: Tab", HTML allowed.
      const clean = (s) => String(s ?? '').replace(/[\t\n\r]+/g, ' ');
      const lines = (await words()).map((w) => [clean(w.text), clean(w.translation) + (w.sentence && w.sentence !== w.text ? `<br><i>${clean(esc(w.sentence))}</i>` : ''), `dualcue ${w.type}`].join('\t'));
      download('dualcue-anki.txt', '#separator:tab\n#html:true\n#tags column:3\n' + lines.join('\n'));
    };
    $('clearAll').onclick = async () => {
      if (prompt(t('clearConfirm')) !== 'DELETE') return;
      await send('clearAll'); toast('✓'); route();
    };
  },

  async login() {
    view.innerHTML = `<div class="login panel"><h1>DualCue</h1><p class="muted">${t('syncNote')}</p>
      <div class="field"><label>${t('token')}</label><input id="tok" type="password" autofocus></div>
      <div class="actions"><button id="go">${t('connect')}</button></div><p id="err" class="muted small"></p></div>`;
    const go = async () => {
      localStorage.setItem('dc_token', document.getElementById('tok').value.trim());
      localStorage.setItem('dc_cursor', '0');
      try { await webSync(); location.hash = '#/review'; } catch (e) { document.getElementById('err').textContent = e.message; }
    };
    document.getElementById('go').onclick = go;
    document.getElementById('tok').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  },
};

function wordRow(w) {
  return `<div class="row" dir="auto"><div class="grow">
      <span class="tag">${esc(typeName(w.type))}</span><b>${esc(w.text)}</b>
      <div class="muted">${esc(w.translation || '')}</div>
      ${w.videoId ? `<small class="muted">${t('from')} <a href="${ytUrl(w.videoId, w.timeSec)}" target="_blank" rel="noopener">${esc(w.videoTitle || w.videoId)}</a></small>` : ''}
    </div>
    <button class="icon" data-say="${esc(w.text)}" data-lang="${esc(w.lang || '')}" title="${esc(t('speak'))}">🔊</button>
    <button class="icon" data-del="${esc(w.id)}" title="${esc(t('del'))}">🗑</button></div>`;
}
function bindRows(root, reload) {
  root.querySelectorAll('[data-say]').forEach((b) => { if (!b.onclick) b.onclick = () => speak(b.dataset.say, b.dataset.lang); });
  root.querySelectorAll('[data-del]').forEach((b) => {
    b.onclick = async () => { if (!confirm(t('delConfirm'))) return; await send('remove', { kind: 'word', id: b.dataset.del }); reload(); };
  });
}

async function route() {
  const s = await getSettings();
  setLang(s.uiLang);
  const [page, arg] = location.hash.replace(/^#\/?/, '').split('/');
  if (!IS_EXT && !localStorage.getItem('dc_token') && page !== 'login') { location.hash = '#/login'; return; }
  const name = pages[page] ? page : 'videos';
  document.onkeydown = null;
  await nav(name === 'video' ? 'videos' : name);
  try { await pages[name](arg && decodeURIComponent(arg)); } catch (e) { view.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}
window.addEventListener('hashchange', route);
if (!IS_EXT && localStorage.getItem('dc_token')) webSync().then((r) => { if (r?.pulled) route(); }).catch(() => {});
route();
