const ext = globalThis.browser ?? chrome;
const { t, setLang, LEARN_LANGS, NATIVE_LANGS, defaultLangs } = globalThis.DC_I18N;
const $ = (id) => document.getElementById(id);
const send = async (type, data = {}) => (await ext.runtime.sendMessage({ type, ...data }))?.data;

const ENGINES = [['auto', 'eAuto'], ['builtin', 'eBuiltin'], ['google', 'eGoogle'], ['deepl', 'eDeepl'], ['llm', 'eLlm']];
const fill = (sel, opts, value) => {
  sel.replaceChildren(...opts.map(([v, label]) => { const o = new Option(label, v); o.selected = v === value; return o; }));
};

async function render() {
  const { settings = {} } = await ext.storage.local.get('settings');
  const s = { ...defaultLangs(), engine: 'auto', ...settings };
  setLang(s.uiLang || 'auto');
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  fill($('srcLang'), LEARN_LANGS, s.srcLang);
  fill($('tgtLang'), NATIVE_LANGS, s.tgtLang);
  fill($('engine'), ENGINES.map(([v, k]) => [v, t(k).replace(/\s*\(.*\)$|（.*）$/, '')]), s.engine);
  const [words, due, videos] = await Promise.all([send('list', { kind: 'word' }), send('due'), send('list', { kind: 'video' })]);
  $('stats').textContent = t('popupStats', words?.length || 0, videos?.length || 0);
  $('review').textContent = t('popupReview', due?.length || 0);
}

for (const k of ['srcLang', 'tgtLang', 'engine']) {
  $(k).addEventListener('change', async () => {
    const { settings = {} } = await ext.storage.local.get('settings');
    await ext.storage.local.set({ settings: { ...defaultLangs(), ...settings, [k]: $(k).value } });
  });
}
$('library').onclick = () => send('openLibrary', { hash: '#/videos' }).then(() => window.close());
$('review').onclick = () => send('openLibrary', { hash: '#/review' }).then(() => window.close());
$('settings').onclick = () => send('openLibrary', { hash: '#/settings' }).then(() => window.close());
render();
