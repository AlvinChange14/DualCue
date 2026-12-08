// DualCue on YouTube: player button, dual subtitles, vocabulary, hover dictionary, wordbook and end-of-video review.
(() => {
  const ext = globalThis.browser ?? chrome;
  const { t, setLang, LEARN_LANGS, NATIVE_LANGS, learnName, defaultLangs } = globalThis.DC_I18N;

  const DEFAULT_SETTINGS = {
    ...defaultLangs(), uiLang: 'auto', engine: 'auto', density: 'mid', level: 'B1',
    origSize: 22, origColor: '#ffffff', transSize: 20, transColor: '#fde68a', bgOpacity: 70, bottomPct: 12,
    showOrig: true, showTrans: true, pauseOnHover: true, autoStart: false, showMiniList: true,
  };
  const SPEECH_LANG = { en: 'en-US', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT',
    pt: 'pt-BR', ru: 'ru-RU', vi: 'vi-VN', th: 'th-TH', id: 'id-ID', ar: 'ar-SA', hi: 'hi-IN', tr: 'tr-TR' };
  const FREQ_LANGS = new Set(['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ko', 'zh', 'vi', 'id', 'tr', 'ar']);
  const baseLang = (code) => (code || '').toLowerCase().split('-')[0];

  const state = {
    active: false, loading: false, videoId: null, title: '',
    cues: [],          // [{ start, dur, text, tr }]
    vocab: [],         // [{ start, type, text, lemma, tr, sentence }]
    settings: { ...DEFAULT_SETTINGS },
    saved: new Set(),  // wordbook ids
    pausedByHover: false, lastCueIdx: -1, reviewShown: false,
    lang: 'en',        // caption language actually used for this video
    builtin: null,     // the browser's Translator instance, when available
  };

  // ---------- helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const h = (tag, attrs = {}, ...children) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null) el.setAttribute(k, v);
    }
    for (const c of children.flat()) if (c != null) el.append(c);
    return el;
  };
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const video = () => $('#movie_player video') || $('video');
  const send = async (type, data = {}) => {
    const r = await ext.runtime.sendMessage({ type, ...data });
    if (!r?.ok) throw new Error(r?.error || 'Extension error');
    return r.data;
  };
  const wordId = (type, text) => `${type}:${String(text).trim().toLowerCase()}`;
  const speak = (text) => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG[state.lang] || state.lang;
    u.rate = 0.9;
    speechSynthesis.speak(u);
  };
  function toast(msg, ms = 3500) {
    document.querySelectorAll('.dc-toast').forEach((x) => x.remove());
    const el = h('div', { class: 'dc-toast' }, msg);
    document.body.append(el);
    setTimeout(() => el.remove(), ms);
  }

  // ---------- talk to hook.js in the page (MAIN world) ----------
  let reqId = 0;
  const pending = new Map();
  const capturedTimedtext = [];
  window.addEventListener('message', (e) => {
    if (e.source !== window || e.data?.source !== 'dualcue-hook') return;
    if (e.data.type === 'reply') { pending.get(e.data.id)?.(e.data.payload); pending.delete(e.data.id); }
    else if (e.data.type === 'timedtext') { capturedTimedtext.push(e.data.payload); if (capturedTimedtext.length > 20) capturedTimedtext.shift(); }
  });
  const hook = (type, extra = {}, timeout = 8000) => new Promise((resolve) => {
    const id = ++reqId;
    pending.set(id, resolve);
    window.postMessage({ source: 'dualcue-content', type, id, ...extra }, '*');
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); resolve(null); } }, timeout);
  });

  // ---------- captions ----------
  function parseJson3(body) {
    let data;
    try { data = JSON.parse(body); } catch { return []; }
    const cues = [];
    for (const ev of data.events || []) {
      if (!ev.segs) continue;
      const text = ev.segs.map((s) => s.utf8 || '').join('').replace(/\s+/g, ' ').trim();
      if (text) cues.push({ start: ev.tStartMs / 1000, dur: (ev.dDurationMs || 2000) / 1000, text });
    }
    return mergeShort(cues);
  }
  // Auto-generated captions are chopped into tiny overlapping pieces; merge them into readable lines.
  const tooShort = (s) => (/[぀-ヿ一-鿿฀-๿]/.test(s) ? s.length < 10 : s.split(' ').length < 6);
  function mergeShort(cues) {
    const out = [];
    const sep = /^(ja|zh|th)$/.test(state.lang) ? '' : ' ';
    for (const c of cues) {
      const prev = out.at(-1);
      if (prev && tooShort(prev.text) && c.start - prev.start < 4 && !/[.?!。？！]$/.test(prev.text)) {
        prev.text += sep + c.text;
        prev.dur = c.start + c.dur - prev.start;
      } else out.push({ ...c });
    }
    for (let i = 0; i < out.length - 1; i++) out[i].dur = Math.min(out[i].dur, out[i + 1].start - out[i].start);
    return out;
  }
  const withFmt = (url) => { const u = new URL(url, location.origin); u.searchParams.set('fmt', 'json3'); return u.toString(); };

  async function loadCaptions() {
    const info = await hook('getTracks');
    if (!info?.videoId) return { info, cues: [] };
    const want = state.settings.srcLang;
    const same = info.tracks.filter((tr) => baseLang(tr.languageCode) === want);
    let track = same.find((tr) => tr.kind !== 'asr') || same.find((tr) => tr.kind === 'asr');
    if (!track && info.tracks.length) {
      // The language you want isn't there: use the video's own language (auto captions are usually the spoken one).
      track = info.tracks.find((tr) => tr.kind === 'asr') || info.tracks[0];
      toast(t('fallbackLang', learnName(want), learnName(baseLang(track.languageCode))), 5000);
    }
    if (!track) return { info, cues: [] };
    state.lang = baseLang(track.languageCode);

    // 1) Download the track directly.
    const r = await hook('fetchTrack', { url: withFmt(track.baseUrl) });
    let cues = r?.ok ? parseJson3(r.body) : [];
    if (cues.length) return { info, cues };

    // 2) Ask the player to load the track and capture its own request (YouTube needs a page-generated token,
    //    and only requests captions while the video is playing).
    const isMine = (c) => {
      const u = new URL(c.url, location.origin);
      return u.searchParams.get('v') === info.videoId && baseLang(u.searchParams.get('lang')) === state.lang && !u.searchParams.get('tlang');
    };
    const tryCaptured = () => {
      for (const c of [...capturedTimedtext].reverse()) {
        if (!isMine(c) || !c.body.trim().startsWith('{')) continue;
        const parsed = parseJson3(c.body);
        if (parsed.length) return parsed;
      }
      return [];
    };
    cues = tryCaptured();
    if (cues.length) return { info, cues };
    await hook('enableTrack', { languageCode: track.languageCode, kind: track.kind });
    let warned = false;
    for (let i = 0; i < 120 && !cues.length; i++) {
      await new Promise((r2) => setTimeout(r2, 500));
      cues = tryCaptured();
      if (!cues.length && !warned && i >= 4 && video()?.paused) { warned = true; toast(t('pressPlay'), 8000); }
    }
    return { info, cues };
  }

  // ---------- translation ----------
  const builtinCode = (c) => (c === 'zh-TW' ? 'zh-Hant' : c === 'zh-CN' ? 'zh' : c);
  /** Try the browser's built-in, on-device Translator API (Chrome 138+ / Edge 148+ desktop). Must start from a click. */
  // Some browsers expose the API but never settle the promise (e.g. when the page is hidden). Never let that block subtitles.
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  async function prepareBuiltin() {
    state.builtin = null;
    const engine = state.settings.engine;
    if (engine !== 'auto' && engine !== 'builtin') return;
    const T = globalThis.Translator;
    if (!T) { if (engine === 'builtin') toast(t('builtinFallback'), 5000); return; }
    const opts = { sourceLanguage: builtinCode(state.settings.srcLang), targetLanguage: builtinCode(state.settings.tgtLang) };
    try {
      const av = await withTimeout(T.availability(opts), 5000);
      if (av === 'unavailable') { if (engine === 'builtin') toast(t('builtinFallback'), 5000); return; }
      state.builtin = await withTimeout(T.create({
        ...opts,
        // Only a real first-time download shows progress; an installed model can still emit a 0→100% event.
        monitor: (m) => m.addEventListener('downloadprogress', (e) => { if (av !== 'available' && e.loaded < 1) toast(t('builtinDownloading', Math.round(e.loaded * 100)), 3000); }),
      }), 120000);
      state.builtin.dcKey = `${opts.sourceLanguage}>${opts.targetLanguage}`;
    } catch { if (engine === 'builtin') toast(t('builtinFallback'), 5000); }
  }
  const engineName = () => (state.builtin ? 'builtin' : (state.settings.engine === 'auto' || state.settings.engine === 'builtin') ? 'google' : state.settings.engine);

  async function translateLines(lines) {
    // The built-in model was created for the language you chose to learn; if the video fell back to another
    // caption language, use the background engines instead.
    if (state.builtin && builtinCode(state.lang) === builtinCode(state.settings.srcLang)) {
      try {
        const out = new Array(lines.length);
        let next = 0;
        await Promise.all(Array.from({ length: 4 }, async () => {
          while (next < lines.length) { const i = next++; out[i] = lines[i] ? await state.builtin.translate(lines[i]) : ''; }
        }));
        return out;
      } catch { state.builtin = null; }
    }
    return send('translate', { lines, sl: state.lang, tl: state.settings.tgtLang, engine: engineName() });
  }

  // ---------- picking vocabulary (frequency lists, no AI needed) ----------
  // Rank thresholds per level: words rarer than this rank are picked. per = max words per minute.
  const DENSITY = {
    low: { per: 3, rank: { A2: 1500, B1: 3000, B2: 5000, C1: 8000 }, len: { A2: 6, B1: 7, B2: 8, C1: 9 } },
    mid: { per: 6, rank: { A2: 800, B1: 1500, B2: 2500, C1: 4000 }, len: { A2: 4, B1: 5, B2: 6, C1: 7 } },
    high: { per: 10, rank: { A2: 500, B1: 1000, B2: 1800, C1: 3000 }, len: { A2: 3, B1: 4, B2: 5, C1: 6 } },
  };
  const rankMaps = new Map();
  async function loadFreq(lang) {
    if (!FREQ_LANGS.has(lang) || rankMaps.has(lang)) return;
    const text = await send('freq', { lang }).catch(() => '');
    const map = new Map();
    text.split('\n').forEach((w, i) => { if (w && !map.has(w)) map.set(w, i + 1); });
    rankMaps.set(lang, map);
  }
  const rankOf = (lang, w) => rankMaps.get(lang)?.get(w);
  function englishLemma(word) {
    const w = word.toLowerCase();
    const cands = new Set([w]);
    const add = (x) => { if (x && x.length > 2) cands.add(x); };
    if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
    if (w.endsWith('es')) add(w.slice(0, -2));
    if (w.endsWith('s')) add(w.slice(0, -1));
    if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
    if (w.endsWith('ed')) { add(w.slice(0, -2)); add(w.slice(0, -1)); if (w.at(-3) === w.at(-4)) add(w.slice(0, -3)); }
    if (w.endsWith('ing')) { add(w.slice(0, -3)); add(w.slice(0, -3) + 'e'); if (w.at(-4) === w.at(-5)) add(w.slice(0, -4)); }
    if (w.endsWith('ly')) add(w.slice(0, -2));
    let best = null;
    for (const c of cands) { const r = rankOf('en', c); if (r && (!best || r < best.rank)) best = { lemma: c, rank: r }; }
    return best;
  }

  // Japanese, Chinese and Thai have no spaces: use the browser's Intl.Segmenter.
  const segCache = new Map();
  function segmentWords(text) {
    const lang = state.lang;
    if (!segCache.has(lang)) {
      try { segCache.set(lang, new Intl.Segmenter(lang, { granularity: 'word' })); } catch { segCache.set(lang, null); }
    }
    const seg = segCache.get(lang);
    if (!seg) return text.split(/(\s+)/).map((p) => ({ segment: p, isWordLike: /\p{L}/u.test(p) }));
    return [...seg.segment(text)];
  }
  // Languages without a bundled frequency list: rough rules (kanji/katakana words in Japanese, long words elsewhere).
  function scoreHeuristic(tok, lang, level, dens) {
    if (/\d/.test(tok)) return 0;
    if (lang === 'ja') return /[一-鿿゠-ヿ]/.test(tok) && tok.length >= 2 ? tok.length * 10 + (/[一-鿿]/.test(tok) ? 5 : 0) : 0;
    if (lang === 'th') return tok.length >= 3 ? tok.length : 0;
    return tok.length >= dens.len[level] + 1 ? tok.length : 0;
  }
  const LATIN = /^[\p{Script=Latin}\p{Script=Cyrillic}]/u;

  function pickVocab(cues) {
    const dens = DENSITY[state.settings.density] || DENSITY.mid;
    const level = state.settings.level || 'B1';
    const minRank = dens.rank[level] || dens.rank.B1;
    const lang = state.lang;
    const seen = new Set();
    const buckets = new Map();
    const push = (c, item) => {
      const minute = Math.floor(c.start / 60);
      if (!buckets.has(minute)) buckets.set(minute, []);
      buckets.get(minute).push({ start: c.start, sentence: c.text, type: 'word', tr: null, ...item });
    };
    for (const c of cues) {
      if (lang === 'en') {
        const tokens = c.text.match(/[A-Za-z]+(?:'[a-z]+)?/g) || [];
        tokens.forEach((tok, k) => {
          if (tok.length < 3 || tok.includes("'")) return;
          if (k > 0 && /^[A-Z]/.test(tok)) return; // capitalized mid-sentence: usually a name
          const info = englishLemma(tok);
          if (!info || info.rank < minRank || seen.has(info.lemma)) return;
          seen.add(info.lemma);
          push(c, { text: tok, lemma: info.lemma, rank: info.rank });
        });
        continue;
      }
      let k = 0;
      for (const sg of segmentWords(c.text)) {
        if (!sg.isWordLike) continue;
        const tok = sg.segment.trim();
        const key = tok.toLowerCase();
        const first = k++ === 0;
        if (!tok || seen.has(key) || /\d/.test(tok)) continue;
        let rank = 0;
        if (rankMaps.get(lang)?.size) {
          if (!first && LATIN.test(tok) && tok[0] !== key[0]) continue; // proper noun
          if (lang === 'zh' && tok.length < 2) continue;
          const r = rankOf(lang, key);
          if (!r || r < minRank || key.length < 2) continue;
          rank = r;
        } else {
          rank = scoreHeuristic(tok, lang, level, dens);
          if (!rank) continue;
        }
        seen.add(key);
        push(c, { text: tok, lemma: key, rank });
      }
    }
    const out = [];
    for (const list of buckets.values()) out.push(...list.sort((a, b) => b.rank - a.rank).slice(0, dens.per));
    return out.sort((a, b) => a.start - b.start).map(({ rank, ...v }) => v);
  }

  // ---------- player buttons ----------
  const LOGO_SVG = '<svg viewBox="0 0 36 36"><rect x="7" y="9" width="22" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M11.5 15.5h13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M11.5 20.5h8" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const AA_SVG = '<svg viewBox="0 0 36 36"><text x="18" y="18.5" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" font-family="system-ui, sans-serif" fill="currentColor">Aa</text></svg>';
  function ensureButton() {
    const controls = $('#movie_player .ytp-right-controls');
    if (!controls || $('.dc-btn', controls)) return;
    const btn = h('button', { class: 'ytp-button dc-btn', title: t('btnTitle'), 'aria-label': t('btnTitle'), 'aria-pressed': 'false', onclick: toggle });
    btn.innerHTML = LOGO_SVG;
    const gear = h('button', { class: 'ytp-button dc-gear', title: t('btnSettings'), 'aria-label': t('btnSettings'), onclick: toggleSettingsPop });
    gear.innerHTML = AA_SVG;
    controls.prepend(btn, gear);
    syncButton();
  }
  function syncButton() {
    const btn = $('.dc-btn');
    if (!btn) return;
    btn.classList.toggle('dc-on', state.active);
    btn.classList.toggle('dc-busy', state.loading);
    btn.setAttribute('aria-pressed', String(state.active));
  }
  async function toggle() {
    if (state.loading) return;
    if (state.active) return deactivate();
    await activate();
  }

  async function activate() {
    state.loading = true; syncButton();
    const builtinReady = prepareBuiltin(); // start right away: model downloads need the click's user activation
    try {
      const [{ info, cues }] = await Promise.all([loadCaptions(), builtinReady]);
      if (!info?.videoId) { toast(t('noVideoInfo')); return; }
      if (!cues.length) { toast(t('noCaptions'), 5000); return; }
      await loadFreq(state.lang);
      state.videoId = info.videoId;
      state.title = info.title || document.title;
      state.duration = info.lengthSeconds || Math.ceil(video()?.duration || 0);
      state.cacheKey = `${info.videoId}:${state.lang}:${state.settings.tgtLang}:${engineName()}`;
      const cached = await send('cacheGet', { key: state.cacheKey }).catch(() => null);
      const sameCues = cached?.texts?.length === cues.length && cached.texts.every((x, i) => x === cues[i].text);
      state.cues = cues.map((c, i) => ({ ...c, tr: sameCues ? cached.tr[i] : null }));
      state.active = true;
      state.reviewShown = false;
      loadSaved();
      mount();
      state.loading = false; syncButton();
      refreshVocab();
      await fillMissing();
    } catch (e) {
      toast(e.message || String(e));
    } finally {
      state.loading = false; syncButton();
    }
  }

  /** Pick words for the current density/level (fast, local), then translate them and record the video. */
  async function refreshVocab() {
    const videoId = state.videoId;
    const picked = pickVocab(state.cues);
    state.vocab = picked; lastRevealCount = -1; miniKey = ''; state.lastCueIdx = -2; renderPanel(true);
    if (picked.length) {
      try {
        const tr = await translateLines(picked.map((v) => v.lemma));
        if (state.videoId !== videoId || state.vocab !== picked) return;
        picked.forEach((v, k) => { v.tr = tr[k]; });
        lastRevealCount = -1; miniKey = ''; renderPanel(true);
      } catch { /* the hover card translates on demand anyway */ }
    }
    send('put', { kind: 'video', id: videoId, data: {
      title: state.title, durationSec: state.duration, lastWatchedAt: Date.now(), lang: state.lang, tgtLang: state.settings.tgtLang,
      vocab: picked.map(({ start, type, text, lemma, tr, sentence }) => ({ start, type, text, lemma, tr, sentence })),
    } }).catch(() => {});
  }

  /** Translate subtitle lines that are not cached yet, starting near the current playback position. */
  async function fillMissing() {
    const videoId = state.videoId;
    const todo = state.cues.map((c, i) => ({ c, i })).filter(({ c }) => c.tr == null);
    if (!todo.length) return;
    const now = video()?.currentTime || 0;
    todo.sort((a, b) => Math.abs(a.c.start - now - 30) - Math.abs(b.c.start - now - 30));
    for (let k = 0; k < todo.length; k += k === 0 ? 30 : 120) {
      const part = todo.slice(k, k + (k === 0 ? 30 : 120));
      try {
        const tr = await translateLines(part.map(({ c }) => c.text));
        if (state.videoId !== videoId) return;
        part.forEach(({ i }, j) => { state.cues[i].tr = tr[j]; });
        state.lastCueIdx = -2;
        if (panelTab === 'transcript') renderPanel(true);
      } catch (e) { toast(t('translateFailed', e.message), 6000); return; }
    }
    send('cacheSet', { key: state.cacheKey, value: { texts: state.cues.map((c) => c.text), tr: state.cues.map((c) => c.tr) } }).catch(() => {});
  }

  function deactivate() {
    state.active = false;
    for (const sel of ['.dc-overlay', '.dc-panel', '.dc-mini-list', '.dc-card', '.dc-review']) $(sel)?.remove();
    document.documentElement.classList.remove('dc-active');
    hook('disableTrack');
    syncButton();
  }

  async function loadSaved() {
    const words = await send('list', { kind: 'word' }).catch(() => []);
    state.saved = new Set(words.map((w) => w.id));
    renderPanel(true);
  }
  async function save(type, text, translation, timeSec, sentence = '') {
    try {
      const w = await send('saveWord', { word: { type, text, translation: translation || '', videoId: state.videoId, videoTitle: state.title, timeSec, sentence, lang: state.lang } });
      state.saved.add(w.id);
      renderPanel(true);
      toast(t('savedToast'), 1500);
      return true;
    } catch (e) { toast(e.message); return false; }
  }

  // ---------- dual subtitles ----------
  function mount() {
    document.documentElement.classList.add('dc-active');
    const player = $('#movie_player');
    if (!$('.dc-overlay', player)) {
      const ov = h('div', { class: 'dc-overlay', dir: 'auto' }, h('div', { class: 'dc-orig' }), h('div', { class: 'dc-trans' }));
      ov.addEventListener('mouseenter', onHoverIn);
      ov.addEventListener('mouseleave', onHoverOut);
      player.append(ov);
    }
    if (!$('.dc-mini-list', player)) {
      const ml = h('div', { class: 'dc-mini-list' }, h('div', { class: 'dc-ml-head' }), h('div', { class: 'dc-ml-items' }));
      ml.addEventListener('mouseenter', onHoverIn);
      ml.addEventListener('mouseleave', onHoverOut);
      player.append(ml);
    }
    miniKey = '';
    applySettings();
    mountPanel();
    state.lastCueIdx = -1;
    tick();
  }

  function applySettings() {
    const ov = $('.dc-overlay');
    if (!ov) return;
    const st = state.settings;
    ov.style.bottom = `${st.bottomPct}%`;
    ov.style.setProperty('--dc-orig-size', `${st.origSize}px`);
    ov.style.setProperty('--dc-trans-size', `${st.transSize}px`);
    ov.style.setProperty('--dc-orig-color', st.origColor);
    ov.style.setProperty('--dc-trans-color', st.transColor);
    ov.style.setProperty('--dc-bg', `rgba(0,0,0,${st.bgOpacity / 100})`);
    $('.dc-orig', ov).style.display = st.showOrig ? '' : 'none';
    $('.dc-trans', ov).style.display = st.showTrans ? '' : 'none';
    const ml = $('.dc-mini-list');
    if (ml) ml.style.display = st.showMiniList ? '' : 'none';
  }

  // ---------- word list in the top-right corner of the video (follows playback) ----------
  let miniKey = '';
  function renderMiniList(now) {
    const ml = $('.dc-mini-list');
    if (!ml || !state.settings.showMiniList) return;
    const shown = state.vocab.filter((v) => v.start <= now + 0.5);
    const cueIdx = cueIndexAt(now);
    const cueStart = cueIdx >= 0 ? state.cues[cueIdx].start : -1;
    const key = `${shown.length}|${cueStart}|${state.vocab.length}|${shown.at(-1)?.tr}`;
    if (key === miniKey) return;
    miniKey = key;
    ml.classList.toggle('dc-ml-empty', !shown.length);
    $('.dc-ml-head', ml).textContent = t('miniHead', shown.length);
    $('.dc-ml-items', ml).replaceChildren(...shown.slice(-4).map((v) => h('div', {
      class: 'dc-ml-item' + (Math.abs(v.start - cueStart) < 0.01 ? ' dc-ml-now' : ''),
      onmouseenter: () => scheduleCard(v.lemma || v.text, { start: v.start, text: v.sentence || '' }, null),
      onclick: () => { const vv = video(); if (vv) vv.currentTime = v.start; },
    }, h('div', { class: 'dc-ml-word' }, v.lemma || v.text), h('div', { class: 'dc-ml-tr' }, v.tr || ''))));
  }

  function cueIndexAt(now) {
    let lo = 0, hi = state.cues.length - 1, ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (state.cues[mid].start <= now) { ans = mid; lo = mid + 1; } else hi = mid - 1;
    }
    if (ans >= 0 && now > state.cues[ans].start + state.cues[ans].dur + 0.6) return -1;
    return ans;
  }

  function renderCue(idx) {
    const ov = $('.dc-overlay');
    if (!ov) return;
    const orig = $('.dc-orig', ov), trans = $('.dc-trans', ov);
    orig.textContent = ''; trans.textContent = '';
    if (idx < 0) { ov.classList.add('dc-empty'); return; }
    ov.classList.remove('dc-empty');
    const cue = state.cues[idx];
    const vocabHere = new Set(state.vocab.filter((v) => Math.abs(v.start - cue.start) < 0.01).map((v) => v.text.toLowerCase()));
    for (const sg of segmentWords(cue.text)) {
      const part = sg.segment;
      const word = part.trim();
      if (!sg.isWordLike || !word) { orig.append(part); continue; }
      orig.append(h('span', {
        class: 'dc-word' + (vocabHere.has(word.toLowerCase()) ? ' dc-hl' : ''),
        onmouseenter: (e) => scheduleCard(word, cue, e.currentTarget),
        onclick: (e) => { e.stopPropagation(); showCard(word, cue, e.currentTarget); },
      }, part));
    }
    for (const w of vocabHere) prefetch(w); // so the card is instant when you hover
    orig.append(h('button', { class: 'dc-mini', title: t('saveLine'), onclick: (e) => { e.stopPropagation(); save('sentence', cue.text, cue.tr, cue.start); } }, '＋'));
    trans.textContent = cue.tr || '';
  }

  // ---------- hover dictionary card (top-right of the video, never covers the middle) ----------
  const lookupCache = new Map();
  function fetchLookup(word) {
    const w = word.toLowerCase();
    const key = `${state.lang}|${state.settings.tgtLang}|${w}`;
    if (!lookupCache.has(key)) {
      const useBuiltin = !!state.builtin && builtinCode(state.lang) === builtinCode(state.settings.srcLang);
      lookupCache.set(key, (async () => {
        const [d, meaning] = await Promise.all([
          send('lookup', { word: w, sl: state.lang, tl: state.settings.tgtLang, engine: useBuiltin ? 'skip' : engineName() }),
          useBuiltin ? state.builtin.translate(w).catch(() => '') : null,
        ]);
        return meaning ? { ...d, meaning } : d;
      })().catch((e) => { lookupCache.delete(key); throw e; }));
    }
    return lookupCache.get(key);
  }
  const prefetch = (w) => { fetchLookup(w).catch(() => {}); };

  let hoverTimer = null, hideTimer = null, cardWord = null;
  function onHoverIn() {
    clearTimeout(hideTimer);
    const v = video();
    if (state.settings.pauseOnHover && v && !v.paused) { v.pause(); state.pausedByHover = true; }
  }
  function onHoverOut() {
    clearTimeout(hoverTimer);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      hideCard();
      if (state.pausedByHover) { video()?.play(); state.pausedByHover = false; }
    }, 450);
  }
  function scheduleCard(word, cue, anchor) {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => showCard(word, cue, anchor), 120);
  }
  function hideCard() {
    $('.dc-card')?.remove();
    document.querySelectorAll('.dc-word.dc-active-word').forEach((el) => el.classList.remove('dc-active-word'));
    cardWord = null;
  }

  async function showCard(word, cue, anchor) {
    const key = word.toLowerCase();
    if (cardWord === key && $('.dc-card')) return;
    cardWord = key;
    document.querySelectorAll('.dc-word.dc-active-word').forEach((el) => el.classList.remove('dc-active-word'));
    anchor?.classList.add('dc-active-word');
    let card = $('.dc-card');
    if (!card) {
      card = h('div', { class: 'dc-card', dir: 'auto' });
      card.addEventListener('mouseenter', onHoverIn);
      card.addEventListener('mouseleave', onHoverOut);
      $('#movie_player').append(card);
    }
    const vocabItem = state.vocab.find((v) => v.text.toLowerCase() === key || v.lemma === key);
    const saveText = vocabItem?.lemma || key;
    const head = h('div', { class: 'dc-card-head' },
      h('b', {}, saveText),
      h('button', { class: 'dc-icon', title: t('speak'), onclick: (e) => { e.stopPropagation(); speak(saveText); } }, '🔊'));
    const body = h('div', { class: 'dc-card-body' }, vocabItem?.tr ? h('div', { class: 'dc-ctx' }, vocabItem.tr) : h('div', { class: 'dc-muted' }, t('looking')));
    card.replaceChildren(head, body);

    let d;
    try { d = await fetchLookup(saveText); } catch (e) { if (cardWord === key) body.replaceChildren(h('div', { class: 'dc-muted' }, t('lookupFailed'))); return; }
    if (cardWord !== key) return;
    const isSaved = state.saved.has(wordId('word', saveText));
    const meaning = vocabItem?.tr || d.meaning;
    body.replaceChildren(...[
      d.phonetic ? h('div', { class: 'dc-phon' }, d.phonetic) : null,
      h('div', { class: 'dc-ctx' }, meaning),
      ...d.senses.slice(0, 2).map((x) => h('div', { class: 'dc-sense' }, h('i', {}, x.pos, ' '), x.def)),
      d.examples[0] ? h('div', { class: 'dc-ex' }, d.examples[0]) : null,
      h('button', { class: 'dc-save' + (isSaved ? ' dc-saved' : ''), onclick: async (e) => {
        e.stopPropagation();
        const btn = e.currentTarget;
        if (await save('word', saveText, meaning, cue.start, cue.text)) { btn.textContent = t('inWordbook'); btn.classList.add('dc-saved'); }
      } }, isSaved ? t('inWordbook') : t('addToWordbook')),
    ].filter(Boolean));
  }

  // ---------- side panel: vocabulary / transcript / settings ----------
  let panelTab = 'vocab';
  const logoEl = () => { const el = h('span', { class: 'dc-logo' }); el.innerHTML = LOGO_SVG; return el; };
  function mountPanel() {
    const secondary = $('#secondary-inner') || $('#secondary');
    if (!secondary || $('.dc-panel')) { renderPanel(true); return; }
    const tab = (id, label) => h('button', { 'data-tab': id, onclick: () => { panelTab = id; renderPanel(true); } }, label);
    const panel = h('div', { class: 'dc-panel' },
      h('div', { class: 'dc-panel-head' }, logoEl(), h('b', {}, 'DualCue'),
        h('div', { class: 'dc-tabs' }, tab('vocab', t('tabVocab')), tab('transcript', t('tabTranscript')), tab('settings', t('tabSettings')))),
      h('div', { class: 'dc-panel-body', dir: 'auto' }));
    secondary.prepend(panel);
    renderPanel(true);
  }

  let lastRevealCount = -1;
  function renderPanel(force = false) {
    const panel = $('.dc-panel');
    if (!panel) return;
    panel.querySelectorAll('.dc-tabs button').forEach((b) => b.classList.toggle('dc-cur', b.dataset.tab === panelTab));
    const body = $('.dc-panel-body', panel);
    const now = video()?.currentTime || 0;

    if (panelTab === 'vocab') {
      const shown = state.vocab.filter((v) => v.start <= now + 1);
      if (!force && shown.length === lastRevealCount) return;
      lastRevealCount = shown.length;
      body.textContent = '';
      if (!shown.length) body.append(h('p', { class: 'dc-muted' }, state.vocab.length ? t('vocabWaiting') : t('vocabNone')));
      for (const v of [...shown].reverse()) {
        const text = v.lemma || v.text;
        body.append(h('div', { class: 'dc-item' + (v === shown.at(-1) ? ' dc-new' : '') },
          h('div', { class: 'dc-item-top' },
            h('b', { class: 'dc-item-word', onclick: () => { const vv = video(); if (vv) vv.currentTime = v.start; } }, v.text),
            h('span', { class: 'dc-tag' }, t(v.type)),
            h('span', { class: 'dc-time' }, fmt(v.start)),
            h('button', { class: 'dc-icon', title: t('speak'), onclick: () => speak(v.text) }, '🔊'),
            h('button', { class: 'dc-icon', title: t('addToWordbook'), onclick: () => save(v.type, text, v.tr, v.start, v.sentence) }, state.saved.has(wordId(v.type, text)) ? '★' : '☆')),
          h('div', { class: 'dc-item-tr' }, v.tr || '')));
      }
    } else if (panelTab === 'transcript') {
      if (!force) {
        const idx = cueIndexAt(now);
        body.querySelectorAll('.dc-line').forEach((el) => el.classList.toggle('dc-cur', Number(el.dataset.i) === idx));
        return;
      }
      body.textContent = '';
      state.cues.forEach((c, i) => body.append(h('div', { class: 'dc-line', 'data-i': i, onclick: () => { const vv = video(); if (vv) vv.currentTime = c.start; } },
        h('span', { class: 'dc-time' }, fmt(c.start)),
        h('div', {}, c.text, c.tr ? h('div', { class: 'dc-line-tr' }, c.tr) : null),
        h('button', { class: 'dc-icon', title: t('saveLine'), onclick: (e) => { e.stopPropagation(); save('sentence', c.text, c.tr, c.start); } }, state.saved.has(wordId('sentence', c.text)) ? '★' : '☆'))));
    } else if (panelTab === 'settings' && force) {
      buildSettings(body);
    }
  }

  // Settings UI, shared by the side panel and the in-player popover.
  function buildSettings(body) {
    body.textContent = '';
    const s = state.settings;
    const row = (label, input) => h('label', { class: 'dc-set' }, h('span', {}, label), input);
    const check = (k) => { const i = h('input', { type: 'checkbox' }); i.checked = !!s[k]; i.onchange = () => updateSetting(k, i.checked); return i; };
    const range = (k, min, max) => { const i = h('input', { type: 'range', min, max, value: s[k] }); i.oninput = () => updateSetting(k, Number(i.value)); return i; };
    const color = (k) => { const i = h('input', { type: 'color', value: s[k] }); i.oninput = () => updateSetting(k, i.value); return i; };
    const select = (k, opts) => {
      const i = h('select', {}, opts.map(([v, label]) => { const o = h('option', { value: v }, label); if (v === s[k]) o.selected = true; return o; }));
      i.onchange = () => updateSetting(k, i.value);
      return i;
    };
    const group = (title) => h('div', { class: 'dc-set-group' }, title);
    body.append(
      group(t('gLang')),
      row(t('learn'), select('srcLang', LEARN_LANGS)),
      row(t('translateTo'), select('tgtLang', NATIVE_LANGS)),
      group(t('gWords')),
      row(t('level'), select('level', [['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1']])),
      row(t('density'), select('density', [['low', t('dLow')], ['mid', t('dMid')], ['high', t('dHigh')]])),
      row(t('showMini'), check('showMiniList')),
      group(t('gOrig')),
      row(t('show'), check('showOrig')), row(t('size'), range('origSize', 12, 48)), row(t('color'), color('origColor')),
      group(t('gTrans')),
      row(t('show'), check('showTrans')), row(t('size'), range('transSize', 12, 48)), row(t('color'), color('transColor')),
      group(t('gLook')),
      row(t('bg'), range('bgOpacity', 0, 100)),
      row(t('height'), range('bottomPct', 2, 70)),
      row(t('pauseHover'), check('pauseOnHover')),
      row(t('autoStart'), check('autoStart')),
      h('div', { class: 'dc-set-actions' },
        h('button', { class: 'dc-reset', onclick: async () => {
          const keep = { srcLang: s.srcLang, tgtLang: s.tgtLang, engine: s.engine, uiLang: s.uiLang, level: s.level };
          state.settings = { ...DEFAULT_SETTINGS, ...keep };
          await ext.storage.local.set({ settings: state.settings });
          applySettings(); renderPanel(true);
          const sp = $('.dc-settings-pop .dc-sp-body'); if (sp) buildSettings(sp);
        } }, t('resetLook')),
        h('button', { class: 'dc-reset', onclick: () => send('openLibrary', { hash: '#/settings' }) }, t('moreSettings'))),
    );
  }

  // In-player settings popover ("Aa"), works in full screen too.
  function toggleSettingsPop(e) {
    e?.stopPropagation();
    const old = $('.dc-settings-pop');
    if (old) { old.remove(); return; }
    const pop = h('div', { class: 'dc-settings-pop' },
      h('div', { class: 'dc-sp-head' }, logoEl(), h('b', {}, t('btnSettings')), h('button', { class: 'dc-sp-x', title: '×', onclick: () => pop.remove() }, '×')),
      h('div', { class: 'dc-sp-body' }));
    // Keep clicks and keys away from the player (otherwise they toggle play/pause or trigger shortcuts).
    for (const ev of ['click', 'mousedown', 'dblclick', 'keydown', 'keyup', 'wheel']) pop.addEventListener(ev, (x) => x.stopPropagation());
    $('#movie_player').append(pop);
    buildSettings($('.dc-sp-body', pop));
  }
  document.addEventListener('mousedown', (e) => {
    const pop = $('.dc-settings-pop');
    if (pop && !pop.contains(e.target) && !e.target.closest?.('.dc-gear')) pop.remove();
  }, true);

  async function updateSetting(k, v) {
    const prev = state.settings[k];
    state.settings[k] = v;
    await ext.storage.local.set({ settings: state.settings });
    applySettings();
    if (prev === v || !state.active) return;
    if (k === 'density' || k === 'level') refreshVocab();
    if (k === 'srcLang' || k === 'tgtLang') {
      lookupCache.clear();
      deactivate();
      await activate();
      panelTab = 'settings'; renderPanel(true);
      const sp = $('.dc-settings-pop .dc-sp-body'); if (sp) buildSettings(sp);
    }
  }

  // ---------- end-of-video review ----------
  function showReview() {
    if (state.reviewShown || !state.active) return;
    state.reviewShown = true;
    const box = h('div', { class: 'dc-review', dir: 'auto' },
      h('button', { class: 'dc-close', onclick: () => box.remove() }, '×'),
      h('h3', {}, t('reviewTitle')),
      h('p', { class: 'dc-muted' }, t('reviewSub', state.vocab.length, state.saved.size)),
      h('div', { class: 'dc-review-list' }, state.vocab.map((v) => h('div', { class: 'dc-review-item' },
        h('b', {}, v.lemma || v.text), ' ', h('span', { class: 'dc-muted' }, v.tr || ''),
        h('button', { class: 'dc-icon', title: t('speak'), onclick: () => speak(v.lemma || v.text) }, '🔊'),
        h('button', { class: 'dc-icon', title: t('addToWordbook'), onclick: (e) => { save(v.type, v.lemma || v.text, v.tr, v.start, v.sentence); e.currentTarget.textContent = '★'; } },
          state.saved.has(wordId(v.type, v.lemma || v.text)) ? '★' : '☆')))),
      h('button', { class: 'dc-save', onclick: () => send('openLibrary', { hash: `#/video/${state.videoId}` }) }, t('openLibrary')));
    $('#movie_player').append(box);
    video()?.addEventListener('play', () => box.remove(), { once: true });
  }

  // ---------- main loop ----------
  function tick() {
    if (!state.active) return;
    const v = video();
    if (v) {
      const idx = cueIndexAt(v.currentTime);
      if (idx !== state.lastCueIdx) { state.lastCueIdx = idx; renderCue(idx); }
      renderPanel(false);
      renderMiniList(v.currentTime);
      if (v.duration && v.currentTime >= v.duration - 0.5) showReview();
    }
    requestAnimationFrame(tick);
  }

  // YouTube is a single-page app: reset when the video changes.
  function onNavigate() {
    const id = new URL(location.href).searchParams.get('v');
    if (state.active && id !== state.videoId) deactivate();
    if (!id) return;
    setTimeout(() => {
      ensureButton();
      if (state.settings.autoStart && !state.active) activate();
    }, 1200);
  }

  const normalize = (x = {}) => ({ ...DEFAULT_SETTINGS, ...x });
  ext.storage.local.get('settings').then(({ settings }) => { state.settings = normalize(settings); setLang(state.settings.uiLang); });
  ext.storage.onChanged.addListener((changes) => {
    if (!changes.settings) return;
    state.settings = normalize(changes.settings.newValue);
    setLang(state.settings.uiLang);
    applySettings();
  });
  document.addEventListener('yt-navigate-finish', onNavigate);
  new MutationObserver(() => { if (location.pathname === '/watch') ensureButton(); }).observe(document.body, { childList: true, subtree: true });
  onNavigate();
})();
